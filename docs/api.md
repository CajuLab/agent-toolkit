# API: padrões compartilhados

Leia junto com `municipios/<municipio>/perfil.md`. As APIs usam Laravel com bootstrap clássico, Kernel, Handler e RouteServiceProvider. Preserve esses mecanismos e os de autorização e tratamento de erros; não os migre como efeito colateral de uma funcionalidade. PHP, versão do framework, runner e integrações vêm do perfil; confirme o checkout e a versão instalada antes de usar uma API de biblioteca.

Antes de planejar, implementar ou revisar código da API, leia também [a arquitetura compartilhada](arquitetura.md). Ela define responsabilidades das camadas, contexto escolar, transações, contratos entre API e Web e limites de alteração do legado. Este documento detalha implementação PHP/Laravel, desempenho, permissões, banco e testes.

## Padrões de desenvolvimento

Aplicam-se ao código novo e à lógica alterada no escopo da tarefa, respeitando os [limites de evolução do legado](arquitetura.md#simplicidade-e-evolução-do-legado).

### SOLID na prática

- **S — Responsabilidade única:** cada classe tem um motivo claro para mudar. Ao acrescentar lógica, siga a [divisão entre camadas](arquitetura.md#responsabilidades-na-api).
- **O — Aberto para extensão:** quando houver variações reais de uma regra ou integração, isole o comportamento variável em uma implementação própria. Não crie uma hierarquia para possibilidades futuras; condicionais simples continuam adequadas quando expressam diretamente a regra.
- **L — Substituição de Liskov:** implementações e subclasses preservam o contrato esperado pelo consumidor: entradas aceitas, resultado, falhas e efeitos da operação. Antes de estender `MyModel` ou trocar uma implementação, confira esses comportamentos; não altere silenciosamente o significado de métodos herdados.
- **I — Segregação de interfaces:** quando uma interface for necessária, exponha apenas as operações que seus consumidores precisam. Evite contratos genéricos que obrigam implementações a oferecer métodos sem uso ou lançar erro de operação não suportada.
- **D — Inversão de dependência:** receba colaboradores por injeção, sem instanciar Actions ou Services dentro da regra de negócio. Use uma abstração quando houver necessidade concreta de desacoplar um provedor externo ou suportar implementações distintas; não crie uma interface para cada classe por convenção.

### Clean Code

- Use nomes que expressem a intenção e o vocabulário do domínio, seguindo o idioma e as convenções do módulo. Prefira verbos para operações e evite nomes vagos como `processarDados` quando houver um nome de negócio específico.
- Mantenha métodos focados em uma operação e em um nível de abstração. Extraia trechos com responsabilidade própria; não fragmente apenas para cumprir um limite de linhas.
- Prefira retornos antecipados quando reduzirem aninhamento. Evite flags booleanas que mudam completamente o comportamento do método; operações distintas podem exigir métodos ou Actions distintos.
- Procure Actions, scopes, helpers e regras existentes antes de duplicar lógica. Extraia comportamento comum quando tiver o mesmo significado, sem acoplar regras diferentes só porque o código se parece.
- Dê nome a valores de domínio com constantes ou enums compatíveis com o PHP instalado. Prefira enum nativo em código novo quando a versão permitir. Preserve enums legados, valores persistidos e contratos existentes; não introduza números ou strings sem significado explícito.
- Comente decisões e restrições que o código não explica. Remova código morto e comentários obsoletos no trecho alterado, sem reformatar arquivos alheios ao pedido.
- Trate falhas no ponto que pode resolvê-las ou traduzi-las corretamente. Não silencie exceções, não devolva sucesso após falha e não use `catch` genérico para esconder erro inesperado.

### Convenções de backend

- Namespace acompanha a pasta e o mapeamento PSR-4 do projeto. Preserve a organização local de nomes, imports e arquivos.
- Models: confira `app/Models/MyModel.php` antes de herdar e defina fillable/casts.
- Preserve convenções locais existentes, como Actions invocáveis do Censo.
- Declare tipos de parâmetros, propriedades e retornos quando o contrato for conhecido e a versão instalada permitir. Ao alterar assinaturas existentes, confira chamadas, herança e valores nulos; evite `mixed` quando houver um tipo preciso.
- Evite arrays com significados ocultos e métodos com parâmetros demais; use uma estrutura própria apenas quando a complexidade justificar, sem tornar DTO obrigatório.
- Reutilize relações e scopes para consultas legíveis, mantendo visível o filtro de escola/franquia e ano. Carregue antecipadamente relações usadas em listas para evitar consultas por item; limite ou pagine coleções conforme o contrato do endpoint.
- Siga o formatter disponível no município e restrinja a formatação aos arquivos alterados. Não adicione ferramenta ou dependência só para impor uma preferência de estilo.

## Desempenho e limites

- Em lentidão ou timeout, rastreie requisição, consultas, transformação dos dados, serialização e renderização. Identifique a etapa responsável antes de escolher o alvo da otimização.
- Investigue consultas em loops, N+1, relações carregadas sob demanda, volume/colunas desnecessários e processamento repetido. A presença de `with()` não encerra a investigação.
- Confira trabalho implícito nos models e na saída: accessors, `$appends`, casts, eventos/observers pertinentes, Resources e chamadas a `toArray()`/JSON. Eles podem executar lógica ou acessar relações durante a transformação dos dados.
- Quando possível, compare antes/depois com volume representativo: quantidade e duração das consultas, tempo por etapa e memória. Na ausência de ambiente adequado, apresente a análise estática como indício e registre a medição pendente.
- Em erros de tempo, identifique qual camada interrompe a operação: cliente HTTP, proxy/servidor, PHP, worker ou gerador de documento. Confira logs e configuração efetiva; não atribua um erro genérico de rede a um timeout sem evidência.
- Não aumente nem remova limites de tempo ou memória como correção padrão. Qualquer ajuste deve ter justificativa, escopo e impacto explícitos. Diferencie mitigação temporária de correção da causa. Não introduza filas ou cache automaticamente como substituto do diagnóstico.
- Restrinja otimizações ao consumidor afetado e preserve seu contrato. Antes de remover `appends` ou reduzir colunas, confira os campos utilizados e as chaves necessárias às relações. Não transforme a correção de um relatório em remoção global de atributos dos models.
- Valide resultados e custo: preserve totais, filtros, autorização e isolamento. Quando a causa envolver consultas repetidas, inclua uma regressão que exercite o fluxo responsável, inclusive a serialização, sem exigir tempos absolutos frágeis. Afirmar que um limite foi desabilitado não comprova a conclusão do relatório.

## Rotas, permissões e respostas

- Registre rotas do domínio no RouteServiceProvider e confirme middleware de autenticação/autorização; não suponha que o grupo de `routes/api.php` já autentica.
- Confira `app/Http/Middleware/Can.php`, uso de `can:` e Policies existentes; o perfil lista Policies específicas do município.
- Na família `PermissionSeeder`/`RoleSeeder`, atualize o cadastro e os JSON de cada papel autorizado: o RoleSeeder recria vínculos a partir deles. Alguns municípios usam outra variante (`PermissionsSeeder`/`RolesSeeder`), indicada no perfil; leia o seeder e seu fluxo antes de alterar permissões. Confira quem chama os seeders em `DatabaseSeeder`, sem presumir aplicação automática no deploy.
- Não use ids fixos de papel/usuário para conceder acesso. Confirme a emissão de abilities no login e informe quando relogar for necessário.
- Para definir ou alterar respostas, siga o [contrato entre API e Web](arquitetura.md#contrato-entre-api-e-web).
- Leia o Handler local antes de depender de 403/404/422: há variantes que convertem exceções em 500.

## Banco e testes

- Migrations novas seguem a organização carregada pelo projeto; o perfil informa se subpastas são carregadas. Os loaders observados usam um nível de subpastas, não recursão arbitrária.
- Deploys incluem `migrate --force --seed`: seeders precisam ser idempotentes. Não rode deploy ou migration no ambiente compartilhado para testar uma alteração local.
- Use o runner disponível: PHPUnit ou Pest, conforme o perfil e os arquivos existentes. Depois de preparar o ambiente, `vendor/bin/phpunit` ou `vendor/bin/pest`; formatação com `vendor/bin/pint --dirty` somente onde Pint estiver disponível.
- Antes da suíte, confira `phpunit.xml` e o banco efetivo. SQLite não está configurado em todas as APIs. Quando houver SQLite, trate SQL específico de MySQL sem alterar o comportamento de produção.
- Teste o comportamento alterado, as permissões e o isolamento entre escolas. Autentique testes de rota sem desligar a autorização. Reutilize factories e a infraestrutura local de testes. Evite testes que apenas reproduzem a implementação ou dependem de detalhes internos sem necessidade.
- Informe o que executou e as falhas reais; dependência declarada não comprova suíte operacional. `composer show <pacote>` informa a versão instalada.
