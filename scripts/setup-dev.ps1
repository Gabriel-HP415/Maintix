# scripts/setup-dev.ps1 — generate .env from .env.example with random secrets.
# Compatible with Windows PowerShell 5.1+ and PowerShell 7+.
#
# Usage:  powershell -ExecutionPolicy Bypass -File scripts/setup-dev.ps1
# ─────────────────────────────────────────────────────────────────────────────

$ErrorActionPreference = 'Stop'

# Resolve repo root (parent of the scripts directory)
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Root      = Split-Path -Parent $ScriptDir
$EnvFile   = Join-Path $Root '.env'
$Example   = Join-Path $Root '.env.example'

if (-not (Test-Path -LiteralPath $Example)) {
  Write-Host "[setup-dev] .env.example not found at $Example" -ForegroundColor Red
  exit 1
}

if (Test-Path -LiteralPath $EnvFile) {
  Write-Host "[setup-dev] .env already exists -- skipping."
  Write-Host "            Delete .env first if you want to regenerate it."
  exit 0
}

function New-Secret([int]$Bytes = 32) {
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  $buf = New-Object byte[] $Bytes
  $rng.GetBytes($buf)
  [Convert]::ToBase64String($buf)
}

Copy-Item -LiteralPath $Example -Destination $EnvFile -Force

$jwt   = New-Secret 48
$pg    = New-Secret 24
$minio = New-Secret 24
$pgadm = New-Secret 18

$lines = Get-Content -LiteralPath $EnvFile
for ($i = 0; $i -lt $lines.Count; $i++) {
  $line = $lines[$i]
  if ($line -match '^JWT_SECRET=')                       { $lines[$i] = "JWT_SECRET=$jwt" }
  elseif ($line -match '^POSTGRES_PASSWORD=')            { $lines[$i] = "POSTGRES_PASSWORD=$pg" }
  elseif ($line -match '^MINIO_ROOT_PASSWORD=')          { $lines[$i] = "MINIO_ROOT_PASSWORD=$minio" }
  elseif ($line -match '^PGADMIN_DEFAULT_PASSWORD=')     { $lines[$i] = "PGADMIN_DEFAULT_PASSWORD=$pgadm" }
}
$lines | Set-Content -LiteralPath $EnvFile

Write-Host "[setup-dev] Created $EnvFile with random secrets." -ForegroundColor Green
Write-Host "[setup-dev] Run 'docker compose up -d --build' to start the stack."