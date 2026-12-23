#!/usr/bin/env bash
# HunarProof AI - one-time setup (Linux/macOS)
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND="$REPO_ROOT/backend"
FRONTEND="$REPO_ROOT/frontend"

echo "== HunarProof AI setup =="
[ -d "$BACKEND" ] || { echo "backend folder not found at $BACKEND"; exit 1; }
[ -d "$FRONTEND" ] || { echo "frontend folder not found at $FRONTEND"; exit 1; }

if [ ! -x "$BACKEND/.venv/bin/python" ]; then
  echo "Creating Python virtual environment..."
  (cd "$BACKEND" && python3 -m venv .venv)
fi

echo "Installing backend dependencies..."
"$BACKEND/.venv/bin/python" -m pip install --upgrade pip
"$BACKEND/.venv/bin/python" -m pip install -r "$BACKEND/requirements.txt"

echo "Seeding demo data (demo accounts + demo standards)..."
(cd "$BACKEND" && .venv/bin/python -m app.seed)

echo "Installing frontend dependencies..."
(cd "$FRONTEND" && npm install)

echo ""
echo "Setup complete."
echo "Start backend : ./scripts/start-backend.sh   (http://localhost:5050)"
echo "Start frontend: ./scripts/start-frontend.sh  (http://localhost:5173)"
echo "Demo login    : worker@demo.hunarproof.ai / DemoPass123!"
