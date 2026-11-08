#!/usr/bin/env bash
# ==============================================================================
# 🛠️ Script: Setup Completo do Projeto Tempera (Linux / macOS / WSL)
# Configura arquivos .env com detecção de IP, instala dependências e baixa IA.
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================================="
echo " 🍲 TEMPERA - Setup Completo do Ambiente"
echo "=========================================================="
echo "📁 Diretório: $ROOT_DIR"
echo ""

# 1. Checa dependências essenciais
echo "🔍 [1/6] Verificando Node.js e npm..."
if ! command -v node &> /dev/null; then
  echo "❌ Node.js não encontrado! Instale a versão 20+ do Node.js (https://nodejs.org)."
  exit 1
fi
echo "   ✅ Node.js: $(node -v) | npm: $(npm -v)"

# 2. Detecta o IP da máquina local na rede Wi-Fi/Ethernet
echo ""
echo "🌐 [2/6] Detectando IP da máquina para conexão do aplicativo..."
DETECTED_IP=""
if command -v hostname &> /dev/null; then
  DETECTED_IP=$(hostname -I 2>/dev/null | awk '{print $1}') || true
fi
if [ -z "$DETECTED_IP" ] && command -v ip &> /dev/null; then
  DETECTED_IP=$(ip route get 1.1.1.1 2>/dev/null | awk '{print $7}') || true
fi
if [ -z "$DETECTED_IP" ]; then
  DETECTED_IP="192.168.1.100"
  echo "   ⚠️ Não foi possível detectar o IP automaticamente. Usando padrão: $DETECTED_IP"
else
  echo "   ✅ IP detectado na rede local: $DETECTED_IP"
fi

# 3. Configuração dos arquivos .env
echo ""
echo "⚙️ [3/6] Configurando variáveis de ambiente (.env)..."

# Backend
if [ ! -f "$ROOT_DIR/backend/.env" ]; then
  if [ -f "$ROOT_DIR/backend/.env.example" ]; then
    cp "$ROOT_DIR/backend/.env.example" "$ROOT_DIR/backend/.env"
    echo "   ✅ backend/.env criado a partir do .env.example"
  fi
else
  echo "   ℹ️ backend/.env já existe."
fi

# Frontend
if [ ! -f "$ROOT_DIR/frontend/.env.local" ]; then
  if [ -f "$ROOT_DIR/frontend/.env.example" ]; then
    cp "$ROOT_DIR/frontend/.env.example" "$ROOT_DIR/frontend/.env.local"
    echo "   ✅ frontend/.env.local criado a partir do .env.example"
  else
    echo "NEXT_PUBLIC_API_URL=http://localhost:3333/api" > "$ROOT_DIR/frontend/.env.local"
    echo "   ✅ frontend/.env.local configurado."
  fi
else
  echo "   ℹ️ frontend/.env.local já existe."
fi

# Mobile
cat <<EOF > "$ROOT_DIR/mobile/.env"
EXPO_PUBLIC_DATA_SOURCE=api
EXPO_PUBLIC_API_URL=http://${DETECTED_IP}:3333/api
EOF
echo "   ✅ mobile/.env gerado com a URL: http://${DETECTED_IP}:3333/api"

# 4. Instalação das dependências
echo ""
echo "📦 [4/6] Instalando dependências npm..."

echo "   ⏳ Backend..."
(cd "$ROOT_DIR/backend" && npm install --silent)

echo "   ⏳ Frontend Web..."
(cd "$ROOT_DIR/frontend" && npm install --silent)

echo "   ⏳ Mobile..."
(cd "$ROOT_DIR/mobile" && npm install --silent)
echo "   ✅ Todas as dependências instaladas!"

# 5. Baixar modelos de voz offline
echo ""
echo "🎙️ [5/6] Baixando modelos de voz offline do Mascote..."
bash "$SCRIPT_DIR/download-voice-model.sh"

# 6. Finalização
echo ""
echo "=========================================================="
echo "🎉 Setup do Tempera concluído com sucesso!"
echo "=========================================================="
echo "Próximos passos para rodar o sistema:"
echo " 1. Subir o banco e a API:   ./scripts/linux/start-docker.sh"
echo " 2. Popular o banco:         ./scripts/linux/seed-db.sh"
echo " 3. Iniciar o app mobile:    ./scripts/linux/start-mobile.sh"
echo " 4. Iniciar o frontend web:  ./scripts/linux/start-frontend.sh"
echo ""
echo "Ou simplesmente execute:     ./scripts/linux/start.sh (sobe tudo!)"
echo "=========================================================="

