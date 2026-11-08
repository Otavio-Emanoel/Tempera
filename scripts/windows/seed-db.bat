@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🌱 Script: Popular Banco de Dados do Firestore Emulator (Windows)
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%\backend"

echo ==========================================================
echo  🌱 Tempera - Populando Banco de Dados com Receitas
echo ==========================================================

call npm run seed:recipes

echo.
echo ==========================================================
echo ✅ Banco populado com sucesso!
echo ==========================================================
echo.
pause

