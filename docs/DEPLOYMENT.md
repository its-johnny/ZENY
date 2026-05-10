# Deployment Documentation

---

## Docker Build

### API Image

The API is built as a multi-stage Docker image. Dockerfiles are in `infrastructure/docker/Dockerfiles/`.

```bash
# Build the API image
docker build -f infrastructure/docker/Dockerfiles/api.Dockerfile -t zeny/api:latest apps/api/
```

### Frontend Images

Next.js apps (web, backoffice) are built as standalone Docker images:

```bash
docker build -f infrastructure/docker/Dockerfiles/web.Dockerfile -t zeny/web:latest apps/web/
docker build -f infrastructure/docker/Dockerfiles/backoffice.Dockerfile -t zeny/backoffice:latest apps/backoffice/
```

---

## Kubernetes Deployment

Manifests live in `infrastructure/k8s/`:

```
infrastructure/k8s/
├── deployments/
│   └── api-deployment.yaml     # API Deployment + Service
├── ingress/
│   └── (pending)
└── services/
    └── (pending)
```

### Deploying the API

```bash
# Create secrets from production env file
kubectl create secret generic zeny-api-secrets --from-env-file=.env.prod

# Apply the deployment
kubectl apply -f infrastructure/k8s/deployments/api-deployment.yaml
```

The API deployment includes:
- **2 replicas** (configurable)
- **Liveness probe**: `/health` endpoint, restarts container after 3 failures
- **Readiness probe**: `/health`, removes pod from load balancer until healthy
- **Resource limits**: 250m–1000m CPU, 256Mi–1Gi memory
- **Graceful shutdown**: 30s termination grace period

### Scaling

```bash
# Manual scaling
kubectl scale deployment zeny-api --replicas=4

# HPA (Horizontal Pod Autoscaler) — configure based on CPU/memory
kubectl autoscale deployment zeny-api --min=2 --max=10 --cpu-percent=70
```

---

## Environment Configuration (Production)

Production environment variables are injected via Kubernetes Secrets (`zeny-api-secrets`). Key differences from development:

| Variable | Production Value | Notes |
|----------|-----------------|-------|
| `MIX_ENV` | `prod` | Enables production optimizations |
| `DATABASE_URL` | Managed RDS endpoint | With SSL, connection pooling |
| `DATABASE_POOL_SIZE` | `20`+ | Scale with traffic |
| `REDIS_URL` | ElastiCache endpoint | Cluster mode |
| `SECRET_KEY_BASE` | Strong random value | `mix phx.gen.secret` |
| `GRAPHQL_INTROSPECTION_ENABLED` | `false` | Disabled in production |
| `SENTRY_ENVIRONMENT` | `production` | Error tracking |
| `OTEL_SAMPLER` | `traceidratio` | With `OTEL_SAMPLER_RATIO=0.1` |
| `LOG_LEVEL` | `info` | Reduce noise |
| `CORS_ENABLED` | `true` | With specific `ALLOWED_ORIGINS` |
| `SSL_CERT_PATH` / `SSL_KEY_PATH` | cert-manager paths | Or use ingress TLS termination |

### Secrets Management

The `SECRETS_BACKEND` variable controls where secrets are read from:

| Backend | Use Case |
|---------|----------|
| `env` | Default — reads from environment variables |
| `aws_secrets_manager` | Production — AWS Secrets Manager |
| `vault` | Alternative — HashiCorp Vault |

---

## Database Migrations (Production)

### Running Migrations

Migrations run via Ecto release tasks. In Kubernetes, use a one-off job or init container:

```bash
# Option 1: Exec into a running pod
kubectl exec -it deployment/zeny-api -- bin/zeny eval "Zeny.Release.migrate()"

# Option 2: Run as a Kubernetes Job before deployment
kubectl apply -f infrastructure/k8s/jobs/migrate.yaml
```

### Migration Strategy

1. **Always forward-only** in production — avoid rollbacks when possible
2. **Zero-downtime**: Never lock tables for extended periods
3. **Additive changes first**: Add columns/tables before removing old ones
4. **Two-phase column removal**:
   - Deploy 1: Stop writing to old column, add new column
   - Deploy 2: Remove old column after confirming no reads
5. **Index creation**: Use `CREATE INDEX CONCURRENTLY` for large tables

### Pre-deployment Checklist

- [ ] Migrations tested locally with production-like data volume
- [ ] No `ALTER TABLE ... ADD COLUMN ... DEFAULT` on large tables (locks in PG < 11)
- [ ] Rollback function defined for each migration
- [ ] Data backfill handled in a separate migration or Oban job

---

## Rollback Procedures

### Application Rollback

```bash
# Roll back to previous deployment
kubectl rollout undo deployment/zeny-api

# Roll back to specific revision
kubectl rollout undo deployment/zeny-api --to-revision=3

# Check rollout history
kubectl rollout history deployment/zeny-api
```

### Database Rollback

```bash
# Roll back the last migration
kubectl exec -it deployment/zeny-api -- bin/zeny eval "Zeny.Release.rollback(Zeny.Repo, 1)"
```

**Caution**: Database rollbacks can cause data loss. Prefer forward-fixing with a new migration.

### Incident Response

1. **Identify**: Check Grafana dashboards, Sentry alerts, Prometheus alerts
2. **Contain**: Scale down or roll back the problematic deployment
3. **Diagnose**: Check Jaeger traces, structured logs, audit logs
4. **Fix**: Deploy a hotfix or roll back
5. **Review**: Post-incident review, update runbooks

---

## CI/CD Pipeline

GitHub Actions workflows are in `.github/workflows/`:

| Workflow | Trigger | Actions |
|----------|---------|---------|
| `api.yml` | Push to main, PRs | Compile, credo, test, coverage |

### Build & Deploy Flow

1. PR merged to `main`
2. CI runs tests and builds Docker images
3. Images pushed to container registry
4. Kubernetes deployment updated (image tag)
5. Rolling update with readiness probes ensures zero downtime

---

## Health Checks

| Endpoint | Purpose |
|----------|---------|
| `GET /health` | Liveness/readiness — returns 200 when API is operational |
| `GET /metrics` (port 9568) | Prometheus metrics scraping |

The `/health` endpoint checks database connectivity and returns service status.
