// Núcleo do instalador: gera, a partir das fontes neutras (AGENTS.md, skills/,
// agentes/), os arquivos no formato de cada agente de código.
// Sem dependências externas: é usado também pelo hook de atualização.
//
// A instalação registra os agentes, os itens excluídos e a pasta dos repositórios, quando configurada.
// Itens novos entram por padrão, porque só as exclusões são guardadas.
//
// Configurações próprias são preservadas: os JSON recebem só as chaves do
// toolkit, e arquivos ou pastas alheios vão para .toolkit-backups/ antes de
// serem substituídos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { consultarClaudeGlobal } from './claude-global.mjs';

export const MARCADOR = '.toolkit-instalado';
export const NOMES_AGENTES = { claude: 'Claude Code', codex: 'Codex' };
const CONTEXT7_URL = 'https://mcp.context7.com/mcp';
const CABECALHO = '# Gerado pelo instalador do toolkit; não edite.';
const COMANDO_HOOK_CLAUDE = 'bash "$CLAUDE_PROJECT_DIR/atualizar-toolkit.sh" claude';
const PONYTAIL = { source: { source: 'github', repo: 'DietrichGebert/ponytail' } };

const existe = (p) => {
  try { fs.lstatSync(p); return true; } catch { return false; }
};
const ehLink = (p) => existe(p) && fs.lstatSync(p).isSymbolicLink();
const ler = (p) => { try { return fs.readFileSync(p, 'utf8'); } catch { return null; } };
const listar = (dir) => { try { return fs.readdirSync(dir).sort(); } catch { return []; } };
// Arquivo TOML gerado por este instalador (ou pelo antigo instalar.sh)?
const gerado = (p) => {
  const t = !ehLink(p) && ler(p);
  return Boolean(t) && (t.startsWith(CABECALHO) || t.startsWith('# Gerado por instalar.sh'));
};
const skillsDe = (raiz) => listar(path.join(raiz, 'skills')).filter((s) => fs.statSync(path.join(raiz, 'skills', s)).isDirectory());
const agentesDe = (raiz) => listar(path.join(raiz, 'agentes')).filter((a) => a.endsWith('.md')).map((a) => a.slice(0, -3));
const descricao = (arquivo) => ((ler(arquivo) || '').match(/^description: *(.+)$/m) || [])[1] || '';

/** É a raiz de um checkout do toolkit? */
export function ehToolkit(dir) {
  return ['AGENTS.md', 'municipios', 'skills', 'agentes', 'lib/nucleo.mjs', '.git'].every((f) => existe(path.join(dir, f)));
}

/** Itens que podem ser escolhidos na instalação. `so` limita o item a um agente. */
export function catalogo(raiz) {
  const curta = (t) => (t.length > 70 ? `${t.slice(0, 67)}...` : t);
  return [
    ...skillsDe(raiz).map((s) => ({ id: `skill:${s}`, rotulo: `Skill ${s}`, dica: curta(descricao(path.join(raiz, 'skills', s, 'SKILL.md'))) })),
    ...agentesDe(raiz).map((a) => ({ id: `agente:${a}`, rotulo: `Agente ${a}`, dica: curta(descricao(path.join(raiz, 'agentes', `${a}.md`))) })),
    { id: 'context7', rotulo: 'MCP Context7', dica: 'documentação atualizada de bibliotecas' },
    { id: 'atualizacao', rotulo: 'Atualização automática', dica: 'hook que atualiza o toolkit pela main ao abrir a sessão' },
    { id: 'ponytail', rotulo: 'Plugin ponytail', dica: 'prefere a solução mais simples que funcione', so: 'claude' },
  ];
}

/** Converte `claude`, `codex` ou `ambos` na lista de agentes. */
export function agentesDaEscolha(escolha) {
  return { claude: ['claude'], codex: ['codex'], ambos: ['claude', 'codex'] }[escolha] || null;
}

/** Lê a instalação registrada ou null. Aceita o formato antigo (claude|codex|ambos). */
export function lerMarcador(raiz) {
  const t = (ler(path.join(raiz, MARCADOR)) || '').trim();
  if (!t) return null;
  if (agentesDaEscolha(t)) return { agentes: agentesDaEscolha(t), sem: [] };
  try {
    const d = JSON.parse(t);
    const agentes = (d.agentes || []).filter((a) => a in NOMES_AGENTES);
    if (!agentes.length) return null;
    const instalacao = { agentes, sem: Array.isArray(d.sem) ? d.sem : [] };
    if (typeof d.repositorios === 'string' && path.isAbsolute(d.repositorios) && !d.repositorios.includes('\0')) {
      instalacao.repositorios = d.repositorios;
    }
    return instalacao;
  } catch { return null; }
}

export const pastaRepositorios = (instalacao) => instalacao?.repositorios ?? path.join(os.homedir(), 'repositorios');

export function resolverPastaRepositorios(valor) {
  if (!valor.trim() || valor.includes('\0')) throw new Error('Informe um caminho válido para a pasta dos repositórios.');
  const pasta = path.resolve(valor.replace(/^~(?=$|[\\/])/, () => os.homedir()));
  if (fs.statSync(pasta, { throwIfNoEntry: false })?.isDirectory() === false) {
    throw new Error(`O caminho ${pasta} precisa apontar para uma pasta.`);
  }
  return pasta;
}

export const descreverInstalacao = ({ agentes, sem }) =>
  agentes.map((a) => NOMES_AGENTES[a]).join(' e ') + (sem.length ? ` (sem: ${sem.join(', ')})` : '');

export function cliInstalada(nome) {
  try {
    execFileSync('sh', ['-c', `command -v ${nome}`], { stdio: 'ignore' });
    return true;
  } catch { return false; }
}

// Retira as chaves do toolkit de um objeto JSON e inclui as de `quer`, preservando o resto.
function mesclarJson(dados, tipo, quer) {
  const d = JSON.parse(JSON.stringify(dados));
  const limpar = (chave) => { if (d[chave] && !Object.keys(d[chave]).length) delete d[chave]; };
  if (tipo === 'mcp') {
    d.mcpServers = d.mcpServers || {};
    delete d.mcpServers.context7;
    if (quer.context7) d.mcpServers.context7 = { type: 'http', url: CONTEXT7_URL };
    limpar('mcpServers');
    return d;
  }
  d.hooks = d.hooks || {};
  const lista = (d.hooks.SessionStart || []).filter((h) => !JSON.stringify(h).includes('atualizar-toolkit.sh'));
  if (quer.atualizacao) {
    lista.push({ matcher: 'startup|resume|clear', hooks: [{ type: 'command', command: COMANDO_HOOK_CLAUDE, timeout: 30 }] });
  }
  if (lista.length) d.hooks.SessionStart = lista; else delete d.hooks.SessionStart;
  limpar('hooks');
  d.extraKnownMarketplaces = d.extraKnownMarketplaces || {};
  d.enabledPlugins = d.enabledPlugins || {};
  delete d.extraKnownMarketplaces.ponytail;
  delete d.enabledPlugins['ponytail@ponytail'];
  if (quer.ponytail) {
    d.extraKnownMarketplaces.ponytail = PONYTAIL;
    d.enabledPlugins['ponytail@ponytail'] = true;
  }
  limpar('extraKnownMarketplaces');
  limpar('enabledPlugins');
  return d;
}

function lerJson(arquivo) {
  const t = ler(arquivo);
  if (t === null || !t.trim()) return {};
  let d;
  try { d = JSON.parse(t); } catch { d = null; }
  if (!d || typeof d !== 'object' || Array.isArray(d)) {
    throw new Error(`${arquivo} não é um objeto JSON válido; corrija-o antes de instalar. Nada foi alterado.`);
  }
  return d;
}

function agenteToml(raiz, nome) {
  const arquivo = path.join('agentes', `${nome}.md`);
  const texto = fs.readFileSync(path.join(raiz, arquivo), 'utf8');
  const nomeToml = (texto.match(/^name: *(.+)$/m) || [])[1];
  const desc = descricao(path.join(raiz, arquivo));
  const corpo = texto.split(/^---$/m).slice(2).join('---').replace(/^\n/, '').replace(/\n$/, '');
  if (!nomeToml || corpo.includes("'''") || desc.includes('"')) {
    throw new Error(`Não foi possível converter ${arquivo} para TOML.`);
  }
  return `${CABECALHO}\nname = "${nomeToml}"\ndescription = "${desc}"\ndeveloper_instructions = '''\n${corpo}\n'''\n`;
}

function configCodex(raiz, quer) {
  const partes = [`${CABECALHO} O Codex só carrega este arquivo em projeto confiável.`];
  if (quer.context7) partes.push(`[mcp_servers.context7]\nurl = "${CONTEXT7_URL}"\n`);
  if (quer.atualizacao) {
    partes.push(`[[hooks.SessionStart]]\nmatcher = "startup|resume|clear"\n\n[[hooks.SessionStart.hooks]]\ntype = "command"\ncommand = 'bash "${raiz}/atualizar-toolkit.sh" codex'\ntimeout = 30\n`);
  }
  return partes.length > 1 ? `${partes.join('\n')}` : null;
}

/**
 * Calcula as operações para a instalação `{ agentes, sem }` em `raiz`, sem alterar nada.
 * Cada operação: { tipo: 'criar'|'alterar'|'remover'|'manter', caminho, backup, aplicar() }.
 */
export function planejar(raiz, { agentes, sem = [] }) {
  if (!agentes.length || agentes.some((a) => !(a in NOMES_AGENTES))) throw new Error('Escolha ao menos um agente válido.');
  if (raiz.includes("'")) throw new Error('O caminho do toolkit não pode conter aspas simples.');
  const abs = (p) => path.join(raiz, p);
  // Valida os JSON antes de planejar, para não deixar instalação pela metade.
  const json = { '.claude/settings.json': lerJson(abs('.claude/settings.json')), '.mcp.json': lerJson(abs('.mcp.json')) };
  const ops = [];
  // Itens desejados para cada agente (todos desligados quando o agente não foi escolhido).
  const quer = (agente) => {
    const ativo = agentes.includes(agente);
    const r = {};
    for (const item of catalogo(raiz)) r[item.id] = ativo && !sem.includes(item.id) && (!item.so || item.so === agente);
    return r;
  };

  const gravar = (rel, conteudo) => {
    const p = abs(rel);
    if (!ehLink(p) && ler(p) === conteudo) return;
    const ja = existe(p);
    ops.push({ tipo: ja ? 'alterar' : 'criar', caminho: rel, backup: ja && !gerado(p), aplicar() {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.rmSync(p, { recursive: true, force: true });
      fs.writeFileSync(p, conteudo);
    } });
  };
  const remover = (rel) => ops.push({ tipo: 'remover', caminho: rel, backup: false, aplicar() { fs.rmSync(abs(rel), { force: true }); } });
  const mesclar = (rel, tipo, q) => {
    if (!existe(abs(rel)) && !Object.values(q).some(Boolean)) return;
    const d = mesclarJson(json[rel], tipo, q);
    if (Object.keys(d).length) gravar(rel, `${JSON.stringify(d, null, 2)}\n`);
    else if (existe(abs(rel))) remover(rel);
  };
  const ligar = (relDestino, relFonte) => {
    const p = abs(relDestino);
    const alvo = path.relative(path.dirname(p), abs(relFonte));
    if (ehLink(p) && fs.readlinkSync(p) === alvo) return;
    const ja = existe(p);
    ops.push({ tipo: ja ? 'alterar' : 'criar', caminho: relDestino, backup: ja && !ehLink(p), aplicar() {
      fs.mkdirSync(path.dirname(p), { recursive: true });
      fs.rmSync(p, { recursive: true, force: true });
      fs.symlinkSync(alvo, p);
    } });
  };
  // Remove de `dir` os links para skills/ ou agentes/ quebrados ou fora de `manter`.
  const limparLinks = (dir, manter) => {
    for (const nome of listar(abs(dir))) {
      const rel = path.join(dir, nome);
      if (!ehLink(abs(rel))) continue;
      const destino = path.resolve(path.dirname(abs(rel)), fs.readlinkSync(abs(rel)));
      if (!destino.startsWith(abs('skills') + path.sep) && !destino.startsWith(abs('agentes') + path.sep)) continue;
      if (!existe(destino) || !manter.includes(nome)) remover(rel);
    }
  };
  const ligarSkills = (dir, q) => {
    const escolhidas = skillsDe(raiz).filter((s) => q[`skill:${s}`]);
    for (const s of escolhidas) ligar(`${dir}/${s}`, `skills/${s}`);
    limparLinks(dir, escolhidas);
  };

  // Claude Code.
  const qc = quer('claude');
  mesclar('.claude/settings.json', 'settings', qc);
  mesclar('.mcp.json', 'mcp', qc);
  const agentesClaude = agentesDe(raiz).filter((a) => qc[`agente:${a}`]);
  for (const a of agentesClaude) ligar(`.claude/agents/${a}.md`, `agentes/${a}.md`);
  limparLinks('.claude/agents', agentesClaude.map((a) => `${a}.md`));
  ligarSkills('.claude/skills', qc);

  // Codex.
  const qx = quer('codex');
  const config = configCodex(raiz, qx);
  if (config) gravar('.codex/config.toml', config);
  else if (gerado(abs('.codex/config.toml'))) remover('.codex/config.toml');
  else if (existe(abs('.codex/config.toml')) && agentes.includes('codex')) {
    ops.push({ tipo: 'manter', caminho: '.codex/config.toml (não foi gerado pelo toolkit)', backup: false, aplicar() {} });
  }
  const agentesCodex = agentesDe(raiz).filter((a) => qx[`agente:${a}`]);
  for (const a of agentesCodex) gravar(`.codex/agents/${a}.toml`, agenteToml(raiz, a));
  for (const t of listar(abs('.codex/agents')).filter((n) => n.endsWith('.toml'))) {
    const rel = `.codex/agents/${t}`;
    if (gerado(abs(rel)) && !agentesCodex.includes(t.slice(0, -5))) remover(rel);
  }
  ligarSkills('.agents/skills', qx);
  return ops;
}

/** Aplica as operações e registra a instalação; devolve a pasta de backups usada (ou null). */
export function aplicar(raiz, instalacao, ops) {
  // Pasta nova a cada execução, para um backup nunca sobrescrever outro.
  const carimbo = new Date().toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  let pastaBackup = path.join('.toolkit-backups', carimbo);
  for (let n = 2; existe(path.join(raiz, pastaBackup)); n += 1) pastaBackup = path.join('.toolkit-backups', `${carimbo}-${n}`);
  let usouBackup = false;
  for (const op of ops) {
    if (op.backup) {
      const destino = path.join(raiz, pastaBackup, op.caminho);
      fs.mkdirSync(path.dirname(destino), { recursive: true });
      fs.cpSync(path.join(raiz, op.caminho), destino, { recursive: true, verbatimSymlinks: true });
      usouBackup = true;
    }
    op.aplicar();
  }
  for (const dir of ['.claude/agents', '.claude/skills', '.codex/agents', '.codex', '.agents/skills', '.agents']) {
    try { fs.rmdirSync(path.join(raiz, dir)); } catch { /* não está vazia ou não existe */ }
  }
  const registro = { agentes: instalacao.agentes, sem: instalacao.sem || [] };
  if (instalacao.repositorios) registro.repositorios = instalacao.repositorios;
  fs.writeFileSync(path.join(raiz, MARCADOR), `${JSON.stringify(registro)}\n`);
  return usouBackup ? pastaBackup : null;
}

function codexConfiavel(raiz) {
  const t = ler(path.join(os.homedir(), '.codex/config.toml')) || '';
  const secao = t.split(/^\[/m).find((s) => s.startsWith(`projects."${raiz}"]`)) || '';
  return /^trust_level\s*=\s*"trusted"/m.test(secao);
}

/** Confere a instalação sem alterar nada. Devolve [{ estado: 'ok'|'falha'|'aviso', grupo, texto }]. */
export function verificar(raiz) {
  const r = [];
  const add = (estado, grupo, texto) => r.push({ estado, grupo, texto });
  const instalacao = lerMarcador(raiz);
  if (!instalacao) {
    add('falha', 'Toolkit', 'não instalado: rode o instalador');
    return r;
  }
  add('ok', 'Toolkit', `instalado para ${descreverInstalacao(instalacao)}`);
  let pendentes = [];
  try { pendentes = planejar(raiz, instalacao).filter((op) => op.tipo !== 'manter'); } catch (e) { add('falha', 'Toolkit', e.message); }
  for (const op of pendentes) add('falha', 'Arquivos gerados', `${op.caminho}: ${op.tipo === 'remover' ? 'sobrando' : 'ausente ou desatualizado'}`);
  if (!pendentes.length) add('ok', 'Arquivos gerados', 'em dia com as fontes');
  for (const a of instalacao.agentes) {
    const cli = cliInstalada(a);
    add(cli ? 'ok' : 'falha', NOMES_AGENTES[a], `CLI ${a} ${cli ? 'encontrada' : 'não encontrada'}`);
  }
  if (instalacao.agentes.includes('claude')) {
    try {
      const global = consultarClaudeGlobal();
      if (global.raiz === raiz && global.pronto) add('ok', 'Claude Code', `uso global ativo em ${global.arquivo}, agente em ${global.agente}`);
      else if (global.raiz === raiz) add('aviso', 'Claude Code', 'uso global incompleto: rode bash instalar.sh --atualizar --claude-global');
      else if (global.raiz) add('aviso', 'Claude Code', `uso global aponta para outro checkout: ${global.raiz}`);
      else add('ok', 'Claude Code', 'uso global desativado');
    } catch (e) {
      add('aviso', 'Claude Code', `não foi possível conferir o uso global: ${e.message}`);
    }
  }
  if (instalacao.agentes.includes('codex')) {
    if (codexConfiavel(raiz)) add('ok', 'Codex', 'projeto confiável');
    else add('aviso', 'Codex', 'projeto não confiável: abra o codex nesta pasta e confie nele');
  }
  const repos = pastaRepositorios(instalacao);
  let entradas;
  try { entradas = fs.readdirSync(repos).sort(); } catch (e) {
    const motivo = e.code === 'ENOENT' ? 'não encontrada' : 'inacessível ou não é um diretório';
    add('falha', 'Repositórios', `pasta ${repos} ${motivo}`);
  }
  if (entradas) {
    add('ok', 'Repositórios', `pasta ${repos} encontrada`);
    const municipios = path.join(raiz, 'municipios');
    const perfis = listar(municipios).filter((slug) => ler(path.join(municipios, slug, 'perfil.md')) !== null);
    for (const slug of perfis) {
      if (!existe(path.join(repos, slug, `${slug}-api`)) && !existe(path.join(repos, slug, `${slug}-web`))) add('aviso', 'Repositórios', `${slug}: perfil sem repositório local`);
    }
    for (const slug of entradas) {
      if (fs.statSync(path.join(repos, slug), { throwIfNoEntry: false })?.isDirectory() && !perfis.includes(slug)) add('aviso', 'Repositórios', `${slug}: repositório sem perfil em municipios/`);
    }
  }
  return r;
}
