import { execFileSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';

const revision = process.env.VERIFY_BASE_REF || 'origin/main';
const root = path.resolve('.verification/baseline');
if (existsSync(root))
  throw new Error(
    'Baseline already exists. Remove its worktree explicitly before preparing a new baseline.'
  );
mkdirSync('.verification', { recursive: true });
execFileSync('git', ['worktree', 'add', '--detach', root, revision], {
  stdio: 'inherit',
});
const yarn = process.env.npm_execpath;
if (!yarn || !/yarn/i.test(yarn))
  throw new Error('Run with yarn visual:prepare');
for (const args of [
  ['install', '--frozen-lockfile', '--ignore-scripts', '--non-interactive'],
  [
    'run',
    existsSync(path.join(root, 'vite.config.js')) ? 'build:test' : 'build',
  ],
]) {
  execFileSync(process.execPath, [yarn, ...args], {
    cwd: root,
    stdio: 'inherit',
  });
}
console.log(`Prepared visual baseline ${revision} at ${root}`);
