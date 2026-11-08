#!/usr/bin/env bash
# ==============================================================================
# 💻 Script: Iniciar Frontend Web (Next.js)
# Tempera - Assistente Culinário Acessível
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "=========================================================="
echo " 💻 Tempera - Iniciando Frontend Web (Next.js)"
echo "=========================================================="

cd "$ROOT_DIR/frontend"

echo "🚀 Servidor Next.js iniciando em http://localhost:3000..."
npm run dev

