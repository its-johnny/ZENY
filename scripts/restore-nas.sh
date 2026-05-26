#!/usr/bin/env bash
# =============================================================================
# ZENY — NAS Restore Script
# Requirement: 51.5
#
# Restores PostgreSQL database and uploaded files from a backup.
#
# Usage:
#   ./scripts/restore-nas.sh --timestamp 20240115_030000
#   ./scripts/restore-nas.sh --file /path/to/zeny-db-20240115.sql.gz
#   ./scripts/restore-nas.sh --list                    # List available backups
#   ./scripts/restore-nas.sh --latest                  # Restore latest backup
#   ./scripts/restore-nas.sh --help                    # Show help
#
# Configuration (via .env.nas or environment):
#   NAS_HOST          — NAS SSH hostname or IP
#   NAS_USER          — SSH username (default: admin)
#   NAS_DEPLOY_PATH   — Path on NAS where compose files live
#   NAS_BACKUP_PATH   — Path on NAS for backups (default: /volume1/backups/zeny)
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$REPO_ROOT/.env.nas"

# ---------------------------------------------------------------------------
# Defaults
# ---------------------------------------------------------------------------
NAS_HOST="${NAS_HOST:-}"
NAS_USER="${NAS_USER:-admin}"
NAS_DEPLOY_PATH="${NAS_DEPLOY_PATH:-/volume1/docker/zeny}"
NAS_BACKUP_PATH="${NAS_BACKUP_PATH:-/volume1/backups/zeny}"
SSH_OPTS="-o StrictHostKeyChecking=accept-new -o ConnectTimeout=10"

# Flags
RESTORE_TIMESTAMP=""
RESTORE_FILE=""
LIST_BACKUPS=false
RESTORE_LATEST=false
DB_ONLY=false
FILES_ONLY=false
LOCAL_MODE=false
FORCE=false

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
die()   { error "$*"; exit 1; }

run_on_nas() {
  if [ "$LOCAL_MODE" = true ]; then
    eval "$@"
  else
    ssh $SSH_OPTS "$NAS_USER@$NAS_HOST" "$@"
  fi
}

usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Restore ZENY data from a backup on the NAS.

Options:
  --timestamp TS    Restore backup with given timestamp (e.g., 20240115_030000)
  --file PATH       Restore from a specific backup file path on NAS
  --latest          Restore the most recent backup
  --list            List available backups
  --db-only         Restore database only
  --files-only      Restore uploaded files only
  --local           Run locally on the NAS (no SSH)
  --force           Skip confirmation prompt
  --help, -h        Show this help message

Configuration (via .env.nas or environment):
  NAS_HOST          NAS SSH hostname or IP (required unless --local)
  NAS_USER          SSH username (default: admin)
  NAS_DEPLOY_PATH   Path on NAS for compose files (default: /volume1/docker/zeny)
  NAS_BACKUP_PATH   Path on NAS for backups (default: /volume1/backups/zeny)

Examples:
  # List available backups
  ./scripts/restore-nas.sh --list

  # Restore specific backup
  ./scripts/restore-nas.sh --timestamp 20240115_030000

  # Restore latest backup (database only)
  ./scripts/restore-nas.sh --latest --db-only

  # Force restore without confirmation
  ./scripts/restore-nas.sh --latest --force

WARNING:
  Restoring will OVERWRITE current data. This operation is destructive.
  A pre-restore backup is automatically created before restoring.
EOF
  exit 0
}

# ---------------------------------------------------------------------------
# Parse arguments
# ---------------------------------------------------------------------------
while [ $# -gt 0 ]; do
  case "$1" in
    --timestamp)
      shift
      RESTORE_TIMESTAMP="${1:-}"
      [ -z "$RESTORE_TIMESTAMP" ] && die "--timestamp requires a value"
      ;;
    --file)
      shift
      RESTORE_FILE="${1:-}"
      [ -z "$RESTORE_FILE" ] && die "--file requires a path"
      ;;
    --latest)      RESTORE_LATEST=true ;;
    --list)        LIST_BACKUPS=true ;;
    --db-only)     DB_ONLY=true ;;
    --files-only)  FILES_ONLY=true ;;
    --local)       LOCAL_MODE=true ;;
    --force)       FORCE=true ;;
    --help|-h)     usage ;;
    *) die "Unknown argument: $1. Use --help for usage." ;;
  esac
  shift
done

# ---------------------------------------------------------------------------
# Load .env.nas if present
# ---------------------------------------------------------------------------
if [ -f "$ENV_FILE" ]; then
  set -a
  # shellcheck disable=SC1090
  source "$ENV_FILE"
  set +a
fi

# ---------------------------------------------------------------------------
# Validate
# ---------------------------------------------------------------------------
if [ "$LOCAL_MODE" = false ] && [ -z "$NAS_HOST" ]; then
  die "NAS_HOST is not set. Configure it in .env.nas or use --local."
fi

# Verify connectivity (unless local)
if [ "$LOCAL_MODE" = false ]; then
  if ! ssh $SSH_OPTS "$NAS_USER@$NAS_HOST" "echo ok" >/dev/null 2>&1; then
    die "Cannot connect to $NAS_USER@$NAS_HOST via SSH."
  fi
fi

# ---------------------------------------------------------------------------
# List backups
# ---------------------------------------------------------------------------
if [ "$LIST_BACKUPS" = true ]; then
  step "Available backups"

  echo ""
  echo "  ${BOLD}Daily backups:${RESET}"
  run_on_nas "ls -lh $NAS_BACKUP_PATH/daily/zeny-db-*.sql.gz 2>/dev/null | awk '{print \"    \" \$NF \" (\" \$5 \")\"}'" || echo "    (none)"

  echo ""
  echo "  ${BOLD}Weekly backups:${RESET}"
  run_on_nas "ls -lh $NAS_BACKUP_PATH/weekly/zeny-db-*.sql.gz 2>/dev/null | awk '{print \"    \" \$NF \" (\" \$5 \")\"}'" || echo "    (none)"

  echo ""
  echo "  To restore: ./scripts/restore-nas.sh --timestamp <TIMESTAMP>"
  echo "  Timestamp format: YYYYMMDD_HHMMSS (extracted from filename)"
  echo ""
  exit 0
fi

# ---------------------------------------------------------------------------
# Determine which backup to restore
# ---------------------------------------------------------------------------
step "Locating backup"

if [ "$RESTORE_LATEST" = true ]; then
  # Find the most recent database backup
  RESTORE_FILE=$(run_on_nas "ls -t $NAS_BACKUP_PATH/daily/zeny-db-*.sql.gz $NAS_BACKUP_PATH/weekly/zeny-db-*.sql.gz 2>/dev/null | head -1")
  if [ -z "$RESTORE_FILE" ]; then
    die "No backups found in $NAS_BACKUP_PATH"
  fi
  # Extract timestamp from filename
  RESTORE_TIMESTAMP=$(echo "$RESTORE_FILE" | grep -oP '\d{8}_\d{6}')
  info "Latest backup: $RESTORE_FILE"

elif [ -n "$RESTORE_TIMESTAMP" ]; then
  # Find backup by timestamp
  RESTORE_FILE=$(run_on_nas "ls $NAS_BACKUP_PATH/daily/zeny-db-$RESTORE_TIMESTAMP.sql.gz $NAS_BACKUP_PATH/weekly/zeny-db-$RESTORE_TIMESTAMP.sql.gz 2>/dev/null | head -1")
  if [ -z "$RESTORE_FILE" ]; then
    die "No backup found with timestamp: $RESTORE_TIMESTAMP"
  fi
  info "Found backup: $RESTORE_FILE"

elif [ -n "$RESTORE_FILE" ]; then
  # Verify file exists
  if ! run_on_nas "[ -f '$RESTORE_FILE' ]"; then
    die "Backup file not found: $RESTORE_FILE"
  fi
  RESTORE_TIMESTAMP=$(echo "$RESTORE_FILE" | grep -oP '\d{8}_\d{6}' || echo "unknown")
  info "Using specified file: $RESTORE_FILE"

else
  die "Specify --timestamp, --file, or --latest. Use --list to see available backups."
fi

# Derive related backup files from timestamp
BACKUP_DIR=$(dirname "$RESTORE_FILE")
DB_FILE="$BACKUP_DIR/zeny-db-$RESTORE_TIMESTAMP.sql.gz"
FILES_FILE="$BACKUP_DIR/zeny-files-$RESTORE_TIMESTAMP.tar.gz"
CONFIG_FILE="$BACKUP_DIR/zeny-config-$RESTORE_TIMESTAMP.tar.gz"

# ---------------------------------------------------------------------------
# Confirmation
# ---------------------------------------------------------------------------
if [ "$FORCE" = false ]; then
  echo ""
  echo "${RED}${BOLD}  ⚠ WARNING: This will OVERWRITE current data!${RESET}"
  echo ""
  echo "  Backup timestamp: $RESTORE_TIMESTAMP"
  echo "  Database file:    $DB_FILE"
  [ "$DB_ONLY" = false ] && echo "  Files backup:     $FILES_FILE"
  echo ""
  read -rp "  Are you sure you want to proceed? (yes/no): " CONFIRM
  if [ "$CONFIRM" != "yes" ]; then
    info "Restore cancelled."
    exit 0
  fi
fi

# ---------------------------------------------------------------------------
# Pre-restore backup
# ---------------------------------------------------------------------------
step "Creating pre-restore backup"

PRE_RESTORE_TS="$(date +%Y%m%d_%H%M%S)"
run_on_nas "cd $NAS_DEPLOY_PATH && \
  docker compose -f docker-compose.nas.yml exec -T postgres \
    pg_dump -U \${POSTGRES_USER:-zeny} -d \${POSTGRES_DB:-zeny_prod} --no-owner --no-acl \
  | gzip > $NAS_BACKUP_PATH/daily/zeny-db-prerestore-$PRE_RESTORE_TS.sql.gz" \
  && info "Pre-restore backup created" \
  || warn "Pre-restore backup failed (proceeding anyway)"

# ---------------------------------------------------------------------------
# Restore database
# ---------------------------------------------------------------------------
if [ "$FILES_ONLY" = false ]; then
  step "Restoring PostgreSQL database"

  if ! run_on_nas "[ -f '$DB_FILE' ]"; then
    die "Database backup file not found: $DB_FILE"
  fi

  # Stop public ingress and app services to prevent writes during restore
  run_on_nas "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml stop cloudflared api web" || true

  # Drop and recreate database, then restore
  run_on_nas "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml exec -T postgres \
      psql -U \${POSTGRES_USER:-zeny} -d postgres -c 'DROP DATABASE IF EXISTS \${POSTGRES_DB:-zeny_prod};' && \
    docker compose -f docker-compose.nas.yml exec -T postgres \
      psql -U \${POSTGRES_USER:-zeny} -d postgres -c 'CREATE DATABASE \${POSTGRES_DB:-zeny_prod};' && \
    gunzip -c $DB_FILE | docker compose -f docker-compose.nas.yml exec -T postgres \
      psql -U \${POSTGRES_USER:-zeny} -d \${POSTGRES_DB:-zeny_prod}"

  info "Database restored from $DB_FILE"
fi

# ---------------------------------------------------------------------------
# Restore uploaded files
# ---------------------------------------------------------------------------
if [ "$DB_ONLY" = false ]; then
  step "Restoring uploaded files"

  if run_on_nas "[ -f '$FILES_FILE' ]"; then
    # Restore into the uploads volume
    run_on_nas "docker run --rm \
      -v zeny-nas-uploads:/data \
      -v $FILES_FILE:/backup.tar.gz:ro \
      alpine sh -c 'rm -rf /data/* && tar xzf /backup.tar.gz -C /data'" \
      && info "Files restored from $FILES_FILE" \
      || warn "Files restore failed — volume may not exist yet"
  else
    warn "Files backup not found: $FILES_FILE (skipping)"
  fi
fi

# ---------------------------------------------------------------------------
# Restart services
# ---------------------------------------------------------------------------
step "Restarting services"

run_on_nas "cd $NAS_DEPLOY_PATH && \
  docker compose -f docker-compose.nas.yml up -d"

info "Services restarted"

# ---------------------------------------------------------------------------
# Verify restoration
# ---------------------------------------------------------------------------
step "Verifying restoration"

sleep 10

HEALTH_OK=false
for i in $(seq 1 6); do
  if run_on_nas "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml exec -T api \
      curl -sf http://localhost:4000/health" >/dev/null 2>&1; then
    HEALTH_OK=true
    break
  fi
  warn "Health check attempt $i/6 — waiting..."
  sleep 10
done

if [ "$HEALTH_OK" = true ]; then
  info "Health checks passed — restoration verified"
else
  error "Health checks failed after restoration"
  echo ""
  echo "  The pre-restore backup is available at:"
  echo "    $NAS_BACKUP_PATH/daily/zeny-db-prerestore-$PRE_RESTORE_TS.sql.gz"
  echo ""
  echo "  To revert: ./scripts/restore-nas.sh --file $NAS_BACKUP_PATH/daily/zeny-db-prerestore-$PRE_RESTORE_TS.sql.gz --force"
  echo ""
  exit 1
fi

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
echo "${BOLD}${GREEN}  Restore completed successfully${RESET}"
echo ""
echo "  Restored from: $RESTORE_TIMESTAMP"
echo "  Database:      $([ "$FILES_ONLY" = false ] && echo "restored" || echo "skipped")"
echo "  Files:         $([ "$DB_ONLY" = false ] && echo "restored" || echo "skipped")"
echo "  Pre-restore:   zeny-db-prerestore-$PRE_RESTORE_TS.sql.gz"
echo ""
