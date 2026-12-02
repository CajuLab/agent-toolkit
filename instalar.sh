#!/usr/bin/env bash
# Gera, a partir das fontes neutras (AGENTS.md, skills/, agentes/), os arquivos
# no formato de cada agente de código. Os arquivos gerados ficam fora do Git.
#
# Uso: bash instalar.sh [claude|codex|ambos]   (sem argumento, pergunta)
#      bash instalar.sh --atualizar             (regera o que já está instalado)
set -euo pipefail
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
cd "$repo"
marcador=.toolkit-instalado
context7_url=https://mcp.context7.com/mcp

escolha=${1:-}
if [[ "$escolha" == --atualizar ]]; then
  [[ -f "$marcador" ]] || { echo 'Toolkit: nada instalado; rode bash instalar.sh.' >&2; exit 0; }
  escolha=$(<"$marcador")
elif [[ -z "$escolha" ]]; then
  echo 'Instalar o toolkit para:'
  echo '  1) Claude Code'
  echo '  2) Codex'
  echo '  3) Ambos'
  read -rp 'Opção [3]: ' op
  case "${op:-3}" in 1) escolha=claude ;; 2) escolha=codex ;; 3) escolha=ambos ;; *) echo 'Opção inválida.' >&2; exit 1 ;; esac
fi
case "$escolha" in claude|codex|ambos) ;; *) echo "Uso: bash instalar.sh [claude|codex|ambos|--atualizar]" >&2; exit 1 ;; esac
[[ "$repo" != *"'"* ]] || { echo 'O caminho do toolkit não pode conter aspas simples.' >&2; exit 1; }

# Remove somente o que este script gera, para a troca de escolha não deixar sobras.
rm -f .claude/settings.json .claude/agents/revisor.md .mcp.json .codex/config.toml .codex/agents/revisor.toml
rm -f .claude/skills/publicar-tarefa .agents/skills/publicar-tarefa
rmdir .claude/agents .claude/skills .codex/agents .codex .agents/skills .agents 2>/dev/null || true

# Liga cada skill de skills/ na pasta de skills do agente.
ligar_skills() {
  mkdir -p "$1"
  for s in skills/*/; do
    s=${s%/}
    ln -sfn "$(realpath --relative-to="$1" "$s")" "$1/${s##*/}"
  done
}

instalar_claude() {
  mkdir -p .claude/agents
  cat > .claude/settings.json <<'EOF'
{
  "hooks": {
    "SessionStart": [
      {
        "matcher": "startup|resume|clear",
        "hooks": [
          {
            "type": "command",
            "command": "bash \"$CLAUDE_PROJECT_DIR/atualizar-toolkit.sh\" claude",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
EOF
  cat > .mcp.json <<EOF
{
  "mcpServers": {
    "context7": { "type": "http", "url": "$context7_url" }
  }
}
EOF
  ln -sfn ../../agentes/revisor.md .claude/agents/revisor.md
  ligar_skills .claude/skills
  echo 'Claude Code: .claude/settings.json, .mcp.json, .claude/agents/, .claude/skills/'
}

instalar_codex() {
  mkdir -p .codex/agents
  cat > .codex/config.toml <<EOF
# Gerado por instalar.sh; não edite. O Codex só carrega este arquivo em projeto confiável.
[mcp_servers.context7]
url = "$context7_url"

[[hooks.SessionStart]]
matcher = "startup|resume|clear"

[[hooks.SessionStart.hooks]]
type = "command"
command = 'bash "$repo/atualizar-toolkit.sh" codex'
timeout = 30
EOF
  for a in agentes/*.md; do
    nome=$(sed -n 's/^name: *//p' "$a" | head -1)
    descricao=$(sed -n 's/^description: *//p' "$a" | head -1)
    corpo=$(awk 'n>=2 {print} /^---$/ {n++}' "$a")
    if [[ "$corpo" == *"'''"* || "$descricao" == *'"'* ]]; then
      echo "Não foi possível converter $a para TOML." >&2; exit 1
    fi
    printf "name = \"%s\"\ndescription = \"%s\"\ndeveloper_instructions = '''\n%s\n'''\n" \
      "$nome" "$descricao" "$corpo" > ".codex/agents/$nome.toml"
  done
  ligar_skills .agents/skills
  echo 'Codex: .codex/config.toml, .codex/agents/, .agents/skills/ (AGENTS.md é lido nativamente)'
}

[[ "$escolha" == codex ]] || instalar_claude
[[ "$escolha" == claude ]] || instalar_codex
printf '%s\n' "$escolha" > "$marcador"
