import { check, sleep, group } from 'k6';
import { SharedArray } from 'k6/data';
import exec from 'k6/execution';
import { mixedLoad } from '../config/workloads.js';
import { SLO } from '../config/settings.js';
import { newRunId, customerFor } from '../lib/identity.js';
import { ping, seedProducts, bodyOf, catalogRequest, register, login, addItem, placeOrder } from '../lib/api.js';
import { purchaseDuration, purchaseSuccess, completedOrders } from '../lib/observability.js';

const customers = new SharedArray('customer-profiles', () => JSON.parse(open('../data/customers.json')));
const queries = new SharedArray('catalog-queries', () => JSON.parse(open('../data/queries.json')));

// SLO por rota; a agregação global não mascara um endpoint degradado.
const routeThresholds = {};
for (const route of ['listagem', 'pesquisa', 'cadastro', 'login', 'carrinho', 'pedido']) {
  routeThresholds['http_req_duration{endpoint:' + route + '}'] = ['avg<=' + SLO.averageMs];
  routeThresholds['http_req_failed{endpoint:' + route + '}'] = ['rate<=' + SLO.errorRate];
}
export const options = {
  scenarios: mixedLoad,
  thresholds: {
    ...routeThresholds,
    jornada_compra_sucesso: ['rate>=0.90'],
    jornada_compra_ms: ['p(95)<5000'],
    dropped_iterations: ['count==0'],
  },
};

function validCatalog(response) {
  const body = bodyOf(response);
  return response.status === 200 && body && Array.isArray(body.items);
}

export function setup() {
  const status = ping();
  if (!check(status, { 'API responde a /status': r => r.status === 200 })) {
    throw new Error('API indisponível: verifique BASE_URL e inicie o servidor.');
  }
  const catalog = seedProducts();
  if (!check(catalog, { 'massa de produtos disponível': validCatalog })) {
    throw new Error('Não foi possível obter produtos reais do laboratório.');
  }
  const productIds = bodyOf(catalog).items
    .filter(p => Number.isInteger(p.id) && Number(p.stock) > 0)
    .map(p => p.id);
  if (!productIds.length) throw new Error('Nenhum produto com estoque no catálogo inicial.');
  return { runId: newRunId(), productIds };
}

export function browse() {
  const query = queries[exec.scenario.iterationInTest % queries.length];
  const response = catalogRequest(query);
  check(response, {
    'catálogo retorna HTTP 200': r => r.status === 200,
    'catálogo contém lista de itens': validCatalog,
  });
  // Não há sleep no modelo aberto: a taxa é agendada pelo executor.
}

export function purchase(data) {
  const started = Date.now();
  let success = false;
  const iteration = exec.scenario.iterationInTest;
  const profile = customers[iteration % customers.length];
  const customer = customerFor(profile, data.runId);
  try {
    group('Jornada de compra', () => {
      const registration = register(customer);
      if (!check(registration, { 'cadastro único HTTP 201': r => r.status === 201 })) return;

      const authorization = login(customer);
      const token = bodyOf(authorization)?.token;
      if (!check(authorization, {
        'login HTTP 200': r => r.status === 200,
        'token retornado': () => typeof token === 'string' && token.length > 0,
      })) return;

      sleep(0.8); // Tempo de decisão após autenticação.
      const productId = data.productIds[iteration % data.productIds.length];
      const cart = addItem(productId, token);
      if (!check(cart, { 'carrinho HTTP 201': r => r.status === 201 })) return;

      sleep(1.2); // Tempo para revisar o carrinho.
      const order = placeOrder(token);
      success = check(order, {
        'pedido HTTP 201': r => r.status === 201,
        'pedido possui identificador': r => bodyOf(r)?.id != null,
      });
      if (success) completedOrders.add(1);
      else console.warn('Pedido não confirmado: HTTP ' + order.status + ' | ' + order.body);
    });
  } finally {
    // Uma amostra por tentativa, inclusive em retornos antecipados.
    purchaseSuccess.add(success);
    purchaseDuration.add(Date.now() - started);
  }
  sleep(0.5);
}
