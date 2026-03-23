# Architecture Guide

> **Status**: stub — to be written after Phase 4 (Event management) is complete.

## Planned content

- System context diagram (Expo apps, Next.js web, Elixir/Phoenix API, backoffice)
- Data models: Users, Companies, Events, Venues, Tickets, Scanner Tokens
- Authentication flow: JWT RS256 access/refresh cycle, OAuth2, 2FA
- Authorization model: RBAC roles and company-scoped permissions
- Scanner system: online vs offline validation, hash cache, sync queue
- Background jobs: Oban worker patterns, job idempotency
- Search: Meilisearch indexing strategy
- Storage: S3-compatible upload flow

## Current reference

The authoritative architecture reference is `.kiro/specs/core-platform-foundation/design.md`.
For technology decisions and rationale, see `STACK.md` at the repo root.
