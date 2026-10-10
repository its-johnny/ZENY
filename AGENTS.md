# ZENY Agent Manual

`AGENTS.md` and `CLAUDE.md` are intentionally identical. Keep both files in sync and under 200 lines.

## Project

ZENY is a SaaS ticketing platform for live events with fraud-resistant validation.
Its core differentiator is an offline-capable scanner that validates tickets with cryptographic hash caches when there is no internet connection.

Targets: online validation <100ms p99; offline validation <50ms; API responses <300ms p99 globally; 50,000 concurrent users.

## Mandatory Read Order

Read these before touching code or docs:

1. `AGENTS.md` or `CLAUDE.md`
2. `STACK.md`
3. `CONTEXT.md`
4. `ROADMAP.md`
5. `.kiro/specs/core-platform-foundation/tasks.md`
6. Relevant `.kiro/specs/core-platform-foundation/requirements.md`
7. Relevant `.kiro/specs/core-platform-foundation/design.md`
8. Relevant `.kiro/steering/*.md`
9. `SCANNER_BEHAVIOUR.md` only when touching scanner or TOTP flows

Do not skip `CONTEXT.md`; it is the current working memory.

## Source Of Truth

`.kiro/` is authoritative:
- `tasks.md` tracks the implementation plan and checkbox status.
- `requirements.md` defines acceptance criteria.
- `design.md` defines architecture, data models, and contracts.
- `.kiro/steering/` defines non-negotiable engineering rules.

Before work:
1. Check task status.
2. Cross-reference requirements and design.
3. Read the relevant steering file.
4. Implement narrowly.
5. Verify.
6. Update docs and task status when functional state changes.

## Repo Map

- `apps/api`: Elixir/Phoenix API, GraphQL, scanner REST, webhooks
- `apps/web`: unified Next.js public site, dashboard, and `/backoffice/*` admin area
- `apps/mobile-user`: Expo consumer app
- `apps/mobile-manager`: Expo manager and scanner app
- `packages/ui`: shared React UI
- `packages/types`: shared TypeScript types
- `packages/api-client`: GraphQL client and typed operations
- `packages/config`: shared tooling config
- `packages/totp`: scanner crypto helpers
- `infrastructure/docker`: local services
- `.kiro`: specs and steering

## Commands

Backend commands must use the WSL helper:

```bash
bash run_in_api.sh mix deps.get
bash run_in_api.sh mix ecto.setup
bash run_in_api.sh mix phx.server
bash run_in_api.sh mix compile --warnings-as-errors
bash run_in_api.sh mix credo --strict
bash run_in_api.sh mix test.fast
bash run_in_api.sh mix test
```

Frontend and workspace commands:

```bash
pnpm exec nx run web:dev
pnpm exec nx affected --target=lint
pnpm exec nx affected --target=typecheck
pnpm exec nx affected --target=test
pnpm exec nx run api-client:codegen
```

Local services:

```bash
docker compose -f infrastructure/docker/docker-compose.yml up -d
docker compose -f infrastructure/docker/docker-compose.yml down
```

Service URLs:
- API: `http://localhost:4000`
- GraphiQL: `http://localhost:4000/graphiql`
- Web and backoffice: `http://localhost:3000` (`/backoffice/*` for admin)
- Mailhog: `http://localhost:8025`
- Meilisearch: `http://localhost:7700`
- Jaeger UI: `http://localhost:16686`

## Windows And WSL Gotchas

- Never run `mix` directly from PowerShell; use `bash run_in_api.sh mix ...`.
- The repo path may contain Windows characters that break raw WSL shell assumptions.
- WSL and Windows can have different Elixir and native dependency builds.
- If `bcrypt_elixir` fails, run `bash run_in_api.sh mix deps.compile bcrypt_elixir --force`.
- Prefer PowerShell working-directory parameters over chained shell commands.
- Do not modify global git identity or `.gitconfig`.
- Local tools are IntelliJ, Kiro, VS Code, Cursor, OpenCode, and automation/test harnesses. Do not add repo config for unused IDEs.

## Security Rules

- bcrypt cost must be >= 12.
- JWTs use RS256; access tokens last 15 minutes; refresh tokens last 7 days.
- Store tokens as hashes, never plaintext.
- Web auth tokens use httpOnly cookies; never localStorage.
- Rate-limit auth and sensitive endpoints.
- Validate input with Ecto changesets or zod.
- Use Ecto parameterized queries; no SQL string interpolation.
- Audit log before privileged execution.
- Do not log secrets, tokens, or PII.
- Scanner tokens are separate from user JWTs.
- GraphQL production introspection is disabled and query depth is limited.

## GraphQL And API Rules

- Use cursor pagination only, preferably Absinthe Relay connections.
- Avoid N+1 queries with Dataloader or equivalent batching.
- Return structured errors without leaking internals.
- Frontend GraphQL operations belong in `@zeny/api-client`, not inline in app components.
- Company-scoped mutations must verify membership and role.
- Backoffice privileged mutations require role checks and audit logging.

## Scanner Guardrails

When touching scanner or TOTP code:
- Read `SCANNER_BEHAVIOUR.md` first.
- Keep online and offline validation behaviorally equivalent.
- Every scan attempt must produce an audit trail.
- Offline caches must be encrypted with AES-256-GCM in secure storage.
- Conflict resolution uses first timestamp wins on the server.
- Revocation must propagate in under 1 second via Phoenix Channels.

## Testing And Quality Gates

Use focused verification while iterating, then broaden for risky changes.

Backend:
- `bash run_in_api.sh mix compile --warnings-as-errors`
- `bash run_in_api.sh mix credo --strict`
- `bash run_in_api.sh mix test.fast`
- `bash run_in_api.sh mix test` for broad backend changes

Frontend:
- `pnpm exec nx affected --target=lint`
- `pnpm exec nx affected --target=typecheck`
- `pnpm exec nx affected --target=test`

Run Playwright or browser checks for user-facing UI or E2E changes.

## Documentation Rules

Update:
- `CONTEXT.md` after functional state changes.
- `ROADMAP.md` when phase or milestone status changes.
- `.kiro/specs/core-platform-foundation/tasks.md` when task status changes.
- `STACK.md` only for architecture or technology decisions.
- `SCANNER_BEHAVIOUR.md` before changing scanner contracts.
- `CHANGELOG.md` only for releases or version bumps.

Pure docs, test-only changes, and behavior-preserving refactors do not require roadmap updates.

## Hooks And Skills

Hooks must be small, cross-platform, and non-blocking unless they are proven reliable in Windows and WSL.
Avoid on-save hooks that run heavy builds, direct `mix`, or package-manager commands.

Skills must be concise:
- Frontmatter contains only `name` and `description`.
- Body explains when to use the skill and the shortest safe workflow.
- Keep long references in `references/` and scripts in `scripts/`.
- Prefer `pnpm exec nx ...` for Nx and `bash run_in_api.sh mix ...` for API tasks.

## Git Rules

- Use Conventional Commits: `feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`, `perf:`, `ci:`.
- Keep commits small and atomic.
- Never add AI co-author attribution.
- Never revert user changes unless explicitly asked.
- Do not commit generated local artefacts such as `.tsbuildinfo`, caches, logs, or local locks.
- Check `git status --short` before staging and before committing.

## Cursor Cloud

The Cloud Agent image provides Elixir 1.18.4 / OTP 27 (`mix.exs` requires `~> 1.18`) and Docker. Boot starts Postgres, Redis, Meilisearch, Mailhog, Jaeger, the API on `:4000`, and web on `:3000`. CORS allows `localhost:3000` and `127.0.0.1:3000`. Demo login: `user@zeny.es` / `User123!`.

## Operating Style

Read first, then act decisively. Prefer existing patterns, keep edits scoped, and surface spec conflicts.
Current focus is final TFG delivery: polished web visual verification, mobile deployment readiness, scanner demo confidence, and documentation consistency.
Tracked tool folders are `.kiro`, `.vscode`, `.cursor`, `.codex`, `.agents`, and `.github`; local caches stay ignored.
