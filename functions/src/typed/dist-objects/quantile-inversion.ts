import { type f64 } from './types.js';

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
