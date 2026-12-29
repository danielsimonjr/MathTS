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
 * Continuous CDF given through its lower tail `cdf` and its upper tail `sf`. Both are
 * non-decreasing / non-increasing in x. Each tail is accurate where it is small, so the
 * inversion compares against the smaller of p and 1 - p and never loses the tail to
 * rounding of `1 - cdf`.
 */
export interface ContinuousTails {
  cdf: (x: f64) => f64;
  sf: (x: f64) => f64;
  /** Optional density `f(x) = d/dx cdf(x) = -d/dx sf(x)`; enables quadratic Newton convergence. */
  pdf?: (x: f64) => f64;
}

/** Initial bracket (and optional interior starting estimate) for continuous tail inversion. */
export interface InvertInitial {
  lo: f64;
  hi: f64;
  guess?: f64;
}

const MAX_BRACKET_STEPS = 4096;
const MAX_BISECTION_STEPS = 4096;
const MAX_NEWTON_PROBE = 6;
const MIN_NORMAL = 2.2250738585072014e-308;

/** Midpoint of [lo, hi] that halves the interval in log scale when both ends share a sign and are far apart. */
function _midpoint(lo: f64, hi: f64): f64 {
  if (lo > 0 && hi / lo > 4) return Math.sqrt(lo) * Math.sqrt(hi);
  if (hi < 0 && lo / hi > 4) return -Math.sqrt(-lo) * Math.sqrt(-hi);
  if (lo === 0 && hi > 0) return hi / 2;
  if (hi === 0 && lo < 0) return lo / 2;
  return lo + (hi - lo) / 2;
}

/**
 * Invert a monotone continuous tail function (`evalTail(x) = target`) on `support`.
 *
 * When `isUpper` is `false`, `evalTail` is the non-decreasing CDF and `g(x) = cdf(x) - target`.
 * When `isUpper` is `true`, `evalTail` is the non-increasing SF and `g(x) = target - sf(x)`.
 * In both cases `g` is monotonically non-decreasing with `g'(x) = pdf(x) >= 0`.
 *
 * Uses an optional analytical `initial.guess` + safeguarded Newton-Raphson (when `pdf` is given)
 * / Illinois secant, falling back to geometric/linear bisection whenever a step leaves the bracket
 * or stagnates, so convergence is superlinear (typically 3-6 evals) with guaranteed machine
 * precision across the full floating-point range including extreme tails.
 */
export function invertMonotoneTail(
  target: f64,
  evalTail: (x: f64) => f64,
  isUpper: boolean,
  pdf: ((x: f64) => f64) | undefined,
  support: 'real' | 'positive' | 'unit',
  initial: InvertInitial
): f64 {
  const g = (x: f64): f64 => (isUpper ? target - evalTail(x) : evalTail(x) - target);

  const minLo = support === 'real' ? -Infinity : 0;
  const maxHi = support === 'unit' ? 1 : Infinity;

  let lo = initial.lo;
  let hi = initial.hi;
  let gLo = NaN;
  let gHi = NaN;
  let haveLo = false;
  let haveHi = false;

  // Phase 1: If an interior initial guess is provided, probe it (and take a few
  // safeguarded Newton steps if `pdf` is available) to form a tight bracket directly.
  const guess = initial.guess;
  if (guess !== undefined && Number.isFinite(guess) && guess > minLo && guess < maxHi) {
    let x = guess;
    let gx = g(x);
    if (gx === 0) return x;
    if (gx < 0) {
      lo = x;
      gLo = gx;
      haveLo = true;
    } else if (gx > 0) {
      hi = x;
      gHi = gx;
      haveHi = true;
    }

    if (pdf !== undefined && Number.isFinite(gx)) {
      for (let i = 0; i < MAX_NEWTON_PROBE; i++) {
        const dx = pdf(x);
        if (!(dx > 0 && Number.isFinite(dx))) break;
        const step = gx / dx;
        if (!Number.isFinite(step) || step === 0) break;
        let next = x - step;
        const tinyTol = 4 * Number.EPSILON * Math.max(Math.abs(x), MIN_NORMAL);
        if (Math.abs(step) <= tinyTol) {
          // Already within ~4 ULP: nudge slightly past the root to verify the other side.
          next = x + (step < 0 ? 1 : -1) * Math.max(tinyTol * 2, Number.MIN_VALUE);
        }
        if (!(next > minLo && next < maxHi) || next === x) break;
        if ((haveLo && next <= lo) || (haveHi && next >= hi)) break;

        const gn = g(next);
        if (gn === 0) return next;
        if (Number.isNaN(gn)) break;

        if (gn < 0) {
          lo = next;
          gLo = gn;
          haveLo = true;
        } else {
          hi = next;
          gHi = gn;
          haveHi = true;
        }
        if (haveLo && haveHi) break;
        // Stop unbracketed probing if residual stops shrinking.
        if (Math.abs(gn) >= Math.abs(gx)) break;
        x = next;
        gx = gn;
      }
    }
  }

  // Expand whichever bracket end is still missing.
  if (!haveHi) {
    if (haveLo) {
      if (!(hi > lo)) {
        const stepUp = lo > 0 ? lo * 2 : lo < 0 ? lo / 2 : 1;
        hi = stepUp > lo && stepUp <= maxHi ? stepUp : maxHi;
      }
    }
    for (let i = 0; i < MAX_BRACKET_STEPS; i++) {
      const gh = g(hi);
      if (gh === 0) return hi;
      if (!(gh < 0)) {
        gHi = gh;
        haveHi = true;
        break;
      }
      if (!haveLo || hi > lo) {
        lo = hi;
        gLo = gh;
        haveLo = true;
      }
      if (hi === maxHi) {
        gHi = gh;
        haveHi = true;
        break;
      }
      const next0 = hi > 0 ? hi * 2 : hi < 0 ? hi / 2 : 1;
      let next = next0;
      if (!(next > hi) || next > maxHi) next = maxHi;
      if (next === hi) {
        gHi = gh;
        haveHi = true;
        break;
      }
      hi = next;
    }
  }

  if (!haveLo) {
    if (haveHi) {
      if (!(lo < hi)) {
        let stepDn: f64;
        if (support === 'positive' || support === 'unit') {
          stepDn = hi / 2;
          if (!(stepDn < hi)) stepDn = 0;
        } else {
          stepDn = hi < 0 ? hi * 2 : hi > 0 ? hi / 2 : -1;
          if (!Number.isFinite(stepDn)) stepDn = -Number.MAX_VALUE;
        }
        lo = stepDn < minLo ? minLo : stepDn;
      }
    }
    for (let i = 0; i < MAX_BRACKET_STEPS; i++) {
      const gl = g(lo);
      if (gl === 0) return lo;
      if (gl < 0) {
        gLo = gl;
        haveLo = true;
        break;
      }
      if (!haveHi || lo < hi) {
        hi = lo;
        gHi = gl;
        haveHi = true;
      }
      if (lo <= minLo) {
        gLo = gl;
        haveLo = true;
        break;
      }
      let next: f64;
      if (support === 'positive' || support === 'unit') {
        next = lo / 2;
        if (!(next < lo)) next = 0;
      } else {
        next = lo < 0 ? lo * 2 : lo > 0 ? lo / 2 : -1;
        if (!Number.isFinite(next)) next = -Number.MAX_VALUE;
      }
      if (next < minLo) next = minLo;
      if (next === lo) {
        gLo = gl;
        haveLo = true;
        break;
      }
      lo = next;
    }
  }

  if (!(lo < hi)) return lo;

  // Phase 2: Safeguarded Newton / Illinois secant / geometric-linear bisection inside [lo, hi].
  let x = Math.abs(gLo) <= Math.abs(gHi) ? lo : hi;
  let gx = x === lo ? gLo : gHi;
  let prevWidth = hi - lo;
  let prevAbsG = Math.abs(gx);
  let stagnant = 0;
  let wLo = gLo;
  let wHi = gHi;
  let lastSide = 0;

  for (let i = 0; i < MAX_BISECTION_STEPS; i++) {
    const mid = _midpoint(lo, hi);
    if (!(mid > lo && mid < hi)) break;

    let cand = NaN;
    let usedNewton = false;

    if (pdf !== undefined && stagnant < 2 && Number.isFinite(x) && Number.isFinite(gx)) {
      const dx = pdf(x);
      if (dx > 0 && Number.isFinite(dx)) {
        const step = gx / dx;
        if (Number.isFinite(step) && step !== 0) {
          const tinyTol = 4 * Number.EPSILON * Math.max(Math.abs(x), MIN_NORMAL);
          let nx = x - step;
          if (Math.abs(step) <= tinyTol) {
            // Collapse the far bracket side to within a few ULP of the converged Newton root.
            const dir = step < 0 ? 1 : -1;
            const probe = x + dir * Math.max(tinyTol * 2, Number.MIN_VALUE);
            if (probe > lo && probe < hi) {
              nx = probe;
            }
          }
          if (nx > lo && nx < hi) {
            cand = nx;
            usedNewton = true;
          }
        }
      }
    }

    // Secant (Illinois-modified) when Newton is unavailable or stepped out of bracket,
    // avoiding linear secant across multi-order-of-magnitude brackets where geometric bisection wins.
    if (
      !(cand > lo && cand < hi) &&
      stagnant < 2 &&
      !(lo > 0 && hi / lo > 16) &&
      !(hi < 0 && lo / hi > 16) &&
      Number.isFinite(lo) &&
      Number.isFinite(hi) &&
      Number.isFinite(wLo) &&
      Number.isFinite(wHi) &&
      wHi > wLo
    ) {
      const sec = lo - wLo * ((hi - lo) / (wHi - wLo));
      if (sec > lo && sec < hi) {
        cand = sec;
      }
    }

    if (!(cand > lo && cand < hi)) {
      cand = mid;
      stagnant = 0;
      wLo = gLo;
      wHi = gHi;
      lastSide = 0;
    }

    let gc = g(cand);
    if (gc === 0) return cand;
    if (Number.isNaN(gc)) {
      if (cand !== mid) {
        cand = mid;
        gc = g(cand);
        if (gc === 0) return cand;
        if (Number.isNaN(gc)) break;
        usedNewton = false;
      } else {
        break;
      }
    }

    if (gc < 0) {
      lo = cand;
      gLo = gc;
      wLo = gc;
      if (lastSide === -1) wHi *= 0.5;
      else wHi = gHi;
      lastSide = -1;
    } else {
      hi = cand;
      gHi = gc;
      wHi = gc;
      if (lastSide === 1) wLo *= 0.5;
      else wLo = gLo;
      lastSide = 1;
    }

    x = cand;
    gx = gc;

    const width = hi - lo;
    const absG = Math.abs(gc);
    if (usedNewton) {
      if (width > 0.5 * prevWidth && absG > 0.5 * prevAbsG) stagnant++;
      else stagnant = 0;
    } else if (cand !== mid) {
      if (width > 0.5 * prevWidth) stagnant++;
      else stagnant = 0;
    }
    prevWidth = width;
    prevAbsG = absG;
  }

  if (lo === hi) return lo;
  const eLo = Math.abs(gLo);
  const eHi = Math.abs(gHi);
  if (Number.isNaN(eLo)) return hi;
  if (Number.isNaN(eHi)) return lo;
  return eHi <= eLo ? hi : lo;
}

/**
 * Invert a continuous CDF at `p` in (0, 1): the smallest x with cdf(x) >= p.
 *
 * `support`: 'real' lets the bracket extend to both sides (t), 'positive' keeps lo >= 0
 * (chi-square, F, gamma), 'unit' keeps the bracket inside [0, 1] (beta).
 */
export function invertContinuousQuantile(
  p: f64,
  tails: ContinuousTails,
  support: 'real' | 'positive' | 'unit',
  initial: InvertInitial
): f64 {
  const upper = p > 0.5;
  const q = upper ? 1 - p : p;
  return invertMonotoneTail(q, upper ? tails.sf : tails.cdf, upper, tails.pdf, support, initial);
}
