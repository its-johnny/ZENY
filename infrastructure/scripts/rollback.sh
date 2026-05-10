#!/usr/bin/env bash
# ZENY Rollback Script
# Requirements: 51.6 — Ensure quick rollback capability (<15 minutes)
#
# Rolls back Kubernetes deployments to their previous revision and
# verifies health. Designed to complete within 15 minutes.
#
# Usage:
#   ./rollback.sh --all                          # Rollback all services
#   ./rollback.sh --services api,web             # Rollback specific services
#   ./rollback.sh --services api --to-revision 3 # Rollback to specific revision
#   ./rollback.sh --environment staging --verify # Rollback + smoke test
#
# Environment variables:
#   NAMESPACE    — Kubernetes namespace (default: zeny)
#   KUBECONFIG   — Path to kubeconfig (optional)

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
NAMESPACE="${NAMESPACE:-zeny}"
ENVIRONMENT="${ENVIRONMENT:-production}"
SERVICES=""
ALL_SERVICES=false
TO_REVISION=""
VERIFY=false
START_TIME=$(date +%s)
MAX_DURATION=900  # 15 minutes in seconds

DEPLOYMENTS=(
  "zeny-api"
  "zeny-web"
  "zeny-backoffice"
)

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
log() {
  echo "[$(date '+%H:%M:%S')] $1"
}

elapsed_seconds() {
  local now=$(date +%s)
  echo $((now - START_TIME))
}

check_time_budget() {
  local elapsed
  elapsed=$(elapsed_seconds)
  if [[ $elapsed -gt $MAX_DURATION ]]; then
    log "ERROR: Rollback exceeded 15-minute time budget (${elapsed}s)"
    exit 1
  fi
}

# -----------------------------------------------------------------------------
# Parse arguments
# -----------------------------------------------------------------------------
while [[ $# -gt 0 ]]; do
  case $1 in
    --all)
      ALL_SERVICES=true
      shift
      ;;
    --services)
      SERVICES="$2"
      shift 2
      ;;
    --to-revision)
      TO_REVISION="$2"
      shift 2
      ;;
    --environment)
      ENVIRONMENT="$2"
      shift 2
      ;;
    --verify)
      VERIFY=true
      shift
      ;;
    --namespace)
      NAMESPACE="$2"
      shift 2
      ;;
    *)
      echo "Unknown option: $1"
      echo "Usage: $0 --all | --services api,web,backoffice [--to-revision N] [--verify]"
      exit 1
      ;;
  esac
done

# Determine which deployments to rollback
TARGET_DEPLOYMENTS=()

if [[ "$ALL_SERVICES" == "true" ]]; then
  TARGET_DEPLOYMENTS=("${DEPLOYMENTS[@]}")
elif [[ -n "$SERVICES" ]]; then
  IFS=',' read -ra SVC_ARRAY <<< "$SERVICES"
  for svc in "${SVC_ARRAY[@]}"; do
    TARGET_DEPLOYMENTS+=("zeny-${svc}")
  done
else
  echo "ERROR: Specify --all or --services <list>"
  exit 1
fi

# -----------------------------------------------------------------------------
# Rollback Execution
# -----------------------------------------------------------------------------
log "=============================================="
log "  ZENY Rollback"
log "=============================================="
log "Environment: ${ENVIRONMENT}"
log "Namespace:   ${NAMESPACE}"
log "Services:    ${TARGET_DEPLOYMENTS[*]}"
log "Revision:    ${TO_REVISION:-previous}"
log ""

# Step 1: Record current state
log "--- Recording current state ---"
for deploy in "${TARGET_DEPLOYMENTS[@]}"; do
  CURRENT_IMAGE=$(kubectl get deployment "$deploy" -n "$NAMESPACE" \
    -o jsonpath='{.spec.template.spec.containers[0].image}' 2>/dev/null || echo "unknown")
  log "  ${deploy}: ${CURRENT_IMAGE}"
done
log ""

# Step 2: Execute rollback
log "--- Executing rollback ---"
ROLLBACK_PIDS=()

for deploy in "${TARGET_DEPLOYMENTS[@]}"; do
  if [[ -n "$TO_REVISION" ]]; then
    log "  Rolling back ${deploy} to revision ${TO_REVISION}..."
    kubectl rollout undo "deployment/${deploy}" -n "$NAMESPACE" --to-revision="$TO_REVISION" &
  else
    log "  Rolling back ${deploy} to previous version..."
    kubectl rollout undo "deployment/${deploy}" -n "$NAMESPACE" &
  fi
  ROLLBACK_PIDS+=($!)
done

# Wait for all rollback commands to complete
for pid in "${ROLLBACK_PIDS[@]}"; do
  wait "$pid" || {
    log "ERROR: A rollback command failed"
    exit 1
  }
done

check_time_budget
log ""

# Step 3: Wait for rollouts to complete
log "--- Waiting for rollouts ---"
for deploy in "${TARGET_DEPLOYMENTS[@]}"; do
  log "  Waiting for ${deploy}..."
  kubectl rollout status "deployment/${deploy}" -n "$NAMESPACE" --timeout=120s || {
    log "ERROR: Rollout status check failed for ${deploy}"
    exit 1
  }
  check_time_budget
done
log ""

# Step 4: Verify health
log "--- Verifying health ---"
for deploy in "${TARGET_DEPLOYMENTS[@]}"; do
  READY=$(kubectl get deployment "$deploy" -n "$NAMESPACE" \
    -o jsonpath='{.status.readyReplicas}' 2>/dev/null || echo "0")
  DESIRED=$(kubectl get deployment "$deploy" -n "$NAMESPACE" \
    -o jsonpath='{.spec.replicas}' 2>/dev/null || echo "0")

  if [[ "$READY" == "$DESIRED" && "$READY" != "0" ]]; then
    log "  ✓ ${deploy}: ${READY}/${DESIRED} pods ready"
  else
    log "  ✗ ${deploy}: ${READY}/${DESIRED} pods ready — UNHEALTHY"
    exit 1
  fi
done
log ""

# Step 5: Run smoke tests if --verify
if [[ "$VERIFY" == "true" ]]; then
  log "--- Running smoke tests ---"
  check_time_budget

  SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

  if [[ "$ENVIRONMENT" == "staging" ]]; then
    export SMOKE_TEST_URL="https://staging-api.zeny.io"
    export WEB_URL="https://staging.zeny.io"
    export BACKOFFICE_URL="https://staging-backoffice.zeny.io"
  else
    export SMOKE_TEST_URL="https://api.zeny.io"
    export WEB_URL="https://zeny.io"
    export BACKOFFICE_URL="https://backoffice.zeny.io"
  fi

  bash "${SCRIPT_DIR}/smoke-test.sh" || {
    log "ERROR: Smoke tests failed after rollback"
    exit 1
  }
  log ""
fi

# -----------------------------------------------------------------------------
# Results
# -----------------------------------------------------------------------------
ELAPSED=$(elapsed_seconds)
log "=============================================="
log "  Rollback Complete"
log "=============================================="
log "Duration:    ${ELAPSED}s ($((ELAPSED / 60))m $((ELAPSED % 60))s)"
log "Target:      < 900s (15 minutes)"
log "Within SLA:  $([ $ELAPSED -lt $MAX_DURATION ] && echo 'YES' || echo 'NO')"
log ""

# Record new state
log "--- New deployment state ---"
for deploy in "${TARGET_DEPLOYMENTS[@]}"; do
  NEW_IMAGE=$(kubectl get deployment "$deploy" -n "$NAMESPACE" \
    -o jsonpath='{.spec.template.spec.containers[0].image}' 2>/dev/null || echo "unknown")
  log "  ${deploy}: ${NEW_IMAGE}"
done

exit 0
