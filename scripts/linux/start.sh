#!/usr/bin/env bash
# ==============================================================================
# 🚀 Script Master: Subir Tudo no Linux / macOS / WSL
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "=========================================================="
echo " 🍲 TEMPERA - Inicialização Completa do Sistema"
echo "=========================================================="
echo ""

# 1. Checa se o setup já foi executado
if [ ! -f "$ROOT_DIR/backend/.env" ] || [ ! -f "$ROOT_DIR/mobile/.env" ]; then
  echo "⚠️ Configurações não encontradas. Executando setup inicial..."
  bash "$SCRIPT_DIR/setup.sh"
fi

# 2. Sobe o Docker
echo "🐳 [1/3] Subindo banco Firestore e API Fastify..."
bash "$SCRIPT_DIR/start-docker.sh"

# 3. Popula o banco
echo ""
echo "🌱 [2/3] Populando banco de dados com 20 receitas..."
bash "$SCRIPT_DIR/seed-db.sh"

echo ""
echo "=========================================================="
echo "🎉 Backend e Banco de Dados operando 100%!"
echo "=========================================================="
echo ""
echo "Escolha o que deseja iniciar agora:"
echo " 1) Aplicativo Mobile (Expo Metro)"
echo " 2) Frontend Web (Next.js)"
echo " 3) Ambos (em segundo plano)"
echo " 4) Sair (já estou com o backend pronto)"
echo ""
read -p "Digite a opção (1-4): " OPCAO

case "$OPCAO" in
  1)
    bash "$SCRIPT_DIR/start-mobile.sh"
    ;;
  2)
    bash "$SCRIPT_DIR/start-frontend.sh"
    ;;
  3)
    echo "🚀 Iniciando Frontend Web na porta 3000..."
    (cd "$ROOT_DIR/frontend" && npm run dev) &
    echo "🚀 Iniciando Mobile Expo..."
    bash "$SCRIPT_DIR/start-mobile.sh"
    ;;
  *)
    echo "👋 Pronto! Use os scripts individuais quando quiser iniciar o mobile ou web."
    ;;
esac

