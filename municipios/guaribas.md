# guaribas

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `guaribas/guaribas-api` e `guaribas/guaribas-web`. Remotos `origin`: `Epublic-Piaui-1/guaribas-api` e `Epublic-Piaui-1/guaribas-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.3`, Laravel `^12.0`, Sanctum `^4.0`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `12.68.0` e Sanctum `4.2.0`; `vendor/` local tem Laravel `12.68.0`. Binários em `vendor/bin`: Pest, PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: Pest declarado, com `tests/Pest.php` e testes em sintaxe Pest; confirmar instalação e execução. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `guaribas-**`; Web `guaribas-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `gua-*`; não os adote em branch nova.

## Particularidades

Planejamento semestral/infantil, semestres, profissionais de apoio, solicitações de deleção e carteirinha. LaTeX/LaraTeX usado em Notifiq/CarteirinhaController; exige investigar binários externos para renderização. qrcode.vue declarado na Web. Snappy resolve binários por WKHTML_PDF_BINARY/WKHTML_IMG_BINARY.

## Ferramentas e cuidados específicos

- API: Pest `^3.8` declarado e `tests/Pest.php` presente, vinculando `Tests\TestCase` e `RefreshDatabase` aos testes Feature. `tests/TestCase.php` ativa seed; `phpunit.xml` configura SQLite em memória. Isso não comprova execução bem-sucedida.
- API: `captainhook.json` configura pre-commit com `git pull origin main`, `pest --coverage --min=3.0` e Pint no preset PSR-12, sem `--dirty`. Confira instalação do hook, driver de cobertura e efeitos sobre o checkout antes de um commit.
- API: `config/laratex.php` usa `LARATEX_PATH`, com padrão `pdflatex`; confira o executável no ambiente de renderização.
- Web: o reducer de `createPersistedState` em `src/store/index.js` exclui `Etapas` e `Turmas` da persistência.

## Referências no código

- API: `routes/notifiq/carteirinha.php`.
- API: `routes/notifiq/frequencia.php`.
- API: `routes/notifiqProfessor/configuracao.php`.
- API: `routes/planosSemestrais.php`.
- Web: `src/Services/CarteirinhaService.js`.
- Web: `src/Services/ProfissionaisDeApoioService.js`.

Base da análise: 27/10/2026, API `f041ef8`, Web `e5ca007`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `1f23b25`, Web `456a58a`).
