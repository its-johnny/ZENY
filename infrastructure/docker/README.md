# ZENY Docker Development Environment

This directory contains the Docker Compose configuration for local development of the ZENY platform.

## Services Overview

### PostgreSQL 16
- **Purpose**: Primary relational database
- **Port**: 5432
- **Default Credentials**:
  - Database: `zeny_dev`
  - User: `postgres`
  - Password: `postgres`
- **Features**:
  - UTF-8 encoding
  - Health checks with automatic readiness verification
  - Persistent data storage
  - Connection pooling ready

### Redis 7
- **Purpose**: Cache, session storage, and rate limiting
- **Port**: 6379
- **Configuration**:
  - AOF persistence enabled
  - Max memory: 256MB
  - Eviction policy: allkeys-lru
- **Features**:
  - Health checks via ping
  - Persistent data storage
  - Ready for distributed caching

### Meilisearch v1.11
- **Purpose**: Fast, typo-tolerant search engine
- **Port**: 7700
- **Web UI**: http://localhost:7700
- **Master Key**: `masterKey` (development only)
- **Features**:
  - Health checks via HTTP endpoint
  - Analytics disabled for privacy
  - Persistent index storage
  - RESTful API

### Mailhog v1.0.1
- **Purpose**: Email testing and debugging
- **SMTP Port**: 1025
- **Web UI**: http://localhost:8025
- **Features**:
  - Captures all outgoing emails
  - Web interface for viewing emails
  - No emails sent to real addresses
  - Perfect for testing email flows

## Quick Start

### 1. Initial Setup

```bash
# Navigate to docker directory
cd infrastructure/docker

# Copy environment template
cp .env.example .env

# (Optional) Edit .env to customize ports or credentials
nano .env
```

### 2. Start Services

```bash
# Start all services in detached mode
docker-compose up -d

# View logs
docker-compose logs -f

# Check service health
docker-compose ps
```

Expected output:
```
NAME                IMAGE                        STATUS
zeny-mailhog        mailhog/mailhog:v1.0.1       Up (healthy)
zeny-meilisearch    getmeili/meilisearch:v1.11   Up (healthy)
zeny-postgres       postgres:16                  Up (healthy)
zeny-redis          redis:7                      Up (healthy)
```

### 3. Verify Services

**PostgreSQL**:
```bash
# Connect with psql
docker exec -it zeny-postgres psql -U postgres -d zeny_dev

# Or use connection string
postgresql://postgres:postgres@localhost:5432/zeny_dev
```

**Redis**:
```bash
# Connect with redis-cli
docker exec -it zeny-redis redis-cli

# Test connection
docker exec -it zeny-redis redis-cli ping
# Expected: PONG
```

**Meilisearch**:
```bash
# Check health
curl http://localhost:7700/health

# Or open in browser
open http://localhost:7700
```

**Mailhog**:
```bash
# Open web UI
open http://localhost:8025
```

## Common Operations

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f postgres
docker-compose logs -f redis
docker-compose logs -f meilisearch
docker-compose logs -f mailhog

# Last 100 lines
docker-compose logs --tail=100
```

### Restart Services

```bash
# Restart all
docker-compose restart

# Restart specific service
docker-compose restart postgres
```

### Stop Services

```bash
# Stop all (preserves data)
docker-compose stop

# Stop and remove containers (preserves data)
docker-compose down

# Stop and remove everything including volumes (DESTRUCTIVE)
docker-compose down -v
```

### Database Operations

**Create a backup**:
```bash
docker exec zeny-postgres pg_dump -U postgres zeny_dev > backup.sql
```

**Restore from backup**:
```bash
cat backup.sql | docker exec -i zeny-postgres psql -U postgres -d zeny_dev
```

**Reset database**:
```bash
docker-compose down -v
docker-compose up -d postgres
# Wait for health check, then run migrations
```

### Redis Operations

**Clear cache**:
```bash
docker exec zeny-redis redis-cli FLUSHALL
```

**Monitor commands**:
```bash
docker exec -it zeny-redis redis-cli MONITOR
```

**Check memory usage**:
```bash
docker exec zeny-redis redis-cli INFO memory
```

### Meilisearch Operations

**Check indexes**:
```bash
curl -H "Authorization: Bearer masterKey" http://localhost:7700/indexes
```

**Delete all indexes**:
```bash
curl -X DELETE -H "Authorization: Bearer masterKey" http://localhost:7700/indexes/*
```

## Troubleshooting

### Port Already in Use

If you see errors about ports being in use:

```bash
# Check what's using the port (example for PostgreSQL)
lsof -i :5432

# Kill the process or change the port in .env
echo "POSTGRES_PORT=5433" >> .env
docker-compose up -d
```

### Health Checks Failing

Services may take 10-30 seconds to become healthy:

```bash
# Watch status
watch docker-compose ps

# Check specific service logs
docker-compose logs postgres
```

### Out of Disk Space

```bash
# Check Docker disk usage
docker system df

# Clean up unused resources
docker system prune -a --volumes

# Remove only ZENY volumes (DESTRUCTIVE)
docker volume rm zeny-postgres-data zeny-redis-data zeny-meili-data
```

### Connection Refused Errors

1. Verify service is running: `docker-compose ps`
2. Check service is healthy: Look for "(healthy)" status
3. Verify port mapping: `docker-compose port postgres 5432`
4. Check firewall settings
5. Ensure `.env` matches your connection strings

### Performance Issues

**PostgreSQL slow queries**:
```bash
# Enable query logging
docker exec zeny-postgres psql -U postgres -d zeny_dev -c "ALTER SYSTEM SET log_min_duration_statement = 100;"
docker-compose restart postgres
```

**Redis memory issues**:
```bash
# Check memory
docker exec zeny-redis redis-cli INFO memory

# Increase max memory in docker-compose.yml
# Change: --maxmemory 256mb
# To: --maxmemory 512mb
```

## Environment Variables

All services support customization via `.env` file:

| Variable | Default | Description |
|----------|---------|-------------|
| `POSTGRES_DB` | `zeny_dev` | Database name |
| `POSTGRES_USER` | `postgres` | Database user |
| `POSTGRES_PASSWORD` | `postgres` | Database password |
| `POSTGRES_PORT` | `5432` | PostgreSQL port |
| `REDIS_PORT` | `6379` | Redis port |
| `MEILISEARCH_PORT` | `7700` | Meilisearch port |
| `MEILISEARCH_API_KEY` | `masterKey` | Meilisearch master key |
| `MEILI_ENV` | `development` | Meilisearch environment |
| `MAILHOG_SMTP_PORT` | `1025` | Mailhog SMTP port |
| `MAILHOG_UI_PORT` | `8025` | Mailhog web UI port |

## Network Configuration

All services are connected via the `zeny-network` bridge network, allowing them to communicate using service names:

- `postgres:5432` - PostgreSQL
- `redis:6379` - Redis
- `meilisearch:7700` - Meilisearch
- `mailhog:1025` - Mailhog SMTP

## Data Persistence

Data is persisted in named Docker volumes:

- `zeny-postgres-data` - PostgreSQL data
- `zeny-redis-data` - Redis AOF files
- `zeny-meili-data` - Meilisearch indexes

These volumes persist even when containers are removed, unless explicitly deleted with `docker-compose down -v`.

## Production Considerations

**⚠️ This configuration is for development only!**

For production:
- Use strong, unique passwords
- Enable SSL/TLS for all connections
- Use managed services (RDS, ElastiCache, etc.)
- Implement proper backup strategies
- Configure resource limits
- Enable monitoring and alerting
- Use secrets management (not environment variables)
- Restrict network access
- Enable audit logging

## Integration with ZENY API

The API expects these services to be available. Update your API `.env` file:

```bash
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/zeny_dev

# Redis
REDIS_URL=redis://localhost:6379/0

# Meilisearch
MEILISEARCH_URL=http://localhost:7700
MEILISEARCH_API_KEY=masterKey

# Email (Mailhog)
SMTP_HOST=localhost
SMTP_PORT=1025
```

## Health Check Details

Each service includes health checks to ensure proper startup:

- **PostgreSQL**: `pg_isready` command checks database readiness
- **Redis**: `PING` command verifies Redis is responding
- **Meilisearch**: HTTP GET to `/health` endpoint
- **Mailhog**: HTTP GET to web UI

Health checks run every 10 seconds with appropriate timeouts and retry logic.

## Support

For issues or questions:
1. Check service logs: `docker-compose logs [service]`
2. Verify health status: `docker-compose ps`
3. Review this documentation
4. Check main project documentation in repository root
