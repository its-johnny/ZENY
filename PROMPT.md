# PROMPT.md
> Complete ZENY build prompt. Contains: original brief, prompt v1, prompt v2 (two-app architecture), and Scanner Behaviour spec.
> Send **Section 4 (Prompt v2)** + **Section 5 (Scanner Behaviour)** to the build agent.
> Sections 1–3 are preserved for context, history, and the TFG document.

---

## TABLE OF CONTENTS

1. [Original Brief](#1-original-brief) — raw, unedited, word for word
2. [DICE Access Notes](#2-dice-access-notes) — reference behaviour from DICE FM
3. [Prompt v2](#4-prompt-v2-final) — final agent prompt (two-app architecture: ZENY + ZENY Manager)
4. [Scanner Behaviour](#5-scanner-behaviour) — complete Scanner Mode specification

---

---

# 1. ORIGINAL BRIEF

> Pasted word for word, exactly as written by the project author. Do not modify.

---

Crea un prompt que tú le mandarías a otro agente de IA para construir lo siguiente:

ZENY es una ticketera SaaS en la nube para gestionar eventos y venta de entradas. Ofrece un ecosistema completo con marketing, distribución, reventa segura Fan-to-Fan y control de aforos. Centrada en la experiencia móvil pero también web, combate la reventa fraudulenta con tickets digitales vinculados al smartphone y QR Cambiante.

Fuertemente basada en "DICE FM" https://dice.fm/ (other references are FeverUp, Ticketmaster, fourvenues, entradium)

Generar paleta de colores basado en

- Morado

- Violeta/Magenta

- Negro

- Blanco

Necesidades:

- Web

- App Androd y iOS (usar Expo? o lo que sea más viable)


Características:

- Mercado interno donde poner a la venta las entradas. Opción para activar o desactivar la venta de entradas asociadas al evento según la página de administración de ese mismo evento. Así se puede comprar entradas de cualquier evento excepto de los que no quieran activar esto. (Evitamos la necesidad externa de ticketswap (https://www.ticketswap.es/) )

- Al comprar entrada solo podrás comprar un máximo de X entradas (crear variable para establecer ese número), si quieres comprar más entradas que esas X solo podrás hacerlo si asocias esa entradas a otra cuenta de DICE (como comprarlas para un amigo) o asociandolas a un número de teléfono y tras esto se comprobará si ese número está ya vinculado a una cuenta o no, si no tiene una cuenta le llegará un SMS a esa persona para que se cree una cuenta. Si la entrada no es reclamada, que vuelva a la venta de entradas. Esto es para evitar la especulación con la entradas para conciertos

- Para los pagos queremos usar PayPal, Redsys (VISA / Mastercard), Stripe, etc

- El QR no es estático. Implementa un sistema de semilla dinámica (TOTP). Cada 30 segundos el QR cambia. El lector en la puerta tiene la misma semilla; si el código coincide con el tiempo actual, la entrada es válida. está ligado al dispositivo. Esto hace imposible el fraude con capturas de pantalla o reventa no autorizada. Firebase para sincronización en tiempo real. (Example SafeTix from ticketmaster https://blog.ticketmaster.com.mx/noticias-ticketmaster/boleto-digital-ticketmaster-safetix-5583/)

- Modo Oscuro / Claro

- Diferentes Localizaciones / Cambiar idioma / Inglés / Español (default)

- Sobre el Marketplace: No se podrá poner un precio mayor que el precio original de la entrada

- crear README.md

- crear DOCS.md + documentar código, buscar la manera de usar algún framework para tener una web que resida en docs.zeny.es

- crear AGENTS.md o CLAUDE.md o GEMINI.md para que cualquier agente pueda trabajar con este proyecto

- crear TFG.md, documento formateado estilo TFG de Grado Superior donde se presentará la aplicación, retos, ideas, estadisticas, performance, como funcionan los sistemas con todo lujo de detalles (basado un poco en el ROADMAP.md)

- ROADMAP.md lugar en el que poner el planning del proyecto, por donde vamos, posibles features y donde poner los cambios realizados, ir actualizandolo con cada iteración (especificar en AGENTS.md)

- Automatización y dockerización del sistema (Docker) y deployment, maybe kubernetes incluso

- Usar YAML para configuraciones y JSON

- Sistema de roles (Admin, Soporte, Manager (Puede crear eventos pero no acceder a eventos de otro manager), User (persona que solamente verá eventos y comprará/venderá entradas))

- Panel de creación de "empresa" -> eventos vinculados a esa empresa. Ej: Eventos 

- Panel de gestión de eventos (accesible globalmente por administradores, moderadores y soporte, y por el manager que lo ha creado)

- Ej: Tú tienes tu cuenta de manager y puedes trabajar para distintas empresas, cada empresa puede tener diferentes managers que puedan crear usuarios y cada manager puede pertenecer a distintas empresas. 

- mobile-first, Android and iOS

- sistema de amigos, posibilidad de crear grupos entre amigos para acudir a conciertos/festivales/fiestas, nivel de amistad según el nivel de eventos a los que se vayan juntos, wallet compartido y sistema de división de pagos estilo TriCount (https://tricount.com/es-es/)

- posibilidad de enlazar cuentas de Spotify, Apple Music, etc para poder realizar recomendaciones basadas en artistas, géneros, etc

- sistema de fidelización

- Crear un Wallet, placeholder, la idea es que al entrar a un festival puedas usar tu wallet para pagar cosas

- Cada empresa debe tener un dashboard/panel en el que estén sus eventos, hay que mostrar estadisticas, filtros, marketing... etc... Luego cada evento debe tener su propio dashboard también, accesible desde el panel de empresa

- uso de cookies para mejorar la experiencia de usuario y la posibilidad de que las empresas puedan mejorar su marketing y su relación con el cliente pero GDPR en mente

- API con endpoints utiles para que la web y la app puedan hablar entre sí (pero la API NO debe estar abierta al publico, necesita una autentificación, la idea es que solo la app y la web hablen entre ellas o que sean el mismo ecosistema)

- CONTEXT.md este archivo se utilizará e irá actualizando con cada desarrollo, servirá para guardar el contexto y la memoría, para que cualquier Agente sepa como funciona el software perfectamente, todo lo necesario y cuales son los objetivos que hay que ir complentando y completados

- focus on performance, use whichever framework, libraries, programming language, DB, whatever that will offer peak performance

- DB system: at first I thought about PosgreDB, MongoDB, SQL, NoSQL, graphQL... but as I said, its up to you to decide what we will use and HOW + How it will be implemented to improve performance, loading times, queries, etc...

- check Expo SDK, Phoenix Framework, Elixir language, GraphQL, Ruby.... etc..... Do yourself a summary of technologies and languages and see what would be optimized and good

- Careful with vulnerabilities, SQL Injection, XSS, bruteforce, hashing, salting, etc.... Take CARE of that...

- Queue system, propietary or library (Queue-It)... Think about when there is a big event and suddenly we receive a lot of requests

- Medidas anti-bots, evitar scraping, evitar que personas no-reales intenten comprar entradas o acceder artificialmente con scripts, anti-scalping

- Possibility of merch market for artists / companies for their events

- Try to use third-party APIs or integrations from Youtube, YT Music, Spotify, Soundcloud, Tidal, Apple Music, stats.fm whatever so we can recommend artists or events to the user based on their playlists and music consumption. Even ability to follow artirts so you know when they arrive to your city or near cities/country

- No va a ser el caso ya que esto va a ser una demo para el TFG, pero la idea en producción real sería usar Cloudflare, AWS, Fastly, lo típico

- Placeholders para seleccionar asientos en eventos con asientos (Posiblemente mapear de alguna manera teatros estadios o lo que sea)

- Se pueden separar Backend de Frontend si es necesario, desarrollar microservicios incluso

- Buscar la manera de ofrecer ticketing de terceros incluso, no es una ticketera más, puede ser una ticketera centralizada o marketplace de tickets de cualquier cosa incluso, hasta para servicios de autobús si nos ponemos

- Añadir más propuestas que se te ocurran, ideas, cosas críticas, funcionales, QoL, necesarias...

---

---

# 2. DICE ACCESS NOTES

> Reference behaviour from DICE FM's Access (door scanning) tool.
> These notes informed the Scanner Mode specification in Section 5.

DICE Access es una herramienta diseñada específicamente para que los organizadores de eventos gestionen el ingreso de los asistentes de manera eficiente.

Funciones principales:
* Escaneo de entradas: Permite validar los códigos QR de los fans rápidamente, incluso en condiciones de poca luz.
* Gestión de listas: Los organizadores pueden actualizar la lista de invitados y el estado de la puerta en tiempo real.
* Modo sin conexión: Incluye un "modo de respaldo" para validación manual si no hay conexión a internet en el recinto.

### Design decisions derived from DICE Access

#### 1. QR Scanning
- Optimized for low-light environments (concerts, nightclubs, festival entrances)
- Scanning must be fast — no lag, no freeze, optimized camera pipeline
- Works with damaged or partially obscured QR codes where possible
- Implementation: react-native-vision-camera for maximum camera performance

#### 2. Guest List Management (real-time)
- Organizers can update the guest list live from the same app (Manager Mode)
- Door status visible in real-time — who's checked in, who hasn't, capacity %
- Changes propagate instantly to all active scanner devices via Phoenix Channel
- Scanner Mode subscribes to a Phoenix Channel — not just fire-and-forget REST calls

#### 3. Offline / Backup Mode
- Explicitly designed for zero-connectivity venues
- Manual validation fallback when QR scan cannot reach server
- UI clearly indicates: 🟢 Online | 🟡 Degraded | 🔴 Offline
- Offline queue syncs all scans when connectivity is restored

#### 4. Scanner Token Flow (ZENY's addition, beyond DICE Access)
- When door staff arrives at an event, they enter a short generated token (e.g. DOOR1)
- In that moment they receive a cache of hashed tickets for that event
- If offline, hash match validates the ticket locally
- When connection returns, all offline scans sync back to the server

---

# 4. PROMPT V2 (FINAL)

> Two-app architecture. Send this section + Section 5 to the build agent.

---

You are a senior full-stack architect and engineer. Your task is to design and scaffold
the complete codebase for ZENY: a cloud-based SaaS ticketing platform for events and
ticket sales. Think of it as a DICE FM (https://dice.fm/) competitor with deeper
social features, anti-fraud at the core, and a marketplace built-in.

---

## 🎯 PRODUCT OVERVIEW

ZENY is a full-ecosystem ticketing SaaS offering:

- Event discovery, creation, and management

- Ticket sales with anti-scalping enforcement

- Fan-to-Fan (F2F) resale marketplace (internal, no need for TicketSwap)

- Dynamic QR anti-fraud (TOTP-based, device-linked, SafeTix-style)

- Social layer: friends, groups, shared wallets, loyalty

- Music platform integrations for personalized recommendations

- Company/Manager/Admin multi-tenant architecture

- Mobile-first (iOS + Android via Expo) + Web

split into TWO separate mobile applications
and one web platform, all sharing the same backend API:

### App 1 — ZENY (User App)
The consumer-facing experience. Available on iOS and Android.
Target users: anyone who discovers events, buys tickets, sells tickets, socializes.
- Event discovery and search
- Ticket purchase, wallet, F2F resale marketplace
- Dynamic QR ticket display (TOTP, device-bound)
- Social features: friends, groups, shared wallet
- Music integrations and personalized recommendations
- Loyalty program
- Artist following and notifications

### App 2 — ZENY Manager (Manager & Scanner App)
The operational back-office app. Available on iOS and Android.
Target users: event managers, company admins, door staff (scanners).
This app has TWO distinct modes selected at login/setup:

  MODE A — Manager Mode (authenticated with Manager/Admin role):
  - Create and edit events
  - Manage ticket tiers, pricing, capacity
  - Toggle marketplace on/off per event
  - View event dashboard: real-time sales, check-in feed, revenue
  - Manage team members and scanner tokens
  - Access company dashboard
  - Handle F2F dispute resolution (if support role)

  MODE B — Scanner Mode (activated with a short scanner token, no full account needed):
  - Staff enters a short human-readable token (e.g. DOOR1, VIP-A)
  - App validates token with backend and downloads encrypted hash cache for that event
  - Minimal UI: camera + QR validator
  - Shows VALID (green) / INVALID (red) / ALREADY USED (orange) full-screen
  - Displays ticket holder name + tier on valid scan
  - Works fully offline using local hash cache (see SCANNER_BEHAVIOUR.md for complete spec)
  - Token is scoped to a specific event + date range
  - See Section 5 (SCANNER_BEHAVIOUR.md) for the complete Scanner Mode specification

### Web Platform — zeny.es
Full web experience for both consumers and managers.
- Consumer: event discovery, purchase, tickets, social
- Manager: event creation, dashboards, team management
- Admin panel: superadmin and support global management
- Landing/marketing 

### Internal Backoffice — backoffice.zeny.es (or /admin)
ZENY's internal operations panel. Not customer-facing. Accessible only to
ZENY's own team: founders, ops staff, finance, support agents, engineers.
Completely separate from the Company dashboards that external clients use.

Access: SUPERADMIN and SUPPORT roles only. Protected behind VPN or IP allowlist
in production. 2FA mandatory for all backoffice users.

Features:
- **Platform overview**: total users, total events, GMV, tickets sold today/MTD/YTD,
  revenue (platform fees), active sessions — all in real time
- **User management**: search any user, view full profile, ticket history,
  wallet balance, linked devices, login history. Actions: suspend, ban, merge
  duplicate accounts, force logout all devices, trigger GDPR erasure
- **Company management**: list all companies, view their managers, events, revenue,
  plan/tier. Actions: suspend company, override plan limits, impersonate manager
  (with audit log)
- **Event moderation**: review flagged events, approve/reject events if moderation
  is enabled, edit any event, force-cancel an event (triggers automatic refunds)
- **Ticket operations**: look up any ticket by ID, view full lifecycle (issued →
  transferred → used), manually invalidate a ticket, reissue a ticket to a
  different user, override check-in status
- **Transaction ledger**: full payment history across all providers (Stripe, Redsys,
  PayPal), filter by status (pending, captured, refunded, disputed), trigger manual
  refund from backoffice without touching the payment provider dashboard directly
- **Dispute & support queue**: view open support tickets raised by users or companies,
  assign to support agents, resolve F2F marketplace disputes (release escrow or
  refund buyer), log resolution notes
- **Scanner token audit**: view every scanner token ever created across all events,
  full scan log (who scanned what, when, from which device), flag anomalies
- **Platform configuration**: feature flags (toggle features on/off without deploy),
  global variables (max tickets per user default, platform fee %, unclaimed ticket
  TTL), payment provider routing rules, maintenance mode toggle
- **Finance & payouts**: view pending payouts to sellers (F2F marketplace), approve
  or hold payouts, export accounting reports (CSV/JSON) by date range
- **System health**: service status (API, DB, Redis, queues, search), Oban job queue
  monitor (pending/failed jobs, retry), error rate graphs, p99 latency per endpoint
- **Audit log**: immutable log of every action taken inside the backoffice itself —
  who did what, when, from which IP. Cannot be deleted.

Implementation notes:
- Build as a separate Next.js app at apps/web-backoffice/ OR as a protected route
  group within apps/web/ at (backoffice)/ — choose based on how much isolation
  you want from the public web bundle
- Use the same GraphQL API but with SUPERADMIN/SUPPORT-scoped resolvers
- Add backoffice-specific GraphQL mutations (forceRefund, suspendUser,
  impersonateCompany, etc.) that are unreachable by regular JWT roles
- All backoffice mutations write to the audit log before executing — no exceptions
- Recommended UI: higher information density than consumer web, data tables with
  filters/sorting/export, minimal animation, clarity over aesthetics
- Consider LiveDashboard (Phoenix built-in) for the system health panel —
  it's free and production-ready

  Support will only see support things, admins will see everything else

References: DICE FM, FeverUp, Ticketmaster, FourVenues, Entradium, TicketSwap, DICE Access

---

## 🏗️ ARCHITECTURE DECISION

Before writing any code, produce a tech stack decision document (save as STACK.md).

### Backend
- Elixir + Phoenix Framework (LiveView for real-time, Channels for WebSockets)
- API: GraphQL (primary, via Absinthe) + REST for webhooks/payments/scanner
- Queue: Oban — handles massive concurrent ticket purchase spikes
- Anti-bot / rate limiting: built-in plug middleware + evaluate Queue-It

### Frontend Web
- Next.js 14+ (App Router, SSR/SSG/ISR) + TypeScript
- TailwindCSS + shadcn/ui (heavily customized)
- Zustand or Jotai for client state
- TanStack Query for server state

### Mobile — Two Separate Expo Applications

  apps/mobile-user/      → ZENY (published as "ZENY")
  apps/mobile-manager/   → ZENY Manager (published as "ZENY Manager")

  Both apps:
  - Expo SDK (latest) + React Native + TypeScript
  - Expo Router for navigation
  - Reanimated 3 for animations
  - Expo SecureStore for device-linked data

  ZENY app-specific:
  - Full consumer UI, social features, QR ticket display
  - Expo Notifications

  ZENY Manager app-specific:
  - Manager Mode: dashboards, event CRUD, analytics
  - Scanner Mode: react-native-vision-camera, hash cache, offline sync
  - See SCANNER_BEHAVIOUR.md for complete Scanner Mode spec

### Shared Packages
  packages/
  ├── ui/           # Shared React Native + Web components (NativeWind/Tailwind)
  ├── types/        # Shared TypeScript types and GraphQL schema types
  ├── totp/         # TOTP + hash cache logic shared across backend and apps
  ├── api-client/   # Shared GraphQL client (urql or Apollo)
  └── config/       # Shared ESLint, TS, Tailwind, Metro configs

### Database
- Primary: PostgreSQL (Ecto) — relational integrity for tickets, transactions, users
- Cache / Real-time: Redis — sessions, queue positions, rate limiting, seat locks
- Search: Meilisearch or Typesense
- Analytics: ClickHouse or TimescaleDB
- File storage: S3-compatible (MinIO for self-hosted / AWS S3 for prod)

### Real-time (Phoenix Channels + PubSub)
- QR TOTP validation (online)
- Live capacity counters on event dashboards
- Check-in feed (scan events → Manager dashboard)
- Scanner token revocation propagation
- Waitlist notifications
- Live sales counters

### Auth
- JWT: RS256, 15min access + 7d refresh with rotation
- OAuth2: Google, Apple Sign-In
- SMS OTP: Twilio or Vonage (phone-linked ticket transfers)
- Scanner token: separate auth, scoped to event + expiry, no user account needed
- 2FA optional for managers/admins

### Payments
- Stripe (primary — cards, Apple Pay, Google Pay)
- Redsys (VISA/Mastercard Spain)
- PayPal SDK
- Abstracted PaymentProvider interface
- Revolut
- Google Pay
- Apple Pay

### Infra / DevOps
- Docker + Docker Compose (full local dev)
- Kubernetes manifests (k8s/) for production reference
- GitHub Actions CI/CD (separate pipelines: api, web, mobile-user, mobile-manager)
- EAS Build for Expo apps
- Environment config: YAML + .env, never hardcoded secrets
- Nginx reverse proxy
- Note: prod would use Cloudflare + AWS/Fastly — scaffold uses self-hostable equivalents

---

## 🎨 DESIGN SYSTEM

### Shared Brand Identity
Both apps share brand DNA but with distinct visual personalities.

Color Palette:
  --color-brand-purple:   #7B2FBE
  --color-brand-violet:   #C026D3
  --color-brand-magenta:  #E040FB
  --color-bg-dark:        #0A0A0F
  --color-bg-card:        #12121A
  --color-bg-surface:     #1A1A2E
  --color-text-primary:   #FFFFFF
  --color-text-secondary: #A0A0B8
  --color-accent-glow:    rgba(192, 38, 211, 0.35)

  Scanner Mode colors:
  --color-valid:          #22C55E
  --color-invalid:        #EF4444
  --color-used:           #F97316
  --color-scanning:       #7B2FBE (pulsing)

Typography:
  Display: "Syne" or "Cabinet Grotesk"
  Body: "DM Sans" or "Outfit"
  Mono: "JetBrains Mono" (QR codes, scanner readouts, tokens)

### ZENY App Visual Language
  - Dark-first, glassmorphism ticket cards with glow borders
  - Gradient meshes (purple → magenta → deep violet)
  - Full-screen ticket with pulsing QR countdown ring
  - TikTok-style vertical scroll for discovery
  - Light mode: white/off-white, purple accents

### ZENY Manager App Visual Language
  - More utilitarian — data density matters
  - Same palette, structured layouts, data tables, stat cards
  - Scanner Mode: full-screen camera, massive result indicator (entire screen green/red)
  - High contrast, large text — readable in sunlight and darkness
  - Manager Mode: clean analytics, card-based, sidebar nav on tablet

---

## 📁 PROJECT STRUCTURE

zeny/
├── apps/
│   ├── api/                      # Elixir/Phoenix backend
│   │   ├── lib/
│   │   │   ├── zeny/
│   │   │   │   ├── accounts/     # Users, auth, roles, scanner tokens
│   │   │   │   ├── events/       # Events, categories, venues
│   │   │   │   ├── tickets/      # Ticket issuance, TOTP, validation
│   │   │   │   ├── marketplace/  # F2F resale logic
│   │   │   │   ├── payments/     # Payment provider abstraction
│   │   │   │   ├── companies/    # Multi-tenant company/manager
│   │   │   │   ├── social/       # Friends, groups, wallet sharing
│   │   │   │   ├── loyalty/      # Points, badges
│   │   │   │   ├── queue/        # Oban jobs, spike handling
│   │   │   │   └── integrations/ # Spotify, Apple Music, etc.
│   │   │   └── zeny_web/         # Phoenix controllers, channels, GraphQL
│   │   ├── priv/repo/migrations/
│   │   └── config/
│   │
│   ├── web/                      # Next.js (zeny.es)
│   │   ├── app/
│   │   │   ├── (public)/         # Discovery, landing, event pages
│   │   │   ├── (auth)/           # Login, register, onboarding
│   │   │   ├── (user)/           # Profile, tickets, wallet, friends
│   │   │   ├── (manager)/        # Event creation, company dashboard
│   │   │   └── (admin)/          # Global superadmin panel
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── tickets/
│   │   │   ├── events/
│   │   │   ├── marketplace/
│   │   │   ├── dashboard/
│   │   │   └── scanner/          # Web-based scanner fallback
│   │   └── lib/
│   │
│   ├── mobile-user/              # ZENY — Consumer iOS/Android App
│   │   ├── app/
│   │   │   ├── (tabs)/
│   │   │   │   ├── index.tsx     # Home / Discovery feed
│   │   │   │   ├── explore.tsx   # Search & browse
│   │   │   │   ├── tickets.tsx   # My tickets
│   │   │   │   ├── social.tsx    # Friends, groups, activity
│   │   │   │   └── profile.tsx   # Profile, wallet, settings
│   │   │   ├── event/[id]/
│   │   │   ├── ticket/[id]/      # Full-screen ticket + live QR
│   │   │   ├── marketplace/
│   │   │   ├── artist/[id]/
│   │   │   └── auth/
│   │   ├── components/
│   │   ├── hooks/
│   │   └── lib/
│   │
│   └── mobile-manager/           # ZENY Manager — Manager & Scanner App
│       ├── app/
│       │   ├── auth/             # Login (Manager JWT or scanner token)
│       │   ├── (manager)/        # Manager Mode
│       │   │   ├── index.tsx     # Company dashboard
│       │   │   ├── events/       # Event list
│       │   │   ├── event/[id]/
│       │   │   │   ├── overview  # Sales, capacity, revenue
│       │   │   │   ├── tickets   # Tier management
│       │   │   │   ├── checkins  # Live check-in feed
│       │   │   │   ├── team      # Scanner token management
│       │   │   │   └── settings  # Marketplace toggle, etc.
│       │   │   ├── create-event/
│       │   │   └── settings/
│       │   └── (scanner)/        # Scanner Mode
│       │       ├── setup.tsx     # Enter scanner token
│       │       ├── scan.tsx      # Camera viewfinder — MAIN SCREEN
│       │       └── result.tsx    # Full-screen valid/invalid result
│       ├── components/
│       │   ├── manager/
│       │   └── scanner/
│       ├── hooks/
│       └── lib/
│
├── packages/
│   ├── ui/
│   ├── types/
│   ├── totp/
│   │   ├── src/generate.ts       # Generate QR payload from seed
│   │   ├── src/verify.ts         # Verify payload
│   │   ├── src/hash-cache.ts     # Hash cache logic for scanner
│   │   └── src/offline.ts        # Offline sync queue logic
│   ├── api-client/
│   └── config/
│
├── infrastructure/
│   ├── docker/
│   │   ├── docker-compose.yml
│   │   ├── docker-compose.prod.yml
│   │   └── Dockerfiles/
│   ├── k8s/
│   │   ├── deployments/
│   │   ├── services/
│   │   └── ingress/
│   └── nginx/
│
├── docs/                         # VitePress site → docs.zeny.es
├── scripts/
├── .github/
│   └── workflows/
│       ├── api.yml
│       ├── web.yml
│       ├── mobile-user.yml       # EAS Build
│       └── mobile-manager.yml    # EAS Build
│
├── README.md
├── DOCS.md
├── CONTEXT.md
├── AGENTS.md
├── ROADMAP.md
├── TFG.md
├── STACK.md
├── SCANNER_BEHAVIOUR.md
└── CHANGELOG.md

---

## 🔐 SECURITY REQUIREMENTS (CRITICAL — implement all)

- Passwords: bcrypt, cost factor ≥ 12
- SQL Injection: parameterized queries only, Ecto changesets — never string interpolation
- XSS: CSP headers, sanitize all user input, escape HTML output
- CSRF: SameSite cookies + CSRF tokens
- Rate limiting: per-IP + per-user, max 5 auth attempts → lockout + CAPTCHA
- Brute force: exponential backoff on login failures
- JWT: RS256 asymmetric, 15min access / 7d refresh with rotation
- Scanner token: cryptographically random (32 bytes hex), stored hashed in DB,
  scoped to event_id + valid_from + valid_until, revokable instantly
- HTTPS only, HSTS headers
- GraphQL: no introspection in production, input type validation, query depth limiting
- GDPR: cookie consent, data export endpoint, right-to-erasure
- Anti-scraping: honeypot fields, user-agent validation, request fingerprinting
- Anti-bot: hCaptcha or Cloudflare Turnstile on ticket checkout
- Anti-scalping: per-user purchase limits at DB transaction level
- ZENY Manager: biometric/PIN re-auth when switching between Manager and Scanner Mode

---

## 🎟️ CORE FEATURE SPECIFICATIONS

### 1. Dynamic QR Tickets (SafeTix-style TOTP)

- Per-ticket seed: HMAC-SHA1, 20 bytes, encrypted AES-256-GCM in DB
- QR payload = TOTP(seed, current_30s_window) + ticket_id
- ZENY app shows countdown ring (30s → 0 → refresh)
- Device-bound: seed tied to device_id + user_id
- Transfer/resale: new seed issued, old seed immediately invalidated
- Screenshots are useless — QR rotates every 30 seconds

Online validation (ZENY Manager Scanner Mode):
- Camera scans QR → POST /api/scanner/verify with X-Scanner-Token
- Server: TOTP verify (current + previous window for clock skew tolerance)
- Valid + not used → mark used → return ticket info → VALID screen
- Already used → USED screen with timestamp
- TOTP mismatch → INVALID screen

Offline validation:
- See SCANNER_BEHAVIOUR.md — hash cache system (no TOTP seeds on device)

```typescript
// packages/totp/src/index.ts
export function generateQRPayload(seed: string, ticketId: string, window?: number): string
export function verifyQRPayload(
  payload: string,
  seed: string,
  ticketId: string,
  allowedWindowDrift?: number
): { valid: boolean; windowDrift: number }
```

### 2. Scanner Token & Hash Cache

See SCANNER_BEHAVIOUR.md (Section 5) for the complete specification.

Summary:
- Token: short (max 8 chars), human-readable, optionally manually set (e.g. DOOR1)
- Token entry → server validates → sends encrypted hash cache for event
- Cache: SHA-256(ticket_id + event_id + pepper) hashes, stored in SecureStore
- Offline: validate hash locally, queue scans, sync on reconnect
- Conflict resolution: first timestamp wins, both sides notified

### 3. Anti-Scalping Purchase Flow

- Max tickets per user per event: configurable variable (default: 4)
- Buying above limit requires gifting:
  a) Enter ZENY username → linked to their account immediately
  b) Enter phone number → check if account exists
     - Exists → linked immediately
     - Does not exist → SMS claim link via Twilio, 48h to claim
     - Unclaimed after 48h → Oban job returns ticket to sale pool
- Enforced at DB transaction level (pessimistic locking)

### 4. F2F Marketplace

- Max resale price = original face value (API + DB constraint)
- Ticket held in escrow during listing
- On purchase: payment processed, seller receives funds minus platform fee
- Ticket re-issued with new TOTP seed bound to buyer's device
- Original ticket invalidated immediately
- Cannot list if event < 2h away (configurable per event)
- Toggle per event from ZENY Manager / web dashboard

### 5. Multi-Tenant Roles (RBAC)

Roles via user_company_roles join table:
- SUPERADMIN:     Full system access
- SUPPORT:        Read-only across all companies/events, dispute handling
- COMPANY_ADMIN:  Full access within company, manage managers, generate scanner tokens
- MANAGER:        Create/edit events within assigned companies, view own event dashboards
- USER:           Buy, sell (F2F), social features

User can hold different roles in different companies.
COMPANY_ADMIN generates scanner tokens scoped to specific events.
Scanner Mode requires no user account — token only.

### 6. Scanner Token Management (ZENY Manager App)

Manager Mode → Event → Team:
- Create token: label, token string (manual or auto), validity window, entrance zone
- View active tokens: scan count, last used, online/offline status
- Revoke any token instantly (propagated via Phoenix Channel in < 1 second)

### 7. Company & Event Dashboards

Company Dashboard:
- Revenue over time (ClickHouse/TimescaleDB)
- Tickets sold / remaining per event
- Top events by sales
- Manager list + role management
- Marketing: discount codes, early-bird tiers, partner links
- GDPR consent management

Event Dashboard:
- Real-time capacity tracker (Phoenix Channel)
- Sales funnel: viewed → cart → checkout → purchased
- Live check-in feed (Phoenix Channel, scan events)
- Ticket tier management (toggle, price, capacity)
- Marketplace toggle
- Scanner token management
- Export attendee list (GDPR-compliant CSV/JSON)

### 8. Social & Friends (ZENY App)

- Friend requests, friend list
- Event groups with shared planning
- Friendship level: Bronze → Silver → Gold → Platinum → Legend
  (calculated from shared events attended)
- Shared wallet per group:
  - Anyone adds funds
  - One-tap group ticket purchase (equal or custom split)
  - Tricount-style settle-up

### 9. Music Integration & Recommendations (ZENY App)

OAuth2 integrations: Spotify, Apple Music, SoundCloud, Last.fm / stats.fm

Recommendation engine:
- Match event artists to user's top artists/genres
- "Friends are going" boost
- Location-based filtering

Follow Artists:
- Follow any artist in ZENY
- New event → push notification + email

### 10. Wallet

- ZENY Wallet: in-app balance
- Fund via any payment provider
- Use for tickets, merch, F2F purchases
- Group wallet with Tricount-style split tracking
- At-festival NFC/QR payment: data model + UI mock (placeholder)

### 11. Seat Selection (Placeholder)

- SVG-based venue map component (web + mobile)
- Seat states: available, reserved, sold, your_selection
- 2-3 hardcoded layouts (theater, stadium, GA pit)
- Seat locked for 10min during checkout (Redis TTL)
- Data model: JSON seat section schema for arbitrary venues

### 12. Merch Marketplace

- Companies create merch items linked to event or standalone
- Name, description, images, variants (size/color), price, stock
- Same purchase flow as tickets
- Shipped or pickup-at-event

---

## 📡 API DESIGN

Single API serving all three clients. Clients distinguished by:
- JWT claims (role, company membership) for web, ZENY app, Manager Mode
- X-Scanner-Token header for Scanner Mode (no JWT)

GraphQL (primary):
```graphql
type User {
  id: ID!
  username: String!
  email: String!
  phone: String
  globalRole: GlobalRole!
  companyMemberships: [CompanyMembership!]!
  tickets: [Ticket!]!
  wallet: Wallet!
  friends: [User!]!
  musicProfiles: [MusicProfile!]!
  loyaltyPoints: Int!
}

type Event {
  id: ID!
  company: Company!
  title: String!
  description: String!
  startAt: DateTime!
  endAt: DateTime!
  venue: Venue!
  ticketTiers: [TicketTier!]!
  marketplaceEnabled: Boolean!
  capacity: Int!
  checkedIn: Int!
  artists: [Artist!]!
  tags: [String!]!
}

type Ticket {
  id: ID!
  event: Event!
  tier: TicketTier!
  owner: User!
  status: TicketStatus!  # active | used | transferred | cancelled | listed_for_resale
  deviceBinding: DeviceBinding
  purchasedAt: DateTime!
  price: Money!
  # qrSeed never returned via GraphQL — only via dedicated secure seed endpoint
}

type ScannerToken {
  id: ID!
  event: Event!
  label: String!
  tokenPrefix: String!   # First 3 chars for identification (full token shown once on creation)
  createdBy: User!
  entranceZone: String
  validFrom: DateTime!
  validUntil: DateTime!
  lastUsedAt: DateTime
  scanCount: Int!
  revoked: Boolean!
}

type ScanResult {
  valid: Boolean!
  status: ScanStatus!    # valid | already_used | invalid | expired_token | revoked_token
  ticket: TicketSummary  # Name, tier, seat — only if valid
  scannedAt: DateTime!
}
```

REST endpoints:
```
POST /webhooks/stripe
POST /webhooks/redsys
POST /api/scanner/activate       # Token entry → returns hash cache
POST /api/scanner/verify         # QR validation (online)
POST /api/scanner/sync           # Offline scan queue sync
GET  /api/scanner/cache/refresh  # Delta update for cache
```

GraphQL: not public, no introspection in production.
Scanner REST: X-Scanner-Token header, no JWT required.

---

## 📄 DOCUMENTATION FILES

### README.md
- Project overview
- Two-app architecture explained (ZENY vs ZENY Manager)
- Quick start: `docker compose up`
- Tech stack summary
- Environment variables reference
- Contributing guide

### DOCS.md + docs/ site (VitePress → docs.zeny.es)
- Full API docs (GraphQL schema, REST)
- Architecture diagrams (Mermaid)
- DB schema with ER diagram
- TOTP ticket system deep-dive
- Scanner Mode: token flow, hash cache, offline, sync (reference SCANNER_BEHAVIOUR.md)
- Deployment guide
- Integration setup

### CONTEXT.md (living document)
- Current system state
- Key architectural decisions + rationale
- Implemented / pending
- Known issues / tech debt
- New agent/developer onboarding

### AGENTS.md
- Two-app architecture overview
- Files to read first per task type
- How to run tests, linting, type checks per app
- Update cadence for CONTEXT.md and ROADMAP.md
- Code style: Conventional Commits
- How to generate a scanner token for testing
- Full local stack setup

### ROADMAP.md
- Phase 0: Scaffold + Core Auth + Basic Event CRUD
- Phase 1: Ticket purchase + TOTP QR (ZENY app)
- Phase 2: Scanner Mode (ZENY Manager) — token + hash cache + offline
- Phase 3: Manager Mode dashboards (ZENY Manager)
- Phase 4: F2F Marketplace
- Phase 5: Social + Groups + Shared Wallet
- Phase 6: Music integrations + Recommendations
- Phase 7: Analytics dashboards + Marketing tools
- Phase 8: Merch marketplace + Seat selection
- Phase 9: NFC Wallet prototype
- Future: Third-party ticketing aggregator, transport tickets, open API partner program
- Changelog at bottom

### TFG.md (Trabajo de Fin de Grado — Grado Superior, formal Spanish)
1. Introducción y motivación
2. Objetivos generales y específicos
3. Análisis del mercado
4. Arquitectura: dos apps móviles + web + API compartida
5. Requisitos funcionales y no funcionales
6. Diseño de la base de datos (ER en Mermaid)
7. Sistema TOTP de tickets dinámicos
8. Scanner Mode: flujo online, offline, token, hash cache, sync
9. Sistema anti-scalping
10. Diseño de interfaz: ZENY vs ZENY Manager
11. Implementación y retos
12. Seguridad
13. Rendimiento y escalabilidad
14. Estadísticas y benchmarks
15. Conclusiones y trabajo futuro
16. Bibliografía

### SCANNER_BEHAVIOUR.md
See Section 5 of this document. Copy verbatim into the project root.

---

## ⚡ PERFORMANCE

- Ticket purchase: < 300ms p99
- QR validation (online): < 100ms (target < 50ms — door queue)
- QR validation (offline hash): < 50ms
- Event search: < 50ms
- Concurrent on-sale spike: 50,000 simultaneous requests (Oban + Redis + row-level locking)
- Scan-to-Manager-dashboard latency: < 200ms (Phoenix Channel)
- ZENY app cold start: < 2s
- Scanner Mode camera-to-result: < 500ms (online), < 50ms (offline)
- PgBouncer connection pooling
- Redis: event listings, artist data, sessions, real-time counters, seat locks
- CDN-ready: S3 + CDN for all static assets

---

## 🌍 I18N

- Default: Spanish (es). Also: English (en).
- i18next across web + both mobile apps
- Locale-aware: dates, currency (EUR), phone formats
- Both apps support language switching in settings
- RTL layout stubbed for future languages

---

## 🍪 GDPR & COOKIES

- Cookie consent banner on first visit
- Categories: necessary, analytics, marketing, personalization
- User data export endpoint (JSON)
- Account deletion: full GDPR erasure with audit log retention
- Company consent management for their analytics
- Privacy policy + ToS placeholder pages

---

## 🤖 ADDITIONAL IDEAS

1. TikTok-style vertical event discovery feed (ZENY app home)
2. Artist pages: upcoming/past events, follower count, music embed
3. Waitlist: sold-out events, auto-notify first in queue
4. Early bird / dynamic pricing: auto price increase as % sold increases
5. Referral program: wallet credits for bringing new users
6. WCAG 2.1 AA accessibility, keyboard nav, screen reader
7. Expo Push Notifications: reminders, F2F sales, artist alerts, waitlist
8. Post-event photo gallery (verified attendees only)
9. Offline mode (ZENY app): tickets cached in SecureStore
10. Carbon footprint estimator: CO2 estimate, public transport integration
11. Web3 stub: NFT ticket issuance UX hook (no blockchain needed now)
12. ZENY Manager web scanner fallback: web-camera-based scanning

---

## 🚀 EXECUTION INSTRUCTIONS

1.  Produce STACK.md with full technology justification
2.  Initialize monorepo (Turborepo or Nx)
3.  Scaffold all apps and packages
4.  Docker Compose: api, web, postgres, redis, meilisearch, mailhog
5.  Core auth: api + web + mobile-user + mobile-manager
    (JWT flow AND scanner token activation flow)
6.  Event CRUD + basic listing (web + ZENY app)
7.  Ticket purchase + TOTP QR (ZENY app display)
8.  Scanner Mode: token entry → hash cache → online validation → offline validation → sync
    (follow SCANNER_BEHAVIOUR.md exactly)
9.  Manager Mode dashboards (ZENY Manager)
10. Generate all documentation files
11. CI/CD: separate pipelines for api, web, mobile-user, mobile-manager (EAS Build)
12. Update CONTEXT.md and ROADMAP.md at every step

Start with Step 1. Opinionated decisions, justified in STACK.md.
Conventional Commits. Tests at every step. No clarifying questions.

---

---

# 5. SCANNER BEHAVIOUR

> Complete Scanner Mode specification for ZENY Manager.
> Copy this file verbatim to the project root as SCANNER_BEHAVIOUR.md.
> Reference from AGENTS.md, CONTEXT.md, and DOCS.md.

---

## Overview

Scanner Mode is a dedicated operational mode inside the **ZENY Manager** app used by door staff to validate attendee tickets at event entrances. It is designed to work reliably in real-world venue conditions: low light, poor connectivity, high throughput, and non-technical operators.

Scanner Mode is intentionally separate from Manager Mode. It requires no user account — only a short, human-readable **scanner token** issued by the event organizer.

---

## 1. Scanner Token

### Design
- Short, human-readable, case-insensitive alphanumeric string
- Max 8 characters
- Examples: `DOOR1`, `VIP-A`, `STAGE2`, `FX7K`
- Can be **manually set** by the organizer (memorable, meaningful) or **auto-generated**
- One token per entrance point per event (e.g. Main Door, VIP Gate, Backstage)
- Each token is scoped to: `event_id` + `valid_from` + `valid_until`
- Stored **hashed** (SHA-256 + salt) in the database — never in plaintext after creation
- Revocable instantly from Manager Mode → Event → Team

### Token Creation (Manager Mode)
```
Event Dashboard → Team → Scanner Tokens → [ + New Token ]

  Label:          "Main Door"
  Token:          [ DOOR1 ]  ← manually set or auto-generated
  Valid from:     2025-06-21 18:00
  Valid until:    2025-06-22 04:00
  Entrance zone:  Main | VIP | Backstage  ← optional, filters the hash cache
```

### Token Management UI
```
Active Tokens:

  DOOR1  · Main Door  · 243 scans  · Last used 2 min ago  · 🟢 Online  [ Revoke ]
  VIP-A  · VIP Gate   ·  18 scans  · Last used 8 min ago  · 🔴 Offline [ Revoke ]
  STAGE2 · Backstage  ·   3 scans  · Never used           · —          [ Revoke ]
```

---

## 2. Token Entry & Activation Flow

```
Staff opens ZENY Manager app
  → Taps "Scanner Mode"
  → Enters short token (e.g. "DOOR1") — keyboard or manual input
  → App sends token to backend: POST /api/scanner/activate

      ✓ Valid token
          → Server returns encrypted hash cache for that event/zone
          → Cache stored in device SecureStore (encrypted at rest)
          → Scanner Mode activates — camera opens immediately

      ✗ Invalid token
          → "Token not recognised" error
          → ✗ Expired token: "This token has expired"
          → ✗ Revoked token: "This token has been revoked"
          → Cannot proceed until valid token entered
```

---

## 3. Hash Cache

### What it is
On token activation, the server sends a **cache of hashed ticket identifiers** for that event (and entrance zone if scoped). This cache is the single source of truth for offline validation.

### Hash Construction
```
hash = SHA-256( ticket_id + event_id + server_secret_pepper )
```
- Hashes are one-way — cannot be reversed to obtain ticket IDs
- Pepper is server-side only — a stolen cache is cryptographically useless without it
- Hash is stable per ticket — the same ticket always produces the same hash

### Cache Structure
```typescript
interface TicketHashEntry {
  hash: string            // SHA-256(ticket_id + event_id + pepper)
  tierName: string        // "General Admission" | "VIP" | "Early Bird" etc.
  holderName: string      // Truncated for privacy: "J. García"
  seat?: string           // "Row C - Seat 14" — only if assigned seating
  isTransferred: boolean  // True if ticket was resold via F2F marketplace
}

interface ScannerHashCache {
  eventId: string
  eventName: string
  venueLabel: string      // e.g. "Main Stage, WiZink Center"
  tokenLabel: string      // e.g. "Main Door"
  tokenPrefix: string     // First 3 chars only — shown in UI for confirmation
  entranceZone?: string
  entries: TicketHashEntry[]
  generatedAt: Date
  validUntil: Date        // event_end + 3h buffer (configurable)
  schemaVersion: string   // For forward compatibility
}
```

### Cache Size
- ~200–300 bytes per entry (hash + metadata)
- 10,000 ticket event ≈ ~2–3 MB — trivial to store and load
- Cache is compressed (gzip) in transit and at rest

### Cache Freshness
- Downloaded fresh on each token activation
- On reconnect after signal loss: re-syncs cache automatically
- Invalidated tickets pushed via Phoenix Channel → local cache patched in real time
- Cache expires at `validUntil` — scanner cannot operate past this time

---

## 4. QR Scan Validation Flow

### QR Payload Structure
```
{ ticketId: string, eventId: string, totp: string }
```
TOTP rotates every 30 seconds (used for online validation).
For offline hash validation, only `ticketId` and `eventId` are needed.

### Validation Decision Tree
```
Staff points camera at attendee's QR code
  → App decodes QR payload
  → App computes: SHA-256(ticketId + eventId + pepper)
    (pepper is inside the encrypted cache, only decryptable on this device)

  CONNECTIVITY CHECK:
  ┌─────────────────────────────────────────────────────┐
  │ 🟢 ONLINE                                           │
  │   → POST /api/scanner/verify (X-Scanner-Token)      │
  │   → Server validates: hash + TOTP + not-used        │
  │   → Returns: valid | already_used | invalid         │
  │   → Display result                                  │
  └─────────────────────────────────────────────────────┘
  ┌─────────────────────────────────────────────────────┐
  │ 🟡 DEGRADED / 🔴 OFFLINE                           │
  │   → Check hash against local cache:                 │
  │                                                     │
  │   FOUND in cache + NOT in local used log            │
  │     → Write to local used log (SQLite)              │
  │     → Show VALID screen                             │
  │     → Queue sync event                              │
  │                                                     │
  │   FOUND in cache + ALREADY in local used log        │
  │     → Show ALREADY USED screen                      │
  │     → Display local scan timestamp                  │
  │                                                     │
  │   NOT FOUND in cache                                │
  │     → Show NOT IN CACHE screen                      │
  │     → Offer manual lookup                           │
  └─────────────────────────────────────────────────────┘
```

---

## 5. Scanner UI States

All result screens are full-screen, high-contrast, readable in sunlight and darkness.

| State | Screen | Color | Icon | Duration |
|---|---|---|---|---|
| `IDLE` | Pulsing scan frame, "Ready to scan" | Brand purple | ◎ | Until scan |
| `SCANNING` | Live camera viewfinder | — | — | Until result |
| `VALID` | Holder name + tier displayed | Full screen GREEN | ✓ | 2s → auto-return |
| `ALREADY_USED` | "Checked in at [time]" | Full screen ORANGE | ✗ | Tap to dismiss |
| `INVALID` | Reason code displayed | Full screen RED | ✗ | Tap to dismiss |
| `OFFLINE_VALID` | Valid + "⚠ Offline — Sync pending" | GREEN + warning banner | ✓ | 2s → auto-return |
| `NOT_IN_CACHE` | "Not found — Manual check" | Full screen AMBER | ? | Tap to dismiss |
| `MANUAL_CHECK` | Search UI (name / ticket ID) | Surface | — | Staff action |

### Connectivity Indicator (always visible in scanner header)
```
┌──────────────────────────────────┐
│  DOOR1 · Main Door          🟢  │  ← token label + connectivity dot
│  WiZink Center · Main Stage      │
│  243 scanned · 1,257 remaining   │
└──────────────────────────────────┘
```
- 🟢 Online — live validation active
- 🟡 Degraded — intermittent, offline fallback active
- 🔴 Offline — BACKUP MODE — offline validation, sync pending

---

## 6. Offline Sync Queue

### Structure
```typescript
interface PendingScan {
  id: string          // Local UUID
  hash: string        // Ticket hash scanned
  ticketId: string    // Decoded from QR
  eventId: string
  tokenId: string
  deviceId: string
  scannedAt: Date     // Local device timestamp
  result: 'valid' | 'already_used' | 'not_in_cache'
  synced: boolean
}
```

### Sync Trigger
- Automatic: fires immediately when connectivity restored
- Manual: "Sync now" button visible when queue non-empty
- Endpoint: `POST /api/scanner/sync`
- Server returns: confirmed | conflict | rejected per scan

### Conflict Handling
If same ticket hash scanned at two offline doors simultaneously:
- Server detects duplicate on sync
- **First timestamp wins** — authoritative check-in
- Second flagged as `DUPLICATE_CONFLICT`
- Both scanner devices receive conflict notification
- Logged in Manager dashboard: both token IDs, both timestamps, device IDs
- Manager notified via push notification

---

## 7. Manual Backup Mode

Used when QR cannot be scanned (damaged ticket, phone dead, screen broken).

```
Scanner UI → ≡ Menu → Manual Check

  Search by:
  ○ Attendee name
  ○ Ticket ID (typed manually)
  ○ Phone number (last 4 digits)

  Results from:
  → Local cache (offline)
  → Live API (online)

  On match:
  → Show ticket details (name, tier, seat, status)
  → [ ✓ Check In ] button
  → Logged with: token ID, device ID, timestamp, method: "manual"
```

---

## 8. Real-time Updates via Phoenix Channel

Scanner subscribes to event channel on activation.

### Received by scanner:
| Event | Action |
|---|---|
| `ticket:invalidated` | Patch local cache — flag that hash as invalid |
| `ticket:added` | Append new hash entry to local cache |
| `capacity:update` | Update live counter in scanner header |
| `door:message` | Display manager broadcast on screen |
| `token:revoked` | Exit scanner mode gracefully, show message |

### Published by scanner:
| Event | Trigger |
|---|---|
| `scan:completed` | Every scan — powers live check-in feed in Manager dashboard |
| `scan:conflict` | Local deduplication detects suspicious re-scan |

---

## 9. Camera & Performance Requirements

- Use **react-native-vision-camera** (not expo-camera)
- Low-light optimization: auto-exposure boost, high frame rate barcode detection
- QR at arm's length in darkness (concert/nightclub conditions)

Target performance:
- Camera open → QR detected: **< 200ms**
- QR detected → result displayed (online): **< 500ms**
- QR detected → result displayed (offline): **< 50ms**

- Auto-torch toggle for dark environments
- Haptic feedback: distinct patterns per outcome (valid / used / invalid)
- Audio feedback: optional sounds, respects device silent mode

---

## 10. Security Constraints

- Hash cache: AES-256-GCM encrypted in SecureStore — unreadable outside app
- Server pepper: never transmitted directly — embedded inside encrypted cache blob
- Scanner token: hashed in DB — DB breach does not expose valid tokens
- Token scoped to event + time window — cannot reuse outside validity
- Token revocation: < 1 second from Manager Mode, via Phoenix Channel
- Full audit log per scan: token ID, device ID, timestamp, result
- Scanner Mode: no access to Manager features, user data, financial data, other events
- Biometric/PIN re-auth required when switching between Manager and Scanner Mode

---

## 11. REST Endpoints (Scanner-specific)

All use `X-Scanner-Token` header — no JWT required.

```
POST /api/scanner/activate
  Body:    { token: string, deviceId: string }
  Returns: { encryptedCache: string, channelToken: string, eventMeta: object }

POST /api/scanner/verify
  Body:    { qrPayload: string }
  Returns: { result: 'valid' | 'already_used' | 'invalid', ticket?: TicketSummary }

POST /api/scanner/sync
  Body:    { scans: PendingScan[] }
  Returns: { results: SyncResult[], conflicts: ConflictEvent[] }

GET  /api/scanner/cache/refresh
  Returns: { delta: TicketHashEntry[] }  ← only entries changed since last sync
```

---

## 12. Edge Cases to Handle

| Scenario | Behaviour |
|---|---|
| Attendee screenshots QR | TOTP has rotated — screenshot is stale — `INVALID` |
| Same ticket scanned twice online | Second scan → `ALREADY_USED` immediately |
| Same ticket scanned at two offline doors | Post-sync conflict — first timestamp wins |
| Token used after `valid_until` | `POST /activate` rejected — token expired |
| Token revoked mid-event | Phoenix Channel `token:revoked` — scanner exits gracefully |
| Event capacity reached | Scanner notified via channel — can still scan, manager decides |
| Cache not found for ticket | `NOT_IN_CACHE` → manual check offered |
| Device clock skewed | Server-side TOTP allows ±1 window drift (60s tolerance) |
| App killed mid-scan | Local SQLite log preserved — sync resumes on next open |
| New tickets added after cache download | Phoenix Channel `ticket:added` — cache patched live |