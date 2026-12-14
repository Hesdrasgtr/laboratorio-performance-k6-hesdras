// Alvo local por padrão, para que a carga não seja enviada por engano a terceiros.
const target = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');
if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(target)) {
  throw new Error('Use uma API local (localhost ou 127.0.0.1) para este laboratório.');
}
export const BASE_URL = target;
export const JSON_HEADERS = { 'Content-Type': 'application/json' };
export const SLO = { averageMs: 400, errorRate: 0.01 };
