---
name: replicar-correcao
description: Replica uma correção já feita em um município para os demais municípios que herdaram o mesmo código, verificando em cada um se o problema existe e se o contexto é o mesmo, e gera um relatório do que foi e não foi replicado. Use quando o usuário pedir para replicar, propagar ou levar uma correção para outros municípios.
---

# Replicar correção entre municípios

Leve uma correção concluída no município de origem para os demais municípios, aplicando-a somente onde o mesmo problema existe no mesmo contexto. O código é herdado, mas cada município evoluiu: uma chamada desnecessária em um pode ser necessária em outro. Na dúvida, não aplique; registre o motivo.

Esta skill não commita, não faz push nem abre PR. Para publicar cada município, use [publicar-tarefa](../publicar-tarefa/SKILL.md) quando o usuário pedir.

## 1. Entender a correção de origem

- Leia o `AGENTS.md` da raiz do toolkit. Use o município de origem da sessão; se faltar, apresente os perfis e aguarde a escolha. Leia o perfil e `docs/api.md` e/ou `docs/web.md`, conforme o lado alterado.
- Identifique a correção: por padrão, o diff da branch atual contra `<remoto>/main` no repo de origem (commits e alterações locais). Se o usuário indicar commit, branch ou PR, use o indicado. Se houver mudanças de outras tarefas misturadas, pergunte o que faz parte da correção.
- Resuma, para usar como critério em todos os municípios:
  - **Problema:** sintoma e causa corrigida.
  - **Assinatura do código com defeito:** trechos, arquivos, classes, métodos, rotas ou chamadas que caracterizam o problema antes da correção.
  - **Premissas de contexto:** o que precisa ser verdade para a correção ser válida (ex.: o retorno da chamada removida não é usado; a tela não depende do campo; a regra de negócio é a mesma).
  - **Alteração:** o que muda, por arquivo.
- Mostre esse resumo ao usuário antes de seguir.

## 2. Definir alvos e ticket

- Alvos padrão: todos os perfis em `municipios/`, exceto a origem. Respeite a lista do usuário, se houver.
- Resolva os repos de cada alvo pelas regras de "Município e repositórios" do AGENTS (pasta-base do `.toolkit-instalado`, slug exato do perfil, raiz Git e manifest).
- Pergunte com `AskUserQuestion` se será usado o mesmo ticket da origem em todos ou um ticket por município. Não invente ticket; sem ticket de um município, ele fica bloqueado para aplicação, mas ainda é analisado.

## 3. Analisar cada município (somente leitura)

Antes de analisar, rode `git -C <repo> fetch <remoto>` em cada alvo. A cópia local pode estar desatualizada, e a correção pode já estar na main remota. Analise o conteúdo de `<remoto>/main` (`git show <remoto>/main:<arquivo>`, `git grep <padrão> <remoto>/main`), não a branch local nem o checkout atual. Não dê checkout nem atualize a `main` local: o fetch não altera a branch de trabalho nem as mudanças em andamento. Se o fetch falhar, marque o município como **Bloqueado**.

Para cada alvo, leia o perfil municipal e verifique, sem editar:

1. **O defeito existe?** Procure a assinatura do código com defeito pelo conteúdo, não só pelo caminho: arquivos podem ter sido movidos ou renomeados. Use `git -C <repo> grep` e leia os trechos encontrados.
2. **O contexto é o mesmo?** Confira cada premissa: quem chama o trecho, quem consome o retorno, rotas e telas ligadas, diferenças registradas no perfil (particularidades, módulos próprios), e se a Web/API do município usa o dado de outra forma. Rastreie os consumidores antes de concluir que algo é desnecessário.
3. **Já foi corrigido?** O código pode já estar no estado corrigido, ou corrigido de outra forma.

Classifique cada município em uma situação:

- **Aplicável:** defeito presente e todas as premissas confirmadas no código.
- **Aplicável com adaptação:** mesmo defeito e contexto, mas o código difere (nomes, caminhos, estrutura); descreva a adaptação.
- **Já corrigido:** nada a fazer.
- **Não se aplica:** defeito ausente, ou contexto diferente que torna a correção errada (ex.: a chamada removida na origem é usada aqui). Cite a evidência (`arquivo:linha`).
- **Incerto:** não foi possível confirmar alguma premissa pelo código. Não aplique; diga o que falta verificar.
- **Bloqueado:** repo ausente, sem acesso, manifest inválido, árvore com mudanças de outra tarefa, fetch falhou ou ticket ausente.

Quando houver subagentes disponíveis, a análise pode rodar em paralelo, um por município. Passe a cada um o resumo da etapa 1, o caminho do perfil e das docs que ele deve ler, e peça a classificação com evidências; subagentes não editam nesta etapa.

Mostre a triagem ao usuário (município, situação, evidência curta) e aguarde a confirmação de quais municípios aplicar. Casos **Incerto** só são aplicados se o usuário decidir após ver a evidência.

## 4. Aplicar nos municípios confirmados

Em cada município confirmado, siga o workflow do AGENTS:

- Confira `rev-parse --show-toplevel` e `status --short`. Com mudanças de outra tarefa, não aplique: marque como bloqueado.
- Crie a branch pelo padrão do perfil a partir de `<remoto>/main` (`git fetch` + `git switch -c`). Se já existir branch desta tarefa, continue nela.
- Aplique a correção pela intenção, adaptando ao código local. Não use `git apply`/`cherry-pick` às cegas; se usar, revise o resultado. Preserve o estilo local e não amplie o escopo.
- Ajuste ou adicione testes como na origem, se a infraestrutura existir. Valide conforme o perfil, sem rodar testes, migrations ou seeders que escrevam em banco compartilhado. Formate com Pint somente onde estiver disponível. Rode `git diff --check`.
- Se, ao aplicar, surgir evidência que contradiz a triagem, pare naquele município, desfaça somente o que você editou nele e reclassifique com o motivo.

## 5. Relatório final

Entregue no chat, em pt-BR:

- **Correção de origem:** município, repo, ticket, problema e alteração (resumo da etapa 1).
- **Tabela por município:** município, lado (API/Web), situação final (Resolvido, Já corrigido, Não se aplica, Incerto, Bloqueado, Falhou na validação), branch criada e arquivos alterados.
- **Por que não foi resolvido:** para cada município fora de "Resolvido" ou "Já corrigido", o motivo com evidência (`arquivo:linha`, comando e resultado) e o que falta para decidir ou desbloquear.
- **Validações:** comandos executados por município e resultados reais. Separe o que foi validado do que foi só aplicado.
- **Próximos passos:** municípios prontos para publicar com `publicar-tarefa` e pendências.

Se o usuário pedir o relatório em arquivo, salve-o no caminho indicado; não grave o relatório dentro dos repos municipais.
