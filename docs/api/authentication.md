# Authentication

ZENY has separate authentication lanes for users and scanner devices. Never reuse one lane for the other.

## User JWT Lane

| Property | Value |
|----------|-------|
| Header | `Authorization: Bearer <access_token>` |
| Algorithm | RS256 |
| Access token TTL | 15 minutes |
| Refresh token TTL | 7 days |
| Refresh storage | Hash in database |
| Applies to | GraphQL protected queries/mutations |

Supported login methods:

- Email/password with bcrypt cost >= 12.
- Google and Apple OAuth where client credentials are configured.
- TOTP 2FA and backup codes for accounts with 2FA enabled.
- Refresh-token rotation via the GraphQL refresh flow.

## Scanner Token Lane

| Property | Value |
|----------|-------|
| Activation | `POST /api/scanner/activate` body: `{ "token": "...", "deviceId": "..." }` |
| Scanner REST header | `X-Scanner-Token: <raw_token>` |
| Scope | One event and validity window |
| Storage | SHA-256 hash using `SCANNER_TOKEN_SALT` |
| Applies to | `/api/scanner/*` only |

Scanner tokens cannot access user GraphQL operations. The activation response returns an encrypted offline cache and a Phoenix channel token for `scanner:<event_id>` realtime updates.

## Demo Notes

- Seeded scanner token: `FEST01`.
- Set `SCANNER_TOKEN_SALT` before seeding and keep the same value at API runtime.
- Set `SCANNER_PEPPER` for the scanner hash cache. Do not expose it in logs, screenshots, or submitted docs.

## References

- Security rules: `.kiro/steering/security-rules.md`
- Scanner rules: `.kiro/steering/scanner-context.md`
- Runtime API docs: `http://localhost:4000/docs/graphql.sdl` and `http://localhost:4000/docs/openapi.json` in dev/test
