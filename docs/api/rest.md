# REST API

ZENY uses GraphQL for application data and REST for operational HTTP surfaces where simple retryable endpoints are useful: health checks, metrics, scanner operations, and payment webhooks.

## Base URL

Development: `http://localhost:4000`

The live OpenAPI document is served in dev/test at `http://localhost:4000/docs/openapi.json`.

## Health & Metrics

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Service health check |
| `GET` | `/metrics` | Prometheus metrics |

## Scanner Endpoints

Scanner credentials are separate from user JWTs. `activate` receives the raw token in the request body; subsequent scanner calls use `X-Scanner-Token`.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/api/scanner/activate` | Body `token` | Activate scanner token and receive encrypted hash cache plus Phoenix channel token |
| `POST` | `/api/scanner/verify` | `X-Scanner-Token` | Online ticket validation |
| `POST` | `/api/scanner/sync` | `X-Scanner-Token` | Sync offline scan queue |
| `GET` | `/api/scanner/cache/refresh` | `X-Scanner-Token` | Refresh encrypted hash cache |

### Activate

```bash
curl -X POST http://localhost:4000/api/scanner/activate \
  -H "Content-Type: application/json" \
  -d '{"token":"FEST01","deviceId":"demo-device-001"}'
```

Response includes `encryptedCache`, `channelToken`, and `eventMeta`.

### Verify

```bash
curl -X POST http://localhost:4000/api/scanner/verify \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: FEST01" \
  -d '{"qrPayload":"{\"ticketId\":\"<ticket_id>\",\"eventId\":\"<event_id>\",\"totp\":\"<current_qr_totp>\"}"}'
```

`totp` must be copied from the currently displayed rotating QR. Online verification rejects payloads without a valid current TOTP as `invalid`; offline validation uses the encrypted hash cache and local used log instead of this REST endpoint.

Valid results are `valid`, `already_used`, and `invalid`.

### Sync

```bash
curl -X POST http://localhost:4000/api/scanner/sync \
  -H "Content-Type: application/json" \
  -H "X-Scanner-Token: FEST01" \
  -d '{"scans":[{"id":"local-1","ticketId":"<ticket_id>","eventId":"<event_id>","deviceId":"demo-device-001","scannedAt":"2026-06-01T21:30:00Z","result":"valid"}]}'
```

## Payment Webhooks

Payment webhooks live under `/api/v1/webhooks/*` and verify provider signatures before enqueueing Oban jobs.

| Method | Path | Provider |
|--------|------|----------|
| `POST` | `/api/v1/webhooks/stripe` | Stripe |
| `POST` | `/api/v1/webhooks/redsys` | Redsys |
| `POST` | `/api/v1/webhooks/paypal` | PayPal |
| `POST` | `/api/v1/webhooks/revolut` | Revolut |
| `POST` | `/api/v1/webhooks/google-pay` | Google Pay |
| `POST` | `/api/v1/webhooks/apple-pay` | Apple Pay |

For local Stripe testing:

```bash
stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe
```
