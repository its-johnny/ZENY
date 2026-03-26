# ZENY Skill Registry

**Project:** ZENY — SaaS ticketing platform with offline-capable scanner validation
**Date:** 2026-03-26
**Mode:** Engram + Global Skills

---

## Convention & Documentation Files

These files define how to build and maintain ZENY. **Read these first every session.**

| Priority | File | Purpose | Triggers |
|----------|------|---------|----------|
| 1 | `AGENTS.md` (root) | Operating instructions for all agents | Session start |
| 2 | `STACK.md` (root) | Technology decisions and rationale | Session start |
| 3 | `CONTEXT.md` (root) | Working memory: what exists, missing, gotchas | Session start (update after work) |
| 4 | `ROADMAP.md` (root) | Phase status tracking | Session start (update after milestones) |
| 5 | `TFG.md` (root) | Academic TFG documentation for DAM degree | Feature implementation in `apps/` |
| 6 | `SCANNER_BEHAVIOUR.md` (root) | Scanner deep spec + TOTP flows | Touching scanner or TOTP |
| 7 | `.kiro/specs/core-platform-foundation/tasks.md` | **Active 11-phase task list** | Every session — find first unchecked task |

---

## Implementation Source of Truth (`.kiro/`)

| File | Purpose | Triggers |
|------|---------|----------|
| `.kiro/specs/core-platform-foundation/requirements.md` | User stories + acceptance criteria (auth, multi-tenancy, RBAC, audit, scanner, events, companies) | Feature planning in Phase 4+ |
| `.kiro/specs/core-platform-foundation/design.md` | System architecture, data models, API contracts, performance targets | Architecture decisions, API design |
| `.kiro/steering/elixir-conventions.md` | Non-negotiable Elixir/Phoenix patterns | Editing `apps/api/lib/` |
| `.kiro/steering/graphql-schema-rules.md` | GraphQL rules (cursor pagination, Dataloader, structured errors) | GraphQL schema changes, resolvers |
| `.kiro/steering/security-rules.md` | Security baseline (bcrypt ≥12, RS256 JWT, rate limiting, audit logging) | Auth, password, token, or rate-limit changes |
| `.kiro/steering/test-patterns.md` | Test conventions (StreamData property tests, ExMachina factories, 80%+ coverage) | Writing tests in `apps/api/test/` |
| `.kiro/steering/scanner-context.md` | Scanner auth lane, <100ms online, <50ms offline targets | Scanner or TOTP implementation |

---

## Per-App CLAUDE.md Files

Read before working on each app:

| App | File | Status |
|-----|------|--------|
| Backend (Elixir/Phoenix) | `apps/api/CLAUDE.md` | ✅ Active — 78 .ex files, 363 tests, 0 failures |
| Web (Next.js) | `apps/web/CLAUDE.md` | 🔄 Scaffolded — Phase 5 planning |
| Consumer Mobile (Expo) | `apps/mobile-user/CLAUDE.md` | 🔄 Scaffolded — Phase 5 planning |
| Manager Mobile + Scanner (Expo) | `apps/mobile-manager/CLAUDE.md` | 🔄 Scaffolded — Phase 5 planning |

---

## Project-Level Skills (`.opencode/skills/`)

These skills are Nx-specific and are already in the project:

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `nx-workspace` | Nx workspace navigation: projects, targets, dependencies | Nx queries, workspace understanding |
| `nx-generate` | Nx scaffolding generators (apps, libs, components) | Creating new Nx projects or libraries |
| `nx-run-tasks` | Nx task execution (build, test, lint, typecheck) | Running Nx commands |
| `nx-plugins` | Nx plugin discovery and configuration | Plugin-related tasks |
| `nx-import` | Importing existing projects into Nx workspace | Migrating to Nx |
| `link-workspace-packages` | Linking workspace packages for local development | Package linking issues |
| `monitor-ci` | Monitoring CI/CD pipeline status | Build/deploy debugging |

---

## Global Skills (Recommended)

### Backend & API

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `backend-patterns` | General backend patterns (REST, async, caching) | Backend logic changes |
| `api-design` | API design guidelines (GraphQL, REST, versioning) | API contract changes |
| `postgres-patterns` | PostgreSQL patterns (queries, migrations, optimization) | Database changes, migrations |
| `database-migrations` | Migration strategies, schema versioning | Creating migrations |
| `docker-patterns` | Docker + Docker Compose patterns | Infrastructure changes |

### Frontend & Mobile

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `frontend-patterns` | React/Next.js component patterns | Editing `apps/web/`, `apps/mobile-*` |
| `nextjs-turbopack` | Next.js 16 + Turbopack patterns | Next.js configuration or bundling |
| `react-best-practices` | React/TSX quality checklist (hooks, a11y, performance) | Editing React components |
| `compose-multiplatform-patterns` | Expo/Compose multiplatform patterns | Expo mobile app development |
| `shadcn` | shadcn/ui component library patterns | UI component usage |

### Security & Auth

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `security-scan` | Security vulnerability scanning | Before commits |
| `security-review` | Security code review checklist | Auth, tokens, secrets |
| `auth` | Authentication patterns (JWT, OAuth, sessions) | Auth implementation |

### Testing & Quality

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `e2e-testing` | End-to-end testing patterns | Testing user workflows |
| `tdd-workflow` | Test-driven development workflow | New features, bug fixes |
| `coding-standards` | Code quality checklist | All code changes |

### DevOps & Observability

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `turborepo` | Turborepo monorepo orchestration | Monorepo build/cache tasks |
| `turbopack` | Turbopack bundler patterns | Build optimization |

### Learning & Reference

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `continuous-learning-v2` | Continuous learning and knowledge capture | After completing features |
| `context-budget` | Context window management strategies | Large refactors, multi-file changes |
| `documentation-lookup` | API/library documentation lookup (Context7 MCP) | Learning library APIs |

### SDD Skills

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `sdd-init` | Initialize SDD context ✅ (just ran) | Project setup |
| `sdd-explore` | Explore problem space and alternatives | Before planning features |
| `sdd-propose` | Create implementation proposals | Feature design phase |
| `sdd-spec` | Write detailed specifications | Design → implementation |
| `sdd-design` | Create architecture/data model designs | Complex features |
| `sdd-tasks` | Break down into executable tasks | Spec → implementation |
| `sdd-apply` | Execute implementation tasks | Building features |
| `sdd-verify` | Verify implementation against specs | Feature validation |
| `sdd-archive` | Archive completed change artifacts | Cleanup after merge |

### Vercel-Specific Skills

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `vercel-cli` | Vercel CLI operations (deploy, env, logs) | Deployment, environment setup |
| `ai-sdk` | AI SDK patterns (streaming, tool calling, agents) | AI feature implementation |
| `ai-gateway` | AI Gateway provider routing and authentication | AI feature setup |
| `ai-elements` | AI Elements chat UI components | Building chat interfaces |
| `workflow` | Vercel Workflow DevKit (durable agents) | Long-running AI agents |
| `vercel-functions` | Vercel Functions (Edge, Serverless, Fluid Compute) | Serverless logic |
| `routing-middleware` | Routing Middleware for request interception | Auth checks, redirects |
| `vercel-storage` | Vercel Blob, Edge Config, KV storage | File storage, config, caching |

### Project-Specific References

| Skill | Purpose | Triggers |
|-------|---------|----------|
| `skill-creator` | Creating custom skills | Building new project skills |

---

## Skill Selection Strategy

### By Task Type

| Task | Primary Skill | Secondary Skills |
|------|---------------|-------------------|
| **Implement Elixir/Phoenix feature** | `elixir-conventions` (.kiro) + `backend-patterns` | `security-review`, `tdd-workflow`, `test-patterns` (.kiro) |
| **Implement GraphQL resolver** | `graphql-schema-rules` (.kiro) | `dataloader`, `backend-patterns` |
| **Write API tests** | `test-patterns` (.kiro) + `tdd-workflow` | `postgres-patterns` for DB fixtures |
| **Build Next.js feature** | `nextjs-turbopack`, `react-best-practices`, `frontend-patterns` | `shadcn` for UI |
| **Build Expo mobile feature** | `compose-multiplatform-patterns`, `react-best-practices` | `frontend-patterns` |
| **Database migration** | `database-migrations`, `postgres-patterns` | None |
| **Security/auth change** | `security-rules` (.kiro), `security-review` | `auth`, `security-scan` |
| **Performance optimization** | `context-budget`, `postgres-patterns`, `turbopack` | Language-specific patterns |
| **Monorepo setup/config** | `nx-workspace`, `turborepo` | `docker-patterns` for infra |
| **Deploy to Vercel** | `vercel-cli` | `deployments-cicd` |
| **AI feature (chat, agents)** | `ai-sdk`, `ai-elements`, `ai-gateway` | `vercel-functions`, `workflow` for durability |

### By Phase

| Phase | Focus Skills |
|-------|-------------|
| **Phase 1–3** (✅ Complete) | Backend infrastructure — `backend-patterns`, `postgres-patterns`, `security-rules` (.kiro) |
| **Phase 4** (🔄 In Progress) | Events & Venues — `graphql-schema-rules` (.kiro), `api-design`, `postgres-patterns` |
| **Phase 5** (⏳ Next) | Web + Mobile frontends — `nextjs-turbopack`, `compose-multiplatform-patterns`, `react-best-practices`, `shadcn` |
| **Phase 6** (⏳ Later) | Security hardening — `security-review`, `security-scan`, `vercel-functions` (rate limiting) |
| **Phase 7+** (📋 Planned) | Production readiness — `turborepo`, `docker-patterns`, `vercel-cli`, `observability` |

---

## When to Load Skills

**Automatic (via hooks):** Skills are auto-loaded when you edit matching files or run matching commands. For example:
- Edit `apps/api/lib/*.ex` → loads `elixir-conventions`
- Edit `apps/web/**/*.tsx` → loads `react-best-practices`, `nextjs-turbopack`
- Run `npm exec nx` → loads `nx-workspace`
- Edit `.kiro/steering/*.md` → loads steering conventions

**Manual (via Skill tool):** Explicitly invoke a skill when you need its guidance:
```bash
/sdd-explore topic          # Explore before planning
/sdd-propose feature        # Create proposal
/sdd-spec feature           # Write detailed spec
/tdd-workflow               # Test-driven development
/code-review                # Review changes
/security-review            # Security audit
```

---

## Engram Memory Integration

All project context is saved in Engram under:
- **Topic key:** `sdd-init/zeny`
- **Type:** `architecture`
- **Project:** `ZENY`

Query with: `mem_search("sdd-init ZENY", project: "ZENY")`

Future sessions automatically recover this context via `/mem_context`.

---

## Next Steps

1. **Read documentation in order:** `AGENTS.md` → `STACK.md` → `CONTEXT.md` → `ROADMAP.md`
2. **Check active tasks:** Open `.kiro/specs/core-platform-foundation/tasks.md` and find the first unchecked task
3. **Use skills as needed:** See "When to Load Skills" above
4. **Update CONTEXT.md and ROADMAP.md after each session:** Ensures continuity

---

## Skill Registry Metadata

| Key | Value |
|-----|-------|
| Registry Version | 1.0 |
| Generated | 2026-03-26 |
| Project | ZENY (SaaS ticketing platform) |
| Backend | Elixir 1.14+ / Phoenix 1.7 |
| Frontend | Next.js 14+ (scaffolded) |
| Mobile | Expo + React Native × 2 (scaffolded) |
| Phases Complete | 1, 2, 3 |
| Current Phase | 4 (Events & Venues — in progress) |
| Total Skills | 60+ (global) + 7 (project-specific) |
| Memory Backend | Engram (cross-session persistence) |
