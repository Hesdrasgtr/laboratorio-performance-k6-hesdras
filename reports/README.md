# Evidências de execução

As evidências consolidadas da entrega foram geradas em 13/12/2026.

| Arquivo | Evidência |
|---|---|
| [principal.html](principal.html) | Dashboard dos cenários simultâneos, aberto e fechado |
| [slo-listagem.html](slo-listagem.html) | Dashboard do teste isolado de listagem |
| [slo-pesquisa.html](slo-pesquisa.html) | Dashboard do teste isolado de pesquisa |
| [evidencias_k6_hesdras.pdf](evidencias_k6_hesdras.pdf) | Relatório técnico do bônus |

Baixe os arquivos HTML e abra-os no navegador. Preserve os originais: o GitHub mostra seu código-fonte em vez de necessariamente renderizar os dashboards.

## Novas execuções

Execute `node tools/run-k6.mjs all` na raiz do projeto com a API oficial em execução. Cada rodada cria uma pasta exclusiva em `reports/runs/` e mantém os arquivos acima inalterados. As novas pastas são ignoradas pelo Git para evitar incluir relatórios por engano; selecione e revise as evidências que quiser publicar. Não misture resultados de rodadas diferentes.

Um threshold violado é um resultado de avaliação, não motivo para apagar ou alterar um relatório. Consulte a saída do terminal para distinguir violações dos SLOs de problemas de infraestrutura ou configuração.
