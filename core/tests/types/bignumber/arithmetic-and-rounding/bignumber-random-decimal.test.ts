import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('preserves all sampled digits on the decimal grid', () => {
  const draws = [0.12345675, 0.76543215, 0.99999995];
  let index = 0;
  const value = BigNumber.randomDecimal(20, () => draws[index++]);
  expect(value.toFixed()).toBe('0.12345677654321999999');
  expect(index).toBe(3);
  expect(BigNumber.randomDecimal(20, () => 0).isZero()).toBe(true);
  expect(BigNumber.randomDecimal(8, () => 0.99999999).toFixed()).toBe('0.99999999');
  expect(() => BigNumber.randomDecimal(0)).toThrow(RangeError);
});
