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
function identity(fn, args, result, witness = {}) {
  return { ...valid, call: { fn, args, result }, witness };
}

test('reconstructs FactorList with content and multiplicities and partial fractions with guards', () => {
  const results = checkBatch(
    [
      identity(
        'FactorList',
        ['-2*(x-1)^3'],
        [
          ['-2', 1],
          ['x-1', 3],
        ]
      ),
      identity('partialFractionElements', ['1/(x^2-1)', 'x'], ['1/(2*(x-1))', '-1/(2*(x+1))'], {
        x: '3',
      }),
      identity('apart', ['1/(x^2-1)', 'x'], '1/(x-1)', { x: '1' }),
    ],
    (items) => {
      assert.equal(items.length, 2);
      assert.match(items[0].goal, /\^ \(3 : Nat\)/);
      assert.equal(items[1].nonzero.length, 3);
      return 'proved';
    }
  );
  assert.deepEqual(
    results.map((x) => x.status),
    ['proved', 'proved', 'unresolved hypotheses']
  );
});

test('checks coefficient reconstructions and keeps parameters separate from the selected variable', () => {
  const results = checkBatch(
    [
      identity('Resultant', ['x^2-y', 'x-z', 'x'], 'z^2-y'),
      identity('integrate', ['x*y', 'y'], 'x*y^2/2'),
    ],
    (items) => {
      assert.equal(items.length, 2);
      assert.equal(items[0].goal.split(' ∧ ').length, 3);
      assert.deepEqual(
        items[0].variables.map((v) => v.name),
        ['x', 'y', 'z']
      );
      assert.deepEqual(
        items[1].variables.map((v) => v.name),
        ['y', 'x']
      );
      assert.equal(items[1].goal.split(' ∧ ').length, 2);
      assert.ok(items[1].nonzero.length);
      return 'proved';
    }
  );
  assert.deepEqual(
    results.map((x) => x.status),
    ['proved', 'proved']
  );
});

test('rejects malformed factor lists, options and unsupported polynomial operations', () => {
  const records = [
    identity('FactorList', ['x'], [['x', 1]]),
    identity(
      'FactorList',
      ['x'],
      [
        ['1', 1],
        ['x', 0],
      ]
    ),
    identity(
      'FactorList',
      ['x'],
      [
        ['1', 1],
        ['x', 1.5],
      ]
    ),
    identity('Factor', ['x', { modulus: 7 }], 'x'),
    identity('partialFractionElements', ['x'], []),
    identity('Resultant', ['x^4', 'x^2', 'x'], '0'),
    identity('Resultant', ['x', 'x-1', 'x'], 'x'),
    identity('integrate', ['x', 'x', 0, 1], '1/2'),
    identity('integrate', ['1/x', 'x'], 'log(x)'),
  ];
  assert.ok(
    checkBatch(records, () => assert.fail('invalid record reached verifier')).every(
      (x) => x.status === 'unsupported'
    )
  );
});
