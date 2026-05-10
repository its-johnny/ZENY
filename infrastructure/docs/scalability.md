# ZENY Scalability Architecture

> Requirements: 55.1, 55.2, 55.3, 55.5, 55.6, 55.7, 28.1, 28.2, 28.3

This document describes how the ZENY API achieves horizontal scalability to
support 50,000 concurrent users with <300ms p99 response times.

---

## 1. Stateless API Design (Requirements 55.1, 55.2)

The ZENY API is fully stateless — no request-scoped data is stored in process
memory between requests. This allows any pod to serve any request, enabling
seamless horizontal scaling behind a load balancer.

### Authentication: Stateless JWT

- **Mechanism**: RS256-signed JWTs carried in the `Authorization` header.
- **No server-side session lookup** is required to authenticate a request.
  The JWT is self-contained (user ID, roles, company memberships).
- **Access tokens** expire after 15 minutes; **refresh tokens** after 7 days.
- Refresh tokens are stored as hashes in PostgreSQL (not in memory).
- The `Zeny.Auth.KeyFetcher` Agent caches the RSA key pair in memory, but this
  is **read-only configuration** loaded identically on every pod from the same
  `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` environment variables. It does not
  constitute session state.

### Session Records: Database-Backed

- Session records (`Zeny.Accounts.Session`) track device metadata and
  `last_active_at` timestamps for the "active sessions" UI.
- These are stored in **PostgreSQL**, not in-memory.
- Session cleanup is handled by `Zeny.Workers.SessionCleanupWorker` (Oban),
  which runs on any pod without coordination.

### No In-Memory State

| Component | Storage | Scalability Impact |
|-----------|---------|-------------------|
| User sessions | PostgreSQL | ✅ Shared across pods |
| Refresh tokens | PostgreSQL (hashed) | ✅ Shared across pods |
| Cache | Redis (external) | ✅ Shared across pods |
| Rate limiting | Redis (Hammer/Redix) | ✅ Shared across pods |
| Background jobs | PostgreSQL (Oban) | ✅ Shared across pods |
| Secrets cache | ETS (per-pod, read-only) | ✅ Each pod loads independently |
| JWT keys | Agent (per-pod, read-only) | ✅ Same keys from env vars |
| PubSub | Phoenix.PubSub (pg adapter) | ✅ Distributed via Erlang clustering |

### Verification Checklist

- [x] No `Process.put/get` usage for request state
- [x] No ETS tables storing user/session data (only secrets cache)
- [x] No GenServer holding per-user state
- [x] All mutable state in PostgreSQL or Redis
- [x] Phoenix.PubSub uses `pg` adapter for cross-node communication
- [x] Oban uses PostgreSQL for job coordination (no node affinity)

---

## 2. Database Connection Pooling (Requirements 28.3, 55.3)

### Configuration

Pool settings are configured via environment variables in `config/runtime.exs`:

```elixir
config :zeny, Zeny.Repo,
  url: database_url,
  pool_size: String.to_integer(System.get_env("DATABASE_POOL_SIZE") || "10"),
  socket_options: maybe_ipv6
```

### Production Values (ConfigMap)

```yaml
DATABASE_POOL_SIZE: "20"
DATABASE_QUEUE_TARGET: "50"      # ms — target checkout time
DATABASE_QUEUE_INTERVAL: "1000"  # ms — interval to check queue health
```

### Pool Sizing Rationale

| Parameter | Value | Reasoning |
|-----------|-------|-----------|
| `pool_size` | 20 per pod | With 3–20 pods (HPA), total connections = 60–400. RDS max_connections for db.r6g.xlarge ≈ 3,000. Leaves headroom for Oban workers and migrations. |
| `queue_target` | 50ms | Aggressive target ensures queries don't queue for long, supporting <300ms p99. |
| `queue_interval` | 1000ms | Standard interval for DBConnection queue health checks. |

### Scaling Formula

```
Total connections = pool_size × pod_count + oban_queues
                  = 20 × 20 + 70 = 470 (max scenario)
RDS limit         ≈ 3,000 (db.r6g.xlarge)
Utilization       ≈ 15.7% at max scale → safe margin
```

### Connection Timeout

Ecto defaults to 15,000ms for checkout timeout. Under extreme load, requests
will receive a `DBConnection.ConnectionError` rather than hanging indefinitely.

---

## 3. Auto-Scaling (Requirement 55.7)

### Horizontal Pod Autoscaler

Defined in `infrastructure/k8s/deployments/api-hpa.yaml`:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: zeny-api-hpa
  namespace: zeny
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: zeny-api
  minReplicas: 3
  maxReplicas: 20
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70
    - type: Resource
      resource:
        name: memory
        target:
          type: Utilization
          averageUtilization: 80
  behavior:
    scaleUp:
      stabilizationWindowSeconds: 30
      policies:
        - type: Percent
          value: 100
          periodSeconds: 30
        - type: Pods
          value: 4
          periodSeconds: 30
      selectPolicy: Max
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
        - type: Percent
          value: 25
          periodSeconds: 60
      selectPolicy: Min
```

### Scaling Parameters

| Parameter | Value | Reasoning |
|-----------|-------|-----------|
| `minReplicas` | 3 | Ensures availability during low traffic; matches PDB `minAvailable: 2`. |
| `maxReplicas` | 20 | Supports 50,000 concurrent users (≈2,500 users/pod). |
| CPU target | 70% | Leaves 30% headroom for traffic spikes during ticket drops. |
| Memory target | 80% | BEAM VM memory is more stable; higher threshold is safe. |
| Scale-up window | 30s | Fast response to sudden load (ticket drop events). |
| Scale-down window | 300s | Conservative scale-down prevents flapping. |

### Pod Disruption Budget

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: zeny-api-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: zeny-api
```

Ensures at least 2 pods remain available during voluntary disruptions
(node upgrades, deployments).

### Pod Anti-Affinity

The deployment uses `preferredDuringSchedulingIgnoredDuringExecution` to spread
pods across nodes, preventing a single node failure from taking down all replicas.

---

## 4. Distributed Caching (Requirements 55.5, 55.6)

### Architecture

All API pods connect to the **same Redis instance/cluster** via the `REDIS_URL`
environment variable. This provides a shared cache layer visible to all pods.

```
┌─────────┐  ┌─────────┐  ┌─────────┐
│  Pod 1  │  │  Pod 2  │  │  Pod 3  │
│ (API)   │  │ (API)   │  │ (API)   │
└────┬────┘  └────┬────┘  └────┬────┘
     │            │            │
     └────────────┼────────────┘
                  │
          ┌───────┴───────┐
          │  Redis Cluster │
          │  (ElastiCache) │
          └───────────────┘
```

### Cache Module (`Zeny.Cache`)

- **Connection pool**: 5 Redix connections per pod (configurable via `REDIS_POOL_SIZE`).
- **Serialization**: Erlang term → Base64 for safe Redis storage.
- **TTL**: Default 300s, configurable per key.
- **Telemetry**: Emits `:zeny, :cache, :hit/:miss/:error` events for monitoring.

### Cache Invalidation Strategy

1. **Write-through invalidation**: After a database write, the relevant cache
   key is deleted immediately using `Zeny.Cache.delete/1` or
   `Zeny.Cache.invalidate_pattern/1`.

2. **Pattern-based invalidation**: Related keys share a prefix pattern
   (e.g., `events:company:123:*`), allowing bulk invalidation with
   `invalidate_pattern/1` (uses Redis SCAN + DEL).

3. **Cross-instance consistency**: Since all pods share the same Redis instance,
   a cache delete on Pod 1 is immediately visible to Pod 2. No additional
   coordination protocol is needed — Redis is the single source of truth for
   cached data.

4. **Event-driven invalidation via PubSub**: For real-time features (ticket
   revocation, live updates), Phoenix.PubSub broadcasts invalidation events
   across the Erlang cluster. Each pod subscribes and clears local process
   caches if any exist.

### Cache Failure Handling

- Cache operations are **non-blocking**: failures log a warning and fall through
  to the database (cache-aside pattern).
- The `fetch/3` function implements cache-aside: on miss, it calls the provided
  function, caches the result, and returns it.
- Redis connection failures do not crash the application — Redix reconnects
  automatically.

### Verification

- [x] All pods read/write the same Redis instance
- [x] Cache invalidation uses Redis DEL (visible to all pods immediately)
- [x] Pattern invalidation uses SCAN + DEL for bulk operations
- [x] Cache failures are non-fatal (graceful degradation to database)
- [x] Telemetry tracks hit/miss/error rates for monitoring

---

## 5. Performance Targets

| Metric | Target | Mechanism |
|--------|--------|-----------|
| API p99 response time | <300ms | Cache-aside, connection pooling, query optimization |
| Online validation | <100ms | Redis-cached ticket hashes |
| Offline validation | <50ms | Local encrypted cache on device |
| Concurrent users | 50,000 | HPA scales to 20 pods, each handling ~2,500 users |
| Cache hit ratio | >80% | TTL-based caching of frequently accessed data |

---

## 6. Operational Considerations

### Monitoring

- **Prometheus metrics** exposed on port 9568 (`/metrics`).
- **OpenTelemetry traces** sent to OTLP collector for distributed tracing.
- **Telemetry events** for cache hit/miss, DB query time, request latency.

### Graceful Shutdown

- `terminationGracePeriodSeconds: 30` allows in-flight requests to complete.
- Readiness probe failure removes the pod from the Service before termination.
- Rolling update with `maxUnavailable: 0` ensures zero-downtime deployments.

### DNS Cluster Query

The `DNS_CLUSTER_QUERY` environment variable enables Erlang node discovery
for Phoenix.PubSub clustering in Kubernetes:

```elixir
config :zeny, :dns_cluster_query, System.get_env("DNS_CLUSTER_QUERY")
```

Set to the headless service DNS name (e.g., `zeny-api-headless.zeny.svc.cluster.local`)
to enable automatic node discovery.
