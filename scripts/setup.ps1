#Requires -Version 5.1
<#
.SYNOPSIS
    Instala as dependências do Nexus Office (frontend e backend).
.DESCRIPTION
    Cria o ambiente virtual Python em backend/.venv, instala os pacotes e
    executa npm install no frontend. Também cria .env a partir de
    .env.example se ainda não existir (sem sobrescrever nada).
#>
param(
    [switch]$SkipFrontend,
    [switch]$SkipBackend
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot

Write-Host '== Nexus Office — setup ==' -ForegroundColor Cyan

if (-not (Test-Path (Join-Path $root '.env'))) {
    Copy-Item (Join-Path $root '.env.example') (Join-Path $root '.env')
    Write-Host '   .env criado a partir de .env.example (sem credenciais).' -ForegroundColor Yellow
}

if (-not $SkipBackend) {
    $backend = Join-Path $root 'backend'
    $venvPython = Join-Path $backend '.venv\Scripts\python.exe'

    if (-not (Test-Path $venvPython)) {
        Write-Host '> Criando ambiente virtual Python...' -ForegroundColor Blue
        python -m venv (Join-Path $backend '.venv')
    }

    Write-Host '> Instalando dependências do backend...' -ForegroundColor Blue
    & $venvPython -m pip install --upgrade pip --quiet
    & $venvPython -m pip install -r (Join-Path $backend 'requirements-dev.txt') --quiet
}

if (-not $SkipFrontend) {
    Write-Host '> Instalando dependências do frontend...' -ForegroundColor Blue
    Push-Location (Join-Path $root 'frontend')
    try {
        # npm.cmd evita bloqueio de ExecutionPolicy do npm.ps1.
        & npm.cmd install
    }
    finally {
        Pop-Location
    }
}

Write-Host 'Concluído.' -ForegroundColor Green
Write-Host 'Para iniciar: .\scripts\dev.ps1'
