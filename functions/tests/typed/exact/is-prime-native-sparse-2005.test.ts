import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import { evaluate, isPrime, sparse } from '../../../src/index.js';

describe('isPrime on native sparse input (#2005)', () => {
  it('returns boolean false for both stored composites and implicit zeros', () => {
    const matrix = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [2, 0],
        [4, 3],
      ])
    );
    const expected = [
      [true, false],
      [false, true],
    ];

    for (const result of [isPrime(matrix), evaluate('isPrime(matrix)', { matrix })]) {
      expect(result).toMatchObject({ type: 'DenseMatrix' });
      expect((result as { size(): number[] }).size()).toEqual([2, 2]);
      expect((result as { toArray(): unknown }).toArray()).toEqual(expected);
    }
    expect(matrix.toArray()).toEqual([
      [2, 0],
      [4, 3],
    ]);
  });

  it('preserves empty axes and the boxed sparse input contract', () => {
    const matrix = SparseMatrix.fromDense(DenseMatrix.zeros(0, 3));
    const result = isPrime(matrix) as { size(): number[] };
    expect(result.size()).toEqual([0, 3]);

    const boxed = sparse([
      [2, 0],
      [4, 3],
    ]);
    expect(isPrime(boxed)).toMatchObject({ type: 'SparseMatrix' });
  });
});
