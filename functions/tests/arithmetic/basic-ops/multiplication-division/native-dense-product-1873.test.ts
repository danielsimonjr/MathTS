import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, multiply } from '../../../../dist/index.js';

function verifyProduct(a: DenseMatrix, b: DenseMatrix, expected: DenseMatrix) {
  for (const result of [multiply(a, b), evaluate('a * b', { a, b })]) {
    expect(result).toBeInstanceOf(DenseMatrix);
    const matrix = result as unknown as DenseMatrix;
    expect([matrix.rows, matrix.cols]).toEqual([expected.rows, expected.cols]);
    expect(matrix.toArray()).toEqual(expected.toArray());
  }
}

it('preserves native dense storage and rectangular product dimensions', () => {
  verifyProduct(
    DenseMatrix.fromArray([
      [1, 2, 3],
      [4, 5, 6],
    ]),
    DenseMatrix.fromArray([
      [1, 2],
      [0, 3],
      [2, 1],
    ]),
    DenseMatrix.fromArray([
      [7, 11],
      [16, 29],
    ])
  );
});

it('preserves empty output axes and validates empty inner dimensions', () => {
  verifyProduct(DenseMatrix.zeros(0, 2), DenseMatrix.zeros(2, 3), DenseMatrix.zeros(0, 3));
  verifyProduct(DenseMatrix.zeros(2, 0), DenseMatrix.zeros(0, 3), DenseMatrix.zeros(2, 3));
  expect(() => multiply(DenseMatrix.zeros(2, 0), DenseMatrix.zeros(1, 2))).toThrow();
});
