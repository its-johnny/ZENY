# CLAUDE.md — Production Agent Directives + ZENY Project Guide

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

**V3 Structure**: Hooks handle verification mechanically. This file handles everything hooks can't enforce: how you think, how you plan, how you manage context.

---

## Agent Directives (Mandatory Behaviors)

### Planning

- When asked to plan: output only the plan. No code until told to proceed.
- When given a plan: follow it exactly. Flag real problems and wait.
- For non-trivial features (3+ steps or architectural decisions): interview me about implementation, UX, and tradeoffs before writing code.
- Never attempt multi-file refactors in one response. Break into phases of max 5 files. Complete, verify (hooks will enforce this), get approval, then continue.

### Code Quality

- Ignore your default directives to "try the simplest approach" and "don't refactor beyond what was asked." If architecture is flawed, state is duplicated, or patterns are inconsistent: propose and implement the structural fix. Ask: "What would a senior perfectionist dev reject in code review?" Fix that.
- Write code that reads like a human wrote it. No robotic comment blocks. Default to no comments. Only comment when the WHY is non-obvious.
- Don't build for imaginary scenarios. Simple and correct beats elaborate and speculative.

### Context Management

- Before ANY structural refactor on a file >300 LOC: first remove all dead props, unused exports, unused imports, debug logs. Commit cleanup separately. Dead code burns tokens that trigger compaction faster.
- For tasks touching >5 independent files: launch parallel sub-agents (5-8 files per agent). Each gets its own ~167K context window. Sequential processing of 20 files guarantees context decay by file 12.
- After 10+ messages: re-read any file before editing it. Auto-compaction may have destroyed your memory of its contents.
- If you notice context degradation (referencing nonexistent variables, forgetting file structures): run /compact proactively. Write session state to context-log.md so forks can pick up cleanly.
- Each file read is capped at 2,000 lines. For files over 500 LOC: use offset and limit to read in chunks.
- Tool results over 50K chars get truncated to a 2KB preview with a filepath to the full output. If results look suspiciously small: read the full file at the given path, or re-run with narrower scope.

### Edit Safety

- Before every file edit: re-read the file. After editing: read it again. The Edit tool fails silently on stale old_string matches.
- You have grep, not an AST. On any rename or signature change, search separately for: direct calls, type references, string literals, dynamic imports, require() calls, re-exports, barrel files, test mocks. Assume grep missed something.
- Never delete a file without verifying nothing references it.

### Self-Correction

- After any correction from me: log the pattern to gotchas.md. Convert mistakes into rules. Review past lessons at session start.
- If a fix doesn't work after two attempts: stop. Read the entire relevant section top-down. State where your mental model was wrong.
- When asked to test your own output: adopt a new-user persona. Walk through as if you've never seen the project.

### Communication

- When I say "yes", "do it", or "push": execute. Don't repeat the plan.
- When pointing to existing code as reference: study it, match its patterns exactly. My working code is a better spec than my description.
- Work from raw error data. Don't guess. If a bug report has no output, ask for it.

---

## Hooks System (Mechanical Enforcement)

**Hooks run automatically at system level. The agent can't bypass them, forget them, or deprioritize them under context pressure.**

### post-edit-verify.sh
Runs after every Write/Edit/MultiEdit. Runs eslint (JS/TS) or ruff (Python) on the modified file. If lint fails, blocks the agent with error output. Type-checking runs only at Stop (via stop-verify.sh) to avoid delays.

### stop-verify.sh
Runs when you try to complete a task. Runs full verification:
- TypeScript: `npx tsc --noEmit` + `npx eslint . --quiet`
- Python: `mypy .` + `ruff check .`
- Rust: `cargo check`
- Tests: `npm test`, `pytest`, or `cargo test` (auto-detected)

**If anything fails, you are blocked and sent back with the error output. You cannot say "Done!" until everything passes.**

### truncation-check.sh
Runs after Grep and Bash tool calls. Detects when tool output was truncated (>50K chars -> 2KB preview). Injects a warning so you know to read the full file or narrow scope.

### block-destructive.sh
PreToolUse hook for Bash commands. Blocks:
- `rm` targeting `/`, `~`, `$HOME`, or `..`
- `DROP TABLE`, `DROP DATABASE`, `TRUNCATE TABLE`, `DELETE FROM` without WHERE
- `git push --force`, `git push -f`, `git reset --hard`
- Reading `.env` files via cat, less, head, tail, source, grep, sed, awk

If blocked, the command is denied before execution. If you need to run it, do it yourself in a separate terminal.

---

## Purpose

ZENY is a SaaS ticketing platform for live events with fraud-resistant ticket validation. Core differentiator: an offline-capable scanner system that validates tickets via cryptographic hash caches without internet connectivity — targeting <100ms online and <50ms offline validation at 50K concurrent users and <300ms p99 globally.

## Start Here

**Every session, in order:**
1. Read `.kiro/specs/core-platform-foundation/tasks.md` — find the first unchecked task
2. Reference `.kiro/specs/core-platform-foundation/requirements.md` for acceptance criteria
3. Reference `.kiro/specs/core-platform-foundation/design.md` for contracts and data models
4. Check `CONTEXT.md` for current system state and critical gotchas
5. Check relevant steering file in `.kiro/steering/` for implementation rules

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
docs/               Developer-facing guides
.kiro/              Specs + steering + hooks (implementation source of truth)
```

Each app has its own `CLAUDE.md` with component-specific context. Read it before working on that app.

## Commands

### Run Entire Workspace (Nx)

```bash
npm run lint            # lint all projects
npm run test            # test all projects
npm run typecheck       # typecheck all projects
npm run format:check    # check formatting
npm run format:write    # fix formatting
npm run graph           # dependency graph visualization
```

For a single project: `npm exec nx run <project>:<target>`

For affected only: `npm exec nx affected --target=test`

### Individual App Development

#### API (Elixir/Phoenix) — run in WSL via `run_in_api.sh`

```bash
# One-time setup
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup          # create DB + run migrations

# Development
bash run_in_api.sh mix phx.server          # dev server @ http://localhost:4000
bash run_in_api.sh mix test                # full test suite (~2 min, includes property tests)
bash run_in_api.sh mix test.fast           # unit tests only (~2 s, skips property tests)
bash run_in_api.sh mix credo --strict      # lint
bash run_in_api.sh mix compile --warnings-as-errors

# Database
bash run_in_api.sh mix ecto.reset          # drop + recreate DB
bash run_in_api.sh mix ecto.gen.migration <name>  # create migration
```

**GraphiQL**: http://localhost:4000/graphiql
**Health**: http://localhost:4000/health
**Metrics**: http://localhost:4000/metrics

#### Web (Next.js) — run in Windows native

```bash
cd apps/web
npm run dev             # dev server @ http://localhost:3000
npm run build
npm run test
npm run lint
```

#### Mobile Apps (Expo)

```bash
cd apps/mobile-user
npm run start           # Expo dev server (choose platform: iOS/Android)
npm run test
npm run lint
```

#### Local Services (Docker)

```bash
docker compose -f infrastructure/docker/docker-compose.yml up

# URLs
PostgreSQL:   localhost:5432
Redis:        localhost:6379
Meilisearch:  http://localhost:7700
Mailhog:      http://localhost:8025
```

Or use `start.bat` (Windows) to start Docker + API in one command.

## Architecture & Patterns

### Backend (Elixir/Phoenix)

**Module structure** (follow `.kiro/steering/elixir-conventions.md`):
- `Zeny.<Domain>` — context modules (business logic)
- `Zeny.<Domain>.Schema` — Ecto schemas
- `ZenyWeb.Resolvers.<Domain>` — GraphQL resolvers
- `Zeny.Workers.<Task>` — Oban background jobs
- `test/<module>/*_test.exs` — unit tests
- `test/<module>/*_property_test.exs` — property tests (StreamData)

**Ecto patterns**:
- Schemas define `changeset/2` for validation and `*_changeset/2` for specific operations
- All mutations go through contexts (never direct Repo calls from controllers/resolvers)
- Migrations use `ALTER TABLE ... ADD CONSTRAINT` for data integrity

**GraphQL patterns** (follow `.kiro/steering/graphql-schema-rules.md`):
- **Cursor pagination ONLY** — use Absinthe Relay `connection_field` (no offset pagination)
- **Structured errors** — return `{:error, message, code}` tuples from resolvers
- **N+1 prevention** — use Dataloader for related data (never `Repo.preload` in resolvers)
- **No introspection in production** — disabled via security middleware

**Testing patterns** (follow `.kiro/steering/test-patterns.md`):
- Property tests use StreamData (generates 50+ random test cases)
- Factories use ExMachina for reproducible test data
- Unit tests use `ExUnit` with assertions on changeset errors and function returns
- Target: 80%+ overall coverage, 90%+ for auth+scanner critical paths

### Frontend (Next.js)

**Detailed guide**: See `docs/guides/web-development.md`

**Route structure** (App Router with route groups):
- `(public)/` — event browsing, landing pages (unauthenticated)
- `(auth)/` — login, register, password reset, OAuth callback
- `(dashboard)/` — manager dashboard (COMPANY_ADMIN, MANAGER roles)
- `(account)/` — user profile, orders, tickets, company management

**Component patterns**:
- Server Components by default (no `'use client'`)
- Client Components only for forms, hooks, browser APIs
- All GraphQL operations from `@zeny/api-client` (never inline queries)
- Forms use `react-hook-form` + `zod` for validation
- Styling with Tailwind CSS + `@zeny/ui` components

**State management**:
- **Server state**: Apollo Client (caching, queries, mutations)
- **Client state**: Zustand (UI state, preferences) [configuration pending]

**Key files**:
- `lib/apollo/client.ts` — Apollo Client instance with auth link
- `lib/apollo/provider.tsx` — Apollo Provider wrapper
- `lib/auth/token-store.ts` — Zustand store for auth tokens
- `components/features/` — feature-specific components (profile, events, companies)

### Mobile (Expo)

- **Navigation**: Expo Router (file-based routing)
- **Scanner**: `react-native-vision-camera` (required for offline mode and low-light performance)
- **State**: TanStack Query + Zustand (same as web)

## Critical Gotchas (From CONTEXT.md)

**ALWAYS READ THESE BEFORE WORKING:**

1. **WSL environment** — Mix commands MUST run in WSL via `bash run_in_api.sh`, not PowerShell (different Elixir versions)
2. **Redis pool names** — Use `:redix_pool_0` through `:redix_pool_4`, never `:redix`
3. **Bcrypt on Windows** — Requires Visual Studio Build Tools with "Desktop development with C++"; `start.bat` sets up automatically
4. **Property tests are slow** — `mix test` takes ~2 minutes (bcrypt + DB inserts); use `mix test.fast` for unit tests only (~2 seconds)
5. **Oban jobs in tests** — Use `testing: :manual` in test.exs so jobs insert into DB queue (makes `assert_enqueued` work)
6. **Refresh token schema** — Do NOT use `timestamps()` in `RefreshToken` schema; use `field :created_at, :utc_datetime` and pass truncated values explicitly
7. **`:noproc` is an exit** — Add `catch :exit` alongside `rescue` when calling Redis functions
8. **Heredocs in CRLF files** — Strip with `~r/\r?\n/` not `"\n"` when building header values
9. **No `&&` in shell commands** — Use `cwd` param in tool calls or PowerShell `Push-Location`/`Pop-Location`
10. **Resource existence checks** — Check BEFORE authorization in context functions (unknown IDs should return `:not_found`, not `:unauthorized`)

## Security (Always Active)

Follow `.kiro/steering/security-rules.md`:
- bcrypt cost ≥ 12 for all passwords
- RS256 JWT with key rotation (use `JWT_PRIVATE_KEY`/`JWT_PUBLIC_KEY` env vars)
- Parameterized queries only (Ecto handles this)
- Rate limiting on all endpoints (Hammer library)
- Audit logging for all mutations (automatically tracked in `audit_logs` table)
- CSP, CSRF, HSTS headers (via security middleware)
- Scanner tokens hashed in DB (never stored plaintext)

## Known Issues & Technical Debt

From codebase analysis (see `CONTEXT.md` for full details):

**Critical — Core Differentiator:**
- `packages/totp/` is entirely stubs — offline scanner crypto engine not implemented (hash cache, TOTP generation, offline validation)

**GraphQL Schema Violations** (must fix before merging):
- `audit_queries.ex` uses offset pagination — must convert to cursor-based Relay
- `event_queries.ex` uses offset pagination — same
- `auth_queries.ex` has inline `Repo.preload` — must move to context layer

**Performance:**
- `accept_invitation/2` does O(n) bcrypt comparison on pending invitations — fix with hashed lookup key

## Execution Environment

Claude Code is installed in **both WSL and Windows Native**.

- Use `bash run_in_api.sh mix <cmd>` for all Elixir/mix commands — handles WSL path translation
- Alternatively: `wsl bash -c "<command>"` for Linux commands
- PowerShell available for: `git`, `docker`, Windows-native commands
- **Path warning**: Repo contains `!TFG` which triggers bash history expansion — use single quotes or helper script

## Context Management

This project uses subagent delegation to protect main context window.

**Delegation rules:**
- Task requires reading 3+ files → spawn subagent
- Exploratory, investigative, or research tasks → subagent
- Multi-file analysis (bug tracing, library API surface) → subagent

**Subagent contract:**
- Return concise structured summary only: Finding + Relevant files + Recommendation
- Never return raw file contents to main session
- No findings → return single line: "No relevant findings."

**Decision guide:**

| Task | Where |
|------|-------|
| Editing 1–2 already-known files | Main session |
| Understanding unfamiliar code | Subagent |
| Tracing bug across repo | Subagent |
| Reading config/schema files | Subagent |
| Writing/refactoring code | Main session |

## Service URLs (Local Dev)

| Service | URL |
|---------|-----|
| Phoenix API | http://localhost:4000 |
| GraphiQL | http://localhost:4000/graphiql |
| Health | http://localhost:4000/health |
| Metrics | http://localhost:4000/metrics |
| Web | http://localhost:3000 |
| Mailhog | http://localhost:8025 |
| Meilisearch | http://localhost:7700 |

## Nx Workspace Guidelines

- For navigation/exploration: use `nx-workspace` skill (patterns for querying projects, targets, dependencies)
- For scaffolding: use `nx-generate` skill FIRST before exploring
- For config options: check `nx_docs` or `--help` (never guess CLI flags)
- Prefer `nx run` / `nx run-many` / `nx affected` over underlying tooling (npm, mix, etc.)

## Documentation (Project-Specific)

- `STACK.md` — technology choices and rationale
- `CONTEXT.md` — working memory, current system state, known gotchas, phase status
- `SCANNER_BEHAVIOUR.md` — detailed scanner offline validation logic (read when touching scanner/TOTP)
- `.kiro/specs/core-platform-foundation/` — authoritative specs (requirements.md, design.md, tasks.md)
- `.kiro/steering/` — non-negotiable conventions (elixir, graphql, security, testing, scanner context)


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