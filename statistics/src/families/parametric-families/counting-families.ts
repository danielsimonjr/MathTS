import { _lgamma } from '@danielsimonjr/mathts-core/special';
import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { type Distribution, type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { binomialDist } from '../binomial.js';
import { defineDiscreteFamily, openUniform, requirePositive } from './family-helper.js';

/**
 * Create a Bernoulli distribution: `P(X = 1) = p`, `P(X = 0) = 1 - p`.
 *
 * SciPy: `bernoulli(p)`; Wolfram: `BernoulliDistribution[p]`. The name `bernoulli` belongs to the
 * Bernoulli numbers.
 *
 * @param p - Success probability in `[0, 1]`
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * bernoulliDist(0.3).pmf(1); // 0.3
 * ```
 */
export function bernoulliDist(p: number): Distribution {
  _noIgnoredOptions('bernoulliDist', arguments, 1);
  p = _numberArg('bernoulliDist', 'p', p);
  if (!(p >= 0 && p <= 1)) throw prefixedDomainError('bernoulliDist', 'p must be in [0, 1]');
  return binomialDist(1, p);
}

/** Options of {@link geometricDist}. */
export interface GeometricDistOptions {
  /**
   * `false` (default) counts trials up to and including the first success (support `1, 2, ...`,
   * SciPy `geom`). `true` counts the failures before it (support `0, 1, ...`, Wolfram, MATLAB and R).
   */
  failures?: boolean;
}

/**
 * Create a geometric distribution of the wait for the first success.
 *
 * @param p - Success probability in `(0, 1]`
 * @param options - `{ failures: true }` counts failures (support from 0) and not trials
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * geometricDist(0.5).pmf(1); // 0.5
 * geometricDist(0.5, { failures: true }).pmf(0); // 0.5
 * ```
 */
export function geometricDist(p: number, options: GeometricDistOptions = {}): Distribution {
  p = _numberArg('geometricDist', 'p', p);
  const failures = geometricFailuresOption('geometricDist', options);
  if (!(p > 0 && p <= 1)) throw prefixedDomainError('geometricDist', 'p must be in (0, 1]');
  const q = 1 - p;
  const logQ = Math.log1p(-p);
  const logP = Math.log(p);
  return defineDiscreteFamily(
    {
      support: [0, p === 1 ? 0 : Infinity],
      logpmf: (k) => (k === 0 ? logP : k * logQ + logP),
      pmf: (k) => (k === 0 ? p : p * Math.exp(k * logQ)),
      cdf: (k) => -Math.expm1((k + 1) * logQ),
      sf: (k) => Math.exp((k + 1) * logQ),
      logsf: (k) => (k + 1) * logQ,
      mean: q / p,
      variance: q / (p * p),
      skewness: q > 0 ? (2 - p) / Math.sqrt(q) : NaN,
      kurtosis: q > 0 ? 6 + (p * p) / q : NaN,
      mode: 0,
      entropy: () => (q > 0 ? -(p * logP + q * logQ) / p : 0),
      draw: (rng) => (q > 0 ? Math.floor(Math.log(openUniform(rng)) / logQ) : 0),
    },
    failures ? 0 : 1
  );
}

/** Read the `failures` option of the geometric functions. */
export function geometricFailuresOption(fn: string, options: unknown): boolean {
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  for (const key of Object.keys(options)) {
    if (key !== 'failures') throw new TypeError(`${fn}: unknown option '${key}'`);
  }
  const value: unknown = 'failures' in options ? options.failures : undefined;
  if (value !== undefined && typeof value !== 'boolean') {
    throw new TypeError(`${fn}: failures must be a boolean`);
  }
  return value === true;
}

/** Largest `n` for which the beta-binomial tails are tabulated. */
const MAX_TABULATED_TRIALS = 10_000_000;

/**
 * Create a beta-binomial distribution: a binomial count of `n` trials whose success probability has
 * a Beta(`alpha`, `beta`) law.
 *
 * SciPy: `betabinom(n, alpha, beta)`; Wolfram: `BetaBinomialDistribution[alpha, beta, n]`.
 *
 * @param n - Number of trials, a non-negative integer (at most 10,000,000)
 * @param alpha - First shape > 0
 * @param beta - Second shape > 0
 * @returns A {@link Distribution} object
 *
 * @example
 * ```ts
 * betaBinomialDist(4, 1, 1).pmf(2); // 0.2 (uniform on 0..4)
 * ```
 */
export function betaBinomialDist(n: number, alpha: number, beta: number): Distribution {
  _noIgnoredOptions('betaBinomialDist', arguments, 3);
  n = _numberArg('betaBinomialDist', 'n', n);
  alpha = _numberArg('betaBinomialDist', 'alpha', alpha);
  beta = _numberArg('betaBinomialDist', 'beta', beta);
  if (!Number.isInteger(n) || n < 0 || n > MAX_TABULATED_TRIALS) {
    throw new RangeError(
      `betaBinomialDist: n must be an integer from 0 to ${MAX_TABULATED_TRIALS}`
    );
  }
  requirePositive('betaBinomialDist', 'alpha', alpha);
  requirePositive('betaBinomialDist', 'beta', beta);
  const s = alpha + beta;
  const logNorm = _lgamma(n + 1) - _lgamma(n + s) - _lgamma(alpha) - _lgamma(beta) + _lgamma(s);
  const logpmf = (k: number): f64 =>
    logNorm + _lgamma(k + alpha) + _lgamma(n - k + beta) - _lgamma(k + 1) - _lgamma(n - k + 1);
  let tails: { lower: Float64Array; upper: Float64Array } | undefined;
  const table = (): { lower: Float64Array; upper: Float64Array } => {
    if (tails) return tails;
    const lower = new Float64Array(n + 1);
    const upper = new Float64Array(n + 1);
    for (let k = 0; k <= n; k++) lower[k] = (k > 0 ? lower[k - 1] : 0) + Math.exp(logpmf(k));
    for (let k = n - 1; k >= 0; k--) upper[k] = upper[k + 1] + Math.exp(logpmf(k + 1));
    tails = { lower, upper };
    return tails;
  };
  const mode =
    alpha > 1 && beta > 1
      ? Math.min(n, Math.max(0, Math.floor(((n + 1) * (alpha - 1)) / (s - 2))))
      : logpmf(0) >= logpmf(n)
        ? 0
        : n;
  const ab = alpha * beta;
  const shape =
    ((s * (s - 1 + 6 * n) +
      3 * ab * (n - 2) +
      6 * n * n -
      (3 * ab * n * (6 - n)) / s -
      (18 * ab * n * n) / (s * s)) *
      s *
      s *
      (1 + s)) /
    (n * ab * (s + 2) * (s + 3) * (s + n));
  return defineDiscreteFamily({
    support: [0, n],
    logpmf,
    cdf: (k) => table().lower[k],
    sf: (k) => table().upper[k],
    mean: (n * alpha) / s,
    variance: (n * ab * (s + n)) / (s * s * (s + 1)),
    skewness:
      n > 0
        ? (((s + 2 * n) * (beta - alpha)) / (s + 2)) * Math.sqrt((1 + s) / (n * ab * (n + s)))
        : NaN,
    kurtosis: n > 0 ? shape - 3 : NaN,
    mode,
  });
}
