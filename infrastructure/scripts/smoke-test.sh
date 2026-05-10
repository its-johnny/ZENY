#!/usr/bin/env bash
# ZENY Post-Deployment Smoke Test Script
# Requirements: 51.5 — Run smoke tests after staging deployment
#
# Verifies critical endpoints are healthy after deployment.
# Exits non-zero if any check fails, triggering pipeline failure.
#
# Environment variables:
#   SMOKE_TEST_URL   — API base URL (required)
#   WEB_URL          — Web app URL (optional)
#   BACKOFFICE_URL   — Backoffice URL (optional)
#   TIMEOUT          — Request timeout in seconds (default: 10)
#   RETRIES          — Number of retries per check (default: 3)
#   RETRY_DELAY      — Seconds between retries (default: 5)

set -euo pipefail

# -----------------------------------------------------------------------------
# Configuration
# -----------------------------------------------------------------------------
API_URL="${SMOKE_TEST_URL:?SMOKE_TEST_URL is required}"
WEB_URL="${WEB_URL:-}"
BACKOFFICE_URL="${BACKOFFICE_URL:-}"
TIMEOUT="${TIMEOUT:-10}"
RETRIES="${RETRIES:-3}"
RETRY_DELAY="${RETRY_DELAY:-5}"

PASSED=0
FAILED=0
TOTAL=0

# -----------------------------------------------------------------------------
# Helpers
# -----------------------------------------------------------------------------
log() {
  echo "[$(date '+%H:%M:%S')] $1"
}

check_endpoint() {
  local name="$1"
  local url="$2"
  local expected_status="${3:-200}"
  local attempt=0

  TOTAL=$((TOTAL + 1))

  while [[ $attempt -lt $RETRIES ]]; do
    attempt=$((attempt + 1))
    local status
    status=$(curl -s -o /dev/null -w "%{http_code}" --max-time "$TIMEOUT" "$url" 2>/dev/null || echo "000")

    if [[ "$status" == "$expected_status" ]]; then
      log "✓ ${name} — ${url} (${status})"
      PASSED=$((PASSED + 1))
      return 0
    fi

    if [[ $attempt -lt $RETRIES ]]; then
      log "  Retry ${attempt}/${RETRIES} for ${name} (got ${status}, expected ${expected_status})"
      sleep "$RETRY_DELAY"
    fi
  done

  log "✗ ${name} — ${url} (got ${status}, expected ${expected_status})"
  FAILED=$((FAILED + 1))
  return 1
}

check_json_field() {
  local name="$1"
  local url="$2"
  local field="$3"
  local expected="$4"
  local attempt=0

  TOTAL=$((TOTAL + 1))

  while [[ $attempt -lt $RETRIES ]]; do
    attempt=$((attempt + 1))
    local response
    response=$(curl -s --max-time "$TIMEOUT" "$url" 2>/dev/null || echo "{}")
    local value
    value=$(echo "$response" | grep -o "\"${field}\":[^,}]*" | head -1 | cut -d: -f2 | tr -d ' "' || echo "")

    if [[ "$value" == "$expected" ]]; then
      log "✓ ${name} — ${field}=${value}"
      PASSED=$((PASSED + 1))
      return 0
    fi

    if [[ $attempt -lt $RETRIES ]]; then
      log "  Retry ${attempt}/${RETRIES} for ${name} (got ${field}=${value})"
      sleep "$RETRY_DELAY"
    fi
  done

  log "✗ ${name} — expected ${field}=${expected}, got ${value}"
  FAILED=$((FAILED + 1))
  return 1
}

# -----------------------------------------------------------------------------
# Smoke Tests
# -----------------------------------------------------------------------------
log "=============================================="
log "  ZENY Smoke Tests"
log "=============================================="
log "API:        ${API_URL}"
log "Web:        ${WEB_URL:-not configured}"
log "Backoffice: ${BACKOFFICE_URL:-not configured}"
log ""

# --- API Health ---
log "--- API Health Checks ---"
check_endpoint "API health" "${API_URL}/health" || true
check_json_field "API health status" "${API_URL}/health" "status" "ok" || true

# --- API Core Endpoints ---
log ""
log "--- API Core Endpoints ---"
check_endpoint "GraphQL endpoint" "${API_URL}/graphql" "400" || true
check_endpoint "API docs/info" "${API_URL}/api/info" || true

# --- Database Connectivity ---
log ""
log "--- Database Connectivity ---"
check_json_field "DB connected" "${API_URL}/health" "database" "connected" || true

# --- Web App ---
if [[ -n "$WEB_URL" ]]; then
  log ""
  log "--- Web App ---"
  check_endpoint "Web homepage" "${WEB_URL}" || true
  check_endpoint "Web assets" "${WEB_URL}/_next/static" "200" || true
fi

# --- Backoffice ---
if [[ -n "$BACKOFFICE_URL" ]]; then
  log ""
  log "--- Backoffice ---"
  check_endpoint "Backoffice homepage" "${BACKOFFICE_URL}" || true
fi

# -----------------------------------------------------------------------------
# Results
# -----------------------------------------------------------------------------
log ""
log "=============================================="
log "  Results: ${PASSED}/${TOTAL} passed, ${FAILED} failed"
log "=============================================="

if [[ $FAILED -gt 0 ]]; then
  log ""
  log "SMOKE TESTS FAILED — deployment may be unhealthy"
  exit 1
fi

log ""
log "All smoke tests passed."
exit 0
