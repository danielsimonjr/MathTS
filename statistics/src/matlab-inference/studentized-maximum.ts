/**
 * Joint distribution functions behind the simultaneous comparisons of `multcompare`: the
 * studentized range (Tukey) and the largest of several t statistics against one control (Dunnett).
 *
 * Both are the average over `s = sqrt(chi^2_df / df)` of a probability of normal variables, which
 * is a one-dimensional integral over a common variable. The integrands are analytic with Gaussian
 * decay, so the trapezoidal rule converges exponentially; the step is halved until 1e-12. (`studentizedRangeCDF` has a fixed Simpson rule with an error of about 1e-6.)
 *
 * @packageDocumentation
 */
import {
  averageOverScale,
  integrateDecaying,
} from '../families/multivariate-families/scale-average.js';
import { normalSfStd } from '../families/family-core/tail-math.js';

const LOG_SQRT_2PI = 0.9189385332046727;
const phi = (z: number): number => Math.exp(-0.5 * z * z - LOG_SQRT_2PI);

/** Upper tail `P(Q > q)` of the studentized range of `k` means with `df` degrees of freedom. */
export function studentizedRangeUpper(q: number, k: number, df: number): number {
  if (Number.isNaN(q)) return NaN;
  if (q <= 0) return 1;
  // 1 - P(range <= w) = integral of k phi(z) (1 - P(...)) keeps small tails: z is the smallest
  // value, the other k - 1 are above it, and at least one of them is beyond z + w.
  const upper = (w: number): number =>
    integrateDecaying(
      (z) => {
        const above = normalSfStd(z);
        if (above === 0) return 0;
        const beyond = Math.min(1, normalSfStd(z + w) / above);
        return -k * phi(z) * Math.pow(above, k - 1) * Math.expm1((k - 1) * Math.log1p(-beyond));
      },
      -9 - w / 2,
      9,
      0.5
    );
  return Math.min(
    1,
    Math.max(
      0,
      averageOverScale((s) => upper(q * s), df)
    )
  );
}

/**
 * Upper tail `P(max |T_i| > c)` of the comparisons of several means with one control. `lambda[i]`
 * is `sqrt(n_i / (n_i + n_control))`, so that `T_i` and `T_j` have the correlation
 * `lambda[i] lambda[j]`.
 */
export function dunnettUpper(c: number, lambda: readonly number[], df: number): number {
  if (Number.isNaN(c)) return NaN;
  if (c <= 0) return 1;
  const rest = lambda.map((l) => Math.sqrt(1 - l * l));
  const upper = (w: number): number =>
    integrateDecaying(
      (z) => {
        // 1 - product of the inside probabilities, without cancellation.
        let logInside = 0;
        for (let i = 0; i < lambda.length; i++) {
          const a = (w - lambda[i] * z) / rest[i];
          const b = (-w - lambda[i] * z) / rest[i];
          logInside += Math.log1p(-Math.min(1, normalSfStd(a) + normalSfStd(-b)));
        }
        return -phi(z) * Math.expm1(logInside);
      },
      -9,
      9,
      0.5
    );
  return Math.min(
    1,
    Math.max(
      0,
      averageOverScale((s) => upper(c * s), df)
    )
  );
}

/** Solve `tail(c) = alpha` for a decreasing function with `tail(0) = 1`. */
export function criticalPoint(tail: (c: number) => number, alpha: number): number {
  let lo = 0;
  let hi = 2;
  while (tail(hi) > alpha) {
    lo = hi;
    hi *= 1.6;
    if (hi > 1e12) return Infinity;
  }
  // Regula falsi in the log of the tail (Illinois), with a bisection fallback.
  const f = (c: number): number => Math.log(tail(c) / alpha);
  let flo = f(lo === 0 ? Number.MIN_VALUE : lo);
  let fhi = f(hi);
  let side = 0;
  for (let i = 0; i < 100 && hi - lo > 1e-13 * hi; i++) {
    let c = (lo * fhi - hi * flo) / (fhi - flo);
    if (!(c > lo && c < hi)) c = (lo + hi) / 2;
    const fc = f(c);
    if (fc === 0) return c;
    if (fc > 0) {
      lo = c;
      flo = fc;
      if (side === 1) fhi /= 2;
      side = 1;
    } else {
      hi = c;
      fhi = fc;
      if (side === -1) flo /= 2;
      side = -1;
    }
  }
  return (lo + hi) / 2;
}
