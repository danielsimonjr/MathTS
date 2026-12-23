/**
 * Wright omega function `wrightOmega`.
 *
 * - `wrightOmega(z)` solving `w + ln(w) = z` (Lawrence, Corless & Jeffrey, ACM TOMS
 *   Algorithm 917, 2012), refined with 4th-order Fritsch-Halley iteration.
 *
 * (The public `wofz` export is provided by `@danielsimonjr/mathts-statistics` backed by
 * `@danielsimonjr/mathts-core/special` Algorithm 916.)
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { lambertWBranchSeries } from '@danielsimonjr/mathts-core/special';

// =============================================================================
// Wright Omega Function
// =============================================================================

/**
 * Wright omega on its two branch cuts `x + i pi` (`side = 1`) and `x - i pi` (`side = -1`) for
 * `x < -1`, where it is real: the root `w` of `w + ln(-w) = x` in (-1, 0) or below -1. The equation
 * holds the logarithm, so `exp(x)` can underflow.
 */
function wrightOmegaOnCut(x: number, side: 1 | -1): number {
  const p = Math.sqrt(-2 * Math.expm1(x + 1));
  if (p < 0.2) return lambertWBranchSeries(side * p);
  if (side === 1) {
    // Newton's method on u - exp(u) = x with w = -exp(u) rises to the root from u = x.
    let u = x;
    for (let i = 0; i < 60; i++) {
      const eu = Math.exp(u);
      const du = (x + eu - u) / (1 - eu);
      u += du;
      if (Math.abs(du) <= 1e-16 * Math.abs(u)) break;
    }
    return -Math.exp(u);
  }
  let w = x - Math.log(-x);
  for (let i = 0; i < 60; i++) {
    const dw = ((w + Math.log(-w) - x) * w) / (w + 1);
    w -= dw;
    if (Math.abs(dw) <= 1e-16 * Math.abs(w)) break;
  }
  return w;
}

/** Real Wright omega function solving `w + ln(w) = x` for real `x`. */
function wrightOmegaReal(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === Infinity) return Infinity;
  if (x === -Infinity) return 0;
  if (x < -37) return Math.exp(x);
  if (x > 1e15) {
    const lnx = Math.log(x);
    return x - lnx + lnx / x;
  }

  let w: number;
  if (x < -2) {
    const ex = Math.exp(x);
    w = ex * (1 - ex + 1.5 * ex * ex);
  } else if (x <= 1) {
    w = Math.exp((2 * (x - 1)) / 3);
  } else {
    const lnx = Math.log(x);
    w = x - lnx + lnx / x;
  }

  // 4th-order Fritsch-Halley iteration (Lawrence, Corless & Jeffrey 2012)
  for (let i = 0; i < 20; i++) {
    const r = x - w - Math.log(w);
    const onePlusW = 1 + w;
    const q = 2 * onePlusW * (onePlusW + (2 / 3) * r);
    const e = (r / onePlusW) * ((q - r) / (q - 2 * r));
    w *= 1 + e;
    if (Math.abs(e) <= 1e-15) break;
  }
  return w;
}

/** Complex 4th-order Fritsch-Halley refinement for `w + ln(w) = z`. */
function wrightOmegaComplexRefine(z: Complex, wInit: Complex): Complex {
  let w = wInit;
  for (let i = 0; i < 30; i++) {
    // r = z - w - ln(w)
    const lnW = w.log();
    const r = new Complex(z.re - w.re - lnW.re, z.im - w.im - lnW.im);
    const onePlusW = new Complex(1 + w.re, w.im);
    // t = r / (1 + w)
    const t = r.div(onePlusW);
    // inner = 1 + w + (2/3) * r
    const inner = new Complex(onePlusW.re + (2 / 3) * r.re, onePlusW.im + (2 / 3) * r.im);
    // q = 2 * (1 + w) * inner
    const prod = onePlusW.mul(inner);
    const q = new Complex(2 * prod.re, 2 * prod.im);
    const num = new Complex(q.re - r.re, q.im - r.im);
    const den = new Complex(q.re - 2 * r.re, q.im - 2 * r.im);
    const e = t.mul(num.div(den));
    w = w.mul(new Complex(1 + e.re, e.im));
    if (e.abs() <= 1e-15) break;
  }
  return w;
}

/** Complex Wright omega function (Lawrence, Corless & Jeffrey, ACM TOMS 917). */
function wrightOmegaComplex(z: Complex): Complex {
  const x = z.re;
  const y = z.im;
  if (Number.isNaN(x) || Number.isNaN(y)) return new Complex(NaN, NaN);
  if (y === 0) return new Complex(wrightOmegaReal(x), 0);
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    if (x === Infinity && Number.isFinite(y)) return new Complex(Infinity, 0);
    if (x === -Infinity && Number.isFinite(y)) return new Complex(0, 0);
    return new Complex(NaN, NaN);
  }

  // Exact branch cuts: x <= -1, y = ±pi
  if (x <= -1 && y === Math.PI) {
    if (x === -1) return new Complex(-1, 0);
    return new Complex(wrightOmegaOnCut(x, 1), 0);
  }
  if (x <= -1 && y === -Math.PI) {
    if (x === -1) return new Complex(-1, 0);
    return new Complex(wrightOmegaOnCut(x, -1), 0);
  }

  // Schwarz reflection off the exact lower cut: omega(x - i*y) = conj(omega(x + i*y))
  if (y < 0) {
    const upper = wrightOmegaComplex(new Complex(x, -y));
    return new Complex(upper.re, -upper.im);
  }

  // Initial approximation in the upper half-plane (y > 0), ACM TOMS 917 regions
  let w0: Complex;
  if (Math.hypot(x + 1, y - Math.PI) < 1.2) {
    // Series around upper branch point z = -1 + i*pi:
    // w = -1 + p - p^2/3 + (11/72)*p^3 where p^2 = -2*(z + 1 - i*pi).
    // Principal sqrt gives Im(p) >= 0 for y <= pi; negating for y > pi keeps Im(p) > 0
    // and selects the Re(w) < -1 sheet above the cut.
    const dz = new Complex(-2 * (x + 1), -2 * (y - Math.PI));
    const root = dz.sqrt();
    const p = y > Math.PI ? new Complex(-root.re, -root.im) : root;
    const p2 = p.mul(p);
    const p3 = p2.mul(p);
    w0 = new Complex(
      -1 + p.re - p2.re / 3 + (11 / 72) * p3.re,
      p.im - p2.im / 3 + (11 / 72) * p3.im
    );
  } else if (x <= -2 && y <= Math.PI) {
    // Exponential region inside the principal strip
    const ez = z.exp();
    const ez2 = ez.mul(ez);
    w0 = ez.mul(new Complex(1 - ez.re + 1.5 * ez2.re, -ez.im + 1.5 * ez2.im));
    if (x < -37) return w0;
  } else if (x <= -1 && y > Math.PI) {
    // Above the slit in the left half-plane: w ~ z - ln(z) + ln(z)/z
    const lnZ = z.log();
    const ratio = lnZ.div(z);
    w0 = new Complex(z.re - lnZ.re + ratio.re, z.im - lnZ.im + ratio.im);
  } else if (Math.abs(x) <= 2 && y <= Math.PI) {
    // Near the origin / strip interior
    w0 = new Complex(((x - 1) * 2) / 3, (y * 2) / 3).exp();
  } else {
    const lnZ = z.log();
    const ratio = lnZ.div(z);
    w0 = new Complex(z.re - lnZ.re + ratio.re, z.im - lnZ.im + ratio.im);
  }

  return wrightOmegaComplexRefine(z, w0);
}

/**
 * Wright omega function `omega(z)`, solving `w + ln(w) = z`.
 *
 * For real inputs returns a `number`; for `Complex` inputs returns a `Complex`
 * value matching MATLAB `wrightOmega` and `scipy.special.wrightomega`.
 *
 * @param z - Real or complex argument
 * @returns `omega(z)`
 * @throws TypeError if `z` is neither a number nor a `Complex` instance
 *
 * @example
 * wrightOmega(1)                 // 1
 * wrightOmega(0)                 // 0.5671432904097838 (omega constant)
 * wrightOmega(new Complex(1, 2)) // Complex(0.7472910711119592, 1.048443658219649)
 */
export function wrightOmega(z: number): number;
export function wrightOmega(z: Complex): Complex;
export function wrightOmega(z: number | Complex): number | Complex;
export function wrightOmega(z: number | Complex): number | Complex {
  if (typeof z === 'number') {
    return wrightOmegaReal(z);
  }
  if (z instanceof Complex) {
    return wrightOmegaComplex(z);
  }
  throw new TypeError('wrightOmega: expected a number or Complex argument');
}
