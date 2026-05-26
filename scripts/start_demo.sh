#!/usr/bin/env bash
# =============================================================================
# ZENY TFG Demo Startup (Linux / macOS / WSL)
# =============================================================================
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOCKER_COMPOSE="$REPO_ROOT/infrastructure/docker/docker-compose.yml"
LOG_DIR="$REPO_ROOT/logs"
PID_DIR="$REPO_ROOT/tmp/pids"
SKIP_MIGRATIONS=false
SKIP_SEED=false

for arg in "$@"; do
  case "$arg" in
    --skip-migrations) SKIP_MIGRATIONS=true ;;
    --skip-seed) SKIP_SEED=true ;;
    --help|-h)
      echo "Usage: $0 [--skip-migrations] [--skip-seed]"
      exit 0
      ;;
    *) echo "Unknown: $arg"; exit 1 ;;
  esac
done

mkdir -p "$LOG_DIR" "$PID_DIR"

show_demo_accounts() {
  cat <<'EOF'

════════════════════════════════════════════════════════════
  Cuentas y tokens de demo
════════════════════════════════════════════════════════════

  Web publica:     http://localhost:3000
  Dashboard:     http://localhost:3000/dashboard
  Backoffice:      http://localhost:3000/backoffice
  API / GraphiQL:  http://localhost:4000/graphiql

  --- Demo en vivo (TFG, memorizables) ---
    Usuario:       user@zeny.es / User123!  (Noches de Verano)
    Manager:       manager@zeny.es / Manager123!  (FEST01)
    Superadmin:    admin@zeny.es / Admin123!

  --- Todas las cuentas del seed ---
  Superadmin:      admin@zeny.es / Admin123!
  Soporte:         soporte@zeny.es / Admin123!
  Company admin:   carlos.garcia@nochesdeverano.es / Admin123!  (Noches de Verano)
  Company admin:   elena.martinez@teatrolopevega.es / Admin123!  (Teatro Lope de Vega)
  Company admin:   miguel.lopez@madridsports.es / Admin123!  (Madrid Sports)
  Company admin:   lucia.fernandez@neonclub.es / Admin123!  (Neon Club)
  Manager:         pablo.ruiz@nochesdeverano.es / Manager123!  (Noches de Verano)
  Manager:         manager@zeny.es / Manager123!  (Noches de Verano)
  Manager:         ana.sanchez@teatrolopevega.es / Manager123!  (Teatro)
  Usuario:         user@zeny.es / User123!
  Usuario:         javier.moreno@gmail.com / User123!
  Usuario:         sofia.diaz@outlook.es / User123!
  Usuario:         david.hernandez@yahoo.es / User123!

  DEMO_MODE:       compra sin Stripe (GET /health → demo_checkout)
  Scanner tokens:  FEST01, FEST02, TEAT01, NEON01, WIZK01
  Evento demo:     Noches de Verano Festival 2025

  Flujo TFG: user@zeny.es → compra → ticket; manager@zeny.es → FEST01
  Guia: docs/DEMO_CUENTAS_Y_COMANDOS.md

  Reset: ./scripts/demo-reset.ps1 -Force  (Windows) or demo seed manually

EOF
}

port_in_use() {
  ss -tln "( sport = :$1 )" 2>/dev/null | grep -q ":$1" || \
  lsof -iTCP:"$1" -sTCP:LISTEN -n -P >/dev/null 2>&1
}

echo "▶ Starting Docker Compose"
docker compose -f "$DOCKER_COMPOSE" up -d

if [ "$SKIP_MIGRATIONS" = false ]; then
  echo "▶ Running migrations"
  bash "$REPO_ROOT/run_in_api.sh" mix ecto.migrate >> "$LOG_DIR/api-setup.log" 2>&1
fi

if [ "$SKIP_SEED" = false ]; then
  echo "▶ Seeding demo data"
  bash "$REPO_ROOT/run_in_api.sh" mix run priv/repo/seeds/demo.exs >> "$LOG_DIR/api-setup.log" 2>&1
  bash "$REPO_ROOT/run_in_api.sh" mix search.reindex >> "$LOG_DIR/api-setup.log" 2>&1
fi

if ! port_in_use 4000; then
  echo "▶ Starting API"
  nohup bash "$REPO_ROOT/run_in_api.sh" mix phx.server >> "$LOG_DIR/api.log" 2>&1 &
  echo $! > "$PID_DIR/api.pid"
fi

if ! port_in_use 3000; then
  echo "▶ Starting web (includes /backoffice/*)"
  nohup pnpm exec nx run web:dev >> "$LOG_DIR/web.log" 2>&1 &
  echo $! > "$PID_DIR/web.pid"
fi

if [ ! -f "$REPO_ROOT/apps/mobile-demo/.env" ]; then
  cp "$REPO_ROOT/apps/mobile-demo/.env.example" "$REPO_ROOT/apps/mobile-demo/.env"
fi

echo "▶ Starting mobile-demo Expo"
nohup pnpm exec nx run mobile-demo:start -- --dev-client --host lan >> "$LOG_DIR/mobile-demo.log" 2>&1 &
echo $! > "$PID_DIR/mobile-demo.pid"

echo ""
echo "ZENY TFG demo stack started. Logs in $LOG_DIR"
show_demo_accounts
