import { BigNumber } from '@danielsimonjr/mathts-core';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';

/** Report exhausted constant digits in the decimal API. */
export function precisionLimit(): never {
  throw new Error('[DecimalError] Precision limit exceeded');
}

/** Isolate intermediate rounding and restore the caller's context even on an error. */
export function guarded(
  precision: number,
  rounding: number,
  evaluate: () => BigNumber,
  extra = 32
): string {
  const saved = BigNumber.config();
  try {
    BigNumber.config({
      precision: precision + extra,
      rounding: 'halfEven',
      minExponent: -9e15,
      maxExponent: 9e15,
    });
    return evaluate().roundToPrecision(precision, decimalRoundingFromCode(rounding)).toString();
  } finally {
    BigNumber.config(saved);
  }
}
