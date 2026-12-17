import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, matrix, mean, median, std, variance } from '../../../../src/index.js';

// NumPy 2.3.5 reports [1, 2] for mean/median and [1, 1] for var/std with ddof=0.
const values = [
  [0, 1],
  [2, 3],
];
const dense = DenseMatrix.fromArray(values);
const inputs = [
  values,
  matrix(values),
  matrix(values, 'sparse'),
  dense,
  SparseMatrix.fromDense(dense),
];

describe('dimension reductions with NumPy reference values', () => {
  it.each(inputs)('returns one-dimensional arrays for direct collection calls', (input) => {
    expect(mean(input, 0)).toEqual([1, 2]);
    expect(median(input, 0)).toEqual([1, 2]);
    expect(variance(input, 0, 'uncorrected')).toEqual([1, 1]);
    expect(std(input, 0, 'uncorrected')).toEqual([1, 1]);
    // Native defaults are sample reductions, equivalent to NumPy ddof=1.
    expect(variance(input, 0)).toEqual([2, 2]);
    expect(std(input, 0)).toEqual([Math.SQRT2, Math.SQRT2]);
  });
  it.each(inputs)('uses the same expression axis for each representation', (input) => {
    const unwrap = (result: unknown): unknown[] => {
      const data = Array.isArray(result) ? result : (result as { toArray(): unknown[] }).toArray();
      return data.flat(Infinity);
    };
    expect(unwrap(evaluate('mean(a, 1)', { a: input }))).toEqual([1, 2]);
    expect(unwrap(evaluate('mean(a, 2)', { a: input }))).toEqual([0.5, 2.5]);
    expect(() => evaluate('mean(a, 0)', { a: input })).toThrow();
  });

  it.each(inputs)('preserves reference values through expressions', (input) => {
    for (const [expression, expected] of [
      ['mean(a, 1)', [1, 2]],
      ['median(a, 0)', [1, 2]],
      ['variance(a, 1, "uncorrected")', [1, 1]],
      ['std(a, 1, "uncorrected")', [1, 1]],
    ] as const) {
      const result = evaluate(expression, { a: input }) as unknown;
      const data = Array.isArray(result) ? result : (result as { toArray(): unknown[] }).toArray();
      expect(data.flat(Infinity)).toEqual(expected);
    }
  });
});
