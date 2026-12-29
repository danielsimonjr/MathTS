import assert from 'node:assert/strict';
import test from 'node:test';
import { Sheet, blank, starter } from './model.mjs';
import { filterOutline, workbookOutline } from './outline.mjs';

test('the navigator follows explicit inputs in both directions and preserves document order', () => {
  const sheet = new Sheet(starter(), 'Series');
  const original = sheet.snapshot();
  const outline = workbookOutline(sheet);
  assert.deepEqual([...outline.keys()], ['n', 'sum', 'root', 'angle', 'storage', 'check']);
  assert.deepEqual(outline.get('sum')?.inputs, ['n']);
  assert.deepEqual(outline.get('sum')?.dependents, ['root', 'check']);
  assert.deepEqual(outline.get('root')?.inputs, ['sum']);
  assert.deepEqual(outline.get('n')?.dependents, ['sum']);
  assert.deepEqual(sheet.snapshot(), original);
  assert.equal(sheet.dirty, false);
  assert.equal(sheet.canUndo, false);
  sheet.move('sum', -1);
  const reordered = workbookOutline(sheet);
  assert.equal(reordered.get('sum')?.number, 1);
  assert.deepEqual(reordered.get('n')?.dependents, ['sum']);
  sheet.undo();
  assert.equal(workbookOutline(sheet).get('sum')?.number, 2);
});

test('search matches ID, type, literal source, and exact one-based row numbers', () => {
  const sheet = new Sheet(starter(), 'Series');
  const index = workbookOutline(sheet);
  const ids = (query: string) => filterOutline(index, query, false).map((e) => e.cell.id);
  assert.deepEqual(ids('  rOot '), ['root']);
  assert.deepEqual(ids('TEST'), ['check']);
  assert.deepEqual(ids('SQRT('), ['root']);
  assert.deepEqual(ids('sum'), ['sum', 'root', 'check']);
  assert.deepEqual(ids('.*'), []);
  assert.deepEqual(ids('#4'), ['angle']);
  assert.deepEqual(ids('#0'), []);
  assert.deepEqual(ids(' '), [...index.keys()]);
  assert.deepEqual(filterOutline(index, '', true), []);
  const empty = new Sheet(blank(), 'Empty');
  empty.remove('cell1');
  assert.deepEqual(filterOutline(workbookOutline(empty), '', false), []);
});

test('a stored MDZ verdict is hidden until execution, and edits clear obsolete problems', () => {
  const sheet = new Sheet(starter(), 'Shared.MDZ');
  assert.equal(workbookOutline(sheet).get('check')?.status, 'Not run');
  sheet.start('run1');
  sheet.finish('run1', {
    ok: false,
    cells: [
      { id: 'root', type: 'code', status: 'error', error: 'Unknown symbol' },
      { id: 'check', type: 'test', status: 'fail', value: false },
    ],
  });
  const failed = workbookOutline(sheet);
  assert.deepEqual(
    filterOutline(failed, '', true).map((e) => e.problem),
    ['Unknown symbol', 'Test failed']
  );
  assert.deepEqual(
    filterOutline(failed, 'symbol', true).map((e) => e.cell.id),
    ['root']
  );
  sheet.edit('n', '11');
  const edited = workbookOutline(sheet);
  assert.equal(edited.get('check')?.status, 'Stale');
  assert.equal(edited.get('root')?.status, 'Stale');
  assert.deepEqual(filterOutline(edited, '', true), []);
  sheet.start('run2');
  sheet.finish('run2', {
    ok: true,
    cells: [{ id: 'check', type: 'test', status: 'pass', value: true }],
  });
  assert.equal(workbookOutline(sheet).get('check')?.status, 'Passed');
});

test('missing input IDs are reported and text resembling an ID creates no implicit edges', () => {
  const sheet = new Sheet(
    {
      ...blank(),
      cells: [
        { id: 'constructor', type: 'code', content: '42' },
        { id: 'ref', type: 'code', content: 'constructor', dependsOn: ['other'] },
        { id: 'note', type: 'markdown', content: '<em>constructor</em>' },
      ],
    },
    'Imported'
  );
  const index = workbookOutline(sheet);
  assert.deepEqual(index.get('constructor')?.dependents, []);
  assert.deepEqual(
    filterOutline(index, 'other', true).map((e) => e.cell.id),
    ['ref']
  );
  assert.equal(index.get('ref')?.status, 'Error');
  assert.deepEqual(
    filterOutline(index, '<em>', false).map((e) => e.cell.id),
    ['note']
  );
});
