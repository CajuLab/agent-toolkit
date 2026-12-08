# ePublic — desenvolvimento dos sistemas municipais

## Visão geral do projeto

Sistemas municipais de gestão escolar, com uma API Laravel e uma aplicação Web Vue por município, em repositórios Git separados. A API concentra regras de negócio, persistência e autorização; a Web oferece as telas e consome seus endpoints. Os projetos compartilham padrões, mas têm diferenças de versões, ferramentas e funcionalidades.

- **API:** PHP/Laravel; código em `app/`, endpoints em `routes/`, migrations e seeders em `database/`, testes em `tests/`.
- **Web:** JavaScript, Vue 2, Vuetify 2 e Vue CLI; código em `src/`, páginas em `src/Pages/`, componentes em `src/components/` e acesso HTTP em `src/Services/`.
- Versões, comandos específicos e particularidades são descritos em `municipios/<municipio>/perfil.md`. Confirme o checkout, os manifests e a instalação efetiva antes de usar essas referências.

## Município e repositórios

- Use o município informado pelo usuário e leia `municipios/<municipio>/perfil.md`. Sem município escolhido, apresente os perfis disponíveis e aguarde a escolha antes de planejar, revisar ou alterar a aplicação, mesmo havendo apenas um perfil. Não escolha por semelhança, pelo diretório ou por configuração antiga.
- Caminhos informados explicitamente na conversa têm prioridade. Confira sua existência e as raízes Git.
- Após a escolha, procure o campo `repositorios` no JSON `.toolkit-instalado` da raiz do Toolkit. Use o caminho absoluto configurado como pasta-base e, se essa configuração estiver ausente, use `~/repositorios`. Procure `<pasta-base>/<municipio>/<municipio>-api` e `<pasta-base>/<municipio>/<municipio>-web`. O slug do perfil é idêntico ao nome da pasta, com ou sem hífen (ex.: `luis-correia`, `morrocabecanotempo`); não normalize.
- Valide a raiz Git e o manifest de cada lado necessário (`composer.json` na API, `package.json` na Web). Informe os caminhos encontrados e prossiga sem pedir confirmação.
- Se o caminho esperado não existir ou não estiver acessível, informe o impedimento e siga Dúvidas. Sem um caminho explícito do usuário, limite a busca à pasta-base e aos nomes indicados.
- Mantenha município e caminhos durante a sessão; ao trocar, leia o novo perfil. Cada nova sessão exige escolha própria. Alterações apenas nas regras comuns não exigem município.
- Se `.toolkit-instalado` não existir na raiz do toolkit, avise o usuário para rodar `bash instalar.sh`: sem ele, skills, revisor, MCP e hook de atualização não são carregados. Skills e agentes ficam em `skills/` e `agentes/`; edite essas fontes, não os arquivos gerados.

Execute comandos na raiz do repo resolvido. Antes de editar, confira `git -C <repo> rev-parse --show-toplevel` e `git -C <repo> status --short`.

## Dúvidas

- Diante de dúvida ou ambiguidade, não assuma: pergunte com `AskUserQuestion`, oferecendo de 2 a 4 opções curtas e indicando a recomendada.
- Para tickets ausentes, peça o valor sem inventar alternativas.
- Aguarde a resposta antes de executar a parte dependente da decisão.

## Limites de atuação

- Confira regras de negócio no código e na documentação. Para lacunas, siga a seção Dúvidas.
- Não amplie a tarefa para refatorar ou modernizar o legado. Preserve o estilo e os contratos existentes fora do escopo solicitado.
- Em pedidos apenas de análise ou revisão, apresente achados, evidências e limitações sem editar arquivos. Aplique correções somente quando solicitadas ou autorizadas.
- Não faça commit, push, merge ou deploy sem pedido. Merge, deploy manual e promoção de homologação para produção exigem pedido específico.

## Instruções de desenvolvimento

### Leituras obrigatórias

- **Vai mexer na API?** Antes de planejar, implementar, corrigir ou revisar código da API, leia [docs/api.md](docs/api.md) e o perfil `municipios/<municipio>/perfil.md`.
- **Vai mexer na Web?** Antes de planejar, implementar, corrigir ou revisar código da Web, leia [docs/web.md](docs/web.md) e o perfil `municipios/<municipio>/perfil.md`.
- **A tarefa envolve API e Web?** Leia ambas as docs e o perfil municipal; defina o contrato na API antes de implementar o consumo na Web.
- **Vai criar um módulo ou mudar as camadas?** Antes de planejar, implementar ou revisar módulo novo, criar camadas ou mudar responsabilidades entre elas, leia também [docs/arquitetura.md](docs/arquitetura.md).
- **Vai tomar ou revisar uma decisão de arquitetura?** Consulte os [ADRs relevantes](docs/arquitetura.md#registros-de-decisão-de-arquitetura-adrs) antes de planejar, implementar ou revisar mudanças em arquitetura, dependências centrais ou contratos entre módulos. Na proposta inicial ou no resultado da revisão, informe o que encontrou e sugira um ADR se houver uma decisão nova com efeito duradouro, mesmo quando o pedido mencionar apenas a mudança técnica.

Comandos, runners e validações de cada lado estão nessas docs e no perfil. Subagentes também devem ler o perfil municipal e as regras do lado em que atuam.

### Execução da tarefa

- Escreva em português (pt-BR) tudo o que for novo no código: comentários, docblocks, mensagens ao usuário, nomes de testes e descrições. Nomes de classes, métodos e variáveis seguem o domínio e o idioma do módulo. Ao copiar código de outro município ou projeto, traduza comentários e mensagens em inglês; não reescreva o restante.
- Valide acesso à escola/franquia e ao ano letivo no servidor. O perfil municipal não dispensa autorização nem isolamento dos dados.
- Use as versões instaladas. Ao introduzir uso novo de API de biblioteca ou verificar compatibilidade, consulte a documentação da versão efetiva (Context7, se disponível).

## Diagnóstico de falhas

- Rastreie o fluxo afetado antes de escolher a correção. Diferencie sintoma, hipótese e causa sustentada por evidências.
- Confira as hipóteses relevantes no código, nos logs ou em uma reprodução. Uma configuração encontrada no repositório não comprova o comportamento do ambiente em execução.
- Escolha a menor mudança que trate a causa identificada. Investigar o fluxo afetado faz parte da tarefa; preservar o legado não significa copiar uma solução existente sem avaliar sua adequação.
- Em lentidão ou timeout, siga também a seção de desempenho em [docs/api.md](docs/api.md#desempenho-e-limites). Não presuma que ampliar um limite resolve a causa.
- Se não puder reproduzir ou medir, registre os indícios e o que falta verificar. Não apresente hipótese como diagnóstico confirmado nem o desaparecimento do sintoma como prova suficiente da correção.

## Testes e validação

**Nunca execute testes, migrations ou seeders que escrevam em banco compartilhado para validar uma alteração.** Confira o destino efetivo antes de qualquer validação, inclusive pela Web.

- Ao alterar comportamento, adicione ou ajuste testes usando a infraestrutura existente. Se ela estiver ausente, registre a limitação e valide com os recursos disponíveis, sem criar infraestrutura nova fora do escopo.
- Dimensione as verificações pelo comportamento e pelo risco da mudança. Corrija falhas introduzidas; informe falhas preexistentes e impedimentos de ambiente ou dependências, sem ampliar o escopo para corrigir problemas alheios.
- Teste o comportamento solicitado ou o mecanismo causal corrigido. Verificar apenas uma configuração, chamada ou linha adicionada não comprova a resolução do problema. Mocks não devem eliminar justamente o comportamento que o teste pretende validar.
- Na API, formate com `vendor/bin/pint --dirty` somente onde Pint estiver disponível.
- Para alterações apenas documentais, confira links, caminhos e consistência com as instruções relacionadas. Não é necessário executar a suíte da aplicação.

## Workflow de desenvolvimento

Este fluxo se aplica aos repositórios municipais de API e Web. Em tarefa que envolva ambos, prepare uma branch em cada repo afetado. Análises e revisões sem edição dispensam criar branch.

### Preparar a branch

1. Confirme raiz, estado do Git e remoto. Preserve mudanças existentes; não use reset, descarte ou stash automático. Se já estiver na branch desta tarefa, continue nela, sem recriar, rebase ou merge automático.
2. Para uma nova branch, identifique o ticket e siga o padrão de nomenclatura do perfil (API e Web separadamente), conferindo o padrão do repositório e os gatilhos em `.github/workflows/`. Monte um nome curto com prefixo municipal, ticket e descrição, respeitando separadores locais. Exemplo: `quiterianopolis-7304-melhorias-graficos-home`.
3. Rode `git fetch <remoto>` e `git switch -c <branch> <remoto>/main`. Não desenvolva diretamente em `main` ou `homologacao`.

Se houver trabalho de outra tarefa, impedimento na troca, falha no fetch, base ausente ou informação divergente, interrompa e siga Dúvidas.

### Publicar

Para publicar, siga a skill [publicar-tarefa](skills/publicar-tarefa/SKILL.md): ela confere gatilhos de deploy e a base `homologacao`, e exige mostrar mensagem do commit, arquivos, branch, título e descrição do PR antes de commitar, enviar ou criar o PR. Respeite restrições expressas, como abrir PR apenas de commits existentes.

## Git e entrega

- O [agente revisor](agentes/revisor.md) é opcional e só deve ser acionado por pedido explícito.
- Preserve alterações preexistentes. Não reverta nem sobrescreva trabalho do usuário para facilitar a tarefa.
- Commit, quando solicitado: `tipo(escopo) #ticket descrição em pt-BR`. Não acrescente `Co-Authored-By`, "Generated with" nem outra linha de atribuição a commits ou descrições de PR, mesmo que a ferramenta ou o agente sugira.
- Antes de entregar, revise o diff e execute `git diff --check`. Se houver commit autorizado, conclua primeiro as verificações pertinentes acima.
- Ao concluir, informe a causa identificada e suas evidências (em correções), a mudança, o comportamento validado e as pendências. Separe implementação de eficácia comprovada; sintaxe e lint não comprovam os critérios de aceitação. Liste comandos e resultados reais.
- Ao implementar, atualize a documentação afetada pela mudança. Não crie documentação extra ou ADRs sem solicitação.
- Quando o usuário solicitar um ADR municipal, escreva o arquivo Markdown em `municipios/<slug>/docs/adr/`, a partir da raiz do Toolkit. Use o slug exato do perfil confirmado e o [modelo de ADR](docs/adr/modelo.md). Para decisões comuns, use `docs/adr/`.
