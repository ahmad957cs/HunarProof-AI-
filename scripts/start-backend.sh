#!/usr/bin/env bash
# HunarProof AI - start backend on http://localhost:5050 (Linux/macOS)
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$REPO_ROOT/backend"

if [ ! -x "$BACKEND/.venv/bin/python" ]; then
  echo "Backend venv not found. Run ./scripts/setup.sh first." >&2
  exit 1
fi

echo "Starting HunarProof AI backend on http://localhost:5050 (Ctrl+C to stop)"
cd "$BACKEND"
exec .venv/bin/python run.py
