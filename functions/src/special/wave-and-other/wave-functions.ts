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

import { complexDivideParts, complexInverseParts } from '@danielsimonjr/mathts-core/internal';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { _lgamma, rgammaScalar } from '../../wasm/special/scalars.js';
import { hyp1f1 } from '../integrals-and-elliptic/hypergeometric.js';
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
// Lerch transcendent
// =============================================================================

/** Hard cap on Lerch series terms (|z| very close to 1 converges slowly). */
const LERCH_MAX_TERMS = 200000;

/**
 * Lerch transcendent Φ(z, s, a) = Σ_{k≥0} z^k / (a + k)^s, evaluated by its
 * defining power series (DLMF 25.14.1), which converges for `|z| < 1` and any
 * real `s`, provided `a > 0` (so no denominator vanishes).
 *
 * Analytic continuation to `|z| ≥ 1` is out of scope and throws. The boundary
 * case Φ(1, s, a) = ζ(s, a) is the Hurwitz zeta, not implemented here.
 *
 * Cross-check: the polylogarithm satisfies `Li_s(z) = z · Φ(z, s, 1)`.
 *
 * Verified against `mpmath.lerchphi` (dps=30) to relative error < 1e-12 across
 * real `z ∈ (−1, 1)` and assorted `s`, `a`.
 *
 * @param z - Argument, must satisfy `|z| < 1`
 * @param s - Order (any real number)
 * @param a - Offset (real, `a > 0`)
 * @returns Φ(z, s, a)
 * @throws Error if `|z| >= 1`, or if `a + k <= 0` for some term (a <= 0)
 *
 * @example
 * lerchPhi(0.5, 2, 1) // ~1.1644810529 (= 2·Li_2(0.5))
 */
export function lerchPhi(z: f64, s: f64, a: f64): f64 {
  if (typeof z !== 'number' || typeof s !== 'number' || typeof a !== 'number') {
    throw new TypeError('lerchPhi: expected three numeric scalars');
  }
  if (Math.abs(z) >= 1) {
    throw new Error('lerchPhi: only |z| < 1 is supported (analytic continuation not implemented)');
  }
  if (a <= 0) {
    throw prefixedDomainError('lerchPhi', 'a must be > 0');
  }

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

// =============================================================================
// Parabolic cylinder function D_nu(x)
// =============================================================================

/**
 * Parabolic cylinder function D_ν(x) (Whittaker's form), via the confluent
 * hypergeometric representation (Abramowitz & Stegun 19.3.1 / DLMF 12.4.1):
 *
 *   D_ν(x) = 2^{ν/2} e^{−x²/4} [ √π / Γ((1−ν)/2) · M(−ν/2; 1/2; x²/2)
 *                              − √(2π) x / Γ(−ν/2) · M((1−ν)/2; 3/2; x²/2) ]
 *
 * where M = ₁F₁ is Kummer's function (`hyp1f1`). The even/odd split makes this
 * valid for any real order ν and any real x (D_ν is entire in x); accuracy is
 * best for moderate |x| where the ₁F₁ series converges without heavy
 * cancellation.
 *
 * Verified against `mpmath.pcfd` (dps=30) to relative error < 1e-10 on a corpus
 * of real (ν, x) with |x| ≤ ~2.
 *
 * @param nu - Order (real)
 * @param x - Argument (real)
 * @returns D_ν(x)
 *
 * @example
 * parabolicCylinderD(0, 1) // ~0.7788007831 (= e^{-1/4})
 */
export function parabolicCylinderD(nu: f64, x: f64): f64 {
  const z = (x * x) / 2;
  const even = rgammaScalar((1 - nu) / 2) * hyp1f1(-nu / 2, 0.5, z);
  const odd = rgammaScalar(-nu / 2) * hyp1f1((1 - nu) / 2, 1.5, z);
  return (
    Math.pow(2, nu / 2) *
    Math.exp(-(x * x) / 4) *
    (Math.sqrt(Math.PI) * even - Math.sqrt(2 * Math.PI) * x * odd)
  );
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
