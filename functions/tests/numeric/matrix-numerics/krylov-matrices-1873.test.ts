import { expect, it, vi } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';
const matrix = [
  [4, 1],
  [1, 3],
];
for (const name of ['cg', 'minres', 'gmres', 'bicgstab'] as const) {
  it(
    name +
      ' solves a sparse matrix and row or column right-hand side without dense coefficient storage',
    () => {
      for (const a of [m.sparse(matrix), SparseMatrix.fromDense(DenseMatrix.fromArray(matrix))]) {
        const copy = vi.spyOn(a, 'toArray').mockImplementation(() => {
          throw new Error('unexpected dense copy');
        });
        for (const b of [m.matrix([[1, 2]]), DenseMatrix.fromArray([[1], [2]])]) {
          const options = { preconditioner: 'jacobi' as const };
          const direct = m[name](a, b, options);
          expect(direct.converged).toBe(true);
          expect(direct.x[0]).toBeCloseTo(1 / 11, 9);
          expect(direct.x[1]).toBeCloseTo(7 / 11, 9);
          expect(m.evaluate(name + '(a,b,o)', { a, b, o: options })).toEqual(direct);
        }
        expect(copy).not.toHaveBeenCalled();
        copy.mockRestore();
      }
    }
  );
}
it('checks coefficient dimensions, zero Jacobi diagonals and dense factor preconditioning', () => {
  expect(() => m.cg(m.sparse([[1, 2]]), [1])).toThrow(/square/);
  expect(() =>
    m.cg(
      m.sparse([
        [0, 1],
        [1, 0],
      ]),
      [1, 2],
      { preconditioner: 'jacobi' }
    )
  ).toThrow(/nonzero diagonal/);
  for (const preconditioner of ['ic', 'ilu'] as const)
    expect(m.cg(m.sparse(matrix), [1, 2], { preconditioner }).x[0]).toBeCloseTo(1 / 11, 9);
});
it('solves a sparse system beyond the dense solver size limit', () => {
  const n = 8192;
  const rhs = new Array<number>(n).fill(1);
  const result = m.cg(SparseMatrix.identity(n), rhs, { preconditioner: 'jacobi' });
  expect(result.iterations).toBe(1);
  expect(result.x).toEqual(rhs);
});
it('extracts the largest eigenpair directly from sparse coefficients', () => {
  const a = m.sparse([
    [2, 1],
    [1, 2],
  ]);
  const copy = vi.spyOn(a, 'toArray').mockImplementation(() => {
    throw new Error('unexpected dense copy');
  });
  expect(m.eigsh(a).eigenvalues[0]).toBeCloseTo(3, 10);
  expect(m.evaluate('eigsh(a,1)', { a })).toEqual(m.eigsh(a, 1));
  expect(copy).not.toHaveBeenCalled();
  copy.mockRestore();
});
it('solves constrained least squares using matrix right-hand sides and bounds', () => {
  const a = m.sparse([
      [1, 0],
      [0, 1],
    ]),
    b = m.matrix([[-2, 3]]),
    lower = m.sparse([[0], [0]]),
    upper = m.matrix([[2, 2]]);
  const expected = m.nnls(
    [
      [1, 0],
      [0, 1],
    ],
    [-2, 3]
  );
  expect(expected.x).toEqual([0, 3]);
  expect(m.nnls(a, b)).toEqual(expected);
  expect(m.evaluate('nnls(a,b)', { a, b })).toEqual(expected);
  expect(m.lsqBounded(a, b, lower, upper).x).toEqual([0, 2]);
  expect(m.evaluate('lsqBounded(a,b,lo,hi)', { a, b, lo: lower, hi: upper })).toEqual(
    m.lsqBounded(a, b, lower, upper)
  );
});
