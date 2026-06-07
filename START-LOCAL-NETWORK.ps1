# ===================================================
# START LOCAL NETWORK - OMS System
# Inicia Backend e Frontend na rede local
# ===================================================

Write-Host "`n╔═══════════════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║     OMS - INICIANDO NA REDE LOCAL                           ║" -ForegroundColor Cyan
Write-Host "╚═══════════════════════════════════════════════════════════════╝`n" -ForegroundColor Cyan

# Detectar IP local
$ipConfig = ipconfig | Select-String "IPv4" | Where-Object { $_ -notmatch "127.0.0.1" -and $_ -notmatch "172.28" } | Select-Object -First 1
$ipAddress = ($ipConfig -split ": ")[1].Trim()

Write-Host "📡 IP Local Detectado: $ipAddress" -ForegroundColor Green
Write-Host "`nAcesse o sistema em:" -ForegroundColor Yellow
Write-Host "  🌐 http://$ipAddress`:5173" -ForegroundColor Cyan
Write-Host "`nAPI (Swagger):" -ForegroundColor Yellow
Write-Host "  📚 http://$ipAddress`:3000/api/v1/docs" -ForegroundColor Cyan

Write-Host "`n====================================================" -ForegroundColor Gray
Write-Host "Iniciando BACKEND..." -ForegroundColor Yellow
Write-Host "====================================================" -ForegroundColor Gray

# Verificar se está na pasta certa
$currentDir = Get-Location
Write-Host "Diretório: $currentDir" -ForegroundColor Gray

# Iniciar Backend
$backendProcess = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/k npm run start:dev" `
    -WorkingDirectory "C:\Users\rphll\OneDrive\Desktop\OS" `
    -NoNewWindow:$false `
    -PassThru

Write-Host "✅ Backend iniciado (PID: $($backendProcess.Id))" -ForegroundColor Green

# Aguardar backend inicializar
Write-Host "`n⏳ Aguardando backend inicializar (5 segundos)..." -ForegroundColor Yellow
Start-Sleep -Seconds 5

Write-Host "`n====================================================" -ForegroundColor Gray
Write-Host "Iniciando FRONTEND..." -ForegroundColor Yellow
Write-Host "====================================================" -ForegroundColor Gray

# Iniciar Frontend
$frontendProcess = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/k npm run dev" `
    -WorkingDirectory "C:\Users\rphll\OneDrive\Desktop\OS\frontend" `
    -NoNewWindow:$false `
    -PassThru

Write-Host "✅ Frontend iniciado (PID: $($frontendProcess.Id))" -ForegroundColor Green

Write-Host "`n╔═══════════════════════════════════════════════════════════════╗" -ForegroundColor Green
Write-Host "║     ✅ SISTEMA INICIADO NA REDE LOCAL                         ║" -ForegroundColor Green
Write-Host "╠═══════════════════════════════════════════════════════════════╣" -ForegroundColor Green
Write-Host "║  Backend:   http://$ipAddress`:3000                            ║" -ForegroundColor Green
Write-Host "║  Frontend:  http://$ipAddress`:5173                            ║" -ForegroundColor Green
Write-Host "║  Swagger:   http://$ipAddress`:3000/api/v1/docs               ║" -ForegroundColor Green
Write-Host "║                                                               ║" -ForegroundColor Green
Write-Host "║  PID Backend:  $($backendProcess.Id)                                   ║" -ForegroundColor Green
Write-Host "║  PID Frontend: $($frontendProcess.Id)                                  ║" -ForegroundColor Green
Write-Host "╚═══════════════════════════════════════════════════════════════╝" -ForegroundColor Green

Write-Host "`n📝 PRÓXIMAS ETAPAS:" -ForegroundColor Yellow
Write-Host "  1. Abra o navegador em: http://$ipAddress`:5173" -ForegroundColor Cyan
Write-Host "  2. Faça login com suas credenciais" -ForegroundColor Cyan
Write-Host "  3. Teste os módulos do sistema" -ForegroundColor Cyan
Write-Host "`n💡 Para parar o sistema, feche as duas janelas de terminal" -ForegroundColor Gray

# Aguardar processos terminarem
$backendProcess.WaitForExit()
$frontendProcess.WaitForExit()
