# CLAUDE.md — ZENY Project Guide for AI Agents

> **Purpose**: Single entry-point document for any LLM (Claude Code, Cursor, Codex, Gemini, Kiro, OpenCode) working on this repository.
> **Read this file FIRST, every session, before touching any code.**

---

## What is ZENY?

ZENY is a SaaS ticketing platform for live events with **fraud-resistant ticket validation**.
Core differentiator: an **offline-capable scanner system** that validates tickets via cryptographic hash caches without internet connectivity.

**Performance targets**:
- Online ticket validation: **<100ms p99**
- Offline ticket validation: **<50ms**
- Concurrent users: 50K
- API p99: **<300ms globally**

---

## ⚠️ Mandatory Read Order (every session)

Read these files **in order** before writing any code:

| Step | File | Why |
|------|------|-----|
| 1 | `CLAUDE.md` | This file — agent directives + project guide |
| 2 | `AGENTS.md` | Cross-tool operating instructions |
| 3 | `.kiro/specs/core-platform-foundation/tasks.md` | **Active 11-phase implementation plan with checkboxes** — find first unchecked task |
| 4 | `.kiro/specs/core-platform-foundation/requirements.md` | User stories + acceptance criteria for the task |
| 5 | `.kiro/specs/core-platform-foundation/design.md` | System architecture, data models, API contracts |
| 6 | `CONTEXT.md` | Working memory — what is built, what is missing, gotchas |
| 7 | `.kiro/steering/<relevant>.md` | Non-negotiable conventions for the layer you're touching |
| 8 | `SCANNER_BEHAVIOUR.md` | **Only** when touching scanner / TOTP code |

> **Never skip step 6 (`CONTEXT.md`)**. It tells you what is already built so you don't duplicate or contradict existing work.

---

## 🎯 The `.kiro/` Directory — Source of Truth

`.kiro/` is **the implementation source of truth** for ZENY. Everything you build must come from here.

### `.kiro/specs/core-platform-foundation/`

| File | Contents |
|------|----------|
| **`tasks.md`** | The 11-phase implementation plan. Each task is a checkbox `[x]` (done) / `[ ]` (pending) / `[~]` (in progress) / `[-]` (partial). **Always check task status before starting** — never redo completed work. |
| **`requirements.md`** | Numbered user stories with acceptance criteria (Requirement 1, 2, ... 80+). Tasks reference these by number (`_Requirements: 21.2, 21.9_`). |
| **`design.md`** | System architecture diagrams, ER models, API contracts, data shapes, performance targets. The "why" behind every decision. |

**Workflow**: Open `tasks.md` → find first unchecked task → cross-reference `requirements.md` for acceptance criteria → check `design.md` for contracts and data shapes → implement → mark task complete.

### `.kiro/steering/` — Non-Negotiable Conventions

| File | Governs |
|------|---------|
| **`elixir-conventions.md`** | Module structure, Ecto changesets, Oban workers, Absinthe resolvers, Windows/WSL gotchas |
| **`graphql-schema-rules.md`** | Naming, **cursor pagination only** (Relay), structured errors, N+1 prevention via Dataloader |
| **`security-rules.md`** | bcrypt ≥12, RS256 JWT, rate limiting, audit logging — **always active, non-negotiable** |
| **`test-patterns.md`** | StreamData property tests, ExMachina factories, 80%+ overall / 90%+ auth+scanner |
| **`scanner-context.md`** | Scanner = separate auth lane from user JWTs, online <100ms p99, offline <50ms |

> **These are NON-NEGOTIABLE.** If a convention conflicts with what feels easier, the convention wins. Flag the conflict to the user — never silently violate.

---

## Repo Map

```
zeny/
├── apps/
│   ├── api/                       Elixir/Phoenix — GraphQL (Absinthe) + REST webhooks + scanner endpoints
│   ├── web/                       Next.js 14+ (App Router) — public site + dashboard (zeny.es)
│   ├── mobile-user/               Expo/React Native — consumer app (browse + buy + my tickets)
│   └── mobile-manager/            Expo/React Native — manager + door scanner app (offline-capable)
│
├── packages/
│   ├── ui/                        shadcn/ui React components (Tailwind) — shared between web and storybook
│   ├── types/                     Shared TypeScript types (User, Event, Company, etc.)
│   ├── api-client/                GraphQL client + generated typed operations (codegen target)
│   ├── config/                    Shared ESLint, Prettier, tsconfig.base
│   └── totp/                      TOTP / scanner crypto helpers (currently stubs — Phase 8+)
│
├── infrastructure/
│   ├── docker/                    docker-compose.yml (PostgreSQL, Redis, Meilisearch, Mailhog)
│   ├── k8s/                       Kubernetes manifests (skeleton)
│   └── nginx/                     Reverse proxy config
│
├── docs/                          Human-developer guides (setup, architecture, deployment, troubleshooting)
│
├── .kiro/                         🎯 SOURCE OF TRUTH (specs + steering — see above)
│   ├── specs/core-platform-foundation/{tasks,requirements,design}.md
│   └── steering/{elixir-conventions,graphql-schema-rules,security-rules,test-patterns,scanner-context}.md
│
├── CLAUDE.md                      🚪 This file
├── AGENTS.md                      🚪 Cross-tool agent operating manual
├── README.md                      Human-friendly project overview + quickstart
├── STACK.md                       Technology choices and rationale
├── CONTEXT.md                     Working memory: what's built, what's missing, gotchas
├── ROADMAP.md                     Phase status tracking
├── SCANNER_BEHAVIOUR.md           Scanner mode functional contract (read before scanner work)
├── DOCS.md                        Documentation hub map
├── MEMORY.md                      Agent working memory (legacy — superseded by CONTEXT.md)
├── CHANGELOG.md                   Release history
└── run_in_api.sh                  WSL helper for `mix` commands (path translation)
```

> Each app (`apps/*/CLAUDE.md`) has its own component-specific guide. Read it before working on that app.

---

## Tech Stack (Authoritative)

| Layer | Technology | Why |
|-------|-----------|-----|
| **Monorepo** | Nx + pnpm workspaces | Multi-app caching, dependency graph |
| **Backend** | Elixir 1.15+ / OTP 26+ / Phoenix 1.7+ | Concurrency, Channels, fault tolerance |
| **GraphQL** | Absinthe + Absinthe Relay | Cursor pagination, Dataloader |
| **REST** | Phoenix controllers | Scanner endpoints + payment webhooks only |
| **Background Jobs** | Oban (PostgreSQL-backed) | Reliable retries, scheduled jobs |
| **DB** | PostgreSQL 15+ via Ecto | Transactional safety |
| **Cache / locks / rate-limit** | Redis (Redix pool) | Fast counters, session blacklist |
| **Search** | Meilisearch | Full-text, typo-tolerant |
| **Email** | Swoosh + Mailhog (dev) | Templated transactional email |
| **Storage** | ExAws + S3-compatible | Avatar/logo uploads, image variants |
| **Auth** | Guardian (RS256 JWT) + bcrypt ≥12 | Industry-standard, refresh rotation |
| **Web** | Next.js 14+ (App Router) + TypeScript | RSC, SSR/ISR, route groups |
| **Web Styling** | Tailwind CSS + shadcn/ui (`@zeny/ui`) | Consistent design system |
| **Web State** | Apollo Client (server) + Zustand (client) | Cache-aware GraphQL + lightweight UI state |
| **Web Forms** | react-hook-form + zod | Type-safe validation |
| **Mobile** | Expo SDK 52+ / Expo Router v4 + TypeScript | File-based navigation, EAS Build |
| **Mobile Scanner Camera** | react-native-vision-camera | Low-light, high-FPS QR detection |
| **Mobile Storage** | expo-secure-store + expo-sqlite | AES-256-GCM hash cache + sync queue |
| **Testing (Elixir)** | ExUnit + StreamData (PBT) + ExMachina | Property tests for critical paths |
| **Testing (TS)** | Vitest / Jest + Playwright (E2E) | Component + flow coverage |

---

## Commands

### Backend API (Elixir / Phoenix) — **always via WSL helper**

```bash
# Setup
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup            # create DB + run all migrations
bash run_in_api.sh mix ecto.reset            # drop + recreate DB
bash run_in_api.sh mix ecto.gen.migration <name>

# Development
bash run_in_api.sh mix phx.server            # http://localhost:4000

# Testing
bash run_in_api.sh mix test                  # full suite (~2 min, includes property tests)
bash run_in_api.sh mix test.fast             # unit tests only (~2 s, skips property tests)
bash run_in_api.sh mix test --only property  # property tests only
bash run_in_api.sh mix test --cover          # with coverage report

# Quality
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix dialyzer
```

### JS/TS Workspace (Nx) — Windows native or WSL

```bash
# Workspace-wide
pnpm run lint                                 # ESLint all projects
pnpm run test                                 # Test all projects
pnpm run typecheck                            # tsc --noEmit all
pnpm run format:check
pnpm run format:write
pnpm run graph                                # visualize dependency graph

# Single project
pnpm exec nx run web:dev                      # http://localhost:3000
pnpm exec nx run web:build
pnpm exec nx run mobile-user:start            # Expo dev server
pnpm exec nx run mobile-manager:start
pnpm exec nx run api-client:codegen           # regenerate GraphQL typed ops

# Affected only (CI optimization)
pnpm exec nx affected --target=test
pnpm exec nx affected --target=lint
```

### Nx Cloud (caché remota compartida)

El workspace usa **Nx Cloud** para caché distribuida. Los resultados de `build`, `test`, `lint` y `typecheck` se comparten entre máquinas y ramas — si el código no ha cambiado, el task se restaura de caché en <1s.

**Requisito**: la variable `NX_CLOUD_ACCESS_TOKEN` debe estar cargada antes de ejecutar cualquier target Nx. El token vive en `.env` (nunca en `nx.json`).

```powershell
# Cargar el .env en la sesión actual (PowerShell)
Get-Content .env | ForEach-Object {
  if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
    [System.Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), 'Process')
  }
}
```

Para cargarlo automáticamente en cada sesión, añádelo al `$PROFILE` de PowerShell (solo una vez):

```powershell
Add-Content $PROFILE "`n`$env:NX_CLOUD_ACCESS_TOKEN='<token>'"
```

**Si Nx falla con error SQLite (`FOREIGN KEY constraint failed`)**: la caché local está corrupta. Límpiala así:

```powershell
pnpm exec nx reset
Remove-Item -Recurse -Force ".nx\cache" -ErrorAction SilentlyContinue
```

Nx recreará la caché automáticamente en la siguiente ejecución. El error no afecta a los tests — Jest los ejecuta correctamente aunque Nx falle al guardar en caché.

### Local Services (Docker)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
docker compose -f infrastructure/docker/docker-compose.yml down
docker compose -f infrastructure/docker/docker-compose.yml down -v   # WIPES DATA
```

### One-shot bootstrap (Windows)

```bat
start.bat
```

Initializes MSVC, starts Docker, runs Elixir setup, launches Phoenix.

### Service URLs (local dev)

| Service | URL | Note |
|---------|-----|------|
| Phoenix API | http://localhost:4000 | |
| GraphiQL | http://localhost:4000/graphiql | Interactive GraphQL explorer |
| Health | http://localhost:4000/health | Returns 200/503 + per-service status |
| Metrics | http://localhost:4000/metrics | Prometheus scrape |
| Web | http://localhost:3000 | |
| Mailhog UI | http://localhost:8025 | Catches outgoing dev emails |
| Meilisearch | http://localhost:7700 | Search dashboard |
| PostgreSQL | localhost:5432 | DB: `zeny_dev`, user: `postgres` |
| Redis | localhost:6379 | |

---

## Architecture & Patterns

### Backend (Elixir / Phoenix)

**Module structure** (follow `.kiro/steering/elixir-conventions.md`):

```
apps/api/lib/
├── zeny/                          Pure business logic — no web concerns
│   ├── accounts/                  Auth, registration, sessions
│   ├── auth/                      Guardian, OAuth, 2FA, KeyFetcher
│   ├── companies/                 Company management, invitations
│   ├── events/                    Event CRUD, visibility, search
│   ├── venues/                    Venue management
│   ├── authorization/             RBAC, permission checks
│   ├── audit/                     Audit logging (log BEFORE execution)
│   ├── storage/                   File upload, image processing
│   ├── search.ex                  Meilisearch HTTP client
│   └── workers/                   Oban background jobs
│
└── zeny_web/                      Web layer — no business logic
    ├── schema/types/              Absinthe GraphQL type definitions
    ├── resolvers/                 GraphQL resolvers (call zeny/* contexts)
    ├── middleware/                Auth, error formatting
    ├── controllers/               REST controllers (scanner, webhooks, health)
    └── channels/                  Phoenix Channels (scanner real-time)
```

**Non-negotiable backend rules**:
- Every public module: `@moduledoc`. Every public function: `@doc` + `@spec`.
- All DB writes via Ecto changesets. Use `Ecto.Multi` for atomic multi-step operations.
- Resolvers **never** call `Repo` directly — go through context modules.
- N+1 prevention: use **Dataloader** for associations in resolvers.
- Errors: `{:ok, result}` / `{:error, reason}`. Use `with` for chains.
- **Cursor pagination ONLY** (Absinthe Relay `connection_field`) — see `graphql-schema-rules.md`.
- Audit log BEFORE the operation executes (not after).
- Resource existence checks BEFORE authorization (return `:not_found` not `:unauthorized` for unknown IDs).

### Frontend Web (Next.js)

**Route structure** (App Router with route groups):

```
apps/web/app/
├── (public)/        Event browsing, landing pages — unauthenticated
├── (auth)/          Login, register, password reset, OAuth callback, 2FA
├── (dashboard)/     Manager dashboard (COMPANY_ADMIN, MANAGER roles)
└── (account)/       User profile, orders, tickets, company management
```

**Frontend rules**:
- Server Components by default. `'use client'` only for forms, hooks, browser APIs.
- All GraphQL operations come from `@zeny/api-client` — **never write inline GraphQL** in pages/components.
- Forms: `react-hook-form` + `zod` schema validation.
- Styling: Tailwind + `@zeny/ui` components.
- State: Apollo Client (server state, cache) + Zustand (UI state, preferences).
- Detailed guide: `docs/guides/web-development.md`.

### Frontend Mobile (Expo)

- Navigation: Expo Router (file-based).
- Scanner camera: `react-native-vision-camera` (NOT `expo-camera` — required for offline + low-light).
- State: same as web (Apollo + Zustand).
- Token storage: `expo-secure-store`.
- Scanner hash cache: AES-256-GCM in `expo-secure-store`. Sync queue: `expo-sqlite`.

### Shared Packages

| Package | Purpose | Status |
|---------|---------|--------|
| `@zeny/ui` | shadcn/ui-style components, Tailwind config with brand colors | Complete |
| `@zeny/types` | Enums (Role, EventVisibility, ...), domain interfaces, API utility types | Complete |
| `@zeny/api-client` | Apollo Client + typed GraphQL operations + codegen | Complete (offset → cursor migration done) |
| `@zeny/config` | Shared ESLint base, Prettier, tsconfig.base | Complete |
| `@zeny/totp` | TOTP / scanner crypto helpers | **Stubs only — Phase 8+** |

---

## Critical Gotchas (READ BEFORE WORKING)

### Windows / WSL Environment

1. **Always use `bash run_in_api.sh mix <cmd>`** for Elixir commands. Direct `cd apps/api && mix` fails because the `cwd` parameter converts to a Windows path that WSL cannot resolve.
2. **Repo path contains `!TFG`** which triggers bash history expansion. Use the helper script or single-quote paths.
3. **Two separate Elixir installs**: WSL has 1.15+ via asdf, PowerShell may have older 1.14. Mix commands MUST run in WSL.
4. **bcrypt_elixir NIF**: must be compiled separately for WSL and Windows. If errors, run `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`.
5. **No `&&` in shell commands** — use `cwd` param in tool calls or PowerShell `Push-Location`/`Pop-Location`.
6. **Heredocs in CRLF files** — strip with `~r/\r?\n/` not `"\n"`.

### Elixir / Phoenix

7. **Redis pool names**: `:redix_pool_0` through `:redix_pool_4`. **Never** `:redix`.
8. **`:noproc` is an exit, not an exception** — add `catch :exit` alongside `rescue` for Redis calls.
9. **Refresh tokens schema**: do NOT use `timestamps()` — table only has `created_at`. Use `field :created_at, :utc_datetime` and pass truncated values explicitly.
10. **Oban tests**: use `testing: :manual` in `config/test.exs` so jobs are queryable with `assert_enqueued`. `:inline` breaks tests.
11. **Oban migration must be created manually**: `Oban.Migration.up(version: 12)` — not auto-created by `mix ecto.setup`.
12. **`use Gettext.Backend, otp_app: :zeny`** — `use Gettext` is deprecated.
13. **Migrations**: `unique_index(:t, [:c])` and `index(:t, [:c])` generate the same name — drop the redundant non-unique one.
14. **Resource existence checks** before authorization in context functions (unknown IDs → `:not_found`, not `:unauthorized`).

### Performance / Tests

15. **`mix test` is slow (~2 min)** because property tests do many DB inserts with bcrypt. Use `mix test.fast` (~2s) for unit tests only.
16. **Meilisearch primary key**: when documents have multiple `*_id` fields, add `?primaryKey=id` to POST endpoints. Without it, HTTP 202 hides silent task failures.
17. **Meilisearch HTTP 202 ≠ success** — always check task status: `curl http://localhost:7700/tasks/{uid}`. Use `wait_for_indexing()` polling in tests.

### Frontend (Web / Mobile)

18. **api-client is Relay-style cursor pagination**: `edges/node/cursor + pageInfo`, never `items/total/hasNextPage` (legacy).
19. **`@zeny/ui` Form components** are minimal RHF wrappers — `FormField` is a passthrough; consuming app wires `react-hook-form` Controller/useFormContext.
20. **Mobile token refresh**: `apps/mobile-user/lib/apollo/client.ts` has a known incomplete `refreshLink` (deuda técnica documented in `CONTEXT.md`).

---

## Security (Always Active — Non-Negotiable)

Follow `.kiro/steering/security-rules.md`:

- **bcrypt cost ≥ 12** for all passwords (`Bcrypt.hash_pwd_salt/1`)
- **RS256 JWT** with key rotation (`JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY` env vars). Never HS256.
- Access token TTL: **15 min**. Refresh token TTL: **7 days**. Refresh tokens stored as bcrypt hashes.
- **Parameterized queries only** (Ecto handles this). No string interpolation.
- **Rate limiting** on all auth endpoints (Hammer + Redis): 5 attempts / 15 min per IP.
- **Audit log BEFORE execution** for: login, logout, role change, password change, company create, event publish, account delete, 2FA enable/disable, backoffice mutations.
- **GraphQL** introspection disabled in production. Query depth limit: 10.
- **Scanner tokens** are a separate auth lane from user JWTs — never mix. Stored hashed.
- **CSP, CSRF, HSTS** headers active via security middleware.
- **EXIF stripping** on uploaded images. MIME validation server-side.
- **Never log secrets, tokens, or passwords**. Never return `password_hash` in API responses.

---

## Production Anti-Patterns (the 20 sinking-ship checklist)

> Before shipping ANY feature, verify it doesn't introduce one of these. AI agents are confidently wrong about all 20. Every PR must pass this gate.

| # | Anti-Pattern | ZENY Defense |
|---|--------------|--------------|
| 1 | **No rate limiting on API routes** | All auth endpoints rate-limited via Hammer + Redis (5/15min/IP, 3/hour/email for password reset). Apply same to any new mutation endpoint. |
| 2 | **Auth tokens in localStorage** (XSS = total compromise) | Web: httpOnly cookies. Mobile: `expo-secure-store` (Keychain/Keystore). **Never** `localStorage`. |
| 3 | **No input sanitisation on forms** (SQL injection still works in 2026) | Ecto changesets (backend) + zod schemas (web/mobile). NEVER string-interpolate into queries. |
| 4 | **Hardcoded API keys in frontend** | Env vars only. `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY`, `STRIPE_SECRET`, `MEILI_MASTER_KEY` — server-side only. Frontend gets `EXPO_PUBLIC_API_URL` and similar non-secrets. Validate on startup. |
| 5 | **Stripe webhooks without signature verification** | All payment webhooks (Stripe, Redsys, PayPal) MUST verify HMAC signatures before trusting payload. Idempotency key per provider event. |
| 6 | **No database indexing on queried fields** | Every Ecto migration adds indexes for: foreign keys, frequently queried columns, sorted columns, composite filters. Run `EXPLAIN ANALYZE` before merging slow queries. |
| 7 | **No error boundaries in the UI** | Web: Next.js `error.tsx` per route group. Mobile: `ErrorBoundary` class component wrapping `_layout.tsx`. White screens = users gone forever. |
| 8 | **Sessions that never expire** | Access JWT: 15 min TTL. Refresh: 7 days. Refresh token rotation on every use. Blacklist on logout (Redis). Auto-cleanup via Oban. |
| 9 | **No pagination on database queries** | **Cursor pagination ONLY** (Absinthe Relay `connection_field`). Never `Repo.all/1` without limits. Default page size: 20-50. |
| 10 | **Password reset links that don't expire** | `password_reset_tokens` table has `expires_at` (1h max). Single-use: revoke after consumption. Rate-limit 3/hour/email. |
| 11 | **No environment variable validation at startup** | Phoenix `runtime.exs` validates all required env vars at boot. Missing → crash with clear message, not silent breakage. |
| 12 | **Images uploaded directly to your server** | S3-compatible storage via ExAws. Image variants (thumb/small/medium) processed via Oban worker. EXIF stripped server-side. CDN in front (Phase 9). |
| 13 | **No CORS policy** | Phoenix `CORSPlug` configured with explicit allowed origins per environment. Never `Access-Control-Allow-Origin: *` for credentialed requests. |
| 14 | **Emails sent synchronously in request handlers** | All emails dispatched via Oban worker (async, retried with backoff). Request returns 200 immediately. |
| 15 | **No database connection pooling** | Ecto pool size configured per environment. Redis: Redix pool of 5 connections (`:redix_pool_0..4`). Monitor pool saturation via telemetry. |
| 16 | **Admin routes with no role checks** | `Zeny.Authorization` middleware on every privileged resolver. Role hierarchy: `SUPERADMIN > SUPPORT > COMPANY_ADMIN > MANAGER > USER`. Verify company membership for company-scoped ops. |
| 17 | **No health check endpoint** | `/health` returns 200/503 with per-service status (Postgres, Redis, Meilisearch). Wired to Kubernetes liveness/readiness (Phase 9). |
| 18 | **No logging in production** | `Zeny.TelemetryHandler` logs Phoenix requests, slow Ecto queries (>1000ms), Oban job lifecycle. Prometheus `/metrics` for SLO tracking. **Never log secrets, tokens, or PII**. |
| 19 | **No backup strategy on database** | Daily PostgreSQL snapshots + point-in-time recovery (Phase 9). Migration dry-run on staging before production. **Audit logs use `nilify_all` (immutable)**. |
| 20 | **No TypeScript on AI-generated code** | `tsc --noEmit` in CI quality gates. Never merge `any` without justification. `unknown` for untrusted input + safe narrowing. |

> When AI agents generate code, run through this list mentally before committing. Each one is a real production incident waiting to happen.

---

## Quality Gates (must pass before marking task done)

```bash
# Backend
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test

# JS/TS workspace
pnpm exec nx affected --target=lint
pnpm exec nx affected --target=typecheck
pnpm exec nx affected --target=test
```

Plus:
- No hardcoded secrets, tokens, or passwords
- Security checks pass for any auth or scanner path touched
- Tests added for new functional changes (mirror `lib/` structure under `test/`)
- `CONTEXT.md` updated when functional state changes

---

## Performance Targets (from `design.md`)

| Operation | Target |
|-----------|--------|
| Ticket purchase | <300ms p99 |
| Scanner verify (online) | <100ms |
| Scanner verify (offline) | <50ms |
| Search response | <100ms |
| Dashboard update latency | <200ms |
| API p99 globally | <300ms |
| Concurrent users | 50,000 |

---

## Working Rules

1. **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `perf:`, `ci:`. **Never add `Co-Authored-By` AI attribution.**
2. Small, atomic commits — one concern per commit.
3. Tests with every functional change (TDD-friendly: write the test, watch it fail, implement, watch it pass).
4. **Never hardcode secrets** — environment variables only.
5. Preserve role hierarchy: `SUPERADMIN > SUPPORT > COMPANY_ADMIN > MANAGER > USER`.
6. All company-scoped operations must verify company membership before mutation.
7. Backoffice privileged mutations must audit-log BEFORE execution.
8. Never expose internal error details to API consumers in production.
9. All DB operations via Ecto changesets — no raw SQL in application code.
10. All new Elixir modules need `@moduledoc` + `@doc` + `@spec` on public functions.
11. **Cursor pagination only** in GraphQL — no offset / limit (legacy violations are tracked technical debt).

---

## Spec-Driven Development Rules

- **Always check task status in `tasks.md` before starting** — never redo completed tasks.
- Mark tasks `[~]` (in_progress) before starting, `[x]` (completed) when done.
- Sub-tasks must all be done before marking the parent complete.
- Optional tasks (marked `*`) can be skipped — note why in `CONTEXT.md`.
- After completing a phase checkpoint, update `ROADMAP.md` phase status.
- Update `CONTEXT.md` when functional state changes (what now exists, new gotchas).

---

## Documentation Update Rules (mandatory after functional changes)

| File | When to update |
|------|----------------|
| **`CONTEXT.md`** | After any functional change. Update "What Exists", "What Is Missing", "Known Gotchas". **Not a changelog — keep factual and current.** |
| **`ROADMAP.md`** | When a phase status or milestone progresses |
| **`STACK.md`** | When an architectural / technology decision changes |
| **`SCANNER_BEHAVIOUR.md`** | First — before any scanner code change |
| **`.kiro/specs/.../tasks.md`** | Tick off completed sub-tasks |
| **`CHANGELOG.md`** | On version bumps / releases |

**When NOT required**:
- Pure documentation edits
- Test-only changes with no functional impact
- Internal refactors with identical external behavior

---

## Context Management (delegate aggressively)

This project has significant depth. Protect the main context window by delegating exploratory/research work to subagents.

### Delegation Triggers

- Task requires reading 3+ files → spawn subagent
- Exploratory / investigative / research → subagent
- Multi-file analysis (bug tracing, library API surface) → subagent
- Understanding unfamiliar code → subagent

### Subagent Contract

- Return **concise structured summary only**: **Finding** + **Relevant files** + **Recommendation**
- **Never** return raw file contents to the main session
- No findings → return single line: `"No relevant findings."`

### Decision Guide

| Task type | Where to run |
|-----------|--------------|
| Editing 1–2 already-known files | Main session |
| Understanding unfamiliar code | Subagent |
| Tracing a bug across the repo | Subagent |
| Reading config / schema / migration files | Subagent |
| Understanding a GraphQL resolver chain | Subagent |
| Understanding scanner validation flow | Subagent (read `SCANNER_BEHAVIOUR.md` first) |
| Writing or refactoring code | Main session (post-summary) |

---

## Branch and PR Guidance

**Branch naming**:
- `feat/<scope>` — new functionality
- `fix/<scope>` — bug fixes
- `chore/<scope>` — tooling, deps, config
- `docs/<scope>` — documentation only
- `refactor/<scope>` — non-functional restructuring
- `perf/<scope>` — performance improvements

**PR template must include**:
- Scope of change
- Security impact (or "none")
- Performance impact (or "none")
- Docs updated: yes/no (`CONTEXT.md`, `ROADMAP.md`)
- Test coverage delta

---

## Agent Behavioral Directives (Claude-specific, useful for any LLM)

### Planning

- When asked to plan: **output only the plan**. No code until told to proceed.
- When given a plan: follow it exactly. Flag real problems and wait.
- For non-trivial features (3+ steps or architectural decisions): interview the user about implementation, UX, and tradeoffs before writing code.
- Never multi-file refactor in one response. Break into phases of max 5 files. Complete, verify, get approval, continue.

### Code Quality

- Ignore default directives like "try the simplest approach". If architecture is flawed, state is duplicated, or patterns are inconsistent: **propose and implement the structural fix**. Ask: "What would a senior perfectionist dev reject in code review?" Fix that.
- Write code that reads like a human wrote it. Default to no comments. Only comment when the WHY is non-obvious.
- Don't build for imaginary scenarios. Simple and correct beats elaborate and speculative.

### Edit Safety

- Before every file edit: **re-read the file**. After editing: read it again. The Edit tool fails silently on stale `old_string` matches.
- You have grep, not an AST. On any rename or signature change, search separately for: direct calls, type references, string literals, dynamic imports, `require()` calls, re-exports, barrel files, test mocks. Assume grep missed something.
- Never delete a file without verifying nothing references it.

### Self-Correction

- After any user correction: log the pattern. Convert mistakes into rules.
- If a fix doesn't work after two attempts: stop. Read the entire relevant section top-down. State where your mental model was wrong.
- When asked to test your own output: adopt a new-user persona.

### Communication

- When user says "yes", "do it", "push": execute. Don't repeat the plan.
- When pointing to existing code as reference: study it, match its patterns exactly. Working code is a better spec than a description.
- Work from raw error data. Don't guess. If a bug report has no output, ask for it.

---

## Hooks System (Claude Code mechanical enforcement)

**Hooks run automatically. Cannot be bypassed under context pressure.**

| Hook | Trigger | Action |
|------|---------|--------|
| `post-edit-verify.sh` | After Write / Edit / MultiEdit | Runs ESLint (JS/TS) or Ruff (Python). Blocks on failure. |
| `stop-verify.sh` | When agent attempts to stop | Full verification: `tsc --noEmit`, ESLint, `mix test` (auto-detected). Blocks until green. |
| `truncation-check.sh` | After Grep / Bash | Detects >50K char truncation. Warns to read full file at saved path. |
| `block-destructive.sh` | PreToolUse for Bash | Blocks: `rm` on `/`, `~`, `$HOME`, `..` ; `DROP TABLE`/`TRUNCATE`/`DELETE` without WHERE ; `git push --force` ; reading `.env` files. |

If a hook blocks you, fix the underlying issue — don't try to circumvent.

---

## Documentation Index (project-specific)

| File | Read when |
|------|-----------|
| `STACK.md` | Tech / architecture decision questions |
| `CONTEXT.md` | Always (working memory) |
| `SCANNER_BEHAVIOUR.md` | Touching scanner / TOTP code |
| `ROADMAP.md` | Phase / milestone status questions |
| `.kiro/specs/core-platform-foundation/tasks.md` | Always (find next task) |
| `.kiro/specs/core-platform-foundation/requirements.md` | Acceptance criteria for a task |
| `.kiro/specs/core-platform-foundation/design.md` | Data model / contract / architecture |
| `.kiro/steering/elixir-conventions.md` | Writing Elixir code |
| `.kiro/steering/graphql-schema-rules.md` | Touching GraphQL schema/resolvers |
| `.kiro/steering/security-rules.md` | Always when writing auth or sensitive code |
| `.kiro/steering/test-patterns.md` | Writing tests |
| `.kiro/steering/scanner-context.md` | Quick scanner reference (full = `SCANNER_BEHAVIOUR.md`) |
| `apps/api/CLAUDE.md` | Working on the Elixir API |
| `apps/web/CLAUDE.md` | Working on the Next.js web app |
| `apps/mobile-user/CLAUDE.md` | Working on the consumer mobile app |
| `apps/mobile-manager/CLAUDE.md` | Working on the manager + scanner mobile app |
| `docs/guides/web-development.md` | Web component / page conventions |

---

## Nx Workspace Guidelines

- For navigation/exploration: invoke the `nx-workspace` skill (patterns for projects, targets, dependencies).
- For scaffolding: invoke `nx-generate` skill **first** before exploring.
- For config options: check `nx_docs` or `--help` — never guess CLI flags.
- Prefer `nx run` / `nx run-many` / `nx affected` over underlying tooling (npm, mix, etc.).
- Prefix Nx with workspace package manager: `pnpm exec nx ...`.

---

## Known Risks (track these)

1. **Scanner offline conflict resolution correctness** (Phase 8+ — `packages/totp` not implemented)
2. **Multi-provider payment idempotency** (Stripe + Redsys + PayPal — Phase 7+)
3. **Performance under spikes** (50K users, <300ms p99) — load test before launch
4. **Security hardening completeness** before launch (Phase 8 — rate limit, depth limits, CSRF/XSS)
5. **bcrypt_elixir NIF** must be compiled separately for WSL and Windows native
6. **GraphQL schema drift** — legacy offset pagination violations tracked in `CONTEXT.md`
