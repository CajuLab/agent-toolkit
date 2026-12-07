# novo-oriente

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `novo-oriente/novo-oriente-api` e `novo-oriente/novo-oriente-web`. Remotos `origin`: `Epublic-Piaui-1/novo-oriente-api` e `Epublic-Piaui-1/novo-oriente-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.0` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.0`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `novooriente-**`; Web `novooriente-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `nvo-*`; não os adote em branch nova.

## Particularidades

Planejamento semanal infantil com rota e service próprios. Há uma cópia de CalendarioLetivoService.js em src/router/; a implementação registrada fica em src/Services/.

## Ferramentas e cuidados específicos

- Web: `src/Services/index.js` importa e registra `src/Services/CalendarioLetivoService.js`. A cópia em `src/router/CalendarioLetivoService.js` não tem import encontrado em `src`; use a implementação registrada como referência.

## Referências no código

- API: `routes/planosSemanaisInfantil.php`.
- Web: `src/Services/planosSemanaisInfantilService.js`.
- Web: `src/router/CalendarioLetivoService.js`.

Base da análise: 27/10/2026, API `c75f817`, Web `83a91eb`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `0976d91`, Web `83a91eb`).
