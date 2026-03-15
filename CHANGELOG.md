# CHANGELOG.md

All notable changes to this project will be documented in this file.

## [Unreleased]

### Added

- Initial planning document: plan-zeny.prompt.md
- Documentation baseline files:
  - STACK.md
  - DOCS.md
  - CONTEXT.md
  - AGENTS.md
  - ROADMAP.md
  - TFG.md
  - SCANNER_BEHAVIOUR.md
- Nx workspace bootstrap files:
  - nx.json
  - nx
  - nx.bat
  - .nx/
- Root Node workspace and scripts:
  - package.json
  - npm workspaces for apps/_ and packages/_
- Monorepo directory skeleton:
  - apps/
  - packages/
  - infrastructure/
  - docs/
  - scripts/
  - .github/workflows/
- App-internal directory skeleton:
  - apps/api/lib/zeny/* domains
  - apps/web/app route groups and component domains
  - apps/mobile-user route/component layout
  - apps/mobile-manager manager/scanner route layout
- Infrastructure and CI stubs:
  - infrastructure/docker/docker-compose.yml
  - infrastructure/docker/docker-compose.prod.yml
  - .github/workflows/api.yml
  - .github/workflows/web.yml
  - .github/workflows/mobile-user.yml
  - .github/workflows/mobile-manager.yml
- `.gitkeep` placeholders across empty scaffold directories.
- TOTP package bootstrap stubs:
  - packages/totp/src/generate.ts
  - packages/totp/src/verify.ts
  - packages/totp/src/hash-cache.ts
  - packages/totp/src/offline.ts

### Changed

- README.md expanded with documentation map and bootstrap status.
- `ZenyWeb.Telemetry` updated to start `TelemetryMetricsPrometheus` reporter on port 9568.
- `ZenyWeb.HealthController` extended with Meilisearch connectivity check.
- `ZenyWeb.Router` extended with `GET /metrics` route.
- `Zeny.Application` wires `Zeny.TelemetryHandler.attach/0` on startup.
- `mix.exs` adds `telemetry_metrics_prometheus_core ~> 1.1`; removes duplicate `:finch` entry.

### Added (2026-03-15)

- `start.bat` — one-command local dev startup script (Docker services + API setup + server).
- `ZenyWeb.Metrics` — Prometheus metric definitions (requests, duration, connections, GraphQL errors).
- `ZenyWeb.MetricsController` — serves `GET /metrics` in Prometheus text format.
- `Zeny.TelemetryHandler` — telemetry handlers for Phoenix requests, slow Ecto queries (>1000ms), Oban jobs.
- Meilisearch config block in `config.exs` and `dev.exs`.

### Fixed (2026-03-15)

- `apps/api/priv/repo/migrations/20260313023827_create_two_factor_auth.exs` — removed redundant non-unique index on `user_id` (duplicate of the unique_index already present, per Windows gotcha #5).

---

## Phase 1 Checkpoint (2026-03-15)

### Verified

- `infrastructure/docker/docker-compose.yml` — all 4 services (PostgreSQL, Redis, Meilisearch, Mailhog) defined with health checks.
- All 14 required DB migrations present and correct: users, companies, venues, user_company_roles, events, refresh_tokens, sessions, two_factor_auth, password_reset_tokens, phone_verification_codes, audit_logs, invitations, oban_jobs.
- `ZenyWeb.HealthController` checks PostgreSQL, Redis (`:redix_pool_0`), and Meilisearch; returns 200/503 with per-service detail.
- `.github/workflows/api.yml` — compile, Credo strict, Dialyzer, `mix test --cover` all wired correctly.
- `mix compile --warnings-as-errors` — passes (exit 0).
- `mix credo --strict` — passes (exit 0).
- `mix test` — 14 tests, 0 failures.
