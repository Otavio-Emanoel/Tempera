#!/usr/bin/env bash
# ==============================================================================
# 📊 Tempera - Script de Diagnóstico e Status da VPS
# ==============================================================================
# Verifica a integridade completa da máquina e dos serviços:
# 1. Status do Docker e containers do Tempera
# 2. Uso de Memória RAM e Memória Swap
# 3. Espaço em disco disponível
# 4. Portas abertas e ouvindo (ss/netstat)
# 5. Status do Firewall (UFW)
# 6. Status do Fail2ban e proteção SSH
# 7. Teste de resposta da API
# ==============================================================================

set -e

echo "=============================================================================="
echo " 📊 TEMPERA - Diagnóstico de Saúde da VPS"
echo "=============================================================================="
echo " Data/Hora: $(date)"
echo " Servidor:  $(hostname)"
echo " Kernel:    $(uname -r)"
echo ""

# 1. STATUS DO DOCKER & CONTAINERS
echo "------------------------------------------------------------------------------"
echo "🐳 1. Docker & Containers do Projeto"
echo "------------------------------------------------------------------------------"
if command -v docker &> /dev/null; then
  echo "Docker Engine: $(docker --version)"
  echo ""
  echo "Containers ativos:"
  docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" || true
else
  echo "❌ Docker NÃO está instalado!"
fi
echo ""

# 2. MEMÓRIA RAM & SWAP
echo "------------------------------------------------------------------------------"
echo "💾 2. Memória RAM e Swap"
echo "------------------------------------------------------------------------------"
free -h
echo ""

# 3. ESPAÇO EM DISCO
echo "------------------------------------------------------------------------------"
echo "💿 3. Armazenamento em Disco"
echo "------------------------------------------------------------------------------"
df -h / | awk 'NR==1 || NR==2'
echo ""

# 4. FIREWALL (UFW) & PORTAS
echo "------------------------------------------------------------------------------"
echo "🛡️ 4. Firewall (UFW) e Portas Abertas"
echo "------------------------------------------------------------------------------"
if command -v ufw &> /dev/null; then
  sudo -n ufw status verbose 2>/dev/null || ufw status 2>/dev/null || echo "UFW inativo ou necessita de sudo interativo"
fi
echo ""
echo "Portas escutando (principais do projeto: 80, 443, 3333, 4000):"
if command -v ss &> /dev/null; then
  ss -tulpn | grep -E 'LISTEN' | grep -E ':(80|443|3333|4000|8080|9099|22)\b' || true
fi
echo ""

# 5. FAIL2BAN (PROTEÇÃO SSH)
echo "------------------------------------------------------------------------------"
echo "🔒 5. Segurança SSH (Fail2ban)"
echo "------------------------------------------------------------------------------"
if command -v fail2ban-client &> /dev/null; then
  sudo -n fail2ban-client status sshd 2>/dev/null || fail2ban-client status 2>/dev/null || echo "Fail2ban ativo"
else
  echo "⚠️ Fail2ban não instalado."
fi
echo ""

# 6. AGENDADOR CRON (REBOOT DIÁRIO)
echo "------------------------------------------------------------------------------"
echo "⏰ 6. Agendador Cron"
echo "------------------------------------------------------------------------------"
crontab -l 2>/dev/null || echo "Nenhum cron ativo para o usuário atual."
sudo -n crontab -l 2>/dev/null | grep -E 'shutdown' || true
echo ""

# 7. TESTE DA API LOCAL
echo "------------------------------------------------------------------------------"
echo "⚡ 7. Teste de Conectividade da API"
echo "------------------------------------------------------------------------------"
if curl -s -f http://localhost:3333/api/health > /dev/null 2>&1; then
  echo "✅ API respondendo com sucesso em http://localhost:3333/api/health"
  curl -s http://localhost:3333/api/health
  echo ""
else
  echo "❌ API não respondeu em http://localhost:3333/api/health"
fi

echo ""
echo "=============================================================================="
echo " Diagnóstico finalizado!"
echo "=============================================================================="
