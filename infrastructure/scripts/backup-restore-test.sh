#!/usr/bin/env bash
# ZENY Backup Restoration Test Script
# Requirements: 54.6, 54.7 — Monthly backup restoration testing
#
# This script performs an automated backup restoration test:
# 1. Identifies the latest RDS automated backup
# 2. Restores it to a temporary instance
# 3. Runs data integrity checks
# 4. Cleans up the temporary instance
# 5. Reports results to CloudWatch and SNS
#
# Usage:
#   ./backup-restore-test.sh [--environment production] [--keep-instance]
#
# Prerequisites:
#   - AWS CLI v2 configured with appropriate IAM permissions
#   - psql client available
#   - jq installed
#
# Schedule: Run monthly via AWS Systems Manager or CI/CD pipeline

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
ENVIRONMENT="${ENVIRONMENT:-production}"
PROJECT_NAME="${PROJECT_NAME:-zeny}"
AWS_REGION="${AWS_REGION:-eu-west-1}"
KEEP_INSTANCE="${KEEP_INSTANCE:-false}"
RESTORE_INSTANCE_CLASS="${RESTORE_INSTANCE_CLASS:-db.t3.medium}"
RESTORE_IDENTIFIER="${PROJECT_NAME}-${ENVIRONMENT}-restore-test-$(date +%Y%m%d)"
SECURITY_GROUP_ID="${SECURITY_GROUP_ID:-}"
SUBNET_GROUP="${SUBNET_GROUP:-${PROJECT_NAME}-${ENVIRONMENT}-subnet-group}"
LOG_FILE="/tmp/backup-restore-test-$(date +%Y%m%d-%H%M%S).log"
SNS_TOPIC_ARN="${SNS_TOPIC_ARN:-}"

# Source RDS identifier
SOURCE_DB_IDENTIFIER="${PROJECT_NAME}-${ENVIRONMENT}-primary"

# Integrity check queries
declare -a INTEGRITY_CHECKS=(
  "SELECT COUNT(*) as user_count FROM users;"
  "SELECT COUNT(*) as company_count FROM companies;"
  "SELECT COUNT(*) as event_count FROM events;"
  "SELECT COUNT(*) as ticket_count FROM tickets;"
  "SELECT COUNT(*) as audit_count FROM audit_logs;"
  "SELECT pg_database_size(current_database()) as db_size_bytes;"
)

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
log() {
  local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $1"
  echo "$msg" | tee -a "$LOG_FILE"
}

error() {
  log "ERROR: $1"
  send_notification "FAILED" "$1"
  exit 1
}

send_notification() {
  local status="$1"
  local message="$2"

  if [[ -n "$SNS_TOPIC_ARN" ]]; then
    aws sns publish \
      --topic-arn "$SNS_TOPIC_ARN" \
      --subject "ZENY Backup Restore Test: ${status}" \
      --message "$message" \
      --region "$AWS_REGION" || true
  fi

  # Emit CloudWatch metric
  aws cloudwatch put-metric-data \
    --namespace "ZENY/BackupRestore" \
    --metric-name "RestoreTestResult" \
    --value "$([ "$status" = "PASSED" ] && echo 1 || echo 0)" \
    --unit "Count" \
    --dimensions "Environment=${ENVIRONMENT}" \
    --region "$AWS_REGION" || true
}

cleanup() {
  if [[ "$KEEP_INSTANCE" != "true" ]]; then
    log "Cleaning up restore test instance: ${RESTORE_IDENTIFIER}"
    aws rds delete-db-instance \
      --db-instance-identifier "$RESTORE_IDENTIFIER" \
      --skip-final-snapshot \
      --region "$AWS_REGION" 2>/dev/null || true
  else
    log "Keeping restore test instance: ${RESTORE_IDENTIFIER} (--keep-instance flag set)"
  fi
}

trap cleanup EXIT

# -----------------------------------------------------------------------------
# Parse arguments
# -----------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case $1 in
    --environment)
      ENVIRONMENT="$2"
      shift 2
      ;;
    --keep-instance)
      KEEP_INSTANCE="true"
      shift
      ;;
    --instance-class)
      RESTORE_INSTANCE_CLASS="$2"
      shift 2
      ;;
    *)
      echo "Unknown option: $1"
      exit 1
      ;;
  esac
done

# -----------------------------------------------------------------------------
# Step 1: Find latest automated backup / restore point
# -----------------------------------------------------------------------------
log "=== ZENY Backup Restoration Test ==="
log "Environment: ${ENVIRONMENT}"
log "Source DB: ${SOURCE_DB_IDENTIFIER}"
log "Restore target: ${RESTORE_IDENTIFIER}"
log ""

log "Step 1: Identifying latest restorable time..."

LATEST_RESTORE_TIME=$(aws rds describe-db-instances \
  --db-instance-identifier "$SOURCE_DB_IDENTIFIER" \
  --region "$AWS_REGION" \
  --query 'DBInstances[0].LatestRestorableTime' \
  --output text)

if [[ -z "$LATEST_RESTORE_TIME" || "$LATEST_RESTORE_TIME" == "None" ]]; then
  error "Could not determine latest restorable time for ${SOURCE_DB_IDENTIFIER}"
fi

log "Latest restorable time: ${LATEST_RESTORE_TIME}"

# Use a point 5 minutes before latest to ensure consistency
RESTORE_TIME=$(date -d "${LATEST_RESTORE_TIME} - 5 minutes" --iso-8601=seconds 2>/dev/null || \
  date -v-5M -j -f "%Y-%m-%dT%H:%M:%S" "${LATEST_RESTORE_TIME%%+*}" "+%Y-%m-%dT%H:%M:%S+00:00" 2>/dev/null || \
  echo "$LATEST_RESTORE_TIME")

log "Restoring to point-in-time: ${RESTORE_TIME}"

# -----------------------------------------------------------------------------
# Step 2: Restore to temporary instance
# -----------------------------------------------------------------------------
log ""
log "Step 2: Restoring database to temporary instance..."

RESTORE_CMD="aws rds restore-db-instance-to-point-in-time \
  --source-db-instance-identifier ${SOURCE_DB_IDENTIFIER} \
  --target-db-instance-identifier ${RESTORE_IDENTIFIER} \
  --restore-time ${RESTORE_TIME} \
  --db-instance-class ${RESTORE_INSTANCE_CLASS} \
  --db-subnet-group-name ${SUBNET_GROUP} \
  --no-multi-az \
  --no-publicly-accessible \
  --region ${AWS_REGION}"

if [[ -n "$SECURITY_GROUP_ID" ]]; then
  RESTORE_CMD="${RESTORE_CMD} --vpc-security-group-ids ${SECURITY_GROUP_ID}"
fi

eval "$RESTORE_CMD" || error "Failed to initiate point-in-time restore"

log "Restore initiated. Waiting for instance to become available..."

# Wait for the instance (timeout after 30 minutes)
TIMEOUT=1800
ELAPSED=0
INTERVAL=30

while [[ $ELAPSED -lt $TIMEOUT ]]; do
  STATUS=$(aws rds describe-db-instances \
    --db-instance-identifier "$RESTORE_IDENTIFIER" \
    --region "$AWS_REGION" \
    --query 'DBInstances[0].DBInstanceStatus' \
    --output text 2>/dev/null || echo "unknown")

  if [[ "$STATUS" == "available" ]]; then
    log "Instance is available."
    break
  fi

  log "  Status: ${STATUS} (${ELAPSED}s elapsed)"
  sleep $INTERVAL
  ELAPSED=$((ELAPSED + INTERVAL))
done

if [[ "$STATUS" != "available" ]]; then
  error "Restore instance did not become available within ${TIMEOUT}s (status: ${STATUS})"
fi

# -----------------------------------------------------------------------------
# Step 3: Run data integrity checks
# -----------------------------------------------------------------------------
log ""
log "Step 3: Running data integrity checks..."

# Get the restored instance endpoint
RESTORE_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier "$RESTORE_IDENTIFIER" \
  --region "$AWS_REGION" \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text)

RESTORE_PORT=$(aws rds describe-db-instances \
  --db-instance-identifier "$RESTORE_IDENTIFIER" \
  --region "$AWS_REGION" \
  --query 'DBInstances[0].Endpoint.Port' \
  --output text)

log "Restored instance endpoint: ${RESTORE_ENDPOINT}:${RESTORE_PORT}"

# Get credentials from Secrets Manager
DB_SECRET_ARN=$(aws secretsmanager list-secrets \
  --region "$AWS_REGION" \
  --filters Key=name,Values="${PROJECT_NAME}/${ENVIRONMENT}/database" \
  --query 'SecretList[0].ARN' \
  --output text 2>/dev/null || echo "")

if [[ -n "$DB_SECRET_ARN" && "$DB_SECRET_ARN" != "None" ]]; then
  DB_CREDENTIALS=$(aws secretsmanager get-secret-value \
    --secret-id "$DB_SECRET_ARN" \
    --region "$AWS_REGION" \
    --query 'SecretString' \
    --output text)
  DB_USER=$(echo "$DB_CREDENTIALS" | jq -r '.username')
  DB_PASS=$(echo "$DB_CREDENTIALS" | jq -r '.password')
  DB_NAME=$(echo "$DB_CREDENTIALS" | jq -r '.dbname // "zeny_production"')
else
  log "WARNING: Could not retrieve DB credentials from Secrets Manager."
  log "Set PGUSER, PGPASSWORD, PGDATABASE environment variables manually."
  DB_USER="${PGUSER:-}"
  DB_PASS="${PGPASSWORD:-}"
  DB_NAME="${PGDATABASE:-zeny_production}"
fi

INTEGRITY_PASSED=true
RESULTS=""

export PGPASSWORD="$DB_PASS"

for check in "${INTEGRITY_CHECKS[@]}"; do
  RESULT=$(psql -h "$RESTORE_ENDPOINT" -p "$RESTORE_PORT" \
    -U "$DB_USER" -d "$DB_NAME" \
    -t -A -c "$check" 2>&1) || {
    log "  FAIL: ${check}"
    log "  Error: ${RESULT}"
    INTEGRITY_PASSED=false
    continue
  }
  log "  PASS: ${check} => ${RESULT}"
  RESULTS="${RESULTS}\n${check} => ${RESULT}"
done

# Additional integrity: check for schema consistency
SCHEMA_CHECK=$(psql -h "$RESTORE_ENDPOINT" -p "$RESTORE_PORT" \
  -U "$DB_USER" -d "$DB_NAME" \
  -t -A -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';" 2>&1) || {
  log "  FAIL: Schema table count check"
  INTEGRITY_PASSED=false
}
log "  Schema tables: ${SCHEMA_CHECK}"

# Check migrations are consistent
MIGRATION_CHECK=$(psql -h "$RESTORE_ENDPOINT" -p "$RESTORE_PORT" \
  -U "$DB_USER" -d "$DB_NAME" \
  -t -A -c "SELECT COUNT(*) FROM schema_migrations;" 2>&1) || {
  log "  WARN: Could not check schema_migrations (table may not exist)"
}
log "  Applied migrations: ${MIGRATION_CHECK:-N/A}"

unset PGPASSWORD

# -----------------------------------------------------------------------------
# Step 4: Report results
# -----------------------------------------------------------------------------
log ""
log "=== Test Results ==="

if [[ "$INTEGRITY_PASSED" == "true" ]]; then
  log "STATUS: PASSED"
  log "All integrity checks passed successfully."
  REPORT_MSG="Backup restore test PASSED for ${ENVIRONMENT} on $(date '+%Y-%m-%d').
Restored from: ${SOURCE_DB_IDENTIFIER}
Restore point: ${RESTORE_TIME}
Instance: ${RESTORE_IDENTIFIER}
Results:${RESULTS}"
  send_notification "PASSED" "$REPORT_MSG"
else
  log "STATUS: FAILED"
  log "One or more integrity checks failed. Review log: ${LOG_FILE}"
  REPORT_MSG="Backup restore test FAILED for ${ENVIRONMENT} on $(date '+%Y-%m-%d').
Restored from: ${SOURCE_DB_IDENTIFIER}
Restore point: ${RESTORE_TIME}
Check the log for details."
  send_notification "FAILED" "$REPORT_MSG"
  exit 1
fi

log ""
log "Log saved to: ${LOG_FILE}"
log "=== Test Complete ==="
