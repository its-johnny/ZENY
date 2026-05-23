# E2E Testing Documentation

## Overview

ZENY uses [Playwright](https://playwright.dev/) for end-to-end testing across the web and backoffice applications. Tests run against a full stack (API + frontend + Docker services) and validate critical user flows from registration through event management.

**Last known passing state:** 27/27 tests (web 10/10 + backoffice 17/17)

## Test Structure

```text
e2e/
├── fixtures.ts              # Shared helpers: auth seeding, GraphQL requests, uid generation
├── web/                     # Web app tests (http://localhost:3000)
│   ├── auth.spec.ts         # Registration, login, session management
│   ├── events.spec.ts       # Event discovery, search, filtering
│   └── profile.spec.ts      # Profile viewing and updates
└── backoffice/              # Backoffice tests (http://localhost:3001)
    ├── admin-auth.spec.ts   # Admin login, access control, redirects
    ├── audit-logs.spec.ts   # Audit log viewing and filtering
    ├── companies.spec.ts    # Company list, search, detail navigation
    └── events-manager.spec.ts # Event lifecycle (create, publish, archive)
```

Configuration: `playwright.config.ts` (root)

## Test Suites

### Web (10 tests)

| File | Test | Critical Flow |
|------|------|---------------|
| `auth.spec.ts` | user can register a new account | Registration → redirect to dashboard |
| `auth.spec.ts` | user can log in with valid credentials | Login → redirect to dashboard |
| `auth.spec.ts` | user sees error on invalid login | Error handling for bad credentials |
| `auth.spec.ts` | user session is cleared when auth is removed | Logout → redirect to login |
| `events.spec.ts` | events page loads and shows published events | Public event listing |
| `events.spec.ts` | user can search events by keyword | Event search with debounce |
| `events.spec.ts` | user can filter events by category | Category filtering |
| `events.spec.ts` | user can filter events by date range | Date range filtering |
| `profile.spec.ts` | user can view and update profile | Profile CRUD |
| `profile.spec.ts` | profile page requires authentication | Auth guard on protected routes |

### Backoffice (17 tests)

| File | Test | Critical Flow |
|------|------|---------------|
| `admin-auth.spec.ts` | login page renders correctly | Login form presence |
| `admin-auth.spec.ts` | admin can log in with valid credentials | Admin login → dashboard |
| `admin-auth.spec.ts` | shows error for invalid credentials | Error handling |
| `admin-auth.spec.ts` | unauthenticated user is redirected from admin pages | Auth guard |
| `admin-auth.spec.ts` | authenticated admin can access dashboard via seeded auth | Seeded auth flow |
| `audit-logs.spec.ts` | audit logs page loads with filters | Audit log UI |
| `audit-logs.spec.ts` | can filter audit logs by action | Action filter |
| `audit-logs.spec.ts` | can filter audit logs by resource type | Resource type filter |
| `audit-logs.spec.ts` | reset filters clears selections | Filter reset |
| `audit-logs.spec.ts` | audit logs are not accessible to unauthenticated users | Auth guard |
| `companies.spec.ts` | companies list page loads | Company listing |
| `companies.spec.ts` | can search companies by name | Company search |
| `companies.spec.ts` | company detail page opens from list | Navigation to detail |
| `events-manager.spec.ts` | events page requires company context | Event listing |
| `events-manager.spec.ts` | can navigate to create event page | Event creation flow |
| `events-manager.spec.ts` | can publish an existing draft event | Publish lifecycle |
| `events-manager.spec.ts` | can archive a published event | Archive lifecycle |

## How to Run

### Prerequisites

1. Docker services running:
   ```bash
   docker compose -f infrastructure/docker/docker-compose.yml up -d
   ```

2. API server running:
   ```bash
   bash run_in_api.sh mix ecto.setup
   bash run_in_api.sh mix phx.server
   ```

3. Frontend apps running:
   ```bash
   pnpm exec nx run web:dev
   pnpm exec nx run backoffice:dev
   ```

4. Playwright browsers installed:
   ```bash
   pnpm exec playwright install chromium
   ```

### Run Commands

```bash
# Run all E2E tests (starts servers automatically if not running)
pnpm e2e

# Run only web tests
pnpm e2e:web

# Run only backoffice tests
pnpm e2e:backoffice

# Run with Playwright UI (interactive debugging)
pnpm e2e:ui

# Run a specific test file
pnpm exec playwright test e2e/web/auth.spec.ts

# Run with headed browser (visible)
pnpm exec playwright test --headed
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `API_URL` | `http://localhost:4000` | Backend API URL |
| `PORT_WEB` | `3000` | Web app port |
| `PORT_BACKOFFICE` | `3001` | Backoffice app port |
| `CI` | — | When set, enables retries (2) and forbids `.only` |

## Configuration Details

- **Test directory:** `./e2e`
- **Parallelism:** Fully parallel within projects, 1 worker (sequential across projects)
- **Timeout:** 60 seconds per test
- **Retries:** 0 locally, 2 in CI
- **Reporter:** HTML (output in `playwright-report/`)
- **Traces:** Captured on first retry
- **Browser:** Desktop Chrome (both projects)

### Web Servers (auto-started)

The Playwright config defines three `webServer` entries that start automatically:
1. API (`mix phx.server`) — waits for `/health` endpoint
2. Web (`nx run web:dev`) — waits for `localhost:3000`
3. Backoffice (`nx run backoffice:dev`) — waits for `localhost:3001`

Each has a 120-second startup timeout. In local development, `reuseExistingServer: true` avoids restarting already-running servers.

## Test Fixtures

The `e2e/fixtures.ts` module provides:

- **`uid()`** — Generates unique identifiers for test isolation (timestamp + random suffix)
- **`graphqlRequest()`** — Direct GraphQL API calls for test setup
- **`registerUser()`** — Creates a user via API; falls back to login if user exists
- **`loginUser()`** — Authenticates via API and returns tokens
- **`seedWebAuth()`** — Plants httpOnly refresh cookie for web app auth
- **`seedBackofficeAuth()`** — Seeds auth state for backoffice with page reload

## Known Issues and Notes

- **Full stack required:** Tests cannot run without Docker services (PostgreSQL, Redis), the API, and both frontend apps. CI must provision all services.
- **Seed data dependency:** Backoffice tests rely on the seeded SUPERADMIN account. For the current demo seed, use `admin@zeny.app` / `Admin123!`; older local databases may need a reset before running the suite.
- **Conditional assertions:** Some tests use `if (await element.isVisible())` patterns for elements that depend on seed data state (e.g., publish/archive buttons). These tests pass gracefully when the expected data isn't present but don't fully validate the flow.
- **No flaky tests identified:** All 27 tests pass consistently in the last verified run.
- **Windows/WSL:** The `webServer` command for the API uses `bash run_in_api.sh mix phx.server`, which requires WSL on Windows.

## Coverage Gaps

The following flows are **not yet covered** by E2E tests:

- OAuth login (Google/Apple) — requires external provider mocking
- Two-factor authentication (2FA/TOTP) — requires TOTP code generation in tests
- File uploads (avatar, company logo) — requires file fixtures
- Password reset flow — requires email interception (Mailhog)
- Phone verification (OTP) — requires SMS mock
- Manager invitation acceptance
- Mobile apps (Expo) — separate testing strategy needed
