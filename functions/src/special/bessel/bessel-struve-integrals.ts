/**
 * Integrals of the order-0 Bessel, modified Bessel, Airy and Struve functions
 * (`scipy.special` `itj0y0`, `iti0k0`, `it2j0y0`, `it2i0k0`, `itairy`, `itstruve0`, `it2struve0`,
 * `itmodstruve0`).
 *
 * Two complex integrals give every oscillating or decaying case:
 *
 *   F1(z) = ∫_z^∞ K_nu(w) dw       F2(z) = ∫_z^∞ K_0(w)/w dw
 *
 * On `z = -ix` they hold the integrals of `J_0 + i Y_0` over `(x, ∞)`, because
 * `H1_0(t) = (2/(πi)) K_0(-it)`. The path runs parallel to the positive real axis, where `K_nu`
 * decays, so nothing cancels at a large `x`. For `|z| < 3` ascending series are used. The
 * integrals of the growing functions `I_0`, `Bi` and `L_0` are power series with positive terms.
 *
 * SciPy follows the specfun library, whose `itairy` and `itj0y0` have errors near 1e-6 and 1e-14.
 * The values here agree with mpmath to about 1e-14.
 *
 * @packageDocumentation
 */

import {
  besselKeCx,
  cxAdd,
  cxDiv,
  cxExp,
  cxLog,
  cxMul,
  cxScale,
  cxSub,
  gammaNumber,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { expIntegralE1 } from '../integrals-and-elliptic/exp-integrals.js';
import { eulergamma } from '../gamma-zeta/everyday-scalars.js';
import { realArgument } from '../elementwise-args.js';

const ZERO: Cx = { re: 0, im: 0 };

/** Below this modulus the ascending series lose less than two digits. */
const SERIES_LIMIT = 3;
const MAX_SERIES_TERMS = 2000;

/** Step and half-width of the exp-sinh rule; the step gives an error below 1e-16. */
const EXP_SINH_STEP = 0.0625;
const EXP_SINH_RANGE = 4.5;

/** `e^z ∫_z^∞ K_nu(w) g(w) dw` by an exp-sinh rule in `w = z + s`, `s > 0`. */
function scaledTailCx(nu: number, z: Cx, overW: boolean): Cx {
  const order: Cx = { re: nu, im: 0 };
  let sum = ZERO;
  for (let t = -EXP_SINH_RANGE; t <= EXP_SINH_RANGE; t += EXP_SINH_STEP) {
    const s = Math.exp((Math.PI / 2) * Math.sinh(t));
    if (s > 745) break;
    const weight = Math.exp(-s) * s * (Math.PI / 2) * Math.cosh(t) * EXP_SINH_STEP;
    if (weight < 1e-300) continue;
    const w: Cx = { re: z.re + s, im: z.im };
    const k = besselKeCx(order, w);
    sum = cxAdd(sum, cxScale(overW ? cxDiv(k, w) : k, weight));
  }
  return sum;
}

/** `∫_z^∞ K_nu(w) dw` for `|z| >= 3`, `Re z >= 0`. */
function kTailCx(nu: number, z: Cx): Cx {
  return cxMul(cxExp({ re: -z.re, im: -z.im }), scaledTailCx(nu, z, false));
}

/** `∫_z^∞ K_0(w)/w dw` for `|z| >= 3`, `Re z >= 0`. */
function kOverTailCx(z: Cx): Cx {
  return cxMul(cxExp({ re: -z.re, im: -z.im }), scaledTailCx(0, z, true));
}

/** `∫_0^z K_0(w) dw` from the ascending series of `K_0` (DLMF 10.31.2), for small `|z|`. */
function kHeadSeriesCx(z: Cx): Cx {
  const quarter = cxScale(cxMul(z, z), 0.25);
  const log = cxLog(cxScale(z, 0.5));
  let power: Cx = { re: 1, im: 0 };
  let harmonic = 0;
  let sum = ZERO;
  for (let k = 0; k < MAX_SERIES_TERMS; k++) {
    if (k > 0) {
      power = cxScale(cxMul(power, quarter), 1 / (k * k));
      harmonic += 1 / k;
    }
    const c = 1 / (2 * k + 1);
    const bracket: Cx = { re: harmonic - eulergamma + c - log.re, im: -log.im };
    const term = cxScale(cxMul(power, bracket), c);
    sum = cxAdd(sum, term);
    if (Math.hypot(term.re, term.im) < 1e-18 * Math.hypot(sum.re, sum.im)) break;
  }
  return cxMul(z, sum);
}

/** `∫_z^∞ K_0(w)/w dw` from the ascending series of `K_0`, for small `|z|`. */
function kOverSeriesCx(z: Cx): Cx {
  const quarter = cxScale(cxMul(z, z), 0.25);
  const log = cxLog(cxScale(z, 0.5));
  const shifted: Cx = { re: log.re + eulergamma, im: log.im };
  const lead = cxScale(cxMul(shifted, shifted), 0.5);
  let sum: Cx = { re: lead.re + (Math.PI * Math.PI) / 24, im: lead.im };
  let power: Cx = { re: 1, im: 0 };
  let harmonic = 0;
  for (let k = 1; k < MAX_SERIES_TERMS; k++) {
    power = cxScale(cxMul(power, quarter), 1 / (k * k));
    harmonic += 1 / k;
    const c = 1 / (2 * k);
    const bracket: Cx = { re: harmonic - eulergamma + c - log.re, im: -log.im };
    const term = cxScale(cxMul(power, bracket), c);
    sum = cxSub(sum, term);
    if (Math.hypot(term.re, term.im) < 1e-18 * Math.hypot(sum.re, sum.im)) break;
  }
  return sum;
}

/** Sum of the positive series `Σ term_k weight(k)` with `term_k = term_{k-1} ratio(k)`. */
function positiveSeries(
  first: number,
  from: number,
  ratio: (k: number) => number,
  weight: (k: number) => number
): number {
  let term = first;
  let sum = first * weight(from);
  for (let k = from + 1; k < from + 20_000; k++) {
    term *= ratio(k);
    const add = term * weight(k);
    sum += add;
    if (add <= 1e-17 * sum) break;
    if (sum === Infinity) return Infinity;
  }
  return sum;
}

/**
 * Integrals of the Bessel functions of order 0 (`scipy.special.itj0y0`).
 *
 * @param x - Real upper limit
 * @returns `[∫_0^x J_0(t) dt, ∫_0^x Y_0(t) dt]`; the second value is NaN for `x < 0`
 * @example
 * itj0y0(1) // [0.9197304100897602, -0.637069376607422]
 */
export function itj0y0(x: number): [number, number] {
  const v = realArgument('itj0y0', 'x', x);
  if (Number.isNaN(v)) return [NaN, NaN];
  if (v === 0) return [0, 0];
  if (v < 0) return [-itj0y0(-v)[0], NaN];
  if (v === Infinity) return [1, 0];
  const z: Cx = { re: 0, im: -v };
  const scale = 2 / Math.PI;
  if (v < SERIES_LIMIT) {
    const head = kHeadSeriesCx(z);
    return [scale * head.re, scale * head.im];
  }
  const tail = kTailCx(0, z);
  return [1 - scale * tail.re, -scale * tail.im];
}

/**
 * Integrals of the modified Bessel functions of order 0 (`scipy.special.iti0k0`).
 *
 * @param x - Real upper limit
 * @returns `[∫_0^x I_0(t) dt, ∫_0^x K_0(t) dt]`; the second value is NaN for `x < 0`
 * @example
 * iti0k0(1) // [1.0865210970235898, 1.2425098486237783]
 */
export function iti0k0(x: number): [number, number] {
  const v = realArgument('iti0k0', 'x', x);
  if (Number.isNaN(v)) return [NaN, NaN];
  if (v === 0) return [0, 0];
  if (v < 0) return [-iti0k0(-v)[0], NaN];
  if (v === Infinity) return [Infinity, Math.PI / 2];
  const quarter = (v * v) / 4;
  const i0 = positiveSeries(
    v,
    0,
    (k) => quarter / (k * k),
    (k) => 1 / (2 * k + 1)
  );
  const z: Cx = { re: v, im: 0 };
  const k0 = v < SERIES_LIMIT ? kHeadSeriesCx(z).re : Math.PI / 2 - kTailCx(0, z).re;
  return [i0, k0];
}

/**
 * Integrals related to the Bessel functions of order 0 (`scipy.special.it2j0y0`).
 *
 * @param x - Real limit
 * @returns `[∫_0^x (1 - J_0(t))/t dt, ∫_x^∞ Y_0(t)/t dt]`; the second value is `-Infinity` at 0
 *   (scipy returns -1e300) and NaN for `x < 0`
 * @example
 * it2j0y0(1) // [0.12116524699506871, 0.39527290169929336]
 */
export function it2j0y0(x: number): [number, number] {
  const v = realArgument('it2j0y0', 'x', x);
  if (Number.isNaN(v)) return [NaN, NaN];
  if (v === 0) return [0, -Infinity];
  if (v < 0) return [it2j0y0(-v)[0], NaN];
  if (v === Infinity) return [Infinity, 0];
  const z: Cx = { re: 0, im: -v };
  const tail = v < SERIES_LIMIT ? kOverSeriesCx(z) : kOverTailCx(z);
  // (2/(πi)) F2(-ix) = ∫_x^∞ (J_0 + i Y_0)/t dt
  const y = (-2 / Math.PI) * tail.re;
  if (v < SERIES_LIMIT) {
    // The direct series keeps the relative precision at a small x.
    let term = 1;
    let sum = 0;
    for (let k = 1; k < MAX_SERIES_TERMS; k++) {
      term *= -(v * v) / (4 * k * k);
      const add = -term / (2 * k);
      sum += add;
      if (Math.abs(add) <= 1e-18 * Math.abs(sum)) break;
    }
    return [sum, y];
  }
  return [Math.log(v / 2) + eulergamma + (2 / Math.PI) * tail.im, y];
}

/**
 * Integrals related to the modified Bessel functions of order 0 (`scipy.special.it2i0k0`).
 *
 * @param x - Real limit
 * @returns `[∫_0^x (I_0(t) - 1)/t dt, ∫_x^∞ K_0(t)/t dt]`; the second value is `Infinity` at 0
 *   (scipy returns 1e300) and NaN for `x < 0`
 * @example
 * it2i0k0(1) // [0.12897944249456852, 0.2085182909001295]
 */
export function it2i0k0(x: number): [number, number] {
  const v = realArgument('it2i0k0', 'x', x);
  if (Number.isNaN(v)) return [NaN, NaN];
  if (v === 0) return [0, Infinity];
  if (v < 0) return [it2i0k0(-v)[0], NaN];
  if (v === Infinity) return [Infinity, 0];
  const quarter = (v * v) / 4;
  const i0 = positiveSeries(
    quarter,
    1,
    (k) => quarter / (k * k),
    (k) => 1 / (2 * k)
  );
  const z: Cx = { re: v, im: 0 };
  return [i0, (v < SERIES_LIMIT ? kOverSeriesCx(z) : kOverTailCx(z)).re];
}

/** `Ai(0)` and `-Ai'(0)`; `Bi(0) = √3 Ai(0)` and `Bi'(0) = -√3 Ai'(0)` (DLMF 9.2.3-9.2.6). */
const AIRY_C1 = 1 / (Math.pow(3, 2 / 3) * gammaNumber(2 / 3));
const AIRY_C2 = 1 / (Math.pow(3, 1 / 3) * gammaNumber(1 / 3));

/** Below this `|x|` the two Maclaurin series of the Airy integrals lose less than two digits. */
const AIRY_SERIES_LIMIT = 2.2;

/** The integrals over `(0, x)` of the two Maclaurin solutions `f` and `g` of DLMF 9.4.1-9.4.4. */
function airyIntegralSeries(x: number): [number, number] {
  const x3 = x * x * x;
  let ft = 1;
  let gt = x;
  let f = 1;
  let g = x / 2;
  for (let k = 1; k < 2000; k++) {
    ft *= x3 / ((3 * k - 1) * (3 * k));
    gt *= x3 / (3 * k * (3 * k + 1));
    const fa = ft / (3 * k + 1);
    const ga = gt / (3 * k + 2);
    f += fa;
    g += ga;
    if (Math.abs(fa) <= 1e-18 * Math.abs(f) && Math.abs(ga) <= 1e-18 * Math.abs(g)) break;
    if (f === Infinity || g === Infinity) return [Infinity, Infinity];
  }
  return [x * f, x * g];
}

/**
 * Integrals of the Airy functions (`scipy.special.itairy`).
 *
 * @param x - Real upper limit
 * @returns `[∫_0^x Ai(t) dt, ∫_0^x Bi(t) dt, ∫_0^x Ai(-t) dt, ∫_0^x Bi(-t) dt]`
 * @example
 * itairy(1)
 * // [0.23631734191710949, 0.8727691167380077, 0.4656739885104434, 0.3730050096342943]
 */
export function itairy(x: number): [number, number, number, number] {
  const v = realArgument('itairy', 'x', x);
  if (Number.isNaN(v)) return [NaN, NaN, NaN, NaN];
  if (v === 0) return [0, 0, 0, 0];
  if (v < 0) {
    const [ai, bi, aiNeg, biNeg] = itairy(-v);
    return [-aiNeg, -biNeg, -ai, -bi];
  }
  if (v === Infinity) return [1 / 3, Infinity, 2 / 3, 0];
  const [f, g] = airyIntegralSeries(v);
  const bi = Math.sqrt(3) * (AIRY_C1 * f + AIRY_C2 * g);
  if (v < AIRY_SERIES_LIMIT) {
    const [fn, gn] = airyIntegralSeries(-v);
    return [
      AIRY_C1 * f - AIRY_C2 * g,
      bi,
      -(AIRY_C1 * fn - AIRY_C2 * gn),
      -Math.sqrt(3) * (AIRY_C1 * fn + AIRY_C2 * gn),
    ];
  }
  // Ai(t) = (1/π) √(t/3) K_{1/3}(ζ) and Ai(-t) + i Bi(-t) = 2 e^{πi/3} Ai(t e^{πi/3}), with
  // ζ = (2/3) t^{3/2} (DLMF 9.6.2, 9.2.11), turn the tails into F1 at ζ and iζ.
  const zeta = (2 / 3) * v * Math.sqrt(v);
  const scale = 1 / (Math.PI * Math.sqrt(3));
  const decay = kTailCx(1 / 3, { re: zeta, im: 0 });
  const wave = kTailCx(1 / 3, { re: 0, im: zeta });
  return [1 / 3 - scale * decay.re, bi, 2 / 3 - 2 * scale * wave.re, -2 * scale * wave.im];
}

/** `(2/π) ∫_{-∞}^{∞} g(e^u) du` by the trapezoidal rule, for `g` that decays at both ends. */
function logTrapezoid(g: (s: number) => number): number {
  const h = 0.125;
  let sum = 0;
  for (let i = -320; i <= 320; i++) sum += g(Math.exp(i * h));
  return (2 / Math.PI) * h * sum;
}

/**
 * Integral of the Struve function of order 0 (`scipy.special.itstruve0`): `∫_0^x H_0(t) dt`.
 *
 * `H_0 - Y_0` is a Laplace integral (DLMF 11.5.2), so for `x >= 3` the result is the integral of
 * `Y_0` plus a positive integral.
 *
 * @param x - Real upper limit (the result is even in `x`)
 * @returns The integral
 * @example
 * itstruve0(1) // 0.3010904267080555
 */
export function itstruve0(x: number): number {
  const v = Math.abs(realArgument('itstruve0', 'x', x));
  if (Number.isNaN(v)) return NaN;
  if (v === Infinity) return Infinity;
  if (v < SERIES_LIMIT) {
    let term = 1;
    let sum = 0.5;
    for (let k = 1; k < MAX_SERIES_TERMS; k++) {
      term *= -(v * v) / ((2 * k + 1) * (2 * k + 1));
      const add = term / (2 * k + 2);
      sum += add;
      if (Math.abs(add) <= 1e-18 * sum) break;
    }
    return (2 / Math.PI) * v * v * sum;
  }
  return itj0y0(v)[1] + logTrapezoid((s) => -Math.expm1(-v * s) / Math.hypot(1, s));
}

/**
 * Integral related to the Struve function of order 0 (`scipy.special.it2struve0`):
 * `∫_x^∞ H_0(t)/t dt`.
 *
 * @param x - Real lower limit; for `x < 0` the value is `π - it2struve0(-x)`
 * @returns The integral (`π/2` at 0)
 * @example
 * it2struve0(1) // 0.9571973506383525
 */
export function it2struve0(x: number): number {
  const v = realArgument('it2struve0', 'x', x);
  if (Number.isNaN(v)) return NaN;
  if (v < 0) return Math.PI - it2struve0(-v);
  if (v === Infinity) return 0;
  if (v < SERIES_LIMIT) {
    let term = 1;
    let sum = 1;
    for (let k = 1; k < MAX_SERIES_TERMS; k++) {
      term *= -(v * v) / ((2 * k + 1) * (2 * k + 1));
      const add = term / (2 * k + 1);
      sum += add;
      if (Math.abs(add) <= 1e-18 * sum) break;
    }
    return Math.PI / 2 - (2 / Math.PI) * v * sum;
  }
  return it2j0y0(v)[1] + logTrapezoid((s) => (expIntegralE1(v * s) * s) / Math.hypot(1, s));
}

/**
 * Integral of the modified Struve function of order 0 (`scipy.special.itmodstruve0`):
 * `∫_0^x L_0(t) dt`.
 *
 * @param x - Real upper limit (the result is even in `x`)
 * @returns The integral
 * @example
 * itmodstruve0(1) // 0.3364726286440384
 */
export function itmodstruve0(x: number): number {
  const v = Math.abs(realArgument('itmodstruve0', 'x', x));
  if (Number.isNaN(v)) return NaN;
  if (v === 0) return 0;
  if (v === Infinity) return Infinity;
  const v2 = v * v;
  return (
    (2 / Math.PI) *
    v2 *
    positiveSeries(
      1,
      0,
      (k) => v2 / ((2 * k + 1) * (2 * k + 1)),
      (k) => 1 / (2 * k + 2)
    )
  );
}
