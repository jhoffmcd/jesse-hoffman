const { spawnSync } = require('node:child_process');

const yarn = process.env.npm_execpath;
if (!yarn || !/yarn/i.test(yarn)) {
  console.error('Run this check with yarn audit:check.');
  process.exit(1);
}

const baseline = require('./audit-baseline.json');
const result = spawnSync(process.execPath, [yarn, 'audit', '--json'], {
  cwd: __dirname,
  encoding: 'utf8',
  timeout: 60000,
  maxBuffer: 10 * 1024 * 1024,
});
if (result.error || result.signal) {
  console.error(
    'Dependency audit did not complete:',
    result.error?.message || result.signal
  );
  process.exit(1);
}

const findings = new Map();
let summary;
try {
  for (const line of result.stdout.trim().split('\n')) {
    if (!line) continue;
    const event = JSON.parse(line);
    if (event.type === 'error') throw new Error(event.data);
    if (event.type === 'auditSummary') summary = event.data;
    if (event.type !== 'auditAdvisory') continue;
    const advisory = event.data.advisory;
    for (const finding of advisory.findings) {
      for (const dependencyPath of finding.paths) {
        const key = `${advisory.id}:${dependencyPath}`;
        findings.set(key, {
          id: advisory.id,
          module: advisory.module_name,
          severity: advisory.severity,
          path: dependencyPath,
        });
      }
    }
  }
  if (!summary || (result.status !== 0 && findings.size === 0)) {
    throw new Error('No complete audit result was returned.');
  }
} catch (error) {
  console.error('Dependency audit failed:', error.message);
  process.exit(1);
}

const allowed = new Map(baseline.findings.map((f) => [`${f.id}:${f.path}`, f]));
const unexpected = [...findings]
  .filter(([key, f]) => {
    const known = allowed.get(key);
    return !known || known.severity !== f.severity || known.module !== f.module;
  })
  .map(([, finding]) => finding);

if (unexpected.length) {
  console.error(
    'New or changed dependency advisories; review and fix before merging:'
  );
  console.error(JSON.stringify(unexpected, null, 2));
  process.exit(1);
}
console.log(
  `PASS audit: no new advisories; ${findings.size} known legacy dependency paths remain.`
);
console.log(JSON.stringify(summary.vulnerabilities));
