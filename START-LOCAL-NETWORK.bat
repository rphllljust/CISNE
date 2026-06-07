@echo off
REM ===================================================
REM START LOCAL NETWORK - OMS System
REM Inicia Backend e Frontend na rede local
REM ===================================================

setlocal enabledelayedexpansion

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║     OMS - INICIANDO NA REDE LOCAL                           ║
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

REM Detectar IP local
for /f "tokens=2 delims=:" %%A in ('ipconfig ^| findstr /R "IPv4.*192.168"') do (
    set IP=%%A
    set IP=!IP:~1!
    goto :ipfound
)

:ipfound
echo 📡 IP Local Detectado: %IP%
echo.
echo Acesse o sistema em:
echo   🌐 http://%IP%:5173
echo.
echo API (Swagger):
echo   📚 http://%IP%:3000/api/v1/docs
echo.

echo ====================================================
echo Iniciando BACKEND...
echo ====================================================
cd /d C:\Users\rphll\OneDrive\Desktop\OS
start "OMS Backend" cmd /k npm run start:dev

REM Aguardar backend inicializar
timeout /t 5 /nobreak

echo.
echo ====================================================
echo Iniciando FRONTEND...
echo ====================================================
cd /d C:\Users\rphll\OneDrive\Desktop\OS\frontend
start "OMS Frontend" cmd /k npm run dev

REM Aguardar um pouco para o frontend iniciar
timeout /t 3 /nobreak

echo.
echo ╔═══════════════════════════════════════════════════════════════╗
echo ║     ✅ SISTEMA INICIADO NA REDE LOCAL                         ║
echo ╠═══════════════════════════════════════════════════════════════╣
echo ║  Backend:   http://%IP%:3000
echo ║  Frontend:  http://%IP%:5173
echo ║  Swagger:   http://%IP%:3000/api/v1/docs
echo ╚═══════════════════════════════════════════════════════════════╝
echo.

echo 📝 PRÓXIMAS ETAPAS:
echo   1. Abra o navegador em: http://%IP%:5173
echo   2. Faça login com suas credenciais
echo   3. Teste os módulos do sistema
echo.
echo 💡 Para parar o sistema, feche as duas janelas de terminal
echo.

pause
