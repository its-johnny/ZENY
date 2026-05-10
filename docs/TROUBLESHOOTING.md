# Troubleshooting Guide

---

## Common Issues

### `bcrypt_elixir` NIF compilation failure

**Symptom**: `mix deps.compile` fails with native compilation errors on WSL.

**Fix**:

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
```

---

### Cannot reach `localhost:4000` from Windows browser

**Cause**: WSL2 runs in its own network namespace. Phoenix binds to the WSL IP, not Windows localhost.

**Fix**: Set up port forwarding (run as Administrator):

```powershell
$wslIp = (wsl hostname -I).Trim().Split(" ")[0]
netsh interface portproxy add v4tov4 listenport=4000 listenaddress=127.0.0.1 connectport=4000 connectaddress=$wslIp
```

The WSL IP changes on restart — add this to your PowerShell `$PROFILE`.

---

### Docker services won't start / port conflicts

**Symptom**: `docker compose up` fails with "port already in use".

**Fix**: Check what's using the port and stop it:

```bash
# Check port 5432 (PostgreSQL)
netstat -ano | findstr :5432

# Or change ports in infrastructure/docker/.env
POSTGRES_PORT=5433
```

---

### `mix ecto.setup` fails — database does not exist

**Fix**: Ensure PostgreSQL is running and accessible:

```bash
docker compose -f infrastructure/docker/docker-compose.yml ps postgres
# Should show "healthy"

bash run_in_api.sh mix ecto.create
bash run_in_api.sh mix ecto.migrate
bash run_in_api.sh mix run priv/repo/seeds.exs
```

---

### Oban jobs not executing in tests

**Cause**: Oban uses `testing: :manual` mode in test config.

**Fix**: Use `Oban.Testing` helpers:

```elixir
# Assert a job was enqueued
assert_enqueued(worker: Zeny.Workers.EmailWorker)

# Execute all pending jobs
Oban.drain_queue(queue: :default)
```

Do **not** use `testing: :inline` — it breaks `assert_enqueued/1`.

---

### GraphQL `unauthenticated` error on `currentUser`

**Expected behavior**: Unauthenticated `currentUser` queries return a GraphQL error (not `null`). This is by design — the web client uses this error to trigger token refresh.

If you're getting this unexpectedly, check:
1. Access token is in the `Authorization: Bearer <token>` header
2. Token hasn't expired (15-minute TTL)
3. Token was signed with the correct RS256 key

---

### Meilisearch not indexing events

**Check**:

```bash
# Verify Meilisearch is running
curl http://localhost:7700/health

# Check the events index
curl http://localhost:7700/indexes/events/stats \
  -H "Authorization: Bearer masterKey"
```

If the index is empty, trigger a full sync:

```bash
bash run_in_api.sh mix run -e "Zeny.Search.reindex_all()"
```

---

### Frontend `nx` commands fail with "project not found"

**Fix**: Ensure you're in the workspace root and dependencies are installed:

```bash
pnpm install
pnpm exec nx reset  # Clear Nx cache if corrupted
```

---

### Redis connection errors (`noproc`)

**Cause**: Redix pool processes haven't started or crashed.

**Fix**:
1. Verify Redis is running: `docker compose -f infrastructure/docker/docker-compose.yml ps redis`
2. Check `REDIS_URL` in your `.env`
3. In code, catch both `:exit` and `rescue` for `:noproc` errors

---

### `notification_preferences` returning wrong values

**Cause**: JSONB stored with string keys, but code uses atom keys.

**Fix**: Always use `Map.get(prefs, "email", default)` — not `prefs.email` or `prefs[:email]`.

---

## Debugging Techniques

### Structured Logs

The API emits JSON-structured logs with request context:

```bash
# Tail API logs with filtering
bash run_in_api.sh mix phx.server 2>&1 | jq '.msg'
```

Key log fields: `request_id`, `trace_id`, `user_id`, `method`, `path`, `status`, `duration`.

### Interactive Debugging (IEx)

```bash
# Start API with interactive shell
bash run_in_api.sh iex -S mix phx.server

# In IEx:
Zeny.Accounts.get_user_by_email("test@example.com")
Zeny.Repo.all(Zeny.Events.Event)
```

### GraphiQL

Available at `http://localhost:4000/graphiql` in development. Use it to test queries and mutations interactively.

### Distributed Tracing (Jaeger)

1. Open Jaeger UI: http://localhost:16686
2. Select service `zeny-api`
3. Search for traces by operation name or trace ID
4. Trace IDs are included in structured logs (`trace_id` field)

### Database Queries

```bash
# Connect to PostgreSQL directly
docker exec -it zeny-postgres psql -U postgres -d zeny_dev

# Check slow queries (in IEx)
Ecto.Adapters.SQL.query!(Zeny.Repo, "SELECT * FROM pg_stat_activity WHERE state = 'active'")
```

### LiveDashboard

Available at `http://localhost:4000/dev/dashboard` in development. Shows:
- Request metrics
- Database query stats
- Oban job queues
- ETS tables
- Process info

---

## Log Analysis

### Finding Errors

```bash
# Filter for errors in structured logs
bash run_in_api.sh mix phx.server 2>&1 | jq 'select(.level == "error")'
```

### Tracing a Request

1. Get the `request_id` from the response header (`x-request-id`)
2. Search logs: `jq 'select(.request_id == "your-request-id")'`
3. Or search Jaeger by the `trace_id` from the same log entry

### Monitoring Dashboards

| Dashboard | URL | What to Check |
|-----------|-----|---------------|
| Grafana | localhost:3002 | Response time percentiles, DB performance, cache hit rates |
| Prometheus | localhost:9090 | Raw metrics, alert rules |
| Jaeger | localhost:16686 | Request traces, latency breakdown |
| LiveDashboard | localhost:4000/dev/dashboard | Runtime metrics, Oban queues |

### Alert Rules

Prometheus alert rules are defined in `infrastructure/docker/prometheus/alerts.yml`. Key alerts:

- Response time p99 > 300ms
- Memory usage > 1GB
- Run queue > 10 (BEAM scheduler overload)
- Database query > 1000ms
- Cache error rate spike

---

## Getting Help

1. Check [CONTEXT.md](../CONTEXT.md) for known gotchas and current system state
2. Check [STACK.md](../STACK.md) for technology decisions
3. Review the spec: `.kiro/specs/core-platform-foundation/`
4. API docs (dev only): `http://localhost:4000/docs`
