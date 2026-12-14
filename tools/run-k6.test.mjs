import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { localUrl, selectScenarios, runLab } from './run-k6.mjs';

test('seleciona o conjunto de cenários e rejeita argumentos inválidos', () => {
  assert.deepEqual(selectScenarios('all').map(([name]) => name), ['principal', 'listagem', 'pesquisa']);
  assert.equal(selectScenarios('pesquisa')[0][1].endpoint, 'pesquisa');
  assert.throws(() => selectScenarios('qualquer'), /Use:/);
});

test('aceita somente o laboratório local', () => {
  assert.equal(localUrl(), 'http://localhost:3000');
  assert.equal(localUrl('http://127.0.0.1:3000/'), 'http://127.0.0.1:3000');
  assert.throws(() => localUrl('https://example.com'), /BASE_URL/);
});

test('executa os três cenários e mantém os relatórios anteriores', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'k6-runner-'));
  try {
    mkdirSync(join(cwd, 'reports'));
    const official = join(cwd, 'reports', 'principal.html');
    writeFileSync(official, 'evidência original');
    const requests = [];
    const spawn = (command, args, options) => {
      assert.equal(command, 'k6');
      if (args[0] === 'version') return { status: 0 };
      requests.push([args[1], options.env.ENDPOINT]);
      assert.equal(options.env.K6_WEB_DASHBOARD_PORT, '-1');
      writeFileSync(options.env.K6_WEB_DASHBOARD_EXPORT, 'relatório simulado');
      return { status: options.env.ENDPOINT === 'listagem' ? 99 : 0 };
    };
    const fetchImpl = async (url, options) => {
      assert.equal(url, 'http://localhost:3000/status');
      assert.equal(options.redirect, 'error');
      return { status: 200 };
    };
    const outcome = await runLab('all', { cwd, env: {}, spawn, fetchImpl, log() {} });
    assert.deepEqual(requests, [
      ['tests/main.js', undefined], ['tests/slo.js', 'listagem'], ['tests/slo.js', 'pesquisa'],
    ]);
    assert.equal(outcome.exitCode, 1);
    assert(outcome.results.every(r => r.exported));
    assert.equal(readFileSync(official, 'utf8'), 'evidência original');

    const later = await runLab('principal', { cwd, env: {}, spawn, fetchImpl, log() {} });
    assert.notEqual(later.directory, outcome.directory);
    assert.equal(later.exitCode, 0);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('interrompe antes de iniciar carga quando a API está indisponível', async () => {
  let calls = 0;
  await assert.rejects(runLab('all', {
    spawn: () => { calls++; return { status: 0 }; },
    fetchImpl: async () => ({ status: 503 }),
    env: {}, log() {},
  }), /HTTP 503/);
  assert.equal(calls, 1);
});

test('interrompe quando o k6 não está instalado', async () => {
  await assert.rejects(runLab('all', {
    spawn: () => ({ error: new Error('ENOENT'), status: null }),
    fetchImpl: async () => { throw new Error('Não deveria consultar a API'); },
    env: {}, log() {},
  }), /k6 indisponível/);
});
