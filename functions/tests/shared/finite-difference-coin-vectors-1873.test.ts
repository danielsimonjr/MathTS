import { describe, expect, it } from 'vitest';
import { matrixVector } from '../../src/shared/vector-transform.js';
import { collectionSize } from '@danielsimonjr/mathts-matrix/internal';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  differences,
  trapz,
  evaluate,
  finiteDifferenceCoefficients,
  frobeniusNumber,
  matrix,
  sparse,
} from '../../src/index.js';

describe('matrix finite-difference weights and coin denominations', () => {
  const centered = [[-1], [0], [1]];
  const native = DenseMatrix.fromArray(centered);
  it('preserves the storage and orientation of a stencil through both entry points', () => {
    for (const input of [
      matrix(centered),
      sparse(centered),
      native,
      SparseMatrix.fromDense(native),
    ]) {
      const weights = finiteDifferenceCoefficients(2, input);
      expect(weights.constructor).toBe(input.constructor);
      expect(weights.toArray()).toEqual([[1], [-2], [1]]);
      const result: unknown = evaluate('finiteDifferenceCoefficients(2, offsets)', {
        offsets: input,
      });
      expect(result).toBeInstanceOf(input.constructor);
      expect.assert(matrixVector(result));
      expect(result.toArray()).toEqual(weights.toArray());
      expect('isSparseMatrix' in weights && weights.isSparseMatrix).toBe(
        'isSparseMatrix' in input && input.isSparseMatrix
      );
    }
    expect(finiteDifferenceCoefficients(1, matrix([[-1, 0, 1]])).toArray()).toEqual([
      [-0.5, 0, 0.5],
    ]);
    expect(finiteDifferenceCoefficients(1, matrix([-1, 0, 1])).toArray()).toEqual([-0.5, 0, 0.5]);
  });

  it('takes successive differences and integrates nonuniformly spaced samples', () => {
    const samples = sparse([[1], [4], [9], [16]]);
    expect(differences(samples, 2).toArray()).toEqual([[2], [2]]);
    const result: unknown = evaluate('differences(samples, 2)', { samples });
    expect.assert(matrixVector(result));
    expect(result.toArray()).toEqual([[2], [2]]);
    expect(collectionSize(differences(samples, 4))).toEqual([0, 1]);
    expect(trapz(matrix([1, 2, 3, 4]))).toBe(7.5);
    const x = DenseMatrix.fromArray([[0, 1, 3]]);
    expect(trapz([1, 2, 3], x)).toBe(6.5);
    expect(evaluate('trapz(y, x)', { y: matrix([[1], [2], [3]]), x })).toBe(6.5);
    expect(() => trapz(samples, x)).toThrow('same length');
  });

  it('accepts row and column coin vectors and rejects invalid denominations', () => {
    for (const coins of [matrix([3, 5]), sparse([[3, 5]]), DenseMatrix.fromArray([[3], [5]])]) {
      expect(frobeniusNumber(coins)).toBe(7);
      expect(evaluate('frobeniusNumber(coins)', { coins })).toBe(7);
    }
    expect(() => frobeniusNumber(matrix([4, 6]))).toThrow('gcd 1');
    expect(() => finiteDifferenceCoefficients(1, matrix([0, 0]))).toThrow('distinct');
    const table = matrix([
      [1, 2],
      [3, 4],
    ]);
    expect(() => frobeniusNumber(table)).toThrow();
    expect(() => finiteDifferenceCoefficients(1, table)).toThrow();
  });
});
