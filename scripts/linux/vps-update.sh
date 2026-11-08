#!/usr/bin/env bash
# Atalho para o script de atualização segura do Tempera
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
bash "$DIR/update.sh" "$@"

