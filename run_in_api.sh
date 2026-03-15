#!/usr/bin/env bash
# Helper: run a mix command inside apps/api from the repo root (WSL-safe)
set -e

# Load asdf so the correct Elixir/Erlang versions are used
export ASDF_DIR="$HOME/.asdf"
. "$HOME/.asdf/asdf.sh"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/apps/api"
exec "$@"