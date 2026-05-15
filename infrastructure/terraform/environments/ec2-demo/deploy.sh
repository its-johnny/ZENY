#!/usr/bin/env bash
# =============================================================================
# ZENY — EC2 Demo Deployment Script
# Requirement: 52.4 — Environment separation
#
# Deploys the ZENY platform to a single EC2 instance.
# Assumes Terraform has already provisioned the infrastructure.
#
# Usage:
#   ./deploy.sh                    # Full deploy (copy + build + start)
#   ./deploy.sh --restart          # Restart services only
#   ./deploy.sh --migrate          # Run migrations only
#   ./deploy.sh --logs             # Tail logs
# =============================================================================

set -euo pipefail

# ---------------------------------------------------------------------------
# Configuration — override via environment or .env.deploy
# ---------------------------------------------------------------------------
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ -f "$SCRIPT_DIR/.env.deploy" ]]; then
  # shellcheck source=/dev/null
  source "$SCRIPT_DIR/.env.deploy"
fi

EC2_HOST="${EC2_HOST:?Set EC2_HOST to the instance public IP or hostname}"
SSH_KEY="${SSH_KEY:-~/.ssh/zeny-demo.pem}"
SSH_USER="${SSH_USER:-ec2-user}"
REMOTE_DIR="${REMOTE_DIR:-/opt/zeny}"

SSH_OPTS="-i $SSH_KEY -o StrictHostKeyChecking=no -o ConnectTimeout=10"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
ssh_cmd() {
  # shellcheck disable=SC2086
  ssh $SSH_OPTS "$SSH_USER@$EC2_HOST" "$@"
}

scp_cmd() {
  # shellcheck disable=SC2086
  scp $SSH_OPTS "$@"
}

log() {
  echo "[deploy] $(date '+%H:%M:%S') $*"
}

# ---------------------------------------------------------------------------
# Commands
# ---------------------------------------------------------------------------
deploy_full() {
  log "Copying files to EC2..."
  scp_cmd "$SCRIPT_DIR/docker-compose.ec2.yml" "$SSH_USER@$EC2_HOST:$REMOTE_DIR/docker-compose.yml"
  scp_cmd "$SCRIPT_DIR/Caddyfile" "$SSH_USER@$EC2_HOST:$REMOTE_DIR/Caddyfile"
  scp_cmd "$SCRIPT_DIR/.env" "$SSH_USER@$EC2_HOST:$REMOTE_DIR/.env"

  log "Pulling latest images..."
  ssh_cmd "cd $REMOTE_DIR && docker compose pull"

  log "Starting services..."
  ssh_cmd "cd $REMOTE_DIR && docker compose --env-file .env up -d"

  log "Waiting for API to be healthy..."
  ssh_cmd "sleep 10 && docker exec zeny-ec2-api bin/zeny eval 'IO.puts(:ok)'" || true

  log "Running migrations..."
  ssh_cmd "docker exec zeny-ec2-api bin/zeny eval 'Zeny.Release.migrate()'" || {
    log "WARNING: Migration failed — API may not have started yet. Retry in 30s."
    sleep 30
    ssh_cmd "docker exec zeny-ec2-api bin/zeny eval 'Zeny.Release.migrate()'"
  }

  log "Deploy complete! Services running at https://$ZENY_DOMAIN"
}

restart_services() {
  log "Restarting services..."
  ssh_cmd "cd $REMOTE_DIR && docker compose restart"
  log "Done."
}

run_migrations() {
  log "Running migrations..."
  ssh_cmd "docker exec zeny-ec2-api bin/zeny eval 'Zeny.Release.migrate()'"
  log "Done."
}

tail_logs() {
  log "Tailing logs (Ctrl+C to stop)..."
  ssh_cmd "cd $REMOTE_DIR && docker compose logs -f --tail=50"
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
case "${1:-}" in
  --restart)
    restart_services
    ;;
  --migrate)
    run_migrations
    ;;
  --logs)
    tail_logs
    ;;
  *)
    deploy_full
    ;;
esac
