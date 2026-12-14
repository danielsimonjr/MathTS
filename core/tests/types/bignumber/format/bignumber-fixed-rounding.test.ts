import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('keeps the sign of a negative input rounded to fixed-point zero', () => {
  expect(BigNumber.from('-0.001').toFixed(1)).toBe('-0.0');
  expect(BigNumber.from('-0.001').toFixed(1, 0)).toBe('-0.1');
  expect(BigNumber.from('0').toFixed(1)).toBe('0.0');
  expect(BigNumber.from('2.5').toFixed(0, 6)).toBe('2');
  expect(() => BigNumber.from('2.5').toFixed(0, 9)).toThrow('[DecimalError] Invalid argument: 9');
});
