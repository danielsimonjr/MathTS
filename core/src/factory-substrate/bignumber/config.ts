import { BigNumber, decimalRoundingFromCode } from '../../types/bignumber.js';

/** Run synchronous BigNumber operations with local precision and a numeric decimal rounding code. */
export function runWithBigNumberConfig<T>(precision: number, code: number, fn: () => T): T {
  const rounding = decimalRoundingFromCode(code);
  if (precision === BigNumber.precision && rounding === BigNumber.roundingMode) return fn();

  const previous = { precision: BigNumber.precision, rounding: BigNumber.roundingMode };
  BigNumber.config({ precision, rounding });
  try {
    return fn();
  } finally {
    BigNumber.config(previous);
  }
}
