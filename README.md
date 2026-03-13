# ZENY

ZENY es una ticketera SaaS en la nube para gestionar eventos y venta de entradas. Ofrece un ecosistema completo con marketing, distribución, reventa segura Fan-to-Fan y control de aforos. Centrada en la experiencia móvil pero también web, combate la reventa fraudulenta con tickets digitales vinculados al smartphone y QR Cambiante.

## Estado actual

Repositorio en fase de planificacion y bootstrap documental.

## Quick Start - Development Environment

### Prerequisites

- Docker and Docker Compose installed
- Node.js 18+ (for frontend applications)
- Elixir 1.15+ and Erlang/OTP 26+ (for API development)

### Starting the Development Environment

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd zeny
   ```

2. **Set up environment variables**
   ```bash
   # Copy the main environment template
   cp .env.example .env
   
   # Copy the Docker environment template
   cp infrastructure/docker/.env.example infrastructure/docker/.env
   
   # Edit .env files with your configuration
   ```

3. **Start Docker services**
   ```bash
   cd infrastructure/docker
   docker-compose up -d
   ```

4. **Verify services are healthy**
   ```bash
   docker-compose ps
   ```
   
   All services should show status as "healthy" after a few seconds.

5. **Access service UIs**
   - **PostgreSQL**: `localhost:5432` (database client)
   - **Redis**: `localhost:6379` (redis-cli)
   - **Meilisearch**: http://localhost:7700 (search dashboard)
   - **Mailhog**: http://localhost:8025 (email testing UI)

### Docker Services

The development environment includes:

- **PostgreSQL 16**: Primary database
  - Port: 5432
  - Database: `zeny_dev`
  - User: `postgres`
  - Password: `postgres`
  - Health check: Automatic readiness verification

- **Redis 7**: Cache and session storage
  - Port: 6379
  - Persistence: AOF enabled
  - Max memory: 256MB with LRU eviction
  - Health check: Ping command

- **Meilisearch v1.11**: Search engine
  - Port: 7700
  - Master key: `masterKey` (development only)
  - Health check: HTTP health endpoint

- **Mailhog v1.0.1**: Email testing
  - SMTP Port: 1025
  - Web UI: 8025
  - Captures all outgoing emails for testing

### Managing Docker Services

```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# View logs
docker-compose logs -f [service-name]

# Restart a specific service
docker-compose restart [service-name]

# Remove all data (destructive)
docker-compose down -v
```

### Troubleshooting

**Services not starting?**
- Check if ports are already in use: `lsof -i :5432` (or other ports)
- View service logs: `docker-compose logs [service-name]`

**Health checks failing?**
- Wait 10-30 seconds for services to initialize
- Check logs for errors: `docker-compose logs`

**Database connection issues?**
- Ensure PostgreSQL is healthy: `docker-compose ps postgres`
- Verify connection string in `.env` matches Docker configuration

## Documentacion principal

- PROMPT.md: especificacion completa del producto y arquitectura.
- plan-zeny.prompt.md: plan operativo inicial para refinamiento.
- STACK.md: decisiones de stack y criterios tecnicos.
- DOCS.md: indice de documentacion y estructura del portal de docs.
- CONTEXT.md: estado vivo del proyecto y riesgos actuales.
- AGENTS.md: normas de trabajo para contribuidores y agentes.
- ROADMAP.md: fases de ejecucion del proyecto.
- SCANNER_BEHAVIOUR.md: contrato funcional del modo scanner.
- TFG.md: estructura formal del documento academico.
- CHANGELOG.md: historial de cambios.

## Siguiente paso

Ejecutar la Fase B definida en ROADMAP.md: inicializacion del monorepo Nx y scaffold de apps y paquetes.
