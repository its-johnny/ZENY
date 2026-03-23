# GraphQL API

> **Status**: stub — to be written as the schema stabilises (Phase 4+).

## Playground

GraphiQL is available at http://localhost:4000/graphiql in development.

## Planned content

- Authentication: `Authorization: Bearer <access_token>` header required on all mutations except `register` and `login`
- Pagination: cursor-based only (`Connection` / `Edge` / `PageInfo` pattern)
- Error format: structured errors with `code`, `field`, and `message`
- Type naming conventions: PascalCase types, camelCase fields, SCREAMING_SNAKE_CASE enums
- Generated types: see `packages/api-client/` for TypeScript client and generated types
- Rate limits: auth endpoints 5 req/15min per IP, password reset 3 req/hour per email
- Query depth limit: 10

## Schema reference

Schema types: `apps/api/lib/zeny_web/schema/types/`
Resolvers: `apps/api/lib/zeny_web/resolvers/`
Conventions: `.kiro/steering/graphql-schema-rules.md`
