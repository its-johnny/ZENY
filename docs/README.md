# ZENY Documentation

Developer-facing guides for setting up, understanding, and deploying ZENY.

> **For agent context** (what is built, what to build next, architecture decisions): see `AGENTS.md`, `STACK.md`, `MEMORY.md`, `ROADMAP.md` at the repo root — those are living working documents for agents, not end-user guides.

## Index

### Guides

| File | Status | Purpose |
|------|--------|---------|
| [guides/setup.md](./guides/setup.md) | stub | Prerequisites, Docker Compose, environment variables, first run |
| [guides/architecture.md](./guides/architecture.md) | stub | System design, data models, auth flow, authorization model |
| [guides/deployment.md](./guides/deployment.md) | stub | Deploy process, environment config, migrations, rollback |
| [guides/troubleshooting.md](./guides/troubleshooting.md) | stub | Common issues, debugging, logs |

### API Reference

| File | Status | Purpose |
|------|--------|---------|
| [api/graphql.md](./api/graphql.md) | stub | GraphQL schema, playground, types, pagination |
| [api/rest.md](./api/rest.md) | stub | REST/webhook endpoints (OpenAPI), request/response examples |
| [api/authentication.md](./api/authentication.md) | stub | JWT auth, OAuth2, scanner token auth lane |

## When to write here

These docs are for **human developers and external integrators** — setup guides, API references, deployment runbooks. Write here when:
- A new developer needs to get the project running locally
- An external team needs to integrate with the API
- The deployment process changes meaningfully

Specs and implementation details live in `.kiro/specs/`. Agent working memory lives in `MEMORY.md` (current session state) and Engram (persistent cross-session memory).
