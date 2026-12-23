/**
 * Advanced niche special functions: the Riemann–Siegel Z-function, the Lerch
 * transcendent. The Coulomb wave functions (`coulomb.ts`) and the parabolic-cylinder function
 * D_ν (`parabolic-cylinder.ts`) are re-exported here.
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
import { type Cx as CoreCx, cxLerchPhi } from '@danielsimonjr/mathts-core/special';
import { MAX_SIEGEL_Z_T, assertLoopOrder } from '../../shared/limits.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** A complex value as an explicit real/imaginary pair. */
interface Cx {
  re: f64;
  im: f64;
}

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

/** a/b by the core kernel behind `Complex.divide` (correctly rounded in the common range). */
function cDiv(a: Cx, b: Cx): Cx {
  const out = { re: 0, im: 0 };
  complexDivideParts(a.re, a.im, b.re, b.im, out);
  return out;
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
// here for the *complex* log-gamma needed by the Riemann–Siegel theta.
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

function toCoreCx(fn: string, v: unknown): CoreCx {
  if (typeof v === 'number') return { re: v, im: 0 };
  if (isComplex(v)) return { re: v.re, im: v.im };
  throw new TypeError(`${fn}: expected number or Complex, got ${typeof v}`);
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
  const r = cxLerchPhi(zCx, sCx, aCx);
  if (allReal && ((z <= 1 && a > 0) || Math.abs(r.im) <= 1e-14 * Math.max(Math.abs(r.re), 1))) {
    return r.re;
  }
  return new Complex(r.re, r.im);
}

// =============================================================================
// Parabolic cylinder function D_nu(x), D'_nu(x), and SciPy pbdv(nu, x)
// =============================================================================

export { parabolicCylinderD, parabolicCylinderDPrime, pbdv } from './parabolic-cylinder.js';

// =============================================================================
// Coulomb wave functions F_L(eta, rho) and G_L(eta, rho)
// =============================================================================

export { coulombF, coulombFG, coulombG, type CoulombFG } from './coulomb.js';
