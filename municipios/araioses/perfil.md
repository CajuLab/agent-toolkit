# araioses

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `araioses/araioses-api` e `araioses/araioses-web`. Remotos `origin`: `Epublic-Maranhao-1/araioses-api` e `Epublic-Maranhao-1/araioses-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.2`, Laravel `^11.0`, Sanctum `^4.0`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `11.54.0` e Sanctum `4.3.2`; `vendor/` local tem Laravel `11.54.0`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`, `test:unit`.
- Testes API: PHPUnit. Web: `yarn test:unit` declarado.
- Migrations: sem loader de subpastas ativo localizado em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `araioses-**`; Web `araioses-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor. API também tem `backup_check.yml`, só manual (`workflow_dispatch`).
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

CAEE, descritores e códigos de habilidades aproximam este projeto de Parnaíba e Vera Mendes. Não possui o Diário de Atendimentos de Vera Mendes.

## Referências no código

- API: `routes/codigosHabilidades.php`.
- API: `routes/descritores.php`.
- API: `routes/gestoesDeAulasCAEE.php`.
- API: `routes/notifiq.php`.
- Web: `src/Services/CodigosHabilidadesService.js`.
- Web: `src/Services/DescritoresService.js`.

Base da análise: 27/10/2026, API `a112681`, Web `794e7b6`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `3f2c91b`, Web `dc6e85d`).
