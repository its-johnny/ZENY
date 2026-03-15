# ROADMAP.md

Phase status and milestone tracking. See `.kiro/specs/core-platform-foundation/tasks.md` for the active task list.

---

## Phase 1 — Core Infrastructure

Status: in progress

- [x] Nx monorepo and project structure
- [x] Docker Compose development environment
- [x] Phoenix API application initialized
- [-] Database schema and migrations (in progress)
- [x] Redis caching and sessions
- [x] Health check and metrics endpoints
- [x] CI/CD pipeline (GitHub Actions)
- [ ] Project documentation
- [ ] Infrastructure checkpoint

---

## Phase 2 — Authentication and Authorization

Status: not started

- [ ] User registration
- [ ] JWT token generation and validation
- [ ] User authentication (login)
- [ ] Refresh token flow
- [ ] Password reset flow
- [ ] Phone verification with OTP
- [ ] Two-Factor Authentication (2FA)
- [ ] OAuth2 integration (Google, Apple)
- [ ] Role-Based Access Control (RBAC)
- [ ] Session management
- [ ] GraphQL authentication schema
- [ ] Auth checkpoint

---

## Phase 3 — User and Company Management

Status: not started

- [ ] User profile management
- [ ] File upload and storage
- [ ] Account deletion and data export
- [ ] Company creation and management
- [ ] Manager invitation system
- [ ] Audit logging
- [ ] GraphQL schema for users and companies
- [ ] User/company checkpoint

---

## Phase 4 — Event and Venue Management

Status: not started

- [ ] Venue management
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
