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

### Fixed

- None yet.
