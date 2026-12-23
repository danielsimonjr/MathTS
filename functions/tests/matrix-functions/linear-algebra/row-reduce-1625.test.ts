/**
 * Issue #1625, row 20: `rowReduce` (MATLAB `rref(sym)`) is exact for integers and fractions. The
 * reduced forms come from SymPy 1.14.0 (`Matrix.rref`).
 */
import { Fraction } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import { matrixRank, rowReduce } from '../../../src/typed/matrix-ops/polynomial-rank.js';
import { wrongType } from '../../cas/exact-text.js';

const plain = (A: unknown): string[][] =>
  (A as Array<Array<number | Fraction>>).map((r) =>
    r.map((v) => (v instanceof Fraction ? v.toFraction() : String(v)))
  );

describe('rowReduce', () => {
  it('finds the rank of an integer matrix that floating point arithmetic misses', () => {
    // Rows 1 and 2 are integer combinations of (1, 2^26, 1) and (1, 1, 2^26): rank 2.
    const k = 2 ** 26;
    const A = [
      [1, k, 1],
      [1, 1, k],
      [2, k + 1, k + 1],
    ];
    expect(matrixRank(A)).toBe(2);
    const R = rowReduce(A) as number[][];
    // SymPy: [[1, 0, k + 1], [0, 1, -1], [0, 0, 0]]
    expect(R).toEqual([
      [1, 0, k + 1],
      [0, 1, -1],
      [0, 0, 0],
    ]);
  });

  it('keeps fractions', () => {
    const f = (n: bigint, d: bigint): Fraction => new Fraction(n, d);
    const A = [
      [f(1n, 3n), f(1n, 7n), f(1n, 1n)],
      [f(7n, 3n), f(1n, 1n), f(2n, 1n)],
    ];
    // SymPy: Matrix([[1, 3/7, 0], [0, 0, 1]])
    expect(plain(rowReduce(A))).toEqual([
      ['1', '3/7', '0'],
      ['0', '0', '1'],
    ]);
  });

  it('rejects entries that are not numbers', () => {
    expect(() => rowReduce(wrongType<number[][]>([['a', 1]]))).toThrow(TypeError);
  });
});
