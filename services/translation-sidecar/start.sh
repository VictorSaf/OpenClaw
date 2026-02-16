#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

VENV_DIR=".venv"
if [ ! -d "$VENV_DIR" ]; then
  echo "Creating virtual environment..."
  python3 -m venv "$VENV_DIR"
  "$VENV_DIR/bin/pip" install -r requirements.txt
fi

PORT="${TRANSLATION_PORT:-18790}"
echo "Starting translation sidecar on port $PORT..."
exec "$VENV_DIR/bin/python" -m uvicorn src.server:app --host 127.0.0.1 --port "$PORT"
