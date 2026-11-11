#Requires -Version 5.1
<#
.SYNOPSIS
    Sobe o frontend e o backend do Nexus Office em janelas separadas.
.DESCRIPTION
    Frontend: Vite em http://127.0.0.1:5173
    Backend:  Uvicorn em http://127.0.0.1:8000
    Requer que scripts/setup.ps1 já tenha sido executado.
#>
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$venvPython = Join-Path $root 'backend\.venv\Scripts\python.exe'

if (-not (Test-Path $venvPython)) {
    throw 'Ambiente virtual não encontrado. Execute .\scripts\setup.ps1 primeiro.'
}

Write-Host '== Iniciando Nexus Office ==' -ForegroundColor Cyan

Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location '$root\backend'; & '$venvPython' -m uvicorn app.main:app --reload --port 8000"
)

Start-Process powershell -ArgumentList @(
    '-NoExit',
    '-Command',
    "Set-Location '$root\frontend'; npm.cmd run dev"
)

Write-Host '   Frontend: http://127.0.0.1:5173' -ForegroundColor Green
Write-Host '   Backend:  http://127.0.0.1:8000/api/health' -ForegroundColor Green
