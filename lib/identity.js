import exec from 'k6/execution';

// A combinação identifica uma execução e uma iteração global dentro do cenário.
// O prefixo de UUID simplificado reduz colisões entre execuções independentes.
export function newRunId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
}

export function customerFor(template, runId) {
  const unique = runId + '-' + exec.scenario.name + '-' + exec.scenario.iterationInTest;
  return {
    name: template.name + ' ' + unique,
    email: template.alias + '+' + unique + '@example.test',
    password: template.password,
  };
}
