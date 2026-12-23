# Local Setup — HunarProof AI

Ports: backend **5050**, frontend **5173**. Demo accounts are seeded by
`python -m app.seed` (see README). No API key is required: the default AI
provider is the deterministic local fallback.

## Prerequisites

- Python 3.11+ (`python --version`)
- Node.js 18+ and npm (`node --version`, `npm --version`)
- Git (to clone) and a terminal: PowerShell on Windows, bash/zsh on Linux/macOS
- Optional: VS Code

## Windows 10 + VS Code, step by step (PowerShell)

1. **Install prerequisites** (if needed): Python from python.org — tick
   *"Add python.exe to PATH"* — and Node.js LTS from nodejs.org. Restart
   PowerShell afterwards so PATH updates take effect.
2. **Get the code** and open it:
   ```powershell
   git clone <repository-url> hunarproof-ai
   cd hunarproof-ai
   code .
   ```
3. **Allow local scripts for this session** (PowerShell may block `.ps1` files):
   ```powershell
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   ```
4. **Run setup** (creates `backend\.venv`, installs backend + frontend
   dependencies, seeds demo data):
   ```powershell
   .\scripts\setup.ps1
   ```
5. **Start the backend** in one terminal:
   ```powershell
   .\scripts\start-backend.ps1
   ```
   Wait for it to listen on `http://localhost:5050`. Check
   <http://localhost:5050/api/health> in a browser — expect `{"status":"ok"}`.
6. **Start the frontend** in a second terminal:
   ```powershell
   .\scripts\start-frontend.ps1
   ```
7. **Open the app** at <http://localhost:5173> and sign in, e.g.
   `worker@demo.hunarproof.ai` / `DemoPass123!`.
8. **Stop** either server with `Ctrl+C` in its terminal.

To re-seed demo data later: `.\scripts\seed-demo.ps1`.
To run tests: `.\scripts\run-tests.ps1`.

## Manual setup (any OS)

Backend:

```bash
cd backend
python -m venv .venv
# Windows PowerShell:  .venv\Scripts\Activate.ps1
# Windows cmd:         .venv\Scripts\activate.bat
# Linux/macOS:         source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed     # creates database + demo users/standards (idempotent)
python run.py          # http://localhost:5050
```

Frontend (second terminal):

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Linux/macOS helper scripts mirror the PowerShell ones:
`./scripts/setup.sh`, `./scripts/start-backend.sh`, `./scripts/start-frontend.sh`.

## Environment variables

Defaults work for local demo with no `.env` at all. To customise, copy
`.env.example` to `.env` (backend values) and, for the frontend, put
`VITE_API_BASE_URL=http://localhost:5050` in `frontend/.env`. Key values:
`SECRET_KEY`, `DATABASE_URL`, `PORT=5050`, `CORS_ORIGINS=http://localhost:5173`,
`AI_PROVIDER=deterministic`. Never commit a real `.env`.

## Verifying the setup

1. `http://localhost:5050/api/health` returns `{"status":"ok"}`.
2. `http://localhost:5173` loads and demo login works for all three roles
   (worker / assessor / admin `@demo.hunarproof.ai` / `DemoPass123!`).
3. Backend tests: `cd backend; pytest` (venv active).
   Frontend: `cd frontend; npm test; npm run build`.

## Troubleshooting

| Symptom | Likely cause & fix |
|---|---|
| `python` not recognised (Windows) | Python not on PATH. Reinstall with "Add to PATH", or use the `py` launcher: `py -m venv .venv`. Restart the terminal. |
| `running scripts is disabled` | Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`, then retry. This affects only the current PowerShell window. |
| `Activate.ps1` blocked | Same execution-policy fix as above. |
| Port 5050 or 5173 already in use | Another copy is running, or another app uses the port. Stop it, or find it: Windows `netstat -ano \| findstr :5050`, Linux/macOS `lsof -i :5050`. If you change the backend port, also update `VITE_API_BASE_URL` and `CORS_ORIGINS`. |
| Frontend loads but API calls fail / CORS error | Backend not running, or `VITE_API_BASE_URL` / `CORS_ORIGINS` mismatch. Backend must be on 5050, frontend origin `http://localhost:5173`. Restart Vite after changing `frontend/.env`. |
| Login fails for demo accounts | Seed not run or run against a different database. Run `python -m app.seed` from `backend/` with the venv active (or `.\scripts\seed-demo.ps1`). |
| `ModuleNotFoundError` in backend | Venv not active, or dependencies not installed: activate `backend\.venv`, then `pip install -r requirements.txt`. |
| `npm install` errors | Check Node 18+; delete `frontend\node_modules` and `package-lock.json` only if you intend a clean reinstall, then `npm install` again. |
| Database errors after pulling changes | Demo DB is disposable: stop the backend, delete the local `.db` file, re-run `python -m app.seed`. (Never do this with real data.) |
| Upload rejected (413) | File exceeds `MAX_CONTENT_LENGTH` (default 10 MB). Use a smaller file or raise the limit in `.env`. |
| OCR/STT says "unavailable" | Expected in the default demo: no OCR/STT provider is configured. The system reports this honestly instead of inventing text. See AI_PIPELINE.md. |
