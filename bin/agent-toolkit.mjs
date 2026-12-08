#!/usr/bin/env node
// Instalador do agent-toolkit.
//
// Uso: npx github:RegisJrdev/agent-toolkit              (assistente interativo)
//      bash instalar.sh [claude|codex|ambos] [--sem=ponytail,...] [--repositorios=pasta] [--simular]
//      bash instalar.sh --atualizar [--repositorios=pasta] (mantém as escolhas anteriores)
//      bash instalar.sh --verificar                      (confere sem alterar nada)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { consultarClaudeGlobal, planejarClaudeGlobal } from '../lib/claude-global.mjs';
import {
  NOMES_AGENTES, agentesDaEscolha, aplicar, catalogo, cliInstalada, descreverInstalacao, ehToolkit, lerMarcador,
  pastaRepositorios, planejar, resolverPastaRepositorios, verificar,
} from '../lib/nucleo.mjs';

const REPO_URL = 'https://github.com/RegisJrdev/agent-toolkit.git';
const SIMBOLO = { criar: '+', alterar: '~', remover: '-', manter: '=' };
const ICONE = { ok: '✓', falha: '✗', aviso: '·' };

function uso() {
  console.error('Uso: npx github:RegisJrdev/agent-toolkit | bash instalar.sh [claude|codex|ambos] [--sem=id,...] [--repositorios=pasta] [--simular] | --atualizar [--repositorios=pasta] | --verificar');
  console.error('Use --claude-global ou --sem-claude-global na instalação ou atualização para configurar o uso em qualquer sessão.');
  process.exit(1);
}

const opcoes = { escolha: null, sem: null, repositorios: null, claudeGlobal: null, simular: false, modo: 'instalar' };
for (const arg of process.argv.slice(2)) {
  if (agentesDaEscolha(arg)) opcoes.escolha = arg;
  else if (arg.startsWith('--sem=')) opcoes.sem = arg.slice(6).split(',').filter(Boolean);
  else if (arg.startsWith('--repositorios=')) opcoes.repositorios = arg.slice('--repositorios='.length);
  else if (arg === '--claude-global') opcoes.claudeGlobal = true;
  else if (arg === '--sem-claude-global') opcoes.claudeGlobal = false;
  else if (arg === '--simular') opcoes.simular = true;
  else if (arg === '--atualizar') opcoes.modo = 'atualizar';
  else if (arg === '--verificar') opcoes.modo = 'verificar';
  else uso();
}
if (opcoes.modo === 'verificar' && (opcoes.repositorios !== null || opcoes.claudeGlobal !== null)) uso();

const descreverOp = (op) => `${SIMBOLO[op.tipo]} ${op.caminho}${op.detalhe ? ` (${op.detalhe})` : ''}${op.backup ? ' (backup do atual)' : ''}`;

function planejarInstalacao(raiz, instalacao, claudeGlobal) {
  if (claudeGlobal === true && !instalacao.agentes.includes('claude')) {
    throw new Error('Para usar --claude-global, inclua o Claude Code na instalação.');
  }
  const ops = planejar(raiz, instalacao);
  if (claudeGlobal !== null) {
    ops.push(...planejarClaudeGlobal(raiz, claudeGlobal));
  }
  return ops;
}

// Procura a raiz de um checkout do toolkit a partir de `dir`, subindo pastas.
function acharToolkit(dir) {
  for (let d = path.resolve(dir); ; d = path.dirname(d)) {
    if (ehToolkit(d)) return d;
    if (path.dirname(d) === d) return null;
  }
}

function imprimirVerificacao(raiz) {
  const itens = verificar(raiz);
  let grupo = null;
  for (const i of itens) {
    if (i.grupo !== grupo) console.log(`${(grupo = i.grupo)}:`);
    console.log(`  ${ICONE[i.estado]} ${i.texto}`);
  }
  return itens.some((i) => i.estado === 'falha') ? 1 : 0;
}

// Modo direto (sem perguntas): usado pelo hook de atualização, scripts e instalar.sh com argumentos.
function direto() {
  const raiz = acharToolkit(process.cwd()) || acharToolkit(path.dirname(fileURLToPath(import.meta.url)));
  if (!raiz) { console.error('Toolkit: checkout do toolkit não encontrado.'); process.exit(1); }
  if (opcoes.modo === 'verificar') process.exit(imprimirVerificacao(raiz));
  const anterior = lerMarcador(raiz);
  let instalacao;
  if (opcoes.modo === 'atualizar') {
    if (!anterior) { console.error('Toolkit: nada instalado; rode o instalador.'); return; }
    instalacao = anterior;
  } else {
    // Sem --sem, mantém os itens que ficaram de fora na instalação anterior.
    const sem = opcoes.sem || (anterior ? anterior.sem : []);
    const ids = catalogo(raiz).map((i) => i.id);
    const desconhecidos = sem.filter((id) => !ids.includes(id));
    if (desconhecidos.length) { console.error(`Toolkit: itens desconhecidos em --sem: ${desconhecidos.join(', ')}. Disponíveis: ${ids.join(', ')}`); process.exit(1); }
    instalacao = { ...anterior, agentes: agentesDaEscolha(opcoes.escolha), sem };
  }
  if (opcoes.repositorios !== null) instalacao.repositorios = resolverPastaRepositorios(opcoes.repositorios);
  const ops = planejarInstalacao(raiz, instalacao, opcoes.claudeGlobal);
  const titulo = descreverInstalacao(instalacao);
  console.log(opcoes.simular ? `Simulação para ${titulo} (nada será escrito):` : `Instalando para ${titulo}:`);
  console.log(`  Pasta dos repositórios: ${pastaRepositorios(instalacao)}`);
  for (const op of ops) console.log(`  ${descreverOp(op)}`);
  if (opcoes.simular) return;
  const backup = aplicar(raiz, instalacao, ops);
  if (backup) console.log(`Backups em ${backup}`);
  console.log('Pronto. Reinicie a sessão do agente para carregar as mudanças.');
}

function executar(comando, args) {
  return new Promise((resolve, reject) => {
    const filho = spawn(comando, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let erro = '';
    filho.stderr.on('data', (d) => { erro += d; });
    filho.on('error', reject);
    filho.on('close', (codigo) => (codigo === 0 ? resolve() : reject(new Error(erro.trim() || `${comando} saiu com ${codigo}`))));
  });
}

async function assistente() {
  let p, cor;
  try {
    p = await import('@clack/prompts');
    cor = (await import('picocolors')).default;
  } catch {
    console.error('O assistente precisa das dependências do pacote. Use: npx github:RegisJrdev/agent-toolkit');
    console.error('Ou rode direto: bash instalar.sh [claude|codex|ambos]');
    process.exit(1);
  }
  const sair = (valor) => {
    if (p.isCancel(valor)) { p.cancel('Instalação cancelada. Nada foi alterado.'); process.exit(0); }
    return valor;
  };

  console.log();
  p.intro(cor.bgCyan(cor.black(' agent-toolkit ')) + cor.dim('  instruções, skills e agentes para os sistemas municipais'));

  // 1. Onde fica o toolkit: o checkout atual ou um clone em ~/agent-toolkit.
  let raiz = acharToolkit(process.cwd());
  if (raiz) {
    p.log.info(`Usando o toolkit em ${cor.cyan(raiz)}`);
  } else {
    const padrao = path.join(os.homedir(), 'agent-toolkit');
    const escolhido = sair(await p.text({
      message: 'Onde instalar o toolkit?',
      placeholder: padrao,
      defaultValue: padrao,
      validate(v) {
        const alvo = path.resolve((v || padrao).replace(/^~(?=$|\/)/, os.homedir()));
        if (fs.existsSync(alvo) && !ehToolkit(alvo) && fs.readdirSync(alvo).length) return 'A pasta existe e não é o toolkit. Escolha outra.';
        return undefined;
      },
    }));
    raiz = path.resolve((escolhido || padrao).replace(/^~(?=$|\/)/, os.homedir()));
    if (ehToolkit(raiz)) {
      p.log.info(`Toolkit já existe em ${cor.cyan(raiz)}; usando esse checkout.`);
    } else {
      if (!cliInstalada('git')) { p.cancel('O git é necessário para baixar o toolkit.'); process.exit(1); }
      const s = p.spinner();
      s.start('Baixando o toolkit');
      try {
        await executar('git', ['clone', '--quiet', REPO_URL, raiz]);
      } catch (e) {
        s.stop('Falha ao baixar', 1);
        p.cancel(e.message);
        process.exit(1);
      }
      s.stop(`Toolkit baixado em ${cor.cyan(raiz)}`);
    }
  }

  // 2. Pasta-base que contém as pastas dos municípios.
  const atual = lerMarcador(raiz);
  const pastaAtual = pastaRepositorios(atual);
  const caminho = opcoes.repositorios ?? sair(await p.text({
    message: 'Em qual pasta estão os repositórios municipais?',
    placeholder: pastaAtual,
    defaultValue: pastaAtual,
    validate(valor) {
      try { resolverPastaRepositorios(valor || pastaAtual); } catch (e) { return e.message; }
    },
  }));
  const repositorios = resolverPastaRepositorios(caminho);

  // 3. Para quais agentes (um ou os dois).
  const tem = { claude: cliInstalada('claude'), codex: cliInstalada('codex') };
  const sugeridos = atual ? atual.agentes : Object.keys(tem).filter((a) => tem[a]);
  const agentes = sair(await p.multiselect({
    message: `Para quais agentes de código? ${cor.dim('(espaço marca, enter confirma)')}`,
    initialValues: sugeridos.length ? sugeridos : ['claude'],
    required: true,
    options: Object.keys(NOMES_AGENTES).map((a) => ({
      value: a,
      label: NOMES_AGENTES[a],
      hint: tem[a] ? cor.green('CLI instalada') : cor.yellow('CLI não encontrada'),
    })),
  }));

  // A escolha global é independente dos itens instalados no checkout.
  let claudeGlobal = opcoes.claudeGlobal;
  if (claudeGlobal === null && agentes.includes('claude')) {
    let jaAtivo = false;
    try { jaAtivo = consultarClaudeGlobal().raiz === raiz; } catch (e) { p.log.warn(e.message); }
    const ativar = sair(await p.confirm({
      message: 'Usar o Toolkit em qualquer sessão do Claude Code?',
      initialValue: jaAtivo,
    }));
    if (ativar || jaAtivo) claudeGlobal = ativar;
  }

  // 4. Quais itens do toolkit.
  const disponiveis = catalogo(raiz).filter((i) => !i.so || agentes.includes(i.so));
  const itens = sair(await p.multiselect({
    message: `O que instalar? ${cor.dim('(espaço marca, a marca todos, enter confirma)')}`,
    initialValues: disponiveis.filter((i) => !(atual && atual.sem.includes(i.id))).map((i) => i.id),
    required: false,
    options: disponiveis.map((i) => ({
      value: i.id,
      label: i.rotulo,
      hint: i.so ? `${i.dica} · só ${NOMES_AGENTES[i.so]}` : i.dica,
    })),
  }));
  // Itens fora do catálogo exibido (ex.: ponytail sem Claude) mantêm a escolha anterior.
  const ocultos = catalogo(raiz).filter((i) => !disponiveis.includes(i) && atual && atual.sem.includes(i.id)).map((i) => i.id);
  const instalacao = { agentes, sem: [...disponiveis.filter((i) => !itens.includes(i.id)).map((i) => i.id), ...ocultos], repositorios };

  // 5. Plano e confirmação.
  let ops;
  try {
    ops = planejarInstalacao(raiz, instalacao, claudeGlobal);
  } catch (e) {
    p.cancel(e.message);
    process.exit(1);
  }
  const vaiAplicar = ops.length > 0 || JSON.stringify(atual) !== JSON.stringify(instalacao);
  if (!vaiAplicar) {
    p.log.success('Tudo já está instalado e em dia.');
  } else {
    const linhas = [`Pasta dos repositórios: ${repositorios}`, ...ops.map((op) => {
      const texto = descreverOp(op);
      return op.tipo === 'remover' ? cor.red(texto) : op.backup ? cor.yellow(texto) : op.tipo === 'criar' ? cor.green(texto) : texto;
    })];
    p.note(linhas.join('\n'), 'O que vai mudar');
    if (opcoes.simular) { p.outro('Simulação concluída.'); return; }
    if (ops.some((op) => op.backup)) p.log.warn('Itens marcados com backup são copiados para .toolkit-backups/ antes de mudar.');
    if (!sair(await p.confirm({ message: 'Aplicar?', initialValue: true }))) {
      p.cancel('Nada foi alterado.');
      process.exit(0);
    }
    const backup = aplicar(raiz, instalacao, ops);
    p.log.success(`Instalado para ${descreverInstalacao(instalacao)}.`);
    if (backup) p.log.info(`Backups em ${cor.cyan(path.join(raiz, backup))}`);
  }

  // 6. Verificação e próximos passos.
  const verificacao = verificar(raiz);
  p.note(verificacao.map((i) => {
    const icone = { ok: cor.green('✓'), falha: cor.red('✗'), aviso: cor.yellow('·') }[i.estado];
    return `${icone} ${cor.dim(`${i.grupo}:`)} ${i.texto}`;
  }).join('\n'), 'Verificação');
  const passos = [`cd ${raiz}`];
  if (agentes.includes('claude')) passos.push(`claude   (${itens.includes('ponytail') ? 'aceite o hook e o plugin ponytail' : 'aceite o hook'} na primeira sessão)`);
  if (agentes.includes('codex')) passos.push('codex    (confie no projeto para carregar .codex/config.toml)');
  p.note(passos.join('\n'), 'Próximos passos');
  p.outro(`Informe o município na conversa, por exemplo: ${cor.cyan('"Vou trabalhar em Guaribas."')}`);
}

try {
  if (opcoes.escolha || opcoes.modo !== 'instalar' || !process.stdin.isTTY) {
    if (!opcoes.escolha && opcoes.modo === 'instalar') uso();
    direto();
  } else {
    await assistente();
  }
} catch (e) {
  console.error(`Toolkit: ${e.message}`);
  process.exit(1);
}
