#!/usr/bin/env bash
# ==============================================================================
# 🔄 Tempera - Script de Atualização Segura com Backup e Restart do Docker
# ==============================================================================
# 1. Cria um snapshot de backup compactado (.tar.gz) dos arquivos .env e configs
# 2. Registra o commit atual para possibilitar rollback em caso de falha
# 3. Mantém apenas os 5 backups mais recentes (rotação de disco na VPS)
# 4. Executa 'git pull origin main' de forma segura
# 5. Reconstrói e reinicia os containers com 'docker compose up -d --build'
# 6. Limpa imagens órfãs (docker image prune)
# 7. Realiza teste de saúde (healthcheck) confirmando que a API voltou online
# ==============================================================================

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

BACKUP_DIR="$ROOT_DIR/backups"
TIMESTAMP="$(date +"%Y%m%d_%H%M%S")"
BACKUP_FILE="$BACKUP_DIR/backup_${TIMESTAMP}.tar.gz"

echo "=============================================================================="
echo " 🔄 TEMPERA - Atualização Automática com Backup Preventivo"
echo "=============================================================================="
echo " Data/Hora: $(date)"
echo " Diretório: $ROOT_DIR"
echo ""

# ------------------------------------------------------------------------------
# 1. BACKUP PREVENTIVO
# ------------------------------------------------------------------------------
echo "📦 [1/4] Realizando Backup Preventivo..."
mkdir -p "$BACKUP_DIR"

CURRENT_COMMIT="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"
CURRENT_BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo "main")"

echo "   📍 Versão atual: Commit [$CURRENT_COMMIT] no branch [$CURRENT_BRANCH]"

# Arquivos a incluir no backup
BACKUP_TARGETS=()

[ -f "backend/.env" ] && BACKUP_TARGETS+=("backend/.env")
[ -f "frontend/.env.local" ] && BACKUP_TARGETS+=("frontend/.env.local")
[ -f "mobile/.env" ] && BACKUP_TARGETS+=("mobile/.env")
[ -f "docker-compose.yml" ] && BACKUP_TARGETS+=("docker-compose.yml")
[ -f "backend/firebase.json" ] && BACKUP_TARGETS+=("backend/firebase.json")
[ -f "backend/firestore.rules" ] && BACKUP_TARGETS+=("backend/firestore.rules")

# Salva metadata da versão atual
echo "commit=$CURRENT_COMMIT" > "$BACKUP_DIR/metadata_${TIMESTAMP}.txt"
echo "branch=$CURRENT_BRANCH" >> "$BACKUP_DIR/metadata_${TIMESTAMP}.txt"
echo "date=$(date -Iseconds)" >> "$BACKUP_DIR/metadata_${TIMESTAMP}.txt"
BACKUP_TARGETS+=("backups/metadata_${TIMESTAMP}.txt")

if [ ${#BACKUP_TARGETS[@]} -gt 0 ]; then
  tar -czf "$BACKUP_FILE" "${BACKUP_TARGETS[@]}" 2>/dev/null || true
  rm -f "$BACKUP_DIR/metadata_${TIMESTAMP}.txt"
  echo "   ✅ Backup salvo com sucesso em:"
  echo "      $BACKUP_FILE ($(du -h "$BACKUP_FILE" | cut -f1))"
else
  echo "   ⚠️ Nenhum arquivo crítico encontrado para backup."
fi

# Rotação de backups antigos (mantém os 5 mais recentes para economizar disco)
OLD_BACKUPS_COUNT=$(ls -1q "$BACKUP_DIR"/backup_*.tar.gz 2>/dev/null | wc -l)
if [ "$OLD_BACKUPS_COUNT" -gt 5 ]; then
  echo "   🧹 Removendo backups antigos (mantendo os 5 mais recentes)..."
  ls -1t "$BACKUP_DIR"/backup_*.tar.gz | tail -n +6 | xargs -r rm -f --
fi

# ------------------------------------------------------------------------------
# 2. GIT PULL (ATUALIZAÇÃO DO CÓDIGO)
# ------------------------------------------------------------------------------
echo ""
echo "📥 [2/4] Puxando atualizações do Git..."

# Se houver alterações locais não commitadas, protege com stash
STASHED=false
if ! git diff-index --quiet HEAD -- 2>/dev/null; then
  echo "   ⚠️ Alterações locais detectadas. Salvando temporariamente com git stash..."
  git stash push -m "temp_stash_before_update_${TIMESTAMP}"
  STASHED=true
fi

# Puxa atualizações
git pull origin "$CURRENT_BRANCH" || {
  echo "❌ Falha ao puxar atualizações do Git!"
  if [ "$STASHED" = true ]; then
    git stash pop || true
  fi
  exit 1
}

NEW_COMMIT="$(git rev-parse --short HEAD)"
echo "   ✅ Código atualizado com sucesso!"
if [ "$CURRENT_COMMIT" = "$NEW_COMMIT" ]; then
  echo "   ℹ️ Repositório já estava no commit mais recente [$NEW_COMMIT]."
else
  echo "   🚀 Atualizado: [$CURRENT_COMMIT] ➔ [$NEW_COMMIT]"
fi

# ------------------------------------------------------------------------------
# 3. RECONSTRUÇÃO E RESTART DO DOCKER
# ------------------------------------------------------------------------------
echo ""
echo "🐳 [3/4] Reconstruindo e reiniciando containers Docker..."

docker compose down || true
docker compose up -d --build

# Limpeza de imagens antigas/órfãs
echo "   🧹 Limpando imagens antigas do Docker..."
docker image prune -f || true

# ------------------------------------------------------------------------------
# 4. HEALTHCHECK & VALIDAÇÃO FINAL
# ------------------------------------------------------------------------------
echo ""
echo "⏳ [4/4] Testando a saúde dos serviços..."
sleep 5

MAX_ATTEMPTS=15
ATTEMPT=1
API_ONLINE=false

while [ $ATTEMPT -le $MAX_ATTEMPTS ]; do
  if curl -s -f http://localhost:3333/api/health > /dev/null 2>&1; then
    API_ONLINE=true
    break
  fi
  echo "   ⏳ Tentativa $ATTEMPT/$MAX_ATTEMPTS: aguardando API responder..."
  sleep 2
  ATTEMPT=$((ATTEMPT + 1))
done

echo ""
echo "=============================================================================="
if [ "$API_ONLINE" = true ]; then
  echo "🎉 SISTEMA ATUALIZADO E OPERANDO COM 100% DE SUCESSO!"
  echo "=============================================================================="
  echo " • Versão Atual:      Commit [$NEW_COMMIT] ($CURRENT_BRANCH)"
  echo " • Backup Criado:     $BACKUP_FILE"
  echo " • API Health:        http://localhost:3333/api/health (200 OK)"
  echo " • Firebase Emulator: http://localhost:4000"
  echo ""
  echo "💡 Se precisar desfazer (rollback para $CURRENT_COMMIT):"
  echo "   git checkout $CURRENT_COMMIT && docker compose up -d --build"
else
  echo "⚠️ ALERTA: A API ainda não respondeu no healthcheck!"
  echo "=============================================================================="
  echo "Verifique os logs com:"
  echo "   docker logs tempera-api"
  echo ""
  echo "Se necessário, você pode restaurar a versão anterior [$CURRENT_COMMIT]:"
  echo "   git checkout $CURRENT_COMMIT && docker compose up -d --build"
fi
echo "=============================================================================="

