#!/usr/bin/env bash
# ==============================================================================
# 🎙️ Script: Download dos Modelos de Voz Offline (Vosk WASM + Kaldi PT-BR)
# Tempera - Assistente Culinário Acessível
# ==============================================================================

set -e

# Diretório raiz do projeto
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VOICE_DIR="$ROOT_DIR/mobile/public/voice"

VOSK_JS_URL="https://cdn.jsdelivr.net/npm/vosk-browser@0.0.8/dist/vosk.js"
VOSK_MODEL_URL="https://ccoreilly.github.io/vosk-browser/models/vosk-model-small-pt-0.3.tar.gz"

echo "=========================================================="
echo " 📥 Tempera - Download dos Modelos de Voz Offline"
echo "=========================================================="
echo "📁 Destino: $VOICE_DIR"
echo ""

mkdir -p "$VOICE_DIR"

# 1. Download do script Vosk WASM
if [ -f "$VOICE_DIR/vosk.js" ]; then
  echo "✅ vosk.js já existe localmente. Pulando download."
else
  echo "⏳ Baixando vosk.js (~5.8 MB)..."
  curl -L --fail --progress-bar -o "$VOICE_DIR/vosk.js" "$VOSK_JS_URL"
  echo "✅ vosk.js baixado com sucesso!"
fi

# 2. Download do modelo acústico neural em Português
if [ -f "$VOICE_DIR/vosk-model-small-pt-0.3.tar.gz" ]; then
  echo "✅ vosk-model-small-pt-0.3.tar.gz já existe localmente. Pulando download."
else
  echo "⏳ Baixando vosk-model-small-pt-0.3.tar.gz (~32.4 MB)..."
  curl -L --fail --progress-bar -o "$VOICE_DIR/vosk-model-small-pt-0.3.tar.gz" "$VOSK_MODEL_URL"
  echo "✅ Modelo neural de voz em Português baixado com sucesso!"
fi

echo ""
echo "🎉 Modelos de voz prontos em mobile/public/voice/!"
echo "   O app mobile carregará o reconhecimento de voz localmente sem gastar internet."

