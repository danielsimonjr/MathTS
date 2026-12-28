import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { selectDocsGates } from '../ci/select-docs-gates.mjs';

const manifest = JSON.parse(
  readFileSync(new URL('../ci/docs-only-manifest.json', import.meta.url), 'utf8')
);
const { vitest, nodeTest, commands } = manifest;
const full = { vitest, nodeTest, commands };
const none = { vitest: [], nodeTest: [], commands: [] };
const samples = 'tests/docs/async-samples.test.ts';
const guide = 'docs/guide.md';
const prose = () => false;

test('unreadable, empty, mixed, generator and unknown inputs keep every gate', () => {
  for (const changed of [
    null,
    [],
    [''],
    [guide, 'tools/test/check-layout.test.mjs'],
    ['tools/test/check-layout.test.mjs', 'tools/workbench/model.mts'],
    ['tools/test/unknown.mjs'],
    ['tools/test/workspaces.mjs'],
    ['tools/ci/runner.mjs'],
    ['tools/function-pages/generate-function-pages.mjs'],
    ['tools/generate-public-api-index.mjs'],
    ['tools/workbench/../generate-api-index.mjs'],
    ['docs/baseline.json'],
    [guide, 'core/src/index.ts'],
  ]) {
    assert.deepEqual(selectDocsGates(manifest, changed, prose), full, JSON.stringify(changed));
  }
  assert.deepEqual(
    selectDocsGates(manifest, [guide], () => {
      throw new Error('unreadable');
    }),
    full
  );
});

test('plain documents need no code build unless a changed document can contain executable samples', () => {
  assert.deepEqual(selectDocsGates(manifest, [guide, 'docs/chart.csv'], prose), none);
  assert.deepEqual(selectDocsGates(manifest, [guide]), { ...none, vitest: [samples] });
  assert.deepEqual(
    selectDocsGates(manifest, [guide, 'docs\\example.md'], (path) => path === 'docs/example.md'),
    { ...none, vitest: [samples] }
  );
});

test('documentation with direct consumers keeps its checks even without a code fence', () => {
  const checked = selectDocsGates(
    manifest,
    [
      'docs/advanced.md',
      'docs/determinism.md',
      'docs/audit/simplify-rules.md',
      'docs/getting-started.md',
    ],
    prose
  );
  assert.deepEqual(checked.vitest, [
    'functions/tests/algebra/symbolic/docs-partial-derivative-example.test.ts',
    'functions/tests/gpu-kernels/deterministic.test.ts',
  ]);
  assert.deepEqual(checked.nodeTest, [
    'tools/test/simplify-rules.test.mjs',
    'tools/test/sync-readme-functions-stats.test.mjs',
  ]);
  assert.deepEqual(checked.commands, ['node tools/sync-readme-functions-stats.mjs --check']);
});

test('README gates include package-specific and cross-package consumers', () => {
  const checked = selectDocsGates(manifest, ['expression/README.md', 'examples/README.md'], prose);
  assert.deepEqual(checked.vitest, [
    'tests/docs/readme-fences.test.ts',
    'tests/integration/packaging-and-examples/examples-smoke.test.ts',
    'tests/integration/packaging-and-examples/dogfood-g27-packaging.test.ts',
    'expression/tests/public-api/dogfood-g20-parser-evaluator.test.ts',
    'functions/tests/factories/dogfood-g22-expression-sandbox.test.ts',
  ]);
  assert.deepEqual(selectDocsGates(manifest, ['README.md'], prose).commands, [
    'node tools/sync-readme-functions-stats.mjs --check',
  ]);
  assert.ok(selectDocsGates(manifest, ['statistics/README.md'], prose).vitest.includes(samples));
  for (const [pkg, consumer] of [
    ['functions', 'functions/tests/public-api/return-class-doc-2005.test.ts'],
    ['evaluator', 'evaluator/tests/dogfood-796.test.ts'],
    ['parser', 'parser/tests/dogfood-715.test.ts'],
    ['units', 'units/tests/value-contract.test.ts'],
  ]) {
    assert.ok(
      selectDocsGates(manifest, [pkg + '/README.md'], prose).vitest.includes(consumer),
      pkg
    );
  }
});

test('reference edits keep site, page and inventory checks in manifest order', () => {
  for (const file of [
    'api/API.md',
    'reference/functions.html',
    'reference/exports/abs.md',
    'reference/guides/a-m/add.md',
  ]) {
    const checked = selectDocsGates(manifest, ['docs/' + file], prose);
    assert.ok(checked.vitest.includes('functions/tests/docs-and-generation/docs-sync.test.ts'));
    assert.ok(checked.nodeTest.includes('tools/test/site-generators.test.mjs'));
    assert.ok(checked.nodeTest.includes('tools/function-pages/doctest-function-pages.test.mjs'));
    assert.deepEqual(checked.commands, commands);
  }
});

test('Workbench changes with a release note only need the samples check for executable fences', () => {
  const fragment = 'changelog-fragments/2026-12-28-workbench-controls.md';
  const readme = 'tools/workbench/README.md';
  const changed = [
    fragment,
    readme,
    'tools/workbench/controls.mts',
    'tools/workbench/host.test.mts',
  ];
  assert.deepEqual(selectDocsGates(manifest, changed, prose), none);
  for (const markdown of [fragment, readme]) {
    assert.deepEqual(
      selectDocsGates(manifest, changed, (file) => file === markdown),
      {
        ...none,
        vitest: [samples],
      }
    );
  }
});

test('Workbench, standalone tests and known tools keep only affected manifest gates', () => {
  assert.deepEqual(
    selectDocsGates(manifest, ['tools/workbench/main.mts', 'tools/workbench/package-lock.json']),
    none
  );
  assert.deepEqual(selectDocsGates(manifest, ['tools/workbench/README.md']).vitest, [samples]);
  const standalone = 'tools/test/check-layout.test.mjs';
  assert.deepEqual(selectDocsGates(manifest, [standalone]), none);
  assert.deepEqual(selectDocsGates(manifest, [standalone, 'tools/test/check-layout.mjs']), none);
  const own = 'tools/test/site-generators.test.mjs';
  assert.deepEqual(selectDocsGates(manifest, [own]).nodeTest, [own]);
  assert.deepEqual(selectDocsGates(manifest, ['tools/test/readme-fences.mjs']).vitest, [
    'tests/docs/readme-fences.test.ts',
    samples,
  ]);
  assert.deepEqual(selectDocsGates(manifest, ['tools/test/async-exports.mjs']).vitest, [samples]);
});

test('new tests, filters and commands run by default without changing order or entries', () => {
  const filtered = {
    file: 'compat/tests/parity/surface/full-surface.test.ts',
    testNamePattern: 'only this',
  };
  const added = {
    vitest: [filtered, 'tests/docs/new.test.ts'],
    nodeTest: ['tools/test/new.test.mjs'],
    commands: ['bun run docs:new'],
  };
  const extended = {
    vitest: [...added.vitest, ...vitest],
    nodeTest: [...nodeTest, ...added.nodeTest],
    commands: [...commands, ...added.commands],
  };
  const checked = selectDocsGates(extended, [guide]);
  assert.deepEqual(checked, { ...added, vitest: [...added.vitest, samples] });
  assert.equal(checked.vitest[0], filtered);
});
