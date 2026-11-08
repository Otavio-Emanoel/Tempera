@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🔄 Tempera - Script de Atualização Segura no Windows
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%"

set "BACKUP_DIR=%ROOT_DIR%\backups"

echo ==========================================================
echo  🔄 TEMPERA - Atualização com Backup Preventivo (Windows)
echo ==========================================================
echo.

:: 1. BACKUP PREVENTIVO
echo [1/3] Criando backup preventivo das configurações...
if not exist "%BACKUP_DIR%" (
    mkdir "%BACKUP_DIR%"
)

for /f "tokens=2 delims==" %%I in ('wmic os get localdatetime /value') do set "DATETIME=%%I"
set "TIMESTAMP=%DATETIME:~0,4%%DATETIME:~4,2%%DATETIME:~6,2%_%DATETIME:~8,2%%DATETIME:~10,2%%DATETIME:~12,2%"
set "CURRENT_BACKUP=%BACKUP_DIR%\backup_%TIMESTAMP%"

mkdir "%CURRENT_BACKUP%" 2>nul
if exist "backend\.env" copy "backend\.env" "%CURRENT_BACKUP%\" >nul
if exist "frontend\.env.local" copy "frontend\.env.local" "%CURRENT_BACKUP%\" >nul
if exist "mobile\.env" copy "mobile\.env" "%CURRENT_BACKUP%\" >nul
if exist "docker-compose.yml" copy "docker-compose.yml" "%CURRENT_BACKUP%\" >nul

echo    ✅ Backup salvo em: backups\backup_%TIMESTAMP%
echo.

:: 2. GIT PULL
echo [2/3] Puxando atualizações do Git (git pull)...
git pull
if %errorlevel% neq 0 (
    echo.
    echo ⚠️ Falha no git pull! Verifique sua conexão ou conflitos.
    pause
    exit /b 1
)
echo    ✅ Código atualizado!
echo.

:: 3. RESTART DO DOCKER
echo [3/3] Reconstruindo e reiniciando os containers Docker...
docker compose down
docker compose up -d --build
if %errorlevel% neq 0 (
    echo.
    echo ❌ Erro ao subir os containers. Verifique se o Docker Desktop está rodando!
    pause
    exit /b 1
)

echo.
echo ==========================================================
echo 🎉 SISTEMA ATUALIZADO COM SUCESSO!
echo ==========================================================
echo  🌐 API Fastify:           http://localhost:3333/api
echo  🔥 Firebase Emulator UI:  http://localhost:4000
echo ==========================================================
echo.
pause

