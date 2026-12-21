import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { corr, evaluate, matrix, sparse } from '../../../src/index.js';

describe('corr with mixed Array and matrix operands', () => {
  it('correlates rank-one samples in both operand orders', () => {
    const array = [1, 2, 3];
    const boxed = matrix([2, 4, 6]);
    for (const [left, right] of [
      [array, boxed],
      [boxed, array],
    ]) {
      expect(corr(left, right)).toBeCloseTo(1, 14);
      expect(evaluate('corr(left, right)', { left, right })).toBeCloseTo(1, 14);
    }
  });

  it('correlates each row using the existing result representation for the first operand', () => {
    const array = [
      [1, 2, 3, 4],
      [1, 2, 3, 4],
    ];
    const rows = [
      [1, 3, 2, 4],
      [4, 2, 3, 1],
    ];
    const dense = DenseMatrix.fromArray(rows);
    for (const boxed of [matrix(rows), sparse(rows), dense, SparseMatrix.fromDense(dense)]) {
      expect(corr(array, boxed)).toEqual([0.8, -0.8]);
      expect(evaluate('corr(left, right)', { left: array, right: boxed })).toEqual([0.8, -0.8]);

      for (const result of [
        corr(boxed, array),
        evaluate('corr(left, right)', { left: boxed, right: array }),
      ]) {
        if (boxed instanceof DenseMatrix || boxed instanceof SparseMatrix) {
          expect(result).toBeInstanceOf(DenseMatrix);
          expect(result).toMatchObject({ shape: [2] });
          expect(result instanceof DenseMatrix && result.toFlatArray()).toEqual([0.8, -0.8]);
        } else {
          expect((result as { toArray(): unknown }).toArray()).toEqual([0.8, -0.8]);
        }
      }
    }
  });
});
