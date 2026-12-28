import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  candidateTestFiles,
  nonMjsToolTests,
  oxlintTargets,
  readChangedFiles,
  selectToolCommands,
  selectToolTests,
  toolTestArgs,
  toolsTestFallback,
  toolsLintTargets,
} from '../ci/run-docs-only-tests.mjs';

import { repoRoot } from './workspaces.mjs';

const repoPrefix = repoRoot.replaceAll('\\', '/').replace(/\/$/, '');
const existsPaths = new Set([
  `${repoPrefix}/tools/generate-landing-site.mjs`,
  `${repoPrefix}/tools/generate-landing-site.test.mjs`,
  `${repoPrefix}/tools/test/generate-function-pages.test.mjs`,
]);

const exists = (abs) => existsPaths.has(abs.replaceAll('\\', '/'));

test('only the two standalone V8 probes get the runtime flags they require', () => {
  const compat = 'tools/test/compat-fast-instance.test.mjs';
  const kernels = 'tools/test/kernels-alloc.test.mjs';
  assert.deepEqual(toolTestArgs(compat), ['--allow-natives-syntax', compat]);
  assert.deepEqual(toolTestArgs(kernels), [
    '--expose-gc',
    '--allow-natives-syntax',
    '--max-semi-space-size=1',
    kernels,
  ]);
  for (const file of [
    'tools/test/check-code-docs.test.mjs',
    'tools/other/kernels-alloc.test.mjs',
  ]) {
    assert.deepEqual(toolTestArgs(file), ['--test', file]);
  }
});

test('a changed tool test file is selected on its own name', () => {
  assert.deepEqual(selectToolTests(['tools/test/foo.test.mjs'], exists), [
    'tools/test/foo.test.mjs',
  ]);
});

test('a changed tool module pulls the sibling test in its own folder', () => {
  assert.deepEqual(selectToolTests(['tools/generate-landing-site.mjs'], exists), [
    'tools/generate-landing-site.test.mjs',
  ]);
});

test('a changed tool module pulls the tools/test/ file of the same stem', () => {
  assert.deepEqual(selectToolTests(['tools/function-pages/generate-function-pages.mjs'], exists), [
    'tools/test/generate-function-pages.test.mjs',
  ]);
});

test('a changed tool module with no test beside it selects nothing extra', () => {
  assert.deepEqual(selectToolTests(['tools/sync-readme-functions-stats.mjs'], exists), []);
});

test('non-tooling paths select nothing and windows separators normalize', () => {
  assert.deepEqual(selectToolTests(['docs\\api\\functions.md', 'core\\src\\x.ts', ''], exists), []);
});

test('candidates and selection dedupe the same-folder and tools/test spellings', () => {
  assert.deepEqual(candidateTestFiles('tools/test/foo.mjs'), ['tools/test/foo.test.mjs']);
  assert.deepEqual(selectToolTests(['tools/test/foo.mjs', 'tools\\test\\foo.test.mjs'], exists), [
    'tools/test/foo.test.mjs',
  ]);
});

test('lint targets keep only tools paths and dedupe windows spellings', () => {
  assert.deepEqual(toolsLintTargets(['tools/test/foo.mjs', 'docs/api.md', 'tools/test/foo.mjs']), [
    'tools/test/foo.mjs',
  ]);
});

test('the fallback selection normalizes and prefixes tools/test/ entries', () => {
  assert.deepEqual(toolsTestFallback(['a.test.mjs', 'tools\\test\\b.test.mjs', 'c.mjs']), [
    'tools/test/a.test.mjs',
    'tools/test/b.test.mjs',
  ]);
});

test('readChangedFiles prefers CHANGED_FILES and returns null without a source', async () => {
  assert.deepEqual(await readChangedFiles({ CHANGED_FILES: 'docs/a.md\n' }), ['docs/a.md']);
  assert.equal(await readChangedFiles({}), null);
  assert.equal(await readChangedFiles({ BASE_SHA: 'a'.repeat(40) }), null);
});

test('a changed layout-allowlist.json gates on the layout test and the layout CLI', () => {
  assert.deepEqual(selectToolTests(['tools/test/layout-allowlist.json'], exists), [
    'tools/test/check-layout.test.mjs',
  ]);
  assert.deepEqual(selectToolCommands(['tools/test/layout-allowlist.json']), [
    'node tools/test/check-layout.mjs',
  ]);
  assert.deepEqual(selectToolCommands(['docs/x.md', 'tools/test/duplicate-baseline.json']), []);
});

test('a layout-allowlist.json selection does not depend on the pathExists stub', () => {
  // The pinned mapping is unconditional: a missing pinned test must still be attempted,
  // so node --test fails loudly instead of silently checking nothing.
  assert.deepEqual(
    selectToolTests(['tools\\test\\layout-allowlist.json'], () => false),
    ['tools/test/check-layout.test.mjs']
  );
});

test('a changed package-root-paged-names.json selects the generator test, not the fallback', () => {
  // The name list is read only by the function-pages generator, and no tools/test
  // node:test source names it: without the pin the mention scan missed it and the
  // fail-closed fallback ran every tools/test/*.test.mjs, including unrelated checks.
  const selected = selectToolTests(['tools/function-pages/package-root-paged-names.json'], exists);
  assert.ok(selected.includes('tools/function-pages/generate-function-pages.test.mjs'));
  assert.ok(!selected.includes('tools/test/check-code-docs.test.mjs'));
  // The fallback would have selected it; the pin must prevent that, not the stub.
  assert.deepEqual(
    selectToolTests(['tools\\function-pages\\package-root-paged-names.json'], () => false),
    ['tools/function-pages/generate-function-pages.test.mjs']
  );
});

test('package-root-paged-names.json selects no data command (the generator test pins the file)', () => {
  assert.deepEqual(selectToolCommands(['tools/function-pages/package-root-paged-names.json']), []);
});

const fakeToolsTestScan = () => [
  {
    file: 'tools/test/check-layout.test.mjs',
    source: 'checks cast-budget.json and layout entries',
  },
  { file: 'tools/test/site-generators.test.mjs', source: 'fixture markdown under a temp dir' },
];

test('a changed non-.mjs tool file selects the tools/test tests whose source names it', () => {
  assert.deepEqual(selectToolTests(['tools/test/cast-budget.json'], exists, fakeToolsTestScan), [
    'tools/test/check-layout.test.mjs',
  ]);
  assert.deepEqual(nonMjsToolTests('tools/test/cast-budget.json', fakeToolsTestScan), [
    'tools/test/check-layout.test.mjs',
  ]);
});

test('an unknown non-.mjs tool file falls back to every tools/test node test', () => {
  assert.deepEqual(
    selectToolTests(['tools/benchmark/wasm/opt-in.bench.ts'], exists, fakeToolsTestScan),
    ['tools/test/check-layout.test.mjs', 'tools/test/site-generators.test.mjs']
  );
  assert.deepEqual(nonMjsToolTests('tools/benchmark/wasm/opt-in.bench.ts', fakeToolsTestScan), [
    'tools/test/check-layout.test.mjs',
    'tools/test/site-generators.test.mjs',
  ]);
});

test('a non-.mjs path under tools/ci/ selects nothing (it stays code in the full suite)', () => {
  assert.deepEqual(
    selectToolTests(['tools/ci/run-docs-only-tests.mjs.bak'], exists, fakeToolsTestScan),
    []
  );
  assert.deepEqual(selectToolCommands(['tools/ci/layout-allowlist.json']), []);
});

test('oxlint targets cover the code files and drop JSON data files', () => {
  assert.deepEqual(
    oxlintTargets([
      'tools/test/layout-allowlist.json',
      'tools/generate-landing-site.mjs',
      'docs/x.md',
    ]),
    ['tools/generate-landing-site.mjs']
  );
  assert.deepEqual(oxlintTargets(['tools/test/cast-budget.json']), []);
});

test('a failed git diff is the fallback; an empty diff is an empty list', async () => {
  const calls = [];
  const spawnGit = (args) => {
    calls.push(args);
    if (calls.length === 1) return { error: new Error('bad sha'), status: 128, stdout: '' };
    return { status: 0, stdout: 'docs/a.md\n' };
  };
  assert.equal(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    null
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    ['docs/a.md']
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, () => ({
      status: 0,
      stdout: '',
    })),
    []
  );
});
