#!/usr/bin/env bash
# Helper: run a mix command inside apps/api from the repo root (WSL-safe)
set -e

# Load asdf so the correct Elixir/Erlang versions are used
if [ -f "$HOME/.asdf/asdf.sh" ]; then
  export ASDF_DIR="$HOME/.asdf"
  . "$HOME/.asdf/asdf.sh"
elif [ -f "/usr/local/opt/asdf/libexec/asdf.sh" ]; then
  . "/usr/local/opt/asdf/libexec/asdf.sh"
elif [ -f "/opt/asdf-vm/asdf.sh" ]; then
  . "/opt/asdf-vm/asdf.sh"
elif command -v asdf >/dev/null 2>&1; then
  : # asdf already on PATH
else
  echo "Warning: asdf not found — using system Elixir" >&2
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/apps/api"
exec "$@"
