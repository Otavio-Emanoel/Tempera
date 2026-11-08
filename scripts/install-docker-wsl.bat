@echo off
chcp 65001 >nul
:: ==============================================================================
:: 🐳 Script: Instalação Automática do WSL2 e Docker Desktop no Windows
:: Tempera - Assistente Culinário Acessível
:: ==============================================================================

echo ==========================================================
echo  🐳 Tempera - Instalador do WSL2 e Docker Desktop
echo ==========================================================
echo.

:: Verifica permissões de Administrador
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo ❌ ERRO: Execute este arquivo como ADMINISTRADOR!
    echo    Clique com o botão direito nele e escolha "Executar como Administrador".
    echo.
    pause
    exit /b 1
)

echo [1/3] Verificando e instalando WSL2 (Windows Subsystem for Linux)...
wsl --status >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ WSL já está instalado e ativo no seu sistema!
) else (
    echo ⏳ Instalando WSL2 com distribuição Ubuntu padrão...
    wsl --install --no-launch
    echo ✅ WSL2 instalado! Pode ser necessário reiniciar o computador após o término.
)
echo.

echo [2/3] Verificando se o Docker Desktop está instalado...
docker --version >nul 2>&1
if %errorlevel% equ 0 (
    echo ✅ Docker já está instalado!
    docker --version
    goto :FIM
)

echo ⏳ Docker não encontrado. Tentando instalar via Windows Package Manager (winget)...
winget --version >nul 2>&1
if %errorlevel% equ 0 (
    echo 📦 Instalando Docker Desktop via winget...
    winget install -e --id Docker.DockerDesktop --accept-package-agreements --accept-source-agreements
    if %errorlevel% equ 0 (
        echo ✅ Docker Desktop instalado com sucesso via winget!
        goto :FIM
    )
)

echo.
echo ⚠️  Winget não disponível ou falhou. Baixando instalador oficial do Docker Desktop...
set "DOCKER_INSTALLER=%TEMP%\DockerDesktopInstaller.exe"
powershell -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://desktop.docker.com/win/main/amd64/Docker%20Desktop%20Installer.exe' -OutFile '%DOCKER_INSTALLER%'"

if exist "%DOCKER_INSTALLER%" (
    echo 🚀 Iniciando instalador do Docker Desktop...
    start /wait "" "%DOCKER_INSTALLER%" install --quiet --accept-license
    echo ✅ Instalação do Docker concluída!
) else (
    echo ❌ Falha ao baixar o instalador. Baixe manualmente em:
    echo    https://www.docker.com/products/docker-desktop/
)

:FIM
echo.
echo ==========================================================
echo 🎉 Processo finalizado!
echo ⚠️  DICAS IMPORTANTES:
echo  1. Reinicie seu computador caso tenha instalado o WSL agora.
echo  2. Abra o 'Docker Desktop' no menu Iniciar e aguarde ele iniciar.
echo  3. Nas configurações do Docker Desktop, garanta que a opção
echo     'Use the WSL 2 based engine' está marcada.
echo ==========================================================
echo.
pause

