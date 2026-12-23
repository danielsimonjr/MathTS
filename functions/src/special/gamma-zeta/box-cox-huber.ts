/**
 * Inverse Box-Cox transforms and the Huber function (`scipy.special` `inv_boxcox`,
 * `inv_boxcox1p`, `huber`).
 *
 * @packageDocumentation
 */

import { mapReal, realArgument, type RealInput, type RealResult } from '../elementwise-args.js';

/** `log(y lmbda + 1) / lmbda`, with the limit `y` at `lmbda` = 0: the exponent of both inverses. */
function boxCoxExponent(y: number, lmbda: number): number {
  return lmbda === 0 ? y : Math.log1p(lmbda * y) / lmbda;
}

/**
 * Inverse of the Box-Cox transform `y = (x^lmbda - 1)/lmbda`, `y = ln x` for `lmbda` = 0
 * (`scipy.special.inv_boxcox`).
 *
 * @param y - Transformed value, or an array of them
 * @param lmbda - Power parameter
 * @returns `x = (1 + lmbda y)^(1/lmbda)`; NaN where `1 + lmbda y < 0`
 * @example
 * invBoxcox(1.5, 2) // 2
 */
export function invBoxcox<T extends RealInput>(y: T, lmbda: number): RealResult<T> {
  const power = realArgument('invBoxcox', 'lmbda', lmbda);
  return mapReal('invBoxcox', y, (v) => Math.exp(boxCoxExponent(v, power)));
}

/**
 * Inverse of the Box-Cox transform of `1 + x`, `y = ((1 + x)^lmbda - 1)/lmbda`
 * (`scipy.special.inv_boxcox1p`). A small `x` keeps its relative precision.
 *
 * @param y - Transformed value, or an array of them
 * @param lmbda - Power parameter
 * @returns `x = (1 + lmbda y)^(1/lmbda) - 1`; NaN where `1 + lmbda y < 0`
 * @example
 * invBoxcox1p(1.5, 2) // 1
 */
export function invBoxcox1p<T extends RealInput>(y: T, lmbda: number): RealResult<T> {
  const power = realArgument('invBoxcox1p', 'lmbda', lmbda);
  return mapReal('invBoxcox1p', y, (v) => {
    // lmbda * y can round to 0 while y does not; the result is then y itself.
    if (Math.abs(power * v) < 1e-154 && v !== 0 && Number.isFinite(v)) return Math.expm1(v);
    return Math.expm1(boxCoxExponent(v, power));
  });
}

/**
 * Huber function (`scipy.special.huber`): `r²/2` for `|r| <= delta`, `delta (|r| - delta/2)`
 * above, and `Infinity` for a negative `delta`.
 *
 * This is the plain function; `huberLoss` builds a loss descriptor for the scalar optimizers.
 *
 * @param delta - Point where the quadratic part changes to the linear part
 * @param r - Residual, or an array of them
 * @returns The value in the shape of `r`
 * @example
 * huber(1, 3) // 2.5
 */
export function huber<T extends RealInput>(delta: number, r: T): RealResult<T> {
  const d = realArgument('huber', 'delta', delta);
  return mapReal('huber', r, (v) => {
    if (Number.isNaN(d) || Number.isNaN(v)) return NaN;
    if (d < 0) return Infinity;
    const a = Math.abs(v);
    return a <= d ? 0.5 * v * v : d * (a - 0.5 * d);
  });
}
