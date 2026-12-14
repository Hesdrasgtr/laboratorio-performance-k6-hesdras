// Verificação local de lógica com doubles. NÃO é uma execução de carga k6 nem evidência do bônus.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function loadTest(entry, env = {}) {
  const calls = [], samples = new Map(), sleeps = [], registered = new Set(), tokens = new Map();
  const state = { rejectOrder: false, rejectLogin: false };
  const exec = { scenario: { name: 'mock', iterationInTest: 0 } };
  class Metric {
    constructor(name) { this.name = name; samples.set(name, []); }
    add(value, tags) { samples.get(this.name).push({ value, tags }); }
  }
  const response = (status, payload) => ({ status, body: JSON.stringify(payload), json: () => payload });
  const http = {
    request(method, url, raw, params) {
      const u = new URL(url);
      const body = raw ? JSON.parse(raw) : null;
      calls.push({ method, url, body, params });
      if (u.pathname === '/status') return response(200, { status: 'ok' });
      if (u.pathname === '/products' || u.pathname === '/search/products') {
        return response(200, { items: [{ id: 37, stock: 50 }, { id: 39, stock: 30 }] });
      }
      if (u.pathname === '/auth/register') {
        if (registered.has(body.email)) return response(409, {});
        registered.add(body.email);
        return response(201, { user: { id: registered.size } });
      }
      if (u.pathname === '/auth/login') {
        if (state.rejectLogin || !registered.has(body.email)) return response(401, {});
        const token = 'token-' + registered.size;
        tokens.set(token, body.email);
        return response(200, { token });
      }
      const token = params.headers.Authorization?.replace('Bearer ', '');
      if (!tokens.has(token)) return response(401, {});
      if (u.pathname === '/cart/items') {
        assert([37, 39].includes(body.productId));
        assert.equal(body.quantity, 1);
        return response(201, {});
      }
      if (u.pathname === '/orders') return state.rejectOrder ? response(503, { error: 'simulado' }) : response(201, { id: 23 });
      throw Error('Rota inesperada: ' + u.pathname);
    },
  };
  const mocks = {
    k6: {
      check(value, rules) { return Object.values(rules).map(fn => Boolean(fn(value))).every(Boolean); },
      group(_, fn) { fn(); },
      sleep(value) { sleeps.push(value); },
    },
    'k6/http': { default: http },
    'k6/data': { SharedArray: class { constructor(_, loader) { return loader(); } } },
    'k6/execution': { default: exec },
    'k6/metrics': { Trend: Metric, Counter: Metric, Rate: Metric },
  };
  const context = vm.createContext({ __ENV: env, console, open: p => fs.readFileSync(path.resolve(root, 'tests', p), 'utf8') });
  const cache = new Map();
  function getModule(specifier, parent = path.join(root, 'tests', '_')) {
    const id = specifier.startsWith('k6') ? specifier : path.resolve(path.dirname(parent), specifier);
    if (cache.has(id)) return cache.get(id);
    let mod;
    if (mocks[id]) {
      const v = mocks[id];
      mod = new vm.SyntheticModule(Object.keys(v), function () {
        for (const k of Object.keys(v)) this.setExport(k, v[k]);
      }, { context, identifier: id });
    } else {
      mod = new vm.SourceTextModule(fs.readFileSync(id, 'utf8'), { context, identifier: id });
    }
    cache.set(id, mod);
    return mod;
  }
  const mod = getModule(entry);
  await mod.link((spec, ref) => getModule(spec, ref.identifier));
  await mod.evaluate();
  return { namespace: mod.namespace, calls, samples, state, sleeps, exec, registered };
}

const m = await loadTest('./main.js');
const data = m.namespace.setup();
assert.equal(data.productIds.length, 2);
assert.equal(m.namespace.options.scenarios.compra_autenticada.executor, 'ramping-vus');
assert.equal(m.namespace.options.scenarios.leitura_catalogo.executor, 'ramping-arrival-rate');
m.exec.scenario.name = 'leitura_catalogo';
for (let i = 0; i < 4; i++) { m.exec.scenario.iterationInTest = i; m.namespace.browse(); }
assert(m.calls.some(c => c.url.includes('q=Notebook')));
assert(m.calls.some(c => c.url.includes('q=Smartphone')));
m.exec.scenario.name = 'compra_autenticada';
for (let i = 0; i < 4; i++) {
  m.exec.scenario.iterationInTest = i;
  m.state.rejectOrder = i === 2;
  m.state.rejectLogin = i === 3;
  m.namespace.purchase(data);
}
assert.equal(m.registered.size, 4);
assert.deepEqual(m.samples.get('jornada_compra_sucesso').map(x => x.value), [true, true, false, false]);
assert.equal(m.samples.get('jornada_compra_ms').length, 4);
assert.equal(m.samples.get('pedidos_confirmados').length, 2);
assert(m.calls.filter(c => /\/orders$/.test(c.url)).every(c => c.params.headers.Authorization.startsWith('Bearer token-')));
assert(m.sleeps.includes(0.8) && m.sleeps.includes(1.2));
assert(m.samples.get('respostas_5xx').some(x => x.value && x.tags.endpoint === 'pedido'));

for (const [target, expectedPath] of [['listagem','/products?page=1&limit=20'], ['pesquisa','/search/products?q=Notebook&page=1&limit=20']]) {
  const t = await loadTest('./slo.js', { ENDPOINT: target });
  t.namespace.default();
  assert.equal(t.calls.length, 1);
  assert.equal(t.calls[0].url, 'http://localhost:3000' + expectedPath);
  assert.equal(t.calls[0].params.tags.endpoint, target);
  assert(t.namespace.options.thresholds['http_req_duration{endpoint:' + target + '}'].includes('avg<=400'));
}
await assert.rejects(loadTest('./slo.js', { ENDPOINT: 'invalido' }), /ENDPOINT/);
await assert.rejects(loadTest('./main.js', { BASE_URL: 'https://example.com' }), /API local/);
console.log('Verificação de lógica concluída: setup, dados, URLs, auth, 2 modelos, métricas e tratamento de falhas.');
console.log('Nenhuma requisição real executada; os resultados acima não são métricas de performance.');
