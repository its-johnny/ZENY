## Plan: ZENY Nx Architecture-First Roadmap

Architecture-first roadmap aligned to the selected decisions:
1. Nx monorepo
2. All 3 payment providers from the first milestone
3. Minimal internal backoffice included early

## Steps

1. Phase A: Architecture and governance baseline
Finalize STACK.md decisions, ADR process, CI quality gates, and security baseline policies.

2. Phase B: Nx workspace and infra bootstrap (depends on 1)
Create apps and shared packages structure, Docker Compose stack, env/secrets strategy, and base pipelines.

3. Phase C: Auth, RBAC, multitenancy core (depends on 2)
Implement RS256 auth flow, refresh rotation, role model, company memberships, scanner-token auth lane.

4. Phase D: Events, tickets, and purchase domain baseline (depends on 3)
Build event CRUD, ticket tiers, transactional purchase integrity, TOTP seed lifecycle contract.

5. Phase E: Payments in first milestone (parallel with 4 once interfaces exist)
Implement Stripe, Redsys, and PayPal adapters with webhook validation, idempotency, reconciliation logs.

6. Phase F: Scanner online-first and hash-cache activation (depends on 4 and 3)
Implement token lifecycle, activation endpoint, online verify, manager live check-in feed via Phoenix Channels, revocation propagation.

7. Phase G: Scanner offline sync and conflict engine (depends on 6)
Implement local queue, sync endpoint, conflict resolution, and manager-visible conflict audit trails.

8. Phase H: Minimal internal backoffice early (depends on 3, parallel with 6)
Deliver SUPERADMIN/SUPPORT-only surface: user/company/ticket lookup, force refund, suspend actions, immutable audits.

9. Phase I: Security hardening pass (parallel with 5 to 8, release-blocking)
Complete CSP/CSRF/HSTS/rate-limit/bruteforce controls, GraphQL hardening, anti-bot, GDPR export/erasure.

10. Phase J: Documentation operating system (continuous, final polish after A to I)
Maintain README, docs, context, roadmap, agents, TFG, scanner spec alignment on every iteration.

## Dependencies and Parallelism

1. Critical blocking chain: A -> B -> C -> D -> F -> G.
2. Parallel after C: E (payments) and H (minimal backoffice).
3. I (security hardening) starts early but must be complete before beta.
4. J (documentation) runs continuously and is finalized before release.

## Relevant Files

- PROMPT.md - canonical requirements source
- README.md - seed file to expand into quickstart + architecture + runbooks

## Verification

1. CI per app/package: lint, typecheck, unit, integration.
2. Security gates: auth hardening, dependency scan, CSRF/CSP/rate-limit tests.
3. Performance gates: checkout p99 under 300ms, online scan under 100ms target, offline validation under 50ms, scan feed latency under 200ms.
4. Scanner correctness matrix: valid/used/invalid paths, offline dedupe, sync idempotency, token revoke propagation.
5. Payments correctness matrix: signatures, webhook replay safety, refund/reversal behavior, failure recovery.
6. Backoffice auditability: privileged mutations always write immutable audit records before execution.

## Scope Boundaries

1. Included in first milestone: runnable monorepo skeleton, auth+RBAC, event CRUD, ticket purchase baseline, all 3 payments, online scanner, minimal backoffice, foundational docs.
2. Deferred after first milestone: full social depth, advanced recommendations, full analytics suite, rich merch/seat mapping expansion.
