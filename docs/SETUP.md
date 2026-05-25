# Setup & Installation Guide

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Elixir | 1.15+ | Runs inside WSL2 on Windows |
| Erlang/OTP | 26+ | Installed alongside Elixir |
| Node.js | 18+ | LTS recommended |
| pnpm | 8+ | Workspace package manager |
| Docker & Docker Compose | Latest | For local services |
| WSL2 | Ubuntu 22.04+ | Required on Windows for Elixir |

### Windows-Specific Setup

The Elixir API runs inside WSL2. All `mix` commands must go through the helper script:

```bash
bash run_in_api.sh mix <command>
```

Never run `mix` directly from PowerShell.

**WSL2 port forwarding** — Phoenix binds inside WSL2 at its own IP. To reach `localhost:4000` from Windows:

```powershell
# Run as Administrator
$wslIp = (wsl hostname -I).Trim().Split(" ")[0]
netsh interface portproxy add v4tov4 listenport=4000 listenaddress=127.0.0.1 connectport=4000 connectaddress=$wslIp
```

The WSL IP changes on restart. Add this to your PowerShell `$PROFILE` for persistence.

---

## 1. Clone & Install Dependencies

```bash
git clone <repo-url> && cd ZENY

# Frontend/workspace dependencies
pnpm install

# Backend dependencies (via WSL)
bash run_in_api.sh mix deps.get
```

If `bcrypt_elixir` fails to compile:

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
```

---

## 2. Start Local Services (Docker Compose)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

This starts:

| Service | Port | Purpose |
|---------|------|---------|
| PostgreSQL 16 | 5432 | Primary database |
| Redis 7 | 6379 | Cache, rate limiting, sessions |
| Meilisearch 1.11 | 7700 | Full-text search |
| Mailhog | 8025 (UI), 1025 (SMTP) | Email testing |
| Prometheus | 9090 | Metrics collection |
| Grafana | 3002 | Dashboards |
| Jaeger | 16686 (UI), 4318 (OTLP) | Distributed tracing |

Verify all services are healthy:

```bash
docker compose -f infrastructure/docker/docker-compose.yml ps
```

---

## 3. Environment Configuration

```bash
# Copy the template
cp .env.example .env
```

**Required variables for local development** (most defaults work out of the box):

| Variable | Default | Notes |
|----------|---------|-------|
| `DATABASE_URL` | `postgresql://postgres:postgres@localhost:5432/zeny_dev` | Matches Docker Compose |
| `SECRET_KEY_BASE` | — | Generate with `bash run_in_api.sh mix phx.gen.secret` |
| `REDIS_URL` | `redis://localhost:6379/0` | Matches Docker Compose |
| `MEILISEARCH_URL` | `http://localhost:7700` | Matches Docker Compose |
| `MEILISEARCH_API_KEY` | `masterKey` | Matches Docker Compose default |
| `ENCRYPTION_KEY` | — | 32-byte base64 key for 2FA secrets |

Generate secrets:

```bash
bash run_in_api.sh mix phx.gen.secret   # SECRET_KEY_BASE
openssl rand -base64 32                  # ENCRYPTION_KEY
```

See `.env.example` for the full list of variables including OAuth, SMS, payments, and monitoring.

---

## 4. Database Setup

```bash
# Create database, run migrations, seed dev data
bash run_in_api.sh mix ecto.setup
```

This runs:
1. `mix ecto.create` — creates the `zeny_dev` database
2. `mix ecto.migrate` — applies all Ecto migrations
3. `mix run priv/repo/seeds.exs` — seeds development data

**Seed data includes**: sample users with known credentials, companies, venues, and events in various visibility states. Seeds are idempotent and safe to re-run.

To reset the database completely:

```bash
bash run_in_api.sh mix ecto.reset
```

---

## 5. Start Development Servers

**Backend API:**

```bash
bash run_in_api.sh mix phx.server
```

API available at `http://localhost:4000`. GraphiQL at `http://localhost:4000/graphiql`.

**Web platform:**

```bash
pnpm exec nx run web:dev
```

Available at `http://localhost:3000`.

**Backoffice:**

The administrative area is served by the same web process. Start `web:dev` and open `http://localhost:3000/backoffice`.

---

## 6. Verify Installation

```bash
# Backend compiles without warnings
bash run_in_api.sh mix compile --warnings-as-errors

# Backend tests pass
bash run_in_api.sh mix test.fast

# Frontend lints and typechecks
pnpm exec nx affected --target=lint
pnpm exec nx affected --target=typecheck
```

---

## Service URLs (Local Development)

| Service | URL |
|---------|-----|
| API | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Web | http://localhost:3000 |
| Backoffice | http://localhost:3000/backoffice |
| Mailhog UI | http://localhost:8025 |
| Meilisearch | http://localhost:7700 |
| Jaeger UI | http://localhost:16686 |
| Grafana | http://localhost:3002 |
| Prometheus | http://localhost:9090 |
| LiveDashboard | http://localhost:4000/dev/dashboard |
