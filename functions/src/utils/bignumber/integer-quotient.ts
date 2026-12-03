import { BigNumber } from '@danielsimonjr/mathts-core';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';
import { runWithBigNumberConfig } from '../../config-api.js';

/** Truncate a decimal quotient before rounding its integer digits in the requested mode. */
export function roundedIntegerQuotient(
  left: BigNumber,
  right: BigNumber,
  precision: number,
  roundingCode: number
): BigNumber {
  if (roundingCode === 4) return BigNumber.prototype.divideToInteger.call(left, right, precision);

  const rounding = decimalRoundingFromCode(roundingCode);
  const integer = runWithBigNumberConfig(precision + 1, 1, () =>
    BigNumber.prototype.divide.call(left, right).trunc()
  );
  const guardPlace = integer.e - precision;
  if (rounding === 'down' || !integer.isFinite() || guardPlace <= 0) {
    return integer.roundToPrecision(precision, rounding);
  }

  // The quotient has one guard digit. A remainder below it affects rounding only if
  // it contains at least one whole quotient unit. Shift the divisor to find that
  // remainder without building an integer with the full number of quotient digits.
  const magnitude = right.abs();
  const unit = BigNumber.parse(`1e${guardPlace}`);
  const shifted = magnitude.multiplyAtPrecision(unit, magnitude.significantDigits());
  const residue = BigNumber.prototype.mod.call(left, shifted).abs();
  if (residue.lt(magnitude)) return integer.roundToPrecision(precision, rounding);

  const sticky = BigNumber.parse(`${integer.isNegative() ? '-' : ''}1e${guardPlace - 1}`);
  const withSticky = runWithBigNumberConfig(precision + 2, 1, () => integer.add(sticky));
  return withSticky.roundToPrecision(precision, rounding);
}
