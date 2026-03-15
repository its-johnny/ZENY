---
inclusion: auto
---

# GraphQL Schema Rules for ZENY

## Naming Conventions

- Types: PascalCase — `User`, `Company`, `Event`
- Fields: camelCase — `startDate`, `companyId`, `avatarUrl`
- Mutations: verb + noun — `createEvent`, `updateProfile`, `deleteVenue`
- Queries: noun or noun + filter — `event`, `events`, `currentUser`
- Enums: SCREAMING_SNAKE_CASE — `DRAFT`, `PUBLISHED`, `COMPANY_ADMIN`
- Input types: suffix with `Input` — `CreateEventInput`, `UpdateProfileInput`

## Pagination

All list queries must use cursor-based pagination:

```graphql
type EventConnection {
  edges: [EventEdge!]!
  pageInfo: PageInfo!
}
type EventEdge {
  node: Event!
  cursor: String!
}
type PageInfo {
  hasNextPage: Boolean!
  hasPreviousPage: Boolean!
  startCursor: String
  endCursor: String
}
```

Never return unbounded lists.

## Error Format

All errors follow this structure:

```json
{
  "errors": [
    {
      "message": "Human-readable message",
      "extensions": {
        "code": "VALIDATION_ERROR",
        "field": "email"
      }
    }
  ]
}
```

Error codes: `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `RATE_LIMITED`, `INTERNAL_ERROR`

## Authentication

- All mutations except `register` and `loginWithEmail` require a valid access token
- Pass token as `Authorization: Bearer <token>` header
- Return `UNAUTHORIZED` (401) for missing/expired token
- Return `FORBIDDEN` (403) for valid token but insufficient role

## Mutations

- Always return the mutated resource on success
- Always return typed errors — never just `Boolean`
- Use union return types for operations that can fail in multiple ways:

```graphql
union CreateEventResult = Event | ValidationError | AuthorizationError
```

## N+1 Prevention

- Use Dataloader for all association fields
- Never call Repo inside a resolver directly
- Batch all DB calls through context loaders
