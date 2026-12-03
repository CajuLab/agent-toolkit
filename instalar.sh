#!/usr/bin/env bash
# Atalho para o instalador em Node (bin/agent-toolkit.mjs), com os mesmos argumentos.
# Uso: bash instalar.sh [claude|codex|ambos] [--simular] | --atualizar | --verificar
# Sem argumentos, abre o assistente (requer as dependências: npx github:RegisJrdev/agent-toolkit).
set -euo pipefail
command -v node >/dev/null || { echo 'Toolkit: Node.js 16 ou superior é necessário para instalar.' >&2; exit 1; }
exec node "$(dirname -- "${BASH_SOURCE[0]}")/bin/agent-toolkit.mjs" "$@"
