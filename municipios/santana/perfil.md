# santana

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `santana/santana-api` e `santana/santana-web`. Remotos `origin`: `Epublic-Maranhao-1/santana-api` e `Epublic-Maranhao-1/santana-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.3` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.2`. Binários em `vendor/bin`: PHPUnit, Pint. Divergência: `vendor/` desatualizado em relação ao lock.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `stm-**-**`; Web `stm-**-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `stm/*`, `santana-*`, `feat/*`, `revert-*`; não os adote em branch nova.

## Particularidades

Recursos Humanos e profissionais de RH, auditoria na Web e ponto de colaboradores. PDF usa fpdf/fpdf e FPDI. composer.lock versionado fixa Laravel v10.50.3/Sanctum v3.3.3; não prova versão instalada.

## Ferramentas e cuidados específicos

- Web: o reducer de `createPersistedState` em `src/store/index.js` exclui `Autorizacoes` da persistência.

## Referências no código

- API: `routes/appConfigurations.php`.
- API: `routes/recursosHumanos.php`.
- API: `routes/recursosHumanosProfissionais.php`.
- Web: `src/Services/RecursosHumanosService.js`.
- Web: `src/router/auditoria.js`.

Base da análise: 27/10/2026, API `a437d9b`, Web `6622c05`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `2ac830c`, Web `9a0945a`).
