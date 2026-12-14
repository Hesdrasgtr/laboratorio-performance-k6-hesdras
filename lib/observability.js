import { Counter, Rate, Trend } from 'k6/metrics';

export const purchaseDuration = new Trend('jornada_compra_ms', true);
export const purchaseSuccess = new Rate('jornada_compra_sucesso');
export const completedOrders = new Counter('pedidos_confirmados');
export const applicationErrors = new Rate('respostas_5xx');
export const clientErrors = new Rate('respostas_4xx');

export function observeHttp(response, endpoint) {
  const tags = { endpoint };
  applicationErrors.add(response.status >= 500 && response.status < 600, tags);
  clientErrors.add(response.status >= 400 && response.status < 500, tags);
}
