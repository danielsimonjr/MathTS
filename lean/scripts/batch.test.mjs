import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkBatch } from './check-certificates.mjs';

const valid = {
  version: 1,
  kind: 'polynomial-identity',
  call: { fn: 'factor', args: ['x^2-1'], result: '(x-1)*(x+1)' },
  witness: {},
};
test('distinguishes wrong results from impossible side conditions', () => {
  const wrong = { ...valid, call: { ...valid.call, result: '(x+1)^2' } };
  const impossible = {
    ...valid,
    call: { ...valid.call, args: ['1/(x-x)'], result: '5' },
    witness: { x: '3' },
  };
  const results = checkBatch([valid, wrong, impossible], (items) => {
    assert.ok(items.every((item) => item.index < 2));
    return items.some((item) => item.index === 1) ? 'not proved' : 'proved';
  });
  assert.deepEqual(
    results.map((r) => r.status),
    ['proved', 'not proved', 'unresolved hypotheses']
  );
  assert.ok(results[1].search.counterexample.x);
});
test('rejects unsupported input and timeouts', () => {
  assert.throws(() => checkBatch([]));
  const results = checkBatch(
    [valid, { ...valid, kind: 'eval' }, { ...valid, proof: 'sorry' }],
    () => 'timed out'
  );
  assert.deepEqual(
    results.map((r) => r.status),
    ['timed out', 'unsupported', 'unsupported']
  );
});
test('uses a shared binder map and retains cancellation guards', () => {
  checkBatch(
    [
      {
        ...valid,
        call: { fn: 'expand', args: ['x/y'], result: 'y/x' },
        witness: { x: '1', y: '2' },
      },
    ],
    (items) => {
      assert.match(items[0].statement, /x0 \/ x1.*x1 \/ x0/);
      assert.match(items[0].statement, /h0 : x1 ≠.*h1 : x0 ≠/);
      return 'not proved';
    }
  );
});
