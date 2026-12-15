/**
 * #1788: in the expression language a dimension is one-based. `lastDimToZeroBase`
 * converted it only when it was the last of two arguments, so `std(A, dim, normalization)`
 * and `variance(A, dim, normalization)` read the dimension as zero-based: `std(A, 2,
 * "biased")` of a matrix threw `Index out of range`, and `variance(A, 1, "uncorrected")`
 * reduced along the other dimension. mathjs 15.3.0 converts the last number among the
 * arguments after the collection.
 */
import { describe, it, expect } from 'vitest';
import { evaluate } from '../../../../functions/src/factories/evaluate.js';
import { factory_std, factory_variance } from '../../../../functions/src/factories/index.js';
import { lastDimToZeroBase } from '../../../src/transform/callbacks/lastDimToZeroBase.js';

const A = [
  [1, 2],
  [3, 5],
];

const val = (r: unknown): unknown => {
  const m = r as { toArray?: () => unknown };
  return m && typeof m.toArray === 'function' ? m.toArray() : r;
};

describe('lastDimToZeroBase (#1788)', () => {
  it('converts the dimension of two arguments', () => {
    expect(lastDimToZeroBase([A, 2])).toEqual([A, 1]);
  });

  it('converts the dimension before a normalization', () => {
    expect(lastDimToZeroBase([A, 2, 'biased'])).toEqual([A, 1, 'biased']);
  });

  it('converts the last number only', () => {
    expect(lastDimToZeroBase([A, 0.5, false, 2])).toEqual([A, 0.5, false, 1]);
  });

  it('does not change scalar arguments, or a call without a number', () => {
    expect(lastDimToZeroBase([1, 2, 3])).toEqual([1, 2, 3]);
    expect(lastDimToZeroBase([A, 'biased'])).toEqual([A, 'biased']);
    expect(lastDimToZeroBase([A])).toEqual([A]);
  });

  it('does not change the Array it was given', () => {
    const args = [A, 2, 'biased'];
    lastDimToZeroBase(args);
    expect(args).toEqual([A, 2, 'biased']);
  });
});

describe('std and variance with a normalization after the dimension (#1788)', () => {
  const std = factory_std as (...args: unknown[]) => unknown;
  const variance = factory_variance as (...args: unknown[]) => unknown;

  it('std(A, 2, "biased") is the zero-based dimension 1', () => {
    expect(val(evaluate('std([[1, 2], [3, 5]], 2, "biased")'))).toEqual(val(std(A, 1, 'biased')));
  });

  it('variance(A, 1, "uncorrected") is the zero-based dimension 0', () => {
    expect(val(evaluate('variance([[1, 2], [3, 5]], 1, "uncorrected")'))).toEqual(
      val(variance(A, 0, 'uncorrected'))
    );
    expect(val(evaluate('variance([[1, 2], [3, 5]], 1, "uncorrected")'))).toEqual([1, 2.25]);
  });

  it('the two-argument forms are unchanged', () => {
    expect(val(evaluate('std([[1, 2], [3, 5]], 2)'))).toEqual(val(std(A, 1)));
    expect(val(evaluate('variance([[1, 2], [3, 5]], "uncorrected")'))).toEqual(
      val(variance(A, 'uncorrected'))
    );
  });
});
