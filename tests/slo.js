import { check } from 'k6';
import { isolatedLoad } from '../config/workloads.js';
import { SLO } from '../config/settings.js';
import { endpointPaths, isolatedRequest, bodyOf } from '../lib/api.js';

const endpoint = __ENV.ENDPOINT || 'listagem';
if (!Object.prototype.hasOwnProperty.call(endpointPaths, endpoint)) {
  throw new Error('ENDPOINT deve ser listagem ou pesquisa.');
}

// Cada execução exercita apenas uma rota. Respostas 4xx são distinguidas de 5xx.
export const options = {
  scenarios: isolatedLoad,
  thresholds: {
    ['http_req_duration{endpoint:' + endpoint + '}']: ['avg<=' + SLO.averageMs],
    ['http_req_failed{endpoint:' + endpoint + '}']: ['rate<=' + SLO.errorRate],
    ['respostas_5xx{endpoint:' + endpoint + '}']: ['rate<=' + SLO.errorRate],
    ['respostas_4xx{endpoint:' + endpoint + '}']: ['rate==0'],
    checks: ['rate==1'],
    dropped_iterations: ['count==0'],
  },
};

export default function () {
  const response = isolatedRequest(endpoint);
  check(response, {
    'HTTP 200': r => r.status === 200,
    'resposta contém items': r => Array.isArray(bodyOf(r)?.items),
  });
}
