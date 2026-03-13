# DOCS.md

## Documentation Hub

This file is the entrypoint to the ZENY documentation system and maps the key documents used by engineers and AI agents.

## Core Documents

- README.md: project overview, quick start, local setup.
- STACK.md: architecture and technology decisions.
- CONTEXT.md: living implementation state.
- ROADMAP.md: phase tracking and execution timeline.
- AGENTS.md: contributor and AI-agent workflow rules.
- SCANNER_BEHAVIOUR.md: scanner mode operational specification.
- TFG.md: formal academic documentation (Grado Superior format).
- CHANGELOG.md: release and change history.

## Docs Site Plan (docs.zeny.es)

Target framework: VitePress.

Initial sections:

1. Architecture overview
2. API reference (GraphQL + REST)
3. Security model
4. Scanner mode deep dive
5. Data model and ER diagrams
6. Operations and runbooks
7. CI/CD and deployment
8. Performance and benchmarking

## API Documentation Scope

### GraphQL

- schema types and operations
- auth scopes and role constraints
- pagination and error model

### REST

- scanner endpoints:
  - POST /api/scanner/activate
  - POST /api/scanner/verify
  - POST /api/scanner/sync
  - GET /api/scanner/cache/refresh
- payment webhooks:
  - POST /webhooks/stripe
  - POST /webhooks/redsys
  - POST /webhooks/paypal

## Architecture Diagrams

Planned Mermaid artifacts:

- monorepo app/package diagram
- request lifecycle for ticket checkout
- scanner online/offline flow
- payment provider orchestration
- audit log and backoffice action chain

## Ownership and Update Rules

- Every feature PR must update CONTEXT.md and ROADMAP.md.
- Any architecture changes must update STACK.md.
- Any scanner behavior changes must update SCANNER_BEHAVIOUR.md first.
