# Architecture Documentation

> For technology choices and justifications, see [STACK.md](../STACK.md).
> For current system state and known gotchas, see [CONTEXT.md](../CONTEXT.md).

---

## System Overview

ZENY is a SaaS ticketing platform for live events with fraud-resistant validation. The system is designed for:

- **50,000 concurrent users** during ticket drops
- **<300ms p99** API response times
- **<100ms** online scanner validation
- **<50ms** offline scanner validation

---

## Monorepo Structure

The project uses **Nx** for monorepo management.

```
ZENY/
├── apps/
│   ├── api/                    # Elixir/Phoenix backend (GraphQL + REST)
│   ├── web/                    # Next.js public site + dashboard
│   ├── backoffice/             # Next.js admin interface
│   ├── mobile-user/            # Expo consumer app
│   └── mobile-manager/         # Expo manager/scanner app
├── packages/
│   ├── ui/                     # Shared React components (shadcn/ui)
│   ├── types/                  # Shared TypeScript types & enums
│   ├── api-client/             # Apollo Client + GraphQL codegen
│   ├── config/                 # Shared ESLint, Prettier, TS configs
│   └── totp/                   # Scanner crypto helpers (pending)
├── infrastructure/
│   ├── docker/                 # Docker Compose + Prometheus/Grafana
│   ├── k8s/                    # Kubernetes manifests
│   └── nginx/                  # Reverse proxy config
└── docs/                       # Developer documentation
```

---

## Backend Architecture (`apps/api/`)

### Core Modules

| Module | Responsibility |
|--------|---------------|
| `Zeny.Accounts` | User registration, profile management |
| `Zeny.Auth` | JWT tokens, OAuth2, 2FA (TOTP) |
| `Zeny.Companies` | Company CRUD, manager invitations |
| `Zeny.Events` | Event CRUD, visibility, search indexing |
| `Zeny.Venues` | Venue management |
| `Zeny.Authorization` | RBAC enforcement, permission checks |
| `Zeny.Audit` | Immutable audit log |
| `Zeny.Storage` | S3 file uploads, image variants |
| `Zeny.Notifications` | Email (Swoosh), SMS (Twilio) |
| `Zeny.Cache` | Redis caching with telemetry |
| `Zeny.Tracing` | OpenTelemetry distributed tracing |
| `Zeny.Validation` | Input validation & sanitization |
| `Zeny.Search` | Meilisearch integration |

### GraphQL Schema Organization

```
lib/zeny_web/
├── schema.ex                   # Root schema
├── schema/types/               # Type definitions
├── resolvers/                  # Query & mutation resolvers
├── middleware/                 # Auth, rate limiting
└── plugs/                      # GraphQLContext, CSRF, tracing
```

### Background Processing

Oban handles async work with dedicated workers:

- Email delivery (welcome, password reset, invitations)
- SMS sending (OTP codes)
- Image processing (variants, EXIF stripping)
- Data export (GDPR)
- Session/token cleanup (scheduled)
- Webhook processing (payment providers)
- Search index sync (Meilisearch)

---

## Data Models

### Key Tables

| Table | Purpose |
|-------|---------|
| `users` | User accounts with auth, preferences, global role |
| `companies` | Tenant organizations |
| `user_company_roles` | Company-scoped role assignments (MANAGER, COMPANY_ADMIN) |
| `events` | Ticketed events with visibility states |
| `venues` | Physical locations for events |
| `refresh_tokens` | Hashed refresh tokens with device info |
| `sessions` | Active user sessions with device tracking |
| `two_factor_auth` | Encrypted TOTP secrets and backup codes |
| `audit_logs` | Immutable action log (7-year retention) |
| `invitations` | Manager invitation tokens (7-day expiry) |

### Key Relationships

- A **user** can belong to multiple **companies** with different roles
- A **company** owns many **events** and **venues**
- An **event** belongs to one **company** and optionally one **venue**
- **Venues** can be reused across multiple events

### Role Model

```
Global Roles (stored in users.global_role):
  SUPERADMIN → full system access
  SUPPORT    → read-only + support actions
  USER       → default, profile + event browsing

Company-Scoped Roles (stored in user_company_roles):
  COMPANY_ADMIN → full company management
  MANAGER       → event/venue management for assigned company
```

---

## Authentication Flow

### JWT Token Lifecycle

1. **Login** → API verifies credentials → returns `accessToken` (RS256, 15min) + `refreshToken` (7 days)
2. **Authenticated requests** → Bearer token in Authorization header → Guardian verifies signature
3. **Token refresh** → client sends refresh token → API issues new pair, invalidates old
4. **Logout** → refresh token revoked, session deleted

### Token Storage by Client

| Client | Access Token | Refresh Token |
|--------|-------------|---------------|
| Web | Memory only | httpOnly cookie |
| Backoffice | Memory only | httpOnly cookie |
| Mobile apps | Expo SecureStore | Expo SecureStore |

### OAuth2 (Google, Apple)

Uses `ueberauth` with provider strategies. OAuth creates/links accounts and issues ZENY JWT tokens.

### Two-Factor Authentication

- TOTP-based (30s step, 6 digits) using `nimble_totp`
- Required for MANAGER and COMPANY_ADMIN roles
- Backup codes generated at setup
- Secrets encrypted at rest with AES-256-GCM

---

## Authorization Model (RBAC)

Authorization is enforced via Absinthe middleware:

```elixir
field :create_event, :event do
  arg :input, non_null(:create_event_input)
  middleware Authorize, role: :manager
  resolve &Resolvers.Event.create/2
end
```

**Rules:**
- Company-scoped mutations verify user has the required role for that specific company
- Resource ownership is checked before modification
- SUPERADMIN bypasses all permission checks
- Authorization decisions are audit-logged

---

## Communication Patterns

| Pattern | Use Case |
|---------|----------|
| GraphQL | All client ↔ API communication (queries, mutations) |
| REST | Webhook reception from payment providers |
| WebSockets | Real-time updates via Phoenix Channels |
| Oban jobs | Async processing (email, SMS, image, webhooks) |

---

## Observability Stack

| Tool | Purpose | Local URL |
|------|---------|-----------|
| Prometheus | Metrics scraping | localhost:9090 |
| Grafana | Dashboards (response times, DB, cache) | localhost:3002 |
| Jaeger | Distributed tracing (OpenTelemetry) | localhost:16686 |
| Sentry | Error tracking & alerting | External service |
| LiveDashboard | Phoenix runtime metrics | localhost:4000/dev/dashboard |

The API exposes Prometheus metrics on port 9568 (`/metrics`). Structured JSON logs include `trace_id` for correlation.

---

## Deployment Topology

### Development

Docker Compose orchestrates PostgreSQL, Redis, Meilisearch, Mailhog, Prometheus, Grafana, and Jaeger. The API and frontend apps run on the host.

### Production (Target)

- **Kubernetes** cluster with auto-scaling API pods
- **Managed PostgreSQL** (RDS) with read replicas
- **Redis cluster** (ElastiCache) for caching and rate limiting
- **S3** for file storage with CDN
- **Separate Oban worker pods** for background processing
- **cert-manager** for automatic TLS certificate renewal
