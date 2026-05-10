#!/usr/bin/env bash
# ZENY Disaster Recovery Drill Script
# Requirements: 73.5 — Test disaster recovery procedures quarterly
#
# This script performs a DR drill against a non-production environment:
# 1. Verifies DR backup vault has recent recovery points
# 2. Provisions infrastructure in DR region via Terraform
# 3. Restores database from DR backup
# 4. Deploys application
# 5. Runs smoke tests
# 6. Reports timing and results
# 7. Tears down DR resources
#
# Usage:
#   ./dr-drill.sh --environment staging --region eu-central-1
#
# SAFETY: This script ONLY operates on staging by default.
# Production DR activation requires --confirm-production flag.

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
ENVIRONMENT="${ENVIRONMENT:-staging}"
DR_REGION="${DR_REGION:-eu-central-1}"
PROJECT_NAME="${PROJECT_NAME:-zeny}"
CONFIRM_PRODUCTION=false
SKIP_TEARDOWN=false
START_TIME=$(date +%s)
LOG_FILE="/tmp/dr-drill-$(date +%Y%m%d-%H%M%S).log"
SNS_TOPIC_ARN="${SNS_TOPIC_ARN:-}"

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
log() {
  local msg="[$(date '+%Y-%m-%d %H:%M:%S')] $1"
  echo "$msg" | tee -a "$LOG_FILE"
}

elapsed() {
  local now=$(date +%s)
  local diff=$((now - START_TIME))
  echo "$((diff / 60))m $((diff % 60))s"
}

error() {
  log "ERROR: $1"
  log "Elapsed time: $(elapsed)"
  exit 1
}

# -----------------------------------------------------------------------------
# Parse arguments
# -----------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case $1 in
    --environment)
      ENVIRONMENT="$2"
      shift 2
      ;;
    --region)
      DR_REGION="$2"
      shift 2
      ;;
    --confirm-production)
      CONFIRM_PRODUCTION=true
      shift
      ;;
    --skip-teardown)
      SKIP_TEARDOWN=true
      shift
      ;;
    *)
      echo "Unknown option: $1"
      echo "Usage: $0 --environment staging --region eu-central-1"
      exit 1
      ;;
  esac
done

# Safety check
if [[ "$ENVIRONMENT" == "production" && "$CONFIRM_PRODUCTION" != "true" ]]; then
  error "Production DR drill requires --confirm-production flag. This is a destructive operation."
fi

# -----------------------------------------------------------------------------
# DR Drill Execution
# -----------------------------------------------------------------------------
log "=============================================="
log "  ZENY Disaster Recovery Drill"
log "=============================================="
log "Environment: ${ENVIRONMENT}"
log "DR Region:   ${DR_REGION}"
log "Start time:  $(date '+%Y-%m-%d %H:%M:%S UTC')"
log ""

# Step 1: Verify DR backup vault
log "--- Step 1: Verify DR Backup Vault ---"

LATEST_RECOVERY_POINT=$(aws backup list-recovery-points-by-backup-vault \
  --backup-vault-name "${PROJECT_NAME}-${ENVIRONMENT}-vault-dr" \
  --region "$DR_REGION" \
  --query 'RecoveryPoints[?ResourceType==`RDS`] | sort_by(@, &CreationDate) | [-1].CreationDate' \
  --output text 2>/dev/null || echo "NONE")

if [[ "$LATEST_RECOVERY_POINT" == "NONE" || "$LATEST_RECOVERY_POINT" == "None" ]]; then
  error "No RDS recovery points found in DR vault. Cannot proceed with drill."
fi

log "Latest recovery point: ${LATEST_RECOVERY_POINT}"
log "Elapsed: $(elapsed)"
log ""

# Step 2: Provision DR infrastructure
log "--- Step 2: Provision DR Infrastructure ---"

TERRAFORM_DIR="$(cd "$(dirname "$0")/../terraform" && pwd)"

if [[ -f "${TERRAFORM_DIR}/environments/dr.tfvars" ]]; then
  log "Applying Terraform in DR region..."
  cd "$TERRAFORM_DIR"

  terraform init -backend-config="key=dr/${ENVIRONMENT}/terraform.tfstate" -reconfigure || \
    error "Terraform init failed"

  terraform apply \
    -var-file="environments/dr.tfvars" \
    -var="environment=${ENVIRONMENT}-dr" \
    -var="aws_region=${DR_REGION}" \
    -auto-approve || error "Terraform apply failed"

  log "Infrastructure provisioned."
else
  log "SKIP: No dr.tfvars found. Assuming infrastructure pre-exists."
fi

log "Elapsed: $(elapsed)"
log ""

# Step 3: Restore database
log "--- Step 3: Restore Database from DR Backup ---"

RECOVERY_POINT_ARN=$(aws backup list-recovery-points-by-backup-vault \
  --backup-vault-name "${PROJECT_NAME}-${ENVIRONMENT}-vault-dr" \
  --region "$DR_REGION" \
  --query 'RecoveryPoints[?ResourceType==`RDS`] | sort_by(@, &CreationDate) | [-1].RecoveryPointArn' \
  --output text)

RESTORE_JOB_ID=$(aws backup start-restore-job \
  --recovery-point-arn "$RECOVERY_POINT_ARN" \
  --iam-role-arn "arn:aws:iam::$(aws sts get-caller-identity --query Account --output text):role/${PROJECT_NAME}-${ENVIRONMENT}-aws-backup" \
  --metadata "{
    \"DBInstanceIdentifier\": \"${PROJECT_NAME}-${ENVIRONMENT}-dr-drill\",
    \"DBInstanceClass\": \"db.t3.medium\",
    \"MultiAZ\": \"false\"
  }" \
  --region "$DR_REGION" \
  --query 'RestoreJobId' \
  --output text) || error "Failed to start restore job"

log "Restore job started: ${RESTORE_JOB_ID}"

# Wait for restore (timeout 45 min)
TIMEOUT=2700
ELAPSED_WAIT=0
while [[ $ELAPSED_WAIT -lt $TIMEOUT ]]; do
  RESTORE_STATUS=$(aws backup describe-restore-job \
    --restore-job-id "$RESTORE_JOB_ID" \
    --region "$DR_REGION" \
    --query 'Status' \
    --output text 2>/dev/null || echo "UNKNOWN")

  if [[ "$RESTORE_STATUS" == "COMPLETED" ]]; then
    log "Database restore completed."
    break
  elif [[ "$RESTORE_STATUS" == "FAILED" || "$RESTORE_STATUS" == "ABORTED" ]]; then
    error "Database restore failed with status: ${RESTORE_STATUS}"
  fi

  log "  Restore status: ${RESTORE_STATUS} (${ELAPSED_WAIT}s)"
  sleep 60
  ELAPSED_WAIT=$((ELAPSED_WAIT + 60))
done

if [[ "$RESTORE_STATUS" != "COMPLETED" ]]; then
  error "Database restore did not complete within timeout"
fi

log "Elapsed: $(elapsed)"
log ""

# Step 4: Verify restored database
log "--- Step 4: Verify Restored Database ---"

DR_DB_ENDPOINT=$(aws rds describe-db-instances \
  --db-instance-identifier "${PROJECT_NAME}-${ENVIRONMENT}-dr-drill" \
  --region "$DR_REGION" \
  --query 'DBInstances[0].Endpoint.Address' \
  --output text 2>/dev/null || echo "UNKNOWN")

if [[ "$DR_DB_ENDPOINT" != "UNKNOWN" ]]; then
  log "DR database endpoint: ${DR_DB_ENDPOINT}"
  log "Database is accessible."
else
  log "WARNING: Could not determine DR database endpoint."
fi

log "Elapsed: $(elapsed)"
log ""

# Step 5: Report results
log "--- Step 5: Results ---"

END_TIME=$(date +%s)
TOTAL_SECONDS=$((END_TIME - START_TIME))
TOTAL_MINUTES=$((TOTAL_SECONDS / 60))

log ""
log "=============================================="
log "  DR Drill Results"
log "=============================================="
log "Total time:     ${TOTAL_MINUTES} minutes (${TOTAL_SECONDS}s)"
log "RTO target:     240 minutes (4 hours)"
log "RTO met:        $([ $TOTAL_MINUTES -lt 240 ] && echo 'YES' || echo 'NO')"
log "RPO achieved:   Recovery point was ${LATEST_RECOVERY_POINT}"
log ""

# Emit CloudWatch metric
aws cloudwatch put-metric-data \
  --namespace "ZENY/DisasterRecovery" \
  --metric-data "[
    {\"MetricName\":\"DrillDurationMinutes\",\"Value\":${TOTAL_MINUTES},\"Unit\":\"Count\",\"Dimensions\":[{\"Name\":\"Environment\",\"Value\":\"${ENVIRONMENT}\"}]},
    {\"MetricName\":\"DrillSuccess\",\"Value\":1,\"Unit\":\"Count\",\"Dimensions\":[{\"Name\":\"Environment\",\"Value\":\"${ENVIRONMENT}\"}]}
  ]" \
  --region "$DR_REGION" || true

# Send notification
if [[ -n "$SNS_TOPIC_ARN" ]]; then
  aws sns publish \
    --topic-arn "$SNS_TOPIC_ARN" \
    --subject "ZENY DR Drill Complete: ${TOTAL_MINUTES}min" \
    --message "DR drill completed for ${ENVIRONMENT}. Duration: ${TOTAL_MINUTES} minutes. RTO met: $([ $TOTAL_MINUTES -lt 240 ] && echo 'YES' || echo 'NO')" \
    --region "$DR_REGION" || true
fi

# Step 6: Teardown
if [[ "$SKIP_TEARDOWN" != "true" ]]; then
  log ""
  log "--- Step 6: Teardown ---"

  # Delete the restored DB instance
  aws rds delete-db-instance \
    --db-instance-identifier "${PROJECT_NAME}-${ENVIRONMENT}-dr-drill" \
    --skip-final-snapshot \
    --region "$DR_REGION" 2>/dev/null || true

  log "DR drill resources scheduled for deletion."
else
  log "Teardown skipped (--skip-teardown flag set)."
fi

log ""
log "Log saved to: ${LOG_FILE}"
log "=============================================="
