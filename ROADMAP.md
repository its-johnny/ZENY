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
- [ ] Product completion pass after backend stabilizes — polished unified web/mobile UX, ticket purchase, scanner screens, `/backoffice/*` admin verification, and production workflows

---

## Current Focus

Status: **Demo Ready** — Phase 17 (mobile rewrite) completed, Phase 18 (demo polish) completed, Phase 13 (i18n) in progress.

- All core features and ticketing scanner loops are fully operational and verified.
- The entire rotating QR validation happy path is Demo Ready.
- Next: Phase 18 (academic documentation & final TFG defense).
- Target deployment: local laptop or NAS (not AWS for TFG demo).
- This is a TFG project — demo-quality, not production-scale.

---

## Phase 10 — Testing and Documentation

Status: completed

- [x] Unit tests for all contexts
- [x] Property-based tests (StreamData)
- [x] GraphQL integration tests
- [x] E2E tests (Playwright)
- [x] Coverage reporting (CI artifacts)
- [x] API documentation (GraphQL SDL, OpenAPI)
- [x] Developer documentation (setup, architecture, deployment, troubleshooting)
- [x] Testing checkpoint

---

## Phase 11 — Production Readiness

Status: completed

- [x] Production infrastructure (Terraform: VPC, EKS, RDS Multi-AZ + replicas, ElastiCache Redis, S3+CloudFront CDN, Meilisearch)
- [x] Secrets management (AWS Secrets Manager, KMS encryption, ExternalSecrets Operator, auto-rotation for DB)
- [x] Production monitoring (Prometheus, Grafana, AlertManager, Blackbox Exporter, Fluent Bit → CloudWatch, CloudWatch Alarms)
- [x] Automated backups (AWS Backup daily/weekly, S3 cross-region replication, 30/90 day retention)
- [x] Backup restoration testing (automated monthly script, integrity checks)
- [x] Disaster recovery plan (RTO 4h, RPO 1h, runbooks, quarterly DR drills)
- [x] Scalability (stateless API verified, connection pooling, HPA 3-20 pods, distributed cache)
- [x] Load testing infrastructure (k6 scripts, 50k VU ramp-up, performance thresholds)
- [x] Security audit (OWASP Top 10 review, Sobelow, mix_audit, CodeQL, TruffleHog)
- [x] Dependency management (Dependabot, CI vulnerability scanning, update process)
- [x] CI/CD for production (staging auto-deploy, production manual approval, blue-green, rollback <15min)
- [x] Graceful degradation (Redis, Search, Email, Storage fallbacks + ServiceHealth GenServer)
- [x] Idempotency (Redis-backed keys, 24h TTL, Plug middleware, property tests)
- [x] Timezone handling (UTC storage, Zeny.Timezone module, frontend utils, property tests)
- [x] Production seeding (SUPERADMIN account, idempotent, documented)
- [x] Final production readiness checkpoint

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

Status: completed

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
- [x] Production readiness checkpoint

---

## Later Phases (planned)

### Phase 12 — Technical Debt & Hardening (Week 17)

Status: completed

- [x] Close API test coverage gap (target ≥ 80%)
- [x] Implement GraphQL depth/complexity limits
- [x] Fix ForceSSL test failures
- [x] Add missing GraphQL resolvers for mobile apps (myCompanyEvents, myCompany)

### Phase 13 — Internationalization & Translations (Week 18)

Status: in progress

- [ ] Backend i18n (Gettext, ES/EN locales, email templates)
- [ ] Web i18n (next-intl, language switcher)
- [x] Backoffice i18n (unified with web i18n under apps/web)
- [ ] Mobile i18n (expo-localization + i18next)

### Phase 14 — Deployment & Infrastructure (Week 19)

Status: completed

- [x] Local deployment (unified startup, production-like Docker build, demo seed)
- [x] NAS deployment (Docker Compose + Traefik/Caddy, auto-SSL, backup scripts)
- [x] AWS deployment documentation (full EKS vs single EC2, cost comparison)

### Phase 15 — Complete Frontend Applications (Weeks 20-22)

Status: completed

- [x] Web platform UX polish (landing page, event detail, dashboard, dark/light theme)
- [x] Consumer mobile app completion (OAuth, marketplace, artist profiles, animations, infinite scroll)
- [x] Manager mobile app completion (venue picker, stats, dashboard)
- [x] Backoffice improvements (charts, bulk actions, CSV export)

### Phase 16 — Ticket System & Scanner (Weeks 23-25)

Status: completed

- [x] Ticket types and pricing (DB schema, CRUD, GraphQL)
- [x] Ticket purchase flow (Stripe, QR generation, confirmation)
- [x] Scanner mode (packages/totp, offline hash cache, sync pipeline)
- [x] Scanner UI (camera QR reader, result overlay, offline indicator)
- [x] Real-time ticket revocation (Phoenix Channels)

### Phase 17 — Mobile Apps Rewrite (Completed)

Status: completed

- [x] Expo Router v4 navigation structure (mobile-user: 4 tabs + all routes)
- [x] Expo Router v4 navigation structure (mobile-manager: 4 tabs + scanner/manager groups)
- [x] Dependencies installed (Reanimated, QR, haptics, fast-check, noble crypto, vision-camera, SQLite)
- [x] Zod validation schemas
- [x] Apollo Client with auth/refresh links
- [x] Auth Store (Zustand)
- [x] i18n setup (i18next)
- [x] Auth screens (login, register, OAuth, guard)
- [x] Event browsing screens (home, search, detail, profile)
- [x] Purchase Store (Zustand) with polling logic
- [x] Purchase screens (selection, confirmation)
- [x] QR generation module (lib/qr/generate.ts — TOTP RFC 6238)
- [x] Tickets Store + ticket detail with rotating QR
- [x] Scanner Store (Zustand) — full state machine
- [x] Scanner crypto (AES-256-GCM + HKDF decryption)
- [x] Scanner screens (activate, scan with camera)
- [x] Scanner offline validation (SQLite local-log)
- [x] Scanner online validation (REST API client)
- [x] Phoenix Channel integration (lib/scanner/channel.ts)
- [x] Sync queue with retry (syncPending in store)
- [x] Connectivity management (setConnectivity in store)
- [x] Push notifications (lib/notifications/ + hooks/useNotifications.ts)
- [x] Notification routing (lib/notifications/router.ts + useNotifications integration)
- [x] Manager dashboard + event management + company screens
- [x] Property tests: P6, P7, P8, P11, P12, P13, P14 (7/16 passing)
- [x] Auth Store unit tests (11 tests)
- [x] Purchase Store unit tests (14 tests)
- [x] Fix @noble/ciphers ESM issue in Jest (transformIgnorePatterns + testPathIgnorePatterns)
- [x] Scanner property tests: P1, P2, P3, P4, P5, P9, P10, P16 (8/8 passing)
- [x] Property 15: Push notification routing test (6 tests passing)
- [x] Animations with Reanimated (scanner results, QR rotation crossfade, useReducedMotion)
- [x] Haptic feedback module (centralized — both apps)
- [x] Accessibility pass (labels, announcements, touch targets 44x44, accessibilityState)
- [x] Integration tests (21.6)

### Phase 18 — Demo Polish & TFG Presentation (Week 26)

Status: completed

- [x] Demo environment (seed data: users, company, venue, event, ticket types, scanner token)
- [x] EAS Build configuration (development APKs for Android)
- [x] Fix react-native-reanimated/worklets version conflict (4.2.1 → 4.3.1)
- [x] Auth UI redesign (ZENY branding #7B2FBE, dark theme, visible labels/placeholders)
- [x] Stripe test keys configured (.env)
- [x] Push notifications gracefully disabled (no Firebase crash)
- [x] OAuth gracefully disabled (no proxy error)
- [x] QoL (social sharing, onboarding polish)
- [x] Final web/mobile-demo polish (liquid-glass UI, reduced-motion accessibility, Jest+next-intl, dev refresh/health performance fixes, mobile error detail)
- [x] Final testing (load tests, E2E, security check)
- [x] TFG documentation (C4 diagrams, technical report, presentation materials)

### Phase 18 — TFG Academic Documentation (Weeks 27-28)

Status: pending

- [ ] TFG.md — Full memoria del proyecto (intro, market analysis, objectives, methodology, architecture, DB design, TOTP system, security, implementation, results, conclusions, bibliography)
- [ ] Manual_Tecnico.md — Installation, administration, API reference
- [ ] Manual_Usuario.md — Consumer, manager, and admin guides with screenshots
- [ ] Web-accessible docs and PDF generation
- [ ] Sustainability plan, employability section, English executive summary
- [ ] Presentation materials (slides, backup video, live demo script)
- [ ] All criteria from "Criterios Proyecto Transversal Integrador" addressed

### Phase 19 — Future Features (Out of TFG Scope, If Time Permits)

Status: pending (optional)

- [ ] Fan-to-Fan ticket marketplace
- [ ] Social features and groups
- [ ] Music integrations and recommendations
- [ ] Analytics dashboards and marketing tools
- [ ] Merch marketplace and seat selection
- [ ] NFC wallet prototype

### Phase 20 — Post-TFG Documentation Update (Week 29)

Status: pending (only if Phase 19 features are implemented)

- [ ] Update TFG.md with new features
- [ ] Update Manual_Tecnico.md
- [ ] Update Manual_Usuario.md
- [ ] Regenerate PDFs and web docs

---

## Changelog

- **2026-05-24**: Phase F completed — successfully executed the shadow backoffice migration by unifying all admin routes, layouts, and translations into `apps/web` under `/backoffice/*`. The standalone admin workspace was completely deleted.
- **2026-05-24**: Final cutover pass — removed legacy backoffice Docker/Kubernetes/script references and updated TFG-facing documentation to describe the unified `apps/web` `/backoffice/*` architecture.
- **2026-05-25**: TFG demo tooling — added `scripts/start_demo.ps1` / `scripts/start_demo.sh` (Docker + API + web + `mobile-demo` + demo accounts summary). NAS deploy builds only `zeny-api` + `zeny-web`; local startup scripts no longer reference `backoffice:dev` or port `:3001`.
- **2026-05-20**: Phase 17 mobile rewrite — fixed @noble/ciphers ESM issue (8 scanner property tests now pass), created P15 notification routing test, added Reanimated animations (scanner + QR rotation), centralized haptic feedback modules, accessibility pass (announcements, labels, 44x44 touch targets). All 16 property tests passing. mobile-manager: 11 suites/41 tests ✅. mobile-user: 16 suites/87 tests ✅. Both typecheck clean.
- **2026-05-10**: Backend dependency migration — Phoenix 1.8.7, Absinthe 1.10.2, Oban 2.22.1, Bandit 1.11, Swoosh 1.25.1, Image 0.67. Oban v14 migration applied. Credo --strict clean (3 pre-existing issues fixed). All gates green: compile, credo, 1203 tests/0 failures.
- **2026-05-10**: Major dependency migration completed — ESLint 9 (flat config), Apollo Client 4 (new import paths), Next.js 16 (async cookies), React Native 0.85 (@react-native/jest-preset), Expo SDK 55 (expo-file-system fixes). All typecheck (7/7), lint (5/5), and tests (158/158) passing. Commit `7715e1a`.
- **2026-05-10**: Phase 11 (Production Readiness) completed — Terraform IaC, K8s manifests, CI/CD pipeline, security audit, load testing, graceful degradation, idempotency, timezone handling, DR plan, backup automation.
- **2026-05-09**: Phase 10 (Testing & Documentation) completed — coverage reporting, API docs, developer docs.
- **2026-05-08**: Phase 9 (Monitoring & Observability) completed — OpenTelemetry, Prometheus, Grafana, Sentry, cache telemetry.
- **2026-05-07**: Phase 8 (Security Hardening) completed — rate limiting, bot detection, input validation, file security, secrets management.
- **2026-05-06**: Phase 7 (Background Jobs & Notifications) completed — Oban workers, email templates, SMS, webhooks.
