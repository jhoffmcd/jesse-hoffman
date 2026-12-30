const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');
const baseline = require('./audit-baseline.json');
const source = fs.readFileSync(require.resolve('./verify-audit.cjs'), 'utf8');

function auditResult(findings) {
  const events = findings.map((finding) => ({
    type: 'auditAdvisory',
    data: {
      advisory: {
        id: finding.id,
        module_name: finding.module,
        severity: finding.severity,
        findings: [{ paths: [finding.path] }],
      },
    },
  }));
  events.push({ type: 'auditSummary', data: { vulnerabilities: {} } });
  return {
    status: findings.length ? 12 : 0,
    stdout: events.map(JSON.stringify).join('\n'),
  };
}

function runGate(result) {
  const exit = Symbol('exit');
  let status = 0;
  try {
    vm.runInNewContext(source, {
      __dirname,
      require(name) {
        if (name === 'node:child_process') return { spawnSync: () => result };
        if (name === './audit-baseline.json') return baseline;
        throw new Error(`Unexpected dependency: ${name}`);
      },
      process: {
        execPath: process.execPath,
        env: { npm_execpath: '/fixture/yarn.js' },
        exit(code) {
          status = code;
          throw exit;
        },
      },
      console: { log() {}, error() {} },
    });
  } catch (error) {
    if (error !== exit) throw error;
  }
  return status;
}

test('allows existing legacy findings and a clean audit', () => {
  assert.equal(runGate(auditResult(baseline.findings)), 0);
  assert.equal(runGate(auditResult([])), 0);
});

test('rejects a new advisory ID', () => {
  assert.equal(
    runGate(auditResult([{ ...baseline.findings[0], id: 999999999 }])),
    1
  );
});

test('rejects a new dependency path for an existing advisory', () => {
  assert.equal(
    runGate(
      auditResult([{ ...baseline.findings[0], path: 'new-dependency>postcss' }])
    ),
    1
  );
});

test('rejects a changed advisory severity', () => {
  assert.equal(
    runGate(auditResult([{ ...baseline.findings[0], severity: 'critical' }])),
    1
  );
});

test('rejects malformed and incomplete audit output', () => {
  assert.equal(runGate({ status: 1, stdout: 'not JSON' }), 1);
  assert.equal(runGate({ status: 1, stdout: '' }), 1);
});

test('rejects registry failures and timeouts', () => {
  assert.equal(
    runGate({
      status: 1,
      stdout: JSON.stringify({ type: 'error', data: 'Registry unavailable' }),
    }),
    1
  );
  assert.equal(runGate({ error: new Error('Timed out') }), 1);
});
