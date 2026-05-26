# DEMO_PLAN.md — TFG Demo And Presentation Runbook

This document is the single operational checklist for getting ZENY ready for the live TFG demo and defense. It cross-references the real seed, scripts, academic documents, and contingency material committed in this repository.

**Demo truth:** the defense must show a demo-quality system, not claim production rollout. The happy path is: seeded event -> seeded/purchased ticket -> rotating QR -> scanner token -> online validation -> duplicate rejection -> offline story/backup evidence.

**Source material checked:** `CONTEXT.md`, `ROADMAP.md`, `.kiro/specs/core-platform-foundation/{requirements,design,tasks}.md`, `.kiro/steering/*`, `docs/DEMO_SCRIPT.md`, `docs/DEMO_VIDEO_SCRIPT.md`, `docs/PRESENTATION.md`, `scripts/demo-reset.ps1`, and `apps/api/priv/repo/seeds/demo.exs`.

---

## Demo Scenario

**Participants:**
- **Johnny** (project author) — presenter and consumer user
- **Companion** (classmate) — door staff using ZENY Manager scanner mode

**Flow:**
1. Johnny opens ZENY or the web app -> logs in -> browses published events.
2. Johnny opens a seeded active ticket or buys a ticket with Stripe test mode.
3. Johnny shows the rotating TOTP QR from "Mis Entradas" / "My Tickets".
4. Companion opens ZENY Manager -> activates scanner mode with `FEST01`.
5. Scanner shows `VALID` and the ticket is marked as used.
6. Re-scanning the same QR shows `ALREADY_USED`.
7. Offline validation is demonstrated live only if the cache was verified before the defense; otherwise use the recorded backup and explain the architecture.

---

## Credentials

These match `apps/api/priv/repo/seeds/demo.exs` and `scripts/demo-reset.ps1`.

| Role | App | Email | Password |
|------|-----|-------|----------|
| Consumer (Johnny) | ZENY / Web | `javier.moreno@gmail.com` | `User1234!` |
| Door Staff (Companion) | ZENY Manager | `pablo.ruiz@nochesdeverano.es` | `Admin123!` |
| Company Admin | ZENY Manager / Web | `carlos.garcia@nochesdeverano.es` | `Admin123!` |
| Admin (backup) | Backoffice | `admin@zeny.app` | `Admin123!` |

**Scanner Token:** `FEST01` (companion enters this in Manager app to activate scanner mode)

**Stripe Test Card:** `4242 4242 4242 4242` / any future expiry / any 3-digit CVC

**Main Demo Event:** `Noches de Verano Festival 2025`

---

## Readiness Status

| Area | Status | Evidence / Action |
|------|--------|-------------------|
| Demo seed | Ready | `apps/api/priv/repo/seeds/demo.exs` creates 10 users, 4 companies, 7 venues, 19 events, 22 ticket types, 8 paid orders, 10 active tickets, and 5 scanner tokens. |
| Reset script | Ready | `scripts/demo-reset.ps1` resets Docker volumes, migrates, seeds, and reindexes Meilisearch. |
| Startup script | Ready | `scripts/start-local.ps1` starts Docker, API, web, and backoffice. Mobile dev servers still need separate startup if using devices live. |
| Live script | Ready | `docs/DEMO_SCRIPT.md` contains the 5-minute live sequence. |
| Backup video script | Ready to record | `docs/DEMO_VIDEO_SCRIPT.md` exists; the actual MP4 must be recorded manually before defense. |
| Presentation deck source | Ready draft | `docs/PRESENTATION.md` exists; verify final author/tutor/date in the pre-demo checklist and export to PDF. |
| Academic docs | Ready draft | `docs/TFG.md`, `docs/Manual_Tecnico.md`, `docs/Manual_Usuario.md`, `docs/Executive_Summary_EN.md`, `docs/Sostenibilidad.md`. |
| Final green verification | Pending | Requirement 90.6 says the full E2E suite must be green against the demo environment before presentation. Run this manually before the defense. |
| APK freshness | Must verify | EAS APKs exist by config, but installed devices must be rebuilt/reinstalled if `.env`, auth UI, or scanner code changed after the last build. |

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
| API (Phoenix) | `bash run_in_api.sh mix phx.server` or `.\scripts\start-local.ps1` | http://localhost:4000 | 4000 |
| Web | `pnpm exec nx run web:dev` or `.\scripts\start-local.ps1` | http://localhost:3000 | 3000 |
| Backoffice (unified web) | `.\scripts\start-local.ps1` or `pnpm exec nx run web:dev` | http://localhost:3000/backoffice | 3000 |
| TFG demo (all-in-one) | `.\scripts\start_demo.ps1` | see `docs/DEMO_START.md` | — |
| Expo (mobile-demo) | `pnpm exec nx run mobile-demo:start -- --dev-client --host lan` | Expo Metro | 8081+ |
| Expo (consumer) | `pnpm --dir apps/mobile-user exec expo start --port 8081 --dev-client` | http://localhost:8081 | 8081 |
| Expo (manager) | `pnpm --dir apps/mobile-manager exec expo start --port 8082 --dev-client` | http://localhost:8082 | 8082 |

**Network requirement:** Johnny's phone and companion's phone must be on the same WiFi as the laptop. Do not hardcode the LAN IP in this document; get it on demo day with `Get-NetIPAddress -AddressFamily IPv4`.

---

## Pre-Demo Checklist

### 1. Database & Seed Data

- [ ] Docker services running: `docker compose -f infrastructure/docker/docker-compose.yml up -d`
- [ ] Database exists and is migrated: `bash run_in_api.sh mix ecto.setup`
- [ ] Demo seed executed: `bash run_in_api.sh mix seed.demo`
- [ ] Prefer full reset when preparing the machine: `.\scripts\demo-reset.ps1`
- [ ] Verify users exist: `javier.moreno@gmail.com`, `pablo.ruiz@nochesdeverano.es`, `admin@zeny.app`
- [ ] Verify event exists: `Noches de Verano Festival 2025` with published visibility
- [ ] Verify ticket types exist for the festival
- [ ] Verify active tickets exist for Javier
- [ ] Verify scanner token `FEST01` exists for the festival
- [ ] Verify the event has a venue assigned and address renders in the UI

### 2. Environment Variables

- [ ] `.env` file has Stripe test keys locally. Do not commit real secrets:
  - `STRIPE_SECRET_KEY=sk_test_...`
  - `STRIPE_PUBLISHABLE_KEY=pk_test_...`
  - `EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`
  - `STRIPE_MOCK_MODE=false`
- [ ] `EXPO_PUBLIC_API_URL=http://<LAN_IP>:4000` (base API URL only; the mobile clients append the GraphQL path internally)
- [ ] `EXPO_PUBLIC_WS_URL=ws://<LAN_IP>:4000` (base WebSocket URL only; scanner code appends its channel path internally)
- [ ] `SCANNER_TOKEN_SALT` and `SCANNER_PEPPER` are set before API startup. For the seeded token `FEST01`, the seed and runtime must use the same `SCANNER_TOKEN_SALT`.

### 3. API Server

- [ ] API starts without errors: `bash run_in_api.sh mix phx.server`
- [ ] GraphiQL accessible: http://localhost:4000/graphiql
- [ ] Runtime docs accessible in dev/test: `http://localhost:4000/docs/graphql.sdl`, `http://localhost:4000/docs/graphql.json`, and `http://localhost:4000/docs/openapi.json`
- [ ] Login works via GraphQL:
  ```graphql
  mutation {
    login(input: { email: "javier.moreno@gmail.com", password: "User1234!" }) {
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

- [ ] **Login (consumer):** Open ZENY app -> login with `javier.moreno@gmail.com` / `User1234!` -> lands on home
- [ ] **Event visible:** Home screen shows `Noches de Verano Festival 2025`
- [ ] **Purchase flow:** Tap event → tap "Comprar" → select ticket type → enter Stripe test card → confirm
- [ ] **Ticket appears:** Navigate to "Mis Tickets" tab → ticket shows with status VALID
- [ ] **QR displays:** Tap ticket → QR code is visible
- [ ] **Login (manager):** Open ZENY Manager -> login with `pablo.ruiz@nochesdeverano.es` / `Admin123!`
- [ ] **Activate scanner:** Navigate to Scanner tab -> enter `FEST01` -> camera opens
- [ ] **Scan QR:** Point camera at Johnny's QR → green overlay "VÁLIDO" appears
- [ ] **Re-scan rejected:** Scan same QR again → yellow overlay "YA USADO"

---

## Known Issues & Workarounds

### Issue 1: Event venue does not render
**Problem:** If the event detail does not show venue information, either the seed did not run cleanly or the UI query is not requesting/rendering the venue.
**Fix:** Re-run `.\scripts\demo-reset.ps1`, then verify `Noches de Verano Festival 2025` has a venue in GraphiQL before changing data manually.

### Issue 2: APKs don't have latest .env
**Problem:** EAS Build bakes environment variables at build time. If you changed `EXPO_PUBLIC_API_URL` after building, the app still points to the old URL.
**Fix:** Rebuild APKs after changing `.env`, OR use Expo's `--dev-client` which reads env at runtime from the Metro bundler.

### Issue 3: LAN IP changes
**Problem:** If the laptop's WiFi IP changes (e.g., reconnecting to a different network), the `EXPO_PUBLIC_API_URL` in `.env` becomes stale.
**Fix:** Update `.env` with new IP, restart Expo servers. Check IP with `ipconfig` (Windows) or `ip addr` (WSL).

### Issue 4: Stripe webhook not configured for local
**Problem:** Stripe webhooks won't fire to localhost. Payment confirmation relies on polling.
**Workaround:** The purchase flow uses client-side polling (`confirmPayment` mutation checks PaymentIntent status). This works without webhooks for the demo. If needed, use `stripe listen --forward-to http://localhost:4000/api/v1/webhooks/stripe`.

### Issue 5: Push notifications disabled
**Problem:** FCM is not configured (no google-services.json). The app logs a warning but doesn't crash.
**Impact:** No push notifications during demo. This is expected and acceptable.

### Issue 6: OAuth disabled
**Problem:** No Google/Apple client IDs configured. OAuth buttons will fail silently or show an error.
**Workaround:** Use email/password login only for the demo. OAuth buttons are visible but non-functional.

### Issue 7: Scanner token salt
**Problem:** The scanner token hash in the DB uses `SCANNER_TOKEN_SALT` env var. If the API doesn't have this set, token activation will fail.
**Fix:** Set `SCANNER_TOKEN_SALT` before running the seed and before starting the API. In dev, the app has a fallback salt, but relying on implicit fallback is risky for the defense because changing it after seeding invalidates `FEST01`.

### Issue 8: Seeded data and legacy docs disagree
**Problem:** Older notes mention `demo@zeny.es`, `portero@zeny.es`, `PUERTA1`, or `Noche ZENY - Demo TFG`.
**Fix:** Use the current seed values in this runbook: `javier.moreno@gmail.com`, `pablo.ruiz@nochesdeverano.es`, `FEST01`, and `Noches de Verano Festival 2025`.

---

## Demo Script (Step by Step)

### Setup (5 min before)

1. Reset only if you need a clean slate: `.\scripts\demo-reset.ps1`
2. Start local platform: `.\scripts\start-local.ps1`
3. If using phones live, start Expo servers:
   - `pnpm --dir apps/mobile-user exec expo start --port 8081 --dev-client`
   - `pnpm --dir apps/mobile-manager exec expo start --port 8082 --dev-client`
4. Open both apps on phones and verify they connect

### Act 1: Consumer Experience (Johnny)

1. Open ZENY app → show the login screen (dark theme, ZENY branding)
2. Login with `javier.moreno@gmail.com` / `User1234!`
3. Show home screen with events
4. Tap `Noches de Verano Festival 2025`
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
2. Login with `pablo.ruiz@nochesdeverano.es` / `Admin123!`
3. Navigate to Scanner tab
4. Enter token `FEST01` -> camera activates
5. Show the scanner UI (header with event name, connectivity indicator, reticle)
6. Scan Johnny's QR code
7. **Result: ✅ VÁLIDO** (green overlay with holder name)
8. Try scanning the same QR again
9. **Result: ⚠️ YA USADO** (yellow overlay with timestamp)

### Act 3: Technical Highlights (if time)

- Show offline mode: turn off WiFi on manager phone → scan still works (from cache)
- Show the backoffice at http://localhost:3000/backoffice (admin panel, unified web)
- Show GraphiQL at http://localhost:4000/graphiql
- Mention: real-time revocation via Phoenix Channels, AES-256-GCM encrypted cache, TOTP-based rotating QR

---

## Quick Recovery Commands

```bash
# Reset database completely
bash run_in_api.sh mix ecto.reset

# Re-run demo seed
bash run_in_api.sh mix seed.demo

# Check API health
curl http://localhost:4000/health

# Check what's running
docker compose -f infrastructure/docker/docker-compose.yml ps

# Find LAN IP (PowerShell)
Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.IPAddress -notlike "169.254*" }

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
| `scripts/demo-reset.ps1` | Clean demo environment reset for Windows |
| `scripts/start-local.ps1` | Starts Docker, API, web, and backoffice |
| `docs/DEMO_SCRIPT.md` | 5-minute live demo script |
| `docs/DEMO_VIDEO_SCRIPT.md` | Backup video recording script |
| `docs/PRESENTATION.md` | Marp slide deck source |
| `docs/TFG.md` | Main academic report |
| `docs/Manual_Tecnico.md` | Technical manual |
| `docs/Manual_Usuario.md` | User manual |
| `docs/demo-qr-codes/` | Static QR backup assets for explanation/fallback |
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

---

## Final Demo Gate

Do not present live until every critical item is checked.

### Critical — blocks live demo

- [ ] `.\scripts\demo-reset.ps1` completes without seed errors.
- [ ] `.\scripts\start-local.ps1` brings up API, web, and backoffice.
- [ ] GraphiQL login works for `javier.moreno@gmail.com` / `User1234!`.
- [ ] Published event `Noches de Verano Festival 2025` appears in the app or web.
- [ ] At least one active ticket for Javier displays a rotating QR.
- [ ] ZENY Manager activates scanner mode with `FEST01`.
- [ ] First scan returns `VALID`.
- [ ] Second scan of the same ticket returns `ALREADY_USED`.
- [ ] If using physical APKs, both installed apps were rebuilt after the latest `.env` and UI changes.
- [ ] Backup video is recorded and accessible offline.
- [ ] `docs/PRESENTATION.md` author/tutor/date are verified against the final academic metadata and exported to PDF.

### Important — should complete before defense

- [ ] Full E2E suite is green against the demo environment, per Requirement 90.6.
- [ ] One dry run completed with the companion using the same phones, WiFi, and projector setup.
- [ ] Stripe test payment has been exercised at least once on the final environment.
- [ ] Offline cache flow has been verified live or explicitly moved to backup video/architecture explanation.
- [ ] Screenshots of the key screens are saved in case the projector or phones fail.
- [ ] Browser zoom, terminal font, and mobile brightness are adjusted for classroom visibility.
- [ ] Notifications are disabled on laptop and phones.

### Nice to have

- [ ] Onboarding can be skipped quickly if it appears on first launch.
- [ ] A short Spanish narration is rehearsed from `docs/DEMO_SCRIPT.md`.
- [ ] `docs/demo-qr-codes/` QR assets are opened in a tab as backup visual evidence.
- [ ] Mailhog is ready to show email delivery if there is spare time.
- [ ] Grafana/Jaeger tabs are ready only if the examiner asks about observability.

## Presentation Package

Before defense, put these in one local folder and one USB/cloud backup:

- `docs/PRESENTATION.md` exported to `ZENY_TFG_Presentation.pdf`.
- `ZENY_Demo_Video.mp4` recorded from `docs/DEMO_VIDEO_SCRIPT.md`.
- `docs/TFG.md` exported to PDF if required by the center.
- `docs/Manual_Tecnico.md` exported to PDF.
- `docs/Manual_Usuario.md` exported to PDF.
- Screenshots of login, event list, ticket QR, scanner valid, scanner already-used, and backoffice audit logs.
- A text file with the credentials from this runbook.

## 20-Minute Defense Structure

| Time | Segment | Goal |
|------|---------|------|
| 0:00-1:30 | Problem and motivation | Fraud with static QR, bad connectivity at venues, need for multi-tenant ticketing. |
| 1:30-3:30 | Solution overview | ZENY: SaaS ticketing, TOTP QR, offline scanner, RBAC, auditability. |
| 3:30-6:00 | Architecture | Phoenix API, GraphQL, REST scanner endpoints, PostgreSQL, Redis, Meilisearch, Expo apps. |
| 6:00-11:00 | Live demo | Login -> event -> ticket QR -> scanner valid -> duplicate rejection. |
| 11:00-13:00 | Offline/scanner deep dive | Explain AES-256-GCM cache, TOTP drift, sync queue, first timestamp wins. |
| 13:00-15:00 | Testing and quality | Unit, property, integration, E2E, security checks, known remaining risks. |
| 15:00-17:00 | Deployment | Local/NAS/AWS options, why local/NAS is enough for TFG. |
| 17:00-19:00 | Results and limitations | Honest demo-quality scope, pending production deploy/load baseline. |
| 19:00-20:00 | Conclusions | What was learned and why ZENY is technically differentiated. |

## Examiner Q&A Cheat Sheet

| Question | Strong answer |
|----------|---------------|
| Why Elixir/Phoenix? | BEAM concurrency, fault isolation, Phoenix Channels for scanner revocation, good fit for traffic spikes. |
| Why GraphQL plus REST? | GraphQL for app data contracts; REST for scanner and webhooks where external systems expect simple HTTP endpoints. |
| Why is the QR safer? | It is not a static QR. It carries/derives a time-windowed TOTP value; screenshots expire quickly. |
| How does offline validation work? | The scanner downloads an encrypted hash/cache bundle before the event, validates locally, stores scan logs, then syncs. |
| What happens with double scans? | First timestamp wins. Later attempts return already-used and are logged. |
| Is this production deployed? | The infrastructure is documented and scripted, but the TFG target is a reproducible local/NAS demo. Production deploy is future work. |
| Are real secrets committed? | No. Real Stripe/API secrets stay in local `.env` or environment secret stores. |
| What is the biggest limitation? | Final live environment verification and production baselines are operational work, not architectural blockers. |

## Final Notes

- Keep the live demo focused. Do not click around randomly.
- If a phone or APK fails, switch to web + backup video immediately.
- If payment fails, use seeded tickets and explain Stripe PaymentIntent flow from the architecture slide.
- If offline scan fails live, show the recorded video and explain the cache/sync design with `SCANNER_BEHAVIOUR.md`.
- Do not claim AWS production is running unless it has actually been deployed.
- Do not expose real `.env` secrets on the projector.
