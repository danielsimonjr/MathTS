import assert from 'node:assert/strict';
import test from 'node:test';
import { canTypeset, createPreviewQueue } from './typeset.mjs';

test('notebook math retains statements, comments and literal text without collapsing them into formulas', () => {
  for (const source of ['x = 4', 'x=4', 'f(x) = x + 1', 'x # adjustment', 'x; y', 'x\ny', '"x"']) {
    assert.equal(canTypeset('code', source), false, source);
  }
  assert.ok(canTypeset('test', 'x == 4'));
  assert.ok(canTypeset('code', 'x <= 4'));
  assert.ok(canTypeset('equation', 'x = 4'));
  assert.ok(!canTypeset('markdown', 'x'));
  assert.ok(!canTypeset('code', 'x'.repeat(2049)));
});

function hold() {
  let release!: (url: string) => void;
  const promise = new Promise<string>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

test('manual previews go first after the active render and preserve order within each group', async () => {
  const active = hold();
  const calls: string[] = [];
  const request = createPreviewQueue(async (source) => {
    calls.push(source);
    if (source === 'visible') return active.promise;
    return source;
  });
  const row = () => new AbortController().signal;
  const pending = [
    request('visible', row()),
    request('next row', row()),
    request('last row', row()),
    request('dialog'),
    request('manual'),
  ];
  assert.deepEqual(calls, ['visible']);
  active.release('first png');
  assert.deepEqual(await Promise.all(pending), [
    'first png',
    'next row',
    'last row',
    'dialog',
    'manual',
  ]);
  assert.deepEqual(calls, ['visible', 'dialog', 'manual', 'next row', 'last row']);
});

test('leaving the worksheet cancels pending rows and keeps a running worker occupied until it replies', async () => {
  const active = hold();
  const calls: string[] = [];
  const request = createPreviewQueue(async (source) => {
    calls.push(source);
    if (source === 'old') return active.promise;
    return source;
  });
  const old = new AbortController();
  const first = request('old', old.signal);
  const queued = request('queued', old.signal);
  old.abort();
  await Promise.all([assert.rejects(first, /aborted/i), assert.rejects(queued, /aborted/i)]);
  await assert.rejects(request('already gone', old.signal), /aborted/i);
  const current = request('new');
  assert.deepEqual(calls, ['old']);
  active.release('discarded png');
  assert.equal(await current, 'new');
  assert.deepEqual(calls, ['old', 'new']);
});

test('invalid expressions and synchronous bridge errors do not block later previews', async () => {
  const request = createPreviewQueue((source) => {
    if (source === 'broken') throw new Error('bridge error');
    if (source === 'sqrt(') return Promise.reject(new Error('parse error'));
    return Promise.resolve('valid png');
  });
  await assert.rejects(request('broken'), /bridge error/);
  const bad = request('sqrt(', new AbortController().signal);
  const good = request('sqrt(4)');
  await assert.rejects(bad, /parse error/);
  assert.equal(await good, 'valid png');
});
