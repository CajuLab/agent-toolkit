// Testes do instalador numa cópia temporária do toolkit. Rode com: npm test
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { agentesDaEscolha, aplicar, lerMarcador, planejar as planejarNucleo, verificar } from '../lib/nucleo.mjs';

const origem = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'toolkit-teste-'));
for (const item of ['AGENTS.md', 'municipios', 'skills', 'agentes', 'lib', 'bin', 'instalar.sh']) {
  fs.cpSync(path.join(origem, item), path.join(raiz, item), { recursive: true });
}
fs.mkdirSync(path.join(raiz, '.git'));
const abs = (p) => path.join(raiz, p);
const json = (p) => JSON.parse(fs.readFileSync(abs(p), 'utf8'));
const escrever = (p, t) => { fs.mkdirSync(path.dirname(abs(p)), { recursive: true }); fs.writeFileSync(abs(p), t); };
const inst = (escolha, sem = []) => ({ agentes: agentesDaEscolha(escolha), sem });
const planejar = (r, escolha, sem) => planejarNucleo(r, inst(escolha, sem));
const instalar = (escolha, sem) => aplicar(raiz, inst(escolha, sem), planejar(raiz, escolha, sem));
const backups = () => (fs.existsSync(abs('.toolkit-backups')) ? fs.readdirSync(abs('.toolkit-backups')) : []);
let total = 0;
const teste = (nome, fn) => { fn(); total += 1; console.log(`✓ ${nome}`); };

try {
  teste('preserva configurações próprias e faz backup do que não é do toolkit', () => {
    escrever('.claude/settings.json', '{"permissions":{"allow":["Bash(ls)"]},"enabledPlugins":{"caveman@caveman":true}}');
    escrever('.mcp.json', '{"mcpServers":{"meu":{"type":"http","url":"http://x"}}}');
    escrever('.codex/config.toml', 'model = "o3"\n');
    escrever('.claude/skills/publicar-tarefa/nota.md', 'minha');
    const backup = instalar('ambos');
    const s = json('.claude/settings.json');
    assert.deepEqual(s.permissions, { allow: ['Bash(ls)'] });
    assert.equal(s.enabledPlugins['caveman@caveman'], true);
    assert.equal(s.enabledPlugins['ponytail@ponytail'], true);
    assert.match(JSON.stringify(s.hooks), /atualizar-toolkit\.sh/);
    assert.ok(json('.mcp.json').mcpServers.meu && json('.mcp.json').mcpServers.context7);
    assert.ok(fs.lstatSync(abs('.claude/skills/publicar-tarefa')).isSymbolicLink());
    assert.ok(fs.existsSync(abs('.claude/agents/revisor.md')));
    assert.ok(fs.readFileSync(abs('.codex/agents/revisor.toml'), 'utf8').includes('name = "revisor"'));
    assert.ok(backup);
    assert.equal(fs.readFileSync(abs(`${backup}/.codex/config.toml`), 'utf8'), 'model = "o3"\n');
    assert.equal(fs.readFileSync(abs(`${backup}/.claude/skills/publicar-tarefa/nota.md`), 'utf8'), 'minha');
    assert.deepEqual(lerMarcador(raiz), { agentes: ['claude', 'codex'], sem: [] });
  });

  teste('reinstalar sem mudanças não gera operações', () => {
    assert.deepEqual(planejar(raiz, 'ambos'), []);
  });

  teste('trocar para claude remove só o que é do Codex', () => {
    instalar('claude');
    assert.ok(!fs.existsSync(abs('.codex')));
    assert.ok(!fs.existsSync(abs('.agents')));
    assert.ok(json('.claude/settings.json').enabledPlugins['ponytail@ponytail']);
  });

  teste('trocar para codex retira as chaves do toolkit e mantém as do usuário', () => {
    instalar('codex');
    const s = json('.claude/settings.json');
    assert.deepEqual(s, { permissions: { allow: ['Bash(ls)'] }, enabledPlugins: { 'caveman@caveman': true } });
    assert.deepEqual(json('.mcp.json'), { mcpServers: { meu: { type: 'http', url: 'http://x' } } });
    assert.ok(!fs.existsSync(abs('.claude/skills')));
    assert.ok(fs.existsSync(abs('.codex/config.toml')));
  });

  teste('config.toml alheio é mantido ao instalar só para claude', () => {
    escrever('.codex/config.toml', 'model = "o3"\n');
    instalar('claude');
    assert.equal(fs.readFileSync(abs('.codex/config.toml'), 'utf8'), 'model = "o3"\n');
    fs.rmSync(abs('.codex'), { recursive: true });
  });

  teste('JSON inválido interrompe antes de alterar qualquer arquivo', () => {
    const antes = fs.readFileSync(abs('.claude/settings.json'), 'utf8');
    escrever('.mcp.json', '{x');
    assert.throws(() => planejar(raiz, 'ambos'), /não é um objeto JSON válido/);
    assert.equal(fs.readFileSync(abs('.claude/settings.json'), 'utf8'), antes);
    escrever('.mcp.json', '{}');
  });

  teste('instalações seguidas não misturam backups', () => {
    instalar('ambos');
    escrever('.codex/config.toml', 'x = 1\n');
    instalar('ambos');
    escrever('.codex/config.toml', 'y = 2\n');
    instalar('ambos');
    const conteudos = backups().map((b) => abs(`.toolkit-backups/${b}/.codex/config.toml`)).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, 'utf8'));
    assert.ok(conteudos.includes('x = 1\n') && conteudos.includes('y = 2\n'));
  });

  teste('remove link quebrado de skill que não existe mais', () => {
    fs.symlinkSync('../../skills/antiga', abs('.claude/skills/antiga'));
    instalar('ambos');
    assert.ok(!fs.existsSync(abs('.claude/skills/antiga')) && !fs.lstatSync(abs('.claude/skills'), { throwIfNoEntry: false })?.isFile());
    assert.throws(() => fs.lstatSync(abs('.claude/skills/antiga')));
  });

  teste('verificar aponta arquivo desatualizado e passa depois de reinstalar', () => {
    fs.rmSync(abs('.mcp.json'));
    assert.ok(verificar(raiz).some((i) => i.estado === 'falha' && i.texto.includes('.mcp.json')));
    instalar('ambos');
    assert.ok(!verificar(raiz).some((i) => i.grupo === 'Arquivos gerados' && i.estado === 'falha'));
  });

  teste('verificar descobre o perfil dentro da pasta municipal', () => {
    const pastaPessoal = abs('pasta-pessoal-teste');
    fs.mkdirSync(path.join(pastaPessoal, 'repositorios', 'araioses', 'araioses-api'), { recursive: true });
    escrever('municipios/sem-perfil/docs/adr/.gitkeep', '');
    fs.mkdirSync(path.join(pastaPessoal, 'repositorios', 'sem-perfil'), { recursive: true });

    const caminhoPessoalOriginal = os.homedir;
    os.homedir = () => pastaPessoal;
    try {
      const avisos = verificar(raiz)
        .filter((item) => item.grupo === 'Repositórios' && item.estado === 'aviso')
        .map((item) => item.texto);
      assert.ok(!avisos.some((texto) => texto.startsWith('araioses:')));
      assert.ok(avisos.includes('guaribas: perfil sem repositório local'));
      assert.ok(avisos.includes('sem-perfil: repositório sem perfil em municipios/'));
    } finally {
      os.homedir = caminhoPessoalOriginal;
    }
  });

  teste('instalar.sh --atualizar regera e --simular não escreve', () => {
    fs.rmSync(abs('.claude/agents/revisor.md'));
    const sim = execFileSync('bash', [abs('instalar.sh'), 'ambos', '--simular'], { cwd: raiz, encoding: 'utf8' });
    assert.match(sim, /\+ \.claude\/agents\/revisor\.md/);
    assert.ok(!fs.existsSync(abs('.claude/agents/revisor.md')));
    execFileSync('bash', [abs('instalar.sh'), '--atualizar'], { cwd: raiz, encoding: 'utf8' });
    assert.ok(fs.existsSync(abs('.claude/agents/revisor.md')));
  });

  teste('atualiza instalação feita pelo instalar.sh antigo', () => {
    // O instalador antigo gerava o revisor.toml sem cabeçalho e o .mcp.json em formato compacto.
    fs.writeFileSync(abs('.codex/agents/revisor.toml'), 'name = "revisor"\n');
    fs.writeFileSync(abs('.mcp.json'), '{"mcpServers":{"context7":{"type":"http","url":"https://mcp.context7.com/mcp"}}}');
    const ops = planejar(raiz, 'ambos');
    assert.ok(ops.some((op) => op.caminho === '.codex/agents/revisor.toml' && op.backup));
    instalar('ambos');
    assert.deepEqual(planejar(raiz, 'ambos'), []);
  });

  teste('itens desmarcados ficam de fora e são registrados', () => {
    instalar('ambos', ['ponytail', 'skill:publicar-tarefa', 'context7']);
    const s = json('.claude/settings.json');
    assert.equal(s.enabledPlugins['ponytail@ponytail'], undefined);
    assert.match(JSON.stringify(s.hooks), /atualizar-toolkit\.sh/);
    // O .mcp.json só tinha o Context7; sem ele, o arquivo é removido.
    assert.ok(!fs.existsSync(abs('.mcp.json')));
    assert.throws(() => fs.lstatSync(abs('.claude/skills/publicar-tarefa')));
    assert.throws(() => fs.lstatSync(abs('.agents/skills/publicar-tarefa')));
    assert.ok(!fs.readFileSync(abs('.codex/config.toml'), 'utf8').includes('context7'));
    assert.deepEqual(lerMarcador(raiz).sem, ['ponytail', 'skill:publicar-tarefa', 'context7']);
    assert.ok(!verificar(raiz).some((i) => i.grupo === 'Arquivos gerados' && i.estado === 'falha'));
  });

  teste('--atualizar respeita os itens desmarcados', () => {
    fs.rmSync(abs('.claude/agents/revisor.md'));
    execFileSync('bash', [abs('instalar.sh'), '--atualizar'], { cwd: raiz, encoding: 'utf8' });
    assert.ok(fs.existsSync(abs('.claude/agents/revisor.md')));
    assert.equal(json('.claude/settings.json').enabledPlugins['ponytail@ponytail'], undefined);
  });

  teste('sem nenhum item do Codex, o config.toml gerado é removido', () => {
    instalar('ambos', ['context7', 'atualizacao']);
    assert.ok(!fs.existsSync(abs('.codex/config.toml')));
    assert.ok(fs.existsSync(abs('.codex/agents/revisor.toml')));
  });

  teste('lê o marcador no formato antigo', () => {
    fs.writeFileSync(abs('.toolkit-instalado'), 'claude\n');
    assert.deepEqual(lerMarcador(raiz), { agentes: ['claude'], sem: [] });
  });

  console.log(`\n${total} testes passaram.`);
} finally {
  fs.rmSync(raiz, { recursive: true, force: true });
}
