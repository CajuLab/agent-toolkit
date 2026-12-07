# quiterianopolis

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `quiterianopolis/quiterianopolis-api` e `quiterianopolis/quiterianopolis-web`. Remotos `origin`: `Epublic-Ceara-1/quiterianopolis-api` e `Epublic-Ceara-1/quiterianopolis-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.2` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.2`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: sem loader de subpastas ativo localizado em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `quiterianopolis-**`; Web `quiterianopolis-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor. API também tem `backup_check.yml`, só manual (`workflow_dispatch`).
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `feat/*`; não os adote em branch nova.

## Particularidades

AvisoPolicy é registrada em AuthServiceProvider e contém regra por papel. Justificativas de falta e planejamento por circuito infantil são específicos. stevebauman/location declarado. Preservar esses contratos ao revisar a regra comum sobre autorização.

## Referências no código

- API: `app/Policies/AvisoPolicy.php`.
- API: `routes/justificativasFalta.php`.
- API: `routes/notifiq.php`.
- API: `routes/planosCircuitoInfantil.php`.
- Web: `src/Services/JustificativaFaltaService.js`.
- Web: `src/Services/planosCircuitoInfantilService.js`.

Base da análise: 27/10/2026, API `ac580ed`, Web `477398d`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `5c4a910`, Web `14814bf`).
