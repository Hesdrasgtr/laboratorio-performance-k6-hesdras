# Laboratório de Performance K6 — Hesdras

**Trabalho de conclusão de disciplina de pós-graduação · Hesdras Rodrigues**

[![Validação técnica](https://github.com/Hesdrasgtr/laboratorio-performance-k6-hesdras/actions/workflows/validacao.yml/badge.svg)](https://github.com/Hesdrasgtr/laboratorio-performance-k6-hesdras/actions/workflows/validacao.yml)

Projeto de engenharia de qualidade para avaliação da latência e confiabilidade de uma API de e-commerce sob carga, com Grafana k6, JavaScript, dados externos e critérios de desempenho rastreáveis.

| Escopo | Resultado registrado em 13/12/2026 |
|---|---|
| 13 conceitos obrigatórios | Implementados e documentados |
| Modelos de carga | Aberto (throughput) e fechado (VUs) |
| Violações do SLO | Listagem, pesquisa e criação de pedidos |
| Entregáveis | 3 dashboards HTML e 1 relatório técnico PDF |

**Navegação:** [Desafio da disciplina](#desafio-proposto-pela-disciplina) · [Execução rápida](#execução-rápida) · [Estratégia de teste](#estratégia-de-teste) · [Rastreabilidade dos requisitos](#rastreabilidade-dos-13-conceitos-obrigatórios) · [Resultados](#resultados-das-execuções-de-13122026) · [Evidências](#evidências-e-entregáveis) · [Validação automatizada](#validação-automatizada)

## Contexto acadêmico e apresentação

**Disciplina:** Testes de Performance  
**Trabalho de conclusão:** Desafio de Testes de Performance com K6  
**Aluno:** Hesdras Rodrigues

Como analista de testes, busco aplicar os conceitos de engenharia de qualidade tanto à validação funcional quanto à avaliação da confiabilidade e do desempenho das aplicações. Neste trabalho de conclusão de disciplina, meu propósito foi aproximar o aprendizado acadêmico de um cenário real de atuação em QA, utilizando métricas, critérios de aceitação e evidências para identificar problemas e fundamentar recomendações técnicas.

Conduzi a configuração do ambiente local, a execução dos cenários de carga na API oficial, a geração dos dashboards, a organização das evidências e a conferência dos resultados. O trabalho valoriza a rastreabilidade entre os requisitos da disciplina, os scripts de teste e as métricas coletadas, de modo a permitir a reprodução das execuções e a avaliação dos achados.

## Objetivo

Avaliar o desempenho, a capacidade de resposta e a confiabilidade de uma API de e-commerce em diferentes condições de carga, por meio do Grafana k6. O projeto combina dois modelos de carga — aberto e fechado — para representar, respectivamente, uma taxa de chegada de requisições e a atividade de usuários virtuais em uma jornada de compra.

A estratégia contempla a consulta e pesquisa de produtos, o cadastro de clientes com dados exclusivos, a autenticação, a inclusão de itens no carrinho e a criação de pedidos. Também são executados testes isolados para investigar a degradação de desempenho nos endpoints de consulta.

Além da aplicação dos conceitos obrigatórios da disciplina, o objetivo é identificar violações dos objetivos de nível de serviço (SLOs), documentar os resultados de maneira reproduzível e demonstrar como a análise de desempenho pode contribuir para a melhoria contínua da qualidade do software.

O sistema sob teste é a [API de eCommerce disponibilizada na disciplina](https://github.com/tiagotaq/ecommerce_performance_lab_api), iniciada localmente em uma pasta separada. O repositório concentra a estrutura de testes de performance, seus utilitários e as evidências, sem redistribuir o código da API oficial.

## Desafio proposto pela disciplina

O trabalho consiste em implementar um projeto de testes de performance com k6 e demonstrar a aplicação dos seguintes conceitos:

1. Ramp-up e Ramp-down (stages).
2. Think Time (sleep).
3. Checks.
4. Thresholds.
5. Geração dinâmica de dados exclusivos para cadastros.
6. Reaproveitamento de dados retornados por outras requisições, como tokens de autenticação.
7. Variáveis de ambiente.
8. Leitura e utilização de massa externa com SharedArray (Data Driven Test).
9. Uso da função setup.
10. Criação de métricas customizadas.
11. Aplicação do modelo de carga fechado, baseado na quantidade de usuários virtuais.
12. Aplicação do modelo de carga aberto, baseado em throughput.
13. Modularização dos testes.

Cada conceito deve estar implementado e explicado no README, com identificação do local onde foi aplicado. A [matriz de rastreabilidade](#rastreabilidade-dos-13-conceitos-obrigatórios) apresenta o atendimento a esses requisitos, com links para os trechos correspondentes do código.

O enunciado permite trabalhar com uma API própria, a API de e-commerce disponibilizada pelo professor ou a API de pets utilizada na disciplina (esta última implica redução de um ponto). Neste projeto, optei pela API oficial de e-commerce para explorar também os problemas de performance propostos no desafio de bônus.

### Desafio adicional — análise de SLOs

O enunciado prevê um ponto adicional pela identificação e comprovação de pelo menos dois endpoints da API de e-commerce que violem um ou ambos os seguintes limites:

| Indicador | SLO esperado |
|---|---:|
| Duração média das requisições | Até 400 ms |
| Taxa de erros da aplicação | Até 1% |

Erros provocados pelo envio de requisições inválidas não constituem evidência de falha da aplicação para fins do bônus. Por isso, o projeto distingue respostas HTTP 4xx de 5xx, utiliza checks e examina resultados por endpoint.

As execuções registradas identificaram três endpoints com violações dos SLOs: listagem de produtos, pesquisa de produtos e criação de pedidos. Os valores medidos e suas evidências são apresentados na seção de [resultados](#resultados-das-execuções-de-13122026).

### Entregáveis exigidos

- **Repositório:** [Laboratório de Performance K6 — Hesdras](https://github.com/Hesdrasgtr/laboratorio-performance-k6-hesdras).
- **Dashboard HTML:** relatório web de uma execução do teste, complementado pelos dashboards dos dois cenários isolados.
- **Bônus:** documento técnico com a identificação das requisições, métricas e evidências das violações observadas.
- **Reprodutibilidade:** instruções para instalar e iniciar a API oficial e executar os testes k6 no ambiente local.

O enunciado determina ainda que, caso seja utilizada uma API própria, seu código-fonte esteja no repositório e os testes estejam organizados em `test/k6/`. Como este projeto utiliza a API oficial disponibilizada na disciplina, a API é iniciada separadamente e a estrutura dos testes está documentada nas seções seguintes.

Os scripts e a documentação foram preparados com apoio de IA, e as execuções reais e a coleta das evidências foram conduzidas por Hesdras Rodrigues.

## Execução rápida

**Pré-requisitos:** Git, Node.js (recomendado 24 LTS), npm para a API e Grafana k6. As rotinas de teste e os utilitários deste repositório não precisam de `npm install`.

### 1. Baixar o projeto

Em uma pasta de trabalho no Windows:

```powershell
git clone https://github.com/Hesdrasgtr/laboratorio-performance-k6-hesdras.git
cd laboratorio-performance-k6-hesdras
k6 version
node --version
```

Se o k6 não estiver instalado, execute `winget install k6 --source winget` e reabra o terminal.

### 2. Iniciar a API oficial em outro terminal

Em uma pasta que não seja a raiz deste projeto, clone a API do professor e inicie o servidor:

```powershell
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git
cd ecommerce_performance_lab_api
npm.cmd install
npm.cmd start
```

O sufixo `.cmd` permite executar o npm no PowerShell sem alterar a política de execução de scripts. Se já tiver a API clonada, entre na pasta correspondente e use os dois últimos comandos. No Linux/macOS, use `npm install` e `npm start`. Mantenha esse terminal aberto e confirme a resposta em [localhost:3000/status](http://localhost:3000/status).

### 3. Executar os testes em um único comando

No terminal do projeto de testes (PowerShell, CMD ou Bash):

```shell
node tools/run-k6.mjs all
```

O executor verifica a presença do k6, consulta a disponibilidade da API local, executa o teste principal e os dois testes isolados, e exporta um HTML por cenário. Cada rodada cria uma pasta exclusiva em `reports/runs/`; os relatórios originais da entrega não são sobrescritos.

Também é possível executar apenas um cenário:

| Comando | Cenário |
|---|---|
| `node tools/run-k6.mjs principal` | Leitura de catálogo + compra autenticada |
| `node tools/run-k6.mjs listagem` | SLO de listagem de produtos |
| `node tools/run-k6.mjs pesquisa` | SLO de pesquisa de produtos |

As três execuções são sequenciais. Use somente a instância local destinada ao laboratório. Se um teste retornar código diferente de zero, os demais ainda são executados. O executor retorna código 1 quando qualquer execução falha ou seu HTML não é encontrado, mantendo os indicadores reais do teste. Para investigar uma falha, consulte os thresholds e mensagens do terminal.

> Os dashboards automáticos são exportados sem manter a interface web em tempo real aberta. Para acompanhar via navegador durante a carga, use a execução manual descrita abaixo. Novas rodadas são ignoradas pelo Git para preservar o conjunto de evidências já publicado.

## Estratégia de teste

| Cenário | Executor | Ramp-up | Platô | Ramp-down |
|---|---|---|---|---|
| Leitura de catálogo | Modelo aberto | 2 → 12 iterações/s em 15 s | 12 iterações/s por 30 s | 12 → 0 em 15 s |
| Compra autenticada | Modelo fechado | 0 → 4 VUs em 15 s | 4 VUs por 30 s | 4 → 0 em 15 s |
| Bônus (uma rota por execução) | Modelo aberto | 5 → 75 iterações/s em 15 s | 75 iterações/s por 40 s | 75 → 0 em 15 s |

Os dois cenários principais são simultâneos e usam executores diferentes. No cenário aberto, há uma requisição por iteração. Na jornada fechada, cada iteração cadastra um cliente exclusivo, autentica-o, inclui um produto no carrinho e tenta criar o pedido. Pausas simulam o comportamento humano. As consultas isoladas do bônus utilizam 180 VUs pré-alocados e até 220 VUs, dimensionados para acomodar maior latência. A taxa configurada representa iterações/s, não a garantia de requisições concluídas por segundo; `dropped_iterations` verifica se houve iterações descartadas.

## Arquitetura

```mermaid
flowchart TD
    M["Massa de dados JSON"] --> T["Testes K6"]
    C["Configurações e perfis de carga"] --> T
    T --> A["Modelo aberto: catálogo"]
    T --> F["Modelo fechado: jornada de compra"]
    T --> I["Bônus: endpoints isolados"]
    A --> H["Cliente HTTP reutilizável"]
    F --> H
    I --> H
    H --> API["API oficial local"]
    H --> O["Métricas e thresholds"]
    O --> R["Dashboards HTML e PDF"]
```

```text
.github/workflows/
  validacao.yml        integração contínua (verificações simuladas)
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
tools/
  run-k6.mjs           executor local dos três cenários
  run-k6.test.mjs      testes do executor com simulações
  verify-logic.mjs     validação de lógica dos cenários com respostas simuladas
reports/
  README.md            índice das evidências
  principal.html       dashboard dos cenários mistos
  slo-listagem.html    dashboard de listagem
  slo-pesquisa.html    dashboard de pesquisa
  evidencias_k6_hesdras.pdf
  runs/                novas rodadas locais (não versionadas)
```

## Rastreabilidade dos 13 conceitos obrigatórios

| # | Conceito exigido | Localização exata | Aplicação |
|---|---|---|---|
| 1 | Ramp-up e ramp-down | [workloads.js](config/workloads.js#L2-L46) | `stages` aumentam, mantêm e reduzem a carga em VUs ou iterações/s. |
| 2 | Think Time | [main.js](tests/main.js#L78-L97) | Pausas de 0,8 s, 1,2 s e 0,5 s simulam a decisão e revisão do usuário. |
| 3 | Checks | [main.js](tests/main.js#L34-L88), [slo.js](tests/slo.js#L24-L30) | Verifica status HTTP, itens, token e identificação do pedido. |
| 4 | Thresholds | [main.js](tests/main.js#L13-L27), [slo.js](tests/slo.js#L12-L22) | Limites de latência e falhas por rota; também sucesso/tempo da jornada e iterações descartadas. No bônus, checks e taxas 4xx/5xx são aferidos separadamente. |
| 5 | Geração dinâmica de dados exclusivos | [identity.js](lib/identity.js#L5-L16) | Combina o identificador da execução, cenário e iteração global para criar e-mails exclusivos. |
| 6 | Reaproveitamento de dados de requisições | [main.js](tests/main.js#L71-L84), [api.js](lib/api.js#L5-L14) | Token retornado no login é reutilizado no carrinho e pedido via Bearer; IDs reais vêm do setup. |
| 7 | Variáveis de ambiente | [settings.js](config/settings.js#L1-L8), [slo.js](tests/slo.js#L6-L9) | `BASE_URL` define a API; `ENDPOINT` seleciona o teste isolado. O executor configura as variáveis do dashboard. |
| 8 | SharedArray / Data Driven Test | [main.js](tests/main.js#L10-L11), [browse](tests/main.js#L50-L58), [purchase](tests/main.js#L60-L65) | Dois SharedArrays leem [customers.json](data/customers.json) e [queries.json](data/queries.json) via `open()` e fornecem os dados por iteração. |
| 9 | Setup | [main.js](tests/main.js#L34-L48) | Verifica `/status`, consulta produtos com estoque e repassa runId e IDs aos cenários. |
| 10 | Métricas customizadas | [observability.js](lib/observability.js#L3-L13) | Trend para duração da jornada, Rates para sucesso e 4xx/5xx, Counter para pedidos confirmados. |
| 11 | Modelo fechado | [workloads.js](config/workloads.js#L17-L28) | Executor `ramping-vus`: até 4 VUs executam a jornada com pausas. |
| 12 | Modelo aberto | [workloads.js](config/workloads.js#L3-L16), [workloads.js](config/workloads.js#L31-L46) | Executor `ramping-arrival-rate`: agendamento de iterações por taxa de chegada, independente do tempo de resposta. |
| 13 | Modularização | [config/](config/), [lib/](lib/), [data/](data/), [tests/](tests/) | Configurações, massa, HTTP, identidade e métricas são módulos separados, reutilizados por imports. |

## SLO e critérios de avaliação

- Média HTTP por endpoint: até **400 ms**.
- Falhas HTTP por endpoint: até **1%**. Nos testes isolados, a taxa de respostas 5xx é aferida separadamente da taxa 4xx (que deve ser zero).
- Critérios complementares da jornada: pelo menos 90% de sucesso e p95 abaixo de 5 s. O tempo da jornada inclui as requisições e as duas pausas intermediárias.
- Iterações descartadas: zero.
- Bônus: comprovar pelo menos dois endpoints acima de 400 ms e/ou 1% de erros da aplicação, sem confundir requisições inválidas com falhas do serviço.

Se um limite for violado, o teste pode terminar com código de saída diferente de zero. Isso é um achado, não justificativa para flexibilizar o SLO. A taxa `http_req_failed` inclui falhas HTTP, enquanto as métricas 4xx e 5xx permitem investigar a natureza dos erros.

## Execução manual (alternativa)

Com a API oficial ativa, em PowerShell, na raiz deste projeto:

```powershell
$env:BASE_URL="http://localhost:3000"
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_PORT="5665"
New-Item -ItemType Directory -Force reports/runs/manual | Out-Null

$env:K6_WEB_DASHBOARD_EXPORT="reports/runs/manual/principal.html"
k6 run tests/main.js

$env:ENDPOINT="listagem"
$env:K6_WEB_DASHBOARD_EXPORT="reports/runs/manual/slo-listagem.html"
k6 run tests/slo.js

$env:ENDPOINT="pesquisa"
$env:K6_WEB_DASHBOARD_EXPORT="reports/runs/manual/slo-pesquisa.html"
k6 run tests/slo.js
```

Durante uma execução, o dashboard em tempo real pode ser aberto em `http://127.0.0.1:5665`. Feche a janela do dashboard ao final de cada cenário para não manter o processo k6 aberto. Escolha uma nova pasta para rodadas manuais posteriores para não sobrescrever os resultados anteriores.

No CMD, use `set BASE_URL=http://localhost:3000`; no Git Bash, `export BASE_URL=http://localhost:3000`. Adote a sintaxe correspondente para as demais variáveis. As requisições isoladas são `GET /products?page=1&limit=20` e `GET /search/products?q=Notebook&page=1&limit=20`.

## Validação automatizada

O [workflow de validação técnica](.github/workflows/validacao.yml) foi configurado para executar no GitHub Actions a cada push na branch main, a cada pull request destinado à main e sob acionamento manual. Pode ser consultado na aba [Actions](https://github.com/Hesdrasgtr/laboratorio-performance-k6-hesdras/actions).

Para executar as mesmas verificações localmente com Node.js:

```shell
node --check tools/run-k6.mjs
node --experimental-vm-modules tools/verify-logic.mjs
node --test tools/run-k6.test.mjs
```

A primeira verificação valida a sintaxe do executor. A segunda utiliza respostas simuladas para conferir dados, tokens, métricas, modelos de carga e tratamento de erros. A terceira cobre seleção de cenários, restrição a alvos locais, preservação dos relatórios, continuação após falhas e pré-requisitos.

**O workflow não gera tráfego real:** não instala nem inicia a API, e não executa carga no GitHub Actions. A aprovação dessas verificações não certifica o SLO; as evidências de desempenho são obtidas exclusivamente com k6 e a API oficial em execução local.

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

| Prioridade de investigação | Achado | Próxima ação recomendada |
|---|---|---|
| Alta | `POST /orders`: 81,69% de falhas com HTTP 503 | Investigar logs e dependências do processamento de pedidos sob carga. |
| Alta | Pesquisa: média de aproximadamente 1.650 ms | Analisar tempo de processamento da consulta e saturação de recursos. |
| Média | Listagem: média de 688,86 ms | Investigar custo da paginação e capacidade sob maior throughput. |

As prioridades são recomendações de triagem baseadas nas medições do experimento, não causas-raiz comprovadas.

Referências: [documentação Grafana k6](https://grafana.com/docs/k6/latest/), [executores](https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/), [SharedArray](https://grafana.com/docs/k6/latest/javascript-api/k6-data/sharedarray/), [Web dashboard](https://grafana.com/docs/k6/latest/results-output/web-dashboard/).
