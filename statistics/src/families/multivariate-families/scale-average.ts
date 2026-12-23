/**
 * Averages over the common denominator of joint Student t variables.
 *
 * @packageDocumentation
 */
import { _lgamma } from '@danielsimonjr/mathts-core/special';

/** Largest number of times that {@link integrateDecaying} halves the step. */
const MAX_HALVINGS = 12;

/**
 * Trapezoidal rule on `[lo, hi]` for an analytic function that decays to 0 at both ends, where it
 * converges exponentially. The step is halved until the relative change is below 1e-10; the error
 * is then near the rounding error.
 */
export function integrateDecaying(
  f: (x: number) => number,
  lo: number,
  hi: number,
  step: number
): number {
  let count = Math.ceil((hi - lo) / step);
  let h = (hi - lo) / count;
  let sum = (f(lo) + f(hi)) / 2;
  for (let i = 1; i < count; i++) sum += f(lo + i * h);
  for (let level = 0; level < MAX_HALVINGS; level++) {
    let middle = 0;
    for (let i = 0; i < count; i++) middle += f(lo + (i + 0.5) * h);
    const change = Math.abs(middle - sum);
    sum += middle;
    count *= 2;
    h /= 2;
    // The error after halving is far below the change.
    if (!(change > 1e-10 * Math.abs(sum) + 1e-300)) return sum * h;
  }
  throw new RangeError('the integral of the joint distribution did not converge');
}

/**
 * Average of `value(s)` over `s = sqrt(chi^2_df / df)`: a probability of Student t variables with a
 * common denominator, from the normal probability `value(s)` for the denominator `s`.
 */
export function averageOverScale(value: (s: number) => number, df: number): number {
  if (df === Infinity) return value(1);
  const logC = Math.LN2 + (df / 2) * Math.log(df / 2) - _lgamma(df / 2);
  // u = ln s has the log density logC + df (u - exp(2u)/2).
  const density = (u: number): number => Math.exp(logC + df * (u - Math.exp(2 * u) / 2));
  const end = (side: -1 | 1): number => {
    const inside = (r: number): boolean => side * r - Math.exp(2 * side * r) / 2 + 0.5 > -38 / df;
    let r = 1 / Math.sqrt(df);
    while (inside(r)) r *= 1.25;
    return side * r;
  };
  const weighted = (u: number): number => {
    const weight = density(u);
    return weight === 0 ? 0 : weight * value(Math.exp(u));
  };
  return integrateDecaying(weighted, end(-1), end(1), Math.min(0.5, 0.7 / Math.sqrt(df)));
}
