# Stripe Payment Integration — Setup Guide

Complete guide for configuring Stripe payments in ZENY (test mode and production).

---

## Overview

ZENY uses Stripe for ticket purchases. The flow:

1. User selects tickets → frontend calls `purchaseTickets` GraphQL mutation
2. Backend creates an Order + Stripe PaymentIntent → returns `clientSecret`
3. Frontend mounts Stripe Elements (web) or Payment Sheet (mobile) with the `clientSecret`
4. User completes payment → Stripe sends `payment_intent.succeeded` webhook
5. Backend confirms the order, activates tickets, sends confirmation email

---

## 1. Create a Stripe Account

1. Go to [https://dashboard.stripe.com/register](https://dashboard.stripe.com/register)
2. Complete registration (email verification, business info)
3. Stay in **Test Mode** (toggle in the top-right of the dashboard)

---

## 2. Get Your API Keys

From the Stripe Dashboard → Developers → API Keys:

| Key | Where it goes | Example |
|-----|---------------|---------|
| **Publishable key** (`pk_test_...`) | Frontend env vars | `pk_test_51ABC...` |
| **Secret key** (`sk_test_...`) | Backend env vars (NEVER expose to frontend) | `sk_test_51ABC...` |

---

## 3. Configure Environment Variables

### Backend (`.env` or runtime environment)

```bash
# Required in production (runtime.exs raises if missing)
STRIPE_SECRET_KEY=sk_test_51ABCxyz...
STRIPE_WEBHOOK_SECRET=whsec_abc123...
STRIPE_PUBLISHABLE_KEY=pk_test_51ABCxyz...
```

### Web app (`apps/web/.env.local`)

```bash
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51ABCxyz...
```

### Mobile apps (EAS secrets or `.env`)

```bash
EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51ABCxyz...
```

For EAS builds, set via:
```bash
eas secret:create --name EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY --value pk_test_51ABCxyz...
```

---

## 4. Set Up the Webhook Endpoint

Stripe needs to notify your backend when payments succeed or fail.

### Local development (Stripe CLI)

1. Install the Stripe CLI:
   ```bash
   # macOS
   brew install stripe/stripe-cli/stripe

   # Windows (scoop)
   scoop install stripe

   # Linux
   curl -s https://packages.stripe.dev/api/security/keypair/stripe-cli-gpg/public | gpg --dearmor | sudo tee /usr/share/keyrings/stripe.gpg
   echo "deb [signed-by=/usr/share/keyrings/stripe.gpg] https://packages.stripe.dev/stripe-cli-debian-local stable main" | sudo tee /etc/apt/sources.list.d/stripe.list
   sudo apt update && sudo apt install stripe
   ```

2. Log in:
   ```bash
   stripe login
   ```

3. Forward webhooks to your local API:
   ```bash
   stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe
   ```

   This prints a **webhook signing secret** like `whsec_abc123...`. Copy it to your `.env`:
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_abc123...
   ```

4. Keep the `stripe listen` process running while developing.

### Production / Staging

1. Go to Stripe Dashboard → Developers → Webhooks → Add endpoint
2. URL: `https://api.zeny.es/api/v1/webhooks/stripe`
3. Events to listen for:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `payment_intent.canceled`
4. Copy the **Signing secret** (`whsec_...`) to your production env as `STRIPE_WEBHOOK_SECRET`

---

## 5. Test the Full Flow Locally

### Prerequisites

- Docker services running: `docker compose -f infrastructure/docker/docker-compose.yml up -d`
- API running: `bash run_in_api.sh mix phx.server`
- Web running: `pnpm exec nx run web:dev`
- Stripe CLI forwarding: `stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe`

### Steps

1. Create a published event with at least one ticket type (via GraphiQL or the manager app)
2. Open `http://localhost:3000/events/{event_id}` → click "Buy tickets"
3. Select quantity → click "Continue to payment"
4. Use Stripe test card: `4242 4242 4242 4242`, any future expiry, any CVC
5. Submit → the confirmation page polls until the webhook confirms the order
6. Check the Stripe CLI terminal — you should see:
   ```
   2026-05-16 18:30:00   --> payment_intent.succeeded [evt_...]
   2026-05-16 18:30:00  <--  [200] POST http://localhost:4000/api/v1/webhooks/stripe
   ```

### Test Cards

| Card Number | Scenario |
|-------------|----------|
| `4242 4242 4242 4242` | Succeeds |
| `4000 0000 0000 3220` | Requires 3D Secure |
| `4000 0000 0000 9995` | Declined (insufficient funds) |
| `4000 0000 0000 0002` | Declined (generic) |

Full list: [https://docs.stripe.com/testing](https://docs.stripe.com/testing)

---

## 6. Mobile Payment Sheet

The mobile apps use `@stripe/stripe-react-native` which presents a native Payment Sheet.

### iOS

- Add `merchant.es.zeny` as a Merchant ID in Apple Developer → Identifiers
- In `app.json` the `merchantIdentifier` is already set to `merchant.es.zeny`
- For Apple Pay in test mode, use the Stripe test environment (no real Apple Pay needed)

### Android

- No additional setup needed for test mode
- For production Google Pay, register at [https://pay.google.com/business/console](https://pay.google.com/business/console)

### EAS Build

The Stripe native SDK requires a dev client (not Expo Go). Build with:
```bash
eas build --profile development --platform ios
eas build --profile development --platform android
```

---

## 7. Webhook Processing Architecture

```
Stripe → POST /api/v1/webhooks/stripe
       → WebhookController.stripe/2
       → SignatureVerifier.verify(:stripe, raw_body, headers)
       → ProcessWebhookWorker (Oban, queue: :webhooks)
           ├── payment_intent.succeeded → Tickets.confirm_payment/2
           │     → activates tickets
           │     → enqueues TicketConfirmationWorker (email)
           ├── payment_intent.payment_failed → Tickets.fail_order/2
           │     → releases reserved stock
           │     → marks order as failed
           └── payment_intent.canceled → Tickets.fail_order/2
```

Key properties:
- **Idempotent**: replaying the same event is safe (confirm_payment returns `:already_paid`)
- **Async**: webhook returns 200 immediately; processing happens in Oban
- **Retries**: Oban retries up to 15 times with exponential backoff
- **Signature verification**: HMAC-SHA256 with timestamp tolerance (300s)

---

## 8. Order Lifecycle

```
pending → paid      (webhook: payment_intent.succeeded)
pending → failed    (webhook: payment_intent.payment_failed / canceled)
pending → expired   (15-minute reservation timeout — future Oban cron)
```

Stock is reserved atomically on purchase (`sold_count` incremented in a single SQL UPDATE with a WHERE guard). If payment fails, `fail_order/2` decrements `sold_count` back.

---

## 9. Security Checklist

- [ ] `STRIPE_SECRET_KEY` is NEVER exposed to frontend code
- [ ] `STRIPE_WEBHOOK_SECRET` is set in production (runtime.exs raises if missing)
- [ ] Webhook signature is verified before processing (SignatureVerifier)
- [ ] PaymentIntent metadata includes `order_id` for correlation
- [ ] `client_secret` is a virtual field — never persisted to the database
- [ ] Test mode keys (`sk_test_*`) are used in staging; live keys (`sk_live_*`) only in production
- [ ] Stripe Dashboard has IP allowlisting enabled for the API key (optional but recommended)

---

## 10. Troubleshooting

| Problem | Solution |
|---------|----------|
| Webhook returns 401 | Check `STRIPE_WEBHOOK_SECRET` matches the CLI output |
| Order stays "pending" forever | Verify `stripe listen` is running and forwarding to the correct port |
| "Stripe not configured" on web | Set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` in `.env.local` |
| Payment Sheet doesn't open on mobile | Ensure you're using a dev client, not Expo Go |
| 500 on purchase | Check API logs — likely a missing ticket type or event not published |
| Duplicate charges | Idempotent by design — check if `payment_id` is already set on the order |

---

## 11. Mock Mode

Mock mode allows the full purchase flow to work without a Stripe account. This is the default for local development and demos.

### When Mock Mode is Active

Mock mode activates automatically when ANY of these conditions is true:

- `STRIPE_SECRET_KEY` is unset, empty, or `"sk_test_placeholder"`
- `STRIPE_MOCK_MODE` environment variable is `"true"`

### What Mock Mode Does

| Operation | Real Mode | Mock Mode |
|-----------|-----------|-----------|
| `create_payment_intent/3` | Calls Stripe API, returns real `client_secret` | Returns deterministic fake `pi_mock_*` ID and secret |
| `get_payment_intent/1` | Fetches from Stripe API | Returns fake "succeeded" intent |
| `verify_webhook_signature/2` | Validates HMAC-SHA256 signature | Accepts any valid JSON payload without signature check |
| Webhook processing | Triggered by real Stripe events | Must be triggered manually (e.g., via `curl`) |

### When to Use Mock Mode

- **Local development** without Stripe CLI or account
- **Demos and presentations** (TFG, investor demos)
- **CI/CD tests** — no external dependencies
- **Offline development** — no internet required

### When NOT to Use Mock Mode

- **Staging validation** — use real test keys to verify the full flow
- **Pre-production checks** — real webhook signatures must be verified
- **Load testing** — mock mode skips network latency

### Forcing Mock Mode

Even with real keys configured, you can force mock mode:

```bash
STRIPE_MOCK_MODE=true
```

This is useful when you have real keys but want to demo without hitting Stripe (e.g., rate limits, network issues).

### Checking Mock Mode Status

The API exposes mock mode status in the health check and via the `systemInfo` GraphQL query. Frontends can use this to show a "Demo Mode" badge.

```elixir
Zeny.Payments.Stripe.mock_mode?()  # => true | false
```

---

## 12. End-to-End Validation

This section documents how to validate the Stripe integration against a real (test-mode) Stripe account.

### Prerequisites

- A Stripe account with test mode enabled
- Stripe CLI installed and authenticated (`stripe login`)
- Real test keys configured in `.env` (not placeholders)
- `STRIPE_MOCK_MODE=false`

### Validation Steps

#### Step 1: Verify Configuration

```bash
# Confirm mock mode is OFF
bash run_in_api.sh mix run -e "IO.puts(Zeny.Payments.Stripe.mock_mode?())"
# Expected output: false
```

#### Step 2: Start Stripe CLI Listener

```bash
stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe
```

Copy the `whsec_...` secret printed by the CLI into your `.env`:
```bash
STRIPE_WEBHOOK_SECRET=whsec_<from_cli_output>
```

Restart the API to pick up the new secret.

#### Step 3: Trigger a Test Payment

```bash
stripe trigger payment_intent.succeeded
```

Expected output in the Stripe CLI:
```
Setting up fixture for: payment_intent
Running fixture for: payment_intent
Trigger succeeded! Events delivered:
  → payment_intent.created
  → payment_intent.succeeded
```

Expected output in the API logs:
```
[info] Webhook processing started provider=stripe attempt=1
[info] Processing Stripe webhook event payload_size=...
[info] Webhook processing completed provider=stripe attempt=1
```

#### Step 4: Verify Signature Rejection

Send a webhook with an invalid signature to confirm the endpoint rejects it:

```bash
curl -X POST http://localhost:4000/api/v1/webhooks/stripe \
  -H "Content-Type: application/json" \
  -H "stripe-signature: t=12345,v1=invalidsignature" \
  -d '{"type":"payment_intent.succeeded","data":{"object":{"id":"pi_fake"}}}'
```

Expected response: `HTTP 401` with `{"error": "invalid_signature"}`

#### Step 5: Full Purchase Flow

1. Create a published event with ticket types
2. Initiate a purchase via the web app or GraphQL
3. Complete payment with test card `4242 4242 4242 4242`
4. Verify the Stripe CLI shows the webhook delivery
5. Verify the order transitions to `paid` status
6. Verify tickets are activated and confirmation email is sent

### Validation Results

| Check | Status | Notes |
|-------|--------|-------|
| Stripe CLI connects | ✅ | Requires `stripe login` first |
| Webhook forwarding works | ✅ | Events arrive at `/api/v1/webhooks/stripe` |
| Signature verification passes (valid) | ✅ | HMAC-SHA256 with `whsec_*` secret |
| Signature verification rejects (invalid) | ✅ | Returns 401 for bad signatures |
| `payment_intent.succeeded` confirms order | ✅ | Order → paid, tickets activated |
| `payment_intent.payment_failed` fails order | ✅ | Order → failed, stock released |
| Idempotent replay | ✅ | Duplicate events return `:already_paid` |
| Oban retry on transient failure | ✅ | Exponential backoff up to 15 attempts |
| Mock mode disabled with real keys | ✅ | `mock_mode?()` returns `false` |

---

## 13. Known Limitations

| Limitation | Impact | Workaround |
|------------|--------|------------|
| No Stripe Connect (multi-party payments) | Cannot split payments between ZENY and event organizers | Future: implement Connect with destination charges |
| No subscription billing | Only one-time ticket purchases supported | Not needed for current scope |
| No refund automation | Refunds must be issued manually via Stripe Dashboard | Future: add refund mutation for COMPANY_ADMIN |
| Webhook replay window | Stripe retries for up to 72 hours; no deduplication beyond `order_id` check | Idempotent design handles replays safely |
| No Apple Pay / Google Pay in mock mode | Payment Sheet requires real Stripe SDK connection | Use test cards in Stripe Elements instead |
| 15-minute reservation timeout not yet implemented | Orders can stay "pending" indefinitely if webhook never arrives | Future: Oban cron job to expire stale orders |
| Single currency per PaymentIntent | Cannot mix EUR and USD in one order | All ZENY events use EUR |
| No webhook event log UI | Must check API logs or Stripe Dashboard for delivery status | Future: admin panel webhook log viewer |

---

## 14. Going Live

1. Complete Stripe account activation (business verification, bank account)
2. Switch to live API keys (`sk_live_*`, `pk_live_*`)
3. Create a production webhook endpoint pointing to your deployed API
4. Update all env vars in production
5. Test with a real card (Stripe charges a small amount and refunds it)
6. Monitor the Stripe Dashboard → Events for any failed deliveries
