# campo-largo

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `campo-largo/campo-largo-api` e `campo-largo/campo-largo-web`. Remotos `origin`: `Epublic-Piaui-1/campo-largo-api` e `Epublic-Piaui-1/campo-largo-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.2`, Laravel `^11.0`, Sanctum `^4.0`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `11.47.0` e Sanctum `4.2.1`; `vendor/` local tem Laravel `11.47.0`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `cp-**`; Web `cp-**-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

Censo Escolar com Actions, Strategies e Observers; aspectos da criança. Possui GestaoDeAulaDetalhadaResource fora do Mobile. Os padrões de branch de dev diferem entre API (cp-**) e Web (cp-**-**).

## Ferramentas e cuidados específicos

- API: `captainhook.json` configura pre-commit com lint PHP, `git pull origin main` e Pint no preset PSR-12, sem `--dirty`. Confira se o hook está instalado antes de um commit: ele pode atualizar o checkout e formatar arquivos fora da tarefa.

## Referências no código

- API: `app/Actions/CensoEscolar/ExcluirRespostasModuloAction.php`.
- API: `app/Actions/CensoEscolar/SalvarRespostasModuloAction.php`.
- API: `app/Actions/CensoEscolar/ShowCensoEtapaAction.php`.
- API: `app/Actions/CensoEscolar/ValidarEtapaCensoAction.php`.
- Web: `src/Services/CensoService.js`.
- Web: `src/router/censo-escolar.js`.

Base da análise: 27/10/2026, API `3dbfe41`, Web `492a053`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `5b957fe`, Web `ce2c84f`).
