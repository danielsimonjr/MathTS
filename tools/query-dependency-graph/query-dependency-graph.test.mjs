import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  resolveSpec,
  buildForward,
  invert,
  computeTaint,
  reachableFrom,
  findLeaks,
  browserSafePackages,
} from './query-dependency-graph.mjs';

// Fixture mirrors the real render-file.ts scenario:
//   plot/src/index.ts → a, b            (public entry)
//   a → c
//   b uses node:fs                      (node file reachable from index → LEAK)
//   node-only uses node:child_process, imported by NOBODY (only via subpath)
const entries = [
  [
    'plot/src/index.ts',
    { internalDependencies: [{ file: './a.js' }, { file: './b.js' }], nodeDependencies: [] },
  ],
  ['plot/src/a.ts', { internalDependencies: [{ file: './c.js' }], nodeDependencies: [] }],
  ['plot/src/b.ts', { internalDependencies: [], nodeDependencies: [{ module: 'fs' }] }],
  ['plot/src/c.ts', { internalDependencies: [], nodeDependencies: [] }],
  [
    'plot/src/node-only.ts',
    { internalDependencies: [], nodeDependencies: [{ module: 'child_process' }] },
  ],
];
const allFiles = new Set(entries.map(([f]) => f));

test('resolveSpec maps ./x.js relative import to the sibling .ts file', () => {
  assert.equal(resolveSpec('plot/src/index.ts', './a.js', allFiles), 'plot/src/a.ts');
  assert.equal(resolveSpec('plot/src/a.ts', './c.js', allFiles), 'plot/src/c.ts');
  assert.equal(resolveSpec('plot/src/index.ts', 'node:fs', allFiles), null); // bare specifier
  assert.equal(resolveSpec('plot/src/index.ts', './missing.js', allFiles), null); // unresolvable
});

test('buildForward + invert produce correct reverse edges', () => {
  const forward = buildForward(entries, allFiles);
  assert.deepEqual([...forward.get('plot/src/index.ts')].sort(), [
    'plot/src/a.ts',
    'plot/src/b.ts',
  ]);
  const rev = invert(forward);
  assert.deepEqual(rev['plot/src/a.ts'], ['plot/src/index.ts']);
  assert.deepEqual(rev['plot/src/c.ts'], ['plot/src/a.ts']);
  assert.equal(rev['plot/src/node-only.ts'], undefined); // imported by nobody
});

test('computeTaint marks direct + transitive node: users', () => {
  const forward = buildForward(entries, allFiles);
  const { taint, direct } = computeTaint(forward, entries);
  assert.equal(direct.get('plot/src/b.ts'), true);
  assert.equal(direct.get('plot/src/a.ts'), false);
  assert.equal(taint.get('plot/src/index.ts'), true); // imports b (node:)
  assert.equal(taint.get('plot/src/a.ts'), false); // a → c, neither node:
  assert.equal(taint.get('plot/src/node-only.ts'), true);
});

test('reachableFrom the public entry excludes the subpath-only node file', () => {
  const forward = buildForward(entries, allFiles);
  const reach = reachableFrom('plot/src/index.ts', forward);
  assert.ok(reach.has('plot/src/c.ts'));
  assert.ok(!reach.has('plot/src/node-only.ts')); // not imported by index → not reachable
});

test('findLeaks flags node: files reachable from . but not subpath-only ones', () => {
  const forward = buildForward(entries, allFiles);
  const { direct } = computeTaint(forward, entries);
  const leaks = findLeaks('plot', forward, direct);
  assert.deepEqual(leaks, ['plot/src/b.ts']); // b leaks; node-only.ts does not (unreachable from .)
});

test('flat ESM workspaces resolve reverse edges and node: leaks from index.mts', () => {
  const graph = {
    entryPoints: [
      { file: 'workbench/index.mts', type: 'main' },
      { file: 'viewer/index.mts', type: 'main' },
    ],
  };
  assert.deepEqual(browserSafePackages(graph), ['viewer']);
  const entries = [
    [
      'viewer/index.mts',
      { internalDependencies: [{ file: './host.mjs' }, { file: './preload.mjs' }] },
    ],
    ['viewer/host.mts', { nodeDependencies: [{ module: 'worker_threads' }] }],
    ['viewer/preload.mts', { externalDependencies: [{ package: 'electron' }] }],
  ];
  const forward = buildForward(entries, new Set(entries.map(([file]) => file)));
  const { direct } = computeTaint(forward, entries);
  assert.deepEqual(invert(forward)['viewer/host.mts'], ['viewer/index.mts']);
  assert.deepEqual(findLeaks('viewer', forward, direct), ['viewer/host.mts', 'viewer/preload.mts']);
});

test('browserSafePackages = main entries minus Node runtimes (workbook)', () => {
  const graph = {
    entryPoints: [
      { file: 'plot/src/index.ts', type: 'main' },
      { file: 'core/src/index.ts', type: 'main' },
      { file: 'workbook/src/index.ts', type: 'main' },
      { file: 'typed-function/src/index.ts', type: 'main' },
      { file: 'plot/src/render/render-file.ts', type: 'subpath' }, // non-main → ignored
    ],
  };
  const bsp = browserSafePackages(graph);
  assert.ok(bsp.includes('plot'));
  assert.ok(bsp.includes('core'));
  assert.ok(bsp.includes('typed-function'));
  assert.ok(!bsp.includes('workbook')); // Node runtime excluded
  assert.ok(!bsp.includes('plot/src/render-file')); // non-main entry not a package
});

// dependency-graph.json is generated by `bun run docs:deps` and not committed. A checkout that has
// not run it must stop with that instruction, for every command, and not with an ENOENT stack.
test('a missing dependency-graph.json stops every command with the docs:deps instruction', () => {
  // The script finds its root from its own location, so the copy sits in a tree with no docs.
  const root = mkdtempSync(join(tmpdir(), 'qdg-missing-'));
  const toolsDir = join(root, 'tools');
  const dir = join(toolsDir, 'query-dependency-graph');
  const script = join(dir, 'query-dependency-graph.mjs');
  mkdirSync(dir, { recursive: true });
  copyFileSync(new URL('./query-dependency-graph.mjs', import.meta.url), script);
  try {
    for (const args of [
      [],
      ['--emit'],
      ['dependents', 'a.ts'],
      ['cycles'],
      ['--check-browser-safety'],
    ]) {
      const r = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
      const out = `${r.stdout}
${r.stderr}`;
      assert.equal(r.status, 1, `exit code of [${args.join(' ')}]: ${out}`);
      assert.match(out, /run `bun run docs:deps` first/, `message of [${args.join(' ')}]`);
      assert.doesNotMatch(out, /ENOENT/, `[${args.join(' ')}] must not print the raw ENOENT error`);
    }
  } finally {
    unlinkSync(script);
    rmdirSync(dir);
    rmdirSync(toolsDir);
    rmdirSync(root);
  }
});
