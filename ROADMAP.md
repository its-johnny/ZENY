# ROADMAP.md

Phase status and milestone tracking. See `.kiro/specs/core-platform-foundation/tasks.md` for the active task list.

---

## Phase 1 — Core Infrastructure

Status: completed

- [x] Nx monorepo and project structure
- [x] Docker Compose development environment
- [x] Phoenix API application initialized
- [x] Database schema and migrations
- [x] Redis caching and sessions
- [x] Health check and metrics endpoints
- [x] CI/CD pipeline (GitHub Actions)
- [x] Project documentation
- [x] Infrastructure checkpoint

---

## Phase 2 — Authentication and Authorization

Status: completed

- [x] User registration
- [x] JWT token generation and validation
- [x] User authentication (login)
- [x] Refresh token flow
- [x] Password reset flow
- [x] Phone verification with OTP
- [x] Two-Factor Authentication (2FA)
- [x] OAuth2 integration (Google, Apple)
- [x] Role-Based Access Control (RBAC)
- [x] Session management
- [x] GraphQL authentication schema
- [x] Auth checkpoint

---

## Phase 3 — User and Company Management

Status: completed

- [x] User profile management
- [x] File upload and storage (23.5, 23.6 image processing tests deferred)
- [x] Account deletion and data export
- [x] Company creation and management
- [x] Manager invitation system
- [x] Audit logging
- [x] GraphQL schema for users and companies
- [x] User/company checkpoint (363 tests, 0 failures)

---

## Phase 4 — Event and Venue Management

Status: completed

- [x] Venue management
- [x] Event management
- [x] Event listing and filtering
- [x] GraphQL schema for events and venues
- [x] Event checkpoint

---

## Phase 5 — Search and Discovery

Status: completed

- [x] Meilisearch integration
- [x] Event indexing and removal
- [x] Full-text search with filters
- [x] Search fallback to database
- [x] Search checkpoint

---

## Phase 6 — Frontend Applications

Status: checkpoint complete, product apps not final

- [x] Next.js web platform (auth, events, profile, companies, event management, tests)
- [x] Consumer mobile app (Expo) — auth, event browsing, profile, tests
- [x] Manager mobile app (Expo) — auth, event management, company screens, tests
- [x] Backoffice app scaffold (Next.js 14, App Router, TailwindCSS, admin layout)
- [x] Backoffice auth guard (SUPERADMIN / SUPPORT role check)
- [x] Backoffice user management interface
- [x] Backoffice company management interface
- [x] Backoffice audit log viewer
- [x] Backoffice system health dashboard
- [x] Accessibility features (WCAG AA)
- [x] Backoffice deployment fixes (CORS, GraphQL context plug, route conflicts, schema fixes)
- [x] Frontend checkpoint — full local Playwright suite green: web 10/10 + backoffice 17/17 (27/27)
- [ ] Product completion pass after backend stabilizes — polished web/mobile/backoffice UX, ticket purchase, scanner screens, and production workflows

---

## Current Focus

Status: backend first

- Finish backend/API contracts and remaining checkpoints before expanding product UI work.
- After backend completion, return to web, backoffice, mobile-user, and mobile-manager for the final product pass.
- Core pending product work: ticket purchase, TOTP/rotating QR, scanner mode, offline validation, scanner sync conflict resolution, and production-grade scanner UX.

---

## Phase 7 — Background Jobs and Notifications

Status: substantially complete (Cerezo)

- [x] Oban job queue configuration
- [x] Email infrastructure (Swoosh, templates, workers — welcome, password reset, invitation, account deletion)
- [x] SMS notifications (Twilio worker)
- [x] Webhook processing (Stripe, Redsys, PayPal, Revolut, Google Pay, Apple Pay)
- [x] Notification preferences (granular email/push/sms/types management)
- [x] Image processing jobs (variants, EXIF stripping)
- [x] Unsubscribe flow (token-based one-click)
- [x] Token cleanup worker (Oban cron)
- [x] Database backup worker (Oban cron)
- [ ] Background jobs checkpoint

---

## Phase 8 — Security Hardening

Status: substantially complete (Cerezo)

- [x] Rate limiting (Hammer + Redis) — plugs implemented
- [x] Anti-scraping / bot detection plug
- [x] Input validation and sanitization modules (`Zeny.Validation`, `Zeny.Sanitization`)
- [x] Security headers plug (CSP, HSTS, X-Frame-Options, etc.)
- [x] Force SSL plug
- [x] File upload security (`Zeny.FileSecurity`)
- [x] Secrets management module (`Zeny.Secrets`)
- [x] SQL injection prevention audit (SECURITY_SQL_AUDIT.md)
- [x] Log sanitizer (prevent PII/token leakage in logs)
- [x] Request validator plug
- [x] Suspicious activity monitor plug
- [x] Auth resolver honeypot (register honeypot field)
- [x] CSRF protection (web app)
- [x] Comprehensive security test suite (property tests, SQL injection tests)
- [ ] GraphQL depth/complexity limits
- [ ] Security checkpoint

---

## Phase 9 — Monitoring and Observability

Status: substantially complete (Cerezo)

- [x] Structured logging (JSON format, request IDs — `Zeny.LogFormatter`, `RequestId` plug)
- [x] Error tracking (Sentry integration — `Zeny.ErrorTracker`, `SentryContext` plug)
- [x] Error alerting module (`Zeny.ErrorAlerting`)
- [x] Telemetry handler with structured event tracking (Phoenix, Ecto, Oban, Finch)
- [x] VM health metrics (memory + run queue monitoring with alerting thresholds)
- [x] Prometheus `/metrics` endpoint (port 9568)
- [x] Performance alerting (slow response >300ms, slow query >1000ms, high memory/CPU)
- [x] Performance dashboards (Grafana + Prometheus in docker-compose, provisioned dashboard)
- [x] Prometheus alert rules (HighP99ResponseTime, SlowDatabaseQueries, HighMemoryUsage, etc.)
- [x] Telemetry unit tests (28 tests, 0 failures)
- [x] Distributed tracing (OpenTelemetry — `Zeny.Tracing` + `TraceContextPlug`, Jaeger all-in-one, task 66)
- [x] Cache monitoring — `Zeny.Cache` telemetry events (hit/miss/error/memory/keyspace), periodic measurements (task 67)
- [x] Monitoring tests — 149 tests passing (error_tracker, error_alerting, tracing, trace_context_plug, sentry_context_plug, telemetry, cache_invalidation_property)
- [x] K8s API deployment manifest (`infrastructure/k8s/deployments/api-deployment.yaml`)
- [x] docker-compose.prod.yml (production monitoring stack with `--profile monitoring`)
- [ ] Production readiness checkpoint (Kubernetes full deploy, seeding, load testing)

---

## Later Phases (planned)

- Ticket purchase + TOTP QR
- Scanner mode (ZENY Manager) — offline validation, sync pipeline
- Fan-to-Fan marketplace
- Social features and groups
- Music integrations and recommendations
- Analytics dashboards and marketing tools
- Merch marketplace and seat selection
- NFC wallet prototype
