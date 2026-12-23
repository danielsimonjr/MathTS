import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseSuites } from './check-skip-budget.mjs';

const SCRIPT = fileURLToPath(new URL('./merge-package-coverage.mjs', import.meta.url));
const lcov = (...hits) =>
  ['TN:', 'SF:src/a.ts', ...hits.map((h, i) => `DA:${i + 1},${h}`), 'end_of_record', ''].join('\n');
const log = (pkg, passed, skipped) =>
  [
    `##[group]@scope/${pkg}:test:coverage`,
    `      Tests  ${passed} passed | ${skipped} skipped (${passed + skipped})`,
    '##[endgroup]',
    ' Tasks:    1 successful, 1 total',
  ].join('\n');

let root;
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'merge-package-coverage-'));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

function put(path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}
const merge = (...parts) =>
  spawnSync(process.execPath, [SCRIPT, 'out.log', ...parts], { cwd: root, encoding: 'utf8' });

test('merges the shards of a package, copies the others and joins the logs', () => {
  put('p/packages-coverage.log', log('core', 5, 1));
  put('p/core/coverage/lcov.info', lcov(1, 0));
  put('f1/packages-coverage.log', log('functions', 10, 2));
  put('f1/functions/coverage/lcov.info', lcov(1, 0, 0));
  put('f2/packages-coverage.log', log('functions', 20, 3));
  put('f2/functions/coverage/lcov.info', lcov(2, 4, 0));
  const run = merge('p', 'f1', 'f2');
  assert.equal(run.status, 0, run.stderr);
  assert.equal(readFileSync(join(root, 'core/coverage/lcov.info'), 'utf8'), lcov(1, 0));
  const functions = readFileSync(join(root, 'functions/coverage/lcov.info'), 'utf8');
  assert.match(functions, /DA:1,3\nDA:2,4\nDA:3,0\nLF:3\nLH:2/);
  const suites = parseSuites(readFileSync(join(root, 'out.log'), 'utf8'));
  assert.deepEqual(suites.get('@scope/core'), { summarized: true, notRun: 1 });
  assert.deepEqual(suites.get('@scope/functions'), { summarized: true, notRun: 5 });
});

test('a missing part, log or report is an error', () => {
  put('p/packages-coverage.log', log('core', 5, 1));
  put('p/core/coverage/lcov.info', lcov(1));
  put('empty/packages-coverage.log', log('functions', 1, 0));
  put('silent/functions/coverage/lcov.info', lcov(1));
  for (const part of ['lost', 'empty', 'silent']) {
    const run = merge('p', part);
    assert.equal(run.status, 1, part);
    assert.match(run.stderr, /merge-package-coverage: (missing|no lcov)/, part);
  }
});
