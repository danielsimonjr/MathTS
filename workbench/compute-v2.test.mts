import assert from 'node:assert/strict';
import test from 'node:test';
import { Worker } from 'node:worker_threads';
import type { Workbook } from '@danielsimonjr/mathts-workbook';
import { validated, validatedWorkbook } from './documents.mjs';
import { Sheet, blank, displayResult, starter } from './model.mjs';
import type { WorkerReply, WorkerRequest } from './worker.mjs';

function spawnCalcWorker(): Worker {
  return new Worker(new URL('./worker.mjs', import.meta.url), {
    resourceLimits: { maxOldGenerationSizeMb: 512 },
  });
}

function sendWorker(worker: Worker, request: WorkerRequest): Promise<WorkerReply> {
  return new Promise((resolve, reject) => {
    const onMessage = (reply: WorkerReply) => {
      worker.off('error', onError);
      resolve(reply);
    };
    const onError = (err: Error) => {
      worker.off('message', onMessage);
      reject(err);
    };
    worker.once('message', onMessage);
    worker.once('error', onError);
    worker.postMessage(request);
  });
}

test('validated() accepts v1.0 and v2.0 and rejects unsupported versions like 3.0', () => {
  const v1 = validated('version: "1.0"\ncells: []\n');
  assert.equal(v1.version, '1.0');

  const v2 = validated(
    'version: "2.0"\ncells:\n  - id: A\n    data: "[[1, 2], [3, 4]]"\n  - id: tr\n    tensor: "t := A_{ii}"\n    depends_on: [A]\n'
  );
  assert.equal(v2.version, '2.0');
  assert.equal(v2.cells[1]?.type, 'tensor');

  const v2Numeric = validated('version: 2.0\ncells: []\n');
  assert.equal(v2Numeric.version, '2');

  assert.throws(() => validated('version: "3.0"\ncells: []\n'), /Unsupported workbook version/);
});

test('validatedWorkbook() validates in-memory workbooks directly without YAML round-trip', () => {
  const wb: Workbook = {
    version: '2.0',
    metadata: { title: 'Direct' },
    runtime: { engine: 'mathts', execution: 'reactive', backend: 'js', parallel: true },
    cells: [
      { id: 'a', type: 'code', content: '10' },
      { id: 'b', type: 'code', content: 'a * 2', dependsOn: ['a'] },
    ],
  };

  const out = validatedWorkbook(wb);
  assert.equal(out.version, '2.0');
  assert.equal(out.cells.length, 2);

  // Rejects dependency cycles
  const cyclic: Workbook = {
    ...wb,
    cells: [
      { id: 'a', type: 'code', content: 'b', dependsOn: ['b'] },
      { id: 'b', type: 'code', content: 'a', dependsOn: ['a'] },
    ],
  };
  assert.throws(() => validatedWorkbook(cyclic), /Dependency cycle/);

  // Rejects unsupported version
  assert.throws(() => validatedWorkbook({ ...wb, version: '3.0' }), /Unsupported workbook version/);

  // Rejects tensor cells on v1.0
  assert.throws(
    () =>
      validatedWorkbook({
        ...wb,
        version: '1.0',
        cells: [{ id: 't', type: 'tensor', content: 'tr := A_{ii}' }],
      }),
    /reserved/
  );
});

test('Sheet keeps v1.0 strict, enables tensor/import/export on v2.0, and preserves durationMs', () => {
  const sheet = new Sheet(blank(), 'Study.mtsw');
  assert.throws(() => sheet.add('tensor'), /support/);
  assert.throws(() => sheet.add('import'), /support/);
  assert.throws(() => sheet.add('export'), /support/);

  sheet.upgradeToV2();
  assert.equal(sheet.workbook.version, '2.0');

  const tensorId = sheet.add('tensor');
  const importId = sheet.add('import');
  const exportId = sheet.add('export');
  assert.equal(sheet.workbook.cells.find((c) => c.id === tensorId)?.type, 'tensor');
  assert.equal(sheet.workbook.cells.find((c) => c.id === importId)?.type, 'import');
  assert.equal(sheet.workbook.cells.find((c) => c.id === exportId)?.type, 'export');

  // Verify timing & backend survive Sheet.finish()
  const req = sheet.start('run-v2');
  const accepted = sheet.finish(req.id, {
    ok: true,
    cells: [
      {
        id: 'cell1',
        type: 'code',
        status: 'success',
        output: '42',
        value: 42,
        durationMs: 1.25,
        backend: 'js',
      },
    ],
  });
  assert.equal(accepted, true);
  assert.equal(sheet.results.get('cell1')?.durationMs, 1.25);
  assert.equal(sheet.results.get('cell1')?.backend, 'js');

  // Undo can roll back upgradeToV2
  const undoSheet = new Sheet(starter(), 'UndoTest.mtsw');
  undoSheet.upgradeToV2();
  assert.equal(undoSheet.workbook.version, '2.0');
  undoSheet.undo();
  assert.equal(undoSheet.workbook.version, '1.0');
});

test('live and cached quantities respect display precision without rewriting text or saved results', async (t) => {
  const worker = spawnCalcWorker();
  t.after(() => worker.terminate());
  const workbook = blank();
  workbook.cells[0].content = '1 m / 3 to cm';
  for (const id of ['first', 'cached']) {
    const reply = await sendWorker(worker, {
      id,
      workbook,
      sessionKey: 'quantities',
      incremental: true,
    });
    assert.ok(reply.ok);
    const result = reply.report.cells[0];
    assert.ok(result.numericUnit);
    const full = result.output;
    assert.equal(displayResult(result, 5), '33.333 cm');
    assert.equal(displayResult(result, 0), full);
    assert.equal(result.output, full);
    assert.equal(displayResult({ ...result, numericUnit: undefined, value: full }, 5), full);
  }
});

test('worker supports incremental per-session caching without leaking across sessions', async (t) => {
  const worker = spawnCalcWorker();
  t.after(() => worker.terminate());

  const wb: Workbook = {
    version: '2.0',
    metadata: { title: 'Incremental' },
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'x', type: 'code', content: '10' },
      { id: 'y', type: 'code', content: 'x * 2', dependsOn: ['x'] },
      { id: 'z', type: 'code', content: 'y + 5', dependsOn: ['y'] },
    ],
  };

  // First run for session A: nothing cached yet
  const r1 = await sendWorker(worker, {
    id: 'run-1',
    workbook: wb,
    sessionKey: 'tab-A',
    incremental: true,
  });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  assert.equal(r1.report.ok, true);
  assert.equal(r1.report.cachedCount, 0);
  assert.equal(r1.report.cells[2]?.value, 25);
  assert.equal(typeof r1.report.cells[0]?.durationMs, 'number');
  assert.equal(r1.report.backend?.active, 'js');

  // Edit only leaf cell z -> x and y should be served from session cache (cachedCount === 2)
  const wbEdited: Workbook = {
    ...wb,
    cells: [
      wb.cells[0]!,
      wb.cells[1]!,
      { id: 'z', type: 'code', content: 'y + 100', dependsOn: ['y'] },
    ],
  };
  const r2 = await sendWorker(worker, {
    id: 'run-2',
    workbook: wbEdited,
    // A stale snapshot must not override the worker's verified y = 20.
    cachedOutputs: { y: -10 },
    sessionKey: 'tab-A',
    incremental: true,
  });
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  assert.equal(r2.report.ok, true);
  assert.equal(r2.report.cachedCount, 2);
  assert.equal(r2.report.cells[2]?.value, 120);

  // These coordinate lists have the same comma-joined text but distinct labels.
  for (const coordinates of [
    ['x,y', 'z'],
    ['x', 'y,z'],
  ]) {
    const reply = await sendWorker(worker, {
      id: 'coordinates',
      workbook: { ...wbEdited, runtime: { ...wbEdited.runtime, coordinates } },
      sessionKey: 'tab-A',
      incremental: true,
    });
    assert.ok(reply.ok);
    assert.equal(reply.report.cachedCount, 0);
  }

  // Different sessionKey MUST NOT reuse tab-A cache
  const rOther = await sendWorker(worker, {
    id: 'run-3',
    workbook: wbEdited,
    sessionKey: 'tab-B',
    incremental: true,
  });
  assert.equal(rOther.ok, true);
  if (!rOther.ok) return;
  assert.equal(rOther.report.cachedCount, 0);

  // Non-session run MUST stay isolated and never see cached scopes
  const rFresh = await sendWorker(worker, {
    id: 'run-4',
    workbook: {
      version: '1.0',
      metadata: {},
      runtime: { engine: 'mathts', execution: 'reactive' },
      cells: [{ id: 'orphan', type: 'code', content: 'y + 1' }],
    },
  });
  assert.equal(rFresh.ok, true);
  if (!rFresh.ok) return;
  assert.equal(rFresh.report.cells[0]?.status, 'error');
});

test('worker executes v2.0 tensor/import/export cells and transfers Float64Array buffers cleanly', async (t) => {
  const worker = spawnCalcWorker();
  t.after(() => worker.terminate());

  const v2Wb: Workbook = {
    version: '2.0',
    metadata: { title: 'Tensor Worker' },
    runtime: { engine: 'mathts', execution: 'reactive', parallel: true },
    cells: [
      { id: 'A', type: 'data', content: '[[1, 2], [3, 4]]' },
      { id: 'B', type: 'data', content: '[[2, 0], [1, 2]]' },
      { id: 'C', type: 'tensor', content: 'C_{ik} := A_{ij} * B_{jk}', dependsOn: ['A', 'B'] },
      { id: 'imp', type: 'import', content: 'from: "./helpers.mtsw"\nsymbols: [k]\n' },
      {
        id: 'exp',
        type: 'export',
        content: 'format: json\ntarget: "out/c.json"\nsource: C\n',
        dependsOn: ['C'],
      },
    ],
  };

  const reply = await sendWorker(worker, {
    id: 'v2-run',
    workbook: v2Wb,
    parallel: true,
    backend: 'js',
  });
  assert.equal(reply.ok, true);
  if (!reply.ok) return;
  assert.equal(reply.report.ok, true);
  assert.deepEqual(reply.report.cells.find((c) => c.id === 'C')?.value, [
    [4, 4],
    [10, 8],
  ]);
  assert.deepEqual(reply.report.cells.find((c) => c.id === 'imp')?.value, {
    from: './helpers.mtsw',
    symbols: ['k'],
    resolved: false,
  });
  assert.deepEqual(reply.report.cells.find((c) => c.id === 'exp')?.value, {
    format: 'json',
    target: 'out/c.json',
    sourceCell: 'C',
    ready: true,
  });

  // Zero-copy TypedArray transfer: array payload marked transferable + Float64Array tensor input
  const typedVec = new Float64Array([1.5, 2.5, 3.5, 4.5]);
  const typedWb: Workbook = {
    version: '2.0',
    metadata: {},
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'src', type: 'data', content: '[0, 0, 0, 0]' },
      {
        id: 'scaled',
        type: 'tensor',
        content: 'w_i := 2 * src_i',
        dependsOn: ['src'],
        metadata: { transferable: true },
      },
    ],
  };
  const typedReply = await sendWorker(worker, {
    id: 'typed-run',
    workbook: typedWb,
    only: 'scaled',
    cachedOutputs: { src: typedVec },
  });
  assert.equal(typedReply.ok, true);
  if (!typedReply.ok) return;
  assert.equal(typedReply.report.ok, true);
  const scaledCell = typedReply.report.cells.find((c) => c.id === 'scaled');
  assert.ok(scaledCell?.value instanceof Float64Array);
  assert.deepEqual(Array.from(scaledCell.value), [3, 5, 7, 9]);
});
