#!/usr/bin/env bash
# Gera, a partir das fontes neutras (AGENTS.md, skills/, agentes/), os arquivos
# no formato de cada agente de código. Os arquivos gerados ficam fora do Git.
#
# Uso: bash instalar.sh [claude|codex|ambos] [--simular]  (sem agente, pergunta)
#      bash instalar.sh --atualizar   (regera o que já está instalado)
#      bash instalar.sh --verificar   (confere a instalação sem alterar nada)
#
# Configurações próprias são preservadas: os JSON recebem só as chaves do
# toolkit, e arquivos ou pastas alheios são copiados para .toolkit-backups/
# antes de serem substituídos. --simular mostra o plano sem escrever nada.
set -euo pipefail
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
cd "$repo"
marcador=.toolkit-instalado
context7_url=https://mcp.context7.com/mcp
cabecalho='# Gerado por instalar.sh; não edite.'
backup_dir=".toolkit-backups/$(date +%Y%m%d-%H%M%S)-$$"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

uso() { echo 'Uso: bash instalar.sh [claude|codex|ambos] [--simular] | --atualizar | --verificar' >&2; exit 1; }
modo=instalar
simular=0
escolha=
for arg in "$@"; do
  case "$arg" in
    --simular) simular=1 ;;
    --atualizar) modo=atualizar ;;
    --verificar) modo=verificar ;;
    claude|codex|ambos) escolha=$arg ;;
    *) uso ;;
  esac
done
command -v python3 >/dev/null || { echo 'Toolkit: python3 é necessário para instalar.' >&2; exit 1; }

acao() { printf '  %-8s %s\n' "$1" "$2"; }

# Move (ou copia, com --copiar) $1 para a pasta de backup desta execução.
guardar() {
  (( simular )) && return 0
  mkdir -p "$backup_dir/$(dirname -- "$1")"
  if [[ "${2:-}" == --copiar ]]; then cp -a -- "$1" "$backup_dir/$1"; else mv -- "$1" "$backup_dir/$1"; fi
}

# É arquivo gerado por este script (TOML com o cabeçalho)?
gerado() { [[ -f "$1" && ! -L "$1" ]] && [[ "$(head -n1 -- "$1")" == "$cabecalho"* ]]; }

# Grava o stdin em $1. Arquivo alheio (sem o cabeçalho) vai para o backup antes.
gravar() {
  local destino=$1 novo="$tmp/novo"
  cat > "$novo"
  if [[ -f "$destino" && ! -L "$destino" ]] && cmp -s "$novo" "$destino"; then return 0; fi
  if [[ -e "$destino" || -L "$destino" ]]; then
    if gerado "$destino"; then acao alterar "$destino"; else acao alterar "$destino (backup do atual)"; guardar "$destino" --copiar; fi
  else
    acao criar "$destino"
  fi
  (( simular )) && return 0
  mkdir -p -- "$(dirname -- "$destino")"
  rm -rf -- "$destino"
  mv -- "$novo" "$destino"
}

remover() { acao remover "$1"; (( simular )) || rm -f -- "$1"; }

# Inclui ou retira as chaves do toolkit de um JSON, preservando o resto.
# Imprime o JSON resultante (vazio quando não sobra nada).
json() {
  python3 -I - "$@" <<'PY'
import json, sys
arquivo, tipo, acao, url, comando = sys.argv[1:6]
try:
    with open(arquivo, encoding="utf-8") as f:
        texto = f.read()
except FileNotFoundError:
    texto = ""
dados = json.loads(texto) if texto.strip() else {}
if not isinstance(dados, dict):
    raise SystemExit("não é um objeto JSON")
if tipo == "mcp":
    servidores = dados.setdefault("mcpServers", {})
    servidores.pop("context7", None)
    if acao == "instalar":
        servidores["context7"] = {"type": "http", "url": url}
    if not servidores:
        del dados["mcpServers"]
else:
    hooks = dados.setdefault("hooks", {})
    lista = [h for h in hooks.get("SessionStart", []) if "atualizar-toolkit.sh" not in json.dumps(h)]
    if acao == "instalar":
        lista.append({"matcher": "startup|resume|clear",
                      "hooks": [{"type": "command", "command": comando, "timeout": 30}]})
    if lista:
        hooks["SessionStart"] = lista
    else:
        hooks.pop("SessionStart", None)
    if not hooks:
        del dados["hooks"]
    # Plugin ponytail (só Claude Code): marketplace no GitHub e plugin habilitado.
    mercados = dados.setdefault("extraKnownMarketplaces", {})
    plugins = dados.setdefault("enabledPlugins", {})
    mercados.pop("ponytail", None)
    plugins.pop("ponytail@ponytail", None)
    if acao == "instalar":
        mercados["ponytail"] = {"source": {"source": "github", "repo": "DietrichGebert/ponytail"}}
        plugins["ponytail@ponytail"] = True
    for chave in ("extraKnownMarketplaces", "enabledPlugins"):
        if not dados[chave]:
            del dados[chave]
print(json.dumps(dados, indent=2, ensure_ascii=False) if dados else "")
PY
}

mesclar_json() {
  local arquivo=$1 tipo=$2 acao_json=$3 novo
  [[ "$acao_json" == remover && ! -e "$arquivo" ]] && return 0
  novo=$(json "$arquivo" "$tipo" "$acao_json" "$context7_url" 'bash "$CLAUDE_PROJECT_DIR/atualizar-toolkit.sh" claude')
  if [[ -z "$novo" ]]; then remover "$arquivo"; else printf '%s\n' "$novo" | gravar "$arquivo"; fi
}

# Cria o link $2 -> $1. Arquivo ou pasta real no lugar vai para o backup.
ligar() {
  local alvo=$1 destino=$2
  [[ -L "$destino" && "$(readlink -- "$destino")" == "$alvo" ]] && return 0
  if [[ -L "$destino" ]]; then acao alterar "$destino"
  elif [[ -e "$destino" ]]; then acao alterar "$destino (backup do atual)"
  else acao criar "$destino"; fi
  (( simular )) && return 0
  mkdir -p -- "$(dirname -- "$destino")"
  if [[ -L "$destino" ]]; then rm -f -- "$destino"; elif [[ -e "$destino" ]]; then guardar "$destino"; fi
  ln -s -- "$alvo" "$destino"
}

# Remove de $1 os links para skills/ ou agentes/: só os quebrados ou, com "todos", todos.
limpar_links() {
  local l dest
  for l in "$1"/*; do
    [[ -L "$l" ]] || continue
    dest=$(realpath -m -- "$(dirname -- "$l")/$(readlink -- "$l")")
    [[ "$dest" == "$repo/skills/"* || "$dest" == "$repo/agentes/"* ]] || continue
    [[ "${2:-}" == todos || ! -e "$l" ]] && remover "$l"
  done
  return 0
}

ligar_skills() {
  local s
  for s in skills/*/; do
    s=${s%/}
    ligar "$(realpath -m --relative-to="$1" "$s")" "$1/${s##*/}"
  done
  limpar_links "$1"
}

instalar_claude() {
  local a
  mesclar_json .claude/settings.json settings instalar
  mesclar_json .mcp.json mcp instalar
  for a in agentes/*.md; do ligar "../../$a" ".claude/agents/${a##*/}"; done
  limpar_links .claude/agents
  ligar_skills .claude/skills
}

remover_claude() {
  mesclar_json .claude/settings.json settings remover
  mesclar_json .mcp.json mcp remover
  limpar_links .claude/agents todos
  limpar_links .claude/skills todos
}

agente_toml() {
  local a=$1 nome descricao corpo
  nome=$(sed -n 's/^name: *//p' "$a" | head -1)
  descricao=$(sed -n 's/^description: *//p' "$a" | head -1)
  corpo=$(awk 'n>=2 {print} /^---$/ {n++}' "$a")
  if [[ -z "$nome" || "$corpo" == *"'''"* || "$descricao" == *'"'* ]]; then
    echo "Toolkit: não foi possível converter $a para TOML." >&2; exit 1
  fi
  printf "%s\nname = \"%s\"\ndescription = \"%s\"\ndeveloper_instructions = '''\n%s\n'''\n" \
    "$cabecalho" "$nome" "$descricao" "$corpo" | gravar ".codex/agents/$nome.toml"
  printf '%s\n' "$nome.toml" >> "$tmp/agentes-codex"
}

instalar_codex() {
  local a t
  gravar .codex/config.toml <<EOF
$cabecalho O Codex só carrega este arquivo em projeto confiável.
[mcp_servers.context7]
url = "$context7_url"

[[hooks.SessionStart]]
matcher = "startup|resume|clear"

[[hooks.SessionStart.hooks]]
type = "command"
command = 'bash "$repo/atualizar-toolkit.sh" codex'
timeout = 30
EOF
  : > "$tmp/agentes-codex"
  for a in agentes/*.md; do agente_toml "$a"; done
  for t in .codex/agents/*.toml; do
    gerado "$t" && ! grep -qxF "${t##*/}" "$tmp/agentes-codex" && remover "$t"
  done
  ligar_skills .agents/skills
}

remover_codex() {
  local t
  for t in .codex/config.toml .codex/agents/*.toml; do
    if gerado "$t"; then remover "$t"; elif [[ -e "$t" ]]; then acao manter "$t (não foi gerado pelo toolkit)"; fi
  done
  limpar_links .agents/skills todos
}

# Confere a instalação sem alterar nada. Sai com 1 se algo falhar.
verificar() {
  local falhas=0 instalado s a slug pasta
  ok() { printf '  ✓ %s\n' "$1"; }
  falha() { printf '  ✗ %s\n' "$1"; falhas=1; }
  aviso() { printf '  · %s\n' "$1"; }
  [[ -f "$marcador" ]] || { echo 'Toolkit não instalado: rode bash instalar.sh.'; return 1; }
  instalado=$(<"$marcador")
  echo "Instalado para: $instalado"
  links() {
    for s in skills/*/; do s=${s%/}; [[ -e "$1/${s##*/}" ]] && ok "skill ${s##*/} em $1" || falha "skill ${s##*/} ausente em $1"; done
  }
  if [[ "$instalado" != codex ]]; then
    echo 'Claude Code:'
    command -v claude >/dev/null && ok 'CLI claude encontrada' || falha 'CLI claude não encontrada'
    # Compara o conteúdo, não a formatação: o arquivo já tem tudo o que a instalação incluiria?
    canonico() { python3 -I -c 'import json, sys; print(json.dumps(json.load(sys.stdin), sort_keys=True))' 2>/dev/null; }
    [[ -f .claude/settings.json && "$(json .claude/settings.json settings instalar "$context7_url" 'bash "$CLAUDE_PROJECT_DIR/atualizar-toolkit.sh" claude' 2>/dev/null | canonico)" == "$(canonico < .claude/settings.json)" ]] \
      && ok 'hook de atualização e ponytail em .claude/settings.json' || falha 'hook ou ponytail ausente ou desatualizado em .claude/settings.json'
    [[ -f .mcp.json && "$(json .mcp.json mcp instalar "$context7_url" x 2>/dev/null | canonico)" == "$(canonico < .mcp.json)" ]] \
      && ok 'Context7 em .mcp.json' || falha 'Context7 ausente ou desatualizado em .mcp.json'
    for a in agentes/*.md; do [[ -e ".claude/agents/${a##*/}" ]] && ok "agente ${a##*/}" || falha "agente ${a##*/} ausente em .claude/agents"; done
    links .claude/skills
  fi
  if [[ "$instalado" != claude ]]; then
    echo 'Codex:'
    command -v codex >/dev/null && ok 'CLI codex encontrada' || falha 'CLI codex não encontrada'
    for a in .codex/config.toml .codex/agents/*.toml; do
      python3 -I -c 'import sys, tomllib; tomllib.load(open(sys.argv[1], "rb"))' "$a" 2>/dev/null && ok "$a válido" || falha "$a ausente ou inválido"
    done
    python3 -I - "$repo" <<'PY' && ok 'projeto confiável no Codex' || aviso 'projeto não marcado como confiável no Codex: abra o codex nesta pasta e confie no projeto, senão .codex/config.toml não é carregado'
import os, sys, tomllib
with open(os.path.expanduser("~/.codex/config.toml"), "rb") as f:
    cfg = tomllib.load(f)
sys.exit(cfg.get("projects", {}).get(sys.argv[1], {}).get("trust_level") != "trusted")
PY
    links .agents/skills
  fi
  echo 'Repositórios municipais (~/repositorios):'
  if [[ -d ~/repositorios ]]; then
    for a in municipios/*.md; do
      slug=$(basename "$a" .md)
      [[ -d ~/repositorios/$slug/$slug-api || -d ~/repositorios/$slug/$slug-web ]] || aviso "$slug: perfil sem repositório local"
    done
    for pasta in ~/repositorios/*/; do
      slug=$(basename "$pasta")
      [[ -f "municipios/$slug.md" ]] || aviso "$slug: repositório sem perfil em municipios/"
    done
    ok 'pasta encontrada'
  else
    falha 'pasta ~/repositorios não encontrada'
  fi
  return "$falhas"
}

if [[ "$modo" == verificar ]]; then verificar; exit; fi
if [[ "$modo" == atualizar ]]; then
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
case "$escolha" in claude|codex|ambos) ;; *) uso ;; esac
[[ "$repo" != *"'"* ]] || { echo 'O caminho do toolkit não pode conter aspas simples.' >&2; exit 1; }

# Valida os JSON antes de qualquer escrita, para não deixar instalação pela metade.
for f in .claude/settings.json .mcp.json; do
  [[ -e "$f" ]] || continue
  python3 -I -c 'import json, sys; d = json.load(open(sys.argv[1], encoding="utf-8")); sys.exit(not isinstance(d, dict))' "$f" 2>/dev/null \
    || { echo "Toolkit: $f não é um objeto JSON válido; corrija-o antes de instalar. Nada foi alterado." >&2; exit 1; }
done
(( simular )) && echo "Simulação para $escolha (nada será escrito):" || echo "Instalando para $escolha:"
if [[ "$escolha" == codex ]]; then remover_claude; else instalar_claude; fi
if [[ "$escolha" == claude ]]; then remover_codex; else instalar_codex; fi
(( simular )) && exit 0
rmdir .claude/agents .claude/skills .codex/agents .codex .agents/skills .agents 2>/dev/null || true
printf '%s\n' "$escolha" > "$marcador"
[[ -d "$backup_dir" ]] && echo "Backups em $backup_dir"
echo 'Pronto. Reinicie a sessão do agente para carregar as mudanças.'
