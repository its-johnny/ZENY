# DEMO_PLAN.md — TFG Presentation Demo

This document contains everything needed to verify, prepare, and execute the ZENY TFG demo. It is designed so that any LLM or developer can pick it up and ensure the demo works end-to-end.

---

## Demo Scenario

**Participants:**
- **Johnny** (project author) — acts as a consumer buying tickets on ZENY app
- **Companion** (classmate) — acts as door staff scanning tickets on ZENY Manager app

**Flow:**
1. Johnny opens ZENY consumer app → logs in → browses events → buys a ticket with Stripe
2. Johnny sees the ticket with a QR code in "My Tickets"
3. Companion opens ZENY Manager app → logs in → activates scanner with token → scans Johnny's QR
4. Scanner shows ✅ VALID — ticket is marked as used
5. If Johnny tries to show the same QR again → scanner shows ⚠️ ALREADY USED

---

## Credentials

| Role | App | Email | Password |
|------|-----|-------|----------|
| Consumer (Johnny) | ZENY | `demo@zeny.es` | `Demo1234!` |
| Door Staff (Companion) | ZENY Manager | `portero@zeny.es` | `Demo1234!` |
| Admin (backup) | Backoffice | `admin@zeny.es` | `Password1!` |

**Scanner Token:** `PUERTA1` (companion enters this in Manager app to activate scanner mode)

**Stripe Test Card:** `4242 4242 4242 4242` / any future expiry / any 3-digit CVC

---

## Infrastructure Required

All services must be running on Johnny's laptop:

| Service | Command | URL | Port |
|---------|---------|-----|------|
| Docker services | `docker compose -f infrastructure/docker/docker-compose.yml up -d` | — | Various |
| PostgreSQL | (via Docker) | — | 5432 |
| Redis | (via Docker) | — | 6379 |
| Meilisearch | (via Docker) | http://localhost:7700 | 7700 |
| Mailhog | (via Docker) | http://localhost:8025 | 8025 |
| API (Phoenix) | `bash run_in_api.sh mix phx.server` | http://localhost:4000 | 4000 |
| Web | `npx next dev --port 3000` (in apps/web) | http://localhost:3000 | 3000 |
| Backoffice | `npx next dev --port 3001` (in apps/backoffice) | http://localhost:3001 | 3001 |
| Expo (consumer) | `npx expo start --port 8081 --dev-client` (in apps/mobile-user) | http://localhost:8081 | 8081 |
| Expo (manager) | `npx expo start --port 8082 --dev-client` (in apps/mobile-manager) | http://localhost:8082 | 8082 |

**Network requirement:** Johnny's phone and companion's phone must be on the same WiFi as the laptop. The Expo dev servers broadcast on the LAN IP (currently `192.168.0.42`).

---

## Pre-Demo Checklist

### 1. Database & Seed Data

- [ ] Docker services running (`docker compose up -d`)
- [ ] Database exists and is migrated: `bash run_in_api.sh mix ecto.setup`
- [ ] Demo seed executed: `bash run_in_api.sh mix run priv/repo/seeds/demo.exs`
- [ ] Verify users exist: query `users` table for `demo@zeny.es` and `portero@zeny.es`
- [ ] Verify event exists: query `events` table for "Noche ZENY - Demo TFG" with `visibility = 'published'`
- [ ] Verify ticket types exist: query `ticket_types` for the event (should have "Entrada General" 1500 cents and "VIP" 3500 cents)
- [ ] Verify scanner token exists: query `scanner_tokens` for the event (label "Puerta Principal")
- [ ] Verify event has a venue assigned (venue_id is NOT NULL) — **KNOWN ISSUE: venue_id may be null, needs fix**

### 2. Environment Variables

- [ ] `.env` file has real Stripe test keys (not placeholders):
  - `STRIPE_SECRET_KEY=sk_test_51TB3FrF4vCe19whN...`
  - `STRIPE_PUBLISHABLE_KEY=pk_test_51TB3FrF4vCe19whN...`
  - `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_51TB3FrF4vCe19whN...`
  - `STRIPE_MOCK_MODE=false`
- [ ] `EXPO_PUBLIC_API_URL=http://<LAN_IP>:4000/graphql` (replace with actual LAN IP)
- [ ] `EXPO_PUBLIC_WS_URL=ws://<LAN_IP>:4000/socket`

### 3. API Server

- [ ] API starts without errors: `bash run_in_api.sh mix phx.server`
- [ ] GraphiQL accessible: http://localhost:4000/graphiql
- [ ] Login works via GraphQL:
  ```graphql
  mutation {
    login(input: { email: "demo@zeny.es", password: "Demo1234!" }) {
      accessToken
      refreshToken
    }
  }
  ```
- [ ] Events query returns the demo event:
  ```graphql
  query { events(first: 10) { edges { node { id title visibility } } } }
  ```

### 4. Mobile Apps (APKs)

- [ ] APKs are built with the LATEST code (including auth UI redesign and .env changes)
- [ ] If APKs are stale, rebuild:
  ```bash
  # From apps/mobile-user:
  pnpm exec eas build --profile development --platform android --non-interactive
  # From apps/mobile-manager:
  pnpm exec eas build --profile development --platform android --non-interactive
  ```
- [ ] APKs installed on both phones via ADB:
  ```bash
  C:\platform-tools\adb.exe install <path-to-apk>
  ```
- [ ] Both phones connected to same WiFi as laptop

### 5. Expo Dev Servers

- [ ] Consumer Expo server running on port 8081
- [ ] Manager Expo server running on port 8082
- [ ] Both phones can connect to their respective Expo servers
- [ ] Apps load without crash on both phones

### 6. End-to-End Flow Verification

- [ ] **Login (consumer):** Open ZENY app → login with `demo@zeny.es` / `Demo1234!` → lands on home
- [ ] **Event visible:** Home screen shows "Noche ZENY - Demo TFG"
- [ ] **Purchase flow:** Tap event → tap "Comprar" → select ticket type → enter Stripe test card → confirm
- [ ] **Ticket appears:** Navigate to "Mis Tickets" tab → ticket shows with status VALID
- [ ] **QR displays:** Tap ticket → QR code is visible
- [ ] **Login (manager):** Open ZENY Manager → login with `portero@zeny.es` / `Demo1234!`
- [ ] **Activate scanner:** Navigate to Scanner tab → enter `PUERTA1` → camera opens
- [ ] **Scan QR:** Point camera at Johnny's QR → green overlay "VÁLIDO" appears
- [ ] **Re-scan rejected:** Scan same QR again → yellow overlay "YA USADO"

---

## Known Issues & Workarounds

### Issue 1: Event has no venue_id
**Problem:** The demo seed creates the event without assigning a venue. The event detail screen may show empty venue info.
**Fix:** Run this in GraphiQL or psql:
```sql
UPDATE events SET venue_id = (SELECT id FROM venues WHERE company_id = (SELECT company_id FROM events WHERE title = 'Noche ZENY - Demo TFG') LIMIT 1) WHERE title = 'Noche ZENY - Demo TFG';
```

### Issue 2: APKs don't have latest .env
**Problem:** EAS Build bakes environment variables at build time. If you changed `EXPO_PUBLIC_API_URL` after building, the app still points to the old URL.
**Fix:** Rebuild APKs after changing `.env`, OR use Expo's `--dev-client` which reads env at runtime from the Metro bundler.

### Issue 3: LAN IP changes
**Problem:** If the laptop's WiFi IP changes (e.g., reconnecting to a different network), the `EXPO_PUBLIC_API_URL` in `.env` becomes stale.
**Fix:** Update `.env` with new IP, restart Expo servers. Check IP with `ipconfig` (Windows) or `ip addr` (WSL).

### Issue 4: Stripe webhook not configured for local
**Problem:** Stripe webhooks won't fire to localhost. Payment confirmation relies on polling.
**Workaround:** The purchase flow uses client-side polling (`confirmPayment` mutation checks PaymentIntent status). This works without webhooks for the demo. If needed, use `stripe listen --forward-to localhost:4000/webhooks/stripe`.

### Issue 5: Push notifications disabled
**Problem:** FCM is not configured (no google-services.json). The app logs a warning but doesn't crash.
**Impact:** No push notifications during demo. This is expected and acceptable.

### Issue 6: OAuth disabled
**Problem:** No Google/Apple client IDs configured. OAuth buttons will fail silently or show an error.
**Workaround:** Use email/password login only for the demo. OAuth buttons are visible but non-functional.

### Issue 7: Scanner token salt
**Problem:** The scanner token hash in the DB uses `SCANNER_TOKEN_SALT` env var. If the API doesn't have this set, token activation will fail.
**Fix:** Ensure the API has `SCANNER_TOKEN_SALT` set (the demo seed uses `"demo_salt_not_for_production"` as fallback, but the API must use the same value).

---

## Demo Script (Step by Step)

### Setup (5 min before)

1. Start Docker: `docker compose -f infrastructure/docker/docker-compose.yml up -d`
2. Start API: `bash run_in_api.sh mix phx.server`
3. Start Expo servers:
   - `cd apps/mobile-user && npx expo start --port 8081 --dev-client`
   - `cd apps/mobile-manager && npx expo start --port 8082 --dev-client`
4. Open both apps on phones, verify they connect

### Act 1: Consumer Experience (Johnny)

1. Open ZENY app → show the login screen (dark theme, ZENY branding)
2. Login with `demo@zeny.es` / `Demo1234!`
3. Show home screen with events
4. Tap "Noche ZENY - Demo TFG"
5. Show event details (date, venue, description)
6. Tap "Comprar Entradas"
7. Select "Entrada General" (15€)
8. Enter Stripe test card: `4242 4242 4242 4242`, exp `12/29`, CVC `123`
9. Confirm purchase
10. Show confirmation screen
11. Navigate to "Mis Tickets" → show the ticket with VALID status
12. Tap ticket → show QR code

### Act 2: Manager Experience (Companion)

1. Open ZENY Manager → show login screen
2. Login with `portero@zeny.es` / `Demo1234!`
3. Navigate to Scanner tab
4. Enter token `PUERTA1` → camera activates
5. Show the scanner UI (header with event name, connectivity indicator, reticle)
6. Scan Johnny's QR code
7. **Result: ✅ VÁLIDO** (green overlay with holder name)
8. Try scanning the same QR again
9. **Result: ⚠️ YA USADO** (yellow overlay with timestamp)

### Act 3: Technical Highlights (if time)

- Show offline mode: turn off WiFi on manager phone → scan still works (from cache)
- Show the backoffice at http://localhost:3001 (admin panel)
- Show GraphiQL at http://localhost:4000/graphiql
- Mention: real-time revocation via Phoenix Channels, AES-256-GCM encrypted cache, TOTP-based rotating QR

---

## Quick Recovery Commands

```bash
# Reset database completely
bash run_in_api.sh mix ecto.reset

# Re-run demo seed
bash run_in_api.sh mix run priv/repo/seeds/demo.exs

# Check API health
curl http://localhost:4000/health

# Check what's running
docker compose -f infrastructure/docker/docker-compose.yml ps

# Find LAN IP (Windows)
ipconfig | findstr "IPv4"

# Install APK via ADB
C:\platform-tools\adb.exe install -r <path-to-apk>

# Kill stuck Expo process
taskkill /F /IM node.exe /FI "WINDOWTITLE eq *expo*"
```

---

## File References

| File | Purpose |
|------|---------|
| `apps/api/priv/repo/seeds/demo.exs` | Creates all demo data |
| `.env` | Environment variables (Stripe keys, API URLs) |
| `apps/mobile-user/app/auth/login.tsx` | Consumer login screen (redesigned) |
| `apps/mobile-user/app/auth/register.tsx` | Consumer register screen (redesigned) |
| `apps/mobile-manager/app/auth/login.tsx` | Manager login screen (redesigned) |
| `apps/mobile-user/lib/notifications/index.ts` | Push notifications (disabled) |
| `apps/mobile-user/lib/auth/oauth.ts` | OAuth config (disabled, no client IDs) |
| `apps/mobile-user/app/event/[id]/purchase.tsx` | Purchase flow screen |
| `apps/mobile-user/app/ticket/[id]/index.tsx` | Ticket detail with QR |
| `apps/mobile-manager/app/(scanner)/activate.tsx` | Scanner token activation |
| `apps/mobile-manager/app/(scanner)/scan.tsx` | Scanner camera + validation |
| `CONTEXT.md` | Full system state documentation |
| `ROADMAP.md` | Phase tracking |
| `SCANNER_BEHAVIOUR.md` | Scanner specification |

---

## Success Criteria

The demo is successful if:

1. ✅ Consumer can register/login
2. ✅ Consumer can see published events
3. ✅ Consumer can purchase a ticket with Stripe (test mode)
4. ✅ Consumer can view their ticket with QR code
5. ✅ Manager can login and activate scanner
6. ✅ Manager can scan QR and get VALID result
7. ✅ Re-scanning same QR shows ALREADY USED
8. ✅ No crashes or unhandled errors during the flow
