/**
 * Typed Probability Distribution Functions
 *
 * Probability density/mass functions and information-theoretic measures
 * using typed-function for runtime dispatch.
 *
 * Each PDF/PMF/CDF has a `Float64Array` overload that evaluates the
 * distribution across a whole sample array. Every Float64Array overload is
 * synchronous and returns a new Float64Array. For worker threads, use `parallelMap`
 * from `@danielsimonjr/mathts-parallel`.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import { WASM_SPECIAL_THRESHOLD, acceleration, lgammaJS } from './acceleration.js';
import { _lgamma, erfcSelfContained, normalCDFScalar } from '@danielsimonjr/mathts-core/special';
import { gammaDist, type GammaDistOptions } from '../families/gamma.js';
import { geometricFailuresOption } from '../families/parametric-families/counting-families.js';
import { f64Unary } from '@danielsimonjr/mathts-matrix/internal';
import {
  kernelSource,
  numberLiteral,
  type KernelBuilder,
} from '@danielsimonjr/mathts-core/internal';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Internal Helpers
// =============================================================================

const LN2 = Math.log(2);

/**
 * Log-factorial using Stirling's approximation for large n,
 * exact lookup for small n.
 */
function _logFactorial(n: i32): f64 {
  if (n < 0) return NaN;
  if (n <= 1) return 0;
  if (n <= 20) {
    // Exact computation for small values
    let result = 0;
    for (let i = 2; i <= n; i++) {
      result += Math.log(i);
    }
    return result;
  }
  // Stirling's approximation
  return (
    0.5 * Math.log(2 * Math.PI * n) + n * Math.log(n) - n + 1 / (12 * n) - 1 / (360 * n * n * n)
  );
}

/**
 * Binomial coefficient C(n, k) computed in log-space.
 */
function _logBinom(n: i32, k: i32): f64 {
  if (k < 0 || k > n) return -Infinity;
  return _logFactorial(n) - _logFactorial(k) - _logFactorial(n - k);
}

// =============================================================================
// Scalar Implementations
//
// Defined as standalone function declarations (not closures) so they can be
// both called directly and serialized into a self-contained worker kernel.
// They must not reference module-level state.
// =============================================================================

/** Normal PDF at x with mean mu and standard deviation sigma. */
function normalPDFScalar(x: f64, mu: f64, sigma: f64): f64 {
  if (sigma <= 0) return NaN;
  const z = (x - mu) / sigma;
  return Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));
}

/** Exponential PDF at x with rate lambda. */
function exponentialPDFScalar(x: f64, lambda: f64): f64 {
  if (lambda <= 0) return NaN;
  if (x < 0) return 0;
  return lambda * Math.exp(-lambda * x);
}

/** Exponential CDF at x with rate lambda. */
function exponentialCDFScalar(x: f64, lambda: f64): f64 {
  if (lambda <= 0) return NaN;
  if (x < 0) return 0;
  return 1 - Math.exp(-lambda * x);
}

/** Poisson PMF for k events with mean lambda. */
function poissonPMFScalar(k: i32, lambda: f64): f64 {
  if (lambda < 0 || k < 0 || !Number.isInteger(k)) return NaN;
  if (lambda === 0) return k === 0 ? 1 : 0;
  return Math.exp(-lambda + k * Math.log(lambda) - _logFactorial(k));
}

/** Binomial PMF for k successes in n trials with success probability p. */
function binomialPMFScalar(k: i32, n: i32, p: f64): f64 {
  if (!Number.isInteger(k) || !Number.isInteger(n)) return NaN;
  if (k < 0 || k > n || p < 0 || p > 1 || n < 0) return NaN;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return Math.exp(_logBinom(n, k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

/** Geometric PMF: probability the first success occurs on trial k. */
function geometricPMFScalar(k: i32, p: f64): f64 {
  if (!Number.isInteger(k) || p <= 0 || p > 1) return NaN;
  if (k < 1) return 0;
  return Math.pow(1 - p, k - 1) * p;
}

/** Bernoulli PMF for outcome k (0 or 1) with success probability p. */
function bernoulliPMFScalar(k: i32, p: f64): f64 {
  if (p < 0 || p > 1) return NaN;
  if (k === 1) return p;
  if (k === 0) return 1 - p;
  return NaN;
}

// =============================================================================
// Normal Distribution
// =============================================================================

/**
 * Normal (Gaussian) probability density function.
 *
 * PDF(x; mu, sigma) = (1 / (sigma * sqrt(2*pi))) * exp(-(x - mu)^2 / (2*sigma^2))
 *
 * @param x - Value (or Float64Array of values) at which to evaluate
 * @param mu - Mean (default 0)
 * @param sigma - Standard deviation (default 1, must be positive)
 * @returns Probability density at x
 *
 * @example
 * normalPDF(0)       // ~0.3989 (standard normal)
 * normalPDF(1, 0, 2) // ~0.1760
 * normalPDF(new Float64Array([0, 1, 2])) // densities for each sample
 */
export const normalPDF = mathTyped('normalPDF', {
  number: (x: f64): f64 => normalPDFScalar(x, 0, 1),
  'number, number, number': (x: f64, mu: f64, sigma: f64): f64 => normalPDFScalar(x, mu, sigma),
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, (v) => normalPDFScalar(v, 0, 1)),
  'Float64Array, number, number': (x: Float64Array, mu: f64, sigma: f64): Float64Array =>
    f64Unary(x, (v) => normalPDFScalar(v, mu, sigma)),
});

/**
 * Normal (Gaussian) cumulative distribution function.
 *
 * CDF(x; mu, sigma) = 0.5 * (1 + erf((x - mu) / (sigma * sqrt(2))))
 *
 * @param x - Value (or Float64Array of values) at which to evaluate
 * @param mu - Mean (default 0)
 * @param sigma - Standard deviation (default 1, must be positive)
 * @returns Cumulative probability P(X <= x)
 *
 * @example
 * normalCDF(0)    // 0.5 (standard normal)
 * normalCDF(1.96) // ~0.975
 */
export const normalCDF = mathTyped('normalCDF', {
  number: (x: f64): f64 => normalCDFScalar(x, 0, 1),
  'number, number, number': (x: f64, mu: f64, sigma: f64): f64 => normalCDFScalar(x, mu, sigma),
  Float64Array: (x: Float64Array): Float64Array => f64Unary(x, (v) => normalCDFScalar(v, 0, 1)),
  'Float64Array, number, number': (x: Float64Array, mu: f64, sigma: f64): Float64Array =>
    f64Unary(x, (v) => normalCDFScalar(v, mu, sigma)),
});

// =============================================================================
// Exponential Distribution
// =============================================================================

/**
 * Exponential probability density function.
 *
 * PDF(x; lambda) = lambda * exp(-lambda * x) for x >= 0.
 *
 * @param x - Value (or Float64Array of values) at which to evaluate
 * @param lambda - Rate parameter (positive)
 * @returns Probability density at x
 *
 * @example
 * exponentialPDF(1, 1) // ~0.3679
 */
export const exponentialPDF = mathTyped('exponentialPDF', {
  'number, number': (x: f64, lambda: f64): f64 => exponentialPDFScalar(x, lambda),
  'Float64Array, number': (x: Float64Array, lambda: f64): Float64Array =>
    f64Unary(x, (v) => exponentialPDFScalar(v, lambda)),
});

/**
 * Exponential cumulative distribution function.
 *
 * CDF(x; lambda) = 1 - exp(-lambda * x) for x >= 0.
 *
 * @param x - Value (or Float64Array of values) at which to evaluate
 * @param lambda - Rate parameter (positive)
 * @returns Cumulative probability P(X <= x)
 *
 * @example
 * exponentialCDF(1, 1) // ~0.6321
 */
export const exponentialCDF = mathTyped('exponentialCDF', {
  'number, number': (x: f64, lambda: f64): f64 => exponentialCDFScalar(x, lambda),
  'Float64Array, number': (x: Float64Array, lambda: f64): Float64Array =>
    f64Unary(x, (v) => exponentialCDFScalar(v, lambda)),
});

// =============================================================================
// Poisson Distribution
// =============================================================================

/**
 * Poisson probability mass function.
 *
 * PMF(k; lambda) = e^(-lambda) * lambda^k / k!
 *
 * Computed in log-space to avoid overflow for large k or lambda.
 *
 * @param k - Number of events (or Float64Array of counts)
 * @param lambda - Expected number of events (positive)
 * @returns Probability of exactly k events
 *
 * @example
 * poissonPMF(3, 2.5) // ~0.2138
 */
export const poissonPMF = mathTyped('poissonPMF', {
  'number, number': (k: i32, lambda: f64): f64 => poissonPMFScalar(k, lambda),
  'Float64Array, number': (k: Float64Array, lambda: f64): Float64Array =>
    f64Unary(k, (v) => poissonPMFScalar(v, lambda)),
});

// =============================================================================
// Binomial Distribution
// =============================================================================

/**
 * Binomial probability mass function.
 *
 * PMF(k; n, p) = C(n, k) * p^k * (1-p)^(n-k)
 *
 * Computed in log-space to avoid overflow.
 *
 * @param k - Number of successes (or Float64Array of counts)
 * @param n - Number of trials (positive integer)
 * @param p - Probability of success (0 <= p <= 1)
 * @returns Probability of exactly k successes
 *
 * @example
 * binomialPMF(3, 10, 0.5) // ~0.1172
 */
export const binomialPMF = mathTyped('binomialPMF', {
  'number, number, number': (k: i32, n: i32, p: f64): f64 => binomialPMFScalar(k, n, p),
  'Float64Array, number, number': (k: Float64Array, n: i32, p: f64): Float64Array =>
    f64Unary(k, (v) => binomialPMFScalar(v, n, p)),
});

// =============================================================================
// Geometric Distribution
// =============================================================================

/**
 * Geometric probability mass function.
 *
 * PMF(k; p) = (1-p)^(k-1) * p for k = 1, 2, 3, ... and 0 for an integer k below 1. With
 * `{ failures: true }` k is the number of failures before the first success, the convention of
 * Wolfram and MATLAB: PMF(k; p) = (1-p)^k * p for k = 0, 1, 2, ...
 *
 * @param k - Trial number of first success (or Float64Array of counts)
 * @param p - Probability of success (0 < p <= 1)
 * @param options - `failures`: count the failures (default `false`)
 * @returns Probability that first success occurs on trial k
 *
 * @example
 * geometricPMF(3, 0.5) // 0.125
 * geometricPMF(3, 0.5, { failures: true }) // 0.0625
 */
export const geometricPMF = mathTyped('geometricPMF', {
  'number, number': (k: i32, p: f64): f64 => geometricPMFScalar(k, p),
  'Float64Array, number': (k: Float64Array, p: f64): Float64Array =>
    f64Unary(k, (v) => geometricPMFScalar(v, p)),
  'number, number, Object': (k: i32, p: f64, options: object): f64 =>
    geometricPMFScalar(geometricFailuresOption('geometricPMF', options) ? k + 1 : k, p),
  'Float64Array, number, Object': (k: Float64Array, p: f64, options: object): Float64Array => {
    const shift = geometricFailuresOption('geometricPMF', options) ? 1 : 0;
    return f64Unary(k, (v) => geometricPMFScalar(v + shift, p));
  },
});

// =============================================================================
// Bernoulli Distribution
// =============================================================================

/**
 * Bernoulli probability mass function.
 *
 * PMF(k; p) = p if k = 1, (1 - p) if k = 0.
 *
 * @param k - Outcome (0 or 1, or Float64Array of outcomes)
 * @param p - Probability of success (0 <= p <= 1)
 * @returns Probability of outcome k
 *
 * @example
 * bernoulliPMF(1, 0.7) // 0.7
 */
export const bernoulliPMF = mathTyped('bernoulliPMF', {
  'number, number': (k: i32, p: f64): f64 => bernoulliPMFScalar(k, p),
  'Float64Array, number': (k: Float64Array, p: f64): Float64Array =>
    f64Unary(k, (v) => bernoulliPMFScalar(v, p)),
});

// =============================================================================
// Shannon Entropy
// =============================================================================

/** Options for {@link entropy} (`scipy.stats.entropy` parity). */
export interface EntropyOptions {
  /** Logarithm base (default `2` for single-arg compatibility; pass `Math.E` for nats). */
  base?: number;
  /** Optional reference distribution `qk` for relative entropy (KL divergence `D_KL(pk || qk)`). */
  qk?: readonly number[] | Float64Array;
  /** Normalize `pk` (and `qk`) to sum to 1 before computing entropy (default `false` when `qk` is absent, `true` when `qk` is given). */
  normalize?: boolean;
}

const ENTROPY_OPTION_KEYS: ReadonlySet<string> = new Set(['base', 'qk', 'normalize']);

function computeEntropy(
  pk: ArrayLike<number>,
  qk?: ArrayLike<number>,
  base?: number,
  normalize?: boolean
): f64 {
  const n = pk.length;
  if (n === 0) return NaN;
  const logBase = base === undefined ? LN2 : Math.log(base);
  if (base !== undefined && !(base > 0 && base !== 1 && Number.isFinite(base))) {
    throw new RangeError(
      `entropy: base must be a positive finite number != 1 (got ${String(base)})`
    );
  }
  const doNormalize = normalize ?? qk !== undefined;
  let sumP = 0;
  for (let i = 0; i < n; i++) {
    const p = pk[i];
    if (Number.isNaN(p) || p < 0) return NaN;
    sumP += p;
  }
  if (doNormalize && sumP <= 0) return NaN;
  if (qk !== undefined) {
    if (qk.length !== n) {
      throw new RangeError(`entropy: pk and qk must have equal length (${n} vs ${qk.length})`);
    }
    let sumQ = 0;
    for (let i = 0; i < n; i++) {
      const q = qk[i];
      if (Number.isNaN(q) || q < 0) return NaN;
      sumQ += q;
    }
    if (doNormalize && sumQ <= 0) return NaN;
    let kl = 0;
    for (let i = 0; i < n; i++) {
      const pi = doNormalize ? pk[i] / sumP : pk[i];
      const qi = doNormalize ? qk[i] / sumQ : qk[i];
      if (pi > 0) {
        if (qi === 0) return Infinity;
        kl += pi * Math.log(pi / qi);
      }
    }
    return kl / logBase;
  }
  let h = 0;
  for (let i = 0; i < n; i++) {
    const pi = doNormalize ? pk[i] / sumP : pk[i];
    if (pi > 0) {
      h -= pi * Math.log(pi);
    }
  }
  return h / logBase;
}

/**
 * Shannon entropy (or relative entropy / KL divergence when `qk` is supplied).
 *
 * Single-argument `entropy(pk)` preserves MathTS's default (base 2, unnormalized).
 * Pass `{ base, qk, normalize }` or positional `(pk, qk, base?)` for SciPy `scipy.stats.entropy` parity.
 */
export const entropy = mathTyped('entropy', {
  'Array | Float64Array': (probs: f64[] | Float64Array): f64 =>
    computeEntropy(probs, undefined, 2, false),
  'Array | Float64Array, Object': (probs: f64[] | Float64Array, opts: EntropyOptions): f64 => {
    for (const key of Object.keys(opts)) {
      if (!ENTROPY_OPTION_KEYS.has(key)) throw new TypeError(`entropy: unknown option "${key}"`);
    }
    return computeEntropy(probs, opts.qk, opts.base, opts.normalize);
  },
  'Array | Float64Array, Array | Float64Array': (
    pk: f64[] | Float64Array,
    qk: f64[] | Float64Array
  ): f64 => computeEntropy(pk, qk, Math.E, true),
  'Array | Float64Array, Array | Float64Array, number': (
    pk: f64[] | Float64Array,
    qk: f64[] | Float64Array,
    base: f64
  ): f64 => computeEntropy(pk, qk, base, true),
});

// =============================================================================
// Jensen-Shannon Divergence
// =============================================================================

/**
 * Jensen-Shannon divergence between two probability distributions.
 *
 * JSD(P || Q) = 0.5 * KL(P || M) + 0.5 * KL(Q || M) where M = 0.5*(P + Q).
 *
 * Always non-negative and symmetric. Returns value in bits (base 2).
 *
 * @param p - First probability distribution
 * @param q - Second probability distribution (same length as p)
 * @returns Jensen-Shannon divergence in bits
 *
 * @example
 * jsDivergence([0.5, 0.5], [0.5, 0.5]) // 0 (identical)
 * jsDivergence([1, 0], [0, 1])         // 1.0 (maximum for 2 bins)
 */
export const jsDivergence = mathTyped('jsDivergence', {
  'Array, Array': (p: f64[], q: f64[]): f64 => {
    if (p.length !== q.length) return NaN;
    let jsd = 0;
    for (let i = 0; i < p.length; i++) {
      if (p[i] < 0 || q[i] < 0) return NaN;
      const m = 0.5 * (p[i] + q[i]);
      if (m > 0) {
        if (p[i] > 0) jsd += (0.5 * p[i] * Math.log(p[i] / m)) / LN2;
        if (q[i] > 0) jsd += (0.5 * q[i] * Math.log(q[i] / m)) / LN2;
      }
    }
    return jsd;
  },
});

// =============================================================================
// Beta Distribution
// =============================================================================

/**
 * Beta PDF scalar:
 *   f(x; α, β) = x^(α-1) · (1−x)^(β-1) / B(α, β)
 * where B(α, β) = exp(lgamma(α) + lgamma(β) − lgamma(α+β)).
 * Returns 0 for x outside (0, 1).
 */
function betaPDFScalar(x: f64, alpha: f64, beta_: f64): f64 {
  if (alpha <= 0 || beta_ <= 0) return NaN;
  if (x <= 0 || x >= 1) return 0;
  const logB = _lgamma(alpha) + _lgamma(beta_) - _lgamma(alpha + beta_);
  return Math.exp((alpha - 1) * Math.log(x) + (beta_ - 1) * Math.log(1 - x) - logB);
}

/**
 * Beta probability density function.
 *
 * f(x; α, β) = x^(α-1) · (1-x)^(β-1) / B(α, β),  x ∈ (0, 1).
 *
 * Float64Array PDF evaluation uses scalar `_lgamma` for normalisation constants; array
 * `lgamma_f64` AS runs only when `wasmPolicyAllows('lgamma_f64', n)` (n ≥ 131_072;
 * see `functions/src/wasm/policy.ts`).
 *
 * @param x      - Sample value(s) in (0, 1)
 * @param alpha  - Shape parameter α > 0
 * @param beta_  - Shape parameter β > 0
 * @returns PDF value(s)
 *
 * @example
 * betaPDF(0.5, 2, 2) // 1.5
 */
export const betaPDF = mathTyped('betaPDF', {
  'number, number, number': (x: f64, alpha: f64, beta_: f64): f64 => betaPDFScalar(x, alpha, beta_),
  'Float64Array, number, number': (x: Float64Array, alpha: f64, beta_: f64): Float64Array => {
    const out = new Float64Array(x.length);
    // Scalar lgamma values for the shape parameters (computed once)
    const lgAlpha = _lgamma(alpha);
    const lgBeta = _lgamma(beta_);
    const lgAlphaBeta = _lgamma(alpha + beta_);
    const logB = lgAlpha + lgBeta - lgAlphaBeta;

    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      // Vectorised lgamma(x) via WASM — not useful here since we need log(x)
      // and log(1-x); use the WASM lgamma only if alpha !== 1 to save a branch.
      // In practice the bottleneck is the element-wise computation, so we just
      // dispatch the hot loop using the pre-computed logB constant.
      for (let i = 0; i < x.length; i++) {
        const xi = x[i];
        if (xi <= 0 || xi >= 1) {
          out[i] = 0;
        } else {
          out[i] = Math.exp((alpha - 1) * Math.log(xi) + (beta_ - 1) * Math.log(1 - xi) - logB);
        }
      }
      return out;
    }
    for (let i = 0; i < x.length; i++) {
      out[i] = betaPDFScalar(x[i], alpha, beta_);
    }
    return out;
  },
});

// =============================================================================
// Gamma Distribution
// =============================================================================

function gammaDensity(shape: f64, rateOrOptions: f64 | GammaDistOptions = 1): (x: f64) => f64 {
  if (
    !Number.isFinite(shape) ||
    (typeof rateOrOptions === 'number' && !Number.isFinite(rateOrOptions))
  ) {
    return () => NaN;
  }
  return gammaDist(shape, rateOrOptions).pdf;
}

/**
 * Gamma probability density. The positional parameter is the rate, with default 1.
 *
 * @param x - Sample value or array of samples
 * @param shape - Positive shape parameter
 * @param rateOrOptions - Positive rate, `{ rate }`, or SciPy-style `{ scale }`
 * @returns PDF value(s)
 */
export const gammaPDF = mathTyped('gammaPDF', {
  'number, number': (x: f64, shape: f64): f64 => gammaDensity(shape)(x),
  'number, number, number | Object': (
    x: f64,
    shape: f64,
    rateOrOptions: f64 | GammaDistOptions
  ): f64 => gammaDensity(shape, rateOrOptions)(x),
  'Float64Array, number': (x: Float64Array, shape: f64): Float64Array =>
    f64Unary(x, gammaDensity(shape)),
  'Float64Array, number, number | Object': (
    x: Float64Array,
    shape: f64,
    rateOrOptions: f64 | GammaDistOptions
  ): Float64Array => f64Unary(x, gammaDensity(shape, rateOrOptions)),
});

// =============================================================================
// Student-t Distribution
// =============================================================================

/**
 * Student-t PDF scalar:
 *   f(x; ν) = Γ((ν+1)/2) / (√(νπ) · Γ(ν/2)) · (1 + x²/ν)^(−(ν+1)/2)
 */
function studentTPDFScalar(x: f64, df: f64): f64 {
  if (df <= 0) return NaN;
  const lgHalfNu1 = _lgamma((df + 1) / 2);
  const lgHalfNu = _lgamma(df / 2);
  const logNorm = lgHalfNu1 - lgHalfNu - 0.5 * Math.log(df * Math.PI);
  return Math.exp(logNorm - ((df + 1) / 2) * Math.log(1 + (x * x) / df));
}

/**
 * Student-t probability density function.
 *
 * f(x; ν) = Γ((ν+1)/2) / (√(νπ)·Γ(ν/2)) · (1 + x²/ν)^(−(ν+1)/2).
 *
 * Float64Array paths pre-compute scalar `_lgamma` normalisation once; per-element loop only.
 *
 * @param x  - Sample value(s)
 * @param df - Degrees of freedom ν > 0
 * @returns PDF value(s)
 *
 * @example
 * studentTPDF(0, 5) // ~0.3796 (peak of t(5))
 */
export const studentTPDF = mathTyped('studentTPDF', {
  'number, number': (x: f64, df: f64): f64 => studentTPDFScalar(x, df),
  'Float64Array, number': (x: Float64Array, df: f64): Float64Array => {
    const out = new Float64Array(x.length);
    // Normalisation constant — computed once
    const logNorm = _lgamma((df + 1) / 2) - _lgamma(df / 2) - 0.5 * Math.log(df * Math.PI);
    const halfDf1 = (df + 1) / 2;

    for (let i = 0; i < x.length; i++) {
      out[i] = Math.exp(logNorm - halfDf1 * Math.log(1 + (x[i] * x[i]) / df));
    }
    return out;
  },
});

// =============================================================================
// Noncentral Chi-squared Distribution
// =============================================================================

/**
 * Noncentral chi-squared PDF scalar using the modified Bessel sum formula:
 *
 *   f(x; k, λ) = ½ · exp(−(x+λ)/2) · (x/λ)^((k/2−1)/2) · I_{k/2−1}(√(λx))
 *
 * Computed numerically via the Poisson-mixture representation:
 *   f(x; k, λ) = Σ_{j=0}^∞ P(J=j) · chi2_{k+2j}(x)
 * where P(J=j) = exp(−λ/2) · (λ/2)^j / j!
 * and chi2_m(x) = x^(m/2-1) · exp(-x/2) / (2^(m/2) · Γ(m/2)).
 *
 * Truncated at ≥ 200 terms or until relative contribution < 1e-12.
 */
function noncentralChi2PDFScalar(x: f64, df: f64, ncp: f64): f64 {
  if (df <= 0 || ncp < 0) return NaN;
  if (x <= 0) return 0;
  // Poisson-mixture: sum over j = 0, 1, 2, ...
  const halfNcp = ncp / 2;
  const halfX = x / 2;
  let sum: f64 = 0;
  let logPoissonWeight = -halfNcp; // log(exp(-λ/2) · (λ/2)^0 / 0!) = -λ/2
  const logHalfX = Math.log(halfX);
  for (let j = 0; j < 200; j++) {
    const m = df + 2 * j; // effective df for chi2 component
    const halfM = m / 2;
    // log chi2_m(x) = (halfM − 1)·log(x/2) − x/2 − log(2) − lgamma(halfM)
    const logChi2 = (halfM - 1) * logHalfX - halfX - Math.log(2) - _lgamma(halfM);
    const term = Math.exp(logPoissonWeight + logChi2);
    sum += term;
    if (j > 0 && term < sum * 1e-12) break;
    // Advance Poisson weight: (λ/2)^{j+1} / (j+1)! = prev · (λ/2) / (j+1)
    logPoissonWeight += Math.log(halfNcp) - Math.log(j + 1);
  }
  return sum;
}

/**
 * Noncentral chi-squared probability density function.
 *
 * f(x; k, λ) via Poisson-mixture of central chi-squared densities.
 *
 * For large x, `lgammaDispatch` builds Γ(m/2) for mixture terms; AS `lgamma_f64` runs
 * only when `wasmPolicyAllows('lgamma_f64', n)` (n ≥ 131_072; `functions/src/wasm/policy.ts`).
 *
 * @param x   - Sample value(s)
 * @param df  - Degrees of freedom k > 0
 * @param ncp - Non-centrality parameter λ ≥ 0
 * @returns PDF value(s)
 *
 * @example
 * noncentralChi2PDF(1, 2, 1) // ~0.2220
 */
export const noncentralChi2PDF = mathTyped('noncentralChi2PDF', {
  'number, number, number': (x: f64, df: f64, ncp: f64): f64 => noncentralChi2PDFScalar(x, df, ncp),
  'Float64Array, number, number': (x: Float64Array, df: f64, ncp: f64): Float64Array => {
    const out = new Float64Array(x.length);
    // Pre-compute lgamma for the Poisson-mixture terms (up to maxJ terms).
    // lgamma(df/2 + j) for j = 0..maxJ — vectorise if array is large enough.
    const maxJ = 200;
    const halfDf = df / 2;
    const halfNcp = ncp / 2;

    // Build array of halfM values = (df + 2j) / 2  for j = 0..maxJ-1
    let lgVec: Float64Array;
    if (x.length >= WASM_SPECIAL_THRESHOLD) {
      const mArr = new Float64Array(maxJ);
      for (let j = 0; j < maxJ; j++) mArr[j] = halfDf + j;
      lgVec = acceleration.lgamma(mArr);
    } else {
      const mArrJs = new Float64Array(maxJ);
      for (let j = 0; j < maxJ; j++) mArrJs[j] = halfDf + j;
      lgVec = lgammaJS(mArrJs);
    }

    for (let i = 0; i < x.length; i++) {
      const xi = x[i];
      if (xi <= 0) {
        out[i] = 0;
        continue;
      }
      const halfX = xi / 2;
      const logHalfX = Math.log(halfX);
      let sum: f64 = 0;
      let logPW = -halfNcp;
      for (let j = 0; j < maxJ; j++) {
        const halfM = halfDf + j;
        const logChi2 = (halfM - 1) * logHalfX - halfX - Math.log(2) - lgVec[j];
        const term = Math.exp(logPW + logChi2);
        sum += term;
        if (j > 0 && term < sum * 1e-12) break;
        logPW += Math.log(halfNcp) - Math.log(j + 1);
      }
      out[i] = sum;
    }
    return out;
  },
});

// =============================================================================
// Named Export Collection
// =============================================================================

// Worker kernel sources for `workerKernel` (see fast-paths/worker-kernels.ts). Each source holds the
// scalar that the synchronous function runs. The worker result is equal bit for bit.
/** Worker sources registered by the functions host. */
export const distributionKernels: Record<string, KernelBuilder> = {
  normalPDF: [
    0,
    2,
    (mu = 0, sigma = 1) =>
      kernelSource(
        [normalPDFScalar],
        `(x) => normalPDFScalar(x, ${numberLiteral(mu)}, ${numberLiteral(sigma)})`
      ),
  ],
  normalCDF: [
    0,
    2,
    (mu = 0, sigma = 1) =>
      kernelSource(
        [erfcSelfContained, normalCDFScalar],
        `(x) => normalCDFScalar(x, ${numberLiteral(mu)}, ${numberLiteral(sigma)})`
      ),
  ],
  exponentialPDF: [
    1,
    1,
    (lambda: number) =>
      kernelSource(
        [exponentialPDFScalar],
        `(x) => exponentialPDFScalar(x, ${numberLiteral(lambda)})`
      ),
  ],
  exponentialCDF: [
    1,
    1,
    (lambda: number) =>
      kernelSource(
        [exponentialCDFScalar],
        `(x) => exponentialCDFScalar(x, ${numberLiteral(lambda)})`
      ),
  ],
  poissonPMF: [
    1,
    1,
    (lambda: number) =>
      kernelSource(
        [_logFactorial, poissonPMFScalar],
        `(k) => poissonPMFScalar(k, ${numberLiteral(lambda)})`
      ),
  ],
  binomialPMF: [
    2,
    2,
    (n: number, p: number) =>
      kernelSource(
        [_logFactorial, _logBinom, binomialPMFScalar],
        `(k) => binomialPMFScalar(k, ${numberLiteral(n)}, ${numberLiteral(p)})`
      ),
  ],
  geometricPMF: [
    1,
    1,
    (p: number) =>
      kernelSource([geometricPMFScalar], `(k) => geometricPMFScalar(k, ${numberLiteral(p)})`),
  ],
  bernoulliPMF: [
    1,
    1,
    (p: number) =>
      kernelSource([bernoulliPMFScalar], `(k) => bernoulliPMFScalar(k, ${numberLiteral(p)})`),
  ],
};

/**
 * All typed probability distribution functions.
 */
export const typedDistributions = {
  normalPDF,
  normalCDF,
  exponentialPDF,
  exponentialCDF,
  poissonPMF,
  binomialPMF,
  geometricPMF,
  bernoulliPMF,
  entropy,
  jsDivergence,
  betaPDF,
  gammaPDF,
  studentTPDF,
  noncentralChi2PDF,
};
