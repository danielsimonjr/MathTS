import { expect, it } from 'vitest';
import { BigNumber } from '../../../../src/types/bignumber/bignumber.js';

it('aligns exact coefficient words to the decimal point without expanding the exponent', () => {
  expect(BigNumber.from('-12345.6789').coefficientWords(3)).toEqual([12, 345, 678, 900]);
  expect(BigNumber.from('0.001234').coefficientWords(3)).toEqual([1, 234]);
  expect(BigNumber.from('1e3000').coefficientWords(3)).toEqual([1]);
  expect(BigNumber.from(0).coefficientWords(7)).toEqual([0]);
  expect(BigNumber.from(Infinity).coefficientWords(7)).toBeNull();
  expect(BigNumber.from(NaN).coefficientWords(7)).toBeNull();
  expect(() => BigNumber.from(1).coefficientWords(16)).toThrow(RangeError);
});
