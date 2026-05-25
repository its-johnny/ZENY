#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
LOG_DIR="$REPO_ROOT/logs"
DOCKER_COMPOSE="$REPO_ROOT/infrastructure/docker/docker-compose.yml"
PID_DIR="$REPO_ROOT/tmp/pids"
mkdir -p "$LOG_DIR" "$PID_DIR"
touch "$LOG_DIR"/{startup,docker,api,web,mobile-demo,mobile-user,mobile-manager,api-setup,quality,codegen,test}.log

RED=""; GREEN=""; YELLOW=""; CYAN=""; MAGENTA=""; BOLD=""; DIM=""; RESET=""
if command -v tput >/dev/null 2>&1 && [ "$(tput colors 2>/dev/null || echo 0)" -ge 8 ]; then
  RED="$(tput setaf 1)"; GREEN="$(tput setaf 2)"; YELLOW="$(tput setaf 3)"; CYAN="$(tput setaf 6)"
  MAGENTA="$(tput setaf 5)"; BOLD="$(tput bold)"; DIM="$(tput dim 2>/dev/null || true)"; RESET="$(tput sgr0)"
fi

log() {
  local level="$1"; shift
  local msg="$*"; local ts; ts="$(date '+%Y-%m-%d %H:%M:%S')"
  case "$level" in
    INFO) echo "${GREEN}[${ts}] [INFO ]${RESET}  ${msg}" ;;
    WARN) echo "${YELLOW}[${ts}] [WARN ]${RESET}  ${msg}" ;;
    ERROR) echo "${RED}[${ts}] [ERROR]${RESET}  ${msg}" ;;
    STEP) echo "${CYAN}[${ts}] [STEP ]${RESET}  ${msg}" ;;
  esac
  echo "[${ts}] [${level}] ${msg}" >> "$LOG_DIR/startup.log"
}

header() {
  echo; echo "${BOLD}${CYAN}ZENY Linux/macOS Dev Manager${RESET}"; echo
}

load_asdf() {
  [ -f "$HOME/.asdf/asdf.sh" ] && . "$HOME/.asdf/asdf.sh" || true
}
check_docker() { docker info >/dev/null 2>&1 || { log ERROR "Docker not running."; return 1; }; }
check_node() { command -v node >/dev/null 2>&1 && command -v pnpm >/dev/null 2>&1 || { log ERROR "node/pnpm missing."; return 1; }; }
check_elixir() { load_asdf; command -v mix >/dev/null 2>&1 || { log ERROR "mix not found."; return 1; }; }
port_in_use() { local p="$1"; ss -tln "( sport = :$p )" 2>/dev/null | grep -q ":$p" || lsof -iTCP:"$p" -sTCP:LISTEN -n -P >/dev/null 2>&1; }

wait_healthy() {
  local svc="$1" max="${2:-18}" i=0
  while [ "$i" -lt "$max" ]; do
    i=$((i + 1))
    [ "$(docker inspect --format '{{.State.Health.Status}}' "zeny-$svc" 2>/dev/null || true)" = "healthy" ] && return 0
    sleep 5
  done
  log WARN "$svc not healthy in time."
}

start_bg() { local n="$1" lf="$2"; shift 2; nohup bash -lc "$*" >> "$lf" 2>&1 & echo $! > "$PID_DIR/$n.pid"; log INFO "$n started."; }
stop_bg() { local n="$1"; [ -f "$PID_DIR/$n.pid" ] && kill "$(cat "$PID_DIR/$n.pid")" >/dev/null 2>&1 || true; rm -f "$PID_DIR/$n.pid"; }
is_running() { local n="$1" p="${2:-}"; [ -f "$PID_DIR/$n.pid" ] && kill -0 "$(cat "$PID_DIR/$n.pid")" 2>/dev/null && return 0; [ -n "$p" ] && port_in_use "$p"; }

docker_up() {
  log STEP "Docker up..."
  [ -f "$REPO_ROOT/infrastructure/docker/.env" ] || cp "$REPO_ROOT/infrastructure/docker/.env.example" "$REPO_ROOT/infrastructure/docker/.env"
  docker compose -f "$DOCKER_COMPOSE" up -d >> "$LOG_DIR/docker.log" 2>&1
  wait_healthy postgres; wait_healthy redis; wait_healthy meilisearch; wait_healthy mailhog
  wait_healthy prometheus; wait_healthy grafana; wait_healthy jaeger
}
docker_down() { log STEP "Docker down..."; docker compose -f "$DOCKER_COMPOSE" down >> "$LOG_DIR/docker.log" 2>&1; }
docker_restart() { docker_down; docker_up; }

api_setup() {
  check_elixir || return 1
  bash "$REPO_ROOT/run_in_api.sh" mix deps.get >> "$LOG_DIR/api-setup.log" 2>&1
  bash "$REPO_ROOT/run_in_api.sh" mix deps.compile >> "$LOG_DIR/api-setup.log" 2>&1
  bash "$REPO_ROOT/run_in_api.sh" mix ecto.setup >> "$LOG_DIR/api-setup.log" 2>&1 || bash "$REPO_ROOT/run_in_api.sh" mix ecto.migrate >> "$LOG_DIR/api-setup.log" 2>&1
}
api_start() { check_elixir || return 1; is_running api 4000 && { log WARN "API already running."; return 0; }; start_bg api "$LOG_DIR/api.log" "cd '$REPO_ROOT' && bash run_in_api.sh mix phx.server"; }
api_stop() { stop_bg api; }
web_start() { check_node || return 1; is_running web 3000 && { log WARN "Web already running."; return 0; }; start_bg web "$LOG_DIR/web.log" "cd '$REPO_ROOT' && pnpm exec nx run web:dev"; }
web_stop() { stop_bg web; }
mobile_demo_start() { check_node || return 1; start_bg mobile-demo "$LOG_DIR/mobile-demo.log" "cd '$REPO_ROOT' && pnpm exec nx run mobile-demo:start -- --dev-client --host lan"; }
mobile_demo_stop() { stop_bg mobile-demo; }
mobile_user_start() { check_node || return 1; start_bg mobile-user "$LOG_DIR/mobile-user.log" "cd '$REPO_ROOT' && pnpm exec nx run mobile-user:start"; }
mobile_manager_start() { check_node || return 1; start_bg mobile-manager "$LOG_DIR/mobile-manager.log" "cd '$REPO_ROOT' && pnpm exec nx run mobile-manager:start"; }
mobile_user_stop() { stop_bg mobile-user; }
mobile_manager_stop() { stop_bg mobile-manager; }

run_quality_gates() { check_node || return 1; pnpm exec nx affected --target=lint >> "$LOG_DIR/quality.log" 2>&1; pnpm exec nx affected --target=typecheck >> "$LOG_DIR/quality.log" 2>&1; pnpm exec nx affected --target=test >> "$LOG_DIR/quality.log" 2>&1; }
codegen() { check_node || return 1; pnpm exec nx run api-client:codegen >> "$LOG_DIR/codegen.log" 2>&1; }
api_test() { bash "$REPO_ROOT/run_in_api.sh" mix test | tee "$LOG_DIR/test.log"; }
api_test_fast() { bash "$REPO_ROOT/run_in_api.sh" mix test.fast | tee -a "$LOG_DIR/test.log"; }
db_reset() { read -r -p "Type YES to reset DB: " c; [ "$c" = "YES" ] && bash "$REPO_ROOT/run_in_api.sh" mix ecto.reset >> "$LOG_DIR/api-setup.log" 2>&1; }

show_status() {
  echo; echo "${BOLD}Docker${RESET}"
  for s in postgres redis meilisearch mailhog; do h="$(docker inspect --format '{{.State.Health.Status}}' "zeny-$s" 2>/dev/null || true)"; [ -n "$h" ] && echo " - zeny-$s: $h" || echo " - zeny-$s: stopped"; done
  echo " - zeny-prometheus: $(docker inspect --format '{{.State.Health.Status}}' zeny-prometheus 2>/dev/null || echo stopped)"
  echo " - zeny-grafana:    $(docker inspect --format '{{.State.Health.Status}}' zeny-grafana 2>/dev/null || echo stopped)"
  echo " - zeny-jaeger:     $(docker inspect --format '{{.State.Health.Status}}' zeny-jaeger 2>/dev/null || echo stopped)"
  echo; echo "${BOLD}Apps${RESET}"
  echo " - API :4000        $(is_running api 4000 && echo running || echo stopped)"
  echo " - Web :3000        $(is_running web 3000 && echo running || echo stopped)"
  echo " - Mobile-Demo $(is_running mobile-demo 0 && echo running || echo stopped)"
  echo; echo "${BOLD}URLs${RESET}"
  echo " - http://localhost:4000/graphiql"
  echo " - http://localhost:3000"
  echo " - http://localhost:3000/backoffice"
  echo " - TFG demo: ./scripts/start_demo.sh"
  echo " - http://localhost:8025"
  echo " - http://localhost:7700"
  echo " - http://localhost:9090  (Prometheus)"
  echo " - http://localhost:3002  (Grafana — admin/admin)"
  echo " - http://localhost:16686 (Jaeger — distributed tracing)"
  echo; echo "${BOLD}API Endpoints${RESET}"
  echo " - POST /graphql"
  echo " - GET /health , /metrics"
  echo " - POST /api/scanner/verify"
  echo " - POST /webhooks/stripe|redsys|paypal"
}

show_logs() {
  echo; echo "[1] api [2] web [3] mobile-demo [4] docker [5] startup [0] back"
  read -r -p "Choose: " c
  case "$c" in
    1) tail -f "$LOG_DIR/api.log" ;;
    2) tail -f "$LOG_DIR/web.log" ;;
    3) tail -f "$LOG_DIR/mobile-demo.log" ;;
    4) docker compose -f "$DOCKER_COMPOSE" logs -f --tail=100 ;;
    5) less "$LOG_DIR/startup.log" ;;
    *) ;;
  esac
}

open_urls() { opener="xdg-open"; [[ "$OSTYPE" == darwin* ]] && opener="open"; "$opener" "http://localhost:4000/graphiql" >/dev/null 2>&1 & "$opener" "http://localhost:3000" >/dev/null 2>&1 & "$opener" "http://localhost:3000/backoffice" >/dev/null 2>&1 & "$opener" "http://localhost:3002" >/dev/null 2>&1 & "$opener" "http://localhost:16686" >/dev/null 2>&1 & }

full_start() { check_docker || return 1; docker_up; api_setup; api_start; web_start; show_status; }
full_stop() { api_stop; web_stop; mobile_demo_stop; mobile_user_stop; mobile_manager_stop; docker_down; }
full_restart() { full_stop; full_start; }

menu() {
  while true; do
    show_status
    echo "[1] Full start [2] Full stop [3] Restart"
    echo "[4] Docker up [5] Docker down [6] Docker restart"
    echo "[7] API start [8] API stop [9] Web start [10] Web stop"
    echo "[11] Mobile-Demo [12] Mobile User [13] Mobile Manager [T] TFG demo script"
    echo "[B] API setup [C] Gates [D] Open URLs [E] test [F] test-fast [G] codegen [H] db-reset [L] logs [Q] quit"
    read -r -p "Choose: " choice
    case "${choice^^}" in
      1) full_start ;; 2) full_stop ;; 3) full_restart ;;
      4) docker_up ;; 5) docker_down ;; 6) docker_restart ;;
      7) api_start ;; 8) api_stop ;; 9) web_start ;; 10) web_stop ;;
      11) mobile_demo_start ;; 12) mobile_user_start ;; 13) mobile_manager_start ;;
      T|t) "$REPO_ROOT/scripts/start_demo.sh" ;;
      B) api_setup ;; C) run_quality_gates ;; D) open_urls ;; E) api_test ;; F) api_test_fast ;; G) codegen ;; H) db_reset ;; L) show_logs ;;
      Q) exit 0 ;; *) echo "Unknown option." ;;
    esac
  done
}

header
case "${1:-}" in
  up) full_start ;;
  down) full_stop ;;
  restart) full_restart ;;
  status) show_status ;;
  logs) show_logs ;;
  gates) run_quality_gates ;;
  test) api_test ;;
  test-fast) api_test_fast ;;
  codegen) codegen ;;
  db-reset) db_reset ;;
  "") menu ;;
  *) echo "Usage: $0 [up|down|restart|status|logs|gates|test|test-fast|codegen|db-reset]" ;;
esac
