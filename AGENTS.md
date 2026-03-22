# AGENTS.md

## Purpose

Operating instructions for human contributors and AI agents working on ZENY.
Every agent session MUST read this file first before touching any code or docs.

---

## Project Shape

```
apps/
  api/              Elixir/Phoenix backend (GraphQL + REST webhooks)
  web/              Next.js web platform (zeny.es)
  mobile-user/      Expo consumer app (ZENY)
  mobile-manager/   Expo manager + scanner app (ZENY Manager)
packages/
  ui/               Shared React components (shadcn/ui)
  types/            Shared TypeScript types
  api-client/       GraphQL client + generated types
  config/           Shared ESLint, Prettier, TS configs
  totp/             TOTP/scanner crypto helpers
infrastructure/
  docker/           Docker Compose for local dev
  k8s/              Kubernetes manifests
  nginx/            Reverse proxy config
```

---

## Mandatory Read Order (every session)

Read these files IN ORDER before writing any code:

1. `AGENTS.md` (this file)
2. `STACK.md` — technology decisions and rationale
3. `CONTEXT.md` — current system state, what is done, what is next, update always with new stuff to remember
4. `ROADMAP.md` — phase status and milestone focus, update so every agent know whats left, same as TASKS.md
5. `SCANNER_BEHAVIOUR.md` — ONLY if touching scanner or TOTP flows
6. `.kiro/specs/core-platform-foundation/tasks.md` — active implementation plan

Do NOT skip this order. CONTEXT.md tells you what is already built so you
don't duplicate or contradict existing work.

---

## Local Development

Start everything with one command from the repo root:

```bat
start.bat
```

This will:
1. Copy `infrastructure/docker/.env.example` → `.env` if missing
2. Start Docker services (PostgreSQL, Redis, Meilisearch, Mailhog)
3. Run `mix deps.get` + `mix ecto.setup` in `apps/api`
4. Launch `mix phx.server`

Service URLs once running:
- API:         http://localhost:4000
- GraphiQL:    http://localhost:4000/graphiql
- Health:      http://localhost:4000/health
- Metrics:     http://localhost:4000/metrics
- Mailhog UI:  http://localhost:8025
- Meilisearch: http://localhost:7700

---

## Documentation Update Rules (MANDATORY)

Every change that touches functionality, schema, config, or architecture MUST update these files:

### CONTEXT.md
- Keep it factual and current — it is working memory, not a changelog
- Update what now exists, what is still missing, any new gotchas or bugs discovered
- Update `## Phase Status` if a phase progressed
- Update `## Next Up` to reflect what comes next
- Do NOT add timestamped log entries or bullet lists of what changed

### ROADMAP.md
- Update the status of the relevant phase (`in progress` / `completed`)
- Tick off completed milestones under the current phase

### When NOT required
- Pure documentation edits (typo fixes, comment updates)
- Test-only changes with no functional impact

---

## Working Rules

1. Use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`
2. Keep changes small and atomic — one concern per commit
3. Add or update tests with every functional change
4. Never hardcode secrets — use environment variables only
5. Preserve role boundaries: SUPERADMIN > SUPPORT > COMPANY_ADMIN > MANAGER > USER
6. Preserve tenant boundaries: company-scoped operations must verify company membership
7. Backoffice privileged mutations must audit-log BEFORE execution
8. Never expose internal error details to API consumers in production
9. All DB operations via Ecto changesets — no raw SQL in application code
10. All new Elixir modules must have `@moduledoc` and `@doc` for public functions

---

## Code Location Map

When implementing a feature, use this map to find the right place:

| Concern | Location |
|---|---|
| User auth, registration, sessions | `apps/api/lib/zeny/accounts/` |
| JWT tokens, OAuth, 2FA | `apps/api/lib/zeny/auth/` (create if missing) |
| Company management, invitations | `apps/api/lib/zeny/companies/` |
| Event CRUD, visibility | `apps/api/lib/zeny/events/` |
| Venue management | `apps/api/lib/zeny/venues/` (create if missing) |
| RBAC, permission checks | `apps/api/lib/zeny/authorization/` (create if missing) |
| Audit logging | `apps/api/lib/zeny/audit/` (create if missing) |
| File upload, image processing | `apps/api/lib/zeny/storage/` (create if missing) |
| Background jobs (Oban workers) | `apps/api/lib/zeny/workers/` (create if missing) |
| GraphQL schema types | `apps/api/lib/zeny_web/schema/types/` (create if missing) |
| GraphQL resolvers | `apps/api/lib/zeny_web/resolvers/` (create if missing) |
| GraphQL middleware | `apps/api/lib/zeny_web/middleware/` (create if missing) |
| REST controllers | `apps/api/lib/zeny_web/controllers/` |
| DB migrations | `apps/api/priv/repo/migrations/` |
| Web pages/routes | `apps/web/app/` |
| Shared UI components | `packages/ui/src/` |
| Shared TypeScript types | `packages/types/src/` |
| Scanner crypto helpers | `packages/totp/src/` |

---

## Quality Gates (all must pass before a task is done)

- `mix compile --warnings-as-errors` passes in `apps/api`
- `mix test` passes in `apps/api`
- `mix credo --strict` passes in `apps/api`
- TypeScript `tsc --noEmit` passes in any modified JS/TS package
- ESLint passes in any modified JS/TS package
- No hardcoded secrets, tokens, or passwords
- Security checks pass for any auth or scanner path touched

Run all API checks:
```bash
cd apps/api
mix compile --warnings-as-errors
mix credo --strict
mix test
```

---

## Security Rules (non-negotiable)

- bcrypt cost factor >= 12 for all password hashing
- JWT signed with RS256 — never HS256 in production
- All tokens stored as bcrypt hashes in DB — never plaintext
- Rate limiting applied to all auth endpoints
- GraphQL introspection disabled in production
- GraphQL query depth limited to 10
- All user input validated via Ecto changesets before DB operations
- Audit log every: login, logout, role change, password change, company create, event publish, account delete
- Scanner tokens are scoped — they cannot access user account endpoints

---

## Scanner-Specific Guardrails

If touching scanner mode or `packages/totp`:

1. `SCANNER_BEHAVIOUR.md` is the contract — do not deviate from it
2. Online and offline validation flows must be behaviorally equivalent
3. Scanner tokens are separate from user JWT tokens — never mix the two
4. Every scan attempt must produce an audit log entry
5. Encrypted hash cache must use device secure storage — never plain storage
6. Sync queue conflict resolution must follow the documented strategy

---

## Spec-Driven Development

Active implementation plan: `.kiro/specs/core-platform-foundation/tasks.md`

Rules for working with specs:
- Always check task status before starting — don't redo completed tasks
- Mark tasks `in_progress` before starting, `completed` when done
- Sub-tasks must all be completed before marking the parent complete
- Optional tasks (marked `*`) can be skipped but note why in CONTEXT.md
- After completing a phase checkpoint task, update ROADMAP.md phase status

---

## Phase Status (as of 2026-03-15)

| Phase | Status |
|---|---|
| Phase 1: Core Infrastructure | in progress (tasks 1-5 done, 6 done, 7-9 pending) |
| Phase 2: Authentication & Authorization | not started |
| Phase 3: User & Company Management | not started |
| Phase 4: Event & Venue Management | not started |
| Phase 5+ | planned |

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
- Docs updated: yes/no (CONTEXT.md, ROADMAP.md)

---

## Windows Development — Known Gotchas (MUST READ)

This project runs on Windows but the **Kiro agent terminal is WSL (Ubuntu)**, not PowerShell or cmd. Every agent MUST be aware of these before writing any Elixir code:

### 0. Agent terminal is WSL — not PowerShell

The Kiro agent runs shell commands inside WSL (Ubuntu). PowerShell is also available but has an older Elixir (1.14) — always use WSL for `mix`.

Key constraints:
- The `cwd` parameter in Kiro tool calls gets converted to a Windows path and **fails in WSL**. Use a helper shell script at the repo root instead:

```bash
# Run mix commands via helper script from repo root
bash run_in_api.sh mix test
bash run_in_api.sh mix compile --warnings-as-errors
```

- The repo path contains `!TFG` which triggers bash history expansion. Always invoke scripts with `bash --norc --noprofile` or via the helper script pattern.
- PowerShell is available for `git`, `docker`, and Windows-native commands.
- Elixir version in WSL: managed by `asdf` (1.15+). Verify with `bash run_in_api.sh elixir --version`.

### 1. Shell commands — never use `&&` in PowerShell

`cd dir && command` fails on Windows cmd/PowerShell. Use semicolons:

```powershell
Push-Location apps\api; mix credo --strict; Pop-Location
```

In WSL (agent default), standard bash `&&` works fine.

### 2. Heredoc line endings — always strip `\r`

Elixir heredocs in CRLF files embed `\r\n`. When building HTTP header values:

```elixir
# WRONG — leaves \r in header, causes Plug.Conn.InvalidHeaderError
|> String.replace("\n", " ")

# CORRECT
|> String.replace(~r/\r?\n/, " ")
```

### 3. Redix pool — correct process names and error handling

The Redis pool uses `:redix_pool_0` through `:redix_pool_4`. Never use `:redix`.
`:noproc` is an exit, not an exception — always add `catch :exit` alongside `rescue`:

```elixir
rescue
  error -> %{status: "unhealthy", error: inspect(error)}
catch
  :exit, reason -> %{status: "unhealthy", error: inspect(reason)}
end
```

### 4. Redix.start_link/2 — keyword opts go to start_link/1

`start_link/2` only accepts `(binary_uri, keyword)`. For host/port config, merge name into opts:

```elixir
opts = [host: "localhost", port: 6379, database: 0, name: :my_conn]
{Redix, :start_link, [opts]}   # start_link/1, NOT start_link/2
```

### 5. Migrations — watch for duplicate index names

`unique_index(:table, [:col])` and `index(:table, [:col])` generate the same index name.
Remove the redundant non-unique index — the unique one already covers lookups.

### 6. Oban migration — must be created manually

Oban tables are NOT created by `mix ecto.setup`. Always add a migration:

```elixir
def up, do: Oban.Migration.up(version: 12)
def down, do: Oban.Migration.down(version: 1)
```

If migrations are in a dirty state (tables exist but schema_migrations is empty), run `mix ecto.reset`.

### 7. Gettext — use the new backend API

```elixir
use Gettext.Backend, otp_app: :zeny   # correct
use Gettext, otp_app: :zeny           # deprecated
```

### 8. Oban test mode — use `:manual`, not `:inline`

`:inline` executes jobs synchronously but bypasses the Oban queue, so `assert_enqueued/1` always fails.
Use `:manual` in `config/test.exs` so jobs are enqueued but not executed:

```elixir
config :zeny, Oban, testing: :manual
```

Then in tests use `assert_enqueued(worker: MyWorker, args: %{...})`.

### 9. bcrypt_elixir NIF — recompile in WSL if tests fail

If tests fail with `Bcrypt.Base.gen_salt/2 undefined` or similar NIF errors, the NIF was compiled for Windows but not WSL. Fix:

```bash
# From repo root in WSL
bash run_in_api.sh mix deps.compile bcrypt_elixir --force
# For test env too
bash run_in_api.sh env MIX_ENV=test mix deps.compile bcrypt_elixir --force
```

`build-essential` is already installed in WSL — no extra setup needed.

### 10. Quality gate commands

From WSL (agent default):

```bash
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test
```

From PowerShell (human dev):

```powershell
Push-Location apps\api
mix compile --warnings-as-errors
mix credo --strict
mix test
Pop-Location
```

## 11. Git Identity — CRITICAL
Never run `git config user.name` or `git config user.email`.
Never modify `.gitconfig` or any Git identity settings.
The committer identity is already configured by the repository owner.
All commits must be made using the existing Git configuration as-is.

---

## Known Risks (keep in mind)

1. Scanner offline conflict resolution correctness
2. Multi-provider payment idempotency and reconciliation
3. Performance targets under concurrent spikes (50k users, <300ms p99)
4. Security hardening completeness before launch
5. `bcrypt_elixir` NIF must be compiled separately for WSL and Windows native environments

---

## Kiro-Specific Recommendations

### Agent Hooks (create these in Kiro)

| Hook | Event | Action | Why |
|---|---|---|---|
| Lint on API save | `fileEdited` on `apps/api/**/*.ex` | `mix credo --strict` in `apps/api` | Catch style issues immediately |
| Test on API save | `fileEdited` on `apps/api/**/*.ex` | `mix test` in `apps/api` | Fast feedback loop |
| Docs reminder | `postTaskExecution` | Remind agent to update CONTEXT.md and ROADMAP.md | Enforce doc cadence |
| Security check | `preToolUse` on write tools | Verify no hardcoded secrets or raw SQL | Prevent security regressions |

### Steering Files (create in `.kiro/steering/`)

| File | Inclusion | Purpose |
|---|---|---|
| `elixir-conventions.md` | auto | Elixir/Phoenix coding standards for this project |
| `graphql-schema-rules.md` | auto | GraphQL naming, pagination, error format conventions |
| `security-rules.md` | auto | Security non-negotiables (bcrypt, JWT, rate limits) |
| `scanner-context.md` | fileMatch `**/scanner*`, `**/totp*` | Scanner behaviour contract summary |
| `test-patterns.md` | manual | Property-based testing patterns with StreamData |

### Skills

| Skill | Purpose |
|---|---|
| Elixir/Phoenix | Deep Elixir, Ecto, Absinthe, Guardian, Oban patterns |
| React/Next.js | Next.js App Router, shadcn/ui, TanStack Query |
| Expo/React Native | Expo Router, SecureStore, vision-camera |
| PostgreSQL | Query optimization, migration patterns |

### Powers

| Power | Purpose |
|---|---|
| AWS Docs | Reference for S3-compatible storage, deployment |
| GitHub | PR creation, branch management from within Kiro |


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