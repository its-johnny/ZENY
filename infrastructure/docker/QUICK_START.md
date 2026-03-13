# Docker Quick Start Guide

## TL;DR

```bash
cd infrastructure/docker
cp .env.example .env
docker-compose up -d
docker-compose ps  # Verify all services are healthy
```

## Service URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| PostgreSQL | `localhost:5432` | `postgres` / `postgres` / `zeny_dev` |
| Redis | `localhost:6379` | No auth |
| Meilisearch | http://localhost:7700 | Master key: `masterKey` |
| Mailhog UI | http://localhost:8025 | No auth |
| Mailhog SMTP | `localhost:1025` | No auth |

## Common Commands

```bash
# Start
docker-compose up -d

# Stop
docker-compose down

# Logs
docker-compose logs -f [service]

# Status
docker-compose ps

# Restart
docker-compose restart [service]

# Reset everything (DESTRUCTIVE)
docker-compose down -v
```

## Connection Strings

```bash
# PostgreSQL
postgresql://postgres:postgres@localhost:5432/zeny_dev

# Redis
redis://localhost:6379/0

# Meilisearch
http://localhost:7700
```

## Troubleshooting

**Services not healthy?**
- Wait 30 seconds for initialization
- Check logs: `docker-compose logs [service]`

**Port conflicts?**
- Edit `.env` to change ports
- Or stop conflicting services

**Need fresh start?**
```bash
docker-compose down -v
docker-compose up -d
```

## Next Steps

1. Update your API `.env` with connection strings above
2. Run database migrations
3. Seed development data
4. Start developing!

For detailed documentation, see [README.md](./README.md)
