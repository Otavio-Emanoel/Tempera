#!/usr/bin/env bash
# ==============================================================================
# 🐳 Script: Instalação Automática do Docker & Docker Compose no Linux
# Suporta: Ubuntu, Debian, Fedora, CentOS, RHEL, Arch Linux
# ==============================================================================

set -e

echo "=========================================================="
echo " 🐳 Tempera - Instalador do Docker & Docker Compose"
echo "=========================================================="
echo ""

if command -v docker &> /dev/null && command -v docker-compose &> /dev/null || docker compose version &> /dev/null; then
  echo "✅ Docker e Docker Compose já estão instalados!"
  docker --version
  docker compose version || docker-compose --version
  exit 0
fi

# Detecta a distribuição
if [ -f /etc/os-release ]; then
  . /etc/os-release
  DISTRO=$ID
else
  DISTRO="unknown"
fi

echo "🔍 Distribuição detectada: $DISTRO"

case "$DISTRO" in
  ubuntu|debian|pop|linuxmint)
    echo "📦 Instalando Docker no Ubuntu/Debian..."
    sudo apt-get update
    sudo apt-get install -y ca-certificates curl gnupg lsb-release
    
    # Adiciona repositório oficial
    sudo mkdir -p /etc/apt/keyrings
    curl -fsSL https://download.docker.com/linux/$DISTRO/gpg | sudo gpg --dearmor -o /etc/apt/keyrings/docker.gpg --yes
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/$DISTRO $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
    
    sudo apt-get update
    sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    ;;

  fedora)
    echo "📦 Instalando Docker no Fedora..."
    sudo dnf -y install dnf-plugins-core
    sudo dnf config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo
    sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
    ;;

  arch|manjaro)
    echo "📦 Instalando Docker no Arch/Manjaro..."
    sudo pacman -Sy --noconfirm docker docker-compose
    ;;

  *)
    echo "⚠️ Distribuição não detectada automaticamente. Usando script oficial get.docker.com..."
    curl -fsSL https://get.docker.com | sh
    ;;
esac

# Inicia e habilita o serviço do Docker
echo "🚀 Iniciando serviço do Docker..."
sudo systemctl enable --now docker || true

# Adiciona o usuário atual ao grupo docker para não precisar usar sudo
CURRENT_USER=$(whoami)
echo "👤 Adicionando usuário '$CURRENT_USER' ao grupo docker..."
sudo usermod -aG docker "$CURRENT_USER" || true

echo ""
echo "=========================================================="
echo "✅ Docker instalado com sucesso!"
echo "⚠️  IMPORTANTE: Faça logoff e login novamente (ou rode 'newgrp docker')"
echo "    para usar o Docker sem 'sudo'."
echo "=========================================================="

