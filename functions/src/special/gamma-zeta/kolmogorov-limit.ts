/**
 * The limit distribution of the two-sided Kolmogorov-Smirnov statistic
 * (`scipy.special` `kolmogorov`, `kolmogi`).
 *
 * `K(y) = 2 Σ_{j≥1} (-1)^(j-1) exp(-2 j² y²)` is the survival function. Jacobi's transformation
 * of the theta function gives `1 - K(y) = (√(2π)/y) Σ_{j≥1} exp(-(2j-1)² π²/(8y²))`, which
 * converges fast for a small `y`.
 *
 * @packageDocumentation
 */

import { mapReal, type RealInput, type RealResult } from '../elementwise-args.js';

/** Both series need at most four terms on their side of this point. */
const SERIES_SPLIT = 0.82;

/** The distribution function `1 - K(y)` and its derivative, for `0 < y <= SERIES_SPLIT`. */
function lowerSeries(y: number): [number, number] {
  const w = Math.sqrt(2 * Math.PI) / y;
  const c = (Math.PI * Math.PI) / (8 * y * y);
  let sum = 0;
  let slope = 0;
  for (let j = 1; j <= 11; j += 2) {
    const term = Math.exp(-j * j * c);
    sum += term;
    slope += term * (2 * j * j * c - 1);
  }
  return [w * sum, (w / y) * slope];
}

/** The survival function `K(y)` and `-K'(y)`, for `y >= SERIES_SPLIT`. */
function upperSeries(y: number): [number, number] {
  let sum = 0;
  let slope = 0;
  for (let j = 1; j <= 8; j++) {
    const term = (j % 2 === 1 ? 2 : -2) * Math.exp(-2 * j * j * y * y);
    sum += term;
    slope += 4 * j * j * y * term;
  }
  return [sum, slope];
}

/** The survival function `K(y)` for a scalar. */
function kolmogorovScalar(y: number): number {
  if (Number.isNaN(y)) return NaN;
  if (y <= 0) return 1;
  if (y < SERIES_SPLIT) return 1 - lowerSeries(y)[0];
  return upperSeries(y)[0];
}

/** The inverse of `K` for a scalar. */
function kolmogiScalar(p: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 1) return 0;
  if (p === 0) return Infinity;
  const split = kolmogorovScalar(SERIES_SPLIT);
  const upper = p <= split;
  const target = upper ? p : 1 - p;
  // The first term of the series that holds at the solution gives the start.
  let lo: number;
  let hi: number;
  let y: number;
  if (upper) {
    lo = SERIES_SPLIT;
    hi = 20;
    y = Math.max(lo, Math.sqrt(-0.5 * Math.log(p / 2)));
  } else {
    lo = 0;
    hi = SERIES_SPLIT;
    y = 0.5;
    for (let i = 0; i < 20; i++) {
      y = Math.PI / Math.sqrt(-8 * Math.log((target * y) / Math.sqrt(2 * Math.PI)));
    }
    y = Math.min(y, hi);
  }
  for (let i = 0; i < 100; i++) {
    const [value, slope] = upper ? upperSeries(y) : lowerSeries(y);
    // The value falls with y in the upper series and rises in the lower one.
    if (value > target === upper) lo = y;
    else hi = y;
    // Newton on ln(value): both tails are close to exponential.
    const step = (Math.log(value / target) * value) / slope;
    let next = upper ? y + step : y - step;
    if (!(next >= lo && next <= hi)) next = 0.5 * (lo + hi);
    if (Math.abs(next - y) <= 2.3e-16 * y) return next;
    y = next;
  }
  return y;
}

/**
 * Survival function of the Kolmogorov limit distribution (`scipy.special.kolmogorov`): the
 * probability that `√n D_n` is above `y` for a large sample size `n`.
 *
 * @param y - Argument, or an array of them (1 for `y <= 0`)
 * @returns `K(y)` in the shape of `y`
 * @example
 * kolmogorov(1) // 0.26999967167735456
 */
export function kolmogorov<T extends RealInput>(y: T): RealResult<T> {
  return mapReal('kolmogorov', y, kolmogorovScalar);
}

/**
 * Inverse of {@link kolmogorov} (`scipy.special.kolmogi`): the `y` with `kolmogorov(y) = p`.
 *
 * @param p - Survival probability in `[0, 1]`, or an array of them
 * @returns `y` in the shape of `p`; NaN outside `[0, 1]`
 * @example
 * kolmogi(0.5) // 0.8275735551899077
 */
export function kolmogi<T extends RealInput>(p: T): RealResult<T> {
  return mapReal('kolmogi', p, kolmogiScalar);
}
