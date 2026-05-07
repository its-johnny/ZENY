# AGENTS.md — Cross-Tool Operating Manual for ZENY

> Operating instructions for **any AI agent** working on ZENY:
> Claude Code, Cursor, Codex, Gemini CLI, Kiro, OpenCode, Aider, GitHub Copilot, or any future tool.
>
> **Read this file FIRST, every session, before touching any code or docs.**

---

## What is ZENY?

ZENY is a **SaaS ticketing platform** for live events with fraud-resistant ticket validation.
Core differentiator: an **offline-capable scanner system** validating tickets via cryptographic hash caches without internet connectivity.

| Target | Value |
|--------|-------|
| Online ticket validation | <100ms p99 |
| Offline ticket validation | <50ms |
| Concurrent users | 50,000 |
| API response p99 | <300ms globally |

---

## ⚠️ Mandatory Read Order (every session, in this order)

1. **`AGENTS.md`** — this file (cross-tool operating manual)
2. **`CLAUDE.md`** — extended project guide + Claude-specific directives (still useful for any LLM — most rules apply universally)
3. **`STACK.md`** — technology decisions and rationale
4. **`CONTEXT.md`** — current system state: what is built, what is missing, known gotchas. **Never skip.**
5. **`ROADMAP.md`** — phase status and milestone focus
6. **`.kiro/specs/core-platform-foundation/tasks.md`** — active 11-phase implementation plan with checkboxes (find first unchecked task)
7. **`SCANNER_BEHAVIOUR.md`** — **only** when touching scanner / TOTP flows

> Do not skip `CONTEXT.md`. It tells you what is already built so you don't duplicate or contradict existing work.

---

## 🎯 The `.kiro/` Directory — Source of Truth

**`.kiro/` is the implementation source of truth for ZENY.**
Specs in `.kiro/specs/` define WHAT to build. Steering files in `.kiro/steering/` define HOW to build it.
**Both are non-negotiable.** Read the relevant ones before any code change.

### `.kiro/specs/core-platform-foundation/`

| File | Purpose |
|------|---------|
| **`tasks.md`** | The 11-phase implementation plan (16 weeks). Checkbox progress: `[x]` done, `[ ]` pending, `[~]` in progress, `[-]` partial. **Always check task status before starting** — never redo completed work. |
| **`requirements.md`** | Numbered user stories + acceptance criteria (80+ requirements). Tasks reference these by number (`_Requirements: 21.2, 21.9_`). |
| **`design.md`** | System architecture, data models, ER diagrams, API contracts, performance targets. The "why" behind every decision. |

**Workflow**:
```
Open tasks.md
  → find first unchecked task
  → cross-reference requirements.md for acceptance criteria
  → check design.md for contracts & data shapes
  → implement
  → verify (lint + typecheck + test)
  → mark task [x] in tasks.md
  → update CONTEXT.md if functional state changed
```

### `.kiro/steering/` — Non-Negotiable Conventions

| File | Governs |
|------|---------|
| **`elixir-conventions.md`** | Module structure, Ecto changesets, Oban workers, Absinthe resolvers, Windows/WSL gotchas |
| **`graphql-schema-rules.md`** | Naming conventions, **cursor pagination only** (Relay), structured errors, N+1 prevention via Dataloader |
| **`security-rules.md`** | bcrypt ≥12, RS256 JWT, rate limiting, audit logging — **always active** |
| **`test-patterns.md`** | StreamData property tests, ExMachina factories, 80%+ overall / 90%+ auth+scanner |
| **`scanner-context.md`** | Scanner = separate auth lane from user JWTs; online <100ms p99, offline <50ms |

> If a steering rule conflicts with what feels easier: **the steering rule wins**. Surface the conflict to the user, never silently violate.

---

## Repo Map

```
zeny/
├── apps/
│   ├── api/                       Elixir/Phoenix — GraphQL (Absinthe) + REST (scanner, webhooks)
│   ├── web/                       Next.js 14+ App Router — public site + dashboard (zeny.es)
│   ├── mobile-user/               Expo / React Native — consumer app (browse + buy + my tickets)
│   └── mobile-manager/            Expo / React Native — manager + offline-capable door scanner
│
├── packages/
│   ├── ui/                        shadcn/ui React components (Tailwind) → @zeny/ui
│   ├── types/                     Shared TypeScript types → @zeny/types
│   ├── api-client/                GraphQL client + typed operations → @zeny/api-client
│   ├── config/                    Shared ESLint, Prettier, tsconfig → @zeny/config
│   └── totp/                      TOTP / scanner crypto helpers → @zeny/totp (STUB — Phase 8+)
│
├── infrastructure/
│   ├── docker/                    docker-compose.yml (PostgreSQL, Redis, Meilisearch, Mailhog)
│   ├── k8s/                       Kubernetes manifests (skeleton)
│   └── nginx/                     Reverse proxy config
│
├── docs/                          Human-developer guides (setup, architecture, API reference)
│
├── .kiro/                         🎯 SOURCE OF TRUTH — see above
│
├── CLAUDE.md                      Extended project guide + Claude-specific directives
├── AGENTS.md                      🚪 This file
├── README.md                      Project overview + quickstart (human-friendly)
├── STACK.md                       Technology choices and rationale
├── CONTEXT.md                     Working memory — what's built, what's missing, gotchas
├── ROADMAP.md                     Phase tracking
├── SCANNER_BEHAVIOUR.md           Scanner mode functional contract
├── DOCS.md                        Documentation hub
├── CHANGELOG.md                   Release history
└── run_in_api.sh                  WSL helper for `mix` (path translation)
```

> Each app has its own `CLAUDE.md` (`apps/*/CLAUDE.md`) with component-specific context — read it before working on that app.

---

## Code Location Map (for fast orientation)

| Concern | Location |
|---------|----------|
| User auth, registration, sessions | `apps/api/lib/zeny/accounts/` |
| JWT tokens, OAuth, 2FA, key fetcher | `apps/api/lib/zeny/auth/` |
| Company management, invitations | `apps/api/lib/zeny/companies/` |
| Event CRUD, visibility, search | `apps/api/lib/zeny/events/` |
| Venue management | `apps/api/lib/zeny/venues/` |
| RBAC, permission checks | `apps/api/lib/zeny/authorization/` |
| Audit logging | `apps/api/lib/zeny/audit/` |
| File upload, image processing | `apps/api/lib/zeny/storage/` |
| Meilisearch HTTP client | `apps/api/lib/zeny/search.ex` |
| Background jobs (Oban) | `apps/api/lib/zeny/workers/` |
| GraphQL schema types | `apps/api/lib/zeny_web/schema/types/` |
| GraphQL resolvers | `apps/api/lib/zeny_web/resolvers/` |
| GraphQL middleware | `apps/api/lib/zeny_web/middleware/` |
| REST controllers (scanner, webhooks, health) | `apps/api/lib/zeny_web/controllers/` |
| Phoenix Channels (scanner real-time) | `apps/api/lib/zeny_web/channels/` |
| DB migrations | `apps/api/priv/repo/migrations/` |
| Web pages / routes | `apps/web/app/` |
| Web components | `apps/web/components/` |
| Web GraphQL access | `packages/api-client/` (NEVER inline GraphQL in pages) |
| Shared UI components | `packages/ui/src/` |
| Shared TS types | `packages/types/src/` |
| Scanner crypto helpers | `packages/totp/src/` (stub — Phase 8+) |
| Mobile screens | `apps/mobile-*/app/` |

---

## Tech Stack (authoritative — see `STACK.md` for rationale)

| Layer | Technology |
|-------|-----------|
| Monorepo | Nx + pnpm workspaces |
| Backend | Elixir 1.15+ / OTP 26+ / Phoenix 1.7+ |
| GraphQL | Absinthe + Absinthe Relay (cursor pagination) |
| REST | Phoenix controllers (scanner + payment webhooks only) |
| Background jobs | Oban (PostgreSQL-backed) |
| DB | PostgreSQL 15+ via Ecto |
| Cache / locks / rate-limit | Redis (Redix pool) |
| Search | Meilisearch |
| Email | Swoosh + Mailhog (dev) |
| Storage | ExAws + S3-compatible |
| Auth | Guardian (RS256 JWT) + bcrypt ≥12 |
| Web | Next.js 14+ App Router + TypeScript |
| Web UI | Tailwind CSS + shadcn/ui (`@zeny/ui`) |
| Web state | Apollo Client + Zustand |
| Web forms | react-hook-form + zod |
| Mobile | Expo SDK 52+ / Expo Router v4 + TypeScript |
| Mobile scanner camera | react-native-vision-camera |
| Mobile secure storage | expo-secure-store + expo-sqlite |
| Tests (Elixir) | ExUnit + StreamData (PBT) + ExMachina |
| Tests (TS) | Vitest / Jest + Playwright (E2E) |

---

## Commands

### Backend (Elixir / Phoenix) — always via WSL helper

```bash
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup            # create DB + migrations
bash run_in_api.sh mix ecto.reset            # drop + recreate
bash run_in_api.sh mix phx.server            # http://localhost:4000

bash run_in_api.sh mix test                  # full suite (~2 min, includes property tests)
bash run_in_api.sh mix test.fast             # unit only (~2 s, skips property tests)
bash run_in_api.sh mix test --only property
bash run_in_api.sh mix test --cover

bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix dialyzer
```

### JS/TS Workspace (Nx)

```bash
pnpm run lint                                 # all projects
pnpm run test                                 # all projects
pnpm run typecheck                            # tsc --noEmit all
pnpm run format:check
pnpm run format:write

pnpm exec nx run web:dev                      # http://localhost:3000
pnpm exec nx run mobile-user:start            # Expo dev server
pnpm exec nx run mobile-manager:start
pnpm exec nx run api-client:codegen           # regenerate typed GraphQL ops

pnpm exec nx affected --target=test           # CI optimization
```

### Local Services (Docker)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
docker compose -f infrastructure/docker/docker-compose.yml down
docker compose -f infrastructure/docker/docker-compose.yml down -v   # WIPES DATA
```

### One-shot Bootstrap (Windows)

```bat
start.bat
```

Initializes MSVC, starts Docker, runs Elixir setup, launches Phoenix.

### Service URLs

| Service | URL |
|---------|-----|
| Phoenix API | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Health | http://localhost:4000/health |
| Metrics | http://localhost:4000/metrics |
| Web | http://localhost:3000 |
| Backoffice | http://localhost:3001 |
| Mailhog UI | http://localhost:8025 |
| Meilisearch | http://localhost:7700 |
| PostgreSQL | localhost:5432 (db: `zeny_dev`, user: `postgres`) |
| Redis | localhost:6379 |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3002 (admin/admin) |
| Jaeger UI | http://localhost:16686 |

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

## Quality Gates (must all pass before a task is "done")

```bash
# Backend
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test

# JS/TS
pnpm exec nx affected --target=lint
pnpm exec nx affected --target=typecheck
pnpm exec nx affected --target=test
```

Plus:
- No hardcoded secrets, tokens, or passwords
- Security checks pass for any auth or scanner path touched
- Tests added for new functional changes
- `CONTEXT.md` updated when functional state changed

---

## Working Rules (universal — apply to any tool)

1. **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `perf:`, `ci:`. **Never add `Co-Authored-By` AI attribution.**
2. Small, atomic commits — one concern per commit.
3. Tests with every functional change. Mirror `lib/` structure under `test/`.
4. **Never hardcode secrets** — environment variables only.
5. Preserve role hierarchy: `SUPERADMIN > SUPPORT > COMPANY_ADMIN > MANAGER > USER`.
6. All company-scoped operations must verify company membership before mutation.
7. Backoffice privileged mutations must audit-log BEFORE execution.
8. Never expose internal error details to API consumers in production.
9. All DB operations via Ecto changesets — no raw SQL in application code.
10. All new Elixir modules need `@moduledoc` + `@doc` + `@spec` on public functions.
11. **Cursor pagination only** in GraphQL — no `offset`/`limit` (legacy violations are tracked in `CONTEXT.md`).
12. All GraphQL operations from `@zeny/api-client` — never inline GraphQL in web/mobile components.

---

## Security Rules (non-negotiable)

Follow `.kiro/steering/security-rules.md` always:

- **bcrypt cost ≥ 12** for all passwords (`Bcrypt.hash_pwd_salt/1`)
- **RS256 JWT** signed (never HS256). Access TTL: 15 min. Refresh TTL: 7 days.
- All tokens stored as **bcrypt hashes** in DB — never plaintext
- **Rate limit** all auth endpoints (5 attempts / 15 min per IP via Hammer + Redis)
- **GraphQL introspection disabled** in production. Query depth limit: 10.
- **All user input validated** via Ecto changesets / zod schemas before DB ops
- **Audit log BEFORE execution** for: login, logout, role change, password change, company create, event publish, account delete, 2FA enable/disable
- **Scanner tokens** are scoped per-event and stored hashed — they cannot access user account endpoints
- **Parameterized queries only** (Ecto handles this) — no string interpolation in queries
- **CSP, CSRF, HSTS** headers active. **EXIF stripping** on uploaded images.
- **Never log secrets** or return `password_hash` in responses

---

## Scanner Guardrails

If touching scanner mode or `packages/totp`:

1. **`SCANNER_BEHAVIOUR.md` is the contract** — do not deviate from it
2. Online and offline validation flows must be **behaviorally equivalent** (same audit trail)
3. Scanner tokens are **separate** from user JWT tokens — never mix the two
4. Every scan attempt — valid or invalid — must produce an **audit log entry**
5. Hash cache must use **AES-256-GCM in device secure storage** — never plain storage
6. Sync queue conflict resolution: **first timestamp wins** (server-side arbitration)
7. Token revocation must propagate in **<1 second** via Phoenix Channel

---

## Spec-Driven Development Rules

- **Always check task status** in `.kiro/specs/core-platform-foundation/tasks.md` before starting — never redo completed tasks
- Mark tasks `[~]` in_progress before starting, `[x]` completed when done
- Sub-tasks must all be done before marking the parent complete
- Optional tasks (marked `*`) can be skipped — note why in `CONTEXT.md`
- After completing a phase checkpoint, update `ROADMAP.md` phase status

---

## Documentation Update Rules (mandatory after functional changes)

| File | When to update |
|------|----------------|
| **`CONTEXT.md`** | After any functional change. Update "What Exists", "What Is Missing", "Known Gotchas". **Not a changelog — keep factual and current.** |
| **`ROADMAP.md`** | When a phase status or milestone progresses |
| **`STACK.md`** | When an architecture / technology decision changes |
| **`SCANNER_BEHAVIOUR.md`** | Before any scanner code change (this is the contract) |
| **`.kiro/specs/.../tasks.md`** | Tick off completed (sub-)tasks |
| **`CHANGELOG.md`** | On version bumps / releases |

**When NOT required**:
- Pure documentation edits
- Test-only changes with no functional impact
- Internal refactors with identical external behavior

---

## Critical Gotchas (READ BEFORE WORKING)

> Full list in `CONTEXT.md` and `CLAUDE.md`. Top recurring issues:

### Windows / WSL Environment

1. **Always use `bash run_in_api.sh mix <cmd>`** — direct `cd apps/api && mix` fails because `cwd` converts to a Windows path WSL cannot resolve
2. **Repo path contains `!TFG`** — triggers bash history expansion. Use the helper script
3. **Two Elixir installs**: WSL has 1.15+ via asdf, PowerShell may have 1.14. Mix MUST run in WSL
4. **bcrypt_elixir NIF** must be compiled separately for WSL/Windows. If errors: `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`
5. **No `&&` in shell commands** — use `cwd` param or PowerShell `Push-Location`/`Pop-Location`
6. **Heredocs in CRLF files** — strip with `~r/\r?\n/` not `"\n"`

### Elixir / Phoenix

7. **Redis pool**: `:redix_pool_0` through `:redix_pool_4`. Never `:redix`
8. **`:noproc` is an exit, not an exception** — add `catch :exit` alongside `rescue` for Redis calls
9. **Refresh tokens schema**: do NOT use `timestamps()` — only `created_at` exists. Use `field :created_at, :utc_datetime` with truncated explicit values
10. **Oban tests**: use `testing: :manual` in `config/test.exs` — `:inline` breaks `assert_enqueued/1`
11. **Oban migration**: must be created manually with `Oban.Migration.up(version: 12)`
12. **Gettext**: `use Gettext.Backend, otp_app: :zeny` (the older `use Gettext` is deprecated)
13. **Migrations**: `unique_index(:t,[:c])` and `index(:t,[:c])` collide — drop the redundant non-unique one
14. **Resource existence checks** before authorization in context functions (unknown ID → `:not_found`, not `:unauthorized`)

### Performance / Tests

15. **`mix test` is slow (~2 min)** — property tests do many bcrypt DB inserts. Use `mix test.fast` (~2 s) for unit tests only
16. **Meilisearch primary key**: with multiple `*_id` fields, add `?primaryKey=id` to POST endpoints — without it, HTTP 202 hides silent task failures
17. **Meilisearch HTTP 202 ≠ success** — always check task status: `curl http://localhost:7700/tasks/{uid}`. Use `wait_for_indexing()` polling in tests

### Frontend

18. **Cursor pagination**: api-client uses Relay shape `edges/node/cursor + pageInfo` (NOT legacy `items/total/hasNextPage`)
19. **`@zeny/ui` Form components** are minimal RHF wrappers — `FormField` is a passthrough; consuming app wires Controller / useFormContext
20. **Mobile token refresh** — known incomplete `refreshLink` in `apps/mobile-user/lib/apollo/client.ts` (deuda técnica documented in `CONTEXT.md`)

### Git Identity

21. **Never run `git config user.name/email`**. Never modify `.gitconfig`. Use existing Git config as-is.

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

## Context Management (delegate aggressively)

This project has significant depth. Protect the main context window by delegating exploratory/research work to subagents (where supported by the tool).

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
| Understanding scanner validation flow | Subagent (read `SCANNER_BEHAVIOUR.md` first) |
| Writing or refactoring code | Main session (post-summary) |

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

## Phase Status (snapshot — see `ROADMAP.md` for live)

| Phase | Status |
|-------|--------|
| Phase 1: Core Infrastructure | ✅ completed |
| Phase 2: Authentication & Authorization | ✅ completed |
| Phase 3: User & Company Management | ✅ completed |
| Phase 4: Event & Venue Management | ✅ completed |
| Phase 5: Search Integration (Meilisearch) | ✅ completed |
| Phase 6: Frontend Applications | 🚀 in progress (web ✅, mobile-user ✅, mobile-manager pending) |
| Phase 7: Background Jobs & Notifications | ⏳ planned |
| Phase 8: Security Hardening | ⏳ planned |
| Phase 9: Production Readiness | ⏳ planned |
| Phase 10+: Tickets, scanner runtime, marketplace | 📋 planned |

---

## Documentation Index (project-specific)

| File | Read when |
|------|-----------|
| `CLAUDE.md` | Always — extended project guide + agent directives |
| `STACK.md` | Tech / architecture decision questions |
| `CONTEXT.md` | Always — working memory |
| `ROADMAP.md` | Phase / milestone status |
| `SCANNER_BEHAVIOUR.md` | Touching scanner / TOTP code |
| `.kiro/specs/core-platform-foundation/tasks.md` | Always — find next task |
| `.kiro/specs/core-platform-foundation/requirements.md` | Acceptance criteria for current task |
| `.kiro/specs/core-platform-foundation/design.md` | Data model / contract / architecture |
| `.kiro/steering/elixir-conventions.md` | Writing Elixir |
| `.kiro/steering/graphql-schema-rules.md` | Touching GraphQL schema/resolvers |
| `.kiro/steering/security-rules.md` | Always when writing auth or sensitive code |
| `.kiro/steering/test-patterns.md` | Writing tests |
| `.kiro/steering/scanner-context.md` | Quick scanner reference |
| `apps/api/CLAUDE.md` | Working on the Elixir API |
| `apps/web/CLAUDE.md` | Working on the Next.js web app |
| `apps/mobile-user/CLAUDE.md` | Working on the consumer mobile app |
| `apps/mobile-manager/CLAUDE.md` | Working on the manager + scanner mobile app |
| `docs/guides/web-development.md` | Web component / page conventions |
| `docs/README.md` | Index of human-developer guides |

---

## Nx Workspace Guidelines

- For navigation/exploration: invoke the `nx-workspace` skill (when available) for project / target / dependency queries
- For scaffolding (apps, libs): invoke the `nx-generate` skill **first** before exploring
- For config options: check `nx_docs` or `--help` — never guess CLI flags
- Prefer `nx run` / `nx run-many` / `nx affected` over the underlying tooling (pnpm, mix)
- Prefix Nx with workspace package manager: `pnpm exec nx ...` (avoids globally-installed CLI)

### Nx Cloud

The workspace uses **Nx Cloud** for distributed caching. Results for `build`, `test`, `lint`, and `typecheck` are shared across machines and branches — unchanged tasks restore from cache in <1s.

- The runner is configured as `nx-cloud` in `nx.json`
- The access token lives in `.env` as `NX_CLOUD_ACCESS_TOKEN` — **never commit it to `nx.json`**
- On Windows/PowerShell, load the token before running Nx targets (add to `$PROFILE` for persistence)
- If a target fails with `FOREIGN KEY constraint failed` (SQLite): run `pnpm exec nx reset` and delete `.nx\cache` — the local cache is corrupted, the tests themselves are unaffected

---

## Tool-Specific Notes

| Tool | Notes |
|------|-------|
| **Claude Code** | Reads `CLAUDE.md` (full directives + hooks). Hooks enforce lint/typecheck on edit/stop. Can spawn subagents via Task tool. |
| **Cursor** | Reads `.cursor/rules/` if present, but `AGENTS.md` + `CLAUDE.md` are the canonical sources. Use `@` to attach `.kiro/specs/` files for context. |
| **Codex / Aider** | Read this file + `CONTEXT.md`. Implementation order from `tasks.md`. |
| **Gemini CLI** | Read this file. Skill auto-discovery via `.agents/skills/`. |
| **Kiro** | Reads `.kiro/specs/` and `.kiro/steering/` natively. Always check task status. |
| **OpenCode** | Reads `.opencode/agents/` for sub-agent definitions. Skill discovery via `.opencode/skills/`. |
| **GitHub Copilot** | Reads `.github/agents/` and `.github/skills/`. |

> **Regardless of tool**: the read order at the top of this file is the single source of truth. The `.kiro/` directory is non-negotiable.

---

## Known Risks

1. **Scanner offline conflict resolution correctness** (Phase 8+ — `packages/totp` not yet implemented)
2. **Multi-provider payment idempotency** (Stripe + Redsys + PayPal — Phase 7+)
3. **Performance under spikes** (50K users, <300ms p99) — load test before launch
4. **Security hardening completeness** before launch (Phase 8 — rate limit, depth limits, CSRF/XSS)
5. **bcrypt_elixir NIF** must be compiled separately for WSL and Windows native
6. **GraphQL schema drift** — legacy offset pagination violations tracked in `CONTEXT.md`

---

## TL;DR for any LLM landing here cold

1. Read `AGENTS.md` (this file) → `CLAUDE.md` → `CONTEXT.md` → `.kiro/specs/core-platform-foundation/tasks.md`
2. The `.kiro/` directory is the source of truth — specs + steering files are non-negotiable
3. Find first unchecked task in `tasks.md`, cross-reference `requirements.md` + `design.md`
4. Check the relevant `.kiro/steering/<topic>.md` for HOW to write that layer
5. Backend: always run `mix` via `bash run_in_api.sh`. Frontend: prefer `nx affected`
6. Cursor pagination only. Bcrypt ≥12. Audit log before execution. Never expose secrets.
7. Update `CONTEXT.md` and tick `tasks.md` when functional state changes.
8. Conventional Commits, no AI co-author attribution.