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

Write-Host "[1/4] IP local detectado: $localIp" -ForegroundColor Blue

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
& powershell -ExecutionPolicy Bypass -File (Join-Path $ProjectRoot 'scripts\local\start-persistent.ps1') | Out-Null
& powershell -ExecutionPolicy Bypass -File (Join-Path $ProjectRoot 'scripts\local\start-frontend-persistent.ps1') | Out-Null

Start-Sleep -Seconds 4

Write-Host ''
Write-Host '=========================================' -ForegroundColor Green
Write-Host 'SISTEMA PRONTO NA REDE LOCAL' -ForegroundColor Green
Write-Host '=========================================' -ForegroundColor Green
Write-Host ''
Write-Host "Frontend: http://$localIp`:5173" -ForegroundColor Yellow
Write-Host "Backend:  http://$localIp`:3000" -ForegroundColor Yellow
Write-Host "Swagger:  http://$localIp`:3000/api/v1/docs" -ForegroundColor Yellow
Write-Host ''
Write-Host 'Se o acesso externo falhar, libere as portas 3000 e 5173 no firewall do Windows.' -ForegroundColor Cyan
