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

## Short-Term Next Steps

1. Start Phase C: auth and RBAC domain scaffolding (Task 10+).
2. Define backend API boundaries (GraphQL + scanner REST).
3. Add first runnable app-level targets to Nx projects.

## Update Policy

- Update this file on each meaningful iteration.
- Keep sections factual and timestamped in future updates.
