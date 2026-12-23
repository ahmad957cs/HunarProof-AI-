# HunarProof AI - (re)seed demo data (Windows PowerShell)
# Idempotent: safe to run repeatedly. Creates demo accounts
# (worker/assessor/admin @demo.hunarproof.ai / DemoPass123!) and demo standards.
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $RepoRoot "backend"
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    throw "Backend venv not found. Run .\scripts\setup.ps1 first."
}

Write-Host "Seeding HunarProof AI demo data..." -ForegroundColor Cyan
Push-Location $Backend
try { & $VenvPython -m app.seed } finally { Pop-Location }
Write-Host "Done. Demo login: worker@demo.hunarproof.ai / DemoPass123!" -ForegroundColor Green
