import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const INICIO = '<!-- agent-toolkit:claude-global:inicio -->';
const FIM = '<!-- agent-toolkit:claude-global:fim -->';
const AGENTE = 'epublic-toolkit';
const MARCADOR_AGENTE = '<!-- agent-toolkit:agente-global -->';

function lerArquivo(arquivo) {
  const info = fs.lstatSync(arquivo, { throwIfNoEntry: false });
  if (info && !info.isFile()) throw new Error(`${arquivo} precisa ser um arquivo regular para a ativação global.`);
  return { arquivo, info, texto: info ? fs.readFileSync(arquivo, 'utf8') : '' };
}

function lerRaiz(texto) {
  const linha = /^Raiz do Toolkit: (.+)$/m.exec(texto);
  try {
    const raiz = JSON.parse(linha?.[1] || 'null');
    return typeof raiz === 'string' && path.isAbsolute(raiz) ? raiz : null;
  } catch { return null; }
}

function lerClaudeGlobal() {
  const diretorio = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const estado = lerArquivo(path.resolve(diretorio, 'CLAUDE.md'));
  const { arquivo, texto } = estado;
  const agente = path.resolve(diretorio, 'agents', `${AGENTE}.md`);
  const marcadores = [...texto.matchAll(/^<!-- agent-toolkit:claude-global:(inicio|fim) -->(?=\r?$)/gm)];
  if (!marcadores.length) return { ...estado, agente, bloco: null };

  const [inicio, fim] = marcadores;
  if (marcadores.length !== 2 || inicio[1] !== 'inicio' || fim[1] !== 'fim') {
    throw new Error(`Marcadores do Agent Toolkit inválidos em ${arquivo}.`);
  }
  const de = inicio.index;
  const ate = fim.index + FIM.length;
  const conteudo = texto.slice(de, ate);
  const raiz = lerRaiz(conteudo);
  if (!raiz) {
    throw new Error(`Raiz do Agent Toolkit inválida em ${arquivo}.`);
  }
  return { ...estado, agente, bloco: { de, ate, raiz, conteudo } };
}

export function consultarClaudeGlobal() {
  const { arquivo, agente, bloco } = lerClaudeGlobal();
  const pronto = Boolean(bloco?.conteudo.includes(`Definição do agente: ${JSON.stringify(agente)}`)
    && raizDoAgente(lerArquivo(agente).texto) === bloco.raiz);
  return { arquivo, agente, raiz: bloco?.raiz ?? null, pronto };
}

function raizDoAgente(texto) {
  return texto.split(/\r?\n/).includes(MARCADOR_AGENTE) ? lerRaiz(texto) : null;
}

function conferirArquivo({ arquivo, info, texto }) {
  const atual = lerArquivo(arquivo);
  if (Boolean(atual.info) !== Boolean(info) || atual.texto !== texto) {
    throw new Error(`${arquivo} mudou desde a prévia. Rode o instalador novamente.`);
  }
}

function operacao(anterior, novo, detalhe, antesDeAplicar = () => {}) {
  const { arquivo, info, texto } = anterior;
  if (novo === texto) return null;
  return {
    tipo: novo === null ? 'remover' : info ? 'alterar' : 'criar',
    caminho: arquivo,
    detalhe,
    aplicar() {
      antesDeAplicar();
      conferirArquivo(anterior);
      if (novo === null) {
        fs.unlinkSync(arquivo);
        return;
      }
      const pasta = path.dirname(arquivo);
      fs.mkdirSync(pasta, { recursive: true });
      const temporario = fs.mkdtempSync(path.join(pasta, '.agent-toolkit-'));
      try {
        const parcial = path.join(temporario, path.basename(arquivo));
        fs.writeFileSync(parcial, novo, { mode: info ? info.mode & 0o777 : 0o600 });
        conferirArquivo(anterior);
        fs.renameSync(parcial, arquivo);
      } finally {
        fs.rmSync(temporario, { recursive: true, force: true });
      }
    },
  };
}

/** Planeja o agente antes do ponteiro na ativação e retira o ponteiro primeiro na desativação. */
export function planejarClaudeGlobal(raiz, ativar) {
  const claude = lerClaudeGlobal();
  const { agente, texto, bloco } = claude;
  const quebra = texto.includes('\r\n') ? '\r\n' : '\n';
  if (!ativar && bloco && bloco.raiz !== raiz) return [];

  const definicao = lerArquivo(agente);
  const proprietario = raizDoAgente(definicao.texto);
  if (!ativar) {
    let novo = texto;
    if (bloco) {
      const separador = quebra.repeat(2);
      const de = texto.slice(0, bloco.de).endsWith(separador) ? bloco.de - separador.length : bloco.de;
      const ate = texto.startsWith(quebra, bloco.ate) ? bloco.ate + quebra.length : bloco.ate;
      novo = texto.slice(0, de) + texto.slice(ate);
    }
    return [operacao(claude, novo, 'retirar a referência ao agente ePublic'),
      proprietario === raiz ? operacao(definicao, null, 'remover o agente ePublic') : null].filter(Boolean);
  }

  if (definicao.info && !proprietario) {
    throw new Error(`Já existe um agente pessoal em ${agente}. Libere esse nome antes de ativar o Toolkit.`);
  }
  const fonte = ['---', `name: ${AGENTE}`,
    'description: Trabalha em tarefas dos municípios ePublic conforme as regras e os perfis do Toolkit.',
    'model: inherit', '---', '', MARCADOR_AGENTE, `Raiz do Toolkit: ${JSON.stringify(raiz)}`, '',
    'Leia `AGENTS.md` na raiz do Toolkit e siga as instruções desse arquivo para a tarefa recebida.',
    'Localize `.toolkit-instalado`, o perfil municipal e a documentação a partir dessa raiz. Confira os repositórios e as instruções locais antes de editar.',
    'Use o município, o objetivo e o escopo informados pelo usuário. Se faltar contexto necessário, devolva a pendência à sessão principal.', ''].join('\n');
  const ponteiro = [INICIO, '## Agent Toolkit ePublic', '',
    'Quando um pedido de desenvolvimento mencionar um município, como Vera Mendes, confira se há um perfil correspondente em `municipios/*/perfil.md` na raiz do Toolkit.',
    `Para um município com perfil ou um pedido explícito sobre ePublic, use o agente \`${AGENTE}\` e passe a ele o objetivo e o escopo autorizados pelo usuário.`,
    `Definição do agente: ${JSON.stringify(agente)}`, `Raiz do Toolkit: ${JSON.stringify(raiz)}`, FIM].join(quebra);
  const novo = bloco
    ? texto.slice(0, bloco.de) + ponteiro + texto.slice(bloco.ate)
    : texto + (texto ? quebra.repeat(2) : '') + ponteiro + quebra;
  return [
    operacao(definicao, fonte, 'instalar o agente ePublic', () => conferirArquivo(claude)),
    operacao(claude, novo, `apontar para o agente ${AGENTE}${bloco && bloco.raiz !== raiz ? ` no lugar de ${bloco.raiz}` : ''}`,
      () => conferirArquivo({ arquivo: agente, info: true, texto: fonte })),
  ].filter(Boolean);
}
