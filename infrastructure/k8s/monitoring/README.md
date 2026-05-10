# ZENY Production Monitoring

Production monitoring stack for the ZENY platform.
Requirements: 53.4 (centralized logging), 53.6 (alert on error rate thresholds).

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  Kubernetes Cluster (monitoring namespace)                       │
│                                                                 │
│  ┌──────────┐    ┌─────────────┐    ┌──────────────┐          │
│  │Prometheus│───▶│AlertManager │───▶│ Email/Slack  │          │
│  │  (scrape)│    │  (routing)  │    │ Notifications│          │
│  └────┬─────┘    └─────────────┘    └──────────────┘          │
│       │                                                         │
│       ▼                                                         │
│  ┌──────────┐                                                   │
│  │ Grafana  │  ← Dashboards: latency, errors, uptime, cache   │
│  └──────────┘                                                   │
│                                                                 │
│  ┌──────────────┐    ┌───────────────────┐                     │
│  │  Blackbox    │    │    Fluent Bit      │                     │
│  │  Exporter    │    │   (DaemonSet)      │                     │
│  │ (uptime HTTP)│    │ → CloudWatch Logs  │                     │
│  └──────────────┘    └───────────────────┘                     │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  AWS (Terraform-managed)                                        │
│                                                                 │
│  CloudWatch Log Groups:                                         │
│    /zeny/production/api                                         │
│    /zeny/production/oban-worker                                 │
│    /zeny/production/web                                         │
│    /zeny/production/backoffice                                  │
│                                                                 │
│  CloudWatch Alarms:                                             │
│    EKS CPU/Memory/Disk, RDS CPU/Storage/Connections,           │
│    Redis CPU/Memory, API Error Rate                             │
│                                                                 │
│  SNS Topic → Email notifications                                │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│  External Services                                              │
│                                                                 │
│  Sentry (already integrated in apps/api)                        │
│    → Error tracking, stack traces, release tracking             │
│                                                                 │
│  OpenTelemetry → Jaeger/OTLP Collector                          │
│    → Distributed tracing across services                        │
└─────────────────────────────────────────────────────────────────┘
```

## Components

### 1. Centralized Logging (Requirement 53.4)

**Fluent Bit** runs as a DaemonSet on every node, tailing container logs from ZENY pods and shipping them to **CloudWatch Logs** with 90-day retention.

Log groups:
- `/zeny/production/api` — Phoenix API structured JSON logs
- `/zeny/production/oban-worker` — Background job logs
- `/zeny/production/web` — Next.js web app logs
- `/zeny/production/backoffice` — Backoffice app logs

All API logs include request IDs for correlation (Requirement 53.2).

### 2. Error Tracking

**Sentry** is already integrated in `apps/api` and captures:
- Unhandled exceptions with full stack traces
- Breadcrumbs for request context
- Release tracking for deploy correlation
- Performance transactions

No additional setup needed — Sentry DSN is configured via `SENTRY_DSN` env var.

### 3. Performance Monitoring

**Prometheus** scrapes `/metrics` from all API and Oban worker pods every 10–15s.

Key metrics:
- `phoenix_router_dispatch_stop_duration_milliseconds` — HTTP request latency histogram
- `zeny_repo_query_total_time_milliseconds` — Database query latency
- `zeny_vm_memory_total_megabytes` — BEAM VM memory
- `zeny_vm_run_queue_total` — CPU scheduler run queue
- `zeny_cache_hit_count_total` / `zeny_cache_miss_count_total` — Cache effectiveness
- `zeny_oban_queue_length` — Background job backlog

**Grafana** provides the "ZENY Production Overview" dashboard with panels for:
- Request rate and 5xx rate
- p50/p95/p99 response times (threshold line at 300ms)
- Error rate percentage
- Uptime percentage (24h rolling)
- Database query latency
- Cache hit rate
- BEAM VM memory per pod
- Oban queue lengths
- Uptime probe latency per endpoint

### 4. Uptime Monitoring

**Blackbox Exporter** probes these endpoints every 15s:
- `https://api.zeny.es/health` — API health (DB + Redis connectivity)
- `https://zeny.es` — Web platform
- `https://backoffice.zeny.es` — Backoffice

Alerts fire after 2 minutes of consecutive failures.

### 5. Alerts

#### Prometheus/AlertManager alerts:

| Alert | Condition | Severity |
|-------|-----------|----------|
| APIDown | Pod unreachable > 1m | critical |
| UptimeProbeFailure | Endpoint down > 2m | critical |
| HighP99Latency | p99 > 300ms for 3m | warning |
| CriticalP99Latency | p99 > 1000ms for 1m | critical |
| HighErrorRate | 5xx > 1% for 2m | warning |
| CriticalErrorRate | 5xx > 5% for 1m | critical |
| HighDiskUsage | Disk > 80% | warning |
| CriticalDiskUsage | Disk > 90% | critical |
| HighMemoryUsage | Memory > 90% | warning |
| SlowDatabaseQueries | DB p99 > 500ms | warning |
| LowCacheHitRate | Hit rate < 50% for 10m | warning |
| ObanQueueBacklog | Queue > 1000 jobs | warning |
| HighPodRestartRate | > 3 restarts in 15m | warning |

#### CloudWatch Alarms (AWS-level):

| Alarm | Condition |
|-------|-----------|
| EKS CPU High | Node CPU > 80% for 3m |
| EKS Memory High | Node memory > 85% for 3m |
| EKS Disk High | Node disk > 80% |
| RDS CPU High | DB CPU > 80% for 3m |
| RDS Storage Low | Free storage < 10GB |
| RDS Connections High | Connections > 80 |
| Redis CPU High | Redis CPU > 75% for 3m |
| Redis Memory High | Redis memory > 80% |
| API Error Rate | > 50 errors/minute |

## Deployment

### Prerequisites

1. EKS cluster running (Task 78.1)
2. Terraform applied with monitoring module
3. `grafana-credentials` secret created in monitoring namespace

### Deploy monitoring stack

```bash
# Create Grafana credentials secret
kubectl create secret generic grafana-credentials \
  --namespace=monitoring \
  --from-literal=admin-user=admin \
  --from-literal=admin-password='<secure-password>'

# Apply monitoring manifests
kubectl apply -k infrastructure/k8s/monitoring/

# Verify pods are running
kubectl get pods -n monitoring
```

### Apply Terraform monitoring module

```bash
cd infrastructure/terraform
terraform plan -var-file=environments/production.tfvars
terraform apply -var-file=environments/production.tfvars
```

### Update Fluent Bit IAM role

After Terraform apply, update the Fluent Bit service account annotation:

```bash
ROLE_ARN=$(terraform output -raw fluent_bit_role_arn)
kubectl annotate serviceaccount fluent-bit \
  --namespace=monitoring \
  --overwrite \
  eks.amazonaws.com/role-arn="$ROLE_ARN"
kubectl rollout restart daemonset/fluent-bit -n monitoring
```

## Access

| Service | Internal URL | External (via port-forward) |
|---------|-------------|----------------------------|
| Prometheus | http://prometheus.monitoring:9090 | `kubectl port-forward svc/prometheus 9090:9090 -n monitoring` |
| Grafana | http://grafana.monitoring:3000 | `kubectl port-forward svc/grafana 3000:3000 -n monitoring` |
| AlertManager | http://alertmanager.monitoring:9093 | `kubectl port-forward svc/alertmanager 9093:9093 -n monitoring` |

For production, expose Grafana via Ingress with authentication (configure in `infrastructure/k8s/ingress/`).

## Runbooks

When an alert fires, check:

1. **APIDown**: `kubectl get pods -n zeny -l app=zeny-api` — check pod status, describe failing pods
2. **HighP99Latency**: Check Grafana DB query panel — likely slow queries or missing indexes
3. **HighErrorRate**: Check Sentry for error details, CloudWatch Logs for context
4. **HighDiskUsage**: Check Prometheus TSDB size, consider reducing retention or adding storage
5. **ObanQueueBacklog**: Check if workers are healthy, scale oban-worker deployment
