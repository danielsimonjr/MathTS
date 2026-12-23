/**
 * Distribution functions of `scipy.special` (#1632): the one-sided Kolmogorov–Smirnov survival
 * function and its inverse (`smirnov`, `smirnovi`), Student's t solved for the degrees of freedom
 * (`stdtridf`) and the Tukey lambda distribution (`tklmbda`).
 *
 * @packageDocumentation
 */

import { betaincScalar, normalCDFScalar } from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { broadcastKernel, type BroadcastFunction } from '../broadcast-kernel.js';

/** Largest sample size: one evaluation of the survival function takes up to `n` terms. */
const MAX_SMIRNOV_SAMPLE = 100_000_000;

/** Largest sample size of the inverse, which evaluates the sum about 60 times. */
const MAX_SMIRNOVI_SAMPLE = 1_000_000;

/** `ln(1 + t) - t` without cancellation for small `t > -1`. */
function log1pMinus(t: number): number {
  if (Math.abs(t) > 0.1) return Math.log1p(t) - t;
  let sum = 0;
  let power = t;
  for (let k = 2; k < 40; k++) {
    power *= -t;
    const term = power / k;
    sum += term;
    if (Math.abs(term) <= 1e-17 * Math.abs(sum)) break;
  }
  return sum;
}

/** Stirling error `ln(k!) - ln(sqrt(2 pi k) (k/e)^k)` for an integer `k >= 1`. */
function stirlingError(k: number): number {
  if (k < 16) {
    let factorial = 1;
    for (let i = 2; i <= k; i++) factorial *= i;
    return Math.log(factorial) - 0.5 * Math.log(2 * Math.PI * k) - k * Math.log(k) + k;
  }
  const i2 = 1 / (k * k);
  return (1 / 12 - i2 * (1 / 360 - i2 * (1 / 1260 - i2 * (1 / 1680 - i2 / 1188)))) / k;
}

/**
 * Birnbaum–Tingey sum `d sum_j C(n, j) (d + j/n)^(j-1) (1 - d - j/n)^(n-j)` over `j <= n (1 - d)`.
 * All terms are positive. Each is `(d / p) b(j; n, p)` with the binomial probability `b` at
 * `p = d + j/n`, evaluated in Loader's form: `n p - j = n d` is known without cancellation.
 */
function smirnovScalar(n: number, d: number): number {
  if (!Number.isInteger(n) || n < 1 || Number.isNaN(d) || d < 0 || d > 1) return NaN;
  if (d === 0) return 1;
  if (d === 1) return 0;
  assertLoopOrder('smirnov', 'n', n, MAX_SMIRNOV_SAMPLE);
  const nd = n * d;
  const errorN = stirlingError(n);
  let sum = Math.exp(n * Math.log1p(-d));
  for (let j = 1; j < n; j++) {
    const rest = n - j;
    const nq = rest - nd;
    if (nq <= 0) break;
    // bd0(j, j + nd) + bd0(n-j, n-j-nd), with bd0(x, x + delta) = -x (ln(1 + delta/x) - delta/x).
    const deviance = -j * log1pMinus(nd / j) - rest * log1pMinus(-nd / rest);
    const logPmf = errorN - stirlingError(j) - stirlingError(rest) - deviance;
    sum += Math.exp(logPmf) * Math.sqrt(n / (2 * Math.PI * j * rest)) * (nd / (nd + j));
  }
  return Math.min(1, sum);
}

/** The point in `[lo, hi]` where the monotone predicate `below` changes from true to false. */
function bisect(lo: number, hi: number, below: (x: number) => boolean): number {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 1200; i++) {
    const mid = a + (b - a) / 2;
    if (mid <= a || mid >= b) break;
    if (below(mid)) a = mid;
    else b = mid;
  }
  return a + (b - a) / 2;
}

function smirnoviScalar(n: number, p: number): number {
  if (!Number.isInteger(n) || n < 1 || !(p >= 0 && p <= 1)) return NaN;
  if (p === 0) return 1;
  if (p === 1) return 0;
  assertLoopOrder('smirnovi', 'n', n, MAX_SMIRNOVI_SAMPLE);
  return bisect(0, 1, (d) => smirnovScalar(n, d) > p);
}

/** `P(0 < T <= t)` for Student's t with `df` degrees of freedom and `t > 0`. */
function studentHalfMass(df: number, t: number): number {
  const y = df / (df + t * t);
  const b = df / 2;
  if (y > 0.5) return betaincScalar(0.5, b, (t / (df + t * t)) * t) / 2;
  if (b > 1e-3 || y > 1e-3) return (1 - betaincScalar(b, 0.5, y)) / 2;
  // 1 - I_y(b, 1/2) without cancellation for small b and y:
  // I_y = y^b / (b B(b, 1/2)) (1 + b (y/(2(b+1)) + 3y^2/(8(b+2)) + ...)).
  const logBeta = b * (2 * Math.LN2 - b * ((Math.PI * Math.PI) / 6 - 2 * 1.2020569031595942 * b));
  const tail = b * y * (0.5 / (b + 1) + y * (0.375 / (b + 2) + (0.3125 * y) / (b + 3)));
  return -Math.expm1(b * Math.log(y) - logBeta + Math.log1p(tail)) / 2;
}

/** Limits of the search for the degrees of freedom (the upper one is the one SciPy uses). */
const MIN_DF = 1e-100;
const MAX_DF = 1e10;

function stdtridfScalar(p: number, t: number): number {
  if (!(p > 0 && p < 1) || Number.isNaN(t) || !Number.isFinite(t) || t === 0) return NaN;
  // By symmetry solve P(0 < T <= |t|) = |p - 1/2|, which increases with df from 0 to Phi(|t|) - 1/2.
  const target = t > 0 ? p - 0.5 : 0.5 - p;
  const size = Math.abs(t);
  if (!(target > 0) || target >= normalCDFScalar(size, 0, 1) - 0.5) return NaN;
  if (studentHalfMass(MAX_DF, size) < target) return NaN;
  const logDf = bisect(
    Math.log(MIN_DF),
    Math.log(MAX_DF),
    (u) => studentHalfMass(Math.exp(u), size) < target
  );
  return Math.exp(logDf);
}

/** Tukey lambda quantile `(p^lambda - (1-p)^lambda) / lambda` at `p = exp(u)`. */
function tukeyQuantile(u: number, lambda: number): number {
  const logUpper = Math.log1p(-Math.exp(u));
  if (lambda === 0) return u - logUpper;
  return (Math.expm1(lambda * u) - Math.expm1(lambda * logUpper)) / lambda;
}

function tklmbdaScalar(x: number, lambda: number): number {
  if (Number.isNaN(x) || !Number.isFinite(lambda)) return NaN;
  if (x > 0) return 1 - tklmbdaScalar(-x, lambda);
  if (x === 0) return 0.5;
  if (x === -Infinity || (lambda > 0 && x <= -1 / lambda)) return 0;
  // The lower half of the distribution, solved for u = ln p.
  const u = bisect(-745.2, -Math.LN2, (v) => tukeyQuantile(v, lambda) < x);
  return u <= -745.1 ? 0 : Math.exp(u);
}

/**
 * One-sided Kolmogorov–Smirnov survival function (`scipy.special.smirnov`): the probability that
 * the largest difference `max(F_n - F)` between the empirical and the true distribution function
 * of `n` samples exceeds `d`. The value is exact up to rounding for every `n` (the
 * Birnbaum–Tingey sum), not the large-sample limit.
 *
 * `d` outside `[0, 1]`, and `n` that is not a positive integer, give NaN. (SciPy truncates a
 * non-integer `n`.) Each argument may be a flat vector.
 *
 * @param n - Number of samples, a positive integer
 * @param d - Deviation, `0 <= d <= 1`
 * @returns `P(D_n^+ >= d)`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 * @throws RangeError if `n` is above 100,000,000
 *
 * @example
 * smirnov(3, 0.3) // 0.493
 */
export const smirnov: BroadcastFunction<[n: number, d: number]> = /* @__PURE__ */ broadcastKernel(
  'smirnov',
  smirnovScalar
);

/**
 * Inverse of {@link smirnov} in the deviation (`scipy.special.smirnovi`): the `d` with
 * `smirnov(n, d) = p`.
 *
 * `p` outside `[0, 1]`, and `n` that is not a positive integer, give NaN. Each argument may be a
 * flat vector.
 *
 * @param n - Number of samples, a positive integer
 * @param p - Probability, `0 <= p <= 1`
 * @returns The deviation `d` in `[0, 1]`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 * @throws RangeError if `n` is above 1,000,000
 *
 * @example
 * smirnovi(1, 0.7) // 0.3 up to rounding
 */
export const smirnovi: BroadcastFunction<[n: number, p: number]> = /* @__PURE__ */ broadcastKernel(
  'smirnovi',
  smirnoviScalar
);

/**
 * Degrees of freedom of Student's t distribution from a probability (`scipy.special.stdtridf`):
 * the `df` with `P(T <= t) = p`.
 *
 * A solution exists only when `p` lies strictly between 1/2 and `Phi(t)`, the normal limit, and
 * then it is unique. The result is NaN when there is no solution (SciPy returns the end of its
 * search interval there), when `t = 0` or when the solution is above 1e10. Each argument may be a
 * flat vector.
 *
 * @param p - Probability
 * @param t - Upper limit of the integral
 * @returns The degrees of freedom
 * @throws TypeError if an argument is not a number or a flat numeric vector
 *
 * @example
 * stdtridf(0.75, 1) // 1 up to rounding
 */
export const stdtridf: BroadcastFunction<[p: number, t: number]> = /* @__PURE__ */ broadcastKernel(
  'stdtridf',
  stdtridfScalar
);

/**
 * Cumulative distribution function of the Tukey lambda distribution (`scipy.special.tklmbda`),
 * the inverse of the quantile function `Q(p) = (p^lambda - (1 - p)^lambda) / lambda`
 * (`ln(p / (1 - p))` for `lambda = 0`).
 *
 * For `lambda > 0` the support is `[-1/lambda, 1/lambda]`. Each argument may be a flat vector.
 *
 * @param x - Real value
 * @param lambda - Finite shape parameter
 * @returns `P(X <= x)`
 * @throws TypeError if an argument is not a number or a flat numeric vector
 *
 * @example
 * tklmbda(0.3, 2) // 0.8
 */
export const tklmbda: BroadcastFunction<[x: number, lambda: number]> =
  /* @__PURE__ */ broadcastKernel('tklmbda', tklmbdaScalar);
