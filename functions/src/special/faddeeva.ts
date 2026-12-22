/**
 * Faddeeva function `wofz` and Wright omega function `wrightOmega`.
 *
 * - `wofz(z) = exp(-z^2) * erfc(-i * z)` (DLMF §7.2.3), evaluated via Zaghloul & Ali
 *   (ACM TOMS Algorithm 916, 2011) with parameter `a = 0.5` and the Laplace continued
 *   fraction (DLMF §7.9.3) for large `|z|`, giving `< 1e-13` relative error across
 *   the complex plane.
 * - `wrightOmega(z)` solving `w + ln(w) = z` (Lawrence, Corless & Jeffrey, ACM TOMS
 *   Algorithm 917, 2012), refined with 4th-order Fritsch-Halley iteration.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { dawson, erfcx } from './integrals-and-elliptic/erfinv-erfcx-dawson.js';

const SQRT_PI = Math.sqrt(Math.PI);
const TWO_OVER_SQRT_PI = 2 / SQRT_PI;
const INV_PI = 1 / Math.PI;
const TINY = 1e-300;

/**
 * Laplace continued fraction for `w(z)` in the upper half-plane (DLMF §7.9.3):
 * `w(z) = (i / sqrt(pi)) / (z - (1/2) / (z - 1 / (z - (3/2) / ...)))`.
 */
function wofzContinuedFraction(x: number, y: number): Complex {
  let fr = x;
  let fi = y;
  if (Math.hypot(fr, fi) < TINY) {
    fr = TINY;
    fi = 0;
  }
  let cr = fr;
  let ci = fi;
  let dr = 0;
  let di = 0;

  for (let k = 1; k <= 100; k++) {
    const ak = -0.5 * k;
    // D = z + ak * D
    dr = x + ak * dr;
    di = y + ak * di;
    let dMag2 = dr * dr + di * di;
    if (dMag2 < TINY * TINY) {
      dr = TINY;
      di = 0;
      dMag2 = TINY * TINY;
    }
    // D = 1 / D
    dr = dr / dMag2;
    di = -di / dMag2;

    // C = z + ak / C
    const cMag2 = cr * cr + ci * ci;
    const invCr = cr / cMag2;
    const invCi = -ci / cMag2;
    cr = x + ak * invCr;
    ci = y + ak * invCi;
    if (cr * cr + ci * ci < TINY * TINY) {
      cr = TINY;
      ci = 0;
    }

    // delta = C * D
    const deltaR = cr * dr - ci * di;
    const deltaI = cr * di + ci * dr;

    // f *= delta
    const nextFr = fr * deltaR - fi * deltaI;
    const nextFi = fr * deltaI + fi * deltaR;
    fr = nextFr;
    fi = nextFi;

    if (Math.hypot(deltaR - 1, deltaI) < 1e-15) {
      break;
    }
  }

  // (i / sqrt(pi)) / f = (fi + i * fr) / (sqrt(pi) * |f|^2)
  const fMag2 = fr * fr + fi * fi;
  return new Complex(fi / (SQRT_PI * fMag2), fr / (SQRT_PI * fMag2));
}

/**
 * Evaluate `w(x + i y)` in the closed first quadrant (`x >= 0`, `y >= 0`).
 */
function wofzFirstQuadrant(x: number, y: number): Complex {
  if (x === 0) {
    if (y === 0) return new Complex(1, 0);
    return new Complex(erfcx(y), 0);
  }
  if (y === 0) {
    if (x >= 12) {
      const cf = wofzContinuedFraction(x, 0);
      const re = x < 27.2 ? Math.exp(-x * x) : 0;
      return new Complex(re, cf.im);
    }
    return new Complex(Math.exp(-x * x), TWO_OVER_SQRT_PI * dawson(x));
  }
  if ((x * x + y * y >= 144 && y >= 0.5) || x > 28) {
    return wofzContinuedFraction(x, y);
  }

  // Zaghloul & Ali (2011) ACM TOMS Algorithm 916 with step a = 0.5
  const a = 0.5;
  const twoAOverPi = 2 * a * INV_PI;
  const y2 = y * y;
  const ex2 = Math.exp(-x * x);
  const xy = x * y;
  const twoXY = 2 * xy;
  const c2xy = Math.cos(twoXY);
  const s2xy = Math.sin(twoXY);
  const sxy = Math.sin(xy);
  const erfcxY = erfcx(y);

  let s1 = 0;
  for (let n = 1; n <= 24; n++) {
    const an = a * n;
    s1 += Math.exp(-an * an) / (an * an + y2);
  }

  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let s5 = 0;
  const nEnd = Math.max(25, Math.round(x / a) + 22);
  for (let n = 1; n <= nEnd; n++) {
    const an = a * n;
    const denom = an * an + y2;
    const dm = an - x;
    if (dm * dm < 750) {
      const em = Math.exp(-dm * dm);
      s2 += em / denom;
      s4 += (an * em) / denom;
    }
    const dp = an + x;
    if (dp * dp < 750) {
      const ep = Math.exp(-dp * dp);
      s3 += ep / denom;
      s5 += (an * ep) / denom;
    }
  }

  const sincXY = Math.abs(xy) < 1e-7 ? x : sxy / y;
  const sinc2XY = Math.abs(twoXY) < 1e-7 ? 2 * x : s2xy / y;
  const t0Re = 2 * a * ex2 * sxy * sincXY * INV_PI;
  const t0Im = a * ex2 * sinc2XY * INV_PI;

  const re = ex2 * erfcxY * c2xy + t0Re + twoAOverPi * y * (-ex2 * c2xy * s1 + 0.5 * (s2 + s3));
  const im = -ex2 * erfcxY * s2xy + t0Im + twoAOverPi * (y * ex2 * s2xy * s1 + 0.5 * (s4 - s5));
  return new Complex(re, im);
}

/**
 * Faddeeva function (scaled complementary error function) `w(z) = exp(-z^2) * erfc(-i * z)`.
 *
 * Accepts a real number or `Complex` value and returns a `Complex` result matching
 * `scipy.special.wofz` across all four quadrants of the complex plane (DLMF §7.2.3).
 *
 * @param z - Real or complex argument
 * @returns Complex value `w(z)`
 * @throws TypeError if `z` is neither a number nor a `Complex` instance
 *
 * @example
 * wofz(0)                  // Complex(1, 0)
 * wofz(new Complex(1, 2))  // Complex(0.21849261527489067, 0.09299780939260188)
 */
export function wofz(z: number | Complex): Complex {
  let x: number;
  let y: number;
  if (typeof z === 'number') {
    x = z;
    y = 0;
  } else if (z instanceof Complex) {
    x = z.re;
    y = z.im;
  } else {
    throw new TypeError('wofz: expected a number or Complex argument');
  }

  if (Number.isNaN(x) || Number.isNaN(y)) {
    return new Complex(NaN, NaN);
  }
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    if (y === Infinity && Number.isFinite(x)) return new Complex(0, 0);
    if (y === 0 && !Number.isFinite(x)) return new Complex(0, 0);
    return new Complex(NaN, NaN);
  }

  const ax = Math.abs(x);
  const ay = Math.abs(y);
  const q1 = wofzFirstQuadrant(ax, ay);

  if (y >= 0) {
    // w(-x + iy) = conj(w(x + iy))
    return x >= 0 ? q1 : new Complex(q1.re, -q1.im);
  }

  // Lower half-plane: w(z) = 2 * exp(-z^2) - w(-z)
  // -z = (-x) + i*(-y) lies in the upper half-plane (Im(-z) = ay > 0).
  const wNegZ = x <= 0 ? q1 : new Complex(q1.re, -q1.im);
  const expArg = y * y - x * x; // Re(-z^2) = y^2 - x^2
  const phase = -2 * x * y; // Im(-z^2) = -2 x y
  const scale = 2 * Math.exp(expArg);
  const twoExpRe = scale * Math.cos(phase);
  const twoExpIm = scale * Math.sin(phase);
  return new Complex(twoExpRe - wNegZ.re, twoExpIm - wNegZ.im);
}

// =============================================================================
// Wright Omega Function
// =============================================================================

/** Real-valued lower branch Lambert W_{-1}(x) for x in [-1/e, 0). */
function lambertWm1Real(x: number): number {
  if (x <= -Math.exp(-1)) return -1;
  let w = Math.log(-x) - Math.log(-Math.log(-x));
  for (let i = 0; i < 40; i++) {
    const ew = Math.exp(w);
    const f = w * ew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) <= 1e-15 * Math.max(1, Math.abs(w))) break;
  }
  return w;
}

/** Real-valued principal branch Lambert W_0(x) for x in [-1/e, 0). */
function lambertW0NegReal(x: number): number {
  if (x <= -Math.exp(-1)) return -1;
  let w = x * (1 - x);
  for (let i = 0; i < 40; i++) {
    const ew = Math.exp(w);
    const f = w * ew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) <= 1e-15 * Math.max(1, Math.abs(w))) break;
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
    return new Complex(lambertW0NegReal(-Math.exp(x)), 0);
  }
  if (x <= -1 && y === -Math.PI) {
    if (x === -1) return new Complex(-1, 0);
    return new Complex(lambertWm1Real(-Math.exp(x)), 0);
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
