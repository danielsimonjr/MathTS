import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';
import { DenseMatrix, svd } from '@danielsimonjr/mathts-matrix';
// `svd` is owned by matrix (functions stopped re-exporting it, #2682); the
// expression scope still resolves it to the same function.
const fns = { ...m, svd };
const a = [
  [3, 0],
  [0, 1],
];
for (const name of ['svd', 'svds', 'incompleteLU', 'incompleteCholesky', 'cosm', 'sinm'] as const) {
  it(name + ' returns the public decomposition for a scoped matrix', () => {
    expect(m.evaluate(name + '(a)', { a: m.sparse(a) })).toEqual(fns[name](a));
  });
}
it('computes orthonormal basis columns and preserves zero-rank dimensions', () => {
  expect(m.evaluate('orth(a)', { a: m.sparse(a) })).toEqual(m.sparse(m.orth(a)));
  const result = m.orth(DenseMatrix.zeros(3, 2));
  expect(result.toArray()).toEqual([[], [], []]);
  expect(result).toBeInstanceOf(DenseMatrix);
});
it('binds the expression-scope svd to the matrix-owned function', () => {
  expect(m.evaluate('svd')).toBe(svd);
});
