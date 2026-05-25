# STACK.md

## Purpose

This document captures the official technology choices for ZENY and why they were selected. It is the source of truth for architectural decisions before implementation.

## Final Decisions

### Monorepo

- Tool: Nx
- Reason:
  - Strong support for multi-app workspaces with shared packages.
  - Fast incremental builds and caching for CI.
  - Clear dependency graph for API, web, and both mobile apps.

### Backend

- Language/Framework: Elixir + Phoenix
- API: Absinthe GraphQL (primary) + REST (scanner and payment webhooks)
- Queue: Oban
- Reason:
  - Excellent concurrency model for high traffic event spikes.
  - Native real-time (Phoenix Channels) for scanner and dashboard updates.
  - Oban is reliable for retries, scheduled jobs, and async processing.

### Web

- Framework: unified Next.js App Router (`apps/web`) + TypeScript
- Styling/UI: Tailwind CSS v4 + `@zeny/ui` Liquid Glass components
- State: TanStack Query + Zustand
- Reason:
  - Strong DX and SSR/ISR support for SEO and performance.
  - Single deployment surface for public, manager, customer, and `/backoffice/*` admin routes.

### Mobile

- Apps:
  - apps/mobile-user (ZENY)
  - apps/mobile-manager (ZENY Manager)
- Stack: Expo + React Native + TypeScript + Expo Router
- Scanner camera: react-native-vision-camera
- Reason:
  - Fast delivery with Expo and EAS.
  - vision-camera is required for low-light and high-performance scanner mode.

### Shared Packages

- packages/ui
- packages/types
- packages/totp
- packages/api-client
- packages/config
- Reason:
  - Reduces duplication.
  - Keeps contracts (types, crypto helpers, API client) consistent across apps.

### Data Layer

- Primary DB: PostgreSQL
- Cache/locks/session/rate-limit: Redis
- Search: Meilisearch
- Analytics: ClickHouse (phase-gated)
- Files: S3-compatible storage
- Reason:
  - PostgreSQL provides transactional safety for ticketing and payments.
  - Redis supports low-latency counters, locks, and queue coordination.

### Authentication and Authorization

- JWT RS256 access/refresh with rotation
- OAuth: Google and Apple
- SMS OTP provider abstraction (Twilio/Vonage)
- Scanner token auth lane (no user account required)
- RBAC multi-tenant model per company
- Reason:
  - Strong separation between customer auth and scanner operational auth.

### Payments

- Providers in first milestone:
  - Stripe
  - Redsys
  - PayPal
- Pattern: PaymentProvider interface + adapter per provider
- Reason:
  - Uniform orchestration and easier fallback/routing by provider.

### Infra and Delivery

- Local: Docker Compose
- CI/CD: GitHub Actions (api, web, mobile-user, mobile-manager)
- Mobile CI: EAS Build
- Optional prod reference: Kubernetes manifests
- Reverse proxy: Nginx

## Security Baseline (Mandatory)

- bcrypt password hashing (cost >= 12)
- parameterized queries only
- CSP + CSRF + HSTS
- per-IP and per-user rate limits
- brute-force lockout and backoff
- GraphQL depth limits and disabled introspection in production
- scanner tokens hashed in DB
- encrypted hash cache in secure device storage

## Performance Targets

- Ticket purchase: <300ms p99
- Scanner verify online: <100ms target
- Scanner verify offline: <50ms target
- Dashboard update latency: <200ms

## Open Follow-ups

- Keep admin surfaces inside the `apps/web` `/backoffice/*` route namespace; do not reintroduce a standalone backoffice app.
- Finalize analytics ingestion timing (ClickHouse in later phase).
