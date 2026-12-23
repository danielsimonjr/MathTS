/* eslint-disable no-loss-of-precision -- special-function math constants (Airy, etc.)
   are written at full precision and round to the nearest IEEE-754 double. */
import { logSinPiForReflection } from './log-sin-pi.js';
import { mathTyped, Complex } from '@danielsimonjr/mathts-core';
import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';
import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  gammaG,
  gammaP,
  kernelSource,
  numberLiteral,
  type KernelBuilder,
} from '@danielsimonjr/mathts-core/internal';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import {
  digammaScalar,
  erfiScalar,
  _lgamma,
  sinPiScalar,
  cosPiScalar,
  erfcSelfContained,
  GAMMA_TAIL_KERNEL_DEPS,
  BETA_TAIL_KERNEL_DEPS,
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
  wofzCx,
  erfcCx,
  erfiCx,
  cxLgamma,
  gammaincScaledLowerScalar,
  gammaincScaledUpperScalar,
  gammaUpperScalar,
} from '@danielsimonjr/mathts-core/special';
import { WASM_SPECIAL_THRESHOLD, acceleration } from '../api-bindings/acceleration.js';

/** 64-bit float (default for decimals) */
type f64 = number;

/** Complementary regularized incomplete beta `1 - I_x(a, b) = I_{1 - x}(b, a)`. */
function betainccScalar(a: f64, b: f64, x: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(x)) return NaN;
  return betaincScalar(b, a, 1 - x);
}

/** Dispatch helper for `gammainc` tail mode strings. */
function resolveGammaincTail(tail: string): (a: f64, x: f64) => f64 {
  if (tail === 'lower') return gammaincScalar;
  if (tail === 'upper') return gammaincpScalar;
  if (tail === 'scaledlower') return gammaincScaledLowerScalar;
  if (tail === 'scaledupper') return gammaincScaledUpperScalar;
  throw new RangeError(
    `gammainc: unknown tail "${tail}" (expected "lower", "upper", "scaledlower", or "scaledupper")`
  );
}

/** Dispatch helper for `betainc` tail mode strings. */
function resolveBetaincTail(tail: string): (a: f64, b: f64, x: f64) => f64 {
  if (tail === 'lower') return betaincScalar;
  if (tail === 'upper') return betainccScalar;
  throw new RangeError(`betainc: unknown tail "${tail}" (expected "lower" or "upper")`);
}

// =============================================================================
// Scalar Implementations
//
// Standalone function declarations (not closures): they can be called directly
// and serialized into self-contained worker kernels. They must not reference
// module-level state.
// =============================================================================

export { erfcScalar };

// =============================================================================
// Error Functions
// =============================================================================

/**
 * Faddeeva function `w(z) = exp(-z^2) * erfc(-i*z)`.
 *
 * Returns a `Complex` result for both real and complex inputs, matching `scipy.special.wofz`.
 *
 * @param z - Real or complex input
 * @returns `w(z)` as a `Complex`
 */
export const wofz = mathTyped('wofz', {
  number: (x: f64): Complex => {
    const r = wofzCx({ re: x, im: 0 });
    return new Complex(r.re, r.im);
  },
  bigint: (x: bigint): Complex => {
    const r = wofzCx({ re: Number(x), im: 0 });
    return new Complex(r.re, r.im);
  },
  Fraction: (x: Fraction): Complex => {
    const r = wofzCx({ re: x.valueOf(), im: 0 });
    return new Complex(r.re, r.im);
  },
  BigNumber: (x: BigNumber): Complex => {
    const r = wofzCx({ re: x.toNumber(), im: 0 });
    return new Complex(r.re, r.im);
  },
  Complex: (z: Complex): Complex => {
    const r = wofzCx({ re: z.re, im: z.im });
    return new Complex(r.re, r.im);
  },
});

/**
 * Complementary error function: erfc(x) = 1 - erf(x).
 *
 * Supports real numbers, `Complex` values (via the Faddeeva function), and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns 1 - erf(x)
 *
 * @example
 * erfc(0) // 1
 * erfc(1) // ~0.1573
 */
export const erfc = mathTyped('erfc', {
  number: erfcScalar,
  bigint: (x: bigint): f64 => erfcScalar(Number(x)),
  Fraction: (x: Fraction): f64 => erfcScalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => erfcScalar(x.toNumber()),
  Complex: (z: Complex): Complex => {
    const r = erfcCx({ re: z.re, im: z.im });
    return new Complex(r.re, r.im);
  },
  Float64Array: (x: Float64Array): Float64Array => {
    const wasm = acceleration.erfc?.(x);
    if (wasm) return wasm;
    return f64Unary(x, erfcScalar);
  },
});

/**
 * Imaginary error function: erfi(x) = -i * erf(ix).
 *
 * Supports real numbers, `Complex` values (via the Faddeeva function), and `Float64Array`.
 *
 * @param x - Input value, `Complex`, or `Float64Array` of values
 * @returns erfi(x)
 */
export const erfi = mathTyped('erfi', {
  number: erfiScalar,
  bigint: (x: bigint): f64 => erfiScalar(Number(x)),
  Fraction: (x: Fraction): f64 => erfiScalar(x.valueOf()),
  BigNumber: (x: BigNumber): f64 => erfiScalar(x.toNumber()),
  Complex: (z: Complex): Complex => {
    const r = erfiCx({ re: z.re, im: z.im });
    return new Complex(r.re, r.im);
  },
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
      return acceleration.lgamma(x);
    }
    return f64Unary(x, lgammaScalar);
  },
});

/**
 * Principal-branch logarithm of the Gamma function `log(Gamma(z))` matching
 * `scipy.special.loggamma` and `mpmath.loggamma`.
 *
 * Unlike `lgamma` (which computes `log(|Gamma(x)|)` on negative real numbers),
 * `loggamma` returns the complex principal branch (continuous from the upper
 * half-plane) for negative non-integer real inputs and for `Complex` inputs.
 *
 * @param z - Real or complex input
 * @returns Principal branch `log(Gamma(z))`
 */
export const loggamma = mathTyped('loggamma', {
  number: (x: f64): f64 | Complex => {
    if (Number.isNaN(x)) return NaN;
    if (x > 0) return lgammaScalar(x);
    if (!Number.isFinite(x)) return NaN;
    if (Number.isInteger(x)) return Infinity;
    const r = cxLgamma({ re: x, im: 0 });
    return new Complex(r.re, r.im);
  },
  bigint: (x: bigint): f64 => lgammaOfBigint(x),
  Fraction: (x: Fraction): f64 | Complex => {
    const v = x.valueOf();
    if (v > 0) return lgammaScalar(v);
    if (Number.isInteger(v)) return Infinity;
    const r = cxLgamma({ re: v, im: 0 });
    return new Complex(r.re, r.im);
  },
  BigNumber: (x: BigNumber): f64 | Complex => {
    const v = x.toNumber();
    if (Number.isNaN(v)) return NaN;
    if (v > 0) return lgammaScalar(v);
    if (!Number.isFinite(v)) return NaN;
    if (Number.isInteger(v)) return Infinity;
    const r = cxLgamma({ re: v, im: 0 });
    return new Complex(r.re, r.im);
  },
  Complex: (z: Complex): Complex => {
    const r = cxLgamma({ re: z.re, im: z.im });
    return new Complex(r.re, r.im);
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
 * Regularized incomplete gamma function `P(a, x)` (default `'lower'`), with optional
 * tail selector `'lower' | 'upper' | 'scaledlower' | 'scaledupper'` matching MATLAB's
 * `gammainc` tail modes.
 *
 * @param a - Shape parameter (positive)
 * @param x - Integration limit, or `Float64Array` of limits
 * @param tail - Optional tail mode: `'lower'` (default), `'upper'`, `'scaledlower'`, or `'scaledupper'`
 * @returns Incomplete gamma value(s)
 *
 * @example
 * gammainc(1, 1) // 1 - 1/e ~ 0.6321
 * gammainc(2, 5, 'scaledupper')
 */
export const gammainc = mathTyped('gammainc', {
  'number, number': gammaincScalar,
  'number, Float64Array': (a: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => gammaincScalar(a, v)),
  'number, number, string': (a: f64, x: f64, tail: string): f64 => resolveGammaincTail(tail)(a, x),
  'number, Float64Array, string': (a: f64, x: Float64Array, tail: string): Float64Array => {
    const fn = resolveGammaincTail(tail);
    return f64Unary(x, (v) => fn(a, v));
  },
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
 * SciPy name of {@link gammaincp}: the regularized upper incomplete gamma function
 * `Q(a, x) = Gamma(a, x) / Gamma(a)` (`scipy.special.gammaincc`, #1712).
 *
 * The unregularized integral `Gamma(a, x)` of Mathcad and Wolfram is {@link gammaUpper}.
 *
 * @example gammaincc(3, 1) // 0.9196986029286058
 */
export const gammaincc = gammaincp;

/**
 * Unregularized upper incomplete gamma function `Gamma(a, x) = int_x^inf t^(a - 1) e^(-t) dt`
 * (Mathcad `Gamma(a, x)` / Mathematica `Gamma[a, x]`).
 *
 * Supports all real orders `a` (including `a <= 0` for `x > 0`).
 *
 * @param a - Order parameter
 * @param x - Non-negative lower limit, or `Float64Array` of limits
 * @returns `Gamma(a, x)`
 */
export const gammaUpper = mathTyped('gammaUpper', {
  'number, number': gammaUpperScalar,
  'number, Float64Array': (a: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => gammaUpperScalar(a, v)),
});

/**
 * MATLAB-compatible alias for {@link gammaUpper}: unregularized upper incomplete gamma `Gamma(a, x)`.
 *
 * @param a - Order parameter
 * @param x - Non-negative lower limit, or `Float64Array` of limits
 * @returns `Gamma(a, x)`
 */
export const igamma = mathTyped('igamma', {
  'number, number': gammaUpperScalar,
  'number, Float64Array': (a: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => gammaUpperScalar(a, v)),
});

/**
 * Regularized incomplete beta function `I_x(a, b)`, with optional `'lower' | 'upper'` tail mode.
 *
 * @param a - First parameter (positive)
 * @param b - Second parameter (positive)
 * @param x - Limit in `[0, 1]`, or `Float64Array` of limits
 * @param tail - Optional tail mode: `'lower'` (default) or `'upper'` (`1 - I_x(a, b) = I_{1 - x}(b, a)`)
 * @returns `I_x(a, b)` or `1 - I_x(a, b)`
 */
export const betainc = mathTyped('betainc', {
  'number, number, number': betaincScalar,
  'number, number, Float64Array': (a: f64, b: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => betaincScalar(a, b, v)),
  'number, number, number, string': (a: f64, b: f64, x: f64, tail: string): f64 =>
    resolveBetaincTail(tail)(a, b, x),
  'number, number, Float64Array, string': (
    a: f64,
    b: f64,
    x: Float64Array,
    tail: string
  ): Float64Array => {
    const fn = resolveBetaincTail(tail);
    return f64Unary(x, (v) => fn(a, b, v));
  },
});

/**
 * Complementary (upper) regularized incomplete beta function `1 - I_x(a, b) = I_{1 - x}(b, a)`.
 *
 * Computed directly via the symmetry identity to avoid cancellation near `x = 1`.
 *
 * @param a - First parameter (positive)
 * @param b - Second parameter (positive)
 * @param x - Limit in `[0, 1]`, or `Float64Array` of limits
 * @returns `1 - I_x(a, b)`
 */
export const betaincc = mathTyped('betaincc', {
  'number, number, number': betainccScalar,
  'number, number, Float64Array': (a: f64, b: f64, x: Float64Array): Float64Array =>
    f64Unary(x, (v) => betainccScalar(a, b, v)),
  'Float64Array, Float64Array, Float64Array': (
    as: Float64Array,
    bs: Float64Array,
    xs: Float64Array
  ): Float64Array => {
    if (as.length !== bs.length || as.length !== xs.length) {
      throw new RangeError(`betaincc: length mismatch (${as.length}, ${bs.length}, ${xs.length})`);
    }
    const out = new Float64Array(as.length);
    for (let i = 0; i < as.length; i++) out[i] = betainccScalar(as[i], bs[i], xs[i]);
    return out;
  },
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
        [...GAMMA_TAIL_KERNEL_DEPS, upperGammaQ, gammaincScalar],
        `(x) => gammaincScalar(${numberLiteral(a)}, x)`
      ),
  ],
  gammaincp: [
    1,
    1,
    (a: number) =>
      kernelSource(
        [...GAMMA_TAIL_KERNEL_DEPS, upperGammaQ, gammaincScalar, gammaincpScalar],
        `(x) => gammaincpScalar(${numberLiteral(a)}, x)`
      ),
  ],
  betainc: [
    2,
    2,
    (a: number, b: number) =>
      kernelSource(
        [...BETA_TAIL_KERNEL_DEPS, incompleteBetaFraction, betaincScalar],
        `(x) => betaincScalar(${numberLiteral(a)}, ${numberLiteral(b)}, x)`
      ),
  ],
  digamma: [
    0,
    0,
    () => kernelSource([sinPiScalar, cosPiScalar, digammaScalar], '(x) => digammaScalar(x)'),
  ],
} satisfies Record<string, KernelBuilder>;
