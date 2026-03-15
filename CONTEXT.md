# CONTEXT.md

## Current State

Project is in planning/bootstrap stage.

Existing files at start:

- PROMPT.md
- README.md
- plan-zeny.prompt.md

## Locked Decisions

- Delivery strategy: architecture-first.
- Monorepo tool: Nx.
- First milestone includes Stripe + Redsys + PayPal.
- First milestone includes minimal internal backoffice.

## Architecture Intent

- Two mobile apps and one web platform sharing one backend API.
- Dedicated scanner token authentication lane for scanner mode.
- Real-time updates via Phoenix Channels.
- Offline-capable scanner with encrypted hash cache and sync queue.

## Phase Status Snapshot

- Phase A (Architecture baseline): completed (documentation baseline created)
- Phase B (Nx bootstrap): completed (Nx + infra + CI skeleton ready)
- Phase C onward: pending

## Latest Iteration Update (2026-03-13)

- Initialized Nx in repository root (`nx.json`, `nx`, `nx.bat`, `.nx/`).
- Added root Node workspace bootstrap (`package.json`, npm workspaces, Nx scripts).
- Created project structure skeleton:
  - apps/api
  - apps/web
  - apps/mobile-user
  - apps/mobile-manager
  - packages/ui
  - packages/types
  - packages/totp
  - packages/api-client
  - packages/config
  - infrastructure/docker
  - infrastructure/k8s
  - infrastructure/nginx
  - docs
  - scripts
  - .github/workflows
- Added initial Docker Compose baseline files for local/prod profiles.
- Added CI workflow stubs for api/web/mobile-user/mobile-manager.
- Added initial `packages/totp/src` interfaces and function stubs.
- Scaffolded app-internal directory topology for:
  - API domains (`accounts`, `events`, `tickets`, `marketplace`, `payments`, `companies`, `social`, `loyalty`, `queue`, `integrations`)
  - Web route groups and component domains
  - Mobile user and mobile manager route/component structures
- Added `.gitkeep` placeholders for empty scaffold directories.

## Known Risks

1. Scanner offline conflict resolution correctness.
2. Multi-provider payment idempotency and reconciliation.
3. Performance targets under concurrent spikes.
4. Security hardening completeness for launch.

## Latest Iteration Update (2026-03-15)

- Implemented health check endpoint (`GET /health`) checking PostgreSQL, Redis, and Meilisearch connectivity — returns 200/503 with per-service detail.
- Added Prometheus metrics endpoint (`GET /metrics`) via `telemetry_metrics_prometheus_core`; also exposes scrape port 9568. Tracks: `http_requests_total`, `http_request_duration`, `active_connections`, `graphql_errors`.
- Created `Zeny.TelemetryHandler` — attaches telemetry handlers for Phoenix request logging, slow Ecto query warnings (>1000ms), and Oban job completion/failure.
- Added `start.bat` in repo root for one-command local dev startup: starts Docker services, runs `mix deps.get` + `mix ecto.setup`, then launches `mix phx.server`.
- Added Meilisearch config to `config.exs` and `dev.exs`.

## Latest Iteration Update (2026-03-15) — Startup Fixes

### Bugs fixed to get the server running:

1. **Redix.start_link/2 wrong call signature** — `cache.ex` was calling
   `Redix.start_link([host: ..., port: ...], [name: ...])` but Redix 1.5.x
   `start_link/2` only accepts `(binary_uri, keyword)`. Fixed by merging all
   opts into one keyword list and calling `start_link/1`.

2. **Duplicate index in users migration** — `create_users.exs` created
   `unique_index(:users, [:email])` then `index(:users, [:email])` — same name,
   Postgres rejected it. Removed the redundant non-unique indexes (unique index
   already covers the lookup).

3. **Missing Oban migration** — `oban_jobs` table never existed. Added
   `20260315000000_add_oban_jobs_tables.exs` using `Oban.Migration.up(version: 12)`.
   Required `mix ecto.reset` to clear the dirty migration state.

4. **CSP header with Windows CRLF** — `security_headers.ex` heredoc had `\r\n`
   line endings on Windows. `String.replace("\n", " ")` left `\r` in the header
   value, causing `Plug.Conn.InvalidHeaderError`. Fixed with `~r/\r?\n/`.

5. **Health controller wrong Redis process name** — called `Redix.command(:redix, ...)`
   but the pool uses `:redix_pool_0` through `:redix_pool_4`. Also `:noproc` is
   an exit not an exception — added `catch :exit` alongside `rescue`.

6. **Gettext deprecated API** — `use Gettext, otp_app: :zeny` is deprecated.
   Changed to `use Gettext.Backend, otp_app: :zeny`.

7. **Unused `params` warnings as errors** — webhook controller stubs had `params`
   in all function heads. Prefixed with `_params`.

8. **Windows hook commands** — hooks used `cd apps/api && mix credo --strict`
   which fails on Windows. Replaced with PowerShell `Push-Location`/`Pop-Location`.

## Short-Term Next Steps

1. Start Phase 2: Authentication & Authorization (Task 10+).
2. Implement JWT auth with Guardian (RS256).
3. GraphQL schema — user registration and login mutations.
4. RBAC middleware for GraphQL.

## Update Policy

- Update this file on each meaningful iteration.
- Keep sections factual and timestamped in future updates.
