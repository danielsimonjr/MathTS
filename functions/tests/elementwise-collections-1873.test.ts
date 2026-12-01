import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { clamp, sigmoid, matrix, sparse, evaluate } from '../src/index.js';
it('clamps and maps the logistic sigmoid over every matrix entry, including implicit zeros', () => {
  const data = [
    [-1000, 0],
    [0, 1000],
  ];
  const dense = DenseMatrix.fromArray(data);
  for (const m of [matrix(data), sparse(data), dense, SparseMatrix.fromDense(dense)]) {
    for (const [actual, expr, expected] of [
      [clamp(m, 1, 2), 'clamp(m,1,2)', clamp(data, 1, 2)],
      [
        sigmoid(m),
        'sigmoid(m)',
        [
          [0, 0.5],
          [0.5, 1],
        ],
      ],
    ] as const) {
      for (const value of [actual, evaluate(expr, { m }) as unknown as DenseMatrix]) {
        expect(value.constructor).toBe(m.constructor);
        expect(value.toArray()).toEqual(expected);
      }
    }
  }
  expect(clamp([[1], [2]], NaN, 3)).toEqual([[NaN], [NaN]]);
});
