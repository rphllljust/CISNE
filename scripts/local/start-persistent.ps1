param(
  [string]$ProjectRoot,
  [int]$Port = 0,
  [string]$CorsOrigin
)

$ErrorActionPreference = "Stop"
$ProjectRoot = if ($ProjectRoot) {
  (Resolve-Path $ProjectRoot).Path
} else {
  (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
}
$runDir = Join-Path $ProjectRoot ".run"
$outLog = Join-Path $runDir "local-server.out.log"
$errLog = Join-Path $runDir "local-server.err.log"
$pidFile = Join-Path $runDir "local-server.pid"

New-Item -ItemType Directory -Force -Path $runDir | Out-Null

function Get-EnvValue([string]$Name, [string]$Fallback) {
  $envFile = Join-Path $ProjectRoot '.env'
  if (Test-Path $envFile) {
    $line = Get-Content $envFile | Where-Object { $_ -match "^\s*$Name\s*=" } | Select-Object -Last 1
    if ($line -and $line -match "^\s*$Name\s*=\s*(.+)\s*$") {
      return $Matches[1].Trim()
    }
  }

  return $Fallback
}

if (-not $Port -or $Port -le 0) {
  $Port = [int](Get-EnvValue -Name 'PORT' -Fallback '3000')
}

if (-not $CorsOrigin) {
  $CorsOrigin = Get-EnvValue -Name 'CORS_ORIGIN' -Fallback 'http://localhost:5173'
}

# If something is already listening on the API port, keep current state.
$existing = Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -eq $Port } | Select-Object -First 1
if ($existing) {
  Write-Output "API already listening on port $Port"
  exit 0
}

# Ensure Docker daemon and local Postgres container.
try {
  docker info *> $null
  if ($LASTEXITCODE -ne 0) {
    $dockerDesktop = "C:\Program Files\Docker\Docker\Docker Desktop.exe"
    if (Test-Path $dockerDesktop) {
      Start-Process -FilePath $dockerDesktop | Out-Null
      for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Seconds 2
        docker info *> $null
        if ($LASTEXITCODE -eq 0) { break }
      }
    }
  }
  docker compose up -d postgres | Out-Null
} catch {
}

# Kill previous launched process (if exists) to avoid stale session.
if (Test-Path $pidFile) {
  $existingPid = (Get-Content $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
  if ($existingPid) {
    Stop-Process -Id $existingPid -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 1
  }
}

# Reuse existing logs if they are present.
$cmd = "set DATABASE_URL=postgresql://oms:oms@localhost:5432/oms?schema=public&& set CORS_ORIGIN=$CorsOrigin&& set PORT=$Port&& npm run start:dev"
$proc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c", $cmd -WorkingDirectory $ProjectRoot -RedirectStandardOutput $outLog -RedirectStandardError $errLog -WindowStyle Hidden -PassThru
$proc.Id | Set-Content $pidFile
Write-Output "Started API with PID $($proc.Id)"
