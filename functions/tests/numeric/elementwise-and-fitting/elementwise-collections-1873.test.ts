import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { clamp, sigmoid, matrix, sparse, evaluate } from '../../../src/index.js';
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
      for (const value of [actual, evaluate(expr, { m })]) {
        if (typeof value !== 'object' || value === null) throw new TypeError('Expected a matrix');
        expect(value.constructor).toBe(m.constructor);
        expect(value.toArray()).toEqual(expected);
      }
    }
  }
  expect(clamp([[1], [2]], NaN, 3)).toEqual([[NaN], [NaN]]);
});

it('clamps a sparse row with widely separated coordinates without visiting implicit zeros', () => {
  const input = SparseMatrix.fromCOO(1, 100_000_000, [
    { row: 0, col: 7, value: -3 },
    { row: 0, col: 99_999_999, value: 8 },
  ]);
  const result = clamp(input, -1, 2) as SparseMatrix;
  expect(result.nnz).toBe(2);
  expect(result.get(0, 7)).toBe(-1);
  expect(result.get(0, 99_999_999)).toBe(2);
});

it('preserves higher-dimensional numeric arrays through both public entry points', () => {
  const cube = [[[-2, 0, 2]]] as const;
  const clipped: number[][][] = clamp(cube, -1, 1);
  const probabilities: number[][][] = sigmoid(cube);
  expect(clipped).toEqual([[[-1, 0, 1]]]);
  expect(probabilities).toEqual([[[sigmoid(-2), 0.5, sigmoid(2)]]]);
  expect(evaluate('clamp(cube, -1, 1)', { cube })).toEqual(clipped);
  expect(evaluate('sigmoid(cube)', { cube })).toEqual(probabilities);
});
