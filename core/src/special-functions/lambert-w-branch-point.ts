/**
 * Real Lambert W next to its branch point `x = -1/e`, where `W_0` and `W_-1` meet at -1.
 *
 * There `W` changes with the square root of `x + 1/e`, so an iteration on `w exp(w) = x` keeps only
 * half of the digits. The Puiseux series in `p = sqrt(2 e (x + 1/e))` keeps all of them when
 * `x + 1/e` is formed with 1/e as a sum of two doubles.
 *
 * These functions hold no module state: the source text of a worker kernel contains them.
 *
 * @packageDocumentation
 */

/**
 * Coefficients of `W_0(x) = sum c[n] p^n` (Corless et al. 1996, eq. 4.22). `-p` gives `W_-1`.
 * For `|p| < 0.2` the first omitted term is below 1e-18.
 */
export function lambertWBranchCoefficients(): number[] {
  return [
    -1, 1, -0.3333333333333333, 0.1527777777777778, -0.07962962962962963, 0.044502314814814814,
    -0.02598471487360376, 0.01563563253233392, -0.009616892024299432, 0.006014543252956118,
    -0.0038112980348919993, 0.0024408779911439826, -0.0015769303446867841, 0.0010262633205076071,
    -0.0006720616311561362, 0.0004424730618146209, -0.00029267722472962746, 0.00019438727605453933,
    -0.00012957426685274883, 8.665035805208128e-5,
  ];
}

/** `x + 1/e` without the rounding error of 1/e: the first sum is exact near the branch point. */
export function lambertWBranchDistance(x: number): number {
  return x + 0.36787944117144233 - 1.2428753672788363e-17;
}

/** Sum of the branch-point series: `W_0` for `p > 0`, `W_-1` for `p < 0`. */
export function lambertWBranchSeries(p: number): number {
  const c = lambertWBranchCoefficients();
  let w = 0;
  for (let n = c.length - 1; n >= 0; n--) w = w * p + c[n];
  return w;
}

/**
 * `W_0(x)` for `side = 1` and `W_-1(x)` for `side = -1` near `x = -1/e`.
 *
 * @returns NaN when `x` is too far from the branch point for the series.
 */
export function lambertWNearBranch(x: number, side: 1 | -1): number {
  const distance = lambertWBranchDistance(x);
  // The double next to -1/e lies 1.2e-17 below it.
  if (distance <= 0) return -1;
  const p = Math.sqrt(2 * Math.E * distance);
  return p < 0.2 ? lambertWBranchSeries(side * p) : NaN;
}
