import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { isFlagged, normalizedTokens, scanCompat } from './check-compat-clones.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');

const NATIVE_KERNEL = [
  'export function solvePivot(rows: number[][], tolerance: number): number[] {',
  '  const result: number[] = [];',
  '  for (let i = 0; i < rows.length; i++) {',
  '    let best = i;',
  '    for (let j = i + 1; j < rows.length; j++) {',
  '      if (Math.abs(rows[j][i]) > Math.abs(rows[best][i]) + tolerance) best = j;',
  '    }',
  '    if (best !== i) {',
  '      const swap = rows[i];',
  '      rows[i] = rows[best];',
  '      rows[best] = swap;',
  '    }',
  '    const pivot = rows[i][i];',
  '    for (let j = i + 1; j < rows.length; j++) {',
  '      const factor = rows[j][i] / pivot;',
  '      for (let k = i; k < rows.length; k++) rows[j][k] -= factor * rows[i][k];',
  '      result.push(factor);',
  '    }',
  '  }',
  '  return result;',
  '}',
  '',
].join('\n');

/** The same kernel with every identifier renamed and the literals changed. */
const RENAMED_KERNEL = NATIVE_KERNEL.replace(/\brows\b/g, 'matrix')
  .replace(/\btolerance\b/g, 'eps')
  .replace(/\bbest\b/g, 'pivotRow')
  .replace(/\bswap\b/g, 'tmp')
  .replace(/\bfactor\b/g, 'multiplier')
  .replace(/\bresult\b/g, 'factors')
  .replace(/solvePivot/g, 'compatLuFactors')
  .replace(/\bi \+ 1\b/g, 'i + 1');

const BARREL = [
  "import { alpha, beta } from './names.js';",
  'export {',
  '  alpha,',
  '  beta,',
  '  gamma as delta,',
  "} from '@danielsimonjr/mathts-core';",
  'export * from ./other.js;',
  'const table = {',
  '  alpha,',
  '  beta,',
  '  gamma: alpha,',
  '  delta: beta,',
  '  epsilon: alpha,',
  '  zeta: beta,',
  '  eta: alpha,',
  '  theta: beta,',
  '  iota: alpha,',
  '  kappa: beta,',
  '  lambda: alpha,',
  '  mu: beta,',
  '};',
  'export const names = table;',
  '',
].join('\n');

function fixture(compatFiles, allowlist) {
  const root = mkdtempSync(join(REPO, '.compat-clones-'));
  mkdirSync(join(root, 'tools', 'test'), { recursive: true });
  mkdirSync(join(root, 'core', 'src'), { recursive: true });
  mkdirSync(join(root, 'compat', 'src'), { recursive: true });
  copyFileSync(
    join(HERE, 'check-compat-clones.mjs'),
    join(root, 'tools/test/check-compat-clones.mjs')
  );
  writeFileSync(join(root, 'core/src/pivot.ts'), NATIVE_KERNEL);
  writeFileSync(join(root, 'core/src/barrel.ts'), BARREL);
  for (const [name, text] of Object.entries(compatFiles)) {
    writeFileSync(join(root, 'compat/src', name), text);
  }
  writeFileSync(
    join(root, 'tools/test/compat-clone-allowlist.json'),
    JSON.stringify({ files: allowlist }, null, 2)
  );
  return root;
}

function run(root) {
  return spawnSync(
    process.execPath,
    [join(root, 'tools/test/check-compat-clones.mjs'), '--root', root],
    { encoding: 'utf8' }
  );
}

test('a renamed copy of native logic in compat/src fails the check', () => {
  assert.notEqual(RENAMED_KERNEL, NATIVE_KERNEL);
  const root = fixture({ 'clone.ts': RENAMED_KERNEL }, {});
  try {
    const result = run(root);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    assert.match(result.stderr, /compat\/src\/clone\.ts: copied native logic\?/);
    assert.match(result.stderr, /core\/src\/pivot\.ts/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('a recorded differs-by-design port passes, and a stale record fails', () => {
  const root = fixture(
    { 'clone.ts': RENAMED_KERNEL },
    { 'compat/src/clone.ts': 'differs-by-design: fixture port kept for the test.' }
  );
  try {
    const ok = run(root);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    writeFileSync(join(root, 'compat/src/clone.ts'), 'export const value = 1;\n');
    const stale = run(root);
    assert.equal(stale.status, 1);
    assert.match(stale.stderr, /no longer flagged; remove the stale entry/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('barrel files, re-export lists and tables of references are not copies', () => {
  const root = fixture({ 'barrel.ts': BARREL, 'barrel2.ts': BARREL.replace(/alpha/g, 'one') }, {});
  try {
    const result = run(root);
    assert.equal(result.status, 0, result.stdout + result.stderr);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('imports and export lists are left out of the token stream', () => {
  const root = fixture(
    { 'x.ts': "import { a } from './a.js';\nconst b = a + 1;\nexport { b };\n" },
    {}
  );
  try {
    const tokens = normalizedTokens(join(root, 'compat/src/x.ts')).map((t) => t.token);
    assert.deepEqual(tokens, ['const', 'ID', '=', 'ID', '+', 'LIT', ';']);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test('the repository passes: every flagged compat/src file is a recorded port', () => {
  const measures = scanCompat(REPO);
  assert.ok(measures.length > 100);
  const result = spawnSync(process.execPath, [join(HERE, 'check-compat-clones.mjs')], {
    encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.ok(measures.some(isFlagged));
});
