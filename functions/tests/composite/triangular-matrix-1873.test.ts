import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../dist/index.js';

const rows = [
  [1, 2, 3],
  [4, 5, 6],
];
for (const name of ['tril', 'triu'] as const) {
  it(name + ' preserves rectangular matrix storage in the native API and in expressions', () => {
    for (const k of [-1, 0, 1]) {
      const expected = m[name](rows, k);
      for (const a of [
        m.matrix(rows),
        m.sparse(rows),
        DenseMatrix.fromArray(rows),
        SparseMatrix.fromDense(DenseMatrix.fromArray(rows)),
      ]) {
        const result = Reflect.apply(m[name], undefined, [a, k]) as typeof a;
        expect(result.constructor).toBe(a.constructor);
        expect(result.toArray()).toEqual(expected);
      }
      expect(m.evaluate(name + '([[1,2,3],[4,5,6]],' + k + ')')).toEqual(m.matrix(expected));
    }
  });
}
it('extracts the sparse triangle without materializing the input grid', () => {
  const a = SparseMatrix.fromCOO(10000, 10000, [
    { row: 12, col: 3, value: 7 },
    { row: 2, col: 9000, value: 5 },
  ]);
  expect([...m.tril(a).values()]).toEqual([7]);
  expect([...m.triu(a).values()]).toEqual([5]);
  expect(() => m.triu(m.matrix([1, 2]))).toThrow(/two-dimensional/);
});
