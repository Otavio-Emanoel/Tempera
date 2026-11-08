@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🎙️ Script: Download dos Modelos de Voz Offline no Windows
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
set "VOICE_DIR=%ROOT_DIR%\mobile\public\voice"

set "VOSK_JS_URL=https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js"
set "VOSK_MODEL_URL=https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-pt-0.3.tar.gz"

echo ==========================================================
echo  📥 Tempera - Download dos Modelos de Voz Offline
echo ==========================================================
echo Destino: %VOICE_DIR%
echo.

if not exist "%VOICE_DIR%" (
    mkdir "%VOICE_DIR%"
)

:: 1. Download do vosk.js
if exist "%VOICE_DIR%\vosk.js" (
    echo ✅ vosk.js ja existe localmente. Pulando download.
) else (
    echo ⏳ Baixando vosk.js (~5.8 MB)...
    curl -L --fail -o "%VOICE_DIR%\vosk.js" "%VOSK_JS_URL%"
    if %errorlevel% equ 0 (
        echo ✅ vosk.js baixado com sucesso!
    ) else (
        echo ⚠️ Falha ao baixar vosk.js via curl, tentando powershell...
        powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%VOSK_JS_URL%' -OutFile '%VOICE_DIR%\vosk.js'"
    )
)

:: 2. Download do modelo neural em Portugues
if exist "%VOICE_DIR%\vosk-model-small-pt-0.3.tar.gz" (
    echo ✅ vosk-model-small-pt-0.3.tar.gz ja existe localmente. Pulando download.
) else (
    echo ⏳ Baixando modelo neural PT-BR (~32.4 MB)...
    curl -L --fail -o "%VOICE_DIR%\vosk-model-small-pt-0.3.tar.gz" "%VOSK_MODEL_URL%"
    if %errorlevel% equ 0 (
        echo ✅ vosk-model-small-pt-0.3.tar.gz baixado com sucesso!
    ) else (
        echo ⚠️ Falha ao baixar modelo via curl, tentando powershell...
        powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri '%VOSK_MODEL_URL%' -OutFile '%VOICE_DIR%\vosk-model-small-pt-0.3.tar.gz'"
    )
)

echo.
echo ==========================================================
echo 🎉 Modelos de voz prontos em mobile\public\voice\!
echo    O app mobile carregara a voz localmente sem gastar internet.
echo ==========================================================
echo.
pause

