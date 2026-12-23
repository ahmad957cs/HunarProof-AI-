# HunarProof AI - one-time setup (Windows PowerShell)
# Creates backend venv, installs backend + frontend dependencies, seeds demo data.
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $RepoRoot "backend"
$Frontend = Join-Path $RepoRoot "frontend"

Write-Host "== HunarProof AI setup ==" -ForegroundColor Cyan

if (-not (Test-Path $Backend)) { throw "backend folder not found at $Backend" }
if (-not (Test-Path $Frontend)) { throw "frontend folder not found at $Frontend" }

# --- Backend venv ---
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Host "Creating Python virtual environment..."
    Push-Location $Backend
    try { python -m venv .venv } finally { Pop-Location }
}
if (-not (Test-Path $VenvPython)) { throw "venv creation failed. Is Python 3.11+ installed and on PATH?" }

Write-Host "Installing backend dependencies..."
& $VenvPython -m pip install --upgrade pip
& $VenvPython -m pip install -r (Join-Path $Backend "requirements.txt")

Write-Host "Seeding demo data (demo accounts + demo standards)..."
Push-Location $Backend
try { & $VenvPython -m app.seed } finally { Pop-Location }

# --- Frontend deps ---
Write-Host "Installing frontend dependencies..."
Push-Location $Frontend
try { npm install } finally { Pop-Location }

Write-Host ""
Write-Host "Setup complete." -ForegroundColor Green
Write-Host "Start backend : .\scripts\start-backend.ps1   (http://localhost:5050)"
Write-Host "Start frontend: .\scripts\start-frontend.ps1  (http://localhost:5173)"
Write-Host "Demo login    : worker@demo.hunarproof.ai / DemoPass123!"
