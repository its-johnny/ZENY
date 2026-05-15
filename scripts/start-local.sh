#!/usr/bin/env bash
# =============================================================================
# ZENY Local Development Startup Script (Linux / macOS / WSL)
# =============================================================================
# Single command to start all services for local development.
#
# Prerequisites:
#   - Docker (with Docker Compose v2)
#   - Node.js 18+
#   - pnpm
#   - Elixir/Erlang (via asdf or system install)
#
# Usage:
#   ./scripts/start-local.sh          # Start everything
#   ./scripts/start-local.sh --skip-migrations  # Skip DB migrations
#   ./scripts/start-local.sh --help   # Show help
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOCKER_COMPOSE="$REPO_ROOT/infrastructure/docker/docker-compose.yml"
LOG_DIR="$REPO_ROOT/logs"
PID_DIR="$REPO_ROOT/tmp/pids"
SKIP_MIGRATIONS=false

# ---------------------------------------------------------------------------
# Colors
# ---------------------------------------------------------------------------
RED=""; GREEN=""; YELLOW=""; CYAN=""; BOLD=""; RESET=""
if command -v tput >/dev/null 2>&1 && [ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]; then
  RED="$(tput setaf 1)"; GREEN="$(tput setaf 2)"; YELLOW="$(tput setaf 3)"
  CYAN="$(tput setaf 6)"; BOLD="$(tput bold)"; RESET="$(tput sgr0)"
fi

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
info()  { echo "${GREEN}[✓]${RESET} $*"; }
warn()  { echo "${YELLOW}[!]${RESET} $*"; }
error() { echo "${RED}[✗]${RESET} $*"; }
step()  { echo ""; echo "${CYAN}${BOLD}▶ $*${RESET}"; }

die() { error "$*"; exit 1; }

usage() {
  echo "Usage: $0 [OPTIONS]"
  echo ""
  echo "Options:"
  echo "  --skip-migrations   Skip database migrations"
  echo "  --help              Show this help message"
  echo ""
  echo "Prerequisites:"
  echo "  - Docker (with Docker Compose v2)"
  echo "  - Node.js 18+"
  echo "  - pnpm"
  echo "  - Elixir/Erlang (via asdf or system install)"
  exit 0
}

# ---------------------------------------------------------------------------
# Parse arguments
# ---------------------------------------------------------------------------
for arg in "$@"; do
  case "$arg" in
    --skip-migrations) SKIP_MIGRATIONS=true ;;
    --help|-h) usage ;;
    *) die "Unknown argument: $arg" ;;
  esac
done

# ---------------------------------------------------------------------------
# Prerequisite checks
# ---------------------------------------------------------------------------
step "Checking prerequisites"

# Docker
if ! command -v docker >/dev/null 2>&1; then
  die "Docker is not installed. Install from https://docs.docker.com/get-docker/"
fi
if ! docker info >/dev/null 2>&1; then
  die "Docker daemon is not running. Start Docker Desktop or the Docker service."
fi
info "Docker is available"

# Docker Compose
if ! docker compose version >/dev/null 2>&1; then
  die "Docker Compose v2 is not available. Update Docker or install the compose plugin."
fi
info "Docker Compose is available"

# Node.js
if ! command -v node >/dev/null 2>&1; then
  die "Node.js is not installed. Install from https://nodejs.org/ or via nvm/asdf."
fi
NODE_VERSION=$(node --version | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  die "Node.js 18+ required (found v$NODE_VERSION). Update Node.js."
fi
info "Node.js $(node --version) is available"

# pnpm
if ! command -v pnpm >/dev/null 2>&1; then
  die "pnpm is not installed. Install with: npm install -g pnpm"
fi
info "pnpm $(pnpm --version) is available"

# Elixir (via asdf or system)
load_asdf() {
  [ -f "$HOME/.asdf/asdf.sh" ] && . "$HOME/.asdf/asdf.sh" || true
  [ -f "/usr/local/opt/asdf/libexec/asdf.sh" ] && . "/usr/local/opt/asdf/libexec/asdf.sh" || true
  [ -f "/opt/asdf-vm/asdf.sh" ] && . "/opt/asdf-vm/asdf.sh" || true
}
load_asdf
if ! command -v mix >/dev/null 2>&1; then
  die "Elixir/mix is not installed. Install via asdf or system package manager."
fi
info "Elixir (mix) is available"

# ---------------------------------------------------------------------------
# Prepare directories
# ---------------------------------------------------------------------------
mkdir -p "$LOG_DIR" "$PID_DIR"

# ---------------------------------------------------------------------------
# Start Docker Compose services
# ---------------------------------------------------------------------------
step "Starting Docker Compose services"

docker compose -f "$DOCKER_COMPOSE" up -d 2>&1 | tail -5
info "Docker Compose services starting"

# ---------------------------------------------------------------------------
# Wait for services to be healthy
# ---------------------------------------------------------------------------
step "Waiting for services to be healthy"

wait_healthy() {
  local svc="$1"
  local max="${2:-30}"
  local i=0
  while [ "$i" -lt "$max" ]; do
    i=$((i + 1))
    local status
    status="$(docker inspect --format '{{.State.Health.Status}}' "zeny-$svc" 2>/dev/null || echo "not_found")"
    if [ "$status" = "healthy" ]; then
      info "$svc is healthy"
      return 0
    fi
    sleep 2
  done
  warn "$svc did not become healthy within $((max * 2))s (status: $status)"
}

wait_healthy postgres
wait_healthy redis
wait_healthy meilisearch
wait_healthy mailhog

# ---------------------------------------------------------------------------
# Run database migrations
# ---------------------------------------------------------------------------
if [ "$SKIP_MIGRATIONS" = false ]; then
  step "Running database migrations"
  cd "$REPO_ROOT"
  if bash run_in_api.sh mix ecto.migrate >> "$LOG_DIR/api-setup.log" 2>&1; then
    info "Migrations completed"
  else
    warn "Migrations failed (database may already be up to date). Check logs/api-setup.log"
  fi
else
  info "Skipping migrations (--skip-migrations)"
fi

# ---------------------------------------------------------------------------
# Start Phoenix API
# ---------------------------------------------------------------------------
step "Starting Phoenix API (port 4000)"

port_in_use() {
  ss -tln "( sport = :$1 )" 2>/dev/null | grep -q ":$1" || \
  lsof -iTCP:"$1" -sTCP:LISTEN -n -P >/dev/null 2>&1
}

if port_in_use 4000; then
  warn "Port 4000 already in use — API may already be running"
else
  cd "$REPO_ROOT"
  nohup bash run_in_api.sh mix phx.server >> "$LOG_DIR/api.log" 2>&1 &
  echo $! > "$PID_DIR/api.pid"
  info "API starting in background (PID: $!)"
fi

# ---------------------------------------------------------------------------
# Start Web app (Next.js, port 3000)
# ---------------------------------------------------------------------------
step "Starting Web app (port 3000)"

if port_in_use 3000; then
  warn "Port 3000 already in use — Web app may already be running"
else
  cd "$REPO_ROOT"
  nohup pnpm exec nx run web:dev >> "$LOG_DIR/web.log" 2>&1 &
  echo $! > "$PID_DIR/web.pid"
  info "Web app starting in background (PID: $!)"
fi

# ---------------------------------------------------------------------------
# Start Backoffice app (Next.js, port 3001)
# ---------------------------------------------------------------------------
step "Starting Backoffice app (port 3001)"

if port_in_use 3001; then
  warn "Port 3001 already in use — Backoffice may already be running"
else
  cd "$REPO_ROOT"
  nohup pnpm exec nx run backoffice:dev >> "$LOG_DIR/backoffice.log" 2>&1 &
  echo $! > "$PID_DIR/backoffice.pid"
  info "Backoffice starting in background (PID: $!)"
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
echo "${BOLD}${CYAN}════════════════════════════════════════════════════════════${RESET}"
echo "${BOLD}${CYAN}  ZENY Local Development Environment${RESET}"
echo "${BOLD}${CYAN}════════════════════════════════════════════════════════════${RESET}"
echo ""
echo "  ${BOLD}Services:${RESET}"
echo "    API (Phoenix):    http://localhost:4000"
echo "    GraphiQL:         http://localhost:4000/graphiql"
echo "    Web:              http://localhost:3000"
echo "    Backoffice:       http://localhost:3001"
echo ""
echo "  ${BOLD}Infrastructure:${RESET}"
echo "    PostgreSQL:       localhost:5432"
echo "    Redis:            localhost:6379"
echo "    Meilisearch:      http://localhost:7700"
echo "    Mailhog UI:       http://localhost:8025"
echo "    Prometheus:       http://localhost:9090"
echo "    Grafana:          http://localhost:3002  (admin/admin)"
echo "    Jaeger:           http://localhost:16686"
echo ""
echo "  ${BOLD}Logs:${RESET}"
echo "    API:              $LOG_DIR/api.log"
echo "    Web:              $LOG_DIR/web.log"
echo "    Backoffice:       $LOG_DIR/backoffice.log"
echo ""
echo "  ${BOLD}Stop all:${RESET}"
echo "    ./start.sh down"
echo ""
echo "${BOLD}${GREEN}  All services launched. Apps may take a few seconds to compile.${RESET}"
echo ""
