#!/usr/bin/env bash
# ==============================================================================
# 🌱 Script: Popular Banco de Dados do Firestore Emulator (Seed de Receitas)
# Tempera - Assistente Culinário Acessível
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "=========================================================="
echo " 🌱 Tempera - Populando Banco de Dados com Receitas"
echo "=========================================================="

cd "$ROOT_DIR/backend"

echo "⏳ Executando seed de receitas oficiais..."
npm run seed:recipes

echo ""
echo "✅ Banco de dados populado com 20 receitas oficiais com sucesso!"

