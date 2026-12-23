#!/usr/bin/env bash
# HunarProof AI - start frontend on http://localhost:5173 (Linux/macOS)
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FRONTEND="$REPO_ROOT/frontend"

cd "$FRONTEND"
if [ ! -d node_modules ]; then
  echo "node_modules not found - running npm install first..."
  npm install
fi

echo "Starting HunarProof AI frontend on http://localhost:5173 (Ctrl+C to stop)"
exec npm run dev
