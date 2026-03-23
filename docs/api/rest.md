# REST API

> **Status**: stub — webhook and scanner endpoints to be documented as implemented.

## Base URL

`http://localhost:4000` (development)

## Endpoints

### Health & Metrics

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Service health check |
| GET | `/metrics` | Prometheus metrics |

### Scanner (X-Scanner-Token auth)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/scanner/activate` | Activate scanner token, receive encrypted hash cache |
| POST | `/api/scanner/verify` | Online ticket validation |
| POST | `/api/scanner/sync` | Sync offline scan queue |
| GET | `/api/scanner/cache/refresh` | Refresh hash cache for event |

Auth header for scanner endpoints: `X-Scanner-Token: <token>`

### Webhooks

| Method | Path | Description |
|--------|------|-------------|
| POST | `/webhooks/stripe` | Stripe payment events |
| POST | `/webhooks/redsys` | Redsys payment events |
| POST | `/webhooks/paypal` | PayPal payment events |

## Planned content

- Full OpenAPI/Swagger spec (Task 75 in `.kiro/specs/core-platform-foundation/tasks.md`)
- Request/response examples per endpoint
- Error codes and handling
