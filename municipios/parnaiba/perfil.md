# parnaiba

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `parnaiba/parnaiba-api` e `parnaiba/parnaiba-web`. Remotos `origin`: `Epublic-Piaui-2/parnaiba-api` e `Epublic-Piaui-2/parnaiba-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.2`, Laravel `^11.0`, Sanctum `^4.0`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `11.54.0` e Sanctum `4.3.2`; `vendor/` local tem Laravel `11.54.0`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`, `test:unit`.
- Testes API: PHPUnit. Web: `yarn test:unit` declarado.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `parnaiba-**`; Web `parnaiba-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor. API também tem `backup_check.yml`, só manual (`workflow_dispatch`).
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

Combina Censo Escolar, CAEE, descritores e habilidades. Actions de Censo incluem salvamento em lote. iio/libmergepdf é usado em RelatoriosController. Possui guard apenasAdminCenso distinto dos demais municípios com Censo.

## Ferramentas e cuidados específicos

- Web: `src/router/censo-escolar.js` usa `src/router/guards/apenasAdminCenso.js`, que permite somente `super-admin` no checkout, apesar do comentário mencionar admin.

## Referências no código

- API: `app/Actions/CensoEscolar/SalvarLoteRespostasAction.php`.
- API: `app/Actions/CensoEscolar/SalvarRespostasModuloAction.php`.
- API: `app/Actions/CensoEscolar/ShowCensoEtapaAction.php`.
- API: `app/Actions/CensoEscolar/ValidarEtapaCensoAction.php`.
- Web: `src/Services/CensoService.js`.
- Web: `src/Services/CodigosHabilidadesService.js`.

Base da análise: 27/10/2026, API `dcbce43`, Web `d0bc4b5`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `dcbce43`, Web `a1109a6`).
