#!/usr/bin/env bash
# ==============================================================================
# 📱 Script: Iniciar Servidor Expo Metro do Aplicativo Mobile
# Tempera - Assistente Culinário Acessível
# ==============================================================================

set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

echo "=========================================================="
echo " 📱 Tempera - Iniciando App Mobile (Expo Metro)"
echo "=========================================================="

cd "$ROOT_DIR/mobile"

# Atualiza IP no mobile/.env se necessário
DETECTED_IP=""
if command -v hostname &> /dev/null; then
  DETECTED_IP=$(hostname -I 2>/dev/null | awk '{print $1}') || true
fi
if [ -n "$DETECTED_IP" ]; then
  cat <<EOF > "$ROOT_DIR/mobile/.env"
EXPO_PUBLIC_DATA_SOURCE=api
EXPO_PUBLIC_API_URL=http://${DETECTED_IP}:3333/api
EOF
  echo "📡 Conectando ao Backend no IP: $DETECTED_IP"
fi

echo "🚀 Iniciando Metro Bundler..."
echo "👉 Abra o aplicativo 'Expo Go' no seu celular e escaneie o QR Code que vai aparecer abaixo!"
echo ""

npx expo start -c

