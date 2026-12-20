/**
 * Coverage-gap tests for the compat shims.
 *
 * Each test targets a real, previously-untested branch in `compat/src/factories/shims.ts`
 * and asserts the mathjs-compatible behaviour (pass-through identity, empty
 * constructors, determinant edge cases, matrix-object `size`). These are
 * behavioural assertions, not coverage stunts.
 */

import { describe, it, expect } from 'vitest';
import * as mathjs from 'mathjs';
import { BigNumber } from '@danielsimonjr/mathts-core';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  fraction,
  bignumber,
  matrix,
  sparse,
  det,
  size,
  Fraction,
  isMatrix,
  type CompatFractionValue,
} from '../../../src/index.js';

describe('factory pass-through (mathjs returns the same instance)', () => {
  it('fraction() returns the same Fraction instance unchanged', () => {
    const original = new Fraction(3, 7) as CompatFractionValue;
    const f = fraction(original) as CompatFractionValue;
    expect(f).toBe(original);
    expect(f.s * f.n).toBe(3n);
    expect(f.d).toBe(7n);
  });

  it('bignumber() returns the same CompatBigNumber instance unchanged', () => {
    const original = bignumber(123);
    const bn = bignumber(original);
    expect(bn).toBe(original);
    expect(bn.valueOf()).toBe('123');
  });

  it('bignumber() wraps a native BigNumber as CompatBigNumber', () => {
    const native = BigNumber.fromNumber(123);
    const bn = bignumber(native);
    expect(bn).not.toBe(native);
    expect(bn.valueOf()).toBe('123');
  });

  it('matrix() passes a DenseMatrix instance through unchanged', () => {
    const original = DenseMatrix.fromArray([
      [1, 2],
      [3, 4],
    ]);
    const m = matrix(original);
    expect(m).toBe(original);
  });

  it('matrix() passes a SparseMatrix instance through unchanged', () => {
    const original = SparseMatrix.fromDense(
      DenseMatrix.fromArray([
        [1, 0],
        [0, 4],
      ])
    );
    const m = matrix(original);
    expect(m).toBe(original);
  });
});

describe('empty constructors (mathjs returns an empty matrix)', () => {
  it('sparse() with no data returns an empty SparseMatrix', () => {
    const s = sparse();
    expect(isMatrix(s)).toBe(true);
    expect(s.rows).toBe(0);
    expect(s.cols).toBe(0);
  });
});

describe('det() remaining branches', () => {
  // #1791 / #1853: the named `det` is the mathjs 15.3.0 `det`, and a native matrix becomes the
  // compat matrix of the same data; the expected outcome is the one of mathjs for that data.
  const outcome = (run: () => unknown): string => {
    try {
      return `ok ${String(run())}`;
    } catch (error) {
      return `throws ${(error as Error).constructor.name}: ${(error as Error).message}`;
    }
  };

  it('a native 0x0 matrix gives the mathjs outcome of a 0x0 Matrix', () => {
    expect(outcome(() => det(DenseMatrix.zeros(0, 0)))).toBe(
      outcome(() => mathjs.det(mathjs.zeros([0, 0], 'dense')))
    );
  });

  it('a native SparseMatrix gives the mathjs determinant of the sparse Matrix', () => {
    const data = [
      [1, 2],
      [3, 4],
    ];
    const s = SparseMatrix.fromDense(DenseMatrix.fromArray(data));
    expect(outcome(() => Reflect.apply(det, undefined, [s]))).toBe(
      outcome(() => mathjs.det(mathjs.sparse(data)))
    );
  });

  it('returns 0 for a 4x4 singular matrix (LU pivot underflow path)', () => {
    // Rows 3 and 4 are identical => rank-deficient => determinant 0.
    // 4x4 forces the LU code path (n > 3) and the maxVal < 1e-12 short-circuit.
    const d = det([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
      [9, 10, 11, 12],
      [9, 10, 11, 12],
    ]);
    expect(d).toBe(0);
  });
});

describe('size() on matrix objects (not arrays)', () => {
  it('returns [rows, cols] for a DenseMatrix', () => {
    const m = DenseMatrix.zeros(2, 5);
    expect(size(m)).toEqual([2, 5]);
  });

  it('returns [rows, cols] for a SparseMatrix', () => {
    const s = SparseMatrix.zeros(3, 4);
    expect(size(s)).toEqual([3, 4]);
  });
});
