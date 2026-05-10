# Database Seeding

ZENY uses separate seed scripts for development and production environments.

## Development Seeds

Located at: `priv/repo/seeds.exs`

Creates sample data for local development including:
- **Users**: SUPERADMIN (admin@zeny.es), SUPPORT (support@zeny.es), MANAGER (manager@example.com), USER (user@example.com)
- **Companies**: Live Events Madrid, Festival Corp
- **Venues**: WiZink Center, Sala Riviera, Palau Sant Jordi
- **Events**: Sample events in draft, published, and archived states

All development user passwords are `Password1!`.

### Running Development Seeds

```bash
# Via ecto.setup (creates DB, runs migrations, seeds)
bash run_in_api.sh mix ecto.setup

# Or run seeds independently
bash run_in_api.sh mix run priv/repo/seeds.exs

# Full reset (drops DB, recreates, migrates, seeds)
bash run_in_api.sh mix ecto.reset
```

Development seeds are idempotent and will not create duplicate data.

Development seeds **cannot** run in production (`MIX_ENV=prod`).

## Production Seeds

Located at: `priv/repo/seeds/production.exs`

Creates only the essential system data:
- **SUPERADMIN account**: The initial administrator account

No test data, sample companies, or demo events are created.

### Running Production Seeds

```bash
# Set required environment variables
export SUPERADMIN_EMAIL="admin@zeny.es"        # optional, defaults to admin@zeny.es
export SUPERADMIN_USERNAME="superadmin"         # optional, defaults to superadmin
export SUPERADMIN_PASSWORD="YourSecurePass1"   # REQUIRED - script fails without this

# Run the production seed
bash run_in_api.sh MIX_ENV=prod mix run priv/repo/seeds/production.exs
```

### Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SUPERADMIN_EMAIL` | No | `admin@zeny.es` | Email for the SUPERADMIN account |
| `SUPERADMIN_USERNAME` | No | `superadmin` | Username for the SUPERADMIN account |
| `SUPERADMIN_PASSWORD` | **Yes** | — | Password (min 8 chars, uppercase, lowercase, number) |

### Safety

- The production seed script is **idempotent**: running it multiple times is safe.
- If the SUPERADMIN account already exists, it will not be recreated.
- If a user with the SUPERADMIN email exists but has a different role, they will be promoted.
- The script **requires** `SUPERADMIN_PASSWORD` to be set — it will not use a default password.

## Seed Architecture

```
priv/repo/
├── seeds.exs                  # Development seeds (mix ecto.setup)
└── seeds/
    └── production.exs         # Production seeds (manual run)
```

The separation ensures that test data never accidentally enters production databases.
