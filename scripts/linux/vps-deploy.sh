#!/usr/bin/env bash
# ==============================================================================
# 🚀 Tempera - Script de Deploy e Inicialização na VPS
# ==============================================================================
# 1. Puxa as atualizações do Git (git pull) se houver
# 2. Configura os arquivos .env de produção
# 3. Reconstrói e sobe os containers (docker compose up -d --build)
# 4. Limpa imagens antigas (docker image prune) para economizar disco
# 5. Valida a saúde da API (healthcheck)
# 6. Popula o banco de dados com as 20 receitas de curadoria
# ==============================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

echo "=============================================================================="
echo " 🚀 TEMPERA - Deploy e Inicialização de Produção na VPS"
echo "=============================================================================="
echo ""

# 1. Verifica se o Docker está ativo
if ! command -v docker &> /dev/null; then
  echo "❌ Docker não encontrado! Execute primeiro o setup da VPS:"
  echo "   sudo bash ./scripts/linux/vps-setup-ubuntu.sh"
  exit 1
fi

# 2. Atualizar código do repositório
echo "📥 [1/5] Verificando atualizações do Git..."
if [ -d ".git" ]; then
  git pull origin main || echo "⚠️ Não foi possível rodar git pull. Continuando com o código atual..."
fi

# 3. Configuração de variáveis de ambiente
echo ""
echo "⚙️ [2/5] Verificando arquivos de ambiente (.env)..."
if [ ! -f "backend/.env" ]; then
  if [ -f "backend/.env.example" ]; then
    cp backend/.env.example backend/.env
    echo "   ✅ backend/.env criado a partir do exemplo."
  fi
fi

if [ ! -f "frontend/.env.local" ]; then
  if [ -f "frontend/.env.example" ]; then
    cp frontend/.env.example frontend/.env.local
    echo "   ✅ frontend/.env.local criado a partir do exemplo."
  fi
fi

# 4. Build e inicialização dos containers Docker
echo ""
echo "🐳 [3/5] Construindo e subindo containers Docker..."
docker compose down || true
docker compose up -d --build

# Limpeza de imagens órfãs para poupar espaço em disco na VPS
echo ""
echo "🧹 [4/5] Limpando imagens antigas e não utilizadas do Docker..."
docker image prune -f || true

# 5. Verificação de Saúde e Seed do Banco
echo ""
echo "⏳ [5/5] Aguardando API inicializar e testando conectividade..."
sleep 6

MAX_ATTEMPTS=15
ATTEMPT=1
API_OK=false

while [ $ATTEMPT -le $MAX_ATTEMPTS ]; do
  if curl -s -f http://localhost:3333/api/health > /dev/null 2>&1; then
    API_OK=true
    break
  fi
  echo "   ⏳ Tentativa $ATTEMPT/$MAX_ATTEMPTS: aguardando API responder..."
  sleep 2
  ATTEMPT=$((ATTEMPT + 1))
done

if [ "$API_OK" = true ]; then
  echo "   ✅ API Fastify respondendo com sucesso!"
  
  # Popula o banco caso necessário
  echo ""
  echo "🌱 Executando seed de receitas oficiais no banco..."
  if command -v npm &> /dev/null && [ -d "backend/node_modules" ]; then
    (cd backend && npm run seed:recipes) || true
  else
    # Executa o seed diretamente dentro do container da API
    docker exec tempera-api npm run seed:recipes || true
  fi
else
  echo "⚠️ A API demorou para responder. Verifique os logs com: docker logs tempera-api"
fi

# Detecta o IP público da VPS para exibição
PUBLIC_IP=$(curl -s https://api.ipify.org || hostname -I | awk '{print $1}')

echo ""
echo "=============================================================================="
echo "🎉 DEPLOY CONCLUÍDO COM SUCESSO!"
echo "=============================================================================="
echo "Serviços no ar:"
echo " • API Fastify:           http://${PUBLIC_IP}:3333/api"
echo " • Healthcheck:           http://${PUBLIC_IP}:3333/api/health"
echo " • Documentação Swagger:  http://${PUBLIC_IP}:3333/docs"
echo " • Firebase Emulator UI:  http://${PUBLIC_IP}:4000"
echo ""
echo "Comandos úteis:"
echo " • Diagnóstico da VPS:    bash ./scripts/linux/vps-status.sh"
echo " • Ver logs em tempo real: docker compose logs -f"
echo " • Reiniciar serviços:     docker compose restart"
echo "=============================================================================="

