/* eslint-disable no-loss-of-precision -- special-function constants are written at full precision. */
/**
 * Shared complex-pair arithmetic and complex analytic primitives (`Cx = { re, im }`)
 * for special-function kernels in `@danielsimonjr/mathts-core/special`.
 *
 * Uses plain `{ re, im }` records so core special kernels stay decoupled from the
 * boxed `Complex` class and avoid redundant allocations in inner loops.
 *
 * @packageDocumentation
 */

import {
  complexDivideParts,
  complexInverseParts,
} from '../../types/complex/elementary/division.js';
import { sinPiScalar, cosPiScalar } from '../sin-pi-gamma.js';

/** Plain Cartesian complex pair used by special-function kernels. */
export interface Cx {
  /** Real part. */
  re: number;
  /** Imaginary part. */
  im: number;
}

/** Construct a {@link Cx} pair from real and imaginary components. */
export function cx(re: number, im = 0): Cx {
  return { re, im };
}

/** Complex addition: `a + b`. */
export function cxAdd(a: Cx, b: Cx): Cx {
  return { re: a.re + b.re, im: a.im + b.im };
}

/** Complex subtraction: `a - b`. */
export function cxSub(a: Cx, b: Cx): Cx {
  return { re: a.re - b.re, im: a.im - b.im };
}

/** Complex negation: `-a`. */
export function cxNeg(a: Cx): Cx {
  return { re: -a.re, im: -a.im };
}

/** Complex conjugate: `conj(a)`. */
export function cxConj(a: Cx): Cx {
  return { re: a.re, im: -a.im };
}

/** Real scalar multiplication: `s * a`. */
export function cxScale(a: Cx, s: number): Cx {
  return { re: a.re * s, im: a.im * s };
}

/** Complex multiplication: `a * b`. */
export function cxMul(a: Cx, b: Cx): Cx {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

/** Complex division `a / b` via Smith's overflow-safe algorithm. */
export function cxDiv(a: Cx, b: Cx): Cx {
  const out = { re: 0, im: 0 };
  complexDivideParts(a.re, a.im, b.re, b.im, out);
  return out;
}

/** Complex reciprocal `1 / a` via Smith's overflow-safe algorithm. */
export function cxInv(a: Cx): Cx {
  const out = { re: 0, im: 0 };
  complexInverseParts(a.re, a.im, out);
  return out;
}

/** Complex modulus `|a| = hypot(re, im)`. */
export function cxAbs(a: Cx): number {
  return Math.hypot(a.re, a.im);
}

/** True when either component of `a` is `NaN`. */
export function cxIsNaN(a: Cx): boolean {
  return Number.isNaN(a.re) || Number.isNaN(a.im);
}

/** True when both components of `a` are finite. */
export function cxIsFinite(a: Cx): boolean {
  return Number.isFinite(a.re) && Number.isFinite(a.im);
}

/** Principal complex square root `sqrt(z)` with `Re >= 0` (overflow-safe). */
export function cxSqrt(z: Cx): Cx {
  const r = Math.hypot(z.re, z.im);
  if (r === 0) return { re: 0, im: 0 };
  if (z.re >= 0) {
    const t = Math.sqrt(0.5 * (r + z.re));
    return { re: t, im: z.im / (2 * t) };
  }
  const t = Math.sqrt(0.5 * (r - z.re));
  const im = z.im < 0 ? -t : t;
  return { re: z.im / (2 * im), im };
}

/** Complex exponential `exp(z) = e^re * (cos(im) + i sin(im))`. */
export function cxExp(z: Cx): Cx {
  if (z.im === 0) return { re: Math.exp(z.re), im: 0 };
  const r = Math.exp(z.re);
  return { re: r * Math.cos(z.im), im: r * Math.sin(z.im) };
}

/** Principal complex natural logarithm `ln(z)` with `Im in (-pi, pi]`. */
export function cxLog(z: Cx): Cx {
  return { re: Math.log(Math.hypot(z.re, z.im)), im: Math.atan2(z.im, z.re) };
}

/**
 * Principal complex logarithm matching mpmath on the negative real axis:
 * real negative values with `im === 0` (including `-0`) receive imaginary part `+pi`.
 */
export function cxLogCutAbove(z: Cx): Cx {
  if (z.im === 0 && z.re < 0) return { re: Math.log(-z.re), im: Math.PI };
  return { re: Math.log(Math.hypot(z.re, z.im)), im: Math.atan2(z.im, z.re) };
}

/** Principal complex power `base^exp`. */
export function cxPow(base: Cx, exp: Cx): Cx {
  if (base.re === 0 && base.im === 0) {
    if (exp.re === 0 && exp.im === 0) return { re: 1, im: 0 };
    if (exp.re > 0) return { re: 0, im: 0 };
    return { re: Infinity, im: 0 };
  }
  return cxExp(cxMul(exp, cxLog(base)));
}

/** Complex power using {@link cxLogCutAbove} so real negative bases map to `arg = +pi`. */
export function cxPowCut(base: Cx, exp: Cx): Cx {
  if (base.re === 0 && base.im === 0) {
    if (exp.re === 0 && exp.im === 0) return { re: 1, im: 0 };
    if (exp.re > 0) return { re: 0, im: 0 };
    return { re: Infinity, im: 0 };
  }
  return cxExp(cxMul(exp, cxLogCutAbove(base)));
}

/** Complex sine `sin(x + i y) = sin x cosh y + i cos x sinh y`. */
export function cxSin(z: Cx): Cx {
  return { re: Math.sin(z.re) * Math.cosh(z.im), im: Math.cos(z.re) * Math.sinh(z.im) };
}

/** Complex cosine `cos(x + i y) = cos x cosh y - i sin x sinh y`. */
export function cxCos(z: Cx): Cx {
  return { re: Math.cos(z.re) * Math.cosh(z.im), im: -Math.sin(z.re) * Math.sinh(z.im) };
}

/** Complex tangent `tan(z) = sin(z) / cos(z)`. */
export function cxTan(z: Cx): Cx {
  if (z.im > 20) return { re: 0, im: 1 };
  if (z.im < -20) return { re: 0, im: -1 };
  return cxDiv(cxSin(z), cxCos(z));
}

/** Complex hyperbolic sine `sinh(x + i y) = sinh x cos y + i cosh x sin y`. */
export function cxSinh(z: Cx): Cx {
  return { re: Math.sinh(z.re) * Math.cos(z.im), im: Math.cosh(z.re) * Math.sin(z.im) };
}

/** Complex hyperbolic cosine `cosh(x + i y) = cosh x cos y + i sinh x sin y`. */
export function cxCosh(z: Cx): Cx {
  return { re: Math.cosh(z.re) * Math.cos(z.im), im: Math.sinh(z.re) * Math.sin(z.im) };
}

/** Exact-reduced `sin(pi * z)` using `sinPiScalar`/`cosPiScalar` on the real part. */
export function cxSinPi(z: Cx): Cx {
  const s = sinPiScalar(z.re);
  const c = cosPiScalar(z.re);
  if (z.im === 0) return { re: s, im: 0 };
  const py = Math.PI * z.im;
  return { re: s * Math.cosh(py), im: c * Math.sinh(py) };
}

/** Exact-reduced `cos(pi * z)` using `sinPiScalar`/`cosPiScalar` on the real part. */
export function cxCosPi(z: Cx): Cx {
  const s = sinPiScalar(z.re);
  const c = cosPiScalar(z.re);
  if (z.im === 0) return { re: c, im: 0 };
  const py = Math.PI * z.im;
  return { re: c * Math.cosh(py), im: -s * Math.sinh(py) };
}

/** True when `z` is a real integer (within `tol`) that is `<= 0`. */
export function isNonPosInt(z: Cx, tol = 1e-13): boolean {
  return Math.abs(z.im) <= tol && z.re <= tol && Math.abs(z.re - Math.round(z.re)) <= tol;
}

/** True when `z` is a real integer (within `tol`). */
export function isNearInt(z: Cx, tol = 1e-13): boolean {
  return Math.abs(z.im) <= tol && Math.abs(z.re - Math.round(z.re)) <= tol;
}

// =============================================================================
// Complex Log-Gamma, Gamma, Reciprocal Gamma, Digamma, Hurwitz Zeta
// =============================================================================

const LANCZOS_G = 7;
const LANCZOS_C: readonly number[] = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

/**
 * Principal-branch complex log-gamma `ln Gamma(z)` via Lanczos (`g = 7`) and
 * Euler's reflection formula for `Re(z) < 0.5`.
 *
 * Continuous from the upper half-plane along the negative real axis (matching
 * `scipy.special.loggamma` and `mpmath.loggamma`).
 */
export function cxLgamma(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: Infinity, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im === 0 && z.re <= 0 && Number.isInteger(z.re)) {
    return { re: Infinity, im: 0 };
  }
  if (z.re < 0.5) {
    // Reflection: loggamma(z) = ln(pi) - log(sin(pi*z)) - loggamma(1 - z),
    // tracking winding along the negative real axis so Im matches the principal branch
    // (continuous from the upper half-plane, matching scipy.special.loggamma / mpmath.loggamma).
    const refl = cxLgamma({ re: 1 - z.re, im: -z.im });
    const lnSin = logSinPiPrincipal(z.re, z.im);
    return {
      re: Math.log(Math.PI) - lnSin.re - refl.re,
      im: -lnSin.im - refl.im,
    };
  }
  const x: Cx = { re: z.re - 1, im: z.im };
  let sum: Cx = { re: LANCZOS_C[0], im: 0 };
  for (let i = 1; i < LANCZOS_C.length; i++) {
    const term = cxDiv({ re: LANCZOS_C[i], im: 0 }, { re: x.re + i, im: x.im });
    sum = { re: sum.re + term.re, im: sum.im + term.im };
  }
  const t: Cx = { re: x.re + LANCZOS_G + 0.5, im: x.im };
  const lnT = cxLog(t);
  const lnSum = cxLog(sum);
  const half: Cx = { re: x.re + 0.5, im: x.im };
  const p = cxMul(half, lnT);
  return {
    re: 0.5 * Math.log(2 * Math.PI) + p.re - t.re + lnSum.re,
    im: p.im - t.im + lnSum.im,
  };
}

/**
 * Analytic branch of `ln(sin(pi * (x + i y)))` continuous in the upper and lower
 * half-planes with `Im -> +0` on `(0, 1)`, matching `scipy.special.loggamma` and `mpmath`.
 */
function logSinPiPrincipal(x: number, y: number): Cx {
  // Handle large |y| directly without cosh/sinh overflow:
  // sin(pi*(x + i*y)) = (exp(i*pi*x - pi*y) - exp(-i*pi*x + pi*y)) / (2i)
  const k = Math.floor(x);
  const f = x - k; // f in [0, 1)
  if (y === 0) {
    // On the real axis x < 0.5, continuous from upper half-plane:
    // Each crossing of an integer pole adds +pi to Im(ln(sin(pi*z))) going left
    // (so -ln(sin) decreases by pi at each negative integer: Im(loggamma(-2.5)) = -3*pi).
    const s = sinPiScalar(f);
    // For k = 0 (x in (0, 0.5)), s > 0 and Im = 0.
    // For k = -1 (x in (-1, 0)), sin(pi*x) < 0 and upper half-plane gives Im = +pi.
    // In general for k <= -1, Im(ln sin(pi*z)) = -k * pi (so -Im = k * pi).
    return { re: Math.log(Math.abs(s)), im: -k * Math.PI };
  }
  const absY = Math.abs(y);
  if (absY > 100) {
    // For y > 0: sin(pi*z) ~ (i/2) * exp(pi*y - i*pi*x) = 0.5 * exp(pi*y + i*(pi/2 - pi*x))
    // For y < 0: sin(pi*z) ~ (-i/2) * exp(-pi*y + i*pi*x) = 0.5 * exp(-pi*y + i*(-pi/2 + pi*x))
    const re = Math.PI * absY - Math.LN2;
    const im = y > 0 ? Math.PI * (0.5 - x) : Math.PI * (x - 0.5);
    return { re, im };
  }
  // Exact sin(pi*(f + i*y)) where f in [0, 1): its Im has sign of cos(pi*f)*sinh(pi*y),
  // and Re = sin(pi*f)*cosh(pi*y) >= 0, so atan2 lies in [-pi/2, pi/2] (principal).
  // Adding the winding for k: sin(pi*(k + f + i*y)) = (-1)^k * sin(pi*(f + i*y)).
  // As z moves left with y > 0 (resp. y < 0), phase shifts by -k*pi (resp. +k*pi).
  const sf = cxSinPi({ re: f, im: y });
  const base = cxLog(sf);
  const winding = y > 0 ? -k * Math.PI : k * Math.PI;
  return { re: base.re, im: base.im + winding };
}

/** Complex Gamma function `Gamma(z)`. */
export function cxGamma(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: Infinity, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im === 0 && z.re <= 0 && Number.isInteger(z.re)) {
    return { re: Infinity, im: 0 };
  }
  if (z.re < 0.5) {
    const denom = cxMul(cxSinPi(z), cxGamma({ re: 1 - z.re, im: -z.im }));
    return cxDiv({ re: Math.PI, im: 0 }, denom);
  }
  return cxExp(cxLgamma(z));
}

/** Complex reciprocal Gamma function `1 / Gamma(z)` (entire; 0 at non-positive integers). */
export function cxRgamma(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: 0, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im === 0 && z.re <= 0 && Number.isInteger(z.re)) {
    return { re: 0, im: 0 };
  }
  if (z.re < 0.5) {
    return cxMul(cxScale(cxSinPi(z), 1 / Math.PI), cxGamma({ re: 1 - z.re, im: -z.im }));
  }
  return cxExp(cxNeg(cxLgamma(z)));
}

/** Complex digamma function `psi(z) = Gamma'(z) / Gamma(z)`. */
export function cxDigamma(z: Cx): Cx {
  if (cxIsNaN(z)) return { re: NaN, im: NaN };
  if (!cxIsFinite(z)) {
    if (z.im === 0 && z.re === Infinity) return { re: Infinity, im: 0 };
    return { re: NaN, im: NaN };
  }
  if (z.im === 0 && z.re <= 0 && Number.isInteger(z.re)) {
    return { re: NaN, im: NaN };
  }
  if (z.re < 0.5) {
    const cotPiZ = cxDiv(cxCosPi(z), cxSinPi(z));
    return cxSub(cxDigamma({ re: 1 - z.re, im: -z.im }), cxScale(cotPiZ, Math.PI));
  }
  let res: Cx = { re: 0, im: 0 };
  let v: Cx = { re: z.re, im: z.im };
  while (v.re < 10) {
    res = cxSub(res, cxInv(v));
    v = { re: v.re + 1, im: v.im };
  }
  const inv = cxInv(v);
  const inv2 = cxMul(inv, inv);
  // Asymptotic Bernoulli tail: -sum B_{2k} / (2k * v^{2k})
  let poly: Cx = { re: 1 / 12, im: 0 };
  const coeffs = [691 / 32760, 1 / 132, 1 / 240, 1 / 252, 1 / 120, 1 / 12];
  for (let i = 0; i < coeffs.length; i++) {
    poly = cxSub({ re: coeffs[i], im: 0 }, cxMul(inv2, poly));
  }
  return cxSub(cxAdd(res, cxSub(cxLog(v), cxScale(inv, 0.5))), cxMul(inv2, poly));
}

const BERNOULLI_EVEN: readonly number[] = [
  1 / 6,
  -1 / 30,
  1 / 42,
  -1 / 30,
  5 / 66,
  -691 / 2730,
  7 / 6,
  -3617 / 510,
  43867 / 798,
  -174611 / 330,
  854513 / 138,
  -236364091 / 2730,
  8553103 / 6,
  -23749461029 / 870,
  8615841276005 / 14322,
  -7709321041217 / 510,
];

/**
 * Complex Hurwitz zeta function `zeta(s, a)` via Euler-Maclaurin summation.
 *
 * Valid for all complex `s != 1` and `a` not a non-positive integer.
 */
export function cxHurwitzZeta(s: Cx, a: Cx): Cx {
  if (cxIsNaN(s) || cxIsNaN(a) || !cxIsFinite(s) || !cxIsFinite(a)) {
    return { re: NaN, im: NaN };
  }
  if (cxAbs(cxSub(s, { re: 1, im: 0 })) < 1e-15) return { re: Infinity, im: 0 };
  let prefix: Cx = { re: 0, im: 0 };
  let aa: Cx = { re: a.re, im: a.im };
  const negS = cxNeg(s);
  let shiftSteps = 0;
  while (aa.re <= 0) {
    if (cxAbs(aa) < 1e-15) return { re: Infinity, im: 0 };
    prefix = cxAdd(prefix, cxPow(aa, negS));
    aa = { re: aa.re + 1, im: aa.im };
    if (++shiftSteps > 500) break;
  }
  // For non-positive integer s = -m (0 <= m <= 30), Euler-Maclaurin terminates
  // identically as the exact Bernoulli polynomial -B_{m+1}(a)/(m+1) with N = 0 (zero cancellation).
  const isSmallNonPosInt = s.im === 0 && s.re <= 0 && s.re >= -30 && Number.isInteger(s.re);
  const N = isSmallNonPosInt ? 0 : Math.min(200, Math.max(24, Math.ceil(cxAbs(s) * 0.85) + 20));
  let total = prefix;
  for (let k = 0; k < N; k++) {
    total = cxAdd(total, cxPow({ re: aa.re + k, im: aa.im }, negS));
  }
  const v: Cx = { re: aa.re + N, im: aa.im };
  const vMs = cxPow(v, negS);
  const sMinus1: Cx = { re: s.re - 1, im: s.im };
  total = cxAdd(total, cxAdd(cxDiv(cxMul(v, vMs), sMinus1), cxScale(vMs, 0.5)));
  const invV = cxInv(v);
  const invV2 = cxMul(invV, invV);
  let f = cxScale(cxMul(cxMul(s, vMs), invV), 0.5);
  let prev = Infinity;
  const maxK = isSmallNonPosInt
    ? Math.min(BERNOULLI_EVEN.length, Math.floor((1 - s.re) / 2))
    : BERNOULLI_EVEN.length;
  for (let k = 1; k <= maxK; k++) {
    const term = cxScale(f, BERNOULLI_EVEN[k - 1]);
    const mag = cxAbs(term);
    if (!isSmallNonPosInt && mag > prev && k > 2) break;
    total = cxAdd(total, term);
    prev = mag;
    if (!isSmallNonPosInt && mag <= 1e-16 * Math.max(cxAbs(total), 1e-300)) break;
    const fac = cxMul({ re: s.re + 2 * k - 1, im: s.im }, { re: s.re + 2 * k, im: s.im });
    f = cxScale(cxMul(cxMul(f, fac), invV2), 1 / ((2 * k + 1) * (2 * k + 2)));
  }
  return total;
}

/**
 * Complex Riemann zeta function `zeta(s)` via Hurwitz zeta and Riemann's
 * functional reflection equation for `Re(s) < 0`.
 */
export function cxZeta(s: Cx): Cx {
  if (cxIsNaN(s) || !cxIsFinite(s)) return { re: NaN, im: NaN };
  if (cxAbs(cxSub(s, { re: 1, im: 0 })) < 1e-15) return { re: Infinity, im: 0 };
  if (s.im === 0 && s.re < 0 && Number.isInteger(s.re) && Math.round(s.re) % 2 === 0) {
    return { re: 0, im: 0 };
  }
  if (s.re < 0) {
    const oneMinusS: Cx = { re: 1 - s.re, im: -s.im };
    const logPref = cxAdd(
      cxAdd(cxScale(s, Math.LN2), cxScale({ re: s.re - 1, im: s.im }, Math.log(Math.PI))),
      cxLgamma(oneMinusS)
    );
    return cxMul(
      cxMul(cxExp(logPref), cxSinPi(cxScale(s, 0.5))),
      cxHurwitzZeta(oneMinusS, { re: 1, im: 0 })
    );
  }
  return cxHurwitzZeta(s, { re: 1, im: 0 });
}
