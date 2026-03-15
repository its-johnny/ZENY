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

Status: in progress

- [x] Venue management
- [ ] Event management
- [ ] Event listing and filtering
- [ ] Event search (Meilisearch)
- [ ] GraphQL schema for events and venues
- [ ] Event checkpoint

---

## Phase 5 — Frontend Applications

Status: not started

- [ ] Next.js web platform scaffold
- [ ] Authentication UI (web)
- [ ] Event browsing UI (web)
- [ ] Manager dashboard (web)
- [ ] Expo consumer app scaffold
- [ ] Expo manager app scaffold

---

## Phase 6 — Security Hardening

Status: not started

- [ ] Rate limiting (Hammer + Redis)
- [ ] GraphQL security (depth limits, complexity, introspection off)
- [ ] CSRF and XSS protections
- [ ] HTTPS and transport security
- [ ] Anti-scraping measures
- [ ] Security audit

---

## Phase 7 — Production Readiness

Status: not started

- [ ] Kubernetes manifests
- [ ] Environment configuration for staging/prod
- [ ] Database seeding for development
- [ ] Performance testing and optimization
- [ ] Monitoring and alerting setup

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
