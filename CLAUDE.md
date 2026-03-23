# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Purpose

ZENY is a SaaS ticketing platform for live events with fraud-resistant ticket validation. Core differentiator: an offline-capable scanner system that validates tickets via cryptographic hash caches without internet connectivity — targeting <100ms online and <50ms offline validation at 50K concurrent users and <300ms p99 globally.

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
docs/               Developer-facing guides — see docs/README.md
.kiro/              Specs + steering + hooks (implementation source of truth)
```

Each app has its own `CLAUDE.md` with component-specific context. Read it before working on that app.

## Documentation — Read First

### Every session, in order
`AGENTS.md` → `STACK.md` → `CONTEXT.md` → `ROADMAP.md`
Add `SCANNER_BEHAVIOUR.md` only when touching scanner or TOTP flows.

### After every session
- `CONTEXT.md` — update current system state, gotchas, what changed (not a changelog)
- `ROADMAP.md` — tick off completed milestones, update phase status
- Skip for: pure docs edits, test-only changes with no functional impact

## Active Specs — What to Build

`.kiro/specs/core-platform-foundation/` is the authoritative implementation reference:

| File | Purpose |
|------|---------|
| `requirements.md` | User stories + acceptance criteria: auth, multi-tenancy, RBAC, audit logging, scanner tokens, events, companies |
| `design.md` | System architecture, data models, API contracts, performance targets |
| `tasks.md` | **11-phase plan with checkbox progress** — always check this first |

**Workflow**: `tasks.md` → find first unchecked task → cross-reference `requirements.md` for acceptance criteria → `design.md` for contracts and data models.

## Steering — How to Build It

`.kiro/steering/` contains non-negotiable conventions enforced by hooks:

| File | Governs |
|------|---------|
| `elixir-conventions.md` | Module structure, Ecto, Oban workers, Absinthe resolvers, Windows/WSL gotchas |
| `graphql-schema-rules.md` | Naming conventions, cursor pagination only, structured errors, N+1 prevention via Dataloader |
| `security-rules.md` | bcrypt ≥12, RS256 JWT, rate limiting, audit logging — **always active** |
| `test-patterns.md` | StreamData property tests, ExMachina factories, 80%+ overall / 90%+ auth+scanner |
| `scanner-context.md` | Scanner = separate auth lane from user JWTs, online <100ms p99, offline <50ms |

## Commands

### JavaScript / TypeScript (Nx workspace)

```bash
npm run lint            # nx run-many --all --target=lint --parallel=3
npm run test            # nx run-many --all --target=test --parallel=3
npm run typecheck       # nx run-many --all --target=typecheck --parallel=3
npm run format:check
npm run format:write
npm run graph           # dependency graph visualization
```

Single project: `npm exec nx run <project>:<target>`
Affected only: `npm exec nx affected --target=test`

### Elixir / Phoenix (`apps/api/`) — always run via WSL

```bash
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup          # create DB + run migrations
bash run_in_api.sh mix ecto.reset          # drop + recreate DB
bash run_in_api.sh mix phx.server          # dev server (http://localhost:4000)
bash run_in_api.sh mix test                # full suite with property tests (~2 min)
bash run_in_api.sh mix test.fast           # unit tests only (~2 s)
bash run_in_api.sh mix credo --strict      # lint
bash run_in_api.sh mix compile --warnings-as-errors
```

### Local Dev (Windows)

```bat
start.bat
```

Starts Docker services, runs Elixir setup, launches Phoenix in one command. `bcrypt_elixir` requires VS Build Tools — alternatively run the API inside Docker.

### Service URLs

| Service     | URL                            |
|-------------|--------------------------------|
| Phoenix API | http://localhost:4000          |
| GraphiQL    | http://localhost:4000/graphiql |
| Health      | http://localhost:4000/health   |
| Web         | http://localhost:3000          |
| Mailhog     | http://localhost:8025          |
| Meilisearch | http://localhost:7700          |

## Execution Environment

Claude Code is installed in **both WSL and Windows Native**.

- Use `bash run_in_api.sh mix <cmd>` for all Elixir/mix commands — it handles WSL path translation from Windows
- Alternatively: `wsl bash -c "<command>"` for other Linux commands
- If WSL execution fails from the current session context, tell the user to run `! <command>` in the WSL Claude Code session
- PowerShell is available for: `git`, `docker`, and Windows-native commands

## Context Management

This project uses subagent delegation to protect the main context window.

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

<!-- nx configuration start-->
<!-- Leave the start & end comments to automatically receive updates. -->

# General Guidelines for working with Nx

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
