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

Status: in progress

- [x] Next.js web platform (auth, events, profile, companies, event management, tests)
- [x] Consumer mobile app (Expo) — auth, event browsing, profile, tests
- [x] Manager mobile app (Expo) — auth, event management, company screens, tests
- [x] Backoffice app scaffold (Next.js 14, App Router, TailwindCSS, admin layout)
- [x] Backoffice auth guard (SUPERADMIN / SUPPORT role check)
- [x] Backoffice user management interface
- [x] Backoffice company management interface
- [x] Backoffice audit log viewer
- [x] Backoffice system health dashboard
- [ ] Accessibility features (WCAG AA)
- [ ] Frontend checkpoint

---

## Phase 7 — Background Jobs and Notifications

Status: not started

- [ ] Oban job queue configuration
- [ ] Email infrastructure (Swoosh, templates, workers)
- [ ] SMS notifications (Twilio)
- [ ] Webhook processing (Stripe, Redsys, PayPal)
- [ ] Notification preferences
- [ ] Image processing jobs
- [ ] Background jobs checkpoint

---

## Phase 8 — Security Hardening

Status: not started

- [ ] Rate limiting (Hammer + Redis)
- [ ] Anti-scraping measures
- [ ] Input validation and sanitization
- [ ] Security headers
- [ ] HTTPS and transport security
- [ ] File upload security
- [ ] Secrets management
- [ ] SQL injection prevention audit
- [ ] XSS protection
- [ ] CSRF protection
- [ ] Security checkpoint

---

## Phase 9 — Monitoring and Observability

Status: not started

- [ ] Structured logging (JSON format, request IDs)
- [ ] Error tracking (Sentry)
- [ ] Performance monitoring (telemetry, dashboards)
- [ ] Production readiness checkpoint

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
