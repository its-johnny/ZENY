#!/usr/bin/env bash
# Generate PDF versions of ZENY academic documentation
# Requires: md-to-pdf (npm install -g md-to-pdf)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
DOCS_DIR="$ROOT_DIR/docs"
PDF_DIR="$DOCS_DIR/pdf"
CONFIG_FILE="$DOCS_DIR/.md-to-pdf.config.js"

# Documents to generate
DOCUMENTS=("TFG" "Manual_Tecnico" "Manual_Usuario")

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "=== ZENY Documentation PDF Generator ==="
echo ""

# Check if md-to-pdf is installed
if ! command -v md-to-pdf &> /dev/null; then
  echo -e "${RED}Error: md-to-pdf is not installed.${NC}"
  echo ""
  echo "Install it with:"
  echo "  npm install -g md-to-pdf"
  echo ""
  echo "Or as a dev dependency:"
  echo "  pnpm add -D md-to-pdf"
  exit 1
fi

# Create output directory
mkdir -p "$PDF_DIR"

echo -e "${YELLOW}Output directory:${NC} $PDF_DIR"
echo ""

# Track results
SUCCESS=0
FAILED=0

for DOC in "${DOCUMENTS[@]}"; do
  SOURCE="$DOCS_DIR/${DOC}.md"
  DEST="$PDF_DIR/${DOC}.pdf"

  if [ ! -f "$SOURCE" ]; then
    echo -e "${RED}✗ Skipped ${DOC}.md — file not found${NC}"
    FAILED=$((FAILED + 1))
    continue
  fi

  echo -n "  Generating ${DOC}.pdf... "

  if md-to-pdf "$SOURCE" --dest "$DEST" --config-file "$CONFIG_FILE" 2>/dev/null; then
    echo -e "${GREEN}✓ Done${NC}"
    SUCCESS=$((SUCCESS + 1))
  else
    echo -e "${RED}✗ Failed${NC}"
    FAILED=$((FAILED + 1))
  fi
done

echo ""
echo "=== Results ==="
echo -e "  ${GREEN}Success: ${SUCCESS}${NC}"
if [ "$FAILED" -gt 0 ]; then
  echo -e "  ${RED}Failed:  ${FAILED}${NC}"
fi
echo ""

if [ "$FAILED" -gt 0 ]; then
  exit 1
fi

echo -e "${GREEN}All PDFs generated successfully in docs/pdf/${NC}"
