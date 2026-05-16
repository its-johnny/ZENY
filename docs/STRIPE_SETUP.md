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

## 11. Going Live

1. Complete Stripe account activation (business verification, bank account)
2. Switch to live API keys (`sk_live_*`, `pk_live_*`)
3. Create a production webhook endpoint pointing to your deployed API
4. Update all env vars in production
5. Test with a real card (Stripe charges a small amount and refunds it)
6. Monitor the Stripe Dashboard → Events for any failed deliveries
