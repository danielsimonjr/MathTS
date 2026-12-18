import { logSinPiForReflection } from '../probability/log-sin-pi.js';
/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
/**
 * Typed Special Functions
 *
 * Special mathematical functions using typed-function for runtime dispatch.
 * Includes the error functions, beta/gamma functions, Bessel functions,
 * elliptic integrals, orthogonal polynomials and integral functions.
 *
 * Each single-argument function has a `Float64Array` overload that evaluates
 * the function across a whole array. Multi-argument functions take a `Float64Array`
 * for their varying argument with the remaining parameters fixed. Every Float64Array
 * overload is synchronous and returns a new Float64Array. The WASM bridge call stays
 * first where it exists. For worker threads, use `parallelMap` or
 * `computePool.applyKernel` from `@danielsimonjr/mathts-parallel`.
 *
 * @packageDocumentation
 */

import { mathTyped, Complex } from '@danielsimonjr/mathts-core';
import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { gammaG, gammaP } from '@danielsimonjr/mathts-core/internal';
import { elementwiseUnaryDispatch } from '../wasm/elementwise/wasm-bridge.js';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from './fast-paths/parallel-map.js';
import {
  MAX_CHEBYSHEV_ORDER,
  MAX_LAGUERRE_ORDER,
  MAX_RECURRENCE_ORDER,
  assertArrayWork,
} from '../shared/limits.js';
import { numberLiteral, registerWorkerKernels } from './fast-paths/worker-kernels.js';
import {
  _lgamma,
  sinPiScalar,
  cosPiScalar,
  erfcSelfContained,
  upperGammaQ,
  incompleteBetaFraction,
  besselJ0Series,
  besselJ1Series,
  besselY0Series,
  besselY1Series,
  besselJRealOrder,
  besselYRealOrder,
  besselHankelReal,
  besselGammaAux,
  besselJYTemme,
  besselJYLarge,
  besselUniformJY,
  besselJSeriesReal,
  besselYTemmeSmall,
  besselYTemmeStart,
  besselYUpward,
  besselCF1,
  besselJUnderflows,
  besselYLogBound,
  rgammaScalar,
  airyUCoeffs,
  airyAsymPQ,
  airyScalar,
  erfcScalar,
  betaScalar,
  gammaincScalar,
  gammaincpScalar,
  betaincScalar,
  besselIScalar,
  besselIPlan,
  besselIPositive,
  besselKGate,
  besselKReal,
  besselKScalar,
  besselUniformExponent,
  besselJ0Scalar,
  besselJ1Scalar,
  besselY0Scalar,
  besselY1Scalar,
  besselJScalar,
  besselYScalar,
  airyAiScalar,
  airyBiScalar,
  ellipticKScalar,
  ellipticECompleteScalar,
  LGAMMA_KERNEL_DEPS,
  gammaStirlingDD,
  lgammaScalar,
} from '../wasm/special/scalars.js';
import {
  WASM_SPECIAL_THRESHOLD,
  besselJ0Dispatch,
  besselJ1Dispatch,
  besselJDispatch,
  besselY0Dispatch,
  besselY1Dispatch,
  besselYDispatch,
  assertBesselArrayWork,
  assertBesselIArrayWork,
  assertBesselKArrayWork,
  airyAiDispatch,
  airyBiDispatch,
  ellipticKDispatch,
  ellipticEDispatch,
  lgammaDispatch,
  carlsonRCDispatch,
  carlsonRFDispatch,
  carlsonRDDispatch,
  carlsonRJDispatch,
  ellipticFIncompleteDispatch,
  ellipticEIncompleteDispatch,
  ellipticPiIncompleteDispatch,
  carlsonRCJS,
  carlsonRFJS,
  carlsonRDJS,
  carlsonRJJS,
  ellipticFIncompleteJS,
  ellipticEIncompleteJS,
  ellipticPiIncompleteJS,
  carlsonRCScalar,
  carlsonRFScalar,
  carlsonRDScalar,
  carlsonRJScalar,
  ellipticFIncompleteScalar,
  ellipticEIncompleteScalar,
  ellipticPiIncompleteScalar,
} from '../wasm/special/wasm-bridge.js';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

// =============================================================================
// Internal Helpers
// =============================================================================

// =============================================================================
// Scalar Implementations
//
// Standalone function declarations (not closures): they can be called directly
// and serialized into self-contained worker kernels. They must not reference
// module-level state.
// =============================================================================

export { erfcScalar };

/** Imaginary error function erfi(x). */
function erfiScalar(x: f64): f64 {
  const c = 2 / Math.sqrt(Math.PI);
  let sum: f64 = 0;
  let term: f64 = x;
  for (let n = 0; n < 100; n++) {
    sum += term / (2 * n + 1);
    term *= (x * x) / (n + 1);
    if (Math.abs(term / (2 * n + 3)) < Math.abs(sum) * 1e-15) break;
  }
  return c * sum;
}

/** Digamma function psi(x) = d/dx ln(Gamma(x)). */
function digammaScalar(x: f64): f64 {
  if (x <= 0 && x === Math.floor(x)) return NaN;
  if (x < 0) {
    // psi(x) = psi(1 - x) - pi cot(pi x). The exact reduction keeps the digits next to a negative
    // integer, where Math.PI * -x rounded (digamma(-10.0000000001) was 3.7e-6 off).
    return digammaScalar(-x + 1) + (Math.PI * cosPiScalar(-x)) / sinPiScalar(-x);
  }

  let result = 0;
  let z = x;
  while (z < 8) {
    result -= 1 / z;
    z += 1;
  }

  result += Math.log(z) - 0.5 / z;
  const z2 = 1.0 / (z * z);
  const coeffs = [1.0 / 12, -1.0 / 120, 1.0 / 252, -1.0 / 240, 1.0 / 132, -691.0 / 32760, 1.0 / 12];
  let zPow = z2;
  for (const c of coeffs) {
    result -= c * zPow;
    zPow *= z2;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Bessel J0/J1/Y0/Y1 scalars (besselHankelReal, besselJYTemme, besselJ*Series/besselY*Series and
// besselJ0/J1/Y0/Y1/J/Y scalars) live in ../wasm/special/bessel.ts — single
// source of truth shared with the WASM-bridge JS fallbacks. They stay
// self-contained (inlined literals) so kernelSource can serialize them.
// ---------------------------------------------------------------------------

// Modified Bessel K_nu for a real order: `besselKScalar` and `besselKReal` in
// ../wasm/special/gamma-beta.ts, next to the negative-order I that needs them. A kernel serializes a
// function with its source, so a scalar must call its helpers in its own module.

// Complete elliptic integrals K(m) and E(m) — ellipticKScalar /
// ellipticECompleteScalar — live in ../wasm/special/elliptic.ts (shared with the
// WASM-bridge JS fallbacks). The 2-arg Simpson form below is special.ts-only.

/** Incomplete elliptic integral of the second kind E(phi, m) via Simpson's rule. */
function ellipticEScalar(phi: f64, m: f64): f64 {
  const n = 100;
  const h = phi / n;
  const sinSq = (v: f64) => {
    const s = Math.sin(v);
    return s * s;
  };
  let sum = Math.sqrt(1 - m * sinSq(0)) + Math.sqrt(1 - m * sinSq(phi));
  for (let i = 1; i < n; i++) {
    const t = i * h;
    const weight = i % 2 === 0 ? 2 : 4;
    sum += weight * Math.sqrt(1 - m * sinSq(t));
  }
  return (h / 3) * sum;
}

/** Chebyshev polynomial of the first kind T_n(x). */
function chebyshevTScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // chebyshevT has its own limit: one step is cheaper (chebyshevT(3.5e9, 0.5) took 17.5 s).
  if (ni > 4000000000) {
    throw new RangeError(`chebyshevT: n = ${ni} exceeds the supported maximum of 4000000000`);
  }
  let prev = 1,
    curr = x;
  for (let k = 2; k <= ni; k++) {
    let next = 2 * x * curr - prev;
    if (!Number.isFinite(next)) {
      // The product 2 x T_{k-1} is about twice the result, so it can leave the range one step
      // before T_k does. 2 (x T_{k-1} - prev / 2) is the same value (scaling by 2 is exact) with
      // no such intermediate. It is computed only here, so every finite result keeps its bits.
      next = 2 * (x * curr - 0.5 * prev);
      if (Number.isNaN(next)) return NaN;
      // For |x| > 1, |T_k(x)| grows with k and T_k(x) has the sign (-1)^k when x < -1, so the
      // first overflow decides the result. A further step would compute Infinity - Infinity.
      if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    }
    prev = curr;
    curr = next;
  }
  return curr;
}

/**
 * Certify a signed overflow, or return NaN to leave the answer to the recurrence.
 * For u = exp(-x²/2) H_n(x), u'' + q²u = 0 with q² = 2n + 1 - x².
 * In phase coordinates (u, u'/q), the radius is nondecreasing for x >= 0 and
 * the phase derivative differs from q by at most |q'/q|/2. Its integrated
 * error is log(q(0)/q(x))/2. At this order the initial radius exceeds 2^4000,
 * so any certified nonzero normalized component above the smallest double
 * is larger than the overflow threshold after restoring the radius.
 */
function hermiteOverflow(n: f64, x: f64): f64 {
  if (n < 1024 || Number.isNaN(x)) return NaN;
  const ax = Math.abs(x);
  const odd = n % 2 === 1;
  const k2 = 2 * n + 1;
  const k = Math.sqrt(k2);
  if (ax >= k) {
    // The Jacobi matrix bounds every Hermite root by sqrt(2(n-1)).
    // Pairing opposite roots gives factors x² - root² >= 3 here.
    return odd && x < 0 ? -Infinity : Infinity;
  }
  if (odd && ax === 0) return 0;
  const fraction = ax / k;
  const error = -0.25 * Math.log1p(-fraction * fraction);
  if (error >= 1) return NaN;
  const q = Math.sqrt((k - ax) * (k + ax));
  const phase = (k2 * Math.asin(fraction) + ax * q) / 2;
  const wave = odd ? Math.sin(phase) : Math.cos(phase);
  const roundoff = 1.7763568394002505e-15 * phase;
  if (Math.abs(wave) <= error + roundoff + 5e-324) return NaN;
  const sign = Math.floor(n / 2) % 2 === 0 ? wave : -wave;
  return sign < 0 !== (odd && x < 0) ? -Infinity : Infinity;
}

/** Hermite polynomial H_n(x) (physicist's convention). */
function hermiteHScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n) || n < 0) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return 2 * x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // The literal is MAX_RECURRENCE_ORDER of shared/limits.ts. The values leave the double range
  // after a few hundred steps, but the sign of H_n(x) oscillates with n (H_1000(1.5) < 0 and
  // H_1001(1.5) < 0 with H_300(10) > 0), so the recurrence runs to the end on a rescaled copy.
  if (ni > 2500000000) {
    throw new RangeError(`hermiteH: n = ${ni} exceeds the supported maximum of 2500000000`);
  }
  const certified = hermiteOverflow(ni, x);
  if (!Number.isNaN(certified)) return certified;
  if (Number.isNaN(x)) return NaN;
  // Close to a zero or turning point the phase bound can be inconclusive.
  if (ni > 10000000) {
    throw new RangeError('hermiteH: uncertified overflow requires degree at most 10000000');
  }
  // Scaling by a power of 2 is exact. `curr` stays at or below 2^600 after each step, so a step
  // leaves the range only when |x| is above about 2^422 (or infinite); the true value is then the
  // leading term (2 x)^n, with its sign. `e` counts the scales: H_n(x) = curr * 2^(600 e).
  const big = Math.pow(2, 600);
  const small = Math.pow(2, -600);
  let prev = 1,
    curr = 2 * x,
    e = 0;
  for (let k = 2; k <= ni; k++) {
    const next = 2 * x * curr - 2 * (k - 1) * prev;
    if (Number.isNaN(next)) return NaN;
    if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    prev = curr;
    curr = next;
    if (Math.abs(curr) > big) {
      prev *= small;
      curr *= small;
      e++;
    }
  }
  // Scale back in steps: the value is +-Infinity (with the sign of the scaled recurrence) when it
  // is out of range. There is no shortcut "e >= 2 gives Infinity": H_1001(0) is exactly 0.
  for (let i = 0; i < e && curr !== 0 && Number.isFinite(curr); i++) curr *= big;
  return curr;
}

/** Laguerre polynomial L_n(x). */
function laguerreLScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return 1 - x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  // The literal is MAX_LAGUERRE_ORDER of shared/limits.ts.
  if (ni > 1000000000) {
    throw new RangeError(`laguerreL: n = ${ni} exceeds the supported maximum of 1000000000`);
  }
  // Rescaled recurrence (see hermiteHScalar): the values overflow and their sign oscillates with
  // n (L_1001(3000) < 0 and L_2000(3000) > 0). The numerator (2k - 1 - x) L_{k-1} is about k times
  // the result, so it overflowed before the result did.
  const big = Math.pow(2, 600);
  const small = Math.pow(2, -600);
  let prev = 1,
    curr = 1 - x,
    e = 0;
  for (let k = 2; k <= ni; k++) {
    const next = ((2 * k - 1 - x) * curr - (k - 1) * prev) / k;
    if (Number.isNaN(next)) return NaN;
    // A step out of range means |x| above about 2^422: the value is the leading term
    // (-x)^n / n! with its sign.
    if (!Number.isFinite(next)) return x > 0 && ni % 2 === 1 ? -Infinity : Infinity;
    prev = curr;
    curr = next;
    if (Math.abs(curr) > big) {
      prev *= small;
      curr *= small;
      e++;
    }
  }
  for (let i = 0; i < e && curr !== 0 && Number.isFinite(curr); i++) curr *= big;
  return curr;
}

/** Legendre polynomial P_n(x). */
function legendrePScalar(n: f64, x: f64): f64 {
  // A non-finite order has no defined value, and the recurrence below would never end.
  if (!Number.isFinite(n)) return NaN;
  const ni = Math.round(n);
  if (ni === 0) return 1;
  if (ni === 1) return x;
  // The scalar is serialized into worker kernels, so it cannot import the shared limit.
  if (ni > 2500000000) {
    throw new RangeError(`legendreP: n = ${ni} exceeds the supported maximum of 2500000000`);
  }
  let prev = 1,
    curr = x;
  for (let k = 2; k <= ni; k++) {
    let next = ((2 * k - 1) * x * curr - (k - 1) * prev) / k;
    if (!Number.isFinite(next)) {
      // The numerator (2k - 1) x P_{k-1} is about k times the result, so it can leave the range
      // before P_k does (legendreP(741, 1.5) gave NaN). x P_{k-1} + ((k - 1) / k) (x P_{k-1} - prev)
      // is the same value with no such intermediate. It is computed only here, so every finite
      // result keeps its bits.
      next = x * curr + ((k - 1) / k) * (x * curr - prev);
      if (Number.isNaN(next)) return NaN;
      // For |x| > 1, P_k is monotone in k (|P_k(x)| >= |x|^k) with the sign of x^k, so the first
      // overflow decides. |x| <= 1 never overflows. A further step would compute Infinity - Infinity.
      if (!Number.isFinite(next)) return x < 0 && ni % 2 === 1 ? -Infinity : Infinity;
    }
    prev = curr;
    curr = next;
  }
  return curr;
}

/** Lambert W function (principal branch W_0). */
function lambertWScalar(x: f64): f64 {
  if (x < -1 / Math.E) return NaN;
  if (x === 0) return 0;
  if (x === Math.E) return 1;

  let w: f64;
  if (x < 1) {
    w = x;
  } else if (x < Math.E) {
    w = Math.log(x);
  } else {
    w = Math.log(x) - Math.log(Math.log(x));
  }

  for (let i = 0; i < 100; i++) {
    const ew = Math.exp(w);
    const wew = w * ew;
    const f = wew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) < 1e-15) break;
  }

  return w;
}

/** Lambert W function, lower real branch W_-1. Defined for x in [-1/e, 0); NaN otherwise. */
function lambertWm1Scalar(x: f64): f64 {
  if (x < -1 / Math.E || x >= 0) return NaN;
  if (x === -1 / Math.E) return -1;

  let w = Math.log(-x) - Math.log(-Math.log(-x));

  for (let i = 0; i < 60; i++) {
    const ew = Math.exp(w);
    const wew = w * ew;
    const f = wew - x;
    const fp = ew * (w + 1);
    const fpp = ew * (w + 2);
    const dw = f / (fp - (f * fpp) / (2 * fp));
    w -= dw;
    if (Math.abs(dw) < 1e-15) break;
  }

  return w;
}

/** Cosine integral Ci(x). */
function cosIntegralScalar(x: f64): f64 {
  if (x <= 0) return NaN;
  const euler = 0.5772156649015329;

  // The convergent power series (DLMF §6.6.4) is accurate in double precision up
  // to roughly x ~ 35 before catastrophic cancellation degrades it; the older
  // x <= 4 cutoff handed moderate x to a divergent asymptotic series that
  // produced wildly wrong values (e.g. Ci(10) overflowed to ~1e20). Use the
  // convergent series across its reliable range.
  if (x <= 35) {
    let sum: f64 = 0;
    let term: f64 = 1;
    for (let n = 1; n < 200; n++) {
      term *= (-x * x) / ((2 * n - 1) * (2 * n));
      sum += term / (2 * n);
      if (Math.abs(term / (2 * n)) < Math.abs(sum) * 1e-16) break;
    }
    return euler + Math.log(x) + sum;
  }

  // Auxiliary functions (DLMF §6.12.1):
  //   f(x) ~ (1/x) Σ_{n>=0} (-1)^n (2n)!   / x^{2n}
  //   g(x) ~ (1/x²) Σ_{n>=0} (-1)^n (2n+1)! / x^{2n}
  // Both series are *divergent* — sum only to the smallest term (standard
  // asymptotic practice). The successive-term ratios are (2n)(2n-1)/x² for f
  // and (2n+1)(2n)/x² for g.
  let f: f64 = 1,
    g: f64 = 1;
  let fn: f64 = 1,
    gn: f64 = 1;
  let fDone = false,
    gDone = false;
  for (let n = 1; n <= 60; n++) {
    const fnNext = (fn * (-(2 * n) * (2 * n - 1))) / (x * x);
    const gnNext = (gn * (-(2 * n + 1) * (2 * n))) / (x * x);
    if (!fDone) {
      if (Math.abs(fnNext) > Math.abs(fn)) fDone = true;
      else {
        fn = fnNext;
        f += fn;
      }
    }
    if (!gDone) {
      if (Math.abs(gnNext) > Math.abs(gn)) gDone = true;
      else {
        gn = gnNext;
        g += gn;
      }
    }
    if (fDone && gDone) break;
  }
  f = f / x;
  g = g / (x * x);
  return f * Math.sin(x) - g * Math.cos(x);
}

/** Sine integral Si(x). */
function sinIntegralScalar(x: f64): f64 {
  if (x === 0) return 0;

  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);

  let sum: f64 = 0;
  let term: f64 = ax;
  for (let n = 0; n < 100; n++) {
    sum += term / (2 * n + 1);
    term *= (-ax * ax) / ((2 * n + 2) * (2 * n + 3));
    if (Math.abs(term / (2 * n + 3)) < 1e-15) break;
  }

  return sign * sum;
}

/** Exponential integral Ei(x). */
function expIntegralEiScalar(x: f64): f64 {
  if (x === 0) return -Infinity;
  const euler = 0.5772156649015329;

  if (Math.abs(x) <= 40) {
    let sum: f64 = 0;
    let term: f64 = 1;
    for (let n = 1; n < 200; n++) {
      term *= x / n;
      sum += term / n;
      if (Math.abs(term / n) < Math.abs(sum) * 1e-15) break;
    }
    return euler + Math.log(Math.abs(x)) + sum;
  }

  let sum: f64 = 1;
  let term: f64 = 1;
  for (let n = 1; n <= 30; n++) {
    term *= n / x;
    sum += term;
    if (Math.abs(term) < 1e-15) break;
  }
  return (Math.exp(x) / x) * sum;
}

/** Logarithmic integral li(x) = Ei(ln(x)). */
function logIntegralScalar(x: f64): f64 {
  if (x <= 0 || x === 1) return NaN;
  return expIntegralEiScalar(Math.log(x));
}

/** Fresnel cosine integral C(x). */
function fresnelCScalar(x: f64): f64 {
  const ax = Math.abs(x);
  const sign = x < 0 ? -1 : 1;

  let sum: f64 = ax;
  let term: f64 = ax;
  const piHalf = Math.PI / 2;
  const x4 = ax * ax * ax * ax;

  for (let n = 1; n < 50; n++) {
    term *= (((-piHalf * piHalf * x4) / (2 * n * (2 * n - 1))) * (4 * n - 3)) / (4 * n + 1);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
  }

  return sign * sum;
}

// Airy scalars airyUCoeffs / airyAsymPQ / airyAiScalar / airyBiScalar live
// in ../wasm/special/airy.ts (shared with the WASM-bridge JS fallbacks).

/** Fresnel sine integral S(x). */
function fresnelSScalar(x: f64): f64 {
  const ax = Math.abs(x);
  const sign = x < 0 ? -1 : 1;

  const piHalf = Math.PI / 2;
  let term: f64 = (piHalf * ax * ax * ax) / 3;
  let sum: f64 = term;
  const x4 = ax * ax * ax * ax;

  for (let n = 1; n < 50; n++) {
    term *= (((-piHalf * piHalf * x4) / ((2 * n + 1) * (2 * n))) * (4 * n - 1)) / (4 * n + 3);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-15) break;
  }

  return sign * sum;
}

// =============================================================================
// Error Functions
// =============================================================================

/**
 * Complementary error function: erfc(x) = 1 - erf(x).
 *
 * @param x - Input value, or Float64Array of values
 * @returns 1 - erf(x)
 *
 * @example
 * erfc(0) // 1
 * erfc(1) // ~0.1573
 */
export const erfc = mathTyped('erfc', {
  number: erfcScalar,
  Float64Array: (x: Float64Array): Float64Array => {
    const wasm = elementwiseUnaryDispatch('erfc', x);
    if (wasm) return wasm;
    return f64Unary(x, erfcScalar);
  },
});

/**
 * Imaginary error function: erfi(x) = -i * erf(ix).
 *
 * @param x - Input value, or Float64Array of values
 * @returns erfi(x)
 */
export const erfi = mathTyped('erfi', {
  number: erfiScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, erfiScalar),
});

// =============================================================================
// Beta and Gamma Functions
// =============================================================================

/**
 * Log-gamma function: lgamma(x) = log(|Γ(x)|).
 *
 * Poles at non-positive integers return +Infinity.
 * Negative non-integer inputs use the reflection formula.
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD call `lgammaDispatch`; the AS
 * `lgamma_f64` kernel runs only when `wasmPolicyAllows('lgamma_f64', n)` (n ≥
 * 1_048_576, see `functions/src/wasm/policy.ts`).
 *
 * Reference values:
 *   lgamma(1)   = 0
 *   lgamma(2)   = 0
 *   lgamma(0.5) ≈ 0.5723649429247001 (ln(√π))
 *   lgamma(10)  ≈ 12.801827480081469
 *   lgamma(100) ≈ 359.13420536957544
 *
 * @param x - Input value, or Float64Array of values
 * @returns log(|Γ(x)|)
 */
/**
 * Principal-branch complex log-gamma via the Lanczos approximation (GC6).
 *
 * Matches mpmath.loggamma for Re(z) > 0; for Re(z) < 0.5 it uses Euler's
 * reflection. Uses the same Lanczos coefficients as the complex `gamma`, so the
 * two agree (lgamma(z) = log Γ(z) on this branch). Valid on the principal sheet;
 * for very large |Im(z)| the analytic continuation may differ by 2πi from
 * naive log(Γ(z)) — this evaluates the log-gamma series directly to avoid that.
 */
function lgammaComplex(z: Complex): Complex {
  if (z.re < 0.5) {
    if (z.im === 0 && Number.isInteger(z.re)) return new Complex(Infinity, 0);
    const logSin = logSinPiForReflection(z.re, z.im);
    const refl = lgammaComplex(new Complex(1 - z.re, -z.im));
    return new Complex(Math.log(Math.PI) - logSin.re, -logSin.im).sub(refl);
  }
  const zc = new Complex(z.re - 1, z.im);
  let x: Complex = new Complex(gammaP[0], 0);
  for (let i = 1; i < gammaP.length; i++) {
    x = x.add(new Complex(gammaP[i], 0).div(zc.add(new Complex(i, 0))));
  }
  const t = new Complex(zc.re + gammaG + 0.5, zc.im);
  // 0.5·ln(2π) + (z+0.5)·ln(t) − t + ln(x)
  const halfLog2Pi = new Complex(0.5 * Math.log(2 * Math.PI), 0);
  const term = zc.add(new Complex(0.5, 0)).mul(t.log());
  return halfLog2Pi.add(term).sub(t).add(x.log());
}

/**
 * ln Γ(n) of a bigint: +Infinity at a pole (n ≤ 0); otherwise n = h + l exactly as a
 * double-double (h the nearest double, l the remainder) and Stirling's series at that argument,
 * so the result is within an ulp also where n is not a double. Above about 2.55e305 ln Γ(n)
 * overflows to +Infinity.
 */
function lgammaOfBigint(n: bigint): number {
  if (n <= 0n) return Infinity;
  const h = Number(n);
  if (h < 8) return lgammaScalar(h);
  if (h === Infinity) return Infinity;
  const l = Number(n - BigInt(h));
  const out = [0, 0];
  gammaStirlingDD(h, l, out);
  return out[0] + out[1];
}

/**
 * ln|Γ(x)|. A number is within one ulp (`lgammaScalar`: double-double arithmetic, rounded once;
 * #1872: the Lanczos approximation of before was 5 ulps off at 0.5 and lost the relative accuracy
 * of the small values next to 1 and 2). A bigint is read exactly, also beyond 2^53 (#1872:
 * `lgamma(2n ** 60n)` threw from the safe-integer guard).
 */
export const lgamma = mathTyped('lgamma', {
  number: lgammaScalar,
  bigint: lgammaOfBigint,
  // ln|Γ(x)| of a rational is irrational (except at 1 and 2), so a Fraction gives the number of
  // its value, as the number row does. Before, the Fraction went to the Complex row (#1860).
  Fraction: (x: Fraction): number => lgammaScalar(x.valueOf()),
  // A BigNumber gives ln|Γ(x)| at the precision: the BigNumber Γ, then its logarithm, so the error
  // is at most a unit in the last place of the precision in absolute terms. A pole (0, -1, ...)
  // gives +Infinity, as for a number (SciPy gammaln). Before, a BigNumber went to the Complex row
  // and lgamma(bignumber(2)) was -4.4e-16 + 0i instead of 0 (#1860).
  BigNumber: (x: BigNumber): BigNumber =>
    (factoryScope.gamma as (value: BigNumber) => BigNumber)(x).abs().ln(),
  Complex: lgammaComplex,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return lgammaDispatch(x);
    }
    return f64Unary(x, lgammaScalar);
  },
});

/**
 * Beta function: B(a, b) = Gamma(a) * Gamma(b) / Gamma(a + b).
 *
 * @param a - First parameter (positive), or Float64Array of values
 * @param b - Second parameter (positive)
 * @returns B(a, b)
 *
 * @example
 * beta(2, 3) // 1/12 ~ 0.08333
 */
export const beta = mathTyped('beta', {
  'number, number': betaScalar,
  'Float64Array, number': (a: Float64Array, b: f64): Float64Array =>
    f64Unary(a, (v) => betaScalar(v, b)),
});

/**
 * Regularized lower incomplete gamma function P(a, x) = gamma(a, x) / Gamma(a).
 *
 * @param a - Shape parameter (positive)
 * @param x - Integration upper limit, or Float64Array of limits
 * @returns P(a, x)
 *
 * @example
 * gammainc(1, 1) // 1 - 1/e ~ 0.6321
 */
export const gammainc = mathTyped('gammainc', {
  'number, number': gammaincScalar,
  'number, Float64Array': (a: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => gammaincScalar(a, v)),
});

/**
 * Upper (complementary) regularized incomplete gamma: Q(a, x) = 1 - P(a, x).
 *
 * @param a - Shape parameter (positive)
 * @param x - Lower limit, or Float64Array of limits
 * @returns Q(a, x)
 */
export const gammaincp = mathTyped('gammaincp', {
  'number, number': gammaincpScalar,
  'number, Float64Array': (a: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => gammaincpScalar(a, v)),
});

/**
 * Regularized incomplete beta function I_x(a, b).
 *
 * @param a - First parameter (positive)
 * @param b - Second parameter (positive)
 * @param x - Upper limit in [0, 1], or Float64Array of limits
 * @returns I_x(a, b)
 */
export const betainc = mathTyped('betainc', {
  'number, number, number': betaincScalar,
  'number, number, Float64Array': (a: f64, b: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => betaincScalar(a, b, v)),
});

/**
 * Digamma function: psi(x) = d/dx ln(Gamma(x)).
 *
 * @param x - Input value, or Float64Array of values
 * @returns psi(x)
 *
 * @example
 * digamma(1) // -gamma ~ -0.5772
 */
export const digamma = mathTyped('digamma', {
  number: digammaScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, digammaScalar),
});

// =============================================================================
// Bessel Functions
// =============================================================================

/**
 * Bessel function of the first kind, order 0: J0(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value, or Float64Array of values
 * @returns J0(x)
 */
export const besselJ0 = mathTyped('besselJ0', {
  number: besselJ0Scalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJ0Dispatch(x);
    }
    return f64Unary(x, besselJ0Scalar);
  },
});

/**
 * Bessel function of the first kind, order 1: J1(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value, or Float64Array of values
 * @returns J1(x)
 */
export const besselJ1 = mathTyped('besselJ1', {
  number: besselJ1Scalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJ1Dispatch(x);
    }
    return f64Unary(x, besselJ1Scalar);
  },
});

/**
 * Bessel function of the second kind, order 0: Y0(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y0(x)
 */
export const besselY0 = mathTyped('besselY0', {
  number: besselY0Scalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselY0Dispatch(x);
    }
    return f64Unary(x, besselY0Scalar);
  },
});

/**
 * Bessel function of the second kind, order 1: Y1(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y1(x)
 */
export const besselY1 = mathTyped('besselY1', {
  number: besselY1Scalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselY1Dispatch(x);
    }
    return f64Unary(x, besselY1Scalar);
  },
});

/**
 * Bessel function of the first kind, J_nu(x), for a real order.
 *
 * The zero bound of J runs before the order limit, so a huge order with a small x gives 0 at
 * once. An order above 2500000000 that passes the bound throws a RangeError, and one call near
 * that limit takes up to about 20 s. The array form counts the total steps of its elements
 * (`assertBesselArrayWork`). J_nu(x) of a negative real order at x = 0 is a signed Infinity.
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param n - Order (real)
 * @param x - Input value, or Float64Array of values
 * @returns J_n(x)
 */
export const besselJ = mathTyped('besselJ', {
  'number, number': besselJScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselJ', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselJDispatch(n, x);
    }
    return f64Unary(x, (v) => besselJScalar(n, v));
  },
});

/**
 * Bessel function of the second kind, Y_nu(x), for a real order.
 *
 * The overflow bound of Y runs before the order limit: Y_n(x) below -1.8e308 is -Infinity at
 * once. An order above 2500000000 that passes the bound throws a RangeError, and one call near
 * that limit takes up to about 20 s. The array form counts the total steps of its elements
 * (`assertBesselArrayWork`).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Bessel kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * @param n - Order (real)
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns Y_n(x)
 */
export const besselY = mathTyped('besselY', {
  'number, number': besselYScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselArrayWork('besselY', n, x);
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return besselYDispatch(n, x);
    }
    return f64Unary(x, (v) => besselYScalar(n, v));
  },
});

/**
 * Modified Bessel function of the first kind, I_nu(x), for a real order.
 *
 * A negative x gives (-1)^n I_n(|x|) for an integer order and NaN for any other order. The
 * work of one call is about nu + 2 m steps (m is the index of the largest term of the series);
 * a call above 2500000000 steps throws a RangeError, and the array form counts the total of its
 * elements (`besselIPlan`).
 *
 * @param n - Order (real)
 * @param x - Input value, or Float64Array of values
 * @returns I_nu(x)
 */
export const besselI = mathTyped('besselI', {
  'number, number': besselIScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselIArrayWork(n, x);
    return f64Unary(x, (v) => besselIScalar(n, v));
  },
});

/**
 * Modified Bessel function of the second kind, K_nu(x), for a real order (K_(-nu) = K_nu).
 *
 * A value far outside the double range returns 0 or Infinity at once (`besselKGate`). Otherwise
 * the work of one call is about |nu| steps; an order above 2500000000 throws a RangeError, and
 * the array form counts the total of its elements.
 *
 * @param n - Order (real)
 * @param x - Input value (must be positive), or Float64Array of values
 * @returns K_n(x)
 */
export const besselK = mathTyped('besselK', {
  'number, number': besselKScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertBesselKArrayWork(n, x);
    return f64Unary(x, (v) => besselKScalar(n, v));
  },
});

// =============================================================================
// Elliptic Integrals
// =============================================================================

/**
 * Complete elliptic integral of the first kind K(m).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; elliptic
 * kernels are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm: AGM (arithmetic-geometric mean) — K = π / (2·agm(1, √(1−m))).
 * Converges quadratically; ~10 iterations for full f64 precision.
 *
 * Domain: m ∈ [0, 1).  K(1) = +∞.  m < 0 or m > 1 → NaN.
 *
 * Reference values (DLMF §19.6):
 *   K(0) = π/2 ≈ 1.5707963267948966
 *   K(0.5) ≈ 1.8540746773013719
 *   K(0.99) ≈ 3.6956373629898747
 *
 * @param m - Parameter (0 <= m < 1), or Float64Array of parameters
 * @returns K(m)
 */
export const ellipticK = mathTyped('ellipticK', {
  number: ellipticKScalar,
  Float64Array: (m: Float64Array): Float64Array => {
    if (m.length >= WASM_SPECIAL_THRESHOLD) {
      return ellipticKDispatch(m);
    }
    return f64Unary(m, ellipticKScalar);
  },
});

/**
 * Elliptic integral of the second kind E(phi, m) or complete form E(m).
 *
 * With one number argument, returns the complete integral E(m).
 * With a Float64Array, dispatches the complete integral E(m) across the array.
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; elliptic
 * kernels are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm: Carlson-Bulirsch AGM variant (complete form).
 * Domain: m ∈ [0, 1].  E(0) = π/2, E(1) = 1.  m < 0 or m > 1 → NaN.
 *
 * Reference values (DLMF §19.6):
 *   E(0) = π/2 ≈ 1.5707963267948966
 *   E(0.5) ≈ 1.3506438810476755
 *   E(1) = 1.0
 *
 * @param phi - Amplitude (radians), or Float64Array of m-values for complete form
 * @param m - Parameter (0 <= m <= 1)
 * @returns E(phi, m), or E(m) for the single-argument / array form
 */
export const ellipticE = mathTyped('ellipticE', {
  'number, number': ellipticEScalar,
  number: ellipticECompleteScalar,
  Float64Array: (m: Float64Array): Float64Array => {
    if (m.length >= WASM_SPECIAL_THRESHOLD) {
      return ellipticEDispatch(m);
    }
    return f64Unary(m, ellipticECompleteScalar);
  },
});

// =============================================================================
// Orthogonal Polynomials
// =============================================================================

/** The per-call budget of each polynomial family: the order limit of its scalar (#1290). */
const POLYNOMIAL_CALL_BUDGET = {
  chebyshevT: MAX_CHEBYSHEV_ORDER,
  hermiteH: 10_000_000,
  laguerreL: MAX_LAGUERRE_ORDER,
  legendreP: MAX_RECURRENCE_ORDER,
} as const;

/**
 * Recurrence steps that `chebyshevTScalar` and `legendrePScalar` run for the degree `ni` at `x`.
 * For `|x| > 1` both stop at the first overflow: `|T_k(x)| >= (|x| + sqrt(x^2 - 1))^k / 2` and
 * `P_k(x) >= |x|^k` (the mean of `(x + sqrt(x^2 - 1) cos t)^k`, by Jensen), so the value
 * is above the largest double after about `709.8 / ln|x|` steps. A NaN `x` ends at the first step.
 */
function overflowSteps(kind: 'chebyshevT' | 'legendreP', ni: number, x: number): number {
  if (Number.isNaN(x)) return 0;
  const ax = Math.abs(x);
  if (ax <= 1) return ni;
  const rate = kind === 'chebyshevT' ? Math.acosh(ax) : Math.log(ax);
  return Math.min(ni, Math.ceil(709.8 / rate) + 3);
}

/**
 * Throw a RangeError when one array call of `chebyshevT`, `hermiteH`, `legendreP` or `laguerreL`
 * needs more recurrence steps than the order limit of its scalar. The scalar limit bounds one
 * element, so an array of 1000 elements at the largest degree ran for hours. A degree that the
 * scalar rejects keeps the message of the scalar. `laguerreL` and `hermiteH` count the full degree
 * for every element that is not NaN.
 *
 * @param kind - Polynomial family
 * @param n - Degree
 * @param xs - Arguments
 * @throws RangeError if the total work is above the budget of the family
 */
function assertPolynomialArrayWork(
  kind: keyof typeof POLYNOMIAL_CALL_BUDGET,
  n: number,
  xs: Float64Array
): void {
  if (!Number.isFinite(n)) return;
  const ni = Math.round(n);
  const max = POLYNOMIAL_CALL_BUDGET[kind];
  if (ni < 2 || ni > max || ni * xs.length <= max) return;
  let steps = 0;
  for (let i = 0; i < xs.length; i++) {
    if (Number.isNaN(xs[i])) continue;
    steps +=
      kind === 'laguerreL'
        ? ni
        : kind === 'hermiteH'
          ? Number.isNaN(hermiteOverflow(ni, xs[i]))
            ? ni
            : 0
          : overflowSteps(kind, ni, xs[i]);
  }
  assertArrayWork(kind, n, xs.length, Math.ceil(steps), max);
}

/**
 * Chebyshev polynomial of the first kind T_n(x).
 *
 * @param n - Degree
 * @param x - Input value, or Float64Array of values
 * @returns T_n(x)
 */
export const chebyshevT = mathTyped('chebyshevT', {
  'number, number': chebyshevTScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('chebyshevT', n, x);
    return f64Unary(x, (v) => chebyshevTScalar(n, v));
  },
});

/**
 * Hermite polynomial H_n(x) (physicist's convention).
 *
 * @param n - Degree
 * @param x - Input value, or Float64Array of values
 * @returns H_n(x)
 */
export const hermiteH = mathTyped('hermiteH', {
  'number, number': hermiteHScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('hermiteH', n, x);
    return f64Unary(x, (v) => hermiteHScalar(n, v));
  },
});

/**
 * Laguerre polynomial L_n(x).
 *
 * @param n - Degree
 * @param x - Input value, or Float64Array of values
 * @returns L_n(x)
 */
export const laguerreL = mathTyped('laguerreL', {
  'number, number': laguerreLScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('laguerreL', n, x);
    return f64Unary(x, (v) => laguerreLScalar(n, v));
  },
});

/**
 * Legendre polynomial P_n(x).
 *
 * @param n - Degree
 * @param x - Input value in [-1, 1], or Float64Array of values
 * @returns P_n(x)
 */
export const legendreP = mathTyped('legendreP', {
  'number, number': legendrePScalar,
  'number, Float64Array': (n: f64, x: Float64Array): Float64Array => {
    assertPolynomialArrayWork('legendreP', n, x);
    return f64Unary(x, (v) => legendrePScalar(n, v));
  },
});

// =============================================================================
// Lambert W Function
// =============================================================================

/**
 * Lambert W function.
 *
 * @param x - Input value (>= -1/e), or Float64Array of values
 * @param branch - Branch selector: 0 (default, principal branch W_0) or -1
 *   (lower real branch W_-1, defined for x in [-1/e, 0); NaN outside that range)
 * @returns W_branch(x)
 *
 * @example
 * lambertW(1) // ~0.5671 (omega constant)
 * lambertW(-0.3, -1) // ~-1.7813 (lower branch)
 */
export const lambertW = mathTyped('lambertW', {
  number: lambertWScalar,
  'number, number': (x: f64, branch: f64): f64 => {
    if (branch === 0) return lambertWScalar(x);
    if (branch === -1) return lambertWm1Scalar(x);
    throw new Error('lambertW: branch must be 0 or -1');
  },
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, lambertWScalar),
});

// =============================================================================
// Integral Functions
// =============================================================================

/**
 * Cosine integral Ci(x).
 *
 * @param x - Input value (positive), or Float64Array of values
 * @returns Ci(x)
 */
export const cosIntegral = mathTyped('cosIntegral', {
  number: cosIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, cosIntegralScalar),
});

/**
 * Sine integral Si(x).
 *
 * @param x - Input value, or Float64Array of values
 * @returns Si(x)
 */
export const sinIntegral = mathTyped('sinIntegral', {
  number: sinIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, sinIntegralScalar),
});

/**
 * Logarithmic integral li(x) = Ei(ln(x)).
 *
 * @param x - Input value (> 0, != 1), or Float64Array of values
 * @returns li(x)
 */
export const logIntegral = mathTyped('logIntegral', {
  number: logIntegralScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, logIntegralScalar),
});

/**
 * Exponential integral Ei(x).
 *
 * @param x - Input value (x != 0), or Float64Array of values
 * @returns Ei(x)
 */
export const expIntegralEi = mathTyped('expIntegralEi', {
  number: expIntegralEiScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, expIntegralEiScalar),
});

// =============================================================================
// Fresnel Integrals
// =============================================================================

/**
 * Fresnel cosine integral C(x) = integral_0^x cos(pi*t^2/2) dt.
 *
 * @param x - Input value, or Float64Array of values
 * @returns C(x)
 */
export const fresnelC = mathTyped('fresnelC', {
  number: fresnelCScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, fresnelCScalar),
});

/**
 * Fresnel sine integral S(x) = integral_0^x sin(pi*t^2/2) dt.
 *
 * @param x - Input value, or Float64Array of values
 * @returns S(x)
 */
export const fresnelS = mathTyped('fresnelS', {
  number: fresnelSScalar,
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, fresnelSScalar),
});

// =============================================================================
// Airy Functions
// =============================================================================

/**
 * Airy function of the first kind Ai(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Airy kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Algorithm:
 *   - |x| ≤ 4.5: power series (DLMF §9.2.2) — ~1e-10 relative error
 *   - x > 4.5:   decaying asymptotic exp(−ζ)/... (DLMF §9.7.3) — ~1e-7
 *   - x < −4.5:  oscillatory asymptotic sin/cos (DLMF §9.7.5) — ~1e-7
 *
 * Reference values (DLMF §9.2):
 *   Ai(0) ≈ 0.355028053887817
 *   Ai(1) ≈ 0.135292416312881
 *   Ai(−1) ≈ 0.535560883292352
 *
 * @param x - Input value, or Float64Array of values
 * @returns Ai(x)
 */
export const airyAi = mathTyped('airyAi', {
  number: airyAiScalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return airyAiDispatch(x);
    }
    return f64Unary(x, airyAiScalar);
  },
});

/**
 * Airy function of the second kind Bi(x).
 *
 * Float64Array paths at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Airy kernels
 * are absent from `wasmPolicyAllows` (`functions/src/wasm/policy.ts`), so JS runs.
 *
 * Reference values (DLMF §9.2):
 *   Bi(0) ≈ 0.614926627446001
 *   Bi(1) ≈ 1.207423594952871
 *   Bi(−1) ≈ 0.103997389496945
 *
 * @param x - Input value, or Float64Array of values
 * @returns Bi(x)
 */
export const airyBi = mathTyped('airyBi', {
  number: airyBiScalar,
  Float64Array: (x: Float64Array): Float64Array => {
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      return airyBiDispatch(x);
    }
    return f64Unary(x, airyBiScalar);
  },
});

// =============================================================================
// Carlson Symmetric Forms (Slice 6.4)
//
// Scalar inputs use the JS implementation directly.
// Float64Array inputs at ≥ WASM_SPECIAL_THRESHOLD consult the bridge; Carlson
// kernels are absent from wasmPolicyAllows (policy.ts) — JS fallback runs.
// =============================================================================

/**
 * Carlson degenerate symmetric integral RC(x, y).
 *
 * RC(x, y) = ∫_0^∞ dt / ((t+x)^{1/2} (t+y))
 *
 * Identities: RC(0, 1) = π/2; RC(1, 1) = 1.
 *
 * Reference: DLMF §19.16.6; Numerical Recipes §6.11.
 *
 * @param x - First argument (≥ 0), or Float64Array of values
 * @param y - Second argument (≠ 0), or Float64Array of values
 */
export const carlsonRC = mathTyped('carlsonRC', {
  'number, number': carlsonRCScalar,
  'Float64Array, Float64Array': (xs: Float64Array, ys: Float64Array): Float64Array => {
    if (xs.length >= WASM_SPECIAL_THRESHOLD) return carlsonRCDispatch(xs, ys);
    return carlsonRCJS(xs, ys);
  },
});

/**
 * Carlson symmetric integral RF(x, y, z).
 *
 * RF(x, y, z) = (1/2) ∫_0^∞ dt / (√(t+x)·√(t+y)·√(t+z))
 *
 * Symmetry: RF is symmetric in all three arguments.
 * Identity: RF(0, 1, 2) ≈ 1.3110287771461...
 *
 * Reference: DLMF §19.16.1; Numerical Recipes §6.11.
 */
export const carlsonRF = mathTyped('carlsonRF', {
  'number, number, number': carlsonRFScalar,
  'Float64Array, Float64Array, Float64Array': (
    xs: Float64Array,
    ys: Float64Array,
    zs: Float64Array
  ): Float64Array => {
    if (xs.length >= WASM_SPECIAL_THRESHOLD) return carlsonRFDispatch(xs, ys, zs);
    return carlsonRFJS(xs, ys, zs);
  },
});

/**
 * Carlson symmetric integral RD(x, y, z).
 *
 * RD(x, y, z) = (3/2) ∫_0^∞ dt / (√(t+x)·√(t+y)·(t+z)^{3/2})
 *
 * Identity: RD(0, 2, 1) ≈ 1.7972103521033...
 *
 * Reference: DLMF §19.16.5; Numerical Recipes §6.11.
 */
export const carlsonRD = mathTyped('carlsonRD', {
  'number, number, number': carlsonRDScalar,
  'Float64Array, Float64Array, Float64Array': (
    xs: Float64Array,
    ys: Float64Array,
    zs: Float64Array
  ): Float64Array => {
    if (xs.length >= WASM_SPECIAL_THRESHOLD) return carlsonRDDispatch(xs, ys, zs);
    return carlsonRDJS(xs, ys, zs);
  },
});

/**
 * Carlson symmetric integral RJ(x, y, z, p).
 *
 * RJ(x, y, z, p) = (3/2) ∫_0^∞ dt / ((t+p)·√(t+x)·√(t+y)·√(t+z))
 *
 * Reference: DLMF §19.16.2; Numerical Recipes §6.11.
 */
export const carlsonRJ = mathTyped('carlsonRJ', {
  'number, number, number, number': carlsonRJScalar,
  'Float64Array, Float64Array, Float64Array, Float64Array': (
    xs: Float64Array,
    ys: Float64Array,
    zs: Float64Array,
    ps: Float64Array
  ): Float64Array => {
    if (xs.length >= WASM_SPECIAL_THRESHOLD) return carlsonRJDispatch(xs, ys, zs, ps);
    return carlsonRJJS(xs, ys, zs, ps);
  },
});

// =============================================================================
// Incomplete Elliptic Integrals (Slice 6.4)
//
// Built atop Carlson R-forms (DLMF §19.25 Legendre–Carlson identities).
// `ellipticE` already exists as the complete integral (1-arg) and as the
// 2-arg form (phi, m) via Simpson quadrature.  The new `ellipticEIncomplete`
// is added as a separate export to avoid naming conflicts and to clarify that
// it uses the Carlson-based algorithm (higher accuracy than Simpson).
// =============================================================================

/**
 * Incomplete elliptic integral of the first kind F(φ, m).
 *
 * F(φ, m) = ∫_0^φ dθ / √(1 − m·sin²θ)
 *
 * Implemented via F(φ, m) = sin(φ)·RF(cos²φ, 1−m·sin²φ, 1) (DLMF §19.25.5).
 *
 * Special cases: F(0, m) = 0; F(π/2, m) = K(m).
 *
 * Reference values (DLMF §19.6): F(π/2, 0.5) = K(0.5) ≈ 1.8540746773013719.
 *
 * @param phi - Amplitude in [0, π/2]
 * @param m - Parameter in [0, 1)
 */
export const ellipticF = mathTyped('ellipticF', {
  'number, number': ellipticFIncompleteScalar,
  'Float64Array, Float64Array': (phis: Float64Array, ms: Float64Array): Float64Array => {
    if (phis.length >= WASM_SPECIAL_THRESHOLD) return ellipticFIncompleteDispatch(phis, ms);
    return ellipticFIncompleteJS(phis, ms);
  },
});

/**
 * Incomplete elliptic integral of the second kind E(φ, m) — Carlson form.
 *
 * E(φ, m) = ∫_0^φ √(1 − m·sin²θ) dθ
 *
 * Implemented via Carlson forms (DLMF §19.25.7):
 *   E(φ, m) = sin(φ)·RF(c², 1−m·s², 1) − (m/3)·s³·RD(c², 1−m·s², 1)
 *
 * Special cases: E(0, m) = 0; E(π/2, m) = E(m) (complete second kind).
 *
 * Named `ellipticEIncomplete` to distinguish from the existing `ellipticE`
 * export which handles both the complete form (1-arg) and the Simpson
 * 2-arg form.
 */
export const ellipticEIncomplete = mathTyped('ellipticEIncomplete', {
  'number, number': ellipticEIncompleteScalar,
  'Float64Array, Float64Array': (phis: Float64Array, ms: Float64Array): Float64Array => {
    if (phis.length >= WASM_SPECIAL_THRESHOLD) return ellipticEIncompleteDispatch(phis, ms);
    return ellipticEIncompleteJS(phis, ms);
  },
});

/**
 * Incomplete elliptic integral of the third kind Π(n, φ, m).
 *
 * Π(n, φ, m) = ∫_0^φ dθ / ((1 − n·sin²θ)·√(1 − m·sin²θ))
 *
 * Implemented via Carlson forms (DLMF §19.25.9):
 *   Π(n, φ, m) = sin(φ)·RF(c², 1−m·s², 1) + (n/3)·s³·RJ(c², 1−m·s², 1, 1−n·s²)
 *
 * Special cases: Π(n, 0, m) = 0; Π(n, π/2, m) = Π(n, m) (complete third kind).
 *
 * Reference: DLMF §19.6, Abramowitz & Stegun §17.7.
 */
export const ellipticPi = mathTyped('ellipticPi', {
  'number, number, number': ellipticPiIncompleteScalar,
  'Float64Array, Float64Array, Float64Array': (
    ns: Float64Array,
    phis: Float64Array,
    ms: Float64Array
  ): Float64Array => {
    if (ns.length >= WASM_SPECIAL_THRESHOLD) return ellipticPiIncompleteDispatch(ns, phis, ms);
    return ellipticPiIncompleteJS(ns, phis, ms);
  },
});

// =============================================================================
// Named Export Collection
// =============================================================================

// Worker kernel sources for `workerKernel` (see fast-paths/worker-kernels.ts). Each source holds the
// scalar that the synchronous function runs. The worker result is equal bit for bit.
registerWorkerKernels({
  erfc: [0, 0, () => kernelSource([erfcSelfContained, erfcScalar], '(x) => erfcScalar(x)')],
  erfi: [0, 0, () => kernelSource([erfiScalar], '(x) => erfiScalar(x)')],
  lgamma: [0, 0, () => kernelSource(LGAMMA_KERNEL_DEPS, '(x) => lgammaScalar(x)')],
  beta: [
    1,
    1,
    (b: number) =>
      kernelSource([sinPiScalar, _lgamma, betaScalar], `(a) => betaScalar(a, ${numberLiteral(b)})`),
  ],
  gammainc: [
    1,
    1,
    (a: number) =>
      kernelSource(
        [sinPiScalar, _lgamma, upperGammaQ, gammaincScalar],
        `(x) => gammaincScalar(${numberLiteral(a)}, x)`
      ),
  ],
  gammaincp: [
    1,
    1,
    (a: number) =>
      kernelSource(
        [sinPiScalar, _lgamma, upperGammaQ, gammaincScalar, gammaincpScalar],
        `(x) => gammaincpScalar(${numberLiteral(a)}, x)`
      ),
  ],
  betainc: [
    2,
    2,
    (a: number, b: number) =>
      kernelSource(
        [sinPiScalar, _lgamma, incompleteBetaFraction, betaincScalar],
        `(x) => betaincScalar(${numberLiteral(a)}, ${numberLiteral(b)}, x)`
      ),
  ],
  digamma: [
    0,
    0,
    () => kernelSource([sinPiScalar, cosPiScalar, digammaScalar], '(x) => digammaScalar(x)'),
  ],
  besselJ0: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ0Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJ0Scalar,
        ],
        '(x) => besselJ0Scalar(x)'
      ),
  ],
  besselJ1: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ1Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJ1Scalar,
        ],
        '(x) => besselJ1Scalar(x)'
      ),
  ],
  besselY0: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ0Series,
          besselY0Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselY0Scalar,
        ],
        '(x) => besselY0Scalar(x)'
      ),
  ],
  besselY1: [
    0,
    0,
    () =>
      kernelSource(
        [
          besselJ1Series,
          besselY1Series,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselY1Scalar,
        ],
        '(x) => besselY1Scalar(x)'
      ),
  ],
  besselJ: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          besselJ0Series,
          besselJ1Series,
          besselJ0Scalar,
          besselJ1Scalar,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          besselJYLarge,
          airyUCoeffs,
          airyAsymPQ,
          airyScalar,
          airyAiScalar,
          airyBiScalar,
          besselUniformJY,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJSeriesReal,
          besselJUnderflows,
          besselYLogBound,
          besselJRealOrder,
          besselJScalar,
        ],
        `(x) => besselJScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselY: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          besselJ0Series,
          besselJ1Series,
          besselY0Series,
          besselY1Series,
          besselJ0Scalar,
          besselJ1Scalar,
          besselY0Scalar,
          besselY1Scalar,
          besselGammaAux,
          besselCF1,
          besselYTemmeStart,
          besselYUpward,
          besselJYTemme,
          besselHankelReal,
          besselJYLarge,
          airyUCoeffs,
          airyAsymPQ,
          airyScalar,
          airyAiScalar,
          airyBiScalar,
          besselUniformJY,
          sinPiScalar,
          cosPiScalar,
          _lgamma,
          rgammaScalar,
          besselJSeriesReal,
          besselYTemmeSmall,
          besselJUnderflows,
          besselYLogBound,
          besselJRealOrder,
          besselYRealOrder,
          besselYScalar,
        ],
        `(x) => besselYScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselI: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [
          sinPiScalar,
          _lgamma,
          rgammaScalar,
          besselGammaAux,
          besselUniformExponent,
          besselKGate,
          besselKReal,
          besselIPlan,
          besselIPositive,
          besselIScalar,
        ],
        `(x) => besselIScalar(${numberLiteral(n)}, x)`
      ),
  ],
  besselK: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [besselGammaAux, besselUniformExponent, besselKGate, besselKReal, besselKScalar],
        `(x) => besselKScalar(${numberLiteral(n)}, x)`
      ),
  ],
  ellipticK: [0, 0, () => kernelSource([ellipticKScalar], '(m) => ellipticKScalar(m)')],
  ellipticE: [
    0,
    0,
    () =>
      kernelSource([ellipticEScalar, ellipticECompleteScalar], '(m) => ellipticECompleteScalar(m)'),
  ],
  chebyshevT: [
    1,
    1,
    (n: number) =>
      kernelSource([chebyshevTScalar], `(x) => chebyshevTScalar(${numberLiteral(n)}, x)`),
  ],
  hermiteH: [
    1,
    1,
    (n: number) =>
      kernelSource(
        [hermiteOverflow, hermiteHScalar],
        `(x) => hermiteHScalar(${numberLiteral(n)}, x)`
      ),
  ],
  laguerreL: [
    1,
    1,
    (n: number) =>
      kernelSource([laguerreLScalar], `(x) => laguerreLScalar(${numberLiteral(n)}, x)`),
  ],
  legendreP: [
    1,
    1,
    (n: number) =>
      kernelSource([legendrePScalar], `(x) => legendrePScalar(${numberLiteral(n)}, x)`),
  ],
  lambertW: [0, 0, () => kernelSource([lambertWScalar], '(x) => lambertWScalar(x)')],
  cosIntegral: [0, 0, () => kernelSource([cosIntegralScalar], '(x) => cosIntegralScalar(x)')],
  sinIntegral: [0, 0, () => kernelSource([sinIntegralScalar], '(x) => sinIntegralScalar(x)')],
  logIntegral: [
    0,
    0,
    () => kernelSource([expIntegralEiScalar, logIntegralScalar], '(x) => logIntegralScalar(x)'),
  ],
  expIntegralEi: [0, 0, () => kernelSource([expIntegralEiScalar], '(x) => expIntegralEiScalar(x)')],
  fresnelC: [0, 0, () => kernelSource([fresnelCScalar], '(x) => fresnelCScalar(x)')],
  fresnelS: [0, 0, () => kernelSource([fresnelSScalar], '(x) => fresnelSScalar(x)')],
  airyAi: [
    0,
    0,
    () =>
      kernelSource([airyUCoeffs, airyAsymPQ, airyScalar, airyAiScalar], '(x) => airyAiScalar(x)'),
  ],
  airyBi: [
    0,
    0,
    () =>
      kernelSource([airyUCoeffs, airyAsymPQ, airyScalar, airyBiScalar], '(x) => airyBiScalar(x)'),
  ],
});

/**
 * All typed special functions.
 */
export const typedSpecial = {
  erfc,
  lgamma,
  beta,
  gammainc,
  digamma,
  besselJ0,
  besselJ1,
  besselY0,
  besselY1,
  besselJ,
  besselY,
  besselI,
  besselK,
  betainc,
  gammaincp,
  ellipticK,
  ellipticE,
  chebyshevT,
  hermiteH,
  laguerreL,
  legendreP,
  lambertW,
  erfi,
  cosIntegral,
  sinIntegral,
  logIntegral,
  expIntegralEi,
  fresnelC,
  fresnelS,
  airyAi,
  airyBi,
  carlsonRC,
  carlsonRF,
  carlsonRD,
  carlsonRJ,
  ellipticF,
  ellipticEIncomplete,
  ellipticPi,
};
