@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🚀 Script Master: Subir Tudo no Windows (Abre as janelas automaticamente)
:: ==============================================================================

set "ROOT_DIR=%~dp0.."
cd /d "%ROOT_DIR%"

echo ==========================================================
echo  🍲 TEMPERA - Inicialização Completa no Windows
echo ==========================================================
echo.

:: 1. Executa setup se faltar .env
if not exist "%ROOT_DIR%\backend\.env" (
    echo ⚠️ Configurações não encontradas. Executando setup inicial...
    call "%ROOT_DIR%\scripts\setup.bat"
)

:: 2. Sobe o Docker
echo [1/3] Subindo banco Firestore e API Fastify no Docker...
docker compose up -d
if %errorlevel% neq 0 (
    echo ❌ Certifique-se de que o Docker Desktop está aberto e funcionando!
    pause
    exit /b 1
)

:: 3. Popula o banco
echo.
echo [2/3] Populando receitas de exemplo...
cd /d "%ROOT_DIR%\backend"
call npm run seed:recipes
cd /d "%ROOT_DIR%"

:: 4. Abre janelas separadas para o Mobile e Frontend
echo.
echo [3/3] Abrindo servidores em novas janelas...
start "Tempera Mobile (Expo)" cmd /k "cd /d "%ROOT_DIR%\mobile" && call npx expo start -c"
start "Tempera Frontend (Next.js)" cmd /k "cd /d "%ROOT_DIR%\frontend" && call npm run dev"

echo.
echo ==========================================================
echo 🎉 TUDO PRONTO E RODANDO!
echo ==========================================================
echo  📱 Mobile:      Janela aberta! Escaneie o QR Code no Expo Go.
echo  💻 Web:         Disponível em http://localhost:3000
echo  🌐 API:         Disponível em http://localhost:3333/api
echo  🔥 Emulador UI: Disponível em http://localhost:4000
echo ==========================================================
echo.
pause

