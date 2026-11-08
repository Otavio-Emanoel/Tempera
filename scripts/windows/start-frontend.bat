@echo off
chcp 65001 >nul
:: ==============================================================================
:: 💻 Script: Iniciar Frontend Web (Next.js no Windows)
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%\frontend"

echo ==========================================================
echo  💻 Tempera - Iniciando Frontend Web (Next.js)
echo ==========================================================

echo 🚀 Servidor Next.js iniciando em http://localhost:3000...
call npm run dev
pause

