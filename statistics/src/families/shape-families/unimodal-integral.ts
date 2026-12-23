import { quadGK } from '../family-core/quadrature.js';
import { type f64 } from '../types.js';

/** Log drop below the peak at which an integrand is treated as zero (`exp(-45)` is 3e-20). */
const LOG_CUTOFF = 45;
const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** Walk from `x` in steps that double until `logf` is below `floor` or the bound is reached. */
function walkToCutoff(logf: (x: f64) => f64, peak: f64, bound: f64, step: f64, floor: f64): f64 {
  const dir = bound > peak ? 1 : -1;
  let inside = peak;
  let h = step;
  let outside = bound;
  for (let i = 0; i < 1100; i++) {
    const next = peak + dir * h;
    if (dir > 0 ? next >= bound : next <= bound) {
      if (Number.isFinite(bound) && !(logf(bound) < floor)) return bound;
      outside = Number.isFinite(bound) ? bound : inside;
      break;
    }
    if (logf(next) < floor) {
      outside = next;
      break;
    }
    inside = next;
    h *= 2;
  }
  // Tighten, so that the quadrature does not spend its panels on a zero region.
  for (let i = 0; i < 8; i++) {
    const mid = 0.5 * (inside + outside);
    if (logf(mid) < floor) outside = mid;
    else inside = mid;
  }
  return outside;
}

/**
 * Logarithm of `∫ exp(logf(x)) dx` over `[lo, hi]` for a smooth unimodal integrand.
 *
 * The integrand is scaled by its peak in the interval, so a tail far below the double range
 * (`exp(-1e5)`) keeps full relative precision. Adaptive Gauss-Kronrod panels run on both sides
 * of the peak, between the points where the integrand is `exp(-45)` of the peak. Measured error
 * on the families that use it is about 1e-14 relative.
 *
 * @param logf - Log integrand, finite at the point of `[lo, hi]` nearest to `guess`
 * @param lo - Lower bound (may be `-Infinity`)
 * @param hi - Upper bound (may be `Infinity`)
 * @param guess - A point near the peak (it is clamped to the interval)
 * @param step - A length of the order of the peak width
 */
export function logUnimodalIntegral(
  logf: (x: f64) => f64,
  lo: f64,
  hi: f64,
  guess: f64,
  step: f64
): f64 {
  if (!(lo < hi)) return -Infinity;
  const clamp = (x: f64): f64 => Math.min(hi, Math.max(lo, x));
  let best = clamp(guess);
  let bestVal = logf(best);
  if (Number.isNaN(bestVal)) return NaN;

  // Climb with doubling steps to a bracket of the peak, then refine by golden section.
  let left = best;
  let right = best;
  for (const dir of [1, -1]) {
    let h = step;
    for (let i = 0; i < 1100; i++) {
      const next = clamp(best + dir * h);
      const v = next === best ? -Infinity : logf(next);
      if (!(v > bestVal)) {
        if (dir > 0) right = Math.max(right, next);
        else left = Math.min(left, next);
        break;
      }
      if (dir > 0) left = best;
      else right = best;
      best = next;
      bestVal = v;
      h *= 2;
    }
  }
  let a = Math.min(left, best);
  let b = Math.max(right, best);
  let c = b - GOLDEN * (b - a);
  let d = a + GOLDEN * (b - a);
  let fc = logf(c);
  let fd = logf(d);
  for (let i = 0; i < 24 && b - a > 1e-3 * step; i++) {
    if (fc > fd) {
      b = d;
      d = c;
      fd = fc;
      c = b - GOLDEN * (b - a);
      fc = logf(c);
    } else {
      a = c;
      c = d;
      fc = fd;
      d = a + GOLDEN * (b - a);
      fd = logf(d);
    }
  }
  for (const [x, v] of [
    [c, fc],
    [d, fd],
  ]) {
    if (v > bestVal) {
      best = x;
      bestVal = v;
    }
  }
  if (bestVal === -Infinity) return -Infinity;

  const floor = bestVal - LOG_CUTOFF;
  const f = (x: f64): f64 => {
    const v = logf(x);
    return v === -Infinity ? 0 : Math.exp(v - bestVal);
  };
  const opts = { absTol: 0, relTol: 1e-11, maxSubdivisions: 128 };
  let total = 0;
  if (best > lo) total += quadGK(f, walkToCutoff(logf, best, lo, step, floor), best, opts);
  if (best < hi) total += quadGK(f, best, walkToCutoff(logf, best, hi, step, floor), opts);
  return bestVal + Math.log(total);
}

/** Midpoint that halves a wide same-sign bracket in log scale. */
function bracketMidpoint(a: f64, b: f64): f64 {
  if (a > 0 && b / a > 4) return Math.sqrt(a) * Math.sqrt(b);
  if (b < 0 && a / b > 4) return -Math.sqrt(-a) * Math.sqrt(-b);
  return a + 0.5 * (b - a);
}

/**
 * Solve `logTail(x) = target` for a monotone log-tail (`logcdf`, or `logsf` with
 * `decreasing`) by Newton steps in log space inside a shrinking bracket.
 *
 * @param target - Log probability, negative and finite
 * @param logTail - Log CDF or log survival function
 * @param logpdf - Log density, which gives the Newton slope `exp(logpdf - logTail)`
 * @param decreasing - `true` when `logTail` is a survival function
 * @param bounds - Support of the distribution
 * @param start - Starting point inside the support
 * @param step - First outward step while the bracket is open
 */
export function solveLogTail(
  target: f64,
  logTail: (x: f64) => f64,
  logpdf: (x: f64) => f64,
  decreasing: boolean,
  bounds: readonly [f64, f64],
  start: f64,
  step: f64
): f64 {
  let [a, b] = bounds;
  const [lo, hi] = bounds;
  let x = start;
  let h = step;
  for (let i = 0; i < 400; i++) {
    const tail = logTail(x);
    if (Number.isNaN(tail)) return NaN;
    const g = decreasing ? target - tail : tail - target;
    if (g === 0) return x;
    if (g < 0) a = x;
    else b = x;
    let next = i < 60 ? x - g / Math.exp(logpdf(x) - tail) : NaN;
    if (!(next > a && next < b)) {
      const openLeft = a === lo && !Number.isFinite(a);
      const openRight = b === hi && !Number.isFinite(b);
      if (g < 0 && openRight) {
        next = x + h;
        h *= 2;
      } else if (g > 0 && openLeft) {
        next = x - h;
        h *= 2;
      } else {
        next = bracketMidpoint(a, b);
      }
      if (!Number.isFinite(next)) return g < 0 ? hi : lo;
      if (!(next > a && next < b)) return Math.abs(a - x) < Math.abs(b - x) ? a : b;
    }
    if (Math.abs(next - x) <= 2.3e-16 * Math.abs(next)) return next;
    x = next;
  }
  return x;
}
