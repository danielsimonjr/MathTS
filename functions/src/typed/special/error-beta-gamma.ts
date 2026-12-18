/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { logSinPiForReflection } from '../../probability/log-sin-pi.js';
import { mathTyped, Complex } from '@danielsimonjr/mathts-core';
import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import { gammaG, gammaP } from '@danielsimonjr/mathts-core/internal';
import { elementwiseUnaryDispatch } from '../../wasm/elementwise/wasm-bridge.js';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { kernelSource } from '../fast-paths/parallel-map.js';
import { numberLiteral, type registerWorkerKernels } from '../fast-paths/worker-kernels.js';
import {
  _lgamma,
  sinPiScalar,
  cosPiScalar,
  erfcSelfContained,
  upperGammaQ,
  incompleteBetaFraction,
  erfcScalar,
  betaScalar,
  gammaincScalar,
  gammaincpScalar,
  betaincScalar,
  LGAMMA_KERNEL_DEPS,
  gammaStirlingDD,
  lgammaScalar,
} from '../../wasm/special/scalars.js';
import { WASM_SPECIAL_THRESHOLD, lgammaDispatch } from '../../wasm/special/wasm-bridge.js';

/** 64-bit float (default for decimals) */
type f64 = number;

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

export default {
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
} satisfies Parameters<typeof registerWorkerKernels>[0];
