/**
 * Typed Everyday Special Functions (`#1628` / `FN-SPEC-2`).
 *
 * Polymorphic `mathTyped` wrappers (with synchronous `Float64Array` overloads)
 * over the scalar kernels in `functions/src/special/`.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import { sigmoid } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { chebyshevU } from './orthogonal-polynomials.js';
import {
  everydayAiryAiPrimeScalar,
  everydayAiryBiPrimeScalar,
  betalnScalar,
  binomScalar,
  logNdtrScalar,
  logitScalar,
  spenceScalar,
  ssinintScalar,
  xlog1pyScalar,
  xlogyScalar,
} from '../../special/gamma-zeta/everyday-scalars.js';
import {
  ellipticCEScalar,
  ellipticCKScalar,
  ellipticCPiScalar,
  ellipticNomeScalar,
  inverseEllipticNomeQScalar,
} from '../../special/integrals-and-elliptic/elliptic-extended.js';

/** Apply a binary scalar kernel pairwise over two equal-length `Float64Array`s. */
function f64Binary(
  a: Float64Array,
  b: Float64Array,
  fn: (x: number, y: number) => number,
  name: string
): Float64Array {
  if (a.length !== b.length) {
    throw new RangeError(`${name}: Float64Array arguments must have the same length`);
  }
  const out = new Float64Array(a.length);
  for (let i = 0; i < a.length; i++) {
    out[i] = fn(a[i], b[i]);
  }
  return out;
}

/** Stable logistic sigmoid scalar `1 / (1 + exp(-x))`. */
function expitScalar(x: number): number {
  if (Number.isNaN(x)) return NaN;
  return x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x));
}

/**
 * Real-valued generalized binomial coefficient `binom(n, k)` (`scipy.special.binom`).
 *
 * Exact for small non-negative integers (including `binom(60, 30) = 118264581564861420`),
 * supports real arguments via `lgamma` + reflection sign, and leaves integer `combinations` intact.
 *
 * @param n - Upper real parameter or `Float64Array`
 * @param k - Lower real parameter or `Float64Array`
 * @returns Generalized binomial coefficient `C(n, k)`
 */
export const binom = mathTyped('binom', {
  'number, number': binomScalar,
  'number, Float64Array': (n: number, ks: Float64Array): Float64Array =>
    f64Unary(ks, (k) => binomScalar(n, k)),
  'Float64Array, number': (ns: Float64Array, k: number): Float64Array =>
    f64Unary(ns, (n) => binomScalar(n, k)),
  'Float64Array, Float64Array': (ns: Float64Array, ks: Float64Array): Float64Array =>
    f64Binary(ns, ks, binomScalar, 'binom'),
});

/**
 * Natural logarithm of the Beta function `betaln(a, b) = ln |B(a, b)|` (`scipy.special.betaln`, MATLAB `betaln`).
 *
 * @param a - First positive parameter or `Float64Array`
 * @param b - Second positive parameter or `Float64Array`
 * @returns `ln B(a, b)`
 */
export const betaln = mathTyped('betaln', {
  'number, number': betalnScalar,
  'number, Float64Array': (a: number, bs: Float64Array): Float64Array =>
    f64Unary(bs, (b) => betalnScalar(a, b)),
  'Float64Array, number': (as: Float64Array, b: number): Float64Array =>
    f64Unary(as, (a) => betalnScalar(a, b)),
  'Float64Array, Float64Array': (as: Float64Array, bs: Float64Array): Float64Array =>
    f64Binary(as, bs, betalnScalar, 'betaln'),
});

/**
 * Log of the standard normal CDF `log_ndtr(x) = ln Phi(x)` (`scipy.special.log_ndtr`).
 *
 * Accurate in both tails, including deep negative arguments (`log_ndtr(-40) ≈ -804.6084420137538`).
 *
 * @param x - Real value or `Float64Array`
 * @returns `ln Phi(x)`
 */
export const log_ndtr = mathTyped('log_ndtr', {
  number: logNdtrScalar,
  Float64Array: (xs: Float64Array): Float64Array => f64Unary(xs, logNdtrScalar),
});

/**
 * CamelCase alias for {@link log_ndtr}.
 */
export const logNdtr = log_ndtr;

/**
 * Log-odds (logit) function `logit(p) = ln(p / (1 - p))` (`scipy.special.logit`).
 *
 * @param p - Probability in `[0, 1]` or `Float64Array`
 * @returns `ln(p / (1 - p))`
 */
export const logit = mathTyped('logit', {
  number: logitScalar,
  Float64Array: (ps: Float64Array): Float64Array => f64Unary(ps, logitScalar),
});

/**
 * Logistic sigmoid function `expit(x) = 1 / (1 + exp(-x))` (`scipy.special.expit`, inverse of `logit`).
 *
 * Accepts scalar numbers, `Float64Array`, nested number arrays, and matrices (delegating
 * collections to `sigmoid`).
 *
 * @param x - Scalar, `Float64Array`, array, or matrix
 * @returns `1 / (1 + exp(-x))`
 */
export const expit = mathTyped('expit', {
  number: expitScalar,
  Float64Array: (xs: Float64Array): Float64Array => f64Unary(xs, expitScalar),
  any: (x: unknown): unknown => sigmoid(x as number),
});

/**
 * `xlogy(x, y) = x * ln(y)` with `0` at `x = 0` (`scipy.special.xlogy`).
 *
 * @param x - Multiplier or `Float64Array`
 * @param y - Logarithm argument or `Float64Array`
 * @returns `x * ln(y)` (`0` when `x === 0` and `y` is not `NaN`)
 */
export const xlogy = mathTyped('xlogy', {
  'number, number': xlogyScalar,
  'number, Float64Array': (x: number, ys: Float64Array): Float64Array =>
    f64Unary(ys, (y) => xlogyScalar(x, y)),
  'Float64Array, number': (xs: Float64Array, y: number): Float64Array =>
    f64Unary(xs, (x) => xlogyScalar(x, y)),
  'Float64Array, Float64Array': (xs: Float64Array, ys: Float64Array): Float64Array =>
    f64Binary(xs, ys, xlogyScalar, 'xlogy'),
});

/**
 * `xlog1py(x, y) = x * ln(1 + y)` with `0` at `x = 0` (`scipy.special.xlog1py`).
 *
 * @param x - Multiplier or `Float64Array`
 * @param y - `log1p` argument or `Float64Array`
 * @returns `x * ln(1 + y)` (`0` when `x === 0` and `y` is not `NaN`)
 */
export const xlog1py = mathTyped('xlog1py', {
  'number, number': xlog1pyScalar,
  'number, Float64Array': (x: number, ys: Float64Array): Float64Array =>
    f64Unary(ys, (y) => xlog1pyScalar(x, y)),
  'Float64Array, number': (xs: Float64Array, y: number): Float64Array =>
    f64Unary(xs, (x) => xlog1pyScalar(x, y)),
  'Float64Array, Float64Array': (xs: Float64Array, ys: Float64Array): Float64Array =>
    f64Binary(xs, ys, xlog1pyScalar, 'xlog1py'),
});

/**
 * Spence's function `spence(z) = Li_2(1 - z)` for real `z >= 0` (`scipy.special.spence`, DLMF §25.12).
 *
 * Full analytic continuation via Euler reflection, Landen's identity, and inversion.
 *
 * @param z - Non-negative real value or `Float64Array`
 * @returns `Li_2(1 - z)`
 */
export const spence = mathTyped('spence', {
  number: spenceScalar,
  Float64Array: (zs: Float64Array): Float64Array => f64Unary(zs, spenceScalar),
});

/**
 * Shifted sine integral `ssinint(x) = Si(x) - pi/2` (MATLAB `ssinint`, DLMF §6.2.9).
 *
 * Accurate for large `x >= 30` via direct contour-tail evaluation without subtracting `pi/2`.
 *
 * @param x - Real value or `Float64Array`
 * @returns `Si(x) - pi/2`
 */
export const ssinint = mathTyped('ssinint', {
  number: ssinintScalar,
  Float64Array: (xs: Float64Array): Float64Array => f64Unary(xs, ssinintScalar),
});

/** Mathematica alias for {@link chebyshevU}. */
export const ChebyshevU = chebyshevU;

/** SciPy alias for {@link chebyshevU}. */
export const eval_chebyu = chebyshevU;

/** Mathcad alias for {@link chebyshevU}. */
export const Ucheb = chebyshevU;

/**
 * Derivative of the Airy function of the first kind `DAi(x) = Ai'(x)` (Mathcad `DAi`, DLMF Ch. 9).
 *
 * @param x - Real value or `Float64Array`
 * @returns `Ai'(x)`
 */
export const DAi = mathTyped('DAi', {
  number: everydayAiryAiPrimeScalar,
  Float64Array: (xs: Float64Array): Float64Array => f64Unary(xs, everydayAiryAiPrimeScalar),
});

/**
 * Derivative of the Airy function of the second kind `DBi(x) = Bi'(x)` (Mathcad `DBi`, DLMF Ch. 9).
 *
 * @param x - Real value or `Float64Array`
 * @returns `Bi'(x)`
 */
export const DBi = mathTyped('DBi', {
  number: everydayAiryBiPrimeScalar,
  Float64Array: (xs: Float64Array): Float64Array => f64Unary(xs, everydayAiryBiPrimeScalar),
});

/**
 * Complementary complete elliptic integral of the first kind `ellipticCK(m) = K(1 - m)` (MATLAB `ellipticCK`).
 *
 * @param m - Parameter in `[0, 1]` or `Float64Array`
 * @returns `K(1 - m)`
 */
export const ellipticCK = mathTyped('ellipticCK', {
  number: ellipticCKScalar,
  Float64Array: (ms: Float64Array): Float64Array => f64Unary(ms, ellipticCKScalar),
});

/**
 * Complementary complete elliptic integral of the second kind `ellipticCE(m) = E(1 - m)` (MATLAB `ellipticCE`).
 *
 * @param m - Parameter in `[0, 1]` or `Float64Array`
 * @returns `E(1 - m)`
 */
export const ellipticCE = mathTyped('ellipticCE', {
  number: ellipticCEScalar,
  Float64Array: (ms: Float64Array): Float64Array => f64Unary(ms, ellipticCEScalar),
});

/**
 * Complementary complete elliptic integral of the third kind `ellipticCPi(n, m) = Pi(n, 1 - m)`
 * (MATLAB `ellipticCPi`).
 *
 * @param n - Characteristic parameter or `Float64Array`
 * @param m - Complementary parameter in `[0, 1]` or `Float64Array`
 * @returns `Pi(n, 1 - m)`
 */
export const ellipticCPi = mathTyped('ellipticCPi', {
  'number, number': ellipticCPiScalar,
  'number, Float64Array': (n: number, ms: Float64Array): Float64Array =>
    f64Unary(ms, (m) => ellipticCPiScalar(n, m)),
  'Float64Array, Float64Array': (ns: Float64Array, ms: Float64Array): Float64Array =>
    f64Binary(ns, ms, ellipticCPiScalar, 'ellipticCPi'),
});

/**
 * Elliptic nome `ellipticNome(m) = exp(-pi * K(1 - m) / K(m))` (MATLAB `ellipticNome`, DLMF §19.5.5).
 *
 * @param m - Real parameter `m <= 1` or `Float64Array`
 * @returns Elliptic nome `q(m)`
 */
export const ellipticNome = mathTyped('ellipticNome', {
  number: ellipticNomeScalar,
  Float64Array: (ms: Float64Array): Float64Array => f64Unary(ms, ellipticNomeScalar),
});

/**
 * Inverse elliptic nome `InverseEllipticNomeQ(q)` solving `ellipticNome(m) = q`
 * (Mathematica `InverseEllipticNomeQ`, DLMF §22.2.2).
 *
 * @param q - Elliptic nome in `[-1, 1]` or `Float64Array`
 * @returns Elliptic parameter `m`
 */
export const InverseEllipticNomeQ = mathTyped('InverseEllipticNomeQ', {
  number: inverseEllipticNomeQScalar,
  Float64Array: (qs: Float64Array): Float64Array => f64Unary(qs, inverseEllipticNomeQScalar),
});
