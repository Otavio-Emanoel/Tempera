#!/usr/bin/env bash
# ==============================================================================
# 🛑 Script: Parar Todos os Serviços Docker do Tempera
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "=========================================================="
echo " 🛑 Tempera - Parando Serviços Docker"
echo "=========================================================="

cd "$ROOT_DIR"
docker compose down

echo "✅ Containers encerrados com sucesso!"

