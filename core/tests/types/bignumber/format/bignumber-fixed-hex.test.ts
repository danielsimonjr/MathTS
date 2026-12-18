import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

// Half-up rounding on the exact rational, after scaling by a power of 16.
it.each([
  ['255', 1, '0x100'],
  ['1.96875', 2, '0x2'],
  ['-1.96875', 2, '-0x2'],
  ['0.1', 3, '0x0.19a'],
  ['0.00390625', 1, '0x0.01'],
  ['0', 8, '0x0'],
])('formats %s with %d fixed hexadecimal significant digits', (text, precision, expected) => {
  expect(BigNumber.from(text).toFixedHexadecimal(precision)).toBe(expected);
});
