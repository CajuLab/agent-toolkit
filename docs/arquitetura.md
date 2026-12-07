# Arquitetura compartilhada

Padrão para funcionalidades novas nas APIs Laravel e nas aplicações Web Vue dos municípios. Leia junto com [as regras da API](api.md), [as regras da Web](web.md), conforme o escopo, e com `municipios/<municipio>/perfil.md`.

Esta doc define responsabilidades das camadas, contexto escolar, consistência e contratos entre API e Web. Leia antes de planejar, implementar ou revisar código da API e ao criar módulos ou mudar camadas na Web. Detalhes de implementação, comandos e validação ficam nas regras de cada lado. Particularidades municipais prevalecem sobre a organização genérica, mantendo autorização e isolamento dos dados.

## Fluxo de uma funcionalidade

```mermaid
flowchart TB
    subgraph WebEnvio["Web · Envio"]
        Pagina["Página"] --> Cliente["Service HTTP"]
    end

    subgraph API["API"]
        Rota["Rota e autorização"] --> Validacao["FormRequest"]
        Validacao --> Controller["Controller"]
        Controller -->|Caso de uso simples| Acao["Action"]
        Controller -->|Quando houver orquestração| Servico["Service"]
        Servico -->|Reutiliza quando aplicável| Acao
        Acao --> Banco[("Models e banco de dados")]
    end

    subgraph WebRetorno["Web · Retorno"]
        Retorno["Service HTTP"] --> Estado["Estado da página e dos componentes"]
    end

    Cliente --> Rota
    Controller -.->|Resposta HTTP| Retorno
```

As setas contínuas mostram a execução da requisição e a atualização da tela. A seta tracejada mostra a resposta HTTP do Controller para a Web após o caso de uso.

O controller chama uma Action quando a operação é um caso de uso simples. Quando o caso de uso coordena várias operações ou integrações, pode chamar um Service que organiza esse fluxo e reutiliza Actions. Evite dependências circulares entre Actions e Services.

## Responsabilidades na API

| Camada | Responsabilidade | Local padrão |
|---|---|---|
| Rota e autorização | Definir endpoint, autenticação e permissão | `routes/`, middleware e Policies existentes |
| FormRequest | Validar entrada e fornecer mensagens em pt-BR | `app/Http/Requests/` |
| Controller | Traduzir HTTP, resolver contexto autenticado e chamar o caso de uso | `app/Http/Controllers/` |
| Action | Executar uma operação de negócio com dados e contexto explícitos | `app/Actions/<Dominio>/<Verbo><Entidade>Action.php` |
| Service | Coordenar operações ou encapsular uma integração | `app/Services/` |
| Model | Mapear persistência, relações, casts e scopes reutilizáveis | `app/Models/` |

- Controller por recurso, com métodos curtos. Use FormRequest; não acrescente regras ao controller base legado.
- Action nova usa `handle`, recebe dados já validados e ids de contexto. Não recebe Request nem devolve resposta HTTP. Devolve o resultado da operação ou sinaliza falha pelo tratamento de erros do projeto.
- Actions podem ser reutilizadas em controllers, jobs e comandos.
- Service deve ter um propósito claro. Não crie uma classe que apenas repassa chamadas nem uma classe que concentra todas as operações de um domínio.
- Model não monta resposta HTTP nem resolve o usuário autenticado para decidir qual escola acessar. Reutilize scopes e relações existentes sem esconder o contexto da operação.

## Contexto escolar e consistência

- Resolva escola/franquia e ano letivo no servidor, a partir do usuário autenticado e das regras da operação. Não confie em ids enviados pela Web para definir o acesso; telas de rede que escolhem escola também precisam validar essa autorização.
- Passe o contexto necessário explicitamente para Actions e Services. Jobs, comandos e rotas públicas não podem depender de helpers que exigem usuário logado.
- Filtre consultas e valide o pertencimento antes de ler, alterar ou excluir um recurso por id. Uma permissão de ação não substitui o isolamento entre escolas.
- Quando várias escritas representam uma única operação, mantenha a transação no ponto que coordena essas escritas.
- Considere falhas e repetição de chamadas em integrações. Uma transação de banco não desfaz uma chamada externa; defina a ordem e o tratamento da falha conforme a operação, sem criar infraestrutura desnecessária.

## Responsabilidades na Web

| Camada | Responsabilidade | Local padrão |
|---|---|---|
| Página | Coordenar interação, estado local, loading e mensagens | `src/Pages/<Dominio>/` |
| Componente | Exibir dados e emitir eventos, com props e slots claros | `src/components/<Dominio>/` |
| Service HTTP | Chamar a API pelo cliente do projeto e entregar dados ao consumidor | `src/Services/` |
| Rota e guard | Definir navegação e acesso à tela | `src/router/` |
| Vuex | Compartilhar estado entre telas quando necessário | `src/store/` |

- Use Options API e JavaScript conforme o projeto. Reutilize componentes e plugins existentes antes de criar uma alternativa.
- Chamadas HTTP passam pelos services, registrados no mecanismo existente de `this.$services`. Componentes e páginas não montam um cliente HTTP próprio.
- Página coordena o fluxo; componente recebe dados e comunica ações. Extraia componentes quando houver responsabilidade própria ou reaproveitamento, sem fragmentar por tamanho apenas.
- Prefira estado local para formulário e lista. Use Vuex para estado compartilhado, considerando a persistência configurada no município.
- Guards e `$can` controlam a experiência de navegação. A API continua responsável por autorizar e isolar os dados.

## Contrato entre API e Web

Antes de implementar o consumo, defina método, rota, permissão, entrada, resposta, paginação e erros. Confirme o comportamento no controller, nos Resources e no interceptor do município.

Preserve contratos existentes. Uso de Resources, envelopes e códigos de erro varia entre municípios; o exemplo de um município não define o contrato dos demais. Mantenha o mesmo nome de permissão nos dois lados, status HTTP coerentes e mensagens ao usuário em pt-BR.

Registre as particularidades dos contratos no perfil municipal e use referências ao código para os detalhes. Quando mudar um contrato, atualize o perfil e os consumidores envolvidos na mesma tarefa.

## Simplicidade e evolução do legado

- Não introduza repositories ou novas camadas sem necessidade concreta. As práticas de implementação estão nos [padrões de desenvolvimento da API](api.md#padrões-de-desenvolvimento) e nas [regras da Web](web.md#código-novo).
- Em ajuste pontual, mantenha o estilo do arquivo. Lógica nova relevante pode ir para uma Action ou componente próprio, sem reorganizar todo o módulo.
- Refatoração ampla exige escopo explícito. Preserve variantes municipais e registre problemas fora do pedido como pendências.
- Para validar, siga [banco e testes da API](api.md#banco-e-testes) e [comandos e validação da Web](web.md#comandos-e-validação), conforme o escopo e o ambiente do município. Não introduza infraestrutura de testes ausente no projeto.
- Particularidades do checkout ficam no perfil `municipios/<municipio>/perfil.md`. Responsabilidades das camadas e contratos compartilhados ficam nesta doc; implementação, comandos e armadilhas ficam em `docs/api.md` e `docs/web.md`.

## Registros de decisão de arquitetura (ADRs)

Um ADR registra uma decisão com efeito duradouro sobre arquitetura, dependências centrais, contratos entre módulos ou operação. Use um registro por decisão. Vários tickets ou PRs podem referenciar o mesmo ADR, inclusive quando a tarefa aplica uma decisão existente. Correções pontuais ficam documentadas no ticket ou PR.

Os caminhos são relativos à raiz do Toolkit:

- `docs/adr/` guarda decisões sobre o Toolkit ou compartilhadas entre municípios.
- `municipios/<slug>/docs/adr/` guarda decisões específicas do município, inclusive as que afetam só a API ou só a Web. Use o slug exato do perfil `municipios/<slug>/perfil.md`.

Antes de planejar, implementar ou revisar uma mudança de arquitetura, consulte os ADRs relevantes em `docs/adr/` e também na pasta do município confirmado, quando existir. Confira o status e o escopo de cada decisão. Na proposta inicial ou no resultado da revisão, cite os ADRs aplicáveis ou diga que a consulta não encontrou registros relevantes. Se houver conflito com uma decisão vigente, explique o impacto. Se houver dúvida sobre qual decisão se aplica, siga a seção Dúvidas do `AGENTS.md` antes de prosseguir com a parte afetada.

Se houver uma nova decisão com efeito duradouro, sugira o registro na própria proposta ou revisão e diga qual decisão seria registrada e por quê. Faça isso antes de pedir aprovação para implementar. Se a implementação estiver no escopo e depender de informações já identificadas, como o número do ticket, reúna essas pendências no mesmo pedido de confirmação.

Crie o registro somente quando solicitado, seguindo o [modelo de ADR](adr/modelo.md). Quando uma decisão aceita for substituída, mantenha o registro anterior, marque-o como substituído e vincule as duas decisões.
