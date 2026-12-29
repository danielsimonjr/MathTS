import assert from 'node:assert/strict';
import test from 'node:test';
import { parseWorkbook, serializeWorkbook } from '@danielsimonjr/mathts-workbook';
import { DesktopHost } from './host.mjs';
import { Sheet, blank, starter } from './model.mjs';

test('two imported drafts with the same title have independent calculation sessions', () => {
  const first = new Sheet(starter(), 'Experiment');
  const other = new Sheet(starter(), 'Experiment');
  const initial = first.draftId;
  assert.notEqual(initial, other.draftId);
  first.rename('Renamed');
  assert.equal(first.draftId, initial);
});

test('a cancelled request cannot take over the status of a stopped or newer run', () => {
  const sheet = new Sheet(starter(), 'Series');
  sheet.start('old');
  sheet.stop();
  assert.equal(sheet.stop('old'), false);
  sheet.start('next');
  assert.equal(sheet.stop('old'), false);
  assert.equal(sheet.running, 'next');
  // Declining the confirmation for the active run still reports its own cancellation.
  assert.equal(sheet.stop('next'), true);
  assert.equal(sheet.running, undefined);
});

test('upgrade an MDZ sheet only after saving a version 1 YAML copy', () => {
  const sheet = new Sheet(blank(), 'shared.mdz', 'mdz');
  assert.throws(() => sheet.upgradeToV2(), /YAML/);
  assert.equal(sheet.dirty, false);
  sheet.saved('copy', 'copy.mtsw', sheet.snapshot());
  sheet.upgradeToV2();
  assert.equal(sheet.isV2, true);
  sheet.undo();
  assert.equal(sheet.dirty, false);
});

test('transferable numeric vectors remain sequences on YAML round trips', () => {
  const sheet = new Sheet(blank(), 'science.mtsw');
  sheet.upgradeToV2();
  sheet.start('vector');
  sheet.finish('vector', {
    ok: true,
    cells: [
      { id: 'cell1', type: 'code', status: 'success', value: new Float64Array([2, NaN, Infinity]) },
    ],
  });
  const snapshot = sheet.snapshot();
  assert.deepEqual(snapshot.cells[0].output, [2, NaN, Infinity]);
  assert.deepEqual(parseWorkbook(serializeWorkbook(snapshot)).workbook?.cells[0].output, [
    2,
    NaN,
    Infinity,
  ]);
});

test('MDZ cached assertions never mark a test as passed on open', () => {
  const sheet = new Sheet(starter(), 'Shared.MDZ', 'archive');
  assert.equal(sheet.results.has('check'), false);
  assert.equal(sheet.results.get('sum')?.value, 55);
  assert.deepEqual(sheet.snapshot(), starter());
  assert.equal(sheet.start('verified').token, 'archive');
  sheet.finish('verified', {
    ok: true,
    cells: [{ id: 'check', type: 'test', status: 'pass', value: true }],
  });
  assert.equal(sheet.results.get('check')?.status, 'pass');
});

test('Save as MDZ hides cached verdicts throughout history while retaining live results', () => {
  const source = starter();
  source.cells.push({ id: 'other', type: 'test', content: '1 == 2', output: false });
  const sheet = new Sheet(source, 'Sample.mtsw');
  sheet.rename('Before');
  sheet.rename('After');
  sheet.undo();
  assert.equal(sheet.results.get('check')?.status, 'pass');
  assert.equal(sheet.results.get('other')?.status, 'fail');
  sheet.start('run', 'check');
  sheet.finish('run', {
    ok: true,
    cells: [{ id: 'check', type: 'test', status: 'pass', value: true }],
  });
  const snapshot = sheet.snapshot();
  sheet.saved('archive', 'Sample.MDZ', snapshot);
  assert.equal(sheet.results.get('check')?.status, 'pass');
  assert.equal(sheet.results.has('other'), false);
  assert.equal(sheet.results.get('sum')?.value, 55);
  assert.deepEqual(sheet.snapshot(), snapshot);
  sheet.undo();
  assert.equal(sheet.results.has('check'), false);
  assert.equal(sheet.results.has('other'), false);
  sheet.redo();
  assert.equal(sheet.results.get('check')?.status, 'pass');
  sheet.redo();
  assert.equal(sheet.results.has('check'), false);
  assert.equal(sheet.results.has('other'), false);
});

test('worker snapshots keep non-finite numbers and expand shared rows without YAML aliases', async (t) => {
  const host = new DesktopHost({
    open: async () => undefined,
    save: async () => undefined,
  });
  t.after(() => host.dispose());
  const source = starter();
  source.cells = [
    { id: 'numbers', type: 'data', content: '[.inf, -.inf, .nan]' },
    { id: 'rows', type: 'data', content: '[&row {values: [1, 2]}, *row]' },
    { id: 'loop', type: 'data', content: '&loop [*loop]' },
  ];
  const sheet = new Sheet(source, 'Data');
  const reply = await host.run(sheet.start('data'));
  assert.ok(reply.ok && sheet.finish('data', reply));
  const [numbers, rows, loop] = sheet.snapshot().cells;
  assert.deepEqual(numbers.output, [Infinity, -Infinity, NaN]);
  assert.deepEqual(rows.output, [{ values: [1, 2] }, { values: [1, 2] }]);
  assert.ok(Array.isArray(rows.output));
  assert.notEqual(rows.output[0], rows.output[1]);
  assert.equal(loop.output, '["[Circular]"]');
});

test('partial runs distinguish null and non-finite values in saved and dependent cells', () => {
  for (const [before, value] of [
    [null, Infinity],
    [Infinity, -Infinity],
    [-Infinity, NaN],
    [{ rows: [NaN] }, { rows: [null] }],
  ]) {
    const source = blank();
    source.cells[0].output = before;
    source.cells.push({ id: 'next', type: 'code', content: 'cell1', dependsOn: ['cell1'] });
    const sheet = new Sheet(source, 'Data');
    if (typeof before === 'number')
      assert.equal(sheet.results.get('cell1')?.output, String(before));
    sheet.start('changed', 'cell1');
    assert.ok(
      sheet.finish('changed', {
        ok: true,
        cells: [{ id: 'cell1', type: 'code', status: 'success', value }],
      })
    );
    assert.equal(sheet.dirty, true);
    assert.deepEqual(sheet.stale, new Set(['next']));
    assert.deepEqual(sheet.snapshot().cells[0].output, value);
    sheet.saved('file', 'Data.mtsw', sheet.snapshot());
    assert.equal(sheet.dirty, false);
  }
});

test('repeating a nested NaN result keeps the saved sheet and its dependents current', () => {
  const source = starter();
  source.cells[0].output = [{ value: NaN }];
  const sheet = new Sheet(source, 'Data');
  sheet.start('same', 'n');
  sheet.finish('same', {
    ok: true,
    cells: [{ id: 'n', type: 'code', status: 'success', value: [{ value: NaN }] }],
  });
  assert.equal(sheet.dirty, false);
  assert.equal(sheet.stale.size, 0);
  assert.equal(sheet.results.get('sum')?.value, 55);
});

test('the starter, selected run, and failing assertion round-trip through the real engine', async (t) => {
  const host = new DesktopHost({ open: async () => undefined, save: async () => undefined });
  t.after(() => host.dispose());
  const sheet = new Sheet(starter(), 'Sample');
  const run = async (id: string, only?: string) => {
    const reply = await host.run(sheet.start(id, only));
    assert.ok(sheet.finish(id, reply));
    return reply;
  };

  assert.equal((await run('initial')).ok, true);
  assert.deepEqual(sheet.snapshot(), starter());
  assert.equal(sheet.dirty, false);
  assert.equal(sheet.results.get('check')?.status, 'pass');
  assert.equal(sheet.results.get('storage')?.output, '1024 B');

  sheet.edit('n', '11');
  assert.deepEqual(sheet.stale, new Set(['n', 'sum', 'root', 'check']));
  assert.deepEqual([...sheet.results.keys()], ['angle', 'storage']);
  assert.deepEqual(
    sheet
      .snapshot()
      .cells.filter((c) => 'output' in c)
      .map((c) => c.id),
    ['angle', 'storage']
  );
  const partial = await run('partial', 'sum');
  assert.deepEqual(
    partial.cells.map((c) => [c.id, c.output]),
    [
      ['n', '11'],
      ['sum', '66'],
    ]
  );
  assert.deepEqual(sheet.stale, new Set(['root', 'check']));
  assert.equal(sheet.snapshot().cells[1].output, 66);

  assert.equal((await run('all')).ok, false);
  assert.equal(sheet.stale.size, 0);
  assert.equal(sheet.results.get('check')?.status, 'fail');
  assert.equal(sheet.results.get('root')?.value, Math.sqrt(66));
  const snapshot = sheet.snapshot();
  sheet.saved('one', 'Example.mtsw', snapshot);
  assert.equal(sheet.dirty, false);
  const parsed = parseWorkbook(serializeWorkbook(snapshot));
  assert.ok(parsed.workbook);
  const reopened = new Sheet(parsed.workbook, sheet.name, sheet.token);
  assert.equal(reopened.results.get('check')?.status, 'fail');
  assert.equal(reopened.results.get('check')?.value, false);
  assert.deepEqual(reopened.snapshot(), snapshot);
});

test('tab isolation, grouped typing, undo, redo and delayed save completion', () => {
  const source = starter();
  const first = new Sheet(source, 'A');
  const second = new Sheet(source, 'B');
  first.edit('n', '2');
  first.edit('n', '20');
  first.endEdit();
  first.edit('n', '200');
  first.undo();
  assert.equal(first.workbook.cells[0].content, '20');
  first.undo();
  assert.equal(first.canUndo, false);
  assert.equal(first.dirty, false);
  assert.equal(first.results.get('sum')?.value, 55);
  first.redo();
  const saving = first.snapshot();
  first.edit('n', '21');
  first.saved('token', 'New name.mtsw', saving);
  assert.equal(first.dirty, true);
  assert.equal(first.token, 'token');
  assert.equal(first.name, 'New name.mtsw');
  assert.equal(first.canRedo, false);
  first.undo();
  assert.equal(first.dirty, false);
  assert.deepEqual(second.snapshot(), starter());
  assert.equal(second.canUndo, false);
});

test('cell commands preserve user metadata and restore selection through empty documents', () => {
  const source = blank();
  source.metadata.author = 'Ada';
  source.runtime.execution = 'manual';
  source.cells[0].metadata = { help: ['Use SI units'] };
  const sheet = new Sheet(source, 'New');
  sheet.rename('Motion');
  sheet.configure('cell1', { id: 'distance', type: 'data', dependsOn: [] });
  assert.equal(sheet.selected, 'distance');
  const next = sheet.add('code');
  assert.equal(sheet.selected, next);
  sheet.configure(next, { id: 'velocity', type: 'code', dependsOn: ['distance', 'distance'] });
  sheet.move('velocity', -1);
  sheet.move('velocity', -1);
  const copy = sheet.snapshot();
  assert.deepEqual(copy.metadata, { author: 'Ada', title: 'Motion' });
  assert.equal(copy.runtime.execution, 'manual');
  assert.deepEqual(copy.cells[0].dependsOn, ['distance']);
  assert.equal(copy.cells[1].type, 'data');
  assert.deepEqual(copy.cells[1].metadata, source.cells[0].metadata);
  sheet.remove('velocity');
  sheet.remove('distance');
  assert.equal(sheet.selected, '');
  sheet.undo();
  assert.equal(sheet.selected, 'distance');
  sheet.undo();
  assert.deepEqual(sheet.snapshot(), copy);
  sheet.redo();
  assert.equal(sheet.selected, 'distance');
});

test('invalid configuration or deletion leaves the workbook and history unchanged', () => {
  const sheet = new Sheet(starter(), 'Sample');
  const configure = (id: string, next: string, ...dependsOn: string[]) =>
    sheet.configure(id, { id: next, type: 'code', dependsOn });
  assert.throws(() => configure('angle', '1st'), /letter/);
  assert.throws(() => configure('angle', 'root'), /exists/);
  assert.throws(() => configure('angle', 'angle', 'unknown'), /Unknown/);
  assert.throws(() => configure('angle', 'angle', 'angle'), /cycle/);
  assert.throws(() => configure('n', 'n', 'root'), /cycle/);
  assert.throws(() => configure('n', 'renamed'), /depends on/);
  assert.throws(() => sheet.remove('sum'), /depends on/);
  assert.throws(() => sheet.add('tensor'), /support/);
  assert.throws(() => sheet.start('bad', 'missing'), /Unknown/);
  assert.deepEqual(sheet.snapshot(), starter());
  assert.equal(sheet.canUndo, false);
});

test('shared downstream cells become stale on edit and on a changed partial result', () => {
  const source = starter();
  source.cells.push({
    id: 'both',
    type: 'code',
    content: 'root + check',
    dependsOn: ['root', 'check'],
    output: 9,
  });
  const sheet = new Sheet(source, 'Sample');
  sheet.edit('sum', 'n+1');
  assert.deepEqual(sheet.stale, new Set(['sum', 'check', 'root', 'both']));
  sheet.undo();
  sheet.start('rerun', 'sum');
  sheet.finish('rerun', {
    ok: false,
    cells: [{ id: 'sum', type: 'code', status: 'error', error: 'Bad expression' }],
  });
  assert.equal(sheet.results.get('sum')?.status, 'error');
  assert.deepEqual(sheet.stale, new Set(['check', 'root', 'both']));
  assert.equal(sheet.snapshot().cells[1].output, undefined);
  sheet.edit('sum', 'n+2');
  assert.equal(sheet.snapshot().cells[1].error, undefined);
});

test('formatted values survive unrelated edits while saves use typed values', () => {
  const sheet = new Sheet(starter(), 'Sample');
  sheet.start('cached');
  sheet.finish('cached', {
    ok: true,
    cells: [
      { id: 'root', type: 'code', status: 'success', output: '7.416', value: Math.sqrt(55) },
      { id: 'angle', type: 'code', status: 'success', output: '[1, 2]', value: [1, 2] },
    ],
  });
  sheet.edit('storage', '1 KiB to KiB');
  assert.equal(sheet.results.get('root')?.output, '7.416');
  const snapshot = sheet.snapshot();
  assert.equal(snapshot.cells[2].output, Math.sqrt(55));
  assert.deepEqual(snapshot.cells[3].output, [1, 2]);
  sheet.undo();
  assert.equal(sheet.results.get('root')?.output, '7.416');
  sheet.start('typed', 'n');
  sheet.finish('typed', {
    ok: true,
    cells: [{ id: 'n', type: 'code', status: 'success', value: '10', output: '10' }],
  });
  assert.equal(sheet.stale.has('sum'), true);
});

test('edited, cancelled, and superseded requests cannot overwrite newer results', () => {
  const sheet = new Sheet(starter(), 'Sample');
  const original = sheet.start('old');
  sheet.edit('n', '11');
  assert.deepEqual(original.workbook, starter());
  const reply = { ok: true, cells: [] };
  assert.equal(sheet.finish('old', reply), false);
  assert.equal(sheet.running, undefined);
  sheet.start('cancel');
  sheet.stop();
  assert.equal(sheet.finish('cancel', reply), false);
  sheet.start('one');
  sheet.start('two');
  assert.equal(sheet.finish('one', reply), false);
  assert.equal(sheet.running, 'two');
  assert.equal(sheet.finish('two', reply), true);
  assert.equal(sheet.results.has('n'), false);
  assert.equal(sheet.workbook.cells[0].content, '11');
});

test('clearing dependsOn and title keeps canonical workbook shape', () => {
  const sheet = new Sheet(blank(), 'Untitled');
  sheet.rename('');
  assert.equal(sheet.dirty, false);
  assert.equal('title' in sheet.snapshot().metadata, false);

  sheet.rename('Mechanics');
  assert.equal(sheet.snapshot().metadata.title, 'Mechanics');
  sheet.rename('');
  assert.equal('title' in sheet.snapshot().metadata, false);
  assert.equal(sheet.dirty, false);

  const b = sheet.add('code');
  sheet.configure(b, { id: b, type: 'code', dependsOn: ['cell1'] });
  assert.deepEqual(sheet.snapshot().cells[1].dependsOn, ['cell1']);
  sheet.configure(b, { id: b, type: 'code', dependsOn: [] });
  assert.equal('dependsOn' in sheet.snapshot().cells[1], false);
  const parsed = parseWorkbook(serializeWorkbook(sheet.snapshot()));
  assert.ok(parsed.workbook);
  assert.deepEqual(parsed.workbook, sheet.snapshot());
});
