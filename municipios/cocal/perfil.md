# cocal

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `cocal/cocal-api` e `cocal/cocal-web`. Remotos `origin`: `Epublic-Piaui-2/cocal-api` e `Epublic-Piaui-2/cocal-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.2` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.2`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: sem loader de subpastas ativo localizado em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `cocal-**`; Web `cocal-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor. API também tem `backup_check.yml`, só manual (`workflow_dispatch`).
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

Profissionais de apoio e appConfigurations. Mantém estrutura próxima de Morro Cabeça no Tempo, mas os helpers, seeders e módulos não são idênticos; não reutilizar perfil sem conferir.

## Referências no código

- API: `routes/appConfigurations.php`.
- API: `routes/profissionaisDeApoio.php`.
- Web: `src/Services/ProfissionaisDeApoioService.js`.
- Web: `src/router/profissionaisDeApoio.js`.

Base da análise: 27/10/2026, API `a49da5e`, Web `6d4dcb3`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `6aeb8a4`, Web `65ca0b2`).
