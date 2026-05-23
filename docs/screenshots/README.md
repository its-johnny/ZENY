# Screenshot Assets for TFG Export

This folder is intentionally tracked even before the final screenshots exist. `docs/Manual_Usuario.md` references these filenames, so the final TFG export must include real PNG files with the exact names below.

## Required Files

### Web

- `web-home-events.png`
- `web-event-detail.png`
- `web-login-form.png`
- `web-register-form.png`
- `web-user-dashboard.png`
- `web-company-management.png`
- `web-event-create-form.png`
- `web-purchase-selection.png`
- `web-purchase-payment.png`
- `web-purchase-confirmation.png`

### Mobile User

- `mobile-user-home.png`
- `mobile-user-search.png`
- `mobile-user-event-detail.png`
- `mobile-user-purchase-flow.png`
- `mobile-user-tickets-list.png`
- `mobile-user-ticket-qr.png`
- `mobile-user-profile.png`

### Mobile Manager

- `mobile-manager-events-list.png`
- `mobile-manager-event-create.png`
- `mobile-manager-company-detail.png`
- `mobile-manager-scanner-activate.png`
- `mobile-manager-scanner-mode.png`

### Backoffice

- `backoffice-dashboard.png`
- `backoffice-users-list.png`
- `backoffice-user-detail.png`
- `backoffice-companies-list.png`
- `backoffice-audit-logs.png`
- `backoffice-system-health.png`

## Capture Rules

- Capture from the final demo environment after running `scripts/demo-reset.ps1` or the chosen deployment seed.
- Use the seeded accounts and event names documented in `DEMO_PLAN.md`.
- Keep images readable at PDF scale: prefer 1920x1080 for web/backoffice and native device resolution for mobile.
- Do not export the final PDF while any referenced file above is missing.
