import { describe, expect, it } from 'vitest';
import {
  orderedSquaredDeviations,
  productNumberLeaves,
  sumNumberLeaves,
} from '../src/ordered-reductions.js';

describe('ordered statistics', () => {
  it('uses the first leaf and visits nested arrays in input order', () => {
    expect(productNumberLeaves([[], [-0], 2])).toBe(-0);
    expect(productNumberLeaves([[-0], -2])).toBe(0);
    expect(sumNumberLeaves([1e16, [1], -1e16])).toBe(0);
  });

  it('signals overflow and underflow to the caller', () => {
    expect(orderedSquaredDeviations([1, 2, 3])).toBe(2);
    expect(orderedSquaredDeviations([1e200, -1e200])).toBeUndefined();
    expect(orderedSquaredDeviations([1e-200, -1e-200])).toBeUndefined();
  });
});
