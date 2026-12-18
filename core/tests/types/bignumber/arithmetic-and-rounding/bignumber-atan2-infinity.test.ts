import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it.each([
  [Infinity, Infinity, Math.PI / 4],
  [Infinity, -Infinity, (3 * Math.PI) / 4],
  [-Infinity, Infinity, -Math.PI / 4],
  [-Infinity, -Infinity, (-3 * Math.PI) / 4],
  [1, -Infinity, Math.PI],
  [-1, -Infinity, -Math.PI],
  [-1, Infinity, 0],
  [Infinity, -1, Math.PI / 2],
])('returns the limiting angle of atan2(%s, %s)', (y, x, expected) => {
  const result = BigNumber.atan2(BigNumber.from(y), BigNumber.from(x));
  expect(result.toNumber()).toBeCloseTo(expected, 15);
});
