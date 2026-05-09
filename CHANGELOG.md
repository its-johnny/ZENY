# CHANGELOG.md

All notable changes to this project will be documented in this file.

## [Unreleased]

### Phase 6: Frontend Applications (In Progress)
- Task 38: Set up shared packages (@zeny/ui, @zeny/types, @zeny/api-client, @zeny/config)
- Task 73: Playwright E2E coverage for web and backoffice is in place, with stabilized auth/profile flows and seeded backoffice authentication.

### Testing
- Tasks 70-72 are marked complete: API unit tests, property-based tests, GraphQL integration tests, and webhook integration tests are documented as done in `.kiro/specs/core-platform-foundation/tasks.md`.

### Changed
- Synchronized `AGENTS.md` and `CLAUDE.md` under 200 lines with Jaeger service URL and the supported local tooling set: IntelliJ, Kiro, VS Code, Cursor, OpenCode, and automation/test harnesses.
- Simplified agent skills and disabled fragile local hooks; generated TypeScript build info and local Claude lock files are no longer tracked.
- Organized repository tool folders around the supported set: IntelliJ/Kiro/VS Code/Cursor/OpenCode plus agent harnesses. Gemini, ATL, OMC local state, Visual Studio cache, and generated tool caches stay ignored.
- Synchronized OpenCode skills with the compact `.agents` and `.github` skill definitions.

### Fixed
- Disabled the stale Codex `Stop` hook that displayed `Running final verification...` and returned invalid stop-hook JSON output.
- Stabilized frontend E2E authentication by serializing token refreshes, restoring the `currentUser` GraphQL query path, and hardening profile/backoffice test setup.

---

## [Phase 5] - 2026-03-27 - Search Integration ✅ COMPLETE

### Added

#### Meilisearch Integration
- **`lib/zeny/search.ex`** (276 lines) — Full-featured Meilisearch HTTP client
  - `build_document/1`: Transform event structs to searchable documents with Unix timestamps
  - `build_filter/1`: Construct Meilisearch filter strings with mandatory `visibility = "published"` enforcement
  - `search_events/1`: Full-text search with optional filters (category, date range, company_id) and cursor pagination
  - `index_event/1`, `remove_event/1`: Document lifecycle (add/update, remove from index)
  - `bulk_index_events/1`: Batch index all published events for full resync
  - `configure_index/0`: Configure searchable, filterable, and sortable attributes
  - `wait_for_indexing/0`: Poll task API until async indexing completes

#### Background Job Workers
- **`lib/zeny/workers/search_index_worker.ex`** — Oban job for immediate event indexing
- **`lib/zeny/workers/search_sync_worker.ex`** — Oban job for periodic full resync (6-hour schedule)

#### GraphQL Integration
- **`searchEvents` query** with full-text search, filters (category, date range, company_id), and cursor pagination
- **`Events.search_events/1`** context function with automatic database fallback
- Resolver with Dataloader for N+1 prevention

#### Tests & Documentation
- **`test/zeny/search_test.exs`** — 17 integration tests (all passing, async: false for index safety)
- Updated **`CONTEXT.md`** with Meilisearch gotchas and implementation details
- Updated **`CLAUDE.md`** with search debugging methodology

### Fixed

#### Critical: Meilisearch Primary Key Inference Failure
- Added `?primaryKey=id` query parameter to document POST endpoints (`lib/zeny/search.ex` lines 59, 124)
- **Issue**: Documents with multiple `*_id` fields failed to index silently (HTTP 202 masked the failure)
- **Root cause**: Meilisearch couldn't auto-infer primary key
- **Fix**: Explicit `?primaryKey=id` parameter resolved the issue

### Configuration
- `config/test.exs` — Meilisearch integration + Oban `testing: :manual`
- `lib/zeny/application.ex` — SearchSyncWorker registration

### Test Results
✅ **Phase 5 Checkpoint**: 370 tests + 51 properties, **0 failures**

---

## [Unreleased Archive - Previous Phases]

### Added (Phase 1–4)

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
