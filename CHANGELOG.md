# CHANGELOG.md

All notable changes to this project will be documented in this file.

## [Unreleased]

### Bug Fixes
- Fixed ForceSSL test failures (task 89): added `config :zeny, :force_ssl, false` and `force_ssl: false` on `ZenyWeb.Endpoint` to `config/test.exs` so plain HTTP connections used by `Plug.Test` helpers are never redirected to HTTPS during tests. All 17 `ZenyWeb.Plugs.ForceSSLTest` tests now pass. Production behaviour (Requirement 25.1) is unchanged — `force_ssl: true` remains set in `config/prod.exs`.

### Phase 6: Frontend Applications
- Completed shared frontend packages: `@zeny/ui`, `@zeny/types`, `@zeny/api-client`, and `@zeny/config`.
- Clarified that Phase 6 is a functional checkpoint, not final product completion: web, backoffice, and mobile apps still need a post-backend product/UX pass.
- Built the Next.js web platform with auth, public event browsing, dashboard/account routes, profile management, company management, event management, and Relay-style cursor pagination updates.
- Built the Expo consumer app with auth, event browsing/search, profile/tickets screens, Apollo integration, secure token storage, and app-level error boundaries.
- Built the Expo manager app with auth, event/company/profile screens, Apollo integration, secure token storage, and test coverage; scanner runtime remains future scanner-domain work.
- Built the Next.js backoffice app with admin layout, SUPERADMIN/SUPPORT auth guard, users, companies, audit logs, health dashboard, role filtering, and event-management routes.
- Implemented WCAG AA accessibility work across web/mobile surfaces, including semantic markup, focus states, route-announcement fixes, form label/input wiring, and improved UI state handling.
- Added admin API/client support for user/company listing, audit-log enrichment, global-role updates, and backoffice pagination/filters.
- Migrated frontend consumers and API-client operations toward cursor pagination where backend support exists.
- Completed the frontend checkpoint with the local Playwright suite green: web 10/10 + backoffice 17/17 (27/27).

### Product Pending
- Ticket purchase, TOTP/rotating QR generation, scanner mode, offline validation, scanner sync conflict resolution, and production-grade mobile/web scanner UX remain pending.
- Current implementation focus is backend completion; app and web polish resumes after backend/API contracts are finished.

### Testing
- Tasks 70-72 are marked complete: API unit tests, property-based tests, GraphQL integration tests, and webhook integration tests are documented as done in `.kiro/specs/core-platform-foundation/tasks.md`.
- Task 73 is marked complete: Playwright E2E coverage for web and backoffice is in place, with stabilized auth/profile flows and seeded backoffice authentication.
- Added GraphQL resolver unit tests, full-stack GraphQL integration tests, webhook integration coverage, and focused regression tests for profile/current-user behavior.

### Phase 7: Background Jobs and Notifications
- Added notification preferences, notification-type preferences, and profile resolver support for preference management.
- Implemented image-processing worker improvements with variant generation, EXIF stripping behavior, and worker/property tests.
- Added telemetry around background jobs and notification/image-processing flows.
- Implemented and documented background-job domains now listed in `CONTEXT.md`: email workers, SMS/Twilio worker, webhook processing, token cleanup, database backup, data export, and session cleanup.
- Added webhook processing for Stripe, Redsys, PayPal, Revolut, Google Pay, and Apple Pay with signature verification and idempotent worker flow.

### Phase 8: Security Hardening
- Added rate limiting, bot detection, request validation, suspicious-activity monitoring, force-SSL support, security headers, auth honeypot checks, and web CSRF helpers.
- Added validation and sanitization modules, frontend sanitization helper, log filtering/sanitization, and SQL-injection audit documentation.
- Added file-upload security, MIME validation, secrets management, SSL/certificate docs, runtime environment validation, and security-focused test suites.
- Added broad property/unit coverage for validation, sanitization, file security, rate limiting, security headers, bot detection, suspicious activity, honeypot behavior, CSRF, and SQL-injection prevention.

### Phase 9: Monitoring and Observability
- Added structured JSON logging, request IDs, Sentry error tracking/context, error alerting, VM health metrics, and expanded Phoenix/Ecto/Oban/Finch telemetry.
- Added Prometheus and Grafana local monitoring stack, provisioned dashboard, alert rules, fixed Grafana datasource handling, and kept `/metrics` scrapeable without bot-detection interference.
- Added distributed tracing with OpenTelemetry, `Zeny.Tracing`, trace-context propagation, Jaeger all-in-one, start-script support, and trace IDs in logs/Sentry context.
- Added cache telemetry for hit/miss/error/memory/keyspace events, periodic cache measurements, LiveDashboard cache counters, and cache monitoring tests.
- Added production-readiness scaffolding: production docker-compose monitoring stack and Kubernetes API deployment manifest.

### Fixed
- Stabilized GraphiQL dev UI and monitoring test regressions.
- Fixed non-nullable GraphQL null errors for `created_at`, notification preferences, and notification-type preferences.
- Removed deprecated Sentry `included_environments` config and fixed telemetry run-queue stat handling.
- Fixed Grafana dashboard datasource and Prometheus query issues.
- Disabled the stale Codex `Stop` hook that displayed `Running final verification...` and returned invalid stop-hook JSON output.
- Stabilized frontend E2E authentication by serializing token refreshes, restoring the `currentUser` GraphQL query path, and hardening profile/backoffice test setup.

### Tooling
- Set up Nx Cloud workspace and self-healing CI support.
- Migrated the workspace to pnpm workspaces and updated root Nx/package configuration.
- Expanded `.gitattributes` and `.gitignore` for full monorepo coverage.
- Synchronized `AGENTS.md` and `CLAUDE.md` under 200 lines with Jaeger service URL and the supported local tooling set: IntelliJ, Kiro, VS Code, Cursor, OpenCode, and automation/test harnesses.
- Simplified agent skills and disabled fragile local hooks; generated TypeScript build info and local Claude lock files are no longer tracked.
- Organized repository tool folders around the supported set: IntelliJ/Kiro/VS Code/Cursor/OpenCode plus agent harnesses. Gemini, ATL, OMC local state, Visual Studio cache, and generated tool caches stay ignored.
- Synchronized OpenCode skills with the compact `.agents` and `.github` skill definitions.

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
