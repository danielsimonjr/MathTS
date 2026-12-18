import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('truncates the quotient before rounding its significant digits', () => {
  const five = BigNumber.from(5);
  const config = BigNumber.config();
  expect(BigNumber.from('499.9').divideToInteger(five, 1).toString()).toBe('100');
  expect(BigNumber.from('-37.9').divideToInteger(five, 2).toString()).toBe('-7');
  expect(BigNumber.from('49.9').divideToInteger(five, 1).toString()).toBe('9');
  expect(BigNumber.config()).toEqual(config);
});

it('provides a nonnegative Euclidean remainder alongside the signed native mod', () => {
  const dividend = BigNumber.from('-7.154');
  const divisor = BigNumber.from('-3');
  const config = BigNumber.config();

  expect(dividend.mod(divisor).toString()).toBe('-1.154');
  expect(dividend.euclideanMod(divisor, 3, 'halfUp').toString()).toBe('1.85');
  expect(dividend.euclideanMod(BigNumber.from(0)).isNaN()).toBe(true);
  expect(BigNumber.config()).toEqual(config);
});
