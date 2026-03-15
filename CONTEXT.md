# CONTEXT.md

This is working memory for agents. It captures what exists, what works, known gotchas, and what comes next. Not a changelog — keep it factual and current.

---

## What Exists Right Now

### Monorepo
- Nx workspace at root (`nx.json`, `nx`, `nx.bat`)
- npm workspaces: `apps/*`, `packages/*`
- Directory skeleton in place for all apps and packages (mostly `.gitkeep` placeholders)

### Backend API (`apps/api`)
- Phoenix 1.7 app with Absinthe, Guardian, Oban, Ecto, Redix, Hammer
- PostgreSQL via Ecto — migrations run, schema in place (users, companies, events, venues, auth tables, audit_logs, oban_jobs)
- Redis pool via Redix (5 connections: `:redix_pool_0` to `:redix_pool_4`)
- `GET /health` — checks PostgreSQL, Redis, Meilisearch; returns 200/503 with per-service detail
- `GET /metrics` — Prometheus scrape endpoint (also port 9568); tracks requests, duration, connections, GraphQL errors
- `Zeny.TelemetryHandler` — Phoenix request logging, slow Ecto query warnings (>1000ms), Oban job events
- Security headers middleware (CSP, HSTS, X-Frame-Options, etc.)
- Webhook controller stubs (Stripe, Redsys, PayPal)
- `start.bat` at repo root — starts Docker services, runs `mix deps.get` + `mix ecto.setup`, launches server

### CI/CD (`.github/workflows/`)
- `api.yml` — compile (warnings-as-errors), Credo strict, Dialyzer (PLT cached), `mix test --cover`, coverage artifact, PostgreSQL service container
- `web.yml` — Node lint, typecheck, build for `apps/web`; lint/typecheck shared packages; `hashFiles` guards
- `mobile-user.yml` — Node lint, typecheck, Expo export dry-run; `hashFiles` guards
- `mobile-manager.yml` — Node lint, typecheck, Expo export dry-run; `hashFiles` guards

### Infrastructure
- `infrastructure/docker/docker-compose.yml` — PostgreSQL, Redis, Meilisearch, Mailhog
- `infrastructure/k8s/` and `infrastructure/nginx/` — skeleton manifests

---

## What Does NOT Exist Yet

- `apps/web/package.json` — web app not scaffolded (CI guards handle this)
- `apps/mobile-user/package.json` — same
- `apps/mobile-manager/package.json` — same
- GraphQL schema — no types, queries, or mutations defined yet
- Authentication logic — no JWT generation, no login/register mutations
- RBAC — no authorization module or middleware
- Any business logic beyond health/metrics

---

## Known Gotchas (Windows + This Codebase)

1. Never use `&&` in shell commands — use `cwd` param in tool calls or PowerShell `Push-Location`/`Pop-Location`
2. Heredocs in CRLF files embed `\r\n` — strip with `~r/\r?\n/` not `"\n"` when building header values
3. Redis pool names are `:redix_pool_0` through `:redix_pool_4` — never `:redix`
4. `:noproc` is an exit, not an exception — always add `catch :exit` alongside `rescue` for Redis calls
5. `Redix.start_link/2` only accepts `(uri, opts)` — for keyword config use `start_link/1` with merged opts
6. `unique_index` and `index` on the same column generate the same name — remove the redundant non-unique one
7. Oban tables need their own migration: `Oban.Migration.up(version: 12)` — not created by `mix ecto.setup`
8. Use `use Gettext.Backend, otp_app: :zeny` — `use Gettext` is deprecated
9. `bcrypt_elixir` requires C build tools on Windows — use Docker or VS Build Tools

---

## Phase Status

| Phase | Status |
|---|---|
| Phase 1: Core Infrastructure | in progress — tasks 1–8 done, task 9 (checkpoint) pending |
| Phase 2: Authentication & Authorization | not started |
| Phase 3: User & Company Management | not started |
| Phase 4: Event & Venue Management | not started |
| Phase 5+ | planned |

---

## Next Up

- Task 9: Checkpoint — verify infrastructure setup end-to-end (docker-compose up, migrations, health check, CI)
- Then Phase 2: JWT auth with Guardian (RS256), user registration/login mutations, RBAC middleware
