# buriti-dos-montes

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `buriti-dos-montes/buriti-dos-montes-api` e `buriti-dos-montes/buriti-dos-montes-web`. Remotos `origin`: `Epublic-Piaui-1/buriti-dos-montes-api` e `Epublic-Piaui-1/buriti-dos-montes-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.2` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.2`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `bdm-**-**`; Web `bdm-**-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

Censo Escolar com Actions, Strategies e Observers; rotinas e migração de turmas/matrículas na Web. Exportação PDF no navegador usa html2canvas/jsPDF em src/components/Turmas/Line.vue. @quasar/cli está declarado, mas os scripts de aplicação continuam no Vue CLI; não caracteriza migração para Quasar.

## Ferramentas e cuidados específicos

- API: `captainhook.json` configura pre-commit com lint PHP e `php artisan test --colors`; isso não comprova hook instalado nem suíte operacional.

## Referências no código

- API: `app/Actions/CensoEscolar/ExcluirRespostasModuloAction.php`.
- API: `app/Actions/CensoEscolar/SalvarRespostasModuloAction.php`.
- API: `app/Actions/CensoEscolar/ShowCensoEtapaAction.php`.
- API: `app/Actions/CensoEscolar/ValidarEtapaCensoAction.php`.
- Web: `src/Services/CensoService.js`.
- Web: `src/Services/PlanosMensaisService.js`.

Base da análise: 27/10/2026, API `cdd1a91`, Web `3b47808`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `7d24798`, Web `5d2b020`).
