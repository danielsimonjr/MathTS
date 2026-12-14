import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('converts binary fractions to exact decimal coefficients', () => {
  expect(BigNumber.fromBinaryFraction(3n, 2).toFixed()).toBe('0.75');
  expect(BigNumber.fromBinaryFraction(-24n, 4).toFixed()).toBe('-1.5');
  expect(BigNumber.fromBinaryFraction(-7n, -5).toFixed()).toBe('-224');
  expect(BigNumber.fromBinaryFraction(0n, 100_000).isZero()).toBe(true);
  expect(() => BigNumber.fromBinaryFraction(1n, 1.5)).toThrow(RangeError);
});
