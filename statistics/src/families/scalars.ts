import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { type f64 } from './types.js';

// ======================================================================// Internal Helpers
// ======================================================================
export const SQRT_2PI = Math.sqrt(2 * Math.PI);

/**
 * Standard-normal CDF Φ(z) = ½·erfc(−z/√2), using the package's accurate
 * `erfcScalar` (continued-fraction tail) so deep tails stay precise — the old
 * Abramowitz-&-Stegun `_erf` was only ~7 digits and collapsed to 0 in the tail.
 */
export function _normalCdfStd(z: f64): f64 {
  return 0.5 * erfcScalar(-z / Math.SQRT2);
}

/**
 * Inverse standard-normal Φ⁻¹(p) via Acklam's rational approximation refined by
 * one Halley step against the accurate CDF — full double precision (~1e-15),
 * replacing the old Winitzki `_erfInv` (~1e-3).
 */
export function _normalQuantileStd(p: f64): f64 {
  if (p !== p) return NaN;
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let x: f64;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // One Halley refinement: e = Φ(x) − p, u = e·√(2π)·exp(x²/2).
  const e = _normalCdfStd(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

/** Evaluate the gamma function from the log-gamma kernel. */
export function _gamma(x: f64): f64 {
  return Math.exp(_lgamma(x));
}

/**
 * Log-factorial using Stirling for large n.
 */
export function _logFactorial(n: number): f64 {
  if (n <= 1) return 0;
  if (n <= 20) {
    let result = 0;
    for (let i = 2; i <= n; i++) result += Math.log(i);
    return result;
  }
  return 0.5 * Math.log(2 * Math.PI * n) + n * Math.log(n) - n + 1 / (12 * n);
}

/**
 * Continuous CDF given through its lower tail `cdf` and its upper tail `sf`. Both are
 * non-decreasing / non-increasing in x. Each tail is accurate where it is small, so the
 * inversion compares against the smaller of p and 1 - p and never loses the tail to
 * rounding of `1 - cdf`.
 */
export interface ContinuousTails {
  cdf: (x: f64) => f64;
  sf: (x: f64) => f64;
}

const MAX_BRACKET_STEPS = 4096;
const MAX_BISECTION_STEPS = 4096;

/** Midpoint of [lo, hi] that halves the interval in log scale when both ends share a sign and are far apart. */
function _midpoint(lo: f64, hi: f64): f64 {
  if (lo > 0 && hi / lo > 4) return Math.sqrt(lo) * Math.sqrt(hi);
  if (hi < 0 && lo / hi > 4) return -Math.sqrt(-lo) * Math.sqrt(-hi);
  if (lo === 0 && hi > 0) return hi / 2;
  if (hi === 0 && lo < 0) return lo / 2;
  const mid = lo + (hi - lo) / 2;
  return mid;
}

/**
 * Invert a continuous CDF at `p` in (0, 1): the smallest x with cdf(x) >= p.
 *
 * The bracket starts at [lo, hi] and doubles outward (geometrically, keeping the sign of the
 * moving end) until it contains the quantile, so no hard-coded bound such as ±1000 limits the
 * tails. The bisection then stops only when the bracket can no longer be split in double
 * precision (the midpoint equals an end) or its width is within 4 ulp relative, so the result
 * is correct to full double precision even when the quantile is far below 1e-12.
 *
 * `support`: 'real' lets the bracket extend to both sides (t), 'positive' keeps lo >= 0
 * (chi-square, F, gamma), 'unit' keeps the bracket inside [0, 1] (beta).
 */
export function invertContinuousQuantile(
  p: f64,
  tails: ContinuousTails,
  support: 'real' | 'positive' | 'unit',
  initial: { lo: f64; hi: f64 }
): f64 {
  const upper = p > 0.5;
  const q = upper ? 1 - p : p;
  // below(x): true when cdf(x) < p, evaluated in the smaller tail.
  const below = (x: f64): boolean => (upper ? tails.sf(x) > q : tails.cdf(x) < q);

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
      // Halving a subnormal reaches 0, the lower end of the support.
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
    const mid = _midpoint(lo, hi);
    if (!(mid > lo && mid < hi)) break;
    if (below(mid)) lo = mid;
    else hi = mid;
  }
  // lo is below the quantile and hi is at or above it (unless the quantile is an end of the
  // support). Pick the end whose tail is closer to the target.
  const err = (x: f64): f64 => (upper ? Math.abs(tails.sf(x) - q) : Math.abs(tails.cdf(x) - q));
  if (lo === hi) return lo;
  const eLo = err(lo);
  const eHi = err(hi);
  if (Number.isNaN(eLo)) return hi;
  if (Number.isNaN(eHi)) return lo;
  return eHi <= eLo ? hi : lo;
}
