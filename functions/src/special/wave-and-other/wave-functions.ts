/**
 * Advanced niche special functions: the Riemann–Siegel Z-function, the Lerch
 * transcendent, the parabolic-cylinder function D_ν, and the regular Coulomb
 * wave function F_L.
 *
 * These follow the same plain-exported-function pattern as `polylog-struve-kelvin-barnes.ts` and
 * `hypergeometric.ts` — pure real-valued `number -> number` math with no
 * typed-function array/WASM dispatch overloads. Each is oracle-pinned against
 * `mpmath` (dps=30) in `functions/tests/special/wave-and-other/gap-special-wave-oracle.test.ts`.
 *
 * The self-contained complex-arithmetic helpers here (complex log-gamma via
 * Lanczos, and a critical-line Borwein ζ evaluator) exist so these functions
 * stay pure `number`-in/`number`-out and do not need the factory `zeta`
 * (which requires a full math instance with a Complex constructor).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { complexDivideParts, complexInverseParts } from '@danielsimonjr/mathts-core/internal';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxGamma,
  cxHurwitzZeta,
  cxIsFinite,
  cxIsNaN,
  cxLogCutAbove,
  cxMul,
  cxNeg,
  cxPow,
  cxScale,
  cxSub,
  isNearInt,
  type Cx as CoreCx,
} from '@danielsimonjr/mathts-core/special';
import { _lgamma, rgammaScalar } from '../../wasm/special/scalars.js';
import { hyp1f1, hyp2f1 } from '../integrals-and-elliptic/hypergeometric.js';
import { polylog } from './polylog-struve-kelvin-barnes.js';
import { MAX_SIEGEL_Z_T, assertLoopOrder } from '../../shared/limits.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** A complex value as an explicit real/imaginary pair. */
interface Cx {
  re: f64;
  im: f64;
}

/** Relative convergence tolerance: stop once |term| < RELTOL * |sum|. */
const RELTOL = 1e-16;

// =============================================================================
// Minimal complex-arithmetic helpers (real/imaginary pairs)
// =============================================================================

function cMul(a: Cx, b: Cx): Cx {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

/** 1/a by the core kernel (Smith's method; no overflow or underflow in |a|²). */
function cInv(a: Cx): Cx {
  const out = { re: 0, im: 0 };
  complexInverseParts(a.re, a.im, out);
  return out;
}

function cAdd(a: Cx, b: Cx): Cx {
  return { re: a.re + b.re, im: a.im + b.im };
}

/** a/b by the core kernel behind `Complex.divide` (correctly rounded in the common range). */
function cDiv(a: Cx, b: Cx): Cx {
  const out = { re: 0, im: 0 };
  complexDivideParts(a.re, a.im, b.re, b.im, out);
  return out;
}

/** Complex modulus |a|. */
function cAbs(a: Cx): f64 {
  return Math.hypot(a.re, a.im);
}

/** Complex natural logarithm (principal branch). */
function cLog(a: Cx): Cx {
  return { re: 0.5 * Math.log(a.re * a.re + a.im * a.im), im: Math.atan2(a.im, a.re) };
}

/** Complex sine, sin(x + iy) = sin x cosh y + i cos x sinh y. */
function cSin(a: Cx): Cx {
  return { re: Math.sin(a.re) * Math.cosh(a.im), im: Math.cos(a.re) * Math.sinh(a.im) };
}

// Lanczos g=7, n=9 — identical coefficients to `_lgamma` in wasm/special/log-gamma-dd.ts, used
// here for the *complex* log-gamma needed by the Riemann–Siegel theta and the
// Coulomb normalization constant.
const LANCZOS_G = 7;
const LANCZOS_C = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

/**
 * Complex log-gamma ln Γ(z) via the Lanczos approximation, with the reflection
 * formula ln Γ(z) = ln(π / sin(π z)) − ln Γ(1 − z) for Re(z) < 1/2.
 */
function lnGammaComplex(z: Cx): Cx {
  if (z.re < 0.5) {
    const sinPiZ = cSin({ re: Math.PI * z.re, im: Math.PI * z.im });
    const lnSin = cLog(sinPiZ);
    const rest = lnGammaComplex({ re: 1 - z.re, im: -z.im });
    return { re: Math.log(Math.PI) - lnSin.re - rest.re, im: -lnSin.im - rest.im };
  }
  const x: Cx = { re: z.re - 1, im: z.im };
  let sum: Cx = { re: LANCZOS_C[0], im: 0 };
  for (let i = 1; i < LANCZOS_G + 2; i++) {
    const term = cDiv({ re: LANCZOS_C[i], im: 0 }, { re: x.re + i, im: x.im });
    sum = { re: sum.re + term.re, im: sum.im + term.im };
  }
  const t: Cx = { re: x.re + LANCZOS_G + 0.5, im: x.im };
  const lnT = cLog(t);
  const lnSum = cLog(sum);
  const half: Cx = { re: x.re + 0.5, im: x.im };
  const p = cMul(half, lnT);
  return {
    re: 0.5 * Math.log(2 * Math.PI) + p.re - t.re + lnSum.re,
    im: p.im - t.im + lnSum.im,
  };
}

/** Factorial of a small nonnegative integer (double-precision beyond ~18). */
function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

// =============================================================================
// Riemann–Siegel Z-function
// =============================================================================

/**
 * Riemann–Siegel theta function θ(t) = arg Γ(1/4 + it/2) − (t/2) ln π,
 * evaluated exactly through the complex log-gamma (valid for all t > 0, unlike
 * the classical asymptotic series which degrades below t ≈ 10).
 */
function riemannSiegelTheta(t: f64): f64 {
  const lg = lnGammaComplex({ re: 0.25, im: t / 2 });
  return lg.im - (t / 2) * Math.log(Math.PI);
}

/**
 * Borwein `d_k(n)` coefficient (Gourdon–Sebah form, matching the factory
 * `zeta`'s series): d_k(n) = n · (k + Σ_{j=k}^{n} (n+j−1)! 4^j / ((n−j)! (2j)!)).
 */
function borweinD(k: number, n: number): number {
  let S = k;
  for (let j = k; j <= n; j++) {
    S += (factorial(n + j - 1) * Math.pow(4, j)) / (factorial(n - j) * factorial(2 * j));
  }
  return n * S;
}

/** Borwein term count for zeta(1/2 + it). */
function borweinTerms(t: f64): number {
  return Math.round(1.3 * 20 + 0.9 * Math.abs(t));
}

/**
 * ζ(1/2 + it) on the critical line via the Borwein acceleration of the
 * alternating (eta) series — the same algorithm the factory `zeta` uses, here
 * specialized to `Re(s) = 1/2` and evaluated in explicit complex arithmetic so
 * it needs no Complex constructor. Accurate to ~1e-13 for |t| up to ~40.
 */
function zetaCriticalLine(t: f64): Cx {
  const n = borweinTerms(t);

  // 2^{1-s} = 2^{1/2} · (cos(t ln2) − i sin(t ln2)); 1 − 2^{1-s}.
  const ln2 = Math.LN2;
  const mag = Math.SQRT2;
  const den: Cx = { re: 1 - mag * Math.cos(t * ln2), im: mag * Math.sin(t * ln2) };
  const d0 = borweinD(0, n);
  const c = cInv(cMul({ re: d0, im: 0 }, den));

  // S = Σ_{k=1}^{n} (-1)^{k-1} d_k / k^s, with 1/k^s = k^{-1/2}(cos − i sin)(t ln k).
  let Sr = 0;
  let Si = 0;
  for (let k = 1; k <= n; k++) {
    const sign = (k - 1) % 2 === 0 ? 1 : -1;
    const dk = borweinD(k, n);
    const lnk = Math.log(k);
    const kpow = 1 / Math.sqrt(k);
    Sr += sign * dk * kpow * Math.cos(t * lnk);
    Si += sign * dk * kpow * -Math.sin(t * lnk);
  }
  return cMul(c, { re: Sr, im: Si });
}

/**
 * Largest |t| for which the Borwein series is accurate (1e-13 absolute, `borweinTerms(40) = 56`).
 * Above it, `siegelZ` uses the Euler–Maclaurin sum, which is accurate for every larger t.
 */
const SIEGEL_BORWEIN_MAX_T = 40;

/** The even Bernoulli numbers B_2, B_4, ..., B_34 of the Euler–Maclaurin correction terms. */
const BERNOULLI_EVEN: readonly f64[] = [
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
  2577687858367 / 6,
];

/**
 * ζ(1/2 + it) for t > 40 by the Euler–Maclaurin formula
 *
 *   ζ(s) = Σ_{n<N} n^{-s} + N^{1-s}/(s-1) + N^{-s}/2 + Σ_k B_{2k}/(2k)! · s(s+1)…(s+2k-2) · N^{-s-2k+1}
 *
 * with N = ceil(t/2) + 20. The terms of the correction sum shrink by the factor (|s|/(2πN))²
 * (about 0.1 at N = t/2, so 17 terms are more than enough); the sum stops at the first term that
 * grows or falls below 1e-17 of the total. A smaller N, for example t/(2π), leaves an error of 0.2.
 * The cost is about t/2 terms.
 */
function zetaCriticalLineEulerMaclaurin(t: f64): Cx {
  const N = Math.ceil(t / 2) + 20;
  let re = 0;
  let im = 0;
  for (let n = 1; n < N; n++) {
    const phase = t * Math.log(n);
    const magnitude = 1 / Math.sqrt(n);
    re += magnitude * Math.cos(phase);
    im -= magnitude * Math.sin(phase);
  }
  // N^{-s} = N^{-1/2} e^{-it ln N}
  const logN = Math.log(N);
  const magN = 1 / Math.sqrt(N);
  const powRe = magN * Math.cos(t * logN);
  const powIm = -magN * Math.sin(t * logN);
  // N^{1-s}/(s-1) = N · N^{-s} / (-1/2 + it)
  const denom = 0.25 + t * t;
  const numRe = N * powRe;
  const numIm = N * powIm;
  re += (-0.5 * numRe + t * numIm) / denom;
  im += (-0.5 * numIm - t * numRe) / denom;
  re += powRe / 2;
  im += powIm / 2;
  // Running factor s(s+1)…(s+2k-2) · N^{-s-2k+1} / (2k)!, from k = 1: s · N^{-s-1} / 2.
  let fRe = (0.5 * powRe - t * powIm) / (2 * N);
  let fIm = (0.5 * powIm + t * powRe) / (2 * N);
  let previous = Infinity;
  for (let k = 1; k <= BERNOULLI_EVEN.length; k++) {
    const termRe = BERNOULLI_EVEN[k - 1] * fRe;
    const termIm = BERNOULLI_EVEN[k - 1] * fIm;
    const size = Math.hypot(termRe, termIm);
    if (size > previous) break;
    re += termRe;
    im += termIm;
    previous = size;
    if (size < 1e-17 * Math.hypot(re, im)) break;
    // Next factor: multiply by (s+2k-1)(s+2k) / ((2k+1)(2k+2) N^2).
    const a1 = 0.5 + 2 * k - 1;
    const a2 = 0.5 + 2 * k;
    const xRe = a1 * a2 - t * t;
    const xIm = t * (a1 + a2);
    const scale = 1 / ((2 * k + 1) * (2 * k + 2) * N * N);
    const nextRe = (fRe * xRe - fIm * xIm) * scale;
    const nextIm = (fRe * xIm + fIm * xRe) * scale;
    fRe = nextRe;
    fIm = nextIm;
  }
  return { re, im };
}

/**
 * The Riemann–Siegel theta function θ(t) for t > 40 by its asymptotic series
 * (t/2) ln(t/2π) − t/2 − π/8 + 1/(48t) + 7/(5760 t³) + 31/(80640 t⁵). The next term is below
 * 3e-17 at t = 40. The first terms are large for a large t, so θ(t) is rounded to about
 * 1e-16 · t · ln t; this is the error source of `siegelZ` for a large t.
 */
function riemannSiegelThetaAsymptotic(t: f64): f64 {
  const t2 = t * t;
  return (
    (t / 2) * Math.log(t / (2 * Math.PI)) -
    t / 2 -
    Math.PI / 8 +
    1 / (48 * t) +
    7 / (5760 * t * t2) +
    31 / (80640 * t * t2 * t2)
  );
}

/**
 * Riemann–Siegel Z-function Z(t) = e^{iθ(t)} ζ(1/2 + it), the real-valued
 * function on the critical line whose real zeros coincide with the imaginary
 * parts of the non-trivial zeros of ζ. Z is even: Z(−t) = Z(t), and
 * Z(0) = ζ(1/2) ≈ −1.4603545088.
 *
 * For |t| ≤ 40, ζ(1/2 + it) comes from the Borwein-accelerated series and θ(t)
 * from the complex log-gamma, so the value is exact down to the first zeros
 * (the classical Riemann–Siegel asymptotic expansion is inaccurate for the
 * small t of the first few zeros). For |t| > 40, ζ(1/2 + it) comes from the
 * Euler–Maclaurin formula with N = ⌈t/2⌉ + 20 terms and θ(t) from its
 * asymptotic series. The cost is about |t|/2 terms, so |t| above
 * `MAX_SIEGEL_Z_T` (a call of about 20 s) throws a RangeError. Z(t) has no
 * limit as |t| grows, so an infinite t returns NaN.
 *
 * Verified against `mpmath.siegelz` (dps=30): absolute error < 1e-12 for
 * |t| ≤ 100, < 1e-10 at t = 1000, < 1e-9 at t = 1e4 and t = 1e6, 1e-8 at
 * t = 1e7 and 2e-7 at t = 1e8. The error grows with t because θ(t) is rounded to
 * about 1e-16 · t · ln t.
 *
 * @param t - Height on the critical line (real; any sign)
 * @returns Z(t)
 * @throws RangeError if |t| is above `MAX_SIEGEL_Z_T`
 *
 * @example
 * siegelZ(15) // ~0.7199423913
 * siegelZ(14.134725) // ~-1.12e-7 (near the first zeta zero)
 * siegelZ(1000) // ~0.9977946375
 */
export function siegelZ(t: f64): f64 {
  if (!Number.isFinite(t)) return NaN;
  const at = Math.abs(t);
  if (at <= SIEGEL_BORWEIN_MAX_T) {
    const z = zetaCriticalLine(at);
    const th = riemannSiegelTheta(at);
    return Math.cos(th) * z.re - Math.sin(th) * z.im;
  }
  assertLoopOrder('siegelZ', '|t|', at, MAX_SIEGEL_Z_T);
  const z = zetaCriticalLineEulerMaclaurin(at);
  const th = riemannSiegelThetaAsymptotic(at);
  return Math.cos(th) * z.re - Math.sin(th) * z.im;
}

/**
 * Alias for {@link siegelZ} — the Riemann–Siegel Z-function Z(t).
 */
export function riemannSiegelZ(t: f64): f64 {
  return siegelZ(t);
}

// =============================================================================
// Lerch transcendent (full complex analytic continuation, DLMF §25.14)
// =============================================================================

type ScalarOrComplex = number | Complex;

/** Hard cap on direct Lerch series terms for small |z|. */
const LERCH_MAX_TERMS = 500;

/** Precomputed binomial coefficients C(24, j) for the 24-term Levin t-transform. */
const LEVIN_K = 24;
const LEVIN_BINOM: readonly number[] = (() => {
  const row = new Array<number>(LEVIN_K + 1);
  row[0] = 1;
  for (let j = 1; j <= LEVIN_K; j++) {
    row[j] = (row[j - 1] * (LEVIN_K - j + 1)) / j;
  }
  return row;
})();

function toCoreCx(fn: string, v: unknown): CoreCx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError(`${fn}: expected number or Complex, got ${typeof v}`);
}

/** Direct power series `sum_{k>=0} z^k / (a + k)^s` for `|z| <= 0.65`. */
function lerchDirectCx(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  const negS = cxNeg(s);
  let sum: CoreCx = { re: 0, im: 0 };
  let zk: CoreCx = { re: 1, im: 0 };
  for (let k = 0; k < LERCH_MAX_TERMS; k++) {
    const ak: CoreCx = { re: a.re + k, im: a.im };
    if (ak.re === 0 && ak.im === 0) return { re: Infinity, im: 0 };
    const term = cxMul(zk, cxPow(ak, negS));
    sum = cxAdd(sum, term);
    if (k > 2 && cxAbs(term) <= RELTOL * Math.max(cxAbs(sum), 1e-300)) break;
    zk = cxMul(zk, z);
  }
  return sum;
}

/**
 * 10 direct terms + 24-term Levin t-transform for `|z| <= 1.05` away from `z = 1`.
 */
function lerchLevinCx(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  if (cxAbs(z) < 1e-15) return cxPow(a, cxNeg(s));
  const negS = cxNeg(s);
  let prefix: CoreCx = { re: 0, im: 0 };
  let zk: CoreCx = { re: 1, im: 0 };
  const directTerms = 10;
  for (let k = 0; k < directTerms; k++) {
    prefix = cxAdd(prefix, cxMul(zk, cxPow({ re: a.re + k, im: a.im }, negS)));
    zk = cxMul(zk, z);
  }
  const aTerms = new Array<CoreCx>(LEVIN_K + 1);
  const partial = new Array<CoreCx>(LEVIN_K + 1);
  let acc: CoreCx = { re: 0, im: 0 };
  let zPow = zk;
  for (let n = 0; n <= LEVIN_K; n++) {
    const t = cxMul(zPow, cxPow({ re: a.re + directTerms + n, im: a.im }, negS));
    aTerms[n] = t;
    acc = cxAdd(acc, t);
    partial[n] = acc;
    zPow = cxMul(zPow, z);
  }
  let numSum: CoreCx = { re: 0, im: 0 };
  let denSum: CoreCx = { re: 0, im: 0 };
  for (let j = 0; j <= LEVIN_K; j++) {
    const sgn = (LEVIN_K - j) % 2 === 0 ? 1 : -1;
    const scale = sgn * LEVIN_BINOM[j] * Math.pow((j + 1) / (LEVIN_K + 1), LEVIN_K - 1);
    const wt = cxDiv({ re: scale, im: 0 }, aTerms[j]);
    numSum = cxAdd(numSum, cxMul(wt, partial[j]));
    denSum = cxAdd(denSum, wt);
  }
  return cxAdd(prefix, cxDiv(numSum, denSum));
}

/**
 * Local expansion near `z = 1` (`|z - 1| < 0.35`, DLMF §25.14.3):
 *   `Phi(z, s, a) = z^(-a) * [ Gamma(1-s)*(-ln z)^(s-1) + sum_{n=0}^inf zeta(s - n, a) * (ln z)^n / n! ]`
 */
function lerchNearOneCx(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  const mu = cxLogCutAbove(z);
  const negMu = cxNeg(mu);
  const lnNegMu = cxLogCutAbove(negMu);
  const zNegA = cxExp(cxMul(cxNeg(a), mu));

  // If s is near a positive integer, evaluate via 12-point Cauchy mean around s (removable pole)
  if (isNearInt(s, 1e-4) && s.re > 0.5) {
    const r = 0.04;
    let acc: CoreCx = { re: 0, im: 0 };
    for (let j = 0; j < 12; j++) {
      const ang = (2 * Math.PI * j) / 12;
      const sv: CoreCx = { re: s.re + r * Math.cos(ang), im: s.im + r * Math.sin(ang) };
      acc = cxAdd(acc, lerchNearOneCx(z, sv, a));
    }
    return cxScale(acc, 1 / 12);
  }

  const oneMinusS: CoreCx = { re: 1 - s.re, im: -s.im };
  const sMinus1: CoreCx = { re: s.re - 1, im: s.im };
  const lead = cxMul(cxGamma(oneMinusS), cxExp(cxMul(sMinus1, lnNegMu)));
  let sum = lead;
  let muPow: CoreCx = { re: 1, im: 0 };
  let fact = 1;
  for (let n = 0; n <= 80; n++) {
    if (n > 0) {
      muPow = cxMul(muPow, mu);
      fact *= n;
    }
    const zVal = cxHurwitzZeta({ re: s.re - n, im: s.im }, a);
    const term = cxScale(cxMul(zVal, muPow), 1 / fact);
    sum = cxAdd(sum, term);
    if (n > 4 && cxAbs(term) <= RELTOL * Math.max(cxAbs(sum), 1e-300)) break;
  }
  return cxMul(zNegA, sum);
}

/**
 * Rotated exponential-sinh contour integral for `Phi(z, s, a)` with `|z| > 1.05`, `Re(s) > 0` and
 * `Re(a) > 0`, when `Im(a) != 0` or `Re(z) < 0`:
 *   `Phi(z, s, a) = (1 / Gamma(s)) * int_0^inf t^(s - 1) * e^(-a*t) / (1 - z*e^(-t)) dt`
 */
function lerchIntegralComplexA(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  const onPosCut = Math.abs(z.im) < 1e-12 && z.re >= 1;
  const theta = onPosCut ? -0.3 : 0;
  const rot: CoreCx = { re: Math.cos(theta), im: Math.sin(theta) };
  const sMinus1: CoreCx = { re: s.re - 1, im: s.im };
  const negA = cxNeg(a);
  const h = 0.04;
  let acc: CoreCx = { re: 0, im: 0 };
  for (let k = -140; k <= 140; k++) {
    const y = k * h;
    const arg = 0.5 * Math.PI * Math.sinh(y);
    // The factor t^s of the lower end still counts at exp(-60) for a small s.
    if (arg > 60) continue;
    const u = Math.exp(arg);
    const du = u * 0.5 * Math.PI * Math.cosh(y);
    const t = cxScale(rot, u);
    const et = cxExp(cxNeg(t));
    const denom = cxSub({ re: 1, im: 0 }, cxMul(z, et));
    const num = cxMul(cxPow(t, sMinus1), cxExp(cxMul(negA, t)));
    const term = cxScale(cxMul(cxDiv(num, denom), rot), du);
    acc = cxAdd(acc, term);
  }
  return cxDiv(cxScale(acc, h), cxGamma(s));
}

/**
 * Lerch functional inversion formula (DLMF §25.14.6) for `|z| > 1.05` and `0 < Re(a) <= 1`.
 */
function lerchInversionCx(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  // Shift Re(a) into (0, 1] via exact one-step recurrences
  if (a.re <= 0) {
    if (cxAbs(a) < 1e-14) return { re: Infinity, im: 0 };
    return cxAdd(cxPow(a, cxNeg(s)), cxMul(z, lerchInversionCx(z, s, { re: a.re + 1, im: a.im })));
  }
  if (a.re > 1) {
    const aMinus1: CoreCx = { re: a.re - 1, im: a.im };
    return cxDiv(cxSub(lerchInversionCx(z, s, aMinus1), cxPow(aMinus1, cxNeg(s))), z);
  }

  // Exact special cases: a = 1 -> polylog(s, z) / z; s = 1 -> hyp2f1(1, a, a + 1, z) / a
  if (Math.abs(a.re - 1) < 1e-13 && Math.abs(a.im) < 1e-13) {
    const pl = polylog(new Complex(s.re, s.im), new Complex(z.re, z.im));
    const plCx: CoreCx = isComplex(pl) ? { re: pl.re, im: pl.im } : { re: pl, im: 0 };
    return cxDiv(plCx, z);
  }
  if (Math.abs(s.re - 1) < 1e-13 && Math.abs(s.im) < 1e-13) {
    const h = hyp2f1(
      new Complex(1, 0),
      new Complex(a.re, a.im),
      new Complex(a.re + 1, a.im),
      new Complex(z.re, z.im)
    );
    const hCx: CoreCx = isComplex(h) ? { re: h.re, im: h.im } : { re: h, im: 0 };
    return cxDiv(hCx, a);
  }

  // Complex a with Im(a) != 0 and Re(s) > 0: direct rotated contour integral
  if (Math.abs(a.im) > 1e-13 && s.re > 0.05) {
    return lerchIntegralComplexA(z, s, a);
  }

  // Schwarz reflection for Im(z) > 0 (keeps Im(z) <= 0 so branch cut matches mpmath on (1, +inf))
  if (z.im > 0) {
    const r = lerchInversionCx(
      { re: z.re, im: -z.im },
      { re: s.re, im: -s.im },
      { re: a.re, im: -a.im }
    );
    return { re: r.re, im: -r.im };
  }

  const lnNegZ: CoreCx =
    z.im === 0 && z.re > 0 ? { re: Math.log(z.re), im: Math.PI } : cxLogCutAbove(cxNeg(z));
  const lnZ: CoreCx = { re: lnNegZ.re, im: lnNegZ.im - Math.PI };
  // x0 = 1 + ln(z) / (2*pi*i) has Re(x0) in [0.5, 1] and Im(x0) < 0
  const x0 = cxAdd({ re: 1, im: 0 }, cxDiv(lnZ, { re: 0, im: 2 * Math.PI }));
  const oneMinusX0: CoreCx = { re: 1 - x0.re, im: -x0.im };

  // w1 = exp(-2*pi*i*a), w2 = exp(2*pi*i*a) (both |w| = 1 for real a)
  const twoPiIA: CoreCx = { re: -2 * Math.PI * a.im, im: 2 * Math.PI * a.re };
  const w1 = cxExp(cxNeg(twoPiIA));
  const w2 = cxExp(twoPiIA);
  const lnTwoPi = Math.log(2 * Math.PI);

  const evalAt = (sv: CoreCx): CoreCx => {
    const sp1: CoreCx = { re: 1 - sv.re, im: -sv.im };
    // e^(i*pi*(sp1/2 - 2*a*x0))
    const arg1 = cxSub(cxScale(sp1, 0.5), cxScale(cxMul(a, x0), 2));
    const phase1 = cxExp({ re: -Math.PI * arg1.im, im: Math.PI * arg1.re });
    // e^(i*pi*(-sp1/2 + 2*a*(1 - x0)))
    const arg2 = cxAdd(cxScale(sp1, -0.5), cxScale(cxMul(a, oneMinusX0), 2));
    const phase2 = cxExp({ re: -Math.PI * arg2.im, im: Math.PI * arg2.re });

    const p1 = cxMul(phase1, lerchLevinCx(w1, sp1, x0));
    const p2 = cxMul(phase2, lerchLevinCx(w2, sp1, oneMinusX0));
    const pref = cxDiv(cxGamma(sp1), cxExp(cxScale(sp1, lnTwoPi)));
    return cxMul(pref, cxAdd(p1, p2));
  };

  // Removable pole of Gamma(1 - s) at positive integers s = 2, 3, ...: 16-point Cauchy mean
  if (isNearInt(s, 1e-4) && s.re > 0.5) {
    const r = 0.04;
    let acc: CoreCx = { re: 0, im: 0 };
    for (let j = 0; j < 16; j++) {
      const ang = (2 * Math.PI * j) / 16;
      const sv: CoreCx = { re: s.re + r * Math.cos(ang), im: s.im + r * Math.sin(ang) };
      acc = cxAdd(acc, evalAt(sv));
    }
    return cxScale(acc, 1 / 16);
  }
  return evalAt(s);
}

/** Full complex Lerch transcendent `Phi(z, s, a)`. */
function lerchPhiCx(z: CoreCx, s: CoreCx, a: CoreCx): CoreCx {
  if (
    cxIsNaN(z) ||
    cxIsNaN(s) ||
    cxIsNaN(a) ||
    !cxIsFinite(z) ||
    !cxIsFinite(s) ||
    !cxIsFinite(a)
  ) {
    return { re: NaN, im: NaN };
  }
  if (Math.abs(a.im) < 1e-14 && a.re <= 0 && Math.abs(a.re - Math.round(a.re)) < 1e-14) {
    return { re: Infinity, im: 0 };
  }
  if (z.re === 0 && z.im === 0) return cxPow(a, cxNeg(s));

  // Exact z = 1 -> Hurwitz zeta(s, a)
  if (Math.abs(z.re - 1) < 1e-15 && Math.abs(z.im) < 1e-15) {
    if (s.re <= 1 && Math.abs(s.im) < 1e-14) return { re: Infinity, im: 0 };
    return cxHurwitzZeta(s, a);
  }

  const az = cxAbs(z);
  if (az <= 0.65) {
    return lerchDirectCx(z, s, a);
  }
  if (cxAbs(cxSub(z, { re: 1, im: 0 })) < 0.35) {
    return lerchNearOneCx(z, s, a);
  }
  if (az <= 1.05) {
    return lerchLevinCx(z, s, a);
  }
  // Left of the origin the integrand has no pole near the path and does not cancel. The inversion
  // formula and its recurrences in `a` lose all digits there for a large |z|.
  if (z.re < 0 && a.re > 0 && s.re > 0.2) return lerchIntegralComplexA(z, s, a);
  return lerchInversionCx(z, s, a);
}

/**
 * Lerch transcendent `Phi(z, s, a) = sum_{k>=0} z^k / (a + k)^s` with full complex
 * analytic continuation across `C` (branch cut `[1, +inf)` matching `mpmath.lerchphi`
 * and Mathematica `LerchPhi[z, s, a]`).
 *
 * Returns a real `number` when all three inputs are real and `z <= 1`, `a > 0`;
 * returns a `Complex` for `Complex` inputs or real `z > 1`.
 */
export function lerchPhi(z: f64, s: f64, a: f64): f64 | Complex;
export function lerchPhi(z: ScalarOrComplex, s: ScalarOrComplex, a: ScalarOrComplex): Complex;
export function lerchPhi(
  z: ScalarOrComplex,
  s: ScalarOrComplex,
  a: ScalarOrComplex
): f64 | Complex {
  const zCx = toCoreCx('lerchPhi', z);
  const sCx = toCoreCx('lerchPhi', s);
  const aCx = toCoreCx('lerchPhi', a);
  const allReal = typeof z === 'number' && typeof s === 'number' && typeof a === 'number';
  if (allReal && (Number.isNaN(z) || Number.isNaN(s) || Number.isNaN(a))) return NaN;
  if (allReal && a <= 0 && Number.isInteger(a)) {
    throw prefixedDomainError('lerchPhi', 'a must not be a non-positive integer');
  }
  if (allReal && a > 0 && Math.abs(z) <= 0.65) {
    let sum: f64 = 0;
    let zk: f64 = 1;
    for (let k = 0; k < LERCH_MAX_TERMS; k++) {
      const term = zk / Math.pow(a + k, s);
      sum += term;
      if (k > 1 && Math.abs(term) < Math.abs(sum) * RELTOL) break;
      zk *= z;
    }
    return sum;
  }
  const r = lerchPhiCx(zCx, sCx, aCx);
  if (allReal && ((z <= 1 && a > 0) || Math.abs(r.im) <= 1e-14 * Math.max(Math.abs(r.re), 1))) {
    return r.re;
  }
  return new Complex(r.re, r.im);
}

// =============================================================================
// Parabolic cylinder function D_nu(x), D'_nu(x), and SciPy pbdv(nu, x)
// =============================================================================

/** Asymptotic expansion of `D_nu(x)` for large positive `x > 6` (DLMF §12.9.1). */
function pcfdAsymPos(nu: f64, x: f64): f64 {
  const inv2x2 = 1 / (2 * x * x);
  let term = 1;
  let sum = 1;
  let prev = Infinity;
  for (let k = 1; k <= 40; k++) {
    const next = (-term * (nu - 2 * k + 2) * (nu - 2 * k + 1) * inv2x2) / k;
    const mag = Math.abs(next);
    if (mag > prev && k > 2) break;
    term = next;
    sum += term;
    prev = mag;
    if (mag <= RELTOL * Math.abs(sum)) break;
  }
  return Math.exp(-0.25 * x * x) * Math.pow(x, nu) * sum;
}

/** Asymptotic expansion of `D_nu(x)` for large negative `x < -6` (DLMF §12.9.3). */
function pcfdAsymNeg(nu: f64, x: f64): f64 {
  const ax = -x;
  const inv2x2 = 1 / (2 * ax * ax);
  // First (subdominant/oscillating sign) term: cos(pi*nu) * exp(-x^2/4) * |x|^nu * S_1
  let t1 = 1;
  let s1 = 1;
  let prev1 = Infinity;
  for (let k = 1; k <= 40; k++) {
    const next = (-t1 * (nu - 2 * k + 2) * (nu - 2 * k + 1) * inv2x2) / k;
    const mag = Math.abs(next);
    if (mag > prev1 && k > 2) break;
    t1 = next;
    s1 += t1;
    prev1 = mag;
    if (mag <= RELTOL * Math.abs(s1)) break;
  }
  const part1 = Math.cos(Math.PI * nu) * Math.exp(-0.25 * ax * ax) * Math.pow(ax, nu) * s1;

  // Dominant growing term (vanishes when nu is a non-negative integer because 1/Gamma(-nu) = 0):
  const rg = rgammaScalar(-nu);
  if (rg === 0) return part1;
  let t2 = 1;
  let s2 = 1;
  let prev2 = Infinity;
  for (let k = 1; k <= 40; k++) {
    const next = (t2 * (nu + 2 * k - 1) * (nu + 2 * k) * inv2x2) / k;
    const mag = Math.abs(next);
    if (mag > prev2 && k > 2) break;
    t2 = next;
    s2 += t2;
    prev2 = mag;
    if (mag <= RELTOL * Math.abs(s2)) break;
  }
  const part2 = Math.sqrt(2 * Math.PI) * rg * Math.exp(0.25 * ax * ax) * Math.pow(ax, -nu - 1) * s2;
  return part1 + part2;
}

/**
 * Parabolic cylinder function `D_nu(x)` (Whittaker's form), valid across all real `(nu, x)`
 * via confluent hypergeometric series (`|x| <= 6`) and DLMF §12.9 asymptotics (`|x| > 6`).
 */
export function parabolicCylinderD(nu: f64, x: f64): f64 {
  if (Number.isNaN(nu) || Number.isNaN(x)) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) {
    if (Number.isInteger(nu) && nu >= 0) return 0;
    const rg = rgammaScalar(-nu);
    return rg > 0 ? Infinity : rg < 0 ? -Infinity : 0;
  }
  if (x > 6 && x * x > 4 * Math.abs(nu) + 25) return pcfdAsymPos(nu, x);
  if (x < -6 && x * x > 4 * Math.abs(nu) + 25) return pcfdAsymNeg(nu, x);

  const z = (x * x) / 2;
  const even = rgammaScalar((1 - nu) / 2) * hyp1f1(-nu / 2, 0.5, z);
  const odd = rgammaScalar(-nu / 2) * hyp1f1((1 - nu) / 2, 1.5, z);
  return (
    Math.pow(2, nu / 2) *
    Math.exp(-(x * x) / 4) *
    (Math.sqrt(Math.PI) * even - Math.sqrt(2 * Math.PI) * x * odd)
  );
}

/**
 * Derivative `D'_nu(x) = d/dx D_nu(x)` of the parabolic cylinder function (DLMF §12.8.2):
 * uses `-0.5*x*D_nu(x) + nu*D_{nu-1}(x)` for `x >= 0` and `0.5*x*D_nu(x) - D_{nu+1}(x)` for `x < 0`
 * to avoid catastrophic cancellation in both tails.
 */
export function parabolicCylinderDPrime(nu: f64, x: f64): f64 {
  if (Number.isNaN(nu) || Number.isNaN(x)) return NaN;
  if (!Number.isFinite(nu)) return NaN;
  if (x === Infinity) return 0;
  if (x === -Infinity) {
    if (Number.isInteger(nu) && nu >= 0) return 0;
    const rg = rgammaScalar(-nu);
    return rg > 0 ? -Infinity : rg < 0 ? Infinity : 0;
  }
  const d = parabolicCylinderD(nu, x);
  if (x >= 0) {
    return nu === 0 ? -0.5 * x * d : -0.5 * x * d + nu * parabolicCylinderD(nu - 1, x);
  }
  return 0.5 * x * d - parabolicCylinderD(nu + 1, x);
}

/**
 * Parabolic cylinder function and its derivative `[D_nu(x), D'_nu(x)]`,
 * matching `scipy.special.pbdv(v, x)`.
 */
export function pbdv(nu: f64, x: f64): [f64, f64] {
  if (Number.isNaN(nu) || Number.isNaN(x)) return [NaN, NaN];
  const d = parabolicCylinderD(nu, x);
  const dp = parabolicCylinderDPrime(nu, x);
  return [d, dp];
}

// =============================================================================
// Regular Coulomb wave function F_L(eta, rho)
// =============================================================================

/** Hard cap on the Coulomb F power-series length. */
const COULOMB_MAX_TERMS = 5000;

/**
 * Coulomb normalization constant
 *   C_L(η) = 2^L e^{−πη/2} |Γ(L+1+iη)| / Γ(2L+2)
 * (DLMF 33.2.5), with |Γ(L+1+iη)| = exp(Re ln Γ(L+1+iη)) from the complex
 * log-gamma. Reduces to C_0(0) = 1.
 */
function coulombC(L: f64, eta: f64): f64 {
  const lg = lnGammaComplex({ re: L + 1, im: eta });
  const absGamma = Math.exp(lg.re);
  return (
    (Math.pow(2, L) * Math.exp((-Math.PI * eta) / 2) * absGamma) / Math.exp(_lgamma(2 * L + 2))
  );
}

/**
 * Regular Coulomb wave function F_L(η, ρ), via its ascending power series
 * (DLMF 33.6.1–33.6.2):
 *
 *   F_L(η, ρ) = C_L(η) ρ^{L+1} Σ_{k≥0} A_k ρ^k,
 *   A_0 = 1, A_1 = η/(L+1), A_k = (2η A_{k−1} − A_{k−2}) / (k (k + 2L + 1)).
 *
 * The series is entire in ρ, so this converges for all ρ ≥ 0 (accuracy is best
 * for small-to-moderate ρ before large-argument cancellation sets in). The
 * *irregular* companion G_L is provided by {@link coulombG} / {@link coulombFG}
 * via Steed's continued-fraction method.
 *
 * Verified against `mpmath.coulombf` (dps=30) to relative error < 1e-6 (in
 * practice < 1e-9 away from zeros) for L ∈ {0,1,2,3}, |η| ≤ 5, ρ ≤ 10.
 *
 * Special case: F_0(0, ρ) = sin ρ.
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho >= 0`)
 * @returns F_L(η, ρ)
 * @throws Error if `rho < 0` or `L < 0`
 *
 * @example
 * coulombF(0, 0, 1) // ~0.8414709848 (= sin 1)
 */
export function coulombF(L: f64, eta: f64, rho: f64): f64 {
  if (rho < 0) {
    throw prefixedDomainError('coulombF', 'rho must be >= 0');
  }
  if (L < 0) {
    throw prefixedDomainError('coulombF', 'L must be >= 0');
  }
  if (rho === 0) return 0;

  let aPrev2 = 0; // A_{-1}
  let aPrev1 = 1; // A_0
  let sum = 1; // A_0 · ρ^0
  let rhoK = 1;
  for (let k = 1; k < COULOMB_MAX_TERMS; k++) {
    const ak = (2 * eta * aPrev1 - aPrev2) / (k * (k + 2 * L + 1));
    rhoK *= rho;
    const term = ak * rhoK;
    sum += term;
    aPrev2 = aPrev1;
    aPrev1 = ak;
    // Skip the convergence test on exactly-zero terms (η = 0 makes every other
    // A_k vanish; an early break there would truncate e.g. F_0(0,ρ) = sin ρ).
    if (k > 2 && term !== 0 && Math.abs(term) < Math.abs(sum) * RELTOL) break;
  }
  return coulombC(L, eta) * Math.pow(rho, L + 1) * sum;
}

// =============================================================================
// Irregular Coulomb wave function G_L(eta, rho) — Steed's method
// =============================================================================

/** Hard cap on continued-fraction iterations (Lentz). */
const CF_MAX_ITERS = 200000;
/** Relative convergence tolerance for the Lentz continued fractions. */
const CF_TOL = 1e-15;
/**
 * Modified-Lentz floor (Numerical Recipes' FPMIN). Must stay well above √MIN so
 * that the hand-rolled complex reciprocal `re² + im²` does not underflow to 0
 * (which would divide by zero); 1e-30 squared is 1e-60, safely representable.
 */
const CF_TINY = 1e-30;

/**
 * CF1 (DLMF 33.8.1): the continued fraction for u = F'_L/F_L,
 *   u = S_{L+1} − R²_{L+1}/(T_{L+1} − R²_{L+2}/(T_{L+2} − ⋯)),
 * with S_ℓ = ℓ/ρ + η/ℓ, R²_ℓ = 1 + η²/ℓ², T_ℓ = S_ℓ + S_{ℓ+1} (DLMF 33.4).
 * Converges for all finite ρ > 0. Evaluated by the modified Lentz algorithm.
 */
function coulombCF1(L: f64, eta: f64, rho: f64): f64 {
  const S = (l: number): number => l / rho + eta / l;
  const R2 = (l: number): number => 1 + (eta * eta) / (l * l);
  const T = (l: number): number => S(l) + S(l + 1);

  const b0 = S(L + 1);
  let f = b0 !== 0 ? b0 : CF_TINY;
  let C = f;
  let D = 0;
  for (let n = 1; n <= CF_MAX_ITERS; n++) {
    const an = -R2(L + n);
    const bn = T(L + n);
    D = bn + an * D;
    if (Math.abs(D) < CF_TINY) D = CF_TINY;
    C = bn + an / C;
    if (Math.abs(C) < CF_TINY) C = CF_TINY;
    D = 1 / D;
    const delta = C * D;
    f *= delta;
    if (Math.abs(delta - 1) < CF_TOL) break;
  }
  return f;
}

/**
 * CF2 (DLMF 33.8.2–33.8.3): the complex continued fraction for the logarithmic
 * derivative of the outgoing Coulomb function H⁺ = G + iF,
 *   p + iq = (H⁺)'/H⁺ = c + (i/ρ) · ab/(d₁ + (a+1)(b+1)/(d₂ + ⋯)),
 * with a = 1 + L + iη, b = −L + iη, c = i(1 − η/ρ), dₖ = 2(ρ − η + k·i).
 * Converges for ρ above the turning point; slow/imprecise far below it.
 * Evaluated by the complex modified Lentz algorithm.
 */
function coulombCF2(L: f64, eta: f64, rho: f64): Cx {
  const a: Cx = { re: 1 + L, im: eta };
  const b: Cx = { re: -L, im: eta };
  const c: Cx = { re: 0, im: 1 - eta / rho };

  let f: Cx = { re: CF_TINY, im: 0 };
  let C: Cx = f;
  let D: Cx = { re: 0, im: 0 };
  for (let n = 1; n <= CF_MAX_ITERS; n++) {
    // aₙ = (a + n−1)(b + n−1), dₙ = 2(ρ − η + n·i)
    const an = cMul({ re: a.re + (n - 1), im: a.im }, { re: b.re + (n - 1), im: b.im });
    const dn: Cx = { re: 2 * (rho - eta), im: 2 * n };
    D = cAdd(dn, cMul(an, D));
    if (cAbs(D) < CF_TINY) D = { re: CF_TINY, im: 0 };
    C = cAdd(dn, cDiv(an, C));
    if (cAbs(C) < CF_TINY) C = { re: CF_TINY, im: 0 };
    D = cInv(D);
    const delta = cMul(C, D);
    f = cMul(f, delta);
    if (cAbs({ re: delta.re - 1, im: delta.im }) < CF_TOL) break;
  }
  // p + iq = c + (i/ρ) · f
  const iOverRho: Cx = { re: 0, im: 1 / rho };
  return cAdd(c, cMul(iOverRho, f));
}

/** The four Coulomb radial functions at a point: F, F′, G, G′. */
export interface CoulombFG {
  /** Regular function F_L(η, ρ). */
  F: f64;
  /** Derivative F′_L(η, ρ) = dF/dρ. */
  Fp: f64;
  /** Irregular function G_L(η, ρ). */
  G: f64;
  /** Derivative G′_L(η, ρ) = dG/dρ. */
  Gp: f64;
}

/**
 * Core of Steed's method: recover {F, F′, G, G′} from CF1 (u = F′/F), CF2
 * (p + iq), and the Wronskian F′G − FG′ = 1 (DLMF 33.8.4–33.8.5):
 *   F  = ± ((u−p)²/q + q)^{−1/2},   F′ = u·F,
 *   G  = (u−p)·F/q,                 G′ = (u·p − p² − q²)·F/q.
 * The sign of F is taken from the ascending-series {@link coulombF} (reliable
 * across the whole domain — only the sign is needed, not the magnitude).
 */
function coulombSteed(L: f64, eta: f64, rho: f64): CoulombFG {
  if (typeof L !== 'number' || typeof eta !== 'number' || typeof rho !== 'number') {
    throw new TypeError('Coulomb wave functions: expected three numeric scalars');
  }
  if (rho <= 0) {
    throw prefixedDomainError('coulombG', 'rho must be > 0 (G is singular at the origin)');
  }
  if (L < 0) {
    throw prefixedDomainError('coulombG', 'L must be >= 0');
  }

  const sign = coulombF(L, eta, rho) >= 0 ? 1 : -1;
  const u = coulombCF1(L, eta, rho);
  const { re: p, im: q } = coulombCF2(L, eta, rho);

  const F = sign / Math.sqrt(((u - p) * (u - p)) / q + q);
  const Fp = u * F;
  const G = ((u - p) * F) / q;
  const Gp = ((u * p - p * p - q * q) * F) / q;
  return { F, Fp, G, Gp };
}

/**
 * Irregular Coulomb wave function G_L(η, ρ), the second (non-oscillatory-at-
 * origin) solution of the Coulomb radial equation, computed by Steed's
 * continued-fraction method (Barnett 1982): CF1 for F′/F (DLMF 33.8.1), CF2 for
 * (G′+iF′)/(G+iF) (DLMF 33.8.2), then Steed recovery via the Wronskian
 * F′G − FG′ = 1 (DLMF 33.8.4–33.8.5). The sign of the regular solution is taken
 * from {@link coulombF}.
 *
 * Special case: G_0(0, ρ) = cos ρ.
 *
 * **Validated domain** (vs `mpmath.coulombg`, dps=30): for the turning point
 * ρ_tp = η + √(η² + L(L+1)), accuracy is ~1e-12 at and above ρ_tp and stays
 * below 1e-6 down to ρ ≈ 0.15·ρ_tp. CF2 degrades *far* below the turning point:
 * for large positive η with ρ ≪ ρ_tp (e.g. η = 5, ρ ≤ 1) the relative error
 * grows (up to ~1e-1 at L = 3, η = 5, ρ = 0.5). This is the well-known limit of
 * Steed's method deep in the classically-forbidden region; such points are
 * outside the validated domain. Verified to relative error < 1e-6 (in practice
 * ≤ 3e-10) for L ∈ {0,1,2,3}, |η| ≤ 5, ρ ∈ {0.5,…,20} excluding that corner.
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho > 0`)
 * @returns G_L(η, ρ)
 * @throws Error if `rho <= 0` or `L < 0`
 *
 * @example
 * coulombG(0, 0, 1) // ~0.5403023059 (= cos 1)
 */
export function coulombG(L: f64, eta: f64, rho: f64): f64 {
  return coulombSteed(L, eta, rho).G;
}

/**
 * Both Coulomb wave functions and their derivatives at a point, returned
 * together: `{ F, Fp, G, Gp }` = {F_L, F′_L, G_L, G′_L}(η, ρ). Computed by
 * Steed's method in a single pass (see {@link coulombG}); the four values
 * satisfy the Wronskian F′G − FG′ = 1 to machine precision by construction.
 * The same validated domain as {@link coulombG} applies.
 *
 * @param L - Orbital angular momentum (real, `L >= 0`)
 * @param eta - Sommerfeld parameter (real)
 * @param rho - Radial variable (real, `rho > 0`)
 * @returns `{ F, Fp, G, Gp }`
 * @throws Error if `rho <= 0` or `L < 0`
 *
 * @example
 * coulombFG(0, 0, 1) // { F: sin 1, Fp: cos 1, G: cos 1, Gp: -sin 1 }
 */
export function coulombFG(L: f64, eta: f64, rho: f64): CoulombFG {
  return coulombSteed(L, eta, rho);
}
