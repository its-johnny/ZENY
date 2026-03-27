# AGENTS.md

Operating instructions for ALL agents (Claude Code, Kiro, OpenCode, or any future tool) working on ZENY.
Read this file FIRST, every session, before touching any code or docs.

---

## Purpose

ZENY is a SaaS ticketing platform for live events with fraud-resistant ticket validation. Core differentiator: an offline-capable scanner system that validates tickets via cryptographic hash caches without internet connectivity — targeting <100ms online and <50ms offline validation at 50K concurrent users and <300ms p99 globally.

---

## Repo Map

```
apps/
  api/              Elixir/Phoenix — GraphQL (Absinthe) + REST webhooks
  web/              Next.js 14+ — web platform (zeny.es)
  mobile-user/      Expo/React Native — consumer ticketing app
  mobile-manager/   Expo/React Native — event manager + door scanner app
packages/
  ui/               shadcn/ui React components (Tailwind)
  types/            Shared TypeScript types
  api-client/       GraphQL client + generated types
  config/           Shared ESLint, Prettier, TS configs
  totp/             TOTP/scanner crypto helpers
infrastructure/
  docker/           Docker Compose (PostgreSQL, Redis, Meilisearch, Mailhog)
  k8s/              Kubernetes manifests
  nginx/            Reverse proxy config
docs/               Developer-facing guides — see docs/README.md for index
.kiro/              Specs + steering + hooks (implementation source of truth)
```

Each app has its own `CLAUDE.md` with component-specific context — read it before working on that app.

---

## Mandatory Read Order (every session)

Read IN ORDER before writing any code:

1. `AGENTS.md` — this file
2. `STACK.md` — technology decisions and rationale
3. `CONTEXT.md` — current system state: what is built, what is missing, known gotchas
4. `ROADMAP.md` — phase status and milestone focus
5. `SCANNER_BEHAVIOUR.md` — **only** when touching scanner or TOTP flows
6. `.kiro/specs/core-platform-foundation/tasks.md` — active implementation plan (check first for task status)

Do NOT skip `CONTEXT.md`. It tells you what is already built so you don't duplicate or contradict existing work.

---

## Active Specs — What to Build

`.kiro/specs/core-platform-foundation/` is the implementation source of truth:

| File | Purpose |
|------|---------|
| `requirements.md` | User stories + acceptance criteria: auth, multi-tenancy, RBAC, audit logging, scanner tokens, events, companies |
| `design.md` | System architecture, data models, API contracts, performance targets |
| `tasks.md` | **11-phase plan with checkbox progress** — always check this first |

**Workflow**: Open `tasks.md` → find first unchecked task → cross-reference `requirements.md` for acceptance criteria → `design.md` for contracts and data models.

---

## Steering — How to Build It

`.kiro/steering/` contains non-negotiable conventions:

| File | Governs |
|------|---------|
| `elixir-conventions.md` | Module structure, Ecto, Oban workers, Absinthe resolvers, Windows/WSL gotchas |
| `graphql-schema-rules.md` | Naming conventions, cursor pagination only, structured errors, N+1 prevention via Dataloader |
| `security-rules.md` | bcrypt ≥12, RS256 JWT, rate limiting, audit logging — **always active** |
| `test-patterns.md` | StreamData property tests, ExMachina factories, 80%+ overall / 90%+ auth+scanner |
| `scanner-context.md` | Scanner = separate auth lane from user JWTs, online <100ms p99, offline <50ms |

---

## Code Location Map

| Concern | Location |
|---------|----------|
| User auth, registration, sessions | `apps/api/lib/zeny/accounts/` |
| JWT tokens, OAuth, 2FA | `apps/api/lib/zeny/auth/` |
| Company management, invitations | `apps/api/lib/zeny/companies/` |
| Event CRUD, visibility | `apps/api/lib/zeny/events/` |
| Venue management | `apps/api/lib/zeny/venues/` |
| RBAC, permission checks | `apps/api/lib/zeny/authorization/` |
| Audit logging | `apps/api/lib/zeny/audit/` |
| File upload, image processing | `apps/api/lib/zeny/storage/` |
| Background jobs (Oban workers) | `apps/api/lib/zeny/workers/` |
| GraphQL schema types | `apps/api/lib/zeny_web/schema/types/` |
| GraphQL resolvers | `apps/api/lib/zeny_web/resolvers/` |
| GraphQL middleware | `apps/api/lib/zeny_web/middleware/` |
| REST controllers | `apps/api/lib/zeny_web/controllers/` |
| DB migrations | `apps/api/priv/repo/migrations/` |
| Web pages/routes | `apps/web/app/` |
| Shared UI components | `packages/ui/src/` |
| Shared TypeScript types | `packages/types/src/` |
| Scanner crypto helpers | `packages/totp/src/` |

Mark as `(create if missing)` when the directory doesn't exist yet — create it following the module structure in `elixir-conventions.md`.

---

## Commands

### Elixir / Phoenix (`apps/api/`)

```bash
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup          # create DB + migrations
bash run_in_api.sh mix ecto.reset          # drop + recreate
bash run_in_api.sh mix phx.server          # http://localhost:4000
bash run_in_api.sh mix test                # full suite (~2 min)
bash run_in_api.sh mix test.fast           # unit only (~2 s)
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix compile --warnings-as-errors
```

### JavaScript / TypeScript (Nx)

```bash
npm run lint
npm run test
npm run typecheck
npm exec nx run <project>:<target>
npm exec nx affected --target=test
```

### Local Dev (Windows)

```bat
start.bat
```

Starts Docker services, runs Elixir setup, launches Phoenix.

### Service URLs

| Service     | URL                            |
|-------------|--------------------------------|
| Phoenix API | http://localhost:4000          |
| GraphiQL    | http://localhost:4000/graphiql |
| Health      | http://localhost:4000/health   |
| Web         | http://localhost:3000          |
| Mailhog     | http://localhost:8025          |
| Meilisearch | http://localhost:7700          |

---

## Quality Gates

All must pass before a task is considered done:

```bash
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test
```

Also required:
- TypeScript `tsc --noEmit` passes in any modified JS/TS package
- ESLint passes in any modified JS/TS package
- No hardcoded secrets, tokens, or passwords
- Security checks pass for any auth or scanner path touched

---

## Working Rules

1. Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`
2. Small, atomic commits — one concern per commit
3. Tests with every functional change
4. Never hardcode secrets — environment variables only
5. Preserve role hierarchy: `SUPERADMIN > SUPPORT > COMPANY_ADMIN > MANAGER > USER`
6. All company-scoped operations must verify company membership
7. Backoffice privileged mutations must audit-log BEFORE execution
8. Never expose internal error details to API consumers in production
9. All DB operations via Ecto changesets — no raw SQL in application code
10. All new Elixir modules must have `@moduledoc` and `@doc` on public functions

---

## Security Rules (non-negotiable)

- bcrypt cost factor ≥ 12 for all password hashing
- JWT signed with RS256 — never HS256 in production
- All tokens stored as hashes in DB — never plaintext
- Rate limiting on all auth endpoints
- GraphQL introspection disabled in production
- GraphQL query depth limited to 10
- All user input validated via Ecto changesets before DB operations
- Audit log every: login, logout, role change, password change, company create, event publish, account delete
- Scanner tokens are scoped — they cannot access user account endpoints

---

## Scanner Guardrails

If touching scanner mode or `packages/totp`:

1. `SCANNER_BEHAVIOUR.md` is the contract — do not deviate from it
2. Online and offline validation flows must be behaviorally equivalent
3. Scanner tokens are separate from user JWT tokens — never mix the two
4. Every scan attempt must produce an audit log entry
5. Encrypted hash cache must use device secure storage — never plain storage
6. Sync queue conflict resolution: first timestamp wins

---

## Spec-Driven Development Rules

- Check task status before starting — never redo completed tasks
- Mark tasks `in_progress` before starting, `completed` when done
- Sub-tasks must all be completed before marking the parent complete
- Optional tasks (marked `*`) can be skipped — note why in `CONTEXT.md`
- After completing a phase checkpoint, update `ROADMAP.md` phase status

---

## Documentation Update Rules (mandatory after functional changes)

### CONTEXT.md
- Keep factual and current — working memory, not a changelog
- Update: what now exists, what is still missing, new gotchas
- Update `## Phase Status` if a phase progressed
- Update `## Next Up` to reflect what comes next
- Do NOT add timestamped logs

### ROADMAP.md
- Update the status of the relevant phase
- Tick off completed milestones under the current phase

### When NOT required
- Pure documentation edits
- Test-only changes with no functional impact

---

## Phase Status

| Phase | Status |
|-------|--------|
| Phase 1: Core Infrastructure | completed |
| Phase 2: Authentication & Authorization | completed |
| Phase 3: User & Company Management | completed |
| Phase 4: Event & Venue Management | in progress (venues done, tasks 31–34 pending) |
| Phase 5: Frontend (web + mobile) | not started |
| Phase 6: Security hardening | not started |
| Phase 7: Infrastructure + performance | not started |
| Phase 8+: Tickets, scanner, marketplace | planned |

---

## Branch and PR Guidance

Branch naming:
- `feat/<scope>` — new functionality
- `fix/<scope>` — bug fixes
- `chore/<scope>` — tooling, deps, config
- `docs/<scope>` — documentation only

PR template must include:
- Scope of change
- Security impact (or "none")
- Performance impact (or "none")
- Docs updated: yes/no (`CONTEXT.md`, `ROADMAP.md`)

---

## Windows / WSL Development — Critical Gotchas

The agent terminal context may be WSL (Ubuntu) or Windows Native. Always use the helper script for mix commands:

### 0. Always use the helper script for mix

```bash
bash run_in_api.sh mix <command>
```

The `cwd` parameter in tool calls gets converted to a Windows path and fails in WSL. The helper script handles path translation. The repo path contains `!TFG` — this triggers bash history expansion; always use the helper script rather than navigating manually.

### 1. Shell commands — `&&` fails in PowerShell

Use semicolons in PowerShell: `Push-Location apps\api; mix credo; Pop-Location`
In WSL: standard bash `&&` works fine.

### 2. Heredoc line endings — always strip `\r`

```elixir
# WRONG
|> String.replace("\n", " ")

# CORRECT
|> String.replace(~r/\r?\n/, " ")
```

### 3. Redix pool — correct process names

Use `:redix_pool_0` through `:redix_pool_4`. Never use `:redix`.
`:noproc` is an exit, not an exception — always add `catch :exit` alongside `rescue`.

### 4. Oban test mode — use `:manual`

```elixir
config :zeny, Oban, testing: :manual
```

`:inline` bypasses the queue so `assert_enqueued/1` always fails.

### 5. Oban migration — must be created manually

```elixir
def up, do: Oban.Migration.up(version: 12)
def down, do: Oban.Migration.down(version: 1)
```

### 6. bcrypt_elixir NIF — recompile in WSL if NIF errors appear

```bash
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
bash run_in_api.sh env MIX_ENV=test mix deps.compile bcrypt_elixir --force
```

### 7. Gettext — use backend API

```elixir
use Gettext.Backend, otp_app: :zeny   # correct
use Gettext, otp_app: :zeny           # deprecated
```

### 8. Migrations — avoid duplicate index names

`unique_index(:table, [:col])` and `index(:table, [:col])` generate the same name. Remove the redundant non-unique index.

### 9. Git identity — never modify

Never run `git config user.name/email`. Never modify `.gitconfig`. Use existing Git configuration as-is.

---

## Context Management

This project uses subagent delegation to protect the main context window. Every agent MUST follow these rules.

### Delegation Rules

- Trigger: task requires reading 3+ files → spawn subagent
- Trigger: all exploratory, investigative, or research tasks → subagent
- Trigger: multi-file analysis (bug tracing, library API surface) → subagent

### Subagent Contract

- Return concise structured summary only: **Finding** + **Relevant files** + **Recommendation**
- Never return raw file contents to the main session
- No findings → return single line: "No relevant findings."

### Decision Guide

```
Task type                          → Where to run
────────────────────────────────────────────────
Editing 1–2 already-known files    → Main session
Understanding unfamiliar code      → Subagent
Tracing a bug across the repo      → Subagent
Reading config / schema files      → Subagent
Writing or refactoring code        → Main session (post-summary)
```

---

## Known Risks

1. Scanner offline conflict resolution correctness
2. Multi-provider payment idempotency and reconciliation
3. Performance targets under concurrent spikes (50K users, <300ms p99)
4. Security hardening completeness before launch
5. `bcrypt_elixir` NIF must be compiled separately for WSL and Windows native

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

## General Guidelines for working with Nx

- For navigating/exploring the workspace, invoke the `nx-workspace` skill first - it has patterns for querying projects, targets, and dependencies
- When running tasks (for example build, lint, test, e2e, etc.), always prefer running the task through `nx` (i.e. `nx run`, `nx run-many`, `nx affected`) instead of using the underlying tooling directly
- Prefix nx commands with the workspace's package manager (e.g., `pnpm nx build`, `npm exec nx test`) - avoids using globally installed CLI
- You have access to the Nx MCP server and its tools, use them to help the user
- For Nx plugin best practices, check `node_modules/@nx/<plugin>/PLUGIN.md`. Not all plugins have this file - proceed without it if unavailable.
- NEVER guess CLI flags - always check nx_docs or `--help` first when unsure

## Scaffolding & Generators

- For scaffolding tasks (creating apps, libs, project structure, setup), ALWAYS invoke the `nx-generate` skill FIRST before exploring or calling MCP tools

## When to use nx_docs

- USE for: advanced config options, unfamiliar flags, migration guides, plugin configuration, edge cases
- DON'T USE for: basic generator syntax (`nx g @nx/react:app`), standard commands, things you already know
- The `nx-generate` skill handles generator discovery internally - don't call nx_docs just to look up generator syntax


<!-- nx configuration end-->
