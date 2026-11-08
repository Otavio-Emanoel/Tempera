@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🛠️ Script: Setup Completo do Projeto Tempera (Windows)
:: Configura arquivos .env com detecção de IP, instala dependências e baixa IA.
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."

echo ==========================================================
echo  🍲 TEMPERA - Setup Completo do Ambiente (Windows)
echo ==========================================================
echo Diretório: %ROOT_DIR%
echo.

:: 1. Checa dependências essenciais
echo [1/5] Verificando Node.js e npm...
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ Node.js não encontrado! Baixe a versão LTS em https://nodejs.org
    pause
    exit /b 1
)
node -v
npm -v
echo.

:: 2. Detecta o IP local da máquina
echo [2/5] Detectando seu IP local na rede Wi-Fi/Ethernet...
set "DETECTED_IP=127.0.0.1"
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0') do (
    if not "%%a"=="" set "DETECTED_IP=%%a"
)
echo    ✅ IP detectado: %DETECTED_IP%
echo.

:: 3. Configura variáveis de ambiente (.env)
echo [3/5] Configurando arquivos de ambiente (.env)...

if not exist "%ROOT_DIR%\backend\.env" (
    if exist "%ROOT_DIR%\backend\.env.example" (
        copy "%ROOT_DIR%\backend\.env.example" "%ROOT_DIR%\backend\.env" >nul
        echo    ✅ backend\.env criado.
    )
) else (
    echo    ℹ️ backend\.env ja existe.
)

if not exist "%ROOT_DIR%\frontend\.env.local" (
    if exist "%ROOT_DIR%\frontend\.env.example" (
        copy "%ROOT_DIR%\frontend\.env.example" "%ROOT_DIR%\frontend\.env.local" >nul
        echo    ✅ frontend\.env.local criado.
    ) else (
        echo NEXT_PUBLIC_API_URL=http://localhost:3333/api > "%ROOT_DIR%\frontend\.env.local"
        echo    ✅ frontend\.env.local gerado.
    )
) else (
    echo    ℹ️ frontend\.env.local ja existe.
)

:: Mobile .env com o IP detectado
(
    echo EXPO_PUBLIC_DATA_SOURCE=api
    echo EXPO_PUBLIC_API_URL=http://%DETECTED_IP%:3333/api
) > "%ROOT_DIR%\mobile\.env"
echo    ✅ mobile\.env gerado com a URL: http://%DETECTED_IP%:3333/api
echo.

:: 4. Instala dependências npm
echo [4/5] Instalando dependências em todas as pastas (pode levar alguns minutos)...

echo    ⏳ Instalando backend...
cd /d "%ROOT_DIR%\backend"
call npm install

echo    ⏳ Instalando frontend...
cd /d "%ROOT_DIR%\frontend"
call npm install

echo    ⏳ Instalando mobile...
cd /d "%ROOT_DIR%\mobile"
call npm install
cd /d "%ROOT_DIR%"
echo    ✅ Todas as dependências instaladas!
echo.

:: 5. Baixa modelo de voz
echo [5/5] Baixando modelos neurais de voz offline...
call "%~dp0download-voice-model.bat"

echo.
echo ==========================================================
echo 🎉 Setup concluído com sucesso!
echo ==========================================================
echo Agora você pode rodar o sistema facilmente:
echo  - Para subir o banco e API:      scripts\windows\start-docker.bat
echo  - Para popular o banco:          scripts\windows\seed-db.bat
echo  - Para abrir o app no celular:   scripts\windows\start-mobile.bat
echo  - Para abrir o frontend Web:     scripts\windows\start-frontend.bat
echo  - Para subir tudo junto:         scripts\windows\start.bat
echo ==========================================================
echo.
pause

