import http from 'k6/http';
import { BASE_URL, JSON_HEADERS } from '../config/settings.js';
import { observeHttp } from './observability.js';

function send(method, path, endpoint, payload = null, token = '') {
  const headers = Object.assign({}, JSON_HEADERS);
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = http.request(method, BASE_URL + path, payload === null ? null : JSON.stringify(payload), {
    headers,
    tags: { endpoint, name: method + ' ' + path.split('?')[0] },
    timeout: '10s',
  });
  observeHttp(response, endpoint);
  return response;
}

export function bodyOf(response) {
  try { return response.json(); } catch (_) { return null; }
}
export const endpointPaths = {
  listagem: '/products?page=1&limit=20',
  pesquisa: '/search/products?q=Notebook&page=1&limit=20',
};
export const ping = () => send('GET', '/status', 'status');
export const listProducts = (page = 1, limit = 20) =>
  send('GET', '/products?page=' + page + '&limit=' + limit, 'listagem');
export const seedProducts = () => send('GET', '/products?page=1&limit=100', 'preparo_catalogo');
export const searchProducts = (term, page = 1, limit = 20) =>
  send('GET', '/search/products?q=' + encodeURIComponent(term) + '&page=' + page + '&limit=' + limit, 'pesquisa');
export const register = (customer) => send('POST', '/auth/register', 'cadastro', customer);
export const login = ({ email, password }) => send('POST', '/auth/login', 'login', { email, password });
export const addItem = (productId, token) => send('POST', '/cart/items', 'carrinho', { productId, quantity: 1 }, token);
export const placeOrder = (token) => send('POST', '/orders', 'pedido', null, token);

export function catalogRequest(query) {
  if (query.kind === 'pesquisa') return searchProducts(query.term, query.page, query.limit);
  return listProducts(query.page, query.limit);
}

export function isolatedRequest(endpoint) {
  if (!endpointPaths[endpoint]) throw new Error('ENDPOINT deve ser listagem ou pesquisa.');
  return send('GET', endpointPaths[endpoint], endpoint);
}
