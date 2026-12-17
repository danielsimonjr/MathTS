import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

const observations = [
  [1, 2],
  [2, 4],
  [3, 6],
];
for (const wrap of [
  m.matrix,
  m.sparse,
  DenseMatrix.fromArray,
  (rows: number[][]) => SparseMatrix.fromDense(DenseMatrix.fromArray(rows)),
]) {
  it('preserves the matrix storage for covariance and correlation', () => {
    const input = wrap(observations);
    function check(result: unknown, rows: number[][]) {
      const expected = wrap(rows);
      expect(result).toBeTypeOf('object');
      const matrix = result as typeof expected;
      expect(matrix.constructor).toBe(expected.constructor);
      if ('type' in expected) expect(matrix).toHaveProperty('type', expected.type);
      expect(matrix.toArray()).toEqual(expected.toArray());
    }
    check(m.cov(input), [
      [1, 2],
      [2, 4],
    ]);
    check(m.corrcoef(input), [
      [1, 1],
      [1, 1],
    ]);
    check(
      m.corrcoef(
        wrap([
          [1, 2, 3],
          [2, 4, 6],
        ]),
        { rowvar: true }
      ),
      [
        [1, 1],
        [1, 1],
      ]
    );
    check(m.cov(wrap([[1], [2], [3]])), [[1]]);
    expect(m.cov(wrap([[1], [2], [3]]), wrap([[2, 4, 6]]))).toBe(2);
    check(m.evaluate('cov(x)', { x: input }), [
      [1, 2],
      [2, 4],
    ]);
    check(m.evaluate('corrcoef(x)', { x: input }), [
      [1, 1],
      [1, 1],
    ]);
  });
}
it('treats a rank-one matrix as one variable', () => {
  expect(m.cov(m.matrix([1, 2, 3]))).toBe(1);
});
