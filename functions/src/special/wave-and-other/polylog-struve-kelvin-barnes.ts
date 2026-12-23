/* eslint-disable no-loss-of-precision -- the Glaisher-Kinkelin constant (Barnes
   G asymptotic expansion) is written at full precision and rounds to the
   nearest IEEE-754 double, matching the pattern in typed/special/. */
/**
 * Niche special functions: polylogarithm (with full complex analytic continuation),
 * Struve H/L, arbitrary-order Kelvin functions (`ber`, `bei`, `ker`, `kei`,
 * derivatives, and SciPy `kelvin` 4-tuple), and the Barnes G-function.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  kelvinBeSeries,
  kelvinKeAtZero,
  kelvinKeSeries,
  usesKelvinSeries,
} from './kelvin-ascending.js';
import {
  besselJeCx,
  besselKCx,
  type Cx,
  cxMul,
  cxScale,
  cxSub,
  lgammaScalar as _lgamma,
} from '@danielsimonjr/mathts-core/special';
import { eulergamma } from '../gamma-zeta/everyday-scalars.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** Hard cap on the number of series terms accumulated. */
const MAX_TERMS = 10000;

/** Relative convergence tolerance: stop once |term| < RELTOL * |sum|. */
const RELTOL = 1e-16;
const SQRT1_2 = Math.SQRT1_2;

export { polylog } from './polylog.js';
export { struveH, struveL } from './struve.js';

// =============================================================================
// Kelvin functions: ber, bei, ker, kei, derivatives, and SciPy kelvin 4-tuple
//
// Order 0 (1-arg) and arbitrary real order nu (2-arg) via DLMF §10.61:
//   ber_nu(x) + i*bei_nu(x) = J_nu(x * e^(3*pi*i/4))
//   ker_nu(x) + i*kei_nu(x) = e^(-nu*pi*i/2) * K_nu(x * e^(pi*i/4))
// =============================================================================

const EXP_3PI_4: Cx = { re: -SQRT1_2, im: SQRT1_2 };
const EXP_PI_4: Cx = { re: SQRT1_2, im: SQRT1_2 };

function kelvinSeries(x: f64, opts: { term0: f64; denom: (k: number) => number }): f64 {
  const halfX = x / 2;
  const halfX4 = halfX * halfX * halfX * halfX;
  let term = opts.term0;
  let sum = term;
  for (let k = 0; k < MAX_TERMS; k++) {
    const denom = opts.denom(k);
    term *= -halfX4 / (denom * denom);
    sum += term;
    if (k > 0 && Math.abs(term) < Math.abs(sum) * RELTOL) break;
  }
  return sum;
}

/** `v * exp(g)` for a growth `g >= 0`: the square root of the factor stays a double. */
function unscale(v: Cx, g: f64): Cx {
  const root = Math.exp(g / 2);
  const part = (p: f64): f64 => (p === 0 ? 0 : p * root * root);
  return { re: part(v.re), im: part(v.im) };
}

/** Compute `ber_nu(x) + i*bei_nu(x) = J_nu(x * e^(3*pi*i/4))`. */
function kelvinBeCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x)) return { re: NaN, im: NaN };
  if (x === 0) {
    if (nu === 0) return { re: 1, im: 0 };
    if (nu > 0 || Number.isInteger(nu)) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (!Number.isFinite(x) || !Number.isFinite(nu)) return { re: NaN, im: NaN };
  // ber_n(-x) + i*bei_n(-x) = (-1)^n * (ber_n(x) + i*bei_n(x))
  if (x < 0 && Number.isInteger(nu)) return cxScale(kelvinBeCx(nu, -x), nu % 2 === 0 ? 1 : -1);
  if (x > 0 && usesKelvinSeries(nu, x)) return kelvinBeSeries(nu, x, false);
  const z: Cx = { re: x * EXP_3PI_4.re, im: x * EXP_3PI_4.im };
  return unscale(besselJeCx({ re: nu, im: 0 }, z), Math.abs(z.im));
}

/** Compute `ker_nu(x) + i*kei_nu(x) = e^(-nu*pi*i/2) * K_nu(x * e^(pi*i/4))`. */
function kelvinKeCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return { re: NaN, im: NaN };
  if (!Number.isFinite(nu)) return { re: NaN, im: NaN };
  if (x === 0) return kelvinKeAtZero(nu, false);
  if (x === Infinity) return { re: 0, im: 0 };
  if (usesKelvinSeries(nu, x)) return kelvinKeSeries(nu, x, false);
  const z: Cx = { re: x * EXP_PI_4.re, im: x * EXP_PI_4.im };
  const kv = besselKCx({ re: nu, im: 0 }, z);
  const angle = (-nu * Math.PI) / 2;
  return cxMul({ re: Math.cos(angle), im: Math.sin(angle) }, kv);
}

/** Compute `ber'_nu(x) + i*bei'_nu(x)`. */
function kelvinBepCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x)) return { re: NaN, im: NaN };
  if (x === 0) {
    if (nu === 0) return { re: 0, im: 0 };
    if (Math.abs(nu) === 1) return cxScale(EXP_3PI_4, nu / 2);
    if (nu > 1 || Number.isInteger(nu)) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (!Number.isFinite(x) || !Number.isFinite(nu)) return { re: NaN, im: NaN };
  if (x < 0 && Number.isInteger(nu)) return cxScale(kelvinBepCx(nu, -x), nu % 2 === 0 ? -1 : 1);
  if (x > 0 && usesKelvinSeries(nu, x)) return kelvinBeSeries(nu, x, true);
  const z: Cx = { re: x * EXP_3PI_4.re, im: x * EXP_3PI_4.im };
  const jv = besselJeCx({ re: nu, im: 0 }, z);
  const jv1 = besselJeCx({ re: nu + 1, im: 0 }, z);
  // d/dx J_nu(c*x) = (nu/x) * J_nu(c*x) - c * J_{nu+1}(c*x)
  return unscale(cxSub(cxScale(jv, nu / x), cxMul(EXP_3PI_4, jv1)), Math.abs(z.im));
}

/** Compute `ker'_nu(x) + i*kei'_nu(x)`. */
function kelvinKepCx(nu: f64, x: f64): Cx {
  if (Number.isNaN(nu) || Number.isNaN(x) || x < 0) return { re: NaN, im: NaN };
  if (!Number.isFinite(nu)) return { re: NaN, im: NaN };
  if (x === 0) return kelvinKeAtZero(nu, true);
  if (x === Infinity) return { re: 0, im: 0 };
  if (usesKelvinSeries(nu, x)) return kelvinKeSeries(nu, x, true);
  const z: Cx = { re: x * EXP_PI_4.re, im: x * EXP_PI_4.im };
  const kv = besselKCx({ re: nu, im: 0 }, z);
  const kv1 = besselKCx({ re: nu + 1, im: 0 }, z);
  const angle = (-nu * Math.PI) / 2;
  const phase: Cx = { re: Math.cos(angle), im: Math.sin(angle) };
  // d/dx [phase * K_nu(d*x)] = phase * [(nu/x) * K_nu(d*x) - d * K_{nu+1}(d*x)]
  return cxMul(phase, cxSub(cxScale(kv, nu / x), cxMul(EXP_PI_4, kv1)));
}

/**
 * Kelvin function `ber(x)` (1-arg, order 0) or `ber_nu(x)` (2-arg, arbitrary order `nu`).
 */
export function kelvinBer(x: f64): f64;
export function kelvinBer(nu: f64, x: f64): f64;
export function kelvinBer(a: f64, b?: f64): f64 {
  if (b === undefined) {
    if (Number.isNaN(a)) return NaN;
    if (Math.abs(a) <= 10) {
      return kelvinSeries(a, { term0: 1, denom: (k) => (2 * k + 1) * (2 * k + 2) });
    }
    return kelvinBeCx(0, a).re;
  }
  return kelvinBeCx(a, b).re;
}

/**
 * Kelvin function `bei(x)` (1-arg, order 0) or `bei_nu(x)` (2-arg, arbitrary order `nu`).
 */
export function kelvinBei(x: f64): f64;
export function kelvinBei(nu: f64, x: f64): f64;
export function kelvinBei(a: f64, b?: f64): f64 {
  if (b === undefined) {
    if (Number.isNaN(a)) return NaN;
    if (Math.abs(a) <= 10) {
      const halfX = a / 2;
      return kelvinSeries(a, { term0: halfX * halfX, denom: (k) => (2 * k + 2) * (2 * k + 3) });
    }
    return kelvinBeCx(0, a).im;
  }
  return kelvinBeCx(a, b).im;
}

/** Kelvin function `ker(x)` (1-arg, order 0) or `ker_nu(x)` (2-arg, arbitrary order `nu`). */
export function kelvinKer(x: f64): f64;
export function kelvinKer(nu: f64, x: f64): f64;
export function kelvinKer(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKeCx(0, a).re : kelvinKeCx(a, b).re;
}

/** Kelvin function `kei(x)` (1-arg, order 0) or `kei_nu(x)` (2-arg, arbitrary order `nu`). */
export function kelvinKei(x: f64): f64;
export function kelvinKei(nu: f64, x: f64): f64;
export function kelvinKei(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKeCx(0, a).im : kelvinKeCx(a, b).im;
}

/** Derivative of Kelvin `ber`: `ber'(x)` (1-arg) or `ber'_nu(x)` (2-arg). */
export function kelvinBerp(x: f64): f64;
export function kelvinBerp(nu: f64, x: f64): f64;
export function kelvinBerp(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinBepCx(0, a).re : kelvinBepCx(a, b).re;
}

/** Derivative of Kelvin `bei`: `bei'(x)` (1-arg) or `bei'_nu(x)` (2-arg). */
export function kelvinBeip(x: f64): f64;
export function kelvinBeip(nu: f64, x: f64): f64;
export function kelvinBeip(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinBepCx(0, a).im : kelvinBepCx(a, b).im;
}

/** Derivative of Kelvin `ker`: `ker'(x)` (1-arg) or `ker'_nu(x)` (2-arg). */
export function kelvinKerp(x: f64): f64;
export function kelvinKerp(nu: f64, x: f64): f64;
export function kelvinKerp(a: f64, b?: f64): f64 {
  return b === undefined ? kelvinKepCx(0, a).re : kelvinKepCx(a, b).re;
}

/**
 * `kei'(x)` for `0 < x <= 1` from the ascending series (derivative of DLMF 10.65.5). In
 * `Im(-e^{iπ/4} K_1(x e^{iπ/4}))` the term of order `1/x` cancels and takes the digits with it.
 */
function kelvinKeipSmall(x: f64): f64 {
  const q = (x * x) / 4;
  const logHalf = Math.log(x / 2);
  let sum = 0;
  // term = q^j / (j!)²; the odd j make bei and its companion, the even j make ber.
  let term = 1;
  let digamma = -eulergamma;
  for (let j = 1; j < 16; j++) {
    term *= q / (j * j);
    digamma += 1 / j;
    const sign = j % 4 === 1 || j % 4 === 0 ? 1 : -1;
    const rate = (2 * j * term) / x;
    if (j % 2 === 1) sum += sign * (rate * (digamma - logHalf) - term / x);
    else sum -= sign * (Math.PI / 4) * rate;
  }
  return sum;
}

/** Derivative of Kelvin `kei`: `kei'(x)` (1-arg) or `kei'_nu(x)` (2-arg). */
export function kelvinKeip(x: f64): f64;
export function kelvinKeip(nu: f64, x: f64): f64;
export function kelvinKeip(a: f64, b?: f64): f64 {
  if (b !== undefined) return kelvinKepCx(a, b).im;
  return a > 0 && a <= 1 ? kelvinKeipSmall(a) : kelvinKepCx(0, a).im;
}

/**
 * SciPy-compatible Kelvin function 4-tuple `[Be, Ke, Bep, Kep]` (order 0) matching
 * `scipy.special.kelvin(x)`:
 * - `Be  = ber(x)  + i * bei(x)`
 * - `Ke  = ker(x)  + i * kei(x)`
 * - `Bep = ber'(x) + i * bei'(x)`
 * - `Kep = ker'(x) + i * kei'(x)`
 */
export function kelvin(x: f64): [Complex, Complex, Complex, Complex] {
  if (typeof x !== 'number') {
    throw new TypeError(`kelvin: expected number, got ${typeof x}`);
  }
  const be = kelvinBeCx(0, x);
  const ke = kelvinKeCx(0, x);
  const bep = kelvinBepCx(0, x);
  const kep = kelvinKepCx(0, x);
  return [
    new Complex(be.re, be.im),
    new Complex(ke.re, ke.im),
    new Complex(bep.re, bep.im),
    new Complex(kep.re, kep.im),
  ];
}

// =============================================================================
// Barnes G-function
// =============================================================================

/** ln(Glaisher-Kinkelin constant A), to full double precision. */
const LN_GLAISHER_A = 0.248754477033784192937342748704521307739020497964;

/** Bernoulli numbers B_4, B_6, B_8, B_10 (used by the ln(G) asymptotic tail). */
const BERNOULLI_TAIL = [-1 / 30, 1 / 42, -1 / 30, 5 / 66];

/** Argument threshold (post-shift) above which the asymptotic expansion is machine-accurate. */
const BARNES_SHIFT_THRESHOLD = 16;

function lnBarnesGAsymptotic(y: f64): f64 {
  let sum =
    (y * y * Math.log(y)) / 2 -
    (3 * y * y) / 4 +
    (y / 2) * Math.log(2 * Math.PI) -
    Math.log(y) / 12 +
    (1 / 12 - LN_GLAISHER_A);
  let y2k = y * y;
  for (let k = 1; k <= BERNOULLI_TAIL.length; k++) {
    sum += BERNOULLI_TAIL[k - 1] / (4 * k * (k + 1) * y2k);
    y2k *= y * y;
  }
  return sum;
}

/**
 * Barnes G-function G(z), for real `z > 0`.
 */
export function barnesG(z: f64): f64 {
  if (z <= 0) {
    throw new Error('barnesG: only z > 0 is supported');
  }

  let shifted = z;
  let sumLgamma = 0;
  while (shifted < BARNES_SHIFT_THRESHOLD) {
    sumLgamma += _lgamma(shifted);
    shifted += 1;
  }
  const y = shifted - 1;
  const lnG = lnBarnesGAsymptotic(y) - sumLgamma;
  return Math.exp(lnG);
}
