#!/usr/bin/env bash
#
# ZENY Load Test Runner
#
# Usage:
#   ./run.sh smoke              # Quick validation (5 VUs)
#   ./run.sh auth               # Auth scenario only
#   ./run.sh browse             # Event browsing scenario
#   ./run.sh search             # Search scenario
#   ./run.sh full               # Full mixed workload (50k VUs)
#   ./run.sh all                # Run all individual scenarios sequentially
#
# Environment:
#   BASE_URL    - API URL (default: http://localhost:4000)
#   SEARCH_URL  - Meilisearch URL (default: http://localhost:7700)

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RESULTS_DIR="${SCRIPT_DIR}/results"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)

BASE_URL="${BASE_URL:-http://localhost:4000}"
SEARCH_URL="${SEARCH_URL:-http://localhost:7700}"

# Ensure results directory exists
mkdir -p "${RESULTS_DIR}"

run_scenario() {
  local name="$1"
  local script="$2"
  local extra_args="${3:-}"

  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "  Running: ${name}"
  echo "  Target:  ${BASE_URL}"
  echo "  Output:  ${RESULTS_DIR}/${name}-${TIMESTAMP}.json"
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

  k6 run \
    --env BASE_URL="${BASE_URL}" \
    --env SEARCH_URL="${SEARCH_URL}" \
    --out "json=${RESULTS_DIR}/${name}-${TIMESTAMP}.json" \
    ${extra_args} \
    "${SCRIPT_DIR}/scenarios/${script}"

  echo ""
  echo "✓ ${name} complete. Results: ${RESULTS_DIR}/${name}-${TIMESTAMP}.json"
  echo ""
}

case "${1:-help}" in
  smoke)
    run_scenario "smoke-auth" "auth-flow.js" "--iterations 10 --vus 2"
    run_scenario "smoke-browse" "event-browsing.js" "--iterations 10 --vus 2"
    run_scenario "smoke-search" "search.js" "--iterations 10 --vus 2"
    ;;
  auth)
    run_scenario "auth" "auth-flow.js"
    ;;
  browse)
    run_scenario "browse" "event-browsing.js"
    ;;
  search)
    run_scenario "search" "search.js"
    ;;
  full)
    run_scenario "mixed-workload" "mixed-workload.js"
    ;;
  all)
    run_scenario "auth" "auth-flow.js"
    run_scenario "browse" "event-browsing.js"
    run_scenario "search" "search.js"
    echo "Individual scenarios complete. Run './run.sh full' for the 50k mixed workload."
    ;;
  help|*)
    echo "ZENY Load Test Runner"
    echo ""
    echo "Usage: $0 <command>"
    echo ""
    echo "Commands:"
    echo "  smoke   - Quick smoke test (5 VUs, 10 iterations each)"
    echo "  auth    - Authentication flow scenario"
    echo "  browse  - Event browsing scenario"
    echo "  search  - Search scenario"
    echo "  full    - Full mixed workload (ramp to 50k VUs)"
    echo "  all     - Run all individual scenarios"
    echo "  help    - Show this help"
    echo ""
    echo "Environment variables:"
    echo "  BASE_URL    - API URL (default: http://localhost:4000)"
    echo "  SEARCH_URL  - Meilisearch URL (default: http://localhost:7700)"
    ;;
esac
