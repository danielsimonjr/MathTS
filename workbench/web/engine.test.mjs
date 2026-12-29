import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { browserRuntimePlugin } from './engine-build.mjs';
import { loadWorker, workerRequest } from './test-worker.mjs';

const workbook = {
  version: '1.0',
  metadata: {},
  runtime: { engine: 'mathts', execution: 'reactive' },
  cells: [
    { id: 'n', type: 'code', content: '10' },
    { id: 'sum', type: 'code', content: 'n * (n + 1) / 2', dependsOn: ['n'] },
    { id: 'size', type: 'code', content: '1 KiB to B' },
    { id: 'check', type: 'test', content: 'sum == 55', dependsOn: ['sum'] },
  ],
};

test(
  'browser engine validates snapshots and isolates incremental evaluation by session',
  { timeout: 90_000 },
  async (t) => {
    const assets = {};
    for (const name of ['mathts-as.wasm', 'wasm-manifest.json']) {
      assets[name] = await readFile(new URL('../../functions/dist/wasm/' + name, import.meta.url));
    }
    const send = workerRequest(await loadWorker(t, 'engine', [browserRuntimePlugin()], { assets }));
    const run = (override = {}) =>
      send({
        kind: 'run',
        request: { id: 'a', sessionKey: 'first', workbook, backend: 'js', ...override },
      });
    const result = await run();
    assert.equal(result.ok, true);
    assert.equal(result.cells.find((c) => c.id === 'sum').value, 55);
    assert.equal(result.cells.find((c) => c.id === 'check').status, 'pass');
    const size = result.cells.find((c) => c.id === 'size');
    assert.equal(size.output, '1024 B');
    assert.equal(size.numericUnit, true);
    const cached = await run({ only: 'check' });
    assert.equal(cached.cachedCount, 3);
    assert.deepEqual(
      cached.cells.map((c) => c.id),
      ['n', 'sum', 'check']
    );
    assert.equal((await run({ sessionKey: 'other' })).cachedCount, 0);
    const changed = structuredClone(workbook);
    changed.cells[0].content = '11';
    const report = await run({ workbook: changed });
    assert.equal(report.cachedCount, 1);
    assert.equal(report.cells.find((c) => c.id === 'check').status, 'fail');
    await send({ kind: 'release', key: 'first' });
    assert.equal((await run()).cachedCount, 0);
    await assert.rejects(run({ only: 'missing' }), /No such cell/);
    await assert.rejects(
      run({ workbook: { ...workbook, version: '9.0' } }),
      /Unsupported workbook version/
    );
    changed.cells[0].dependsOn = ['sum'];
    await assert.rejects(run({ workbook: changed }), /cycle/i);

    const backend = await send({ kind: 'configure', backend: 'wasm' });
    assert.equal(backend.active, 'wasm', backend.fallbackReason);
    const wasm = await run({ backend: 'wasm', only: 'sum' });
    assert.equal(wasm.backend.active, 'wasm');
    assert.equal(wasm.cells[1].value, 55);
  }
);

test('browser converter allows only finite, dimensionally compatible units', async (t) => {
  const convert = workerRequest(await loadWorker(t, 'converter', [browserRuntimePlugin()]));
  assert.equal(await convert([1, 'KiB', 'B']), 1024);
  assert.equal(await convert([32, 'degF', 'degC']), 0);
  await assert.rejects(convert([1, 'KiB', 'm']), /compatible/);
  await assert.rejects(convert([Infinity, 'm', 'km']), /finite/);
});

test('Graphviz worker returns sanitized SVG, caches exact DOT, and rejects invalid identifiers', async (t) => {
  const graph = workerRequest(await loadWorker(t, 'graph', [browserRuntimePlugin()]));
  const args = [workbook.cells, { check: 'pass' }];
  const result = await graph(args);
  assert.equal(result.nodeCount, 4);
  assert.equal(result.edgeCount, 2);
  assert.match(result.dot, /sum -> check/);
  assert.equal(result.mime, 'image/svg+xml');
  assert.match(result.data, /^<svg/);
  assert.doesNotMatch(result.data, /<!DOCTYPE|<script/i);
  assert.equal(result.cached, false);
  assert.equal((await graph(args)).cached, true);
  assert.equal((await graph([workbook.cells, { check: 'fail' }])).cached, false);
  const reserved = await graph([
    [
      { id: 'node', type: 'code', content: '1' },
      { id: 'Graph', type: 'code', content: 'node+1', dependsOn: ['node'] },
    ],
  ]);
  assert.match(reserved.dot, /"node" -> "Graph"/);
  await assert.rejects(graph([[{ id: 'x; y' }]]), /Invalid cell identifier/);
});

test(
  'equation worker draws MathML without evaluating names or accepting markup',
  { timeout: 90_000 },
  async (t) => {
    const preview = workerRequest(await loadWorker(t, 'math', [browserRuntimePlugin()]));
    assert.match(await preview('sqrt(x^2)'), /^<svg.*<path/s);
    await assert.rejects(preview('x'.repeat(2049)), /2,048/);
    await assert.rejects(preview('<script>bad</script>'));
    assert.match(await preview('1 + 2'), /^<svg/);
  }
);
