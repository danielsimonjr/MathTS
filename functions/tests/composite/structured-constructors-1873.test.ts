import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';
it('constructs structured matrices from row and column vectors', () => {
  const c = m.sparse([[1], [2], [3]]);
  expect(m.circulant(c)).toEqual(
    m.sparse([
      [1, 3, 2],
      [2, 1, 3],
      [3, 2, 1],
    ])
  );
  expect(m.companion(m.matrix([[1, -3, 2]]))).toEqual(
    m.matrix([
      [3, -2],
      [1, 0],
    ])
  );
  expect(m.toeplitz([1, 2, 3], m.sparse([[1, 4]]))).toEqual(
    m.sparse([
      [1, 4],
      [2, 1],
      [3, 2],
    ])
  );
  expect(m.evaluate('vander(c,2,true)', { c })).toEqual(
    m.sparse([
      [1, 1],
      [1, 2],
      [1, 3],
    ])
  );
});
it('keeps the width of a Vandermonde matrix with no samples', () => {
  const result = m.vander(m.matrix([]), 3);
  expect(typeof result.size === 'function' ? result.size() : result.size).toEqual([0, 3]);
});
it('returns native decomposition records from expressions', () => {
  const a = [
      [2, 0],
      [0, 3],
    ],
    b = [
      [1, 0],
      [0, 1],
    ];
  for (const name of ['ldl', 'logdet', 'qz', 'generalizedEig'] as const) {
    const two = name === 'qz' || name === 'generalizedEig';
    const expected = Reflect.apply(m[name], undefined, two ? [a, b] : [a]);
    expect(m.evaluate(name + (two ? '(a,b)' : '(a)'), { a: m.sparse(a), b: m.matrix(b) })).toEqual(
      expected
    );
  }
});
