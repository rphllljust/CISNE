param(
  [string]$ProjectRoot
)

$ErrorActionPreference = 'Stop'

$ProjectRoot = if ($ProjectRoot) {
  (Resolve-Path $ProjectRoot).Path
} else {
  (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
}

Set-Location $ProjectRoot

Write-Host '=========================================' -ForegroundColor Cyan
Write-Host 'INICIANDO APLICAÇÃO NA REDE LOCAL' -ForegroundColor Green
Write-Host '=========================================' -ForegroundColor Cyan
Write-Host ''

$localIp = (Get-NetIPAddress -AddressFamily IPv4 |
  Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.*' } |
  Select-Object -First 1 -ExpandProperty IPAddress)

if (-not $localIp) {
  $localIp = 'localhost'
}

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

$backendPort = [int](Get-EnvValue -Name 'PORT' -Fallback '3000')
$backendBaseUrl = "http://localhost:$backendPort"
$corsOrigin = "http://localhost:5173,http://$localIp`:5173"

Write-Host "[1/4] IP local detectado: $localIp" -ForegroundColor Blue
Write-Host "[1/4] Porta backend detectada: $backendPort" -ForegroundColor Blue

Write-Host "[2/4] Garantindo PostgreSQL via Docker..." -ForegroundColor Blue
try {
  docker compose up -d postgres | Out-Null
  Write-Host '  PostgreSQL pronto' -ForegroundColor Green
} catch {
  Write-Host '  Não consegui inicializar o PostgreSQL pelo Docker.' -ForegroundColor Red
  Write-Host '  Verifique se o Docker Desktop está aberto e tente novamente.' -ForegroundColor Yellow
  throw
}

Write-Host "[3/4] Aplicando migrations do Prisma..." -ForegroundColor Blue
npm run prisma:generate | Out-Null
npm run prisma:deploy | Out-Null
Write-Host '  Prisma sincronizado' -ForegroundColor Green

Write-Host "[4/4] Iniciando backend e frontend..." -ForegroundColor Blue
& powershell -ExecutionPolicy Bypass -File (Join-Path $ProjectRoot 'scripts\local\start-persistent.ps1') -Port $backendPort -CorsOrigin $corsOrigin | Out-Null
& powershell -ExecutionPolicy Bypass -File (Join-Path $ProjectRoot 'scripts\local\start-frontend-persistent.ps1') -BackendBaseUrl $backendBaseUrl | Out-Null

Start-Sleep -Seconds 4

Write-Host ''
Write-Host '=========================================' -ForegroundColor Green
Write-Host 'SISTEMA PRONTO NA REDE LOCAL' -ForegroundColor Green
Write-Host '=========================================' -ForegroundColor Green
Write-Host ''
Write-Host "Frontend: http://$localIp`:5173" -ForegroundColor Yellow
Write-Host "Backend:  http://$localIp`:$backendPort" -ForegroundColor Yellow
Write-Host "Swagger:  http://$localIp`:$backendPort/api/v1/docs" -ForegroundColor Yellow
Write-Host ''
Write-Host 'Se o acesso externo falhar, libere as portas 3000 e 5173 no firewall do Windows.' -ForegroundColor Cyan
