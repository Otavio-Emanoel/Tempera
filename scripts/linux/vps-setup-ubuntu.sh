#!/usr/bin/env bash
# ==============================================================================
# 🚀 Tempera - Script de Preparação e Configuração de VPS (Ubuntu 22.04 / 24.04 LTS)
# ==============================================================================
# Este script prepara uma VPS limpa para hospedar o ecossistema Tempera:
# 1. Atualização completa do sistema operacional (apt update / upgrade)
# 2. Instalação de utilitários essenciais (curl, git, ufw, fail2ban, htop, etc.)
# 3. Criação de Swap de 4GB (evita erro de memória OOM Killed durante builds)
# 4. Instalação oficial do Docker Engine e Docker Compose Plugin
# 5. Configuração de permissões de usuário para o Docker
# 6. Configuração de Firewall (UFW + iptables) liberando portas 22, 80, 443 e 3333
# 7. Proteção anti-ataque de força bruta com Fail2ban no SSH
# 8. Desativação de serviços desnecessários (fwupd, apt-daily) para poupar CPU/RAM
# 9. Configuração de reboot diário preventivo de madrugada (03:33) via cron
# ==============================================================================

set -euo pipefail

# Garante que o debconf não abra telas azuis interativas travando o script
export DEBIAN_FRONTEND=noninteractive

echo "=============================================================================="
echo " 🍲 TEMPERA - Setup e Otimização de VPS Ubuntu"
echo "=============================================================================="
echo ""

# Verifica se está rodando como root ou com sudo
if [ "$EUID" -ne 0 ]; then
  echo "❌ Este script precisa ser executado com permissões de root ou sudo."
  echo "   Execute: sudo bash $0"
  exit 1
fi

REAL_USER="${SUDO_USER:-$USER}"
echo "👤 Usuário do deploy: $REAL_USER"
echo ""

# ------------------------------------------------------------------------------
# 1. ATUALIZAÇÃO DO SISTEMA
# ------------------------------------------------------------------------------
echo "📦 [1/8] Atualizando listas e pacotes do Ubuntu..."
apt-get update -y
apt-get upgrade -y -o Dpkg::Options::="--force-confdef" -o Dpkg::Options::="--force-confold"

# ------------------------------------------------------------------------------
# 2. FERRAMENTAS BÁSICAS DO SISTEMA
# ------------------------------------------------------------------------------
echo ""
echo "🔧 [2/8] Instalando ferramentas essenciais do sistema..."
apt-get install -y \
  git \
  nano \
  curl \
  wget \
  ca-certificates \
  gnupg \
  lsb-release \
  htop \
  ufw \
  fail2ban \
  cron \
  iptables \
  iptables-persistent \
  netfilter-persistent

# ------------------------------------------------------------------------------
# 3. CRIAÇÃO DE MEMÓRIA SWAP (4GB) - PREVENÇÃO CRUCIAL CONTRA OOM
# ------------------------------------------------------------------------------
echo ""
echo "💾 [3/8] Verificando e configurando Memória Swap..."
SWAP_EXISTS=$(swapon --show | wc -l)
if [ "$SWAP_EXISTS" -le 1 ]; then
  echo "   ⏳ Criando arquivo de Swap de 4GB em /swapfile..."
  fallocate -l 4G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=4096
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile

  if ! grep -q '/swapfile' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi

  # Otimiza o comportamento da memória no kernel
  sysctl vm.swappiness=10
  sysctl vm.vfs_cache_pressure=50
  if ! grep -q 'vm.swappiness' /etc/sysctl.conf; then
    echo "vm.swappiness=10" >> /etc/sysctl.conf
    echo "vm.vfs_cache_pressure=50" >> /etc/sysctl.conf
  fi
  echo "   ✅ Swap de 4GB criado e ativado com sucesso!"
else
  echo "   ✅ Swap já configurado no sistema."
fi

# ------------------------------------------------------------------------------
# 4. INSTALAÇÃO DO DOCKER & DOCKER COMPOSE PLUGIN (REPOSITÓRIO OFICIAL)
# ------------------------------------------------------------------------------
echo ""
echo "🐳 [4/8] Instalando Docker Engine & Docker Compose Plugin..."

# Diretório de chaves de assinatura apt
install -m 0755 -d /etc/apt/keyrings

# Chave GPG oficial do Docker
if [ ! -f /etc/apt/keyrings/docker.asc ]; then
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
  chmod a+r /etc/apt/keyrings/docker.asc
fi

# Repositório oficial do Docker para Ubuntu
UBUNTU_CODENAME=$(. /etc/os-release && echo "$VERSION_CODENAME")
ARCH=$(dpkg --print-architecture)
echo \
  "deb [arch=${ARCH} signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  ${UBUNTU_CODENAME} stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null

apt-get update -y
apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin

# Inicia e habilita o serviço do Docker
systemctl enable docker
systemctl start docker

# Permite ao usuário padrão executar docker sem sudo
if [ -n "$REAL_USER" ] && [ "$REAL_USER" != "root" ]; then
  usermod -aG docker "$REAL_USER"
  echo "   ✅ Usuário '$REAL_USER' adicionado ao grupo 'docker'."
fi

# ------------------------------------------------------------------------------
# 5. FIREWALL & SEGURANÇA DE REDE (UFW + IPTABLES)
# ------------------------------------------------------------------------------
echo ""
echo "🛡️ [5/8] Configurando Firewall (UFW & IPTables)..."

# Liberação no iptables
iptables -I INPUT 1 -p tcp --dport 22 -j ACCEPT || true
iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT || true
iptables -I INPUT 1 -p tcp --dport 443 -j ACCEPT || true
iptables -I INPUT 1 -p tcp --dport 3333 -j ACCEPT || true
netfilter-persistent save || true

# Configuração via UFW
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP Web'
ufw allow 443/tcp comment 'HTTPS SSL'
ufw allow 3333/tcp comment 'Fastify API'
ufw allow 4000/tcp comment 'Firebase Emulator UI'
ufw --force enable

echo "   ✅ Portas 22 (SSH), 80 (HTTP), 443 (HTTPS), 3333 (API) e 4000 (UI) liberadas!"

# ------------------------------------------------------------------------------
# 6. FAIL2BAN (PROTEÇÃO ANTI-BRUTE FORCE)
# ------------------------------------------------------------------------------
echo ""
echo "🔒 [6/8] Ativando Fail2ban para proteção de acessos SSH..."
systemctl enable fail2ban
systemctl restart fail2ban
echo "   ✅ Fail2ban ativo e monitorando tentativas maliciosas."

# ------------------------------------------------------------------------------
# 7. OTIMIZAÇÃO DE RECURSOS (DESATIVAR SERVIÇOS PESADOS/DESNECESSÁRIOS)
# ------------------------------------------------------------------------------
echo ""
echo "⚡ [7/8] Otimizando serviços de background do Ubuntu..."

# Desativa verificação de firmware (inútil em VPS de nuvem)
systemctl stop fwupd-refresh.timer 2>/dev/null || true
systemctl disable fwupd-refresh.timer 2>/dev/null || true
systemctl mask fwupd-refresh.service 2>/dev/null || true

# Desativa update automático aleatório do apt no boot para não travar builds
systemctl stop apt-daily.timer 2>/dev/null || true
systemctl disable apt-daily.timer 2>/dev/null || true
systemctl stop apt-daily-upgrade.timer 2>/dev/null || true
systemctl disable apt-daily-upgrade.timer 2>/dev/null || true

echo "   ✅ Timers desnecessários desativados para poupar CPU e disco."

# ------------------------------------------------------------------------------
# 8. CRON & REBOOT DIÁRIO AUTOMÁTICO (03:33 DA MADRUGADA)
# ------------------------------------------------------------------------------
echo ""
echo "⏰ [8/8] Configurando agendador Cron e reboot preventivo..."
systemctl enable cron
systemctl start cron

# Injeta a linha de reboot no crontab do root se ainda não existir
REBOOT_CMD="33 3 * * * /sbin/shutdown -r now"
if ! crontab -l 2>/dev/null | grep -q "/sbin/shutdown -r now"; then
  (crontab -l 2>/dev/null || true; echo "$REBOOT_CMD") | crontab -
  echo "   ✅ Agendamento de reboot diário às 03:33 inserido no crontab."
else
  echo "   ✅ Reboot preventivo já agendado."
fi

echo ""
echo "=============================================================================="
echo "🎉 VPS UBUNTU PREPARADA E OTIMIZADA COM SUCESSO!"
echo "=============================================================================="
echo "Resumo das configurações aplicadas:"
echo " • Docker: $(docker --version)"
echo " • Compose: $(docker compose version)"
echo " • Swap: 4GB ativo"
echo " • Portas Liberadas: 22, 80, 443, 3333, 4000"
echo " • Segurança: Fail2ban + UFW Firewall ativos"
echo " • Manutenção: Reboot preventivo diário às 03:33"
echo ""
echo "👉 Próximo passo para subir o Tempera:"
echo "   sudo bash ./scripts/linux/vps-deploy.sh"
echo "=============================================================================="

