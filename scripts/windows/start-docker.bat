@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🐳 Script: Iniciar Backend e Emulador Firebase no Docker (Windows)
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%"

echo ==========================================================
echo  🐳 Tempera - Subindo Containers Docker (Windows)
echo ==========================================================

docker compose up -d
if %errorlevel% neq 0 (
    echo.
    echo ❌ Erro ao subir os containers. Verifique se o Docker Desktop está aberto e rodando!
    pause
    exit /b 1
)

echo.
echo ==========================================================
echo ✅ Serviços Docker operando com sucesso!
echo ==========================================================
echo  🌐 API Fastify:           http://localhost:3333/api
echo  🔥 Firebase Emulator UI:  http://localhost:4000
echo  📦 Firestore Port:        localhost:8080
echo  🔐 Auth Port:             localhost:9099
echo ==========================================================
echo.
echo 💡 Dica: Se o banco estiver vazio, execute: scripts\windows\seed-db.bat
echo.
pause

