import { describe, expect, it } from 'vitest';
import {
  studentizedRangeCDF,
  studentizedRangeQuantile,
} from '../../../../src/statistics/inference/hypothesis-tests.js';

describe('two-group studentized range with finite degrees of freedom', () => {
  it('matches the absolute Cauchy distribution for one degree of freedom', () => {
    for (const q of [0.001, 1, 2, 100, 10000]) {
      expect(studentizedRangeCDF(q, 2, 1)).toBeCloseTo(
        (2 / Math.PI) * Math.atan(q / Math.SQRT2),
        11
      );
    }
    expect(studentizedRangeQuantile(0.999, 2, 1)).toBeCloseTo(
      Math.SQRT2 * Math.tan((0.999 * Math.PI) / 2),
      7
    );
  });

  it('matches the closed form for two degrees of freedom', () => {
    for (const q of [0.1, 2, 8, 100]) {
      expect(studentizedRangeCDF(q, 2, 2)).toBeCloseTo(q / Math.hypot(2, q), 12);
    }
    expect(studentizedRangeCDF(Infinity, 2, 2)).toBe(1);
    expect(studentizedRangeQuantile(0.95, 2, 2)).toBeCloseTo(1.9 / Math.sqrt(1 - 0.95 ** 2), 11);
  });
});
