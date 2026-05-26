#!/usr/bin/env bash
# =============================================================================
# ZENY — NAS Deployment Script
# Requirement: 51.5
#
# Builds Docker images, deploys to a NAS (Synology, QNAP, or generic Linux)
# via SSH, and restarts services with docker compose.
#
# Usage:
#   ./scripts/deploy-nas.sh                  # Full deploy (build + deploy)
#   ./scripts/deploy-nas.sh --build-only     # Build images only
#   ./scripts/deploy-nas.sh --deploy-only    # Deploy pre-built images only
#   ./scripts/deploy-nas.sh --backup-first   # Run backup before deploying
#   ./scripts/deploy-nas.sh --dry-run        # Show what would be done
#   ./scripts/deploy-nas.sh --rollback       # Rollback to previous images
#   ./scripts/deploy-nas.sh --help           # Show help
#
# Configuration:
#   Set variables in .env.nas or export them before running:
#     NAS_HOST        — NAS SSH hostname or IP
#     NAS_USER        — SSH username (default: admin)
#     NAS_DEPLOY_PATH — Path on NAS where compose files live
#     ZENY_DOMAIN     — Domain name for the deployment
#     NAS_BUILD_MODE  — "local" or "remote" (default: remote)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
COMPOSE_FILE="infrastructure/docker/docker-compose.nas.yml"
ENV_FILE="$REPO_ROOT/.env.nas"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"

# ---------------------------------------------------------------------------
# Defaults
# ---------------------------------------------------------------------------
NAS_HOST="${NAS_HOST:-}"
NAS_USER="${NAS_USER:-admin}"
NAS_DEPLOY_PATH="${NAS_DEPLOY_PATH:-/volume1/docker/zeny}"
ZENY_DOMAIN="${ZENY_DOMAIN:-zeny.local}"
NAS_BUILD_MODE="${NAS_BUILD_MODE:-remote}"
SSH_OPTS="-o StrictHostKeyChecking=accept-new -o ConnectTimeout=10"

# Flags
BUILD_ONLY=false
DEPLOY_ONLY=false
BACKUP_FIRST=false
DRY_RUN=false
ROLLBACK=false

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
info()    { echo "${GREEN}[✓]${RESET} $*"; }
warn()    { echo "${YELLOW}[!]${RESET} $*"; }
error()   { echo "${RED}[✗]${RESET} $*"; }
step()    { echo ""; echo "${CYAN}${BOLD}▶ $*${RESET}"; }
dry_run() { echo "${YELLOW}[DRY-RUN]${RESET} $*"; }
die()     { error "$*"; exit 1; }

nas_ssh() {
  if [ "$DRY_RUN" = true ]; then
    dry_run "ssh $SSH_OPTS $NAS_USER@$NAS_HOST $*"
    return 0
  fi
  ssh $SSH_OPTS "$NAS_USER@$NAS_HOST" "$@"
}

nas_scp() {
  if [ "$DRY_RUN" = true ]; then
    dry_run "scp $SSH_OPTS $*"
    return 0
  fi
  scp $SSH_OPTS "$@"
}

usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Deploy ZENY to a NAS via SSH and Docker Compose.

Options:
  --build-only      Build Docker images without deploying
  --deploy-only     Deploy pre-built images without rebuilding
  --backup-first    Run backup script before deploying
  --dry-run         Show what would be done without executing
  --rollback        Rollback to previous image versions
  --help, -h        Show this help message

Configuration (via .env.nas or environment):
  NAS_HOST          NAS SSH hostname or IP (required)
  NAS_USER          SSH username (default: admin)
  NAS_DEPLOY_PATH   Path on NAS for compose files (default: /volume1/docker/zeny)
  ZENY_DOMAIN       Domain for the deployment (default: zeny.local)
  NAS_BUILD_MODE    Build mode: "local" or "remote" (default: remote)
                    - remote: build images directly on the NAS via SSH
                    - local: build locally, save as tar, transfer via scp

Examples:
  # Full deployment with backup
  ./scripts/deploy-nas.sh --backup-first

  # Build on NAS directly (avoids large image transfers)
  NAS_BUILD_MODE=remote ./scripts/deploy-nas.sh

  # Preview what would happen
  ./scripts/deploy-nas.sh --dry-run

  # Rollback after a bad deploy
  ./scripts/deploy-nas.sh --rollback
EOF
  exit 0
}

# ---------------------------------------------------------------------------
# Parse arguments
# ---------------------------------------------------------------------------
for arg in "$@"; do
  case "$arg" in
    --build-only)   BUILD_ONLY=true ;;
    --deploy-only)  DEPLOY_ONLY=true ;;
    --backup-first) BACKUP_FIRST=true ;;
    --dry-run)      DRY_RUN=true ;;
    --rollback)     ROLLBACK=true ;;
    --help|-h)      usage ;;
    *) die "Unknown argument: $arg. Use --help for usage." ;;
  esac
done

# ---------------------------------------------------------------------------
# Load .env.nas if present
# ---------------------------------------------------------------------------
if [ -f "$ENV_FILE" ]; then
  info "Loading configuration from .env.nas"
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

# ---------------------------------------------------------------------------
# Validate configuration
# ---------------------------------------------------------------------------
step "Validating configuration"

if [ -z "$NAS_HOST" ]; then
  die "NAS_HOST is not set. Configure it in .env.nas or export it."
fi

info "NAS_HOST:        $NAS_HOST"
info "NAS_USER:        $NAS_USER"
info "NAS_DEPLOY_PATH: $NAS_DEPLOY_PATH"
info "ZENY_DOMAIN:     $ZENY_DOMAIN"
info "NAS_BUILD_MODE:  $NAS_BUILD_MODE"

# ---------------------------------------------------------------------------
# Verify SSH connectivity
# ---------------------------------------------------------------------------
step "Verifying SSH connectivity"

if [ "$DRY_RUN" = false ]; then
  if ! ssh $SSH_OPTS "$NAS_USER@$NAS_HOST" "echo ok" >/dev/null 2>&1; then
    die "Cannot connect to $NAS_USER@$NAS_HOST via SSH. Check your SSH key and network."
  fi
  info "SSH connection to $NAS_HOST successful"
else
  dry_run "Verify SSH connectivity to $NAS_USER@$NAS_HOST"
fi

# ---------------------------------------------------------------------------
# Rollback
# ---------------------------------------------------------------------------
if [ "$ROLLBACK" = true ]; then
  step "Rolling back to previous deployment"

  if [ "$DRY_RUN" = true ]; then
    dry_run "Restore previous docker-compose.nas.yml.bak and restart services"
  else
    nas_ssh "cd $NAS_DEPLOY_PATH && \
      if [ -f docker-compose.nas.yml.bak ]; then \
        cp docker-compose.nas.yml docker-compose.nas.yml.failed && \
        cp docker-compose.nas.yml.bak docker-compose.nas.yml && \
        docker compose -f docker-compose.nas.yml down --remove-orphans && \
        docker compose -f docker-compose.nas.yml up -d; \
      else \
        echo 'No backup found for rollback'; exit 1; \
      fi"
    info "Rollback complete. Previous version restored."
  fi
  exit 0
fi

# ---------------------------------------------------------------------------
# Backup (optional)
# ---------------------------------------------------------------------------
if [ "$BACKUP_FIRST" = true ]; then
  step "Running backup before deployment"

  if [ -x "$SCRIPT_DIR/backup-nas.sh" ]; then
    if [ "$DRY_RUN" = true ]; then
      dry_run "Execute $SCRIPT_DIR/backup-nas.sh"
    else
      "$SCRIPT_DIR/backup-nas.sh"
      info "Backup completed successfully"
    fi
  else
    warn "backup-nas.sh not found or not executable. Skipping backup."
  fi
fi

# ---------------------------------------------------------------------------
# Build images
# ---------------------------------------------------------------------------
if [ "$DEPLOY_ONLY" = false ]; then
  step "Building Docker images (mode: $NAS_BUILD_MODE)"

  IMAGES=(
    "zeny-api:infrastructure/docker/Dockerfiles/api.Dockerfile"
    "zeny-web:infrastructure/docker/Dockerfiles/web.Dockerfile"
  )

  if [ "$NAS_BUILD_MODE" = "remote" ]; then
    # Build directly on the NAS — requires source code on NAS
    step "Syncing source code to NAS"

    if [ "$DRY_RUN" = true ]; then
      dry_run "rsync source code to $NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/src/"
      dry_run "Build images on NAS"
    else
      # Sync source (excluding heavy dirs)
      rsync -az --delete \
        --exclude='node_modules' \
        --exclude='.nx' \
        --exclude='_build' \
        --exclude='deps' \
        --exclude='.git' \
        --exclude='tmp' \
        --exclude='logs' \
        -e "ssh $SSH_OPTS" \
        "$REPO_ROOT/" "$NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/src/"

      info "Source code synced to NAS"

      # Build on NAS
      for entry in "${IMAGES[@]}"; do
        IMAGE_NAME="${entry%%:*}"
        DOCKERFILE="${entry##*:}"
        info "Building $IMAGE_NAME on NAS..."
        nas_ssh "cd $NAS_DEPLOY_PATH/src && \
          docker build -f $DOCKERFILE -t $IMAGE_NAME:latest -t $IMAGE_NAME:$TIMESTAMP ."
      done
      info "All images built on NAS"
    fi

  elif [ "$NAS_BUILD_MODE" = "local" ]; then
    # Build locally and transfer
    step "Building images locally"

    if [ "$DRY_RUN" = true ]; then
      dry_run "Build images locally and transfer via scp"
    else
      for entry in "${IMAGES[@]}"; do
        IMAGE_NAME="${entry%%:*}"
        DOCKERFILE="${entry##*:}"
        info "Building $IMAGE_NAME locally..."
        docker build -f "$REPO_ROOT/$DOCKERFILE" -t "$IMAGE_NAME:latest" -t "$IMAGE_NAME:$TIMESTAMP" "$REPO_ROOT"
      done
      info "All images built locally"

      step "Transferring images to NAS"
      TARBALL="/tmp/zeny-images-$TIMESTAMP.tar"
      docker save zeny-api:latest zeny-web:latest -o "$TARBALL"
      info "Images saved to $TARBALL ($(du -h "$TARBALL" | cut -f1))"

      nas_scp "$TARBALL" "$NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/images/"
      nas_ssh "docker load -i $NAS_DEPLOY_PATH/images/$(basename "$TARBALL")"
      rm -f "$TARBALL"
      info "Images transferred and loaded on NAS"
    fi
  else
    die "Invalid NAS_BUILD_MODE: $NAS_BUILD_MODE. Use 'local' or 'remote'."
  fi
fi

if [ "$BUILD_ONLY" = true ]; then
  info "Build complete. Skipping deployment (--build-only)."
  exit 0
fi

# ---------------------------------------------------------------------------
# Deploy
# ---------------------------------------------------------------------------
step "Deploying to NAS"

# Copy compose file and env
if [ "$DRY_RUN" = true ]; then
  dry_run "Copy docker-compose.nas.yml to NAS"
  dry_run "Copy Caddyfile.nas to NAS"
  dry_run "Copy .env.nas to NAS as .env"
else
  # Backup current compose file on NAS
  nas_ssh "cd $NAS_DEPLOY_PATH && \
    [ -f docker-compose.nas.yml ] && cp docker-compose.nas.yml docker-compose.nas.yml.bak || true"

  # Copy compose file
  nas_scp "$REPO_ROOT/$COMPOSE_FILE" "$NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/docker-compose.nas.yml"

  # Copy Caddyfile
  nas_scp "$REPO_ROOT/infrastructure/docker/Caddyfile.nas" "$NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/Caddyfile.nas"

  # Copy environment file
  if [ -f "$ENV_FILE" ]; then
    nas_scp "$ENV_FILE" "$NAS_USER@$NAS_HOST:$NAS_DEPLOY_PATH/.env"
  fi

  info "Configuration files deployed"
fi

# ---------------------------------------------------------------------------
# Restart services
# ---------------------------------------------------------------------------
step "Restarting services"

if [ "$DRY_RUN" = true ]; then
  dry_run "docker compose -f docker-compose.nas.yml down --remove-orphans"
  dry_run "docker compose -f docker-compose.nas.yml up -d"
else
  nas_ssh "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml down --remove-orphans && \
    docker compose -f docker-compose.nas.yml up -d"
  info "Services restarted"
fi

# ---------------------------------------------------------------------------
# Run database migrations
# ---------------------------------------------------------------------------
step "Running database migrations"

if [ "$DRY_RUN" = true ]; then
  dry_run "docker compose exec api bin/zeny eval 'Zeny.Release.migrate()'"
else
  # Wait for API container to be ready
  sleep 5
  nas_ssh "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml exec -T api bin/zeny eval 'Zeny.Release.migrate()'" \
    && info "Migrations completed" \
    || warn "Migrations may have failed — check API logs"
fi

# ---------------------------------------------------------------------------
# Health checks
# ---------------------------------------------------------------------------
step "Verifying health checks"

HEALTH_OK=false
MAX_RETRIES=12
RETRY_INTERVAL=10

if [ "$DRY_RUN" = true ]; then
  dry_run "docker compose exec api curl -sf http://localhost:4000/health"
else
  for i in $(seq 1 $MAX_RETRIES); do
    if nas_ssh "cd $NAS_DEPLOY_PATH && \
      docker compose -f docker-compose.nas.yml exec -T api \
        curl -sf http://localhost:4000/health" >/dev/null 2>&1; then
      HEALTH_OK=true
      break
    fi
    warn "Health check attempt $i/$MAX_RETRIES failed. Retrying in ${RETRY_INTERVAL}s..."
    sleep "$RETRY_INTERVAL"
  done

  if [ "$HEALTH_OK" = true ]; then
    info "Health checks passed"
  else
    error "Health checks failed after $MAX_RETRIES attempts"
    echo ""
    warn "Deployment may have failed. Options:"
    echo "  1. Check logs:     ssh $NAS_USER@$NAS_HOST 'cd $NAS_DEPLOY_PATH && docker compose -f docker-compose.nas.yml logs'"
    echo "  2. Rollback:       ./scripts/deploy-nas.sh --rollback"
    echo ""
    exit 1
  fi
fi

# ---------------------------------------------------------------------------
# Cleanup old images
# ---------------------------------------------------------------------------
step "Cleaning up old images"

if [ "$DRY_RUN" = true ]; then
  dry_run "docker image prune -f on NAS"
else
  nas_ssh "docker image prune -f" >/dev/null 2>&1 || true
  info "Old images cleaned up"
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
echo "${BOLD}${CYAN}════════════════════════════════════════════════════════════${RESET}"
echo "${BOLD}${GREEN}  ZENY deployed successfully to NAS${RESET}"
echo "${BOLD}${CYAN}════════════════════════════════════════════════════════════${RESET}"
echo ""
echo "  ${BOLD}Deployment:${RESET}"
echo "    Host:       $NAS_HOST"
echo "    Domain:     $ZENY_DOMAIN"
echo "    Timestamp:  $TIMESTAMP"
echo "    Build mode: $NAS_BUILD_MODE"
echo ""
echo "  ${BOLD}Services:${RESET}"
echo "    API:        https://${API_DOMAIN:-api.$ZENY_DOMAIN}"
echo "    Web:        https://$ZENY_DOMAIN"
echo "    Backoffice: https://${ADMIN_DOMAIN:-admin.$ZENY_DOMAIN}"
echo ""
echo "  ${BOLD}Management:${RESET}"
echo "    Logs:       ssh $NAS_USER@$NAS_HOST 'cd $NAS_DEPLOY_PATH && docker compose -f docker-compose.nas.yml logs -f'"
echo "    Rollback:   ./scripts/deploy-nas.sh --rollback"
echo "    Backup:     ./scripts/backup-nas.sh"
echo ""
