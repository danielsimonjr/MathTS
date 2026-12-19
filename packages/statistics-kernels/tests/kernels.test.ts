import { describe, expect, it } from 'vitest';
import {
  countNumberLeaves,
  describe as describeData,
  gmean,
  hmean,
  iqr,
  movingAverage,
  productNumberLeaves,
  ptp,
  quantileOfSorted,
  rankdata,
  sumNumberLeaves,
  weightedMean,
  zscore,
} from '../../../statistics/src/native.js';

describe('@danielsimonjr/mathts-statistics-kernels', () => {
  it('computes leaf reductions and descriptive statistics', () => {
    expect(sumNumberLeaves([1, 2, 3, 4])).toBe(10);
    expect(productNumberLeaves([1, 2, 3, 4])).toBe(24);
    expect(countNumberLeaves([1, 2, 3, 4])).toBe(4);
    expect(gmean([1, 4])).toBeCloseTo(2, 12);
    expect(hmean([1, 4])).toBeCloseTo(1.6, 12);
    expect(ptp([3, 1, 9, 4])).toBe(8);
    expect(iqr([1, 2, 3, 4, 5, 6, 7, 8])).toBeCloseTo(3.5, 12);
    expect(quantileOfSorted([1, 2, 3, 4], 0.5)).toBe(2.5);
    expect(rankdata([30, 10, 20])).toEqual([3, 1, 2]);
    expect(weightedMean([10, 20], [1, 3])).toBeCloseTo(17.5, 12);
    expect(movingAverage([1, 2, 3, 4], 2)).toEqual([1.5, 2.5, 3.5]);
    const z = zscore([2, 4, 6]);
    expect(z[0]).toBeCloseTo(-Math.sqrt(1.5), 12);
    expect(z[1]).toBe(0);
    expect(z[2]).toBeCloseTo(Math.sqrt(1.5), 12);
    const summary = describeData([1, 2, 3, 4, 5]);
    expect(summary.nobs).toBe(5);
    expect(summary.mean).toBe(3);
    expect(summary.min).toBe(1);
    expect(summary.max).toBe(5);
  });
});
