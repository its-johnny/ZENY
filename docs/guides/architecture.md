# Architecture Guide

**Status**: Phase 5 Complete (Search Integration) — Phase 6 In Progress (Task 39.5 Complete)

## System Overview

ZENY is a fraud-resistant SaaS ticketing platform with offline-capable scanner validation. The architecture spans:

- **Backend**: Elixir/Phoenix with GraphQL (Absinthe) + REST webhooks
- **Frontend**: Next.js 14+ web platform
- **Mobile**: Expo (React Native) for consumer ticketing and manager scanner apps
- **Search**: Meilisearch for full-text event discovery
- **Data**: PostgreSQL (Ecto ORM), Redis (caching & sessions), Oban (background jobs)

```
┌─────────────────────────────────────────────────────────┐
│                    Client Layer                          │
├──────────────────────┬──────────────────┬────────────────┤
│  Web Browser         │  Expo Mobile     │  Manager Door  │
│  (Next.js)           │  (React Native)  │  Scanner       │
│  Port 3000           │  Ports 8081+     │  (Offline)     │
└──────────────────────┴──────────────────┴────────────────┘
                         │
              ┌──────────┴──────────┐
              │                     │
          GraphQL              REST/Webhooks
          (Absinthe)           (Webhooks, Scanner Tokens)
              │                     │
┌──────────────┴─────────────────────┴──────────────────┐
│           Phoenix API (Port 4000)                      │
├───────────────────────────────────────────────────────┤
│  • Absinthe GraphQL schema + resolvers                 │
│  • REST controllers (scanner, webhooks, health)       │
│  • Phoenix Channels (real-time scanner updates)       │
│  • Oban background job queue                          │
│  • Audit logging (all mutations tracked)              │
└───────────────────────────────────────────────────────┘
         │          │           │            │
    ┌────┴──┐  ┌────┴──┐  ┌────┴──┐   ┌────┴──┐
    │        │  │        │  │        │   │        │
 PostgreSQL Redis Meilisearch Mailhog (dev email)
 (Data ORM) (Sessions) (Full-text search)
```

## Data Models

### Core Entities

| Entity | Purpose | Status |
|--------|---------|--------|
| **User** | Registration, authentication, profile | Phase 2 ✅ |
| **Company** | Event organizing entity | Phase 3 ✅ |
| **Event** | Ticketed event | Phase 4 ✅ |
| **Venue** | Physical location | Phase 4 ✅ |
| **Ticket** | Participant entry | Phase 4 ✅ |
| **ScannerToken** | Device authentication for offline scanning | Phase 2 ✅ |
| **RefreshToken** | OAuth refresh tokens | Phase 2 ✅ |
| **Session** | User login session | Phase 2 ✅ |
| **TwoFactorAuth** | 2FA backup codes | Phase 2 ✅ |
| **PhoneVerificationCode** | SMS OTP codes | Phase 2 ✅ |
| **AuditLog** | Immutable mutation tracking | Phase 3 ✅ |
| **ObanJob** | Background job queue | Oban ✅ |

### Authentication & Authorization

- **JWT RS256**: Access tokens (short-lived: 15 min) + refresh tokens (long-lived: 30 days)
- **RSA Key Pair**: Generated via `Zeny.Auth.KeyFetcher` agent; uses `JWT_PRIVATE_KEY`/`JWT_PUBLIC_KEY` env vars in production
- **RBAC Roles**: SUPERADMIN, ADMIN, MANAGER, USER
- **Company Scoping**: All operations respect company boundaries via `Zeny.Authorization` context
- **Account Lockout**: 5 failed login attempts → 15-minute lock (bcrypt cost ≥ 12)
- **2FA**: TOTP backup codes + phone verification (SMS via Twilio)

### Search (Phase 5)

- **Meilisearch HTTP Client**: `Zeny.Search` module (276 lines)
  - `build_document/1` — Event struct → searchable document (Unix timestamps)
  - `build_filter/1` — Query filters (category, date range, company_id, visibility enforcement)
  - `search_events/1` — Full-text search with cursor pagination
  - `index_event/1`, `remove_event/1` — Document lifecycle
  - `bulk_index_events/1` — Batch indexing for resync
  - `configure_index/0` — Index settings (searchable, filterable, sortable)
  - `wait_for_indexing/0` — Polling for async task completion

- **Background Workers**: Oban jobs
  - `SearchIndexWorker` — Immediate indexing when events published
  - `SearchSyncWorker` — Periodic full resync (6-hour schedule)

- **GraphQL Integration**: `searchEvents` query with full-text search, filters, cursor pagination, and database fallback on Meilisearch unavailability

## Authentication Flow

### User Registration & Login

```
User Input (email, password, username)
    ↓
POST /graphql { registerUser(...) }
    ↓
[Zeny.Accounts.register_user/1]
  • Validate email uniqueness
  • Hash password with bcrypt (cost ≥ 12)
  • Create User record
  • Audit log: registration event
    ↓
Generate token pair (access + refresh)
    ↓
Return: { user, accessToken, refreshToken }
```

### Login

```
POST /graphql { authenticateUser(email, password) }
    ↓
[Zeny.Accounts.authenticate_user/2]
  • Find user by email
  • Compare hashed password (Bcrypt.no_user_verify for timing safety)
  • Check account lockout (locked_until > now?)
  • If locked: return :error, :account_locked
  • If invalid: increment failed_login_attempts (cap at 5)
  • If valid: reset failed_login_attempts, create Session
  • Audit log: login event
    ↓
Return: { user, accessToken, refreshToken }
```

### Token Refresh

```
POST /graphql { refreshTokens(refreshToken) }
    ↓
[Zeny.Accounts.refresh_tokens/2]
  • Verify refresh token (Guardian.decode_and_verify)
  • Revoke old refresh token
  • Generate new pair (access + refresh)
  • Touch session last_active_at
  • Audit log: token refresh
    ↓
Return: { accessToken, refreshToken }
```

## Authorization Model

**RBAC Roles** (per company):
- **SUPERADMIN**: Full platform access (user management, audit logs)
- **ADMIN**: Company management (invite managers, view events)
- **MANAGER**: Event management (create/edit/publish events, view scanner tokens)
- **USER**: Participant (view own tickets, receive notifications)

**Enforcement**: All mutations check company ID match + user role in `Zeny.Authorization.check_permission/3`.

## Background Jobs (Oban)

**Queue Patterns**:

| Worker | Queue | Schedule | Idempotency | Purpose |
|--------|-------|----------|-------------|---------|
| `SendPhoneVerificationSms` | `:sms` | On-demand | `unique: [period: 60]` | Send OTP via Twilio |
| `SearchIndexWorker` | `:search` | On-demand | `unique: [period: 60]` | Index event immediately |
| `SearchSyncWorker` | `:search` | Cron: every 6h | `unique: [period: 60]` | Full Meilisearch resync |
| (Future) `SendEmailNotification` | `:email` | On-demand | `unique: [period: 60]` | Event notifications |
| (Future) `ScannerSyncJob` | `:scanner` | Periodic | `unique: [period: 300]` | Hash cache distribution |

**Key Pattern**: All workers are idempotent with `unique: [period: N]` to prevent duplicate execution. Configured with `testing: :manual` in `config/test.exs` so jobs are queryable via `assert_enqueued` in tests.

## GraphQL API

**Cursor Pagination (Relay Standard)**:
- All list queries use `connection_field` (not offset pagination)
- Returns: `{ edges: [{ cursor, node }], pageInfo: { hasNextPage, endCursor } }`
- Example: `searchEvents(query: "...", first: 20, after: cursor)`

**Error Shape**:
```elixir
{:error, "message", code}
# Example: {:error, "Invalid credentials", :unauthorized}
```

**Dataloader for N+1 Prevention**:
- Resolvers use Dataloader for associations (never `Repo.preload` in resolvers)
- Batches related queries automatically

**Introspection**: Disabled in production via security middleware.

## Testing Patterns

**Test Coverage**: 80%+ overall, 90%+ for auth + scanner critical paths

| Type | Tool | Count | Time |
|------|------|-------|------|
| Unit | ExUnit | 320+ | ~2s (mix test.fast) |
| Property | StreamData | 51 properties | ~89s total |
| Integration | Meilisearch | 17 | ~2s |
| **Total** | | 370+ | ~2 min (mix test) |

**Key Patterns**:
- ExMachina factories (`test/support/factory.ex`)
- StreamData for critical auth/scanner paths (50+ random cases per property)
- Integration tests use `async: false` for Meilisearch safety
- All mutations tested for audit log creation

## Deployment Model

**CI/CD Pipeline** (GitHub Actions):
- Compile + Credo strict linting
- Dialyzer type checking (PLT cached)
- `mix test --cover` (coverage report)
- Success → Preview deploy to Vercel (staging)
- Main branch → Production deploy

**Environment Config**:
- `config/config.exs` — base configuration
- `config/dev.exs` — development (localhost URLs, debug=true)
- `config/prod.exs` — production (compiled assets, error tracking)
- `config/test.exs` — test (Meilisearch integration, Oban manual mode)

## Known Gotchas & Patterns

See [MEMORY.md](../../MEMORY.md) and [.kiro/steering/](../../.kiro/steering/) for detailed conventions and gotchas.

### Key Patterns by Layer

**Elixir/Phoenix**:
- Contexts own all business logic (no raw Repo calls from resolvers)
- Changesets validate and document structure
- `Ecto.Multi` for multi-step DB operations (atomicity)
- Error tuples: `{:ok, result}` / `{:error, reason}`

**GraphQL (Absinthe)**:
- Cursor pagination ONLY (no offset)
- Dataloader for associations
- Resolvers delegate to contexts

**Testing**:
- Property tests with StreamData for critical paths
- ExMachina factories for reproducible test data
- Coverage targets: 80%+ overall, 90%+ auth+scanner

## Next Phase

**Phase 6**: Frontend Applications setup
- Initialize shared packages (@zeny/ui, @zeny/types, @zeny/api-client, @zeny/config)
- Scaffold web and mobile apps with API client integration

**Phase 7+**: Scanner offline system, payments, notifications, advanced features

## References

- **Authoritative Design**: [.kiro/specs/design.md](../../.kiro/specs/core-platform-foundation/design.md)
- **Tech Stack Rationale**: [STACK.md](../../STACK.md)
- **Elixir Conventions**: [.kiro/steering/elixir-conventions.md](../../.kiro/steering/elixir-conventions.md)
- **GraphQL Rules**: [.kiro/steering/graphql-schema-rules.md](../../.kiro/steering/graphql-schema-rules.md)
- **Security Rules**: [.kiro/steering/security-rules.md](../../.kiro/steering/security-rules.md)
- **Test Patterns**: [.kiro/steering/test-patterns.md](../../.kiro/steering/test-patterns.md)
