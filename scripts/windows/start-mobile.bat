@echo off
chcp 65001 >nul
:: ==============================================================================
:: 📱 Script: Iniciar Servidor Expo Metro do Aplicativo Mobile (Windows)
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

set "ROOT_DIR=%~dp0..\.."
cd /d "%ROOT_DIR%\mobile"

echo ==========================================================
echo  📱 Tempera - Iniciando App Mobile (Windows)
echo ==========================================================

:: Atualiza IP caso tenha trocado de rede Wi-Fi
set "DETECTED_IP=127.0.0.1"
for /f "tokens=4" %%a in ('route print ^| findstr 0.0.0.0.*0.0.0.0') do (
    if not "%%a"=="" set "DETECTED_IP=%%a"
)
(
    echo EXPO_PUBLIC_DATA_SOURCE=api
    echo EXPO_PUBLIC_API_URL=http://%DETECTED_IP%:3333/api
) > "%ROOT_DIR%\mobile\.env"
echo 📡 Backend configurado para o IP: %DETECTED_IP%
echo.
echo 👉 Abra o aplicativo 'Expo Go' no celular e escaneie o QR Code abaixo!
echo.

call npx expo start -c
pause

