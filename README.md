# Laboratório de performance | E-commerce

**Trabalho de conclusão de disciplina de pós-graduação**  
Aluno: **Hesdras Rodrigues**

## Objetivo

Avaliar a capacidade de resposta e a confiabilidade da API didática de e-commerce sob dois modelos de carga. O experimento verifica consultas ao catálogo, cadastro, autenticação e finalização de uma compra, além de testes isolados destinados a detectar degradação nos endpoints de consulta.

A implementação dos testes foi elaborada de forma independente para este projeto, com assistência técnica de IA na preparação dos scripts e da documentação. As execuções foram realizadas por Hesdras Rodrigues contra a API oficial. O sistema sob teste é a [API de eCommerce disponibilizada na disciplina](https://github.com/tiagotaq/ecommerce_performance_lab_api), iniciada separadamente. Nenhum código da API é distribuído neste repositório.

## Estratégia de teste

| Cenário | Executor | Ramp-up | Platô | Ramp-down |
|---|---|---|---|---|
| Leitura de catálogo | Modelo aberto | 2 → 12 iterações/s em 15 s | 12 iterações/s por 30 s | 12 → 0 em 15 s |
| Compra autenticada | Modelo fechado | 0 → 4 VUs em 15 s | 4 VUs por 30 s | 4 → 0 em 15 s |
| Bônus (uma rota por execução) | Modelo aberto | 5 → 75 iterações/s em 15 s | 75 iterações/s por 40 s | 75 → 0 em 15 s |

Os dois cenários principais são simultâneos e usam executores diferentes. No cenário aberto, há uma requisição por iteração. Na jornada fechada, cada iteração cadastra um cliente exclusivo, autentica-o, inclui um produto no carrinho e tenta criar o pedido. Pausas simulam o comportamento humano. As consultas isoladas do bônus utilizam 180 VUs pré-alocados e até 220 VUs, dimensionados para acomodar maior latência. A taxa configurada representa iterações/s, não a garantia de requisições concluídas por segundo; `dropped_iterations` verifica se houve iterações descartadas.

## Arquitetura

```text
config/
  settings.js          URL base, cabeçalhos e SLO
  workloads.js         perfis dos modelos de carga
data/
  customers.json       perfis sintéticos para cadastro
  queries.json         consultas e paginação parametrizadas
lib/
  api.js               cliente HTTP e endpoints reutilizáveis
  identity.js          identificadores únicos por execução e iteração
  observability.js     métricas customizadas
tests/
  main.js              cenários mistos e setup
  slo.js               avaliação isolada de endpoint
reports/
  README.md            orientação para as evidências
tools/
  verify-logic.mjs     verificação de lógica com respostas simuladas
```

## Rastreabilidade dos 13 conceitos obrigatórios

| # | Conceito exigido | Implementação e explicação |
|---|---|---|
| 1 | Ramp-up e ramp-down | [config/workloads.js](config/workloads.js): `stages` aumentam, mantêm e reduzem a carga; no fechado a unidade é VU, no aberto, iterações/s. |
| 2 | Think Time (sleep) | [tests/main.js](tests/main.js), `purchase()`: pausas de 0,8 s após autenticação, 1,2 s após carrinho e 0,5 s no final. Ausente no executor aberto para não distorcer a taxa. |
| 3 | Checks | `setup()`, `browse()`, `purchase()` e [tests/slo.js](tests/slo.js) validam status, formato de catálogo, presença de token e identificador do pedido. |
| 4 | Thresholds | `options.thresholds` em ambos os scripts: limites por endpoint para média e falhas, além de sucesso e tempo da jornada, checks e iterações descartadas. |
| 5 | Dados dinâmicos exclusivos | [lib/identity.js](lib/identity.js): `customerFor()` combina identificador de execução, cenário e iteração global ao montar um e-mail único; o perfil base vem do arquivo externo. |
| 6 | Reutilização de resposta | `purchase()` extrai o token do login e o repassa ao carrinho e ao pedido na autorização Bearer. Os IDs de produtos obtidos no setup são usados durante a compra. |
| 7 | Variáveis de ambiente | [config/settings.js](config/settings.js) usa `__ENV.BASE_URL`; [tests/slo.js](tests/slo.js) usa `__ENV.ENDPOINT`; a exportação HTML emprega `K6_WEB_DASHBOARD` e `K6_WEB_DASHBOARD_EXPORT`. |
| 8 | SharedArray / DDT | `tests/main.js` instancia dois `SharedArray` no contexto de inicialização, lendo os JSONs de clientes e consultas com `open()`. Os registros são selecionados pela iteração e utilizados nas requisições. |
| 9 | Setup | `setup()` consulta `/status`, obtém produtos reais com estoque e retorna `runId` e IDs antes de iniciar os cenários. |
| 10 | Métricas customizadas | [lib/observability.js](lib/observability.js): `Trend` mede duração da jornada; `Rate` registra sucesso, 5xx e 4xx; `Counter` conta pedidos confirmados. |
| 11 | Modelo fechado | `compra_autenticada`, executor `ramping-vus` em `config/workloads.js`: até 4 VUs, iterando após finalizar a jornada e seus think times. |
| 12 | Modelo aberto | `leitura_catalogo` e `carga_isolada`, executor `ramping-arrival-rate`: iterações agendadas pela taxa, independentes do tempo de resposta. |
| 13 | Modularização | Perfis, configurações, cliente HTTP, geração de identidade, métricas e dados separados dos scripts. Os clientes HTTP são reutilizados pelos dois testes. |

## SLO e critérios de avaliação

- Média HTTP por endpoint: até **400 ms**.
- Falhas HTTP por endpoint: até **1%**. Nos testes isolados, a taxa de respostas 5xx é aferida separadamente da taxa 4xx (que deve ser zero).
- Critérios complementares da jornada: pelo menos 90% de sucesso e p95 abaixo de 5 s. O tempo da jornada inclui as requisições e as duas pausas intermediárias.
- Iterações descartadas: zero.
- Bônus: comprovar pelo menos dois endpoints acima de 400 ms e/ou 1% de erros da aplicação, sem confundir requisições inválidas com falhas do serviço.

Se um limite for violado, o teste pode terminar com código de saída diferente de zero. Isso é um achado, não justificativa para flexibilizar o SLO. A taxa `http_req_failed` inclui falhas HTTP, enquanto as métricas 4xx e 5xx permitem investigar a natureza dos erros.

## Preparação e execução no Windows

Pré-requisitos: Git, Node.js/npm para o servidor e Grafana k6. Para instalar o k6, se necessário:

```cmd
winget install k6 --source winget
k6 version
```

### Terminal 1 — API oficial

Clone a API do professor em uma pasta separada, fora da pasta deste projeto:

```cmd
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm install
npm start
```

Confirme que a API responde em `http://localhost:3000/status`. Se o repositório oficial exigir autenticação ou comandos distintos, siga o README disponibilizado pelo professor. A origem do clone foi confirmada por `git remote -v` e a API foi iniciada localmente com `npm.cmd start`. A execução dos três testes confirmou a compatibilidade das rotas utilizadas; a revisão do código integral da API não foi realizada.

### Terminal 2 — teste principal

Abra o terminal CMD na raiz deste projeto; não há dependências npm dos scripts k6.

```cmd
set BASE_URL=http://localhost:3000
set K6_WEB_DASHBOARD=true
set K6_WEB_DASHBOARD_EXPORT=reports/principal.html
k6 run tests/main.js
```

### Terminal 2 — bônus: listagem

```cmd
set ENDPOINT=listagem
set K6_WEB_DASHBOARD_EXPORT=reports/slo-listagem.html
k6 run tests/slo.js
```

Requisição: `GET /products?page=1&limit=20`.

### Terminal 2 — bônus: pesquisa

```cmd
set ENDPOINT=pesquisa
set K6_WEB_DASHBOARD_EXPORT=reports/slo-pesquisa.html
k6 run tests/slo.js
```

Requisição: `GET /search/products?q=Notebook&page=1&limit=20`.

No PowerShell utilize `$env:BASE_URL="http://localhost:3000"` e a mesma sintaxe para as demais variáveis; no Git Bash utilize `export NOME=valor`. A API deve permanecer aberta durante todos os testes. Use apenas a instância local destinada ao laboratório. Reinicie a API entre execuções se necessário para restabelecer a massa; preserve os HTMLs e use nomes diferentes para novas rodadas.

## Validação local do código (opcional)

A verificação abaixo utiliza respostas simuladas, sem tráfego HTTP real, para conferir a geração de dados, o encadeamento de token, as métricas, os dois modelos de carga, os endpoints e o tratamento de falhas. Ela não substitui a execução com k6 nem serve como evidência de performance.

```cmd
node --experimental-vm-modules tools/verify-logic.mjs
```

## Resultados das execuções de 13/12/2026

Ambiente: Windows, PowerShell, Grafana k6 2.4.0 (versão instalada anteriormente), API oficial local em `http://localhost:3000`. Os comandos, thresholds e resultados foram registrados no terminal. Os tempos abaixo correspondem às execuções desta implementação.

### Teste principal: cenários mistos

- Duração total: aproximadamente 61 s; 625 iterações, nenhuma descartada ou interrompida.
- 840 requisições HTTP; média de 47,08 ms, p95 de 66,29 ms.
- 1.420/1.536 checks aprovados (92,44%); 116 checks falharam.
- 71 tentativas de pedido, 13 pedidos confirmados e 58 respostas HTTP 503. Taxa de falhas HTTP global: 6,90%. Nenhuma resposta 4xx.
- Jornada: média de 2,09 s, p95 de 2,1 s e sucesso de 18,30% (valor exibido pelo k6).
- Dois thresholds violados: taxa de falhas do endpoint de pedidos (81,69% > 1%) e sucesso da jornada (18,30% < 90%).

| Endpoint (tag) | Média | p95 | Requests | Falhas HTTP | SLO |
|---|---:|---:|---:|---:|---|
| Cadastro | 16,89 ms | 18,53 ms | 71 | 0% | Atendido |
| Carrinho | 1,13 ms | 1,50 ms | 71 | 0% | Atendido |
| Listagem | 58,70 ms | 66,03 ms | 277 | 0% | Atendido |
| Login | 16,35 ms | 17,66 ms | 71 | 0% | Atendido |
| Pedido | 59,42 ms | 65,83 ms | 71 | 81,69% (58 HTTP 503) | Violado por erros |
| Pesquisa | 59,81 ms | 67,33 ms | 277 | 0% | Atendido |

Nota: a soma acima considera 838 solicitações das rotas dos cenários, além das duas solicitações de preparação (`GET /status` e consulta inicial de produtos). Os 116 checks reprovados são duas verificações malsucedidas para cada um dos 58 pedidos, não 116 erros HTTP distintos.

### Bônus: testes isolados de latência

| Requisição | Média | p95 | Requisições | Falhas HTTP | SLO |
|---|---:|---:|---:|---:|---|
| `GET /products?page=1&limit=20` | 688,86 ms | 808,94 ms | 4.162 | 0% | Violado (+72,22%) |
| `GET /search/products?q=Notebook&page=1&limit=20` | ≈ 1.650 ms (1,65 s) | ≈ 2.010 ms (2,01 s) | 4.162 | 0% | Violado (≈ +312,5%) |

Cada execução durou cerca de 69,6 s e registrou 8.324 checks aprovados (100%), duas verificações por request, sem respostas 4xx, 5xx, erros HTTP ou iterações descartadas. O executor teve platô configurado para 75 iterações/s e a taxa média observada foi de aproximadamente 59,79 req/s, incluindo as rampas. A média de pesquisa foi exibida pelo terminal com precisão de duas casas decimais em segundos; os valores em ms são aproximações.

Os dois endpoints de consulta violaram a meta de latência isoladamente, embora respondessem com HTTP 200. O endpoint `POST /orders` acrescenta um terceiro achado de disponibilidade: 58 das 71 tentativas retornaram HTTP 503 com mensagem de falha temporária. A identificação dessas violações satisfaz o requisito técnico do bônus. A nota final é atribuída pelo professor.

### Evidências e entregáveis

- [Dashboard da execução principal](reports/principal.html).
- [Dashboard da listagem de produtos](reports/slo-listagem.html).
- [Dashboard da pesquisa de produtos](reports/slo-pesquisa.html).
- [Relatório técnico de evidências (PDF)](reports/evidencias_k6_hesdras.pdf).

Os arquivos HTML tiveram sua existência e tamanho demonstrados no terminal. Este resumo e o PDF utilizam as métricas efetivamente registradas no log de execução; os dados internos dos novos HTMLs não foram inspecionados.

## Conclusão

A execução do projeto comprovou a aplicação dos dois modelos de carga e o funcionamento do fluxo de cadastro, autenticação e carrinho. Não houve iterações descartadas. Os testes identificaram baixa confiabilidade na criação de pedidos e degradação de latência nas consultas sob maior taxa de chegada. Os limites foram preservados; os thresholds reprovados constituem achados do experimento, não uma execução incompleta. Recomenda-se investigar o processamento de pedidos e a escalabilidade das consultas, repetir os cenários após eventuais melhorias e comparar os novos resultados.

Referências: [documentação Grafana k6](https://grafana.com/docs/k6/latest/), [executores](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/), [SharedArray](https://grafana.com/docs/k6/latest/javascript-api/k6-data/sharedarray/), [Web dashboard](https://grafana.com/docs/k6/latest/results-output/web-dashboard/).
