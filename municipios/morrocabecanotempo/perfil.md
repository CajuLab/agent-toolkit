# morrocabecanotempo

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `morrocabecanotempo/morrocabecanotempo-api` e `morrocabecanotempo/morrocabecanotempo-web`. Remotos `origin`: `Epublic-Piaui-2/morrocabecanotempo-api` e `Epublic-Piaui-2/morrocabecanotempo-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.1`, Laravel `^10.0`, Sanctum `^3.2`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.2` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.2`. Binários em `vendor/bin`: PHPUnit, Pint.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: sem loader de subpastas ativo localizado em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `morrocabecanotempo-**`; Web `morrocabecanotempo-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor. API também tem `backup_check.yml`, só manual (`workflow_dispatch`).
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md.

## Particularidades

Integrações Notifiq/Epublic, planejamento mensal/infantil e BNCC semestral. Não foi encontrado módulo exclusivo entre os arquivos de rotas/services selecionados; isso não significa igualdade funcional com Cocal ou outros projetos.

## Referências no código

- API: `routes/notifiq.php`.


Base da análise: 27/10/2026, API `d0c4e52`, Web `9b5b8e3`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `ef9fa41`, Web `73732f2`).
