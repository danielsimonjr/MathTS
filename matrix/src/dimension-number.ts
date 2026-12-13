import { isBigNumber, isFraction, type BigNumber, type Fraction } from '@danielsimonjr/mathts-core';
/** Read an exact dimension without allowing a fractional value to round to an integer. */
export function dimensionNumber(value: number | bigint | BigNumber | Fraction): number {
  let n: number;
  if (typeof value === 'bigint') n = Number(value);
  else if (isBigNumber(value)) {
    if (!value.isInteger()) throw new TypeError('Invalid size for dimension: ' + String(value));
    n = value.toNumber();
  } else if (isFraction(value)) {
    if (value.denominator !== 1n)
      throw new TypeError('Invalid size for dimension: ' + String(value));
    n = Number(value.numerator);
  } else return value;
  if (!Number.isSafeInteger(n)) throw new RangeError('Dimension exceeds safe integer range');
  return n;
}
