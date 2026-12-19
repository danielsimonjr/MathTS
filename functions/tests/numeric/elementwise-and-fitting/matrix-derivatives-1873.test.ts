import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, hessian, matrix, numericJacobian, sparse } from '../../../src/index.js';

it('returns the mathematical derivative shape and preserves each matrix storage', () => {
  const scalar = ([x, y]: number[]) => x * x + 3 * x * y + y * y;
  const vector = ([x, y]: number[]) => [x + y, x - y, 2 * x];
  const row = DenseMatrix.fromArray([[2, 3]]);
  const jac = [
    [1, 1],
    [1, -1],
    [2, 0],
  ];
  const hess = [
    [2, 3],
    [3, 2],
  ];
  for (const point of [matrix([2, 3]), sparse([[2], [3]]), row, SparseMatrix.fromDense(row)]) {
    const options = { scheme: 'forward' as const, h: 1e-5 };
    for (const [result, target] of [
      [numericJacobian(vector, point, options), jac],
      [hessian(scalar, point, 1e-3), hess],
      [
        evaluate('numericJacobian(vector, point, options)', {
          vector,
          point,
          options,
        }),
        jac,
      ],
      [evaluate('hessian(scalar, point, 0.001)', { scalar, point }), hess],
    ] as const) {
      if (typeof result !== 'object' || result === null) throw new TypeError('Expected a matrix');
      expect(result.constructor).toBe(point.constructor);
      const values = result.toArray();
      expect(values).toHaveLength(target.length);
      target.forEach((r, i) => {
        expect(values[i]).toHaveLength(r.length);
        r.forEach((x, j) => expect((values[i] as number[])[j]).toBeCloseTo(x, 6));
      });
    }
  }
  const empty = numericJacobian(() => [], row);
  expect(empty.toArray()).toEqual([]);
  expect((empty as DenseMatrix).cols).toBe(2);
});
