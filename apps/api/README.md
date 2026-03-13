# ZENY API

Phoenix/Elixir backend API for the ZENY ticketing platform.

## Tech Stack

- **Elixir 1.15+** with **Phoenix 1.7+**
- **GraphQL** via Absinthe
- **PostgreSQL** for primary database
- **Redis** for caching and rate limiting
- **Oban** for background job processing
- **Guardian** for JWT authentication

## Getting Started

### Prerequisites

- Elixir 1.15 or higher
- Erlang/OTP 26 or higher
- PostgreSQL 14+
- Redis 7+

### Installation

1. Install dependencies:
   ```bash
   mix deps.get
   ```

2. Create and migrate the database:
   ```bash
   mix ecto.setup
   ```

3. Start the Phoenix server:
   ```bash
   mix phx.server
   ```

The API will be available at [`localhost:4000`](http://localhost:4000).

### Development with Docker

From the project root, start all services:

```bash
docker-compose up
```

This starts PostgreSQL, Redis, Mailhog, and Meilisearch.

## Available Endpoints

- **Health Check**: `GET /health` - Service health status
- **GraphQL API**: `POST /graphql` - Main GraphQL endpoint
- **GraphiQL**: `GET /graphiql` - GraphQL playground (dev only)
- **Webhooks**: `POST /api/v1/webhooks/:provider` - Payment webhooks

## Testing

Run the test suite:

```bash
mix test
```

Run tests with coverage:

```bash
mix test --cover
```

## Code Quality

Format code:

```bash
mix format
```

Run linter:

```bash
mix credo
```

Run static analysis:

```bash
mix dialyzer
```

## Environment Variables

See `.env.example` in the project root for required environment variables.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `SECRET_KEY_BASE` - Phoenix secret (generate with `mix phx.gen.secret`)
- `JWT_SECRET` - JWT signing secret

## Project Structure

```
lib/
├── zeny/              # Business logic and contexts
│   ├── accounts/      # User management
│   ├── companies/     # Company management
│   ├── events/        # Event management
│   └── ...
├── zeny_web/          # Web layer
│   ├── controllers/   # REST controllers
│   ├── schema/        # GraphQL schema
│   ├── resolvers/     # GraphQL resolvers
│   └── plugs/         # Custom plugs
└── zeny.ex            # Main application module
```

## Documentation

- [STACK.md](../../STACK.md) - Technology decisions
- [CONTEXT.md](../../CONTEXT.md) - Current system state
- [Design Document](.kiro/specs/core-platform-foundation/design.md) - Architecture details

## License

Proprietary - ZENY Platform
