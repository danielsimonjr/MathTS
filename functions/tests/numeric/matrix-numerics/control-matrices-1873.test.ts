import { expect, it } from 'vitest';
import { care, dare, dlyap, matrix, sparse, evaluate } from '../../../dist/index.js';
it('solves the scalar discrete Lyapunov equation with sparse forcing', () => {
  const q = sparse([[3]]);
  expect(dlyap([[0.5]], q)).toEqual(sparse([[4]]));
  expect(evaluate('dlyap(a,q)', { a: matrix([[0.5]]), q })).toEqual(matrix([[4]]));
});
it('preserves the solution matrix in continuous and discrete Riccati equations', () => {
  const t = matrix([[1]]);
  for (const [name, f, a] of [
    ['care', care, -1],
    ['dare', dare, 0.5],
  ] as const) {
    const expected = f([[a]], [[1]], [[1]], [[1]]);
    expect(f(sparse([[a]]), t, t, t)).toEqual(sparse(expected));
    expect(evaluate(name + '(a,b,q,r)', { a: sparse([[a]]), b: t, q: t, r: t })).toEqual(
      sparse(expected)
    );
  }
});
