import {
  _lgamma,
  betaincClosedScalar,
  erfcScalar,
  logBetaTail,
  logGammaTailLargeShape,
} from '@danielsimonjr/mathts-core/special';
import { erfcxReal as erfcx } from '../../probability-laws/erfcx-real.js';
import { type ContinuousTails, _normalQuantileStd, invertContinuousQuantile } from '../scalars.js';
import { type f64 } from '../types.js';

const SQRT_HALF_PI = Math.sqrt(Math.PI / 2);
const LOG_2PI = Math.log(2 * Math.PI);
const MAX_BRACKET_STEPS = 4096;
const MAX_BISECTION_STEPS = 4096;

/**
 * Compute `ln(1 - exp(-a))` accurately for `a >= 0` (Maechler 2012).
 *
 * Avoids catastrophic cancellation both for tiny `a` (via `expm1`) and for large `a` (via `log1p`).
 */
export function log1mexp(a: f64): f64 {
  if (Number.isNaN(a) || a < 0) return NaN;
  if (a === 0) return -Infinity;
  if (a === Infinity) return 0;
  return a < Math.LN2 ? Math.log(-Math.expm1(-a)) : Math.log1p(-Math.exp(-a));
}

/**
 * Compute `ln(exp(a) + exp(b))` without overflow or underflow.
 */
export function logSumExp2(a: f64, b: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  if (a === -Infinity) return b;
  if (b === -Infinity) return a;
  if (a === Infinity || b === Infinity) return Infinity;
  const hi = a >= b ? a : b;
  return hi + Math.log1p(Math.exp(-Math.abs(a - b)));
}

/**
 * Compute `ln(sum_i exp(values[i]))` without overflow or underflow.
 */
export function logSumExpArray(values: readonly f64[]): f64 {
  if (values.length === 0) return -Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (Number.isNaN(v)) return NaN;
    if (v > maxVal) maxVal = v;
  }
  if (maxVal === -Infinity) return -Infinity;
  if (maxVal === Infinity) return Infinity;
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += Math.exp(values[i] - maxVal);
  }
  return maxVal + Math.log(sum);
}

/**
 * Standard normal survival function `1 - Phi(z) = 0.5 * erfc(z / sqrt(2))`.
 * Directly accurate in the far right tail where `1 - cdf(z)` rounds to 0.
 */
export function normalSfStd(z: f64): f64 {
  if (Number.isNaN(z)) return NaN;
  return 0.5 * erfcScalar(z / Math.SQRT2);
}

/**
 * Log standard normal CDF `ln Phi(z)`, accurate in both tails without underflow.
 */
export function normalLogCdfStd(z: f64): f64 {
  if (Number.isNaN(z)) return NaN;
  if (z === Infinity) return 0;
  if (z === -Infinity) return -Infinity;
  if (z >= 0) {
    return Math.log1p(-0.5 * erfcScalar(z / Math.SQRT2));
  }
  const scaled = erfcx(-z / Math.SQRT2);
  return -Math.LN2 - 0.5 * z * z + Math.log(scaled);
}

/**
 * Log standard normal survival function `ln(1 - Phi(z))`, accurate in both tails without underflow.
 */
export function normalLogSfStd(z: f64): f64 {
  return normalLogCdfStd(-z);
}

/**
 * Inverse of `normalLogCdfStd`: returns `z` such that `ln Phi(z) = logp` for `logp <= 0`.
 * Works even deep in the tail (e.g. `logp = -1e6`) where `exp(logp)` underflows to 0.
 */
export function normalIlogcdfStd(logp: f64): f64 {
  if (Number.isNaN(logp) || logp > 0) return NaN;
  if (logp === 0) return Infinity;
  if (logp === -Infinity) return -Infinity;
  if (logp === -Math.LN2) return 0;
  if (logp > -Math.LN2) {
    return -normalIlogcdfStd(log1mexp(-logp));
  }
  // Here logp < -ln(2), so z < 0. Solve g(x) = ln Phi(-x) - logp = 0 for x = -z > 0.
  let x: f64;
  if (logp >= -35) {
    x = -_normalQuantileStd(Math.exp(logp));
  } else {
    const t = -2 * logp - LOG_2PI;
    const inner = t - Math.log(t);
    x = Math.sqrt(inner > 0 ? inner : t);
  }
  for (let iter = 0; iter < 50; iter++) {
    const scaled = erfcx(x / Math.SQRT2);
    const g = -Math.LN2 - 0.5 * x * x + Math.log(scaled) - logp;
    // g'(x) = -sqrt(2 / pi) / erfcx(x / sqrt(2))
    const step = g * SQRT_HALF_PI * scaled;
    const next = x + step;
    if (!Number.isFinite(next) || next <= 0) {
      x = Math.max(1e-15, x * 0.5);
      continue;
    }
    x = next;
    if (Math.abs(step) <= 1e-15 * Math.max(1, x)) break;
  }
  return -x;
}

/**
 * Inverse of `normalLogSfStd`: returns `z` such that `ln(1 - Phi(z)) = logq` for `logq <= 0`.
 */
export function normalIlogccdfStd(logq: f64): f64 {
  return -normalIlogcdfStd(logq);
}

/**
 * Standard normal quantile `Phi^{-1}(p)`, accurate across `(0, 1)` including extreme tails
 * (`p < 1e-15` or `1 - p < 1e-15`) without intermediate overflow.
 */
export function normalQuantileStdAccurate(p: f64): f64 {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;
  if (p < 1e-15) return normalIlogcdfStd(Math.log(p));
  if (p > 1 - 1e-15) return -normalIlogcdfStd(Math.log1p(-p));
  return _normalQuantileStd(p);
}

/**
 * Standard normal inverse survival function `Phi^{-1}(1 - q)`, computed directly from `q`.
 */
export function normalIsfStd(q: f64): f64 {
  if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
  if (q === 0) return Infinity;
  if (q === 1) return -Infinity;
  return -normalQuantileStdAccurate(q);
}

/**
 * Limit on the terms of a series or continued fraction for the shape `a`: near the median the number
 * of terms grows as `sqrt(a)`, so a fixed limit stops too early for a large shape.
 */
const termLimit = (a: f64): number => 500 + 20 * Math.sqrt(a);

/**
 * Lentz continued-fraction factor `f` of `Q(a, x) = f * exp(-x + a*ln(x) - lgamma(a))`
 * for `x >= a + 1`, keeping the exponent separated so `logGammaincpScalar` never underflows.
 */
function upperGammaCfFactor(a: f64, x: f64): f64 {
  const TINY = 1e-30;
  const b0 = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b0;
  let f = d;
  const terms = termLimit(a);
  for (let n = 1; n < terms; n++) {
    const an = n * (a - n);
    const bn = x + 2 * n + 1 - a;
    d = bn + an * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = bn + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return f;
}

/**
 * Logarithm of the regularized lower incomplete gamma `ln P(a, x)`, without tail underflow.
 */
export function logGammaincScalar(a: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(x) || a <= 0 || x < 0) return NaN;
  if (x === 0) return -Infinity;
  if (x === Infinity) return 0;
  if (a >= 100) return logGammaTailLargeShape(a, x, false);
  if (x < a + 1) {
    let sum = 1 / a;
    let term = 1 / a;
    const terms = termLimit(a);
    for (let n = 1; n < terms; n++) {
      term *= x / (a + n);
      sum += term;
      if (Math.abs(term) <= Math.abs(sum) * 1e-16) break;
    }
    return -x + a * Math.log(x) - _lgamma(a) + Math.log(sum);
  }
  return log1mexp(-logGammaincpScalar(a, x));
}

/**
 * Logarithm of the regularized upper incomplete gamma `ln Q(a, x)`, without tail underflow.
 */
export function logGammaincpScalar(a: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(x) || a <= 0 || x < 0) return NaN;
  if (x === 0) return 0;
  if (x === Infinity) return -Infinity;
  if (a >= 100) return logGammaTailLargeShape(a, x, true);
  if (x < a + 1) {
    return log1mexp(-logGammaincScalar(a, x));
  }
  const f = upperGammaCfFactor(a, x);
  return Math.log(f) - x + a * Math.log(x) - _lgamma(a);
}

/**
 * Lentz continued-fraction factor `f` of `I_x(a, b) = exp(a*ln(x) + b*ln(1-x) - lnB(a,b)) / a * f`
 * on the direct branch `x <= (a + 1) / (a + b + 2)`, keeping the log separated from `exp`.
 */
function incompleteBetaCfFactor(a: f64, b: f64, x: f64): f64 {
  const TINY = 1e-30;
  let c = 1;
  let d = 1 - ((a + b) * x) / (a + 1);
  if (Math.abs(d) < TINY) d = TINY;
  d = 1 / d;
  let f = d;
  const terms = termLimit(a + b);
  for (let m = 1; m <= terms; m++) {
    let num = (m * (b - m) * x) / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 + num * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + num / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    f *= d * c;

    num = (-(a + m) * (a + b + m) * x) / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 + num * d;
    if (Math.abs(d) < TINY) d = TINY;
    c = 1 + num / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const delta = d * c;
    f *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return f;
}

/**
 * Logarithm of the regularized incomplete beta `ln I_x(a, b)`, without tail underflow.
 * Argument order matches `betaincClosedScalar(x, a, b, xc)`, with `xc = 1 - x`.
 */
export function logBetaincScalar(x: f64, a: f64, b: f64, xc: f64 = 1 - x): f64 {
  if (Number.isNaN(x) || Number.isNaN(a) || Number.isNaN(b) || a <= 0 || b <= 0) return NaN;
  if (a + b >= 100 && x > 0 && xc > 0) return logBetaTail(a, b, x, xc);
  if (x <= 0) return -Infinity;
  if (xc <= 0) return 0;
  if (x <= (a + 1) / (a + b + 2)) {
    const lnBeta = _lgamma(a) + _lgamma(b) - _lgamma(a + b);
    const f = incompleteBetaCfFactor(a, b, x);
    return a * Math.log(x) + b * Math.log1p(-x) - lnBeta - Math.log(a) + Math.log(f);
  }
  return Math.log1p(-betaincClosedScalar(xc, b, a, x));
}

/** Midpoint of `[lo, hi]` using geometric splitting when both ends share a sign and span > 4x. */
function splitMidpoint(lo: f64, hi: f64): f64 {
  if (lo > 0 && hi / lo > 4) return Math.sqrt(lo) * Math.sqrt(hi);
  if (hi < 0 && lo / hi > 4) return -Math.sqrt(-lo) * Math.sqrt(-hi);
  if (lo === 0 && hi > 0) return hi / 2;
  if (hi === 0 && lo < 0) return lo / 2;
  return lo + (hi - lo) / 2;
}

/**
 * Direct upper-tail inversion for `sf(x) = q` with `q in (0, 1)`.
 * Never forms `1 - q` when `q <= 0.5`, preserving tail accuracy for `q` down to `1e-300`.
 */
export function invertContinuousSf(
  q: f64,
  tails: ContinuousTails,
  support: 'real' | 'positive' | 'unit',
  initial: { lo: f64; hi: f64 }
): f64 {
  if (q > 0.5) {
    return invertContinuousQuantile(1 - q, tails, support, initial);
  }
  // sf(x) is non-increasing in x. We want x with sf(x) == q; below(x) means x is too small (sf(x) > q).
  const below = (x: f64): boolean => tails.sf(x) > q;
  let lo = initial.lo;
  let hi = initial.hi;
  const minLo = support === 'real' ? -Infinity : 0;
  const maxHi = support === 'unit' ? 1 : Infinity;

  for (let i = 0; i < MAX_BRACKET_STEPS && below(hi); i++) {
    lo = Math.max(lo, hi);
    if (hi === maxHi) break;
    const next0 = hi > 0 ? hi * 2 : hi < 0 ? hi / 2 : 1;
    let next = next0;
    if (!(next > hi) || next > maxHi) next = maxHi;
    if (next === hi) break;
    hi = next;
  }
  for (let i = 0; i < MAX_BRACKET_STEPS && !below(lo) && lo > minLo; i++) {
    hi = Math.min(hi, lo);
    let next: f64;
    if (support === 'positive' || support === 'unit') {
      next = lo / 2;
      if (!(next < lo)) next = 0;
    } else {
      next = lo < 0 ? lo * 2 : lo > 0 ? lo / 2 : -1;
      if (!Number.isFinite(next)) next = -Number.MAX_VALUE;
    }
    if (next < minLo) next = minLo;
    if (next === lo) break;
    lo = next;
  }
  for (let i = 0; i < MAX_BISECTION_STEPS; i++) {
    const mid = splitMidpoint(lo, hi);
    if (!(mid > lo && mid < hi)) break;
    if (below(mid)) lo = mid;
    else hi = mid;
  }
  if (lo === hi) return lo;
  const eLo = Math.abs(tails.sf(lo) - q);
  const eHi = Math.abs(tails.sf(hi) - q);
  if (Number.isNaN(eLo)) return hi;
  if (Number.isNaN(eHi)) return lo;
  return eHi <= eLo ? hi : lo;
}

/**
 * Invert a monotone log-probability function (`logcdf` with `decreasing = false`, or `logsf` with
 * `decreasing = true`) directly in log space, supporting arbitrary finite/semi-infinite/infinite support.
 */
export function invertContinuousLogTail(
  targetLog: f64,
  logFn: (x: f64) => f64,
  decreasing: boolean,
  bounds: readonly [f64, f64],
  initial: { lo: f64; hi: f64 }
): f64 {
  const [minLo, maxHi] = bounds;
  if (Number.isNaN(targetLog) || targetLog > 0) return NaN;
  if (targetLog === 0) return decreasing ? minLo : maxHi;
  if (targetLog === -Infinity) return decreasing ? maxHi : minLo;

  // below(x) is true when x is to the left of the solution.
  const below = (x: f64): boolean => (decreasing ? logFn(x) > targetLog : logFn(x) < targetLog);

  let lo = Math.max(minLo, initial.lo);
  let hi = Math.min(maxHi, initial.hi);
  if (lo > hi) {
    const tmp = lo;
    lo = hi;
    hi = tmp;
  }

  for (let i = 0; i < MAX_BRACKET_STEPS && below(hi); i++) {
    lo = Math.max(lo, hi);
    if (hi >= maxHi) {
      hi = maxHi;
      break;
    }
    let next: f64;
    if (Number.isFinite(maxHi)) {
      next = hi + (maxHi - hi) * 0.5;
      if (hi >= maxHi - 1e-15 * Math.max(1, Math.abs(maxHi))) next = maxHi;
    } else {
      next = hi > 0 ? hi * 2 : hi < 0 ? hi / 2 : 1;
      if (!Number.isFinite(next)) next = Number.MAX_VALUE;
    }
    if (!(next > hi)) next = maxHi;
    if (next === hi) break;
    hi = next;
  }

  for (let i = 0; i < MAX_BRACKET_STEPS && !below(lo) && lo > minLo; i++) {
    hi = Math.min(hi, lo);
    let next: f64;
    if (Number.isFinite(minLo)) {
      next = minLo === 0 && lo > 0 ? lo / 2 : minLo + (lo - minLo) * 0.5;
      if (!(next < lo)) next = minLo;
    } else {
      next = lo < 0 ? lo * 2 : lo > 0 ? lo / 2 : -1;
      if (!Number.isFinite(next)) next = -Number.MAX_VALUE;
    }
    if (next < minLo) next = minLo;
    if (next === lo) break;
    lo = next;
  }

  for (let i = 0; i < MAX_BISECTION_STEPS; i++) {
    const mid = splitMidpoint(lo, hi);
    if (!(mid > lo && mid < hi)) break;
    if (below(mid)) lo = mid;
    else hi = mid;
  }

  if (lo === hi) return lo;
  const eLo = Math.abs(logFn(lo) - targetLog);
  const eHi = Math.abs(logFn(hi) - targetLog);
  if (Number.isNaN(eLo)) return hi;
  if (Number.isNaN(eHi)) return lo;
  return eHi <= eLo ? hi : lo;
}

/**
 * The least integer `k` in `[lo, hi]` for which the monotone `satisfied` is true. An infinite end is
 * bracketed with doubling steps from `guess`, which a heavy-tailed law can give as Infinity or NaN.
 */
function leastInteger(
  satisfied: (k: number) => boolean,
  lo: number,
  hi: number,
  guess: number | undefined
): f64 {
  const fallback = Number.isFinite(lo) ? lo + 8 : 0;
  const start = guess !== undefined && Number.isFinite(guess) ? guess : fallback;
  let left = lo;
  let right = Number.isFinite(hi) ? hi : Math.max(lo + 1, Math.floor(start));

  if (!Number.isFinite(hi)) {
    while (!satisfied(right)) {
      left = right;
      const next = right === 0 ? 1 : right > 0 ? right * 2 : 0;
      if (!Number.isSafeInteger(next)) return Infinity;
      right = next;
    }
  }
  if (left === -Infinity) {
    let step = 1;
    for (left = right - 1; satisfied(left); left -= step) {
      if (!Number.isSafeInteger(left)) return -Infinity;
      right = left;
      step *= 2;
    }
  }

  if (satisfied(left)) return left;
  while (left + 1 < right) {
    const mid = Math.floor(left + (right - left) / 2);
    if (satisfied(mid)) right = mid;
    else left = mid;
  }
  return right;
}

/**
 * Invert an integer-supported discrete CDF: smallest integer `k` in `[lo, hi]` with `cdf(k) >= p`.
 * Uses exponential bracketing when `hi = Infinity` and binary search in `O(log k)`.
 */
export function invertDiscreteQuantile(
  p: f64,
  cdf: (k: f64) => f64,
  lo: number,
  hi: number,
  guess?: number
): f64 {
  if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
  if (p === 0) return lo;
  if (p === 1) return hi;

  return leastInteger((k) => cdf(k) >= p, lo, hi, guess);
}

/**
 * Invert an integer-supported discrete survival function: smallest integer `k` in `[lo, hi]`
 * with `sf(k) <= q` (direct upper-tail binary search, matching SciPy `rv_discrete.isf` on `(0, 1)`).
 */
export function invertDiscreteIsf(
  q: f64,
  sf: (k: f64) => f64,
  lo: number,
  hi: number,
  guess?: number
): f64 {
  if (Number.isNaN(q) || q < 0 || q > 1) return NaN;
  if (q === 0) return hi;
  if (q === 1) return lo;

  return leastInteger((k) => sf(k) <= q, lo, hi, guess);
}

/**
 * Invert an integer-supported discrete `logcdf` (`decreasing = false`: smallest `k` with `logcdf(k) >= target`)
 * or `logsf` (`decreasing = true`: smallest `k` with `logsf(k) <= target`).
 */
export function invertDiscreteLogTail(
  targetLog: f64,
  logFn: (k: f64) => f64,
  decreasing: boolean,
  lo: number,
  hi: number,
  guess?: number
): f64 {
  if (Number.isNaN(targetLog) || targetLog > 0) return NaN;
  if (targetLog === 0) return decreasing ? lo : hi;
  if (targetLog === -Infinity) return decreasing ? hi : lo;

  return leastInteger(
    (k) => (decreasing ? logFn(k) <= targetLog : logFn(k) >= targetLog),
    lo,
    hi,
    guess
  );
}
