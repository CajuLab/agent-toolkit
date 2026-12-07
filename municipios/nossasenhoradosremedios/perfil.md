# nossasenhoradosremedios

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `nossasenhoradosremedios/nossasenhoradosremedios-api` e `nossasenhoradosremedios/nossasenhoradosremedios-web`. Remotos `origin`: `Epublic-Piaui-1/nossasenhoradosremedios-api` e `Epublic-Piaui-1/nossasenhoradosremedios-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.49.1` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.49.1`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `nossasenhoradosremedios-**`; Web `nossasenhoradosremedios-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `nsr-*`; não os adote em branch nova.

## Particularidades

Gestão de aulas complementar e órgão emissor possuem rotas e services próprios. maatwebsite/excel está fixado em 3.1.68. Carrega migrations de subpastas.

## Referências no código

- API: `routes/gestoesDeAulasComplementar.php`.
- API: `routes/orgaoEmissor.php`.
- Web: `src/Services/AulasComplementaresService.js`.
- Web: `src/Services/GestoesDeAulasComplementarService.js`.

Base da análise: 27/10/2026, API `7e2cde7`, Web `cb9e82b`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `e6c8346`, Web `cb9e82b`).
