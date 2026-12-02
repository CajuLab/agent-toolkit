# brasileira

Caminhos de referência do checkout analisado (confirme os caminhos locais na sessão): `brasileira/brasileira-api` e `brasileira/brasileira-web`. Remotos `origin`: `Epublic-Piaui-1/brasileira-api` e `Epublic-Piaui-1/brasileira-web`.

## Ambiente e comandos

- Manifesto API: PHP `^8.2`, Laravel `^12.0`, Sanctum `^4.0`. Faixas declaradas, não versões instaladas.
- Resolvido no checkout: `composer.lock` fixa Laravel `10.50.0` e Sanctum `3.3.3`; `vendor/` local tem Laravel `10.50.0`. Binários em `vendor/bin`: PHPUnit, Pint. Divergência: lock diverge do manifesto (`^12.0`); não atualize dependências sem pedido explícito.
- Web: Vue `^2.6.11`, Vuetify `^2.4.4`, Vue CLI `~4.5.0` declarados; `node_modules/` tem Vue `2.7.16` e Vuetify `2.7.2`. Gerenciador: Yarn (`yarn.lock`). Scripts: `serve`, `build`, `lint`.
- Testes API: PHPUnit. Web: sem script `test:unit`.
- Migrations: carrega um nível de subpastas em `app/Providers/AppServiceProvider.php`.
- Branch de dev: API `brasileira-**`; Web `brasileira-**`.
- Publicação: push na branch de dev aciona `develop.yml` (deploy SSH em dev); push em `homologacao` e `main` aciona `homologacao.yml` e `main.yml` (deploy SSH nos ambientes). Os três fazem `git stash`/checkout forçado no servidor.
- Histórico Git: commits recentes misturam `tipo(escopo) #ticket`, `Tipo(Escopo) #ticket:` e texto livre; siga a regra comum do AGENTS.md. Outros prefixos de branch na API: `bra-*`; não os adote em branch nova.

## Particularidades

Pré-matrículas públicas, acompanhamento bimestral/consolidado e rota própria de Fundeb. ObserverServiceProvider exclusivo neste conjunto. PDF com FPDF/FPDI e integração Laravel Firebase declarados.

## Ferramentas e cuidados específicos

- API: `captainhook.json` configura pre-commit com `git pull origin main` e Pint no preset PSR-12, sem `--dirty`. Confira se o hook está instalado antes de um commit: ele pode atualizar o checkout e formatar arquivos fora da tarefa.
- Web: o reducer de `createPersistedState` em `src/store/index.js` exclui `Professores` e `Autorizacoes` da persistência.

## Referências no código

- API: `routes/abertura-prematriculas-public.php`.
- API: `routes/abertura-prematriculas.php`.
- API: `routes/acompanhamentosAnaliseConsolidado.php`.
- API: `routes/acompanhamentosBimestrais.php`.
- Web: `src/Services/AberturaPreMatriculasService.js`.
- Web: `src/Services/AcompanhamentosService.js`.

Base da análise: 27/10/2026, API `52f33a51`, Web `fe79661`. Confirme o código ao trocar de revisão; presença de módulo não comprova habilitação em produção. Remotos, versões, workflows e histórico revistos em 23/11/2026 (API `9c7b7203`, Web `9bc5587`).
