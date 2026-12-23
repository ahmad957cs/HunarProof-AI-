# HunarProof AI - run backend (pytest) and frontend (Vitest) tests (Windows PowerShell)
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $RepoRoot "backend"
$Frontend = Join-Path $RepoRoot "frontend"
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    throw "Backend venv not found. Run .\scripts\setup.ps1 first."
}

Write-Host "== Backend tests (pytest) ==" -ForegroundColor Cyan
Push-Location $Backend
try {
    & $VenvPython -m pytest
    if ($LASTEXITCODE -ne 0) { throw "Backend tests failed (exit $LASTEXITCODE)" }
} finally { Pop-Location }

Write-Host "== Frontend tests (npm test) ==" -ForegroundColor Cyan
Push-Location $Frontend
try {
    npm test
    if ($LASTEXITCODE -ne 0) { throw "Frontend tests failed (exit $LASTEXITCODE)" }
    Write-Host "== Frontend build (npm run build) ==" -ForegroundColor Cyan
    npm run build
    if ($LASTEXITCODE -ne 0) { throw "Frontend build failed (exit $LASTEXITCODE)" }
} finally { Pop-Location }

Write-Host "All tests passed." -ForegroundColor Green
