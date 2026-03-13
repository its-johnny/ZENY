# ROADMAP.md

## Execution Phases

### Phase 0 - Scaffold + Core Auth + Basic Event CRUD

Status: in progress

- Nx workspace bootstrap (done)
- api/web/mobile-user/mobile-manager scaffolding (directory baseline done)
- infrastructure docker/k8s/nginx and CI workflow stubs (done)
- auth primitives and role model
- event CRUD baseline

### Phase 1 - Ticket Purchase + TOTP QR (ZENY app)

Status: planned

- purchase flow baseline
- seed generation and secure storage model
- rotating QR in user app

### Phase 2 - Scanner Mode (ZENY Manager)

Status: planned

- token activation
- encrypted hash cache
- online/offline validation
- sync pipeline and conflict handling

### Phase 3 - Manager Mode Dashboards

Status: planned

- event/company dashboards
- live check-in feed
- token management UI

### Phase 4 - F2F Marketplace

Status: planned

- listing and escrow model
- max face-value constraint
- transfer and seed rotation

### Phase 5 - Social + Groups + Shared Wallet

Status: planned

- friend graph
- groups
- split and settle flows

### Phase 6 - Music Integrations + Recommendations

Status: planned

- oauth integrations
- recommendation ranking
- artist follow alerts

### Phase 7 - Analytics Dashboards + Marketing Tools

Status: planned

- analytics ingestion
- manager insights and funnels
- campaign tooling

### Phase 8 - Merch Marketplace + Seat Selection

Status: planned

- merch catalog and variants
- seat-map placeholders and lock flow

### Phase 9 - NFC Wallet Prototype

Status: planned

- wallet interaction prototype for venue usage

## Milestone Focus (Current)

Current focus:

1. auth + RBAC scaffolding
2. API boundary definition (GraphQL + scanner REST)
3. first runnable targets in Nx

## Changelog Integration

A rolling changelog section is maintained in CHANGELOG.md. Keep roadmap focused on planning and status.
