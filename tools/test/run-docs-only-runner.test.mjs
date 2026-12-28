import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  candidateTestFiles,
  docsPlan,
  formatTargets,
  nonMjsToolTests,
  oxlintTargets,
  readChangedFiles,
  selectToolCommands,
  selectToolTests,
  toolTestArgs,
  toolsTestFallback,
  toolsLintTargets,
  vitestGroups,
} from '../ci/run-docs-only-tests.mjs';

import { repoRoot } from './workspaces.mjs';
import { hasAsyncSample } from './async-exports.mjs';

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
    assert.ok(args.includes('-z'));
    return { status: 0, stdout: 'docs/a.md\0docs/with a space.md\0docs/a\nb.md\0' };
  };
  assert.equal(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    null
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, spawnGit),
    ['docs/a.md', 'docs/with a space.md', 'docs/a\nb.md']
  );
  assert.deepEqual(
    await readChangedFiles({ BASE_SHA: 'a'.repeat(40), HEAD_SHA: 'b'.repeat(40) }, () => ({
      status: 0,
      stdout: '',
    })),
    []
  );
});

test('the fast format check matches the root extensions and skips removed paths', () => {
  const paths = ['ts', 'tsx', 'js', 'jsx', 'json', 'md'].map((ext) => 'tools/a b.' + ext);
  assert.deepEqual(
    formatTargets(
      [...paths, ...paths, 'docs/deleted.md', 'tools/c.mjs', 'docs/a.html'],
      (path) => !path.endsWith('deleted.md')
    ),
    paths
  );
});

test('the build decision uses the same fence parser and languages as the sample check', () => {
  for (const lang of ['ts', 'tsx', 'typescript', 'js', 'javascript', 'mjs', 'TypeScript']) {
    assert.ok(hasAsyncSample('```' + lang + ' node\nx()\n```'), lang);
  }
  assert.equal(hasAsyncSample('```bash\nbun run build\n```'), false);
  assert.equal(docsPlan(['docs/advanced.md']).buildRequired, true);
  assert.equal(docsPlan(['docs/example.mermaid']).buildRequired, false);
});

test('known tools retain their tests, CLI commands and build requirements', () => {
  const layout = 'tools/test/check-layout.test.mjs';
  const plan = docsPlan(['tools/test/layout-allowlist.json', layout]);
  assert.deepEqual(plan.nodeTest, [layout]);
  assert.deepEqual(plan.commands, ['node tools/test/check-layout.mjs']);
  assert.equal(plan.buildRequired, false);
  const site = 'tools/test/site-generators.test.mjs';
  assert.deepEqual(docsPlan([site]).nodeTest, [site]);
  assert.equal(docsPlan([site]).buildRequired, true);
  assert.equal(docsPlan(['tools/test/new.test.mjs']).buildRequired, true);
});

test('the standalone CLIs and benchmark harnesses keep their own source tests', () => {
  for (const [tool, suite] of [
    ['chunking-for-files/chunking-for-files.ts', 'chunking-for-files'],
    ['compress-for-context/package.json', 'compress-for-context'],
    ['benchmark/ab/gate.mjs', 'ab-harness'],
    ['benchmark/wasm/gen-benchmark-results.mjs', 'gen-benchmark-results'],
    ['test/check-coverage-floors.mjs', 'check-coverage-floors'],
  ]) {
    const plan = docsPlan(['tools/' + tool]);
    assert.deepEqual(plan.nodeTest, [`tools/test/${suite}.test.mjs`]);
    assert.equal(plan.buildRequired, false);
  }
  assert.equal(docsPlan(['tools/benchmark/ab/unknown.json']).buildRequired, true);
});

test('the scalar-search harness resolves the bundled worker from built functions', () => {
  const suite = 'tools/test/scalar-search-harness.test.mjs';
  for (const file of [
    suite,
    'tools/benchmark/scalar-search/bench.ts',
    'tools/benchmark/scalar-search/lib.mjs',
  ]) {
    const plan = docsPlan([file]);
    assert.deepEqual(plan.nodeTest, [suite]);
    assert.equal(plan.buildRequired, true);
  }
});

test('Workbench skips unrelated tool tests only when its desktop workflow covers them', () => {
  const diff = ['tools/workbench/host.test.mts', 'tools/workbench/renderer.mts'];
  assert.equal(selectToolTests(diff, exists, fakeToolsTestScan, false).length, 2);
  assert.deepEqual(selectToolTests(diff, exists, fakeToolsTestScan, true), []);
  const test = 'tools/workbench/new.test.mjs';
  assert.deepEqual(selectToolTests([...diff, test], exists, fakeToolsTestScan, true), [test]);
  const other = 'tools/test/unrecognized.json';
  assert.equal(selectToolTests([...diff, other], exists, fakeToolsTestScan, true).length, 2);
  assert.equal(docsPlan(Array(301).fill(diff[0])).buildRequired, true);
});

test('empty and unreadable diffs keep the build and each fallback test exactly once', () => {
  for (const input of [null, []]) {
    const plan = docsPlan(input);
    assert.equal(plan.buildRequired, true);
    assert.ok(plan.commands.includes('bun run docs:deps'));
    assert.ok(plan.nodeTest.includes('tools/test/kernels-alloc.test.mjs'));
    assert.ok(plan.nodeTest.includes('tools/test/check-code-docs.test.mjs'));
    assert.equal(new Set(plan.nodeTest).size, plan.nodeTest.length);
  }
});

test('renamed tool tests keep the remaining suite and skip only the deleted path', () => {
  const removed = 'tools/test/removed.test.mjs';
  const replacement = 'tools/test/workflow-policy.test.mjs';
  const plan = docsPlan([removed, replacement, 'tools/test/layout-allowlist.json']);
  assert.ok(plan.nodeTest.includes(replacement));
  assert.ok(plan.nodeTest.includes('tools/test/check-code-docs.test.mjs'));
  assert.ok(!plan.nodeTest.includes(removed));
  assert.ok(plan.commands.includes('node tools/test/check-layout.mjs'));
  assert.ok(plan.commands.includes('bun run docs:deps'));
});

test('Vitest groups share a config but never leak a name filter to another suite', () => {
  const root = ['tests/docs/async-samples.test.ts', 'tests/docs/readme-fences.test.ts'];
  const file = 'functions/tests/docs-and-generation/docs-sync.test.ts';
  const groups = vitestGroups([...root, file, { file, testNamePattern: 'selected' }]);
  assert.equal(groups.length, 3);
  assert.deepEqual(groups[0].args.slice(-2), root);
  assert.notEqual(groups[1].cwd, groups[0].cwd);
  assert.ok(!groups[1].args.includes('-t'));
  assert.deepEqual(groups[2].args.slice(-3), ['-t', 'selected', file.slice('functions/'.length)]);
});
