# AGENTS.md

## Purpose

Operating instructions for human contributors and AI agents working on ZENY.

## Project Shape

- apps/api: Elixir/Phoenix backend
- apps/web: Next.js web app
- apps/mobile-user: user mobile app
- apps/mobile-manager: manager and scanner mobile app
- shared packages under packages/

## Read-First Order

1. PROMPT.md
2. STACK.md
3. CONTEXT.md
4. ROADMAP.md
5. SCANNER_BEHAVIOUR.md (if touching scanner flow)

## Working Rules

1. Use Conventional Commits.
2. Keep changes small and atomic.
3. Add or update tests with functional changes.
4. Never hardcode secrets.
5. Preserve role boundaries and tenant boundaries.
6. Backoffice privileged mutations must audit-log before execution.

## Documentation Update Cadence

Every feature or architecture PR must update:

- CONTEXT.md: what changed and current status
- ROADMAP.md: phase/task progress
- CHANGELOG.md: user-visible or operationally relevant changes

## Quality Gates (minimum)

- lint passes
- typecheck passes
- tests pass
- security checks for auth and scanner paths

## Scanner-Specific Guardrails

If touching scanner mode:

1. Treat SCANNER_BEHAVIOUR.md as contract.
2. Keep online and offline flows behaviorally equivalent where specified.
3. Validate token scoping and revocation behavior.
4. Preserve audit trail for every scan path.

## Branch and PR Guidance

- Branch naming:
  - feat/<scope>
  - fix/<scope>
  - chore/<scope>
- PR template must include:
  - scope
  - security impact
  - performance impact
  - docs updated yes/no

## Initial Testing Targets

- auth flow and RBAC
- scanner activate/verify/sync paths
- payment webhook idempotency
- conflict resolution path for offline scanner sync
