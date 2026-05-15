#!/usr/bin/env bash
# =============================================================================
# ZENY — NAS Backup Script
# Requirement: 51.5
#
# Backs up PostgreSQL database, uploaded files, and environment configuration
# on the NAS. Supports rotation (7 daily, 4 weekly).
#
# Usage:
#   ./scripts/backup-nas.sh              # Run full backup
#   ./scripts/backup-nas.sh --db-only    # Backup database only
#   ./scripts/backup-nas.sh --files-only # Backup uploaded files only
#   ./scripts/backup-nas.sh --rotate     # Only run rotation (no new backup)
#   ./scripts/backup-nas.sh --help       # Show help
#
# Configuration (via .env.nas or environment):
#   NAS_HOST          — NAS SSH hostname or IP
#   NAS_USER          — SSH username (default: admin)
#   NAS_DEPLOY_PATH   — Path on NAS where compose files live
#   NAS_BACKUP_PATH   — Path on NAS for backups (default: /volume1/backups/zeny)
#   BACKUP_RETENTION_DAILY  — Number of daily backups to keep (default: 7)
#   BACKUP_RETENTION_WEEKLY — Number of weekly backups to keep (default: 4)
#
# Cron example (run daily at 3:00 AM on the NAS):
#   0 3 * * * /volume1/docker/zeny/scripts/backup-nas.sh >> /var/log/zeny-backup.log 2>&1
# =============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ENV_FILE="$REPO_ROOT/.env.nas"
TIMESTAMP="$(date +%Y%m%d_%H%M%S)"
DAY_OF_WEEK="$(date +%u)"  # 1=Monday, 7=Sunday

# ---------------------------------------------------------------------------
# Defaults
# ---------------------------------------------------------------------------
NAS_HOST="${NAS_HOST:-}"
NAS_USER="${NAS_USER:-admin}"
NAS_DEPLOY_PATH="${NAS_DEPLOY_PATH:-/volume1/docker/zeny}"
NAS_BACKUP_PATH="${NAS_BACKUP_PATH:-/volume1/backups/zeny}"
BACKUP_RETENTION_DAILY="${BACKUP_RETENTION_DAILY:-7}"
BACKUP_RETENTION_WEEKLY="${BACKUP_RETENTION_WEEKLY:-4}"
SSH_OPTS="-o StrictHostKeyChecking=accept-new -o ConnectTimeout=10"

# Flags
DB_ONLY=false
FILES_ONLY=false
ROTATE_ONLY=false
LOCAL_MODE=false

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
info()  { echo "${GREEN}[✓]${RESET} $(date '+%H:%M:%S') $*"; }
warn()  { echo "${YELLOW}[!]${RESET} $(date '+%H:%M:%S') $*"; }
error() { echo "${RED}[✗]${RESET} $(date '+%H:%M:%S') $*"; }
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

Backup ZENY data on the NAS (PostgreSQL, uploads, config).

Options:
  --db-only         Backup database only
  --files-only      Backup uploaded files only
  --rotate          Only run backup rotation (no new backup)
  --local           Run locally on the NAS (no SSH, for cron use)
  --help, -h        Show this help message

Configuration (via .env.nas or environment):
  NAS_HOST                NAS SSH hostname or IP (required unless --local)
  NAS_USER                SSH username (default: admin)
  NAS_DEPLOY_PATH         Path on NAS for compose files (default: /volume1/docker/zeny)
  NAS_BACKUP_PATH         Path on NAS for backups (default: /volume1/backups/zeny)
  BACKUP_RETENTION_DAILY  Daily backups to keep (default: 7)
  BACKUP_RETENTION_WEEKLY Weekly backups to keep (default: 4)

Backup Structure:
  \$NAS_BACKUP_PATH/
  ├── daily/
  │   ├── zeny-db-20240115_030000.sql.gz
  │   ├── zeny-files-20240115_030000.tar.gz
  │   └── zeny-config-20240115_030000.tar.gz
  └── weekly/
      ├── zeny-db-20240108_030000.sql.gz
      ├── zeny-files-20240108_030000.tar.gz
      └── zeny-config-20240108_030000.tar.gz

Examples:
  # Full backup via SSH
  ./scripts/backup-nas.sh

  # Run directly on NAS (for cron)
  ./scripts/backup-nas.sh --local

  # Database backup only
  ./scripts/backup-nas.sh --db-only
EOF
  exit 0
}

# ---------------------------------------------------------------------------
# Parse arguments
# ---------------------------------------------------------------------------
for arg in "$@"; do
  case "$arg" in
    --db-only)    DB_ONLY=true ;;
    --files-only) FILES_ONLY=true ;;
    --rotate)     ROTATE_ONLY=true ;;
    --local)      LOCAL_MODE=true ;;
    --help|-h)    usage ;;
    *) die "Unknown argument: $arg. Use --help for usage." ;;
  esac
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
step "Validating configuration"

if [ "$LOCAL_MODE" = false ] && [ -z "$NAS_HOST" ]; then
  die "NAS_HOST is not set. Configure it in .env.nas or use --local for on-NAS execution."
fi

info "Backup path: $NAS_BACKUP_PATH"
info "Retention: $BACKUP_RETENTION_DAILY daily, $BACKUP_RETENTION_WEEKLY weekly"

# Verify connectivity (unless local)
if [ "$LOCAL_MODE" = false ]; then
  if ! ssh $SSH_OPTS "$NAS_USER@$NAS_HOST" "echo ok" >/dev/null 2>&1; then
    die "Cannot connect to $NAS_USER@$NAS_HOST via SSH."
  fi
  info "SSH connection verified"
fi

# ---------------------------------------------------------------------------
# Ensure backup directories exist
# ---------------------------------------------------------------------------
run_on_nas "mkdir -p $NAS_BACKUP_PATH/daily $NAS_BACKUP_PATH/weekly"

# ---------------------------------------------------------------------------
# Determine backup type (daily or weekly on Sundays)
# ---------------------------------------------------------------------------
BACKUP_TYPE="daily"
if [ "$DAY_OF_WEEK" = "7" ]; then
  BACKUP_TYPE="weekly"
fi
info "Backup type: $BACKUP_TYPE (day of week: $DAY_OF_WEEK)"

BACKUP_DIR="$NAS_BACKUP_PATH/$BACKUP_TYPE"

# ---------------------------------------------------------------------------
# Rotation only
# ---------------------------------------------------------------------------
if [ "$ROTATE_ONLY" = true ]; then
  step "Running backup rotation"
  # Rotate daily
  run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-db-*.sql.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"
  run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-files-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"
  run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-config-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"
  # Rotate weekly
  run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-db-*.sql.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"
  run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-files-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"
  run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-config-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"
  info "Rotation complete"
  exit 0
fi

# ---------------------------------------------------------------------------
# Database backup
# ---------------------------------------------------------------------------
if [ "$FILES_ONLY" = false ]; then
  step "Backing up PostgreSQL database"

  DB_BACKUP_FILE="zeny-db-$TIMESTAMP.sql.gz"

  run_on_nas "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml exec -T postgres \
      pg_dump -U \${POSTGRES_USER:-zeny} -d \${POSTGRES_DB:-zeny_prod} --no-owner --no-acl \
    | gzip > $BACKUP_DIR/$DB_BACKUP_FILE"

  DB_SIZE=$(run_on_nas "du -h $BACKUP_DIR/$DB_BACKUP_FILE | cut -f1")
  info "Database backup complete: $DB_BACKUP_FILE ($DB_SIZE)"
fi

# ---------------------------------------------------------------------------
# Files backup (uploaded files volume)
# ---------------------------------------------------------------------------
if [ "$DB_ONLY" = false ]; then
  step "Backing up uploaded files"

  FILES_BACKUP_FILE="zeny-files-$TIMESTAMP.tar.gz"

  # Backup the uploads volume data
  run_on_nas "cd $NAS_DEPLOY_PATH && \
    docker compose -f docker-compose.nas.yml exec -T api \
      tar czf - /app/uploads 2>/dev/null \
    > $BACKUP_DIR/$FILES_BACKUP_FILE || \
    docker run --rm \
      -v zeny-nas-uploads:/data:ro \
      alpine tar czf - -C /data . \
    > $BACKUP_DIR/$FILES_BACKUP_FILE" 2>/dev/null || true

  if run_on_nas "[ -s $BACKUP_DIR/$FILES_BACKUP_FILE ]"; then
    FILES_SIZE=$(run_on_nas "du -h $BACKUP_DIR/$FILES_BACKUP_FILE | cut -f1")
    info "Files backup complete: $FILES_BACKUP_FILE ($FILES_SIZE)"
  else
    warn "No uploaded files to backup (volume may be empty)"
    run_on_nas "rm -f $BACKUP_DIR/$FILES_BACKUP_FILE" || true
  fi
fi

# ---------------------------------------------------------------------------
# Configuration backup
# ---------------------------------------------------------------------------
if [ "$DB_ONLY" = false ] && [ "$FILES_ONLY" = false ]; then
  step "Backing up configuration"

  CONFIG_BACKUP_FILE="zeny-config-$TIMESTAMP.tar.gz"

  run_on_nas "cd $NAS_DEPLOY_PATH && \
    tar czf $BACKUP_DIR/$CONFIG_BACKUP_FILE \
      --exclude='src' \
      --exclude='images' \
      .env docker-compose.nas.yml 2>/dev/null || true"

  info "Configuration backup complete: $CONFIG_BACKUP_FILE"
fi

# ---------------------------------------------------------------------------
# Rotation
# ---------------------------------------------------------------------------
step "Rotating old backups"

# Rotate daily backups
run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-db-*.sql.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"
run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-files-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"
run_on_nas "cd $NAS_BACKUP_PATH/daily && ls -t zeny-config-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_DAILY + 1)) | xargs -r rm -f"

# Rotate weekly backups
run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-db-*.sql.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"
run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-files-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"
run_on_nas "cd $NAS_BACKUP_PATH/weekly && ls -t zeny-config-*.tar.gz 2>/dev/null | tail -n +$((BACKUP_RETENTION_WEEKLY + 1)) | xargs -r rm -f"

info "Rotation complete (keeping $BACKUP_RETENTION_DAILY daily, $BACKUP_RETENTION_WEEKLY weekly)"

# ---------------------------------------------------------------------------
# Summary
# ---------------------------------------------------------------------------
echo ""
echo "${BOLD}${GREEN}  Backup completed successfully${RESET}"
echo ""
echo "  Type:      $BACKUP_TYPE"
echo "  Timestamp: $TIMESTAMP"
echo "  Location:  $BACKUP_DIR/"
echo ""
echo "  To restore: ./scripts/restore-nas.sh --timestamp $TIMESTAMP"
echo ""
