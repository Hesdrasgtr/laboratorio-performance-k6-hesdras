// Execução local e sequencial, sem sobrescrever evidências da entrega.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const scenarios = {
  principal: { script: 'tests/main.js', file: 'principal.html' },
  listagem: { script: 'tests/slo.js', file: 'slo-listagem.html', endpoint: 'listagem' },
  pesquisa: { script: 'tests/slo.js', file: 'slo-pesquisa.html', endpoint: 'pesquisa' },
};

export function selectScenarios(mode = 'all') {
  if (mode === 'all') return Object.entries(scenarios);
  if (Object.hasOwn(scenarios, mode)) return [[mode, scenarios[mode]]];
  throw new Error('Use: node tools/run-k6.mjs [all|principal|listagem|pesquisa]');
}

export function localUrl(value) {
  const target = (value || 'http://localhost:3000').replace(/\/+$/, '');
  if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(target)) {
    throw new Error('BASE_URL deve apontar para localhost ou 127.0.0.1.');
  }
  return target;
}

export async function runLab(mode = 'all', {
  cwd = root, env = process.env, spawn = spawnSync, fetchImpl = fetch, log = console.log,
} = {}) {
  const selected = selectScenarios(mode);
  const baseUrl = localUrl(env.BASE_URL);
  const version = spawn('k6', ['version'], { cwd, env, stdio: 'inherit' });
  if (version.error || version.status !== 0) {
    throw new Error('k6 indisponível. Instale o Grafana k6 e confirme com k6 version.');
  }

  // Não segue redirecionamentos para fora da API local.
  let status;
  try {
    const response = await fetchImpl(baseUrl + '/status', {
      redirect: 'error', signal: AbortSignal.timeout(5000),
    });
    status = response.status;
    await response.body?.cancel();
  } catch (cause) {
    throw new Error('API local indisponível. Inicie a API oficial e confirme /status.', { cause });
  }
  if (status !== 200) throw new Error('API local: /status retornou HTTP ' + status);

  const runsDir = join(cwd, 'reports', 'runs');
  mkdirSync(runsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const directory = mkdtempSync(join(runsDir, stamp + '-'));
  const results = [];

  for (const [name, scenario] of selected) {
    const report = join(directory, scenario.file);
    const runEnv = {
      ...env,
      BASE_URL: baseUrl,
      K6_WEB_DASHBOARD: 'true',
      K6_WEB_DASHBOARD_EXPORT: report,
      // Exporta HTML sem manter a porta HTTP aberta durante a sequência.
      K6_WEB_DASHBOARD_PORT: '-1',
      K6_WEB_DASHBOARD_OPEN: 'false',
      K6_WEB_DASHBOARD_PERIOD: '10s',
    };
    if (scenario.endpoint) runEnv.ENDPOINT = scenario.endpoint;
    else delete runEnv.ENDPOINT;

    log('\n>>> ' + name + ' | ' + scenario.script);
    const execution = spawn('k6', ['run', scenario.script], {
      cwd, env: runEnv, stdio: 'inherit',
    });
    const exported = existsSync(report);
    const code = execution.status;
    const error = execution.error?.message || execution.signal || null;
    results.push({ name, code, exported, error, report });
    // Não interrompe os demais cenários quando um threshold é violado.
  }

  log('\n=== Resumo das execuções ===');
  for (const result of results) {
    log(result.name + ': saída ' + (result.code ?? 'indisponível')
      + ' | HTML ' + (result.exported ? 'gerado' : 'não encontrado')
      + (result.error ? ' | ' + result.error : ''));
  }
  log('Pasta de evidências: ' + directory);
  log('Consulte os thresholds exibidos pelo k6; saída não zero também pode indicar falha de execução.');
  // Preserva a indicação de reprovação mesmo quando os HTMLs são exportados.
  const exitCode = results.every(r => r.code === 0 && r.exported && !r.error) ? 0 : 1;
  return { directory, results, exitCode };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Uso: node tools/run-k6.mjs [all|principal|listagem|pesquisa]');
  } else {
    try {
      if (args.length > 1) throw new Error('Informe apenas um cenário ou all.');
      const outcome = await runLab(args[0]);
      process.exitCode = outcome.exitCode;
    } catch (error) {
      console.error('Falha: ' + error.message);
      process.exitCode = 1;
    }
  }
}
