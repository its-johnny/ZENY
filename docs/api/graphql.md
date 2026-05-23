# GraphQL API

GraphQL is the primary application API for web, backoffice, and mobile clients.

## Development URLs

| Resource | URL |
|----------|-----|
| Endpoint | `http://localhost:4000/graphql` |
| GraphiQL | `http://localhost:4000/graphiql` |
| SDL | `http://localhost:4000/docs/graphql.sdl` |
| Introspection JSON | `http://localhost:4000/docs/graphql.json` |

The `/docs/*` endpoints are available in `dev` and `test`; production disables runtime documentation and GraphQL introspection.

## Auth

Protected operations use:

```http
Authorization: Bearer <access_token>
Content-Type: application/json
```

Anonymous operations include registration, login, public event browsing, and password reset request flows. Privileged operations enforce global roles (`SUPERADMIN`, `SUPPORT`) or company roles (`COMPANY_ADMIN`, `MANAGER`) in Absinthe middleware/resolvers.

## Main Surfaces

| Domain | Examples |
|--------|----------|
| Auth | `register`, `login`, `refreshToken`, `logout`, password reset, 2FA, OAuth login |
| Users | `currentUser`, profile update, sessions, notification preferences |
| Companies | create/update company, manager invitations, `myCompany` |
| Events/Venues | public event listing, manager event CRUD, publish/archive, venue CRUD |
| Tickets | `eventTicketTypes`, `purchaseTickets`, `confirmPayment`, `myTickets`, `ticket` |
| Scanner Admin | `createScannerToken`, `scannerTokens`, `revokeScannerToken`, `scanLogs` |
| Backoffice | users, companies, audit logs, platform stats |

## Operational Rules

- Pagination uses cursor connections where available; legacy offset pages are documented as exceptions in the technical report.
- Query depth is limited to 10.
- Query complexity is limited by the API pipeline.
- Production introspection is disabled.
- TypeScript client operations live in `packages/api-client`; app components should not inline new GraphQL documents.

## References

- Schema types: `apps/api/lib/zeny_web/schema/types/`
- Queries/mutations: `apps/api/lib/zeny_web/schema/queries/`, `apps/api/lib/zeny_web/schema/mutations/`
- Resolvers: `apps/api/lib/zeny_web/resolvers/`
- Rules: `.kiro/steering/graphql-schema-rules.md`
