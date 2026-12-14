// Os modelos usam executores e taxas independentes.
export const mixedLoad = {
  leitura_catalogo: {
    executor: 'ramping-arrival-rate',
    exec: 'browse',
    startRate: 2,
    timeUnit: '1s',
    preAllocatedVUs: 15,
    maxVUs: 40,
    stages: [
      { duration: '15s', target: 12 },
      { duration: '30s', target: 12 },
      { duration: '15s', target: 0 },
    ],
    gracefulStop: '10s',
  },
  compra_autenticada: {
    executor: 'ramping-vus',
    exec: 'purchase',
    startVUs: 0,
    stages: [
      { duration: '15s', target: 4 },
      { duration: '30s', target: 4 },
      { duration: '15s', target: 0 },
    ],
    gracefulRampDown: '15s',
    gracefulStop: '15s',
  },
};

export const isolatedLoad = {
  carga_isolada: {
    executor: 'ramping-arrival-rate',
    exec: 'default',
    startRate: 5,
    timeUnit: '1s',
    preAllocatedVUs: 180,
    maxVUs: 220,
    stages: [
      { duration: '15s', target: 75 },
      { duration: '40s', target: 75 },
      { duration: '15s', target: 0 },
    ],
    gracefulStop: '15s',
  },
};
