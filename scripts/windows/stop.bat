@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🛑 Script: Parar Todos os Serviços Docker do Tempera (Windows)
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%"

echo ==========================================================
echo  🛑 Tempera - Parando Serviços Docker
echo ==========================================================

docker compose down

echo.
echo ✅ Containers encerrados com sucesso!
echo.
pause

