import { expect, it } from 'vitest';
import { RankedMax, RankedMin } from '../../src/index.js';

it('handles repeated values and negative ranks without mutating typed input', () => {
  const values = Float64Array.of(4, 1, 4, 2);
  expect(RankedMax(values, 2)).toBe(4);
  expect(RankedMin(values, -2)).toBe(4);
  expect(RankedMax(values, -2)).toBe(2);
  expect(RankedMin(values, 2)).toBe(2);
  expect(Array.from(values)).toEqual([4, 1, 4, 2]);
  expect(() => RankedMin(values, 0)).toThrow(RangeError);
  expect(() => RankedMax(values, 5)).toThrow(RangeError);
});
