import { isInteger } from '../../numeric/number.js';

/** Return true if `x` is a finite integer. */
export function isIntegerNumber(x: number): boolean {
  return isInteger(x);
}

/** Return true if `x < 0`. */
export function isNegativeNumber(x: number): boolean {
  return x < 0;
}

/** Return true if `x > 0`. */
export function isPositiveNumber(x: number): boolean {
  return x > 0;
}

/** Return true if `x === 0`. */
export function isZeroNumber(x: number): boolean {
  return x === 0;
}

/** Return true if `x` is NaN (`Number.isNaN`). */
export function isNaNNumber(x: number): boolean {
  return Number.isNaN(x);
}
