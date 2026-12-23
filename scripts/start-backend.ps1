# HunarProof AI - start backend on http://localhost:5050 (Windows PowerShell)
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Backend = Join-Path $RepoRoot "backend"
$VenvPython = Join-Path $Backend ".venv\Scripts\python.exe"

if (-not (Test-Path $VenvPython)) {
    throw "Backend venv not found. Run .\scripts\setup.ps1 first."
}

Write-Host "Starting HunarProof AI backend on http://localhost:5050 (Ctrl+C to stop)" -ForegroundColor Cyan
Push-Location $Backend
try { & $VenvPython run.py } finally { Pop-Location }
