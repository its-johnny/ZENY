#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo " ZENY - Local Development Startup"
echo "============================================================"
echo ""

# ── 1. Docker services ──────────────────────────────────────────
echo "[1/4] Starting Docker infrastructure services..."

if [ ! -f "infrastructure/docker/.env" ]; then
  echo "  .env not found, copying from .env.example..."
  cp infrastructure/docker/.env.example infrastructure/docker/.env
fi

docker compose -f infrastructure/docker/docker-compose.yml up -d
echo "  Docker services started."

# ── 2. Wait for services to be healthy ──────────────────────────
echo ""
echo "[2/4] Waiting for services to be healthy (up to 60s)..."
attempts=0
while docker compose -f infrastructure/docker/docker-compose.yml ps --format "{{.Health}}" 2>/dev/null | grep -qi "starting"; do
  attempts=$((attempts + 1))
  if [ $attempts -gt 12 ]; then
    echo "  WARNING: Services may not be fully healthy yet. Continuing anyway."
    break
  fi
  echo "  Still starting... ($attempts/12)"
  sleep 5
done
echo "  Services ready."

# ── 3. API dependencies and database ────────────────────────────
echo ""
echo "[3/4] Setting up API (deps + database)..."

cd apps/api

echo "  Fetching Elixir dependencies..."
mix deps.get

echo "  Running database setup (create + migrate + seed)..."
mix ecto.setup || {
  echo "  Database may already exist, trying migrate only..."
  mix ecto.migrate
}

cd ../..

# ── 4. Start the API ────────────────────────────────────────────
echo ""
echo "[4/4] Starting Phoenix API server..."
echo ""
echo "============================================================"
echo " Services running:"
echo "   API          http://localhost:4000"
echo "   GraphiQL     http://localhost:4000/graphiql"
echo "   Health       http://localhost:4000/health"
echo "   Metrics      http://localhost:4000/metrics"
echo "   Mailhog UI   http://localhost:8025"
echo "   Meilisearch  http://localhost:7700"
echo "============================================================"
echo ""
echo " Press Ctrl+C to stop the API server."
echo " To stop Docker services run:"
echo "   docker compose -f infrastructure/docker/docker-compose.yml down"
echo ""

cd apps/api
exec mix phx.server
