#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ "${1:-}" == "--web" ]]; then
    shift
    exec python3 "$SCRIPT_DIR/server.py" --open "$@"
fi

exec python3 "$SCRIPT_DIR/desktop_app.py" "$@"
