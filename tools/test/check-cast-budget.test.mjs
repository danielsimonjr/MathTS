import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from './workspaces.mjs';
import { test } from 'node:test';
import { countCasts, checkBudget, classify } from './check-cast-budget.mjs';

test('count assertions and directives, ignoring literals and examples', () => {
  assert.equal(
    countCasts(
      'x.ts',
      [
        'const s = "// @ts-ignore as any";',
        '// example: x as unknown as X',
        'const a = (x as unknown) as X;',
        'const b = x as /* comment */ any;',
        '// @ts-ignore reason',
        '/* @ts-expect-error */',
        'const c = x as unknown;',
      ].join('\n')
    ),
    4
  );
});
test('classify tests and exclude generated and vendored paths', () => {
  for (const path of [
    'docs/a.ts',
    'site/a.ts',
    'core/dist/a.ts',
    'core/a.generated.ts',
    'assembly/src/a.ts',
    'packages/workerpool/src/x.ts',
    'typed-function/vendor/src/x.ts',
    'core/a.d.ts',
  ])
    assert.equal(classify(path), null);
  assert.equal(classify('typed-function/src/index.ts'), 'source');
  assert.equal(classify('typed-function/tests/create.test.ts'), 'tests');
  assert.equal(classify('core/src/a.ts'), 'source');
  assert.equal(classify('core/tests/a.ts'), 'tests');
  assert.equal(classify('core/src/a.test.ts'), 'tests');
});
test('a decrease cannot offset another bucket or a new package', () => {
  const limit = { core: { source: 1, tests: 0 } };
  assert.deepEqual(checkBudget({ core: { source: 0, tests: 0 } }, limit), []);
  assert.equal(
    checkBudget({ core: { source: 0, tests: 1 }, newPkg: { source: 1, tests: 0 } }, limit).length,
    2
  );
});

test('parentheses and angle brackets cannot hide a forced cast', () => {
  assert.equal(countCasts('x.ts', 'let a = <T>(x as (unknown)); let b = x as (any);'), 2);
});

test('check and refresh both reject increases and preserve the last valid budget', () => {
  // Keep the fixture under the workspace so Node can resolve the parser dependency.
  const root = mkdtempSync(join(repoRoot, '.cast-budget-'));
  try {
    const dir = join(root, 'tools/test');
    mkdirSync(dir, { recursive: true });
    for (const name of ['check-cast-budget.mjs', 'workspaces.mjs']) {
      copyFileSync(new URL(name, import.meta.url), join(dir, name));
    }
    writeFileSync(join(root, 'package.json'), JSON.stringify({ workspaces: ['sample'] }));
    mkdirSync(join(root, 'sample/tests'), { recursive: true });
    const file = join(root, 'sample/tests/example.ts');
    const budget = join(dir, 'cast-budget.json');
    const run = (...args) =>
      spawnSync(process.execPath, [join(dir, 'check-cast-budget.mjs'), ...args], {
        encoding: 'utf8',
      });
    writeFileSync(file, 'const n = x as any;');
    assert.equal(run('--write').status, 0);
    writeFileSync(file, 'const n = 1;');
    assert.equal(run().status, 0);
    assert.equal(run('--write').status, 0);
    const saved = readFileSync(budget, 'utf8');
    assert.deepEqual(JSON.parse(saved).sample, { source: 0, tests: 0 });
    writeFileSync(file, '// @ts-ignore\nconst n = x as any;');
    for (const args of [[], ['--write']]) {
      const result = run(...args);
      assert.equal(result.status, 1);
      assert.match(result.stderr, /sample\.tests count 2/);
      assert.equal(readFileSync(budget, 'utf8'), saved);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
