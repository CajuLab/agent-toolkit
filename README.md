# agent-toolkit

Um toolkit para todos os municípios. O agente lê as regras gerais, o perfil do município e a referência de API ou Web necessária à tarefa.

```text
agent-toolkit/
├── AGENTS.md              # instruções de desenvolvimento dos projetos ePublic
├── docs/
│   ├── arquitetura.md     # responsabilidades das camadas e integração API/Web
│   ├── api.md             # padrões compartilhados da API
│   ├── web.md             # padrões compartilhados da Web
│   └── adr/               # modelo e decisões comuns
├── municipios/
│   └── <slug>/
│       ├── perfil.md      # perfil municipal
│       └── docs/adr/      # decisões municipais
├── skills/                # skills (fonte única para Claude e Codex)
├── agentes/               # agentes, como o revisor (fonte única)
├── bin/, lib/            # instalador (npx github:RegisJrdev/agent-toolkit)
├── instalar.sh            # atalho para o instalador sem perguntas
└── atualizar-toolkit.sh   # atualização da main ao iniciar sessão
```

## Instalação

Com Node.js 16 ou superior (recomendado: 22) e Git, rode em qualquer pasta:

```bash
npx github:RegisJrdev/agent-toolkit
```

O assistente:
1. Usa o checkout atual, se você estiver dentro do toolkit. Senão, pergunta onde instalar (sugere `~/agent-toolkit`) e clona o repositório lá.
2. Pergunta em qual pasta estão os repositórios municipais. Sugere `~/repositorios` na primeira instalação e a pasta salva nas próximas.
3. Pergunta para quais agentes instalar: Claude Code, Codex ou os dois. Já vêm marcados os que têm a CLI instalada.
   - Para Claude Code, oferece ativar o Toolkit em sessões abertas fora do checkout. A opção começa desativada.
4. Pergunta o que instalar. Tudo vem marcado; desmarque o que não quiser:
   - cada skill de `skills/`;
   - cada agente de `agentes/`;
   - o MCP Context7;
   - a atualização automática;
   - o plugin ponytail, só no Claude Code.
5. Mostra a pasta dos repositórios e os arquivos a criar, alterar ou remover. Pede confirmação.
6. Instala, verifica e mostra os próximos passos.

A pasta e as escolhas de instalação ficam registradas localmente em `.toolkit-instalado`. A atualização automática preserva essas escolhas. Itens novos do toolkit entram marcados.

O toolkit precisa ficar num clone Git, porque o hook de atualização faz `git fetch` na `main`. Por isso o assistente clona em vez de rodar a partir do cache do npm.

A partir das fontes neutras, são gerados os arquivos no formato de cada agente:

| Fonte | Claude Code | Codex |
|---|---|---|
| `AGENTS.md` | `CLAUDE.md` (`@AGENTS.md`, versionado) | lido nativamente |
| `skills/<nome>/` | link em `.claude/skills/` | link em `.agents/skills/` |
| `agentes/revisor.md` | link em `.claude/agents/` | `.codex/agents/revisor.toml` gerado |
| MCP Context7 | `.mcp.json` | `.codex/config.toml` |
| Hook de atualização | `.claude/settings.json` | `.codex/config.toml` |
| Plugin [ponytail](https://github.com/DietrichGebert/ponytail) | `.claude/settings.json` | não disponível (o Codex não tem plugins) |

Os arquivos gerados ficam fora do Git; edite sempre as fontes. Instalar de novo com outra escolha remove o que foi gerado para o agente não escolhido.

Configurações próprias são preservadas:
- **JSON:** em `.claude/settings.json` e `.mcp.json`, o instalador inclui ou retira só o hook, o MCP e o plugin do toolkit. Seus hooks, permissões, plugins e outros MCPs continuam lá.
- **Arquivos não gerados pelo toolkit:** são copiados para `.toolkit-backups/<data>/` antes de serem substituídos. Isso vale para um `.codex/config.toml` seu ou para uma pasta com o nome de uma skill.
- **JSON inválido:** se um dos JSON estiver inválido, o instalador para sem alterar nada.

O ponytail orienta o Claude Code a escolher a solução mais simples que funcione. Na primeira sessão na pasta do toolkit, o Claude Code pede para confiar no marketplace e instalar o plugin. As regras de validação do `AGENTS.md` continuam valendo.

### Sem perguntas

Dentro do toolkit, `instalar.sh` chama o mesmo instalador sem o assistente:

| Comando | O que faz |
|---|---|
| `bash instalar.sh ambos` | Instala para `claude`, `codex` ou `ambos`, mantendo os itens que ficaram de fora na instalação anterior |
| `bash instalar.sh ambos --repositorios="/caminho/Projetos Municipais"` | Instala e registra a pasta que contém os diretórios dos municípios |
| `bash instalar.sh claude --sem=ponytail,context7` | Instala deixando itens de fora (ids: `skill:<nome>`, `agente:<nome>`, `context7`, `atualizacao`, `ponytail`) |
| `bash instalar.sh ambos --simular` | Mostra o que seria criado, alterado ou removido, sem escrever nada |
| `bash instalar.sh --verificar` | Confere CLIs, arquivos gerados, confiança do projeto no Codex e repositórios sem perfil, sem alterar nada |
| `bash instalar.sh --atualizar` | Regera para os agentes já instalados (usado pelo hook de atualização) |
| `bash instalar.sh --atualizar --repositorios="$HOME/projetos/municipios"` | Altera a pasta dos repositórios e mantém os agentes e itens selecionados |
| `bash instalar.sh --atualizar --claude-global` | Ativa o uso em qualquer sessão do Claude Code. Requer uma instalação que inclua o Claude Code |
| `bash instalar.sh --atualizar --sem-claude-global` | Retira o agente global e a referência deste checkout |

Para desenvolver o instalador, rode `npm install` e `npm test` (testes numa cópia temporária do toolkit). O código fica em `bin/` (assistente) e `lib/nucleo.mjs` (instalação, sem dependências).

O Codex só carrega `.codex/config.toml` (MCP, hook e agentes) quando o projeto está marcado como confiável e pode pedir aprovação do hook na primeira execução.

### Instalação pela IA

Em vez de rodar o script, abra o Claude Code ou o Codex na pasta do toolkit e peça: **“Leia a seção Instalação pela IA do README e configure o toolkit.”**

Instruções para o agente:

1. **Detecte o ambiente sem alterar nada.**
   - Veja quais CLIs estão instaladas (`command -v claude codex node git`).
   - Se `.toolkit-instalado` existir, rode `bash instalar.sh --verificar`.
2. **Proponha um plano e aguarde a confirmação.**
   - Escolha `claude`, `codex` ou `ambos` com base nas CLIs encontradas.
   - Se o usuário indicar outra pasta para os repositórios, passe `--repositorios="<caminho>"` na simulação e na aplicação.
   - Se o usuário solicitar uso global no Claude Code, passe `--claude-global` na simulação e na aplicação. Mostre os caminhos do agente e do `CLAUDE.md` pessoal.
   - Rode `bash instalar.sh <escolha> --simular` e mostre a pasta dos repositórios e os arquivos a criar, alterar, remover ou copiar para o backup.
   - Liste o que ficará pendente com o usuário.

   Não instale nada antes da resposta.
3. **Aplique somente pelo script.** Rode `bash instalar.sh <escolha>`. Não escreva à mão os arquivos que o script gera.
4. **Verifique.** Rode `bash instalar.sh --verificar` e mostre o resultado, incluindo a pasta de backups, se houver.
5. **Informe o que fica com o usuário.**
   - Marcar o projeto como confiável no Codex.
   - Aprovar o hook na primeira execução.
   - Reiniciar a sessão para carregar hooks, skills e agentes.
   - Clonar os repositórios que faltarem em `<pasta-base>/<slug>/`.
   - Instalar ou autenticar as CLIs ausentes.

Limites: não instale nem autentique CLIs, não clone repositórios e não faça commit. Alterações globais exigem solicitação do usuário e se limitam ao agente ePublic e ao bloco que aponta para ele no `CLAUDE.md` pessoal.

## Iniciar uma sessão

O toolkit fica fora dos repositórios de aplicação. Inicie a sessão nesta pasta para carregar as instruções, skills e agentes do projeto. Para começar em outra pasta no Claude Code, use a [ativação global](#usar-em-qualquer-sessão-do-claude-code) ou informe o caminho do `AGENTS.md` na conversa.

Informe o município na conversa, por exemplo: **“No município Guaribas, ajuste o relatório de planejamento semestral.”** Ele consulta [o perfil de Guaribas](municipios/guaribas/perfil.md), [as regras de API](docs/api.md) e os arquivos indicados.

Se não informar o município, o agente apresenta os perfis disponíveis em `municipios/*/perfil.md` e pergunta qual deseja usar antes de trabalhar na API ou na Web. Usa um seletor quando a ferramenta oferecer esse recurso; caso contrário, pergunta no chat. Mesmo com apenas uma opção, aguarda sua escolha.

A escolha vale durante a sessão e pode ser trocada pela conversa. Dois chats podem trabalhar em municípios diferentes. Cada nova sessão faz sua própria escolha, sem executar script nem gerar arquivo local. Tarefas gerais no toolkit não exigem município.

### Usar em qualquer sessão do Claude Code

Ative a opção no assistente do `npx` ou rode `bash instalar.sh ambos --claude-global`. O instalador cria `~/.claude/agents/epublic-toolkit.md` e registra o caminho absoluto desse agente em um bloco do `~/.claude/CLAUDE.md`, preservando as demais instruções. Se `CLAUDE_CONFIG_DIR` estiver definido, os dois arquivos ficam nesse diretório. Só um checkout fica associado ao agente global por vez. O comando `bash instalar.sh --verificar` mostra o estado da ativação.

Abra uma nova sessão em qualquer pasta e peça **“Em Vera Mendes, analise o relatório de frequência.”** O bloco orienta o Claude a usar o agente `epublic-toolkit`. O agente lê o `AGENTS.md` do checkout escolhido e localiza os repositórios pela configuração desse Toolkit. As permissões de acesso do Claude continuam valendo. Skills, MCPs, plugins e hooks permanecem instalados no checkout do Toolkit.

## Acesso aos projetos

Abra o Claude Code pela CLI na pasta do toolkit:

```bash
cd /caminho/para/agent-toolkit
claude
```

Informe o município na conversa, por exemplo: **“Vou trabalhar em Vera Mendes.”** O agente procura os projetos neste padrão:

```text
<pasta-base>/<municipio>/<municipio>-api
<pasta-base>/<municipio>/<municipio>-web
```

O Toolkit usa a pasta-base configurada na instalação. Instalações antigas e checkouts sem configuração usam `~/repositorios`. O comando `bash instalar.sh --verificar` mostra o caminho configurado.

O nome do município é o slug do perfil. O agente valida os diretórios necessários e continua; só pergunta se o caminho esperado não existir ou não estiver acessível. Não procura nomes alternativos nem outras pastas por conta própria. Um caminho informado explicitamente por você continua tendo prioridade.

Os caminhos valem durante a sessão. As permissões de acesso continuam sendo controladas pelo agente utilizado; autorize o acesso à pasta do projeto quando solicitado. Em outro agente, forneça `AGENTS.md` e os caminhos locais. O Claude Code consulta atualizações do toolkit ao iniciar ou retomar a sessão, conforme a seção abaixo.

## Arquitetura comum

[docs/arquitetura.md](docs/arquitetura.md) define responsabilidades de Controllers, FormRequests, Actions, Services, models, páginas, componentes e services HTTP. Também cobre contexto escolar, transações, contrato API/Web e evolução do legado. É lida ao planejar, implementar ou revisar módulos novos ou mudar responsabilidades entre camadas; particularidades ficam no perfil municipal.

Os ADRs ficam versionados no Toolkit. Decisões comuns ficam em `docs/adr/` e decisões de um município em `municipios/<slug>/docs/adr/`, usando o slug do perfil. Consulte o [fluxo de ADRs](docs/arquitetura.md#registros-de-decisão-de-arquitetura-adrs) e use o [modelo](docs/adr/modelo.md) quando a criação de um registro for solicitada.

## O que vai em cada perfil

Caminhos de referência dos checkouts analisados, versões declaradas, ferramentas/comandos que variam, particularidades e referências ao código. Cada município mantém um único arquivo `municipios/<slug>/perfil.md`, incluindo [Vera Mendes](municipios/vera-mendes/perfil.md). O perfil descreve o checkout analisado; confirme diferenças quando mudar de revisão. Documentação extra e ADRs só são criadas quando solicitadas.

Para adicionar um município, crie `municipios/<slug>/perfil.md` seguindo um perfil existente e prepare `municipios/<slug>/docs/adr/` com um `.gitkeep` enquanto a pasta estiver vazia. Mantenha seus repositórios em `<pasta-base>/<slug>/<slug>-api` e `<pasta-base>/<slug>/<slug>-web`. Não copie o toolkit.

## Agente revisor opcional

O [revisor](agentes/revisor.md) chama o **outro** agente de código pela CLI para revisar as alterações locais, sem corrigir arquivos: no Claude Code ele chama o Codex (`codex exec`, sandbox `read-only`); no Codex ele chama o Claude Code (`claude -p` em modo plan, sem ferramentas de edição). Peça: **“Use o agente revisor para revisar estas alterações.”** Ele usa o município da sessão.

Não há modelo fixo: a revisão usa o modelo e o esforço padrão configurados na CLI chamada. Um modelo só é passado se você pedir explicitamente. É necessário ter a outra CLI instalada e autenticada; sem ela, o revisor informa que a revisão não ocorreu e o desenvolvimento segue normalmente. A execução consome o uso da conta configurada na CLI chamada. Evite alterar os arquivos enquanto a revisão está em andamento.

## Publicar tarefa

A skill [publicar-tarefa](skills/publicar-tarefa/SKILL.md) confere o ticket, a branch municipal, as alterações e as validações; publica somente a tarefa e abre ou reutiliza o PR para `homologacao`. Não faz merge nem deploy manual.

Depois da instalação, a skill é descoberta nativamente pelos dois agentes. No Claude Code, use `/publicar-tarefa`; em ambos, pode pedir **“Publique a tarefa #7304”**. O município e o repo são os confirmados na sessão.

## Replicar correção entre municípios

A skill [replicar-correcao](skills/replicar-correcao/SKILL.md) leva uma correção feita no município da sessão para os demais. Em cada um, verifica se o defeito existe e se o contexto é o mesmo (uma chamada inútil em um município pode ser usada em outro), mostra a triagem para confirmação, aplica em branch própria e entrega um relatório com os municípios resolvidos e o motivo dos não resolvidos. Não commita nem abre PR; para isso, use `publicar-tarefa` em cada município.

No Claude Code, use `/replicar-correcao`; em ambos, pode pedir **“Replique esta correção para os outros municípios”**.

## Aplicação das regras

A leitura das regras e a atualização da documentação são orientadas pelo `AGENTS.md` e executadas pelo agente durante a tarefa. Não há hooks de verificação das regras; o único hook é o de atualização do toolkit ao iniciar a sessão.

## Manutenção do toolkit

O `AGENTS.md` orienta o desenvolvimento dos projetos ePublic: visão geral, localização dos repos, comandos, validação e workflow. Este README explica como usar e manter a instalação compartilhada.

Mantenha os padrões comuns em `docs/api.md`, `docs/web.md` e `docs/arquitetura.md`. Cada município tem um único perfil em `municipios/<slug>/perfil.md`, sem repetir regras comuns. Crie documentação extra ou ADRs somente quando solicitados. Mudanças relevantes nas instruções devem atualizar o arquivo correspondente na mesma tarefa.

## Atualização automática

O hook `SessionStart` (Claude Code e Codex, conforme a instalação) executa `atualizar-toolkit.sh` ao iniciar, retomar ou limpar uma sessão aberta nesta pasta. Ele busca `origin/main` e aplica somente fast-forward quando o checkout está na `main` e sem alterações locais. Não cria commits, não faz push e não descarta mudanças. Falhas de rede, divergências ou trabalho local fazem a atualização ser pulada com aviso.

A atualização vale apenas para este toolkit, não para APIs ou Webs municipais. O hook tem limite de 30 segundos. Se houver atualização, o script regera os arquivos instalados (`instalar.sh --atualizar`) e o agente recebe instrução para reler o AGENTS; alterações de hooks ou definições de agentes podem exigir reiniciar a sessão. A recarga de skills usa o recurso `reloadSkills` das versões compatíveis do Claude Code. Veja a [referência de SessionStart](https://code.claude.com/docs/en/hooks#sessionstart).

Para executar manualmente, use `bash atualizar-toolkit.sh`. O hook só existe depois de rodar `instalar.sh`.
