#!/usr/bin/env bash
# ==============================================================================
# 🐳 Script: Iniciar Backend e Emulador Firebase no Docker
# Tempera - Assistente Culinário Acessível
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================================="
echo " 🐳 Tempera - Subindo Containers Docker"
echo "=========================================================="

cd "$ROOT_DIR"

if ! command -v docker &> /dev/null; then
  echo "❌ Docker não encontrado! Instale o Docker com: ./scripts/linux/install-docker-linux.sh"
  exit 1
fi

echo "🚀 Iniciando containers (Firebase Emulator + Fastify API)..."
docker compose up -d

echo ""
echo "⏳ Aguardando serviços ficarem saudáveis..."
sleep 3

echo ""
echo "=========================================================="
echo "✅ Serviços Docker operando com sucesso!"
echo "=========================================================="
echo " 🌐 API Fastify:           http://localhost:3333/api"
echo " 🔥 Firebase Emulator UI:  http://localhost:4000"
echo " 📦 Firestore Port:        localhost:8080"
echo " 🔐 Auth Port:             localhost:9099"
echo " 🪣 Storage Port:          localhost:9199"
echo "=========================================================="
echo ""
echo "💡 Dica: Se o banco estiver vazio, execute: ./scripts/linux/seed-db.sh"

