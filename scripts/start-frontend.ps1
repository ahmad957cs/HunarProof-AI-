# HunarProof AI - start frontend on http://localhost:5173 (Windows PowerShell)
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
$Frontend = Join-Path $RepoRoot "frontend"

if (-not (Test-Path (Join-Path $Frontend "node_modules"))) {
    Write-Host "node_modules not found - running npm install first..."
    Push-Location $Frontend
    try { npm install } finally { Pop-Location }
}

Write-Host "Starting HunarProof AI frontend on http://localhost:5173 (Ctrl+C to stop)" -ForegroundColor Cyan
Push-Location $Frontend
try { npm run dev } finally { Pop-Location }
