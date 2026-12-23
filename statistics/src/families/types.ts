import type { Complex } from '@danielsimonjr/mathts-core';

// ======================================================================// Type Definitions
// ======================================================================
/** 64-bit float (default for decimals) */
type f64 = number;
export type { f64 };

/**
 * Minimum sample count that triggers the worker-dispatch path in `.sampleN()`.
 * Below this threshold, `.sampleN()` falls back to a synchronous JS loop.
 */
export const DIST_WORKER_THRESHOLD = 100_000;

/**
 * Options for batch sampling via `.sampleN()`.
 */
export interface SampleNOptions {
  /**
   * Integer seed for the Mulberry32 PRNG used within each worker chunk.
   * When omitted, a random seed is chosen (non-reproducible).
   */
  seed?: number;
  /**
   * Number of worker tasks to fan out when `n >= DIST_WORKER_THRESHOLD`.
   * Defaults to the pool's `maxWorkers` setting.  Set to 1 to use the
   * worker path with a single task (useful for testing the async code path).
   */
  workerCount?: number;
}

/** Whether a univariate distribution is continuous or discrete. */
export type DistributionKind = 'continuous' | 'discrete';

/** Moment kind accepted by `Distribution.moment(order, opts)`. */
export type MomentKind = 'raw' | 'central' | 'standardized';

/** Options for `Distribution.moment(order, opts)`. */
export interface MomentOptions {
  /**
   * Moment kind: `'raw'` (default, E[X^n]), `'central'` (E[(X - mu)^n]),
   * or `'standardized'` (E[((X - mu) / sigma)^n]).
   */
  kind?: MomentKind;
}

/** Options for `Distribution.expect(fn, opts)`. */
export interface ExpectOptions {
  /** Lower bound of integration or summation (defaults to lower support bound). */
  lb?: f64;
  /** Upper bound of integration or summation (defaults to upper support bound). */
  ub?: f64;
  /** If true, divide by P(lb <= X <= ub) to compute the conditional expectation. */
  conditional?: boolean;
  /** Relative/absolute tolerance for numerical quadrature (default `1e-10`). */
  tol?: f64;
}

/** Summary moments returned by `Distribution.stats(moments)`. */
export interface DistributionStats {
  /** Distribution mean (`'m'`). */
  mean?: f64;
  /** Distribution variance (`'v'`). */
  variance?: f64;
  /** Distribution skewness (`'s'`). */
  skewness?: f64;
  /** Distribution excess (Fisher) kurtosis (`'k'`). */
  kurtosis?: f64;
}

/**
 * Synchronous uniform random source accepted by {@link Distribution.sampleWith}:
 * either a `() => number` closure returning values in `[0, 1)` or any `Generator` instance.
 */
export type SampleWithRng = (() => number) | { readonly bitGenerator: { nextDouble(): number } };

/**
 * A probability distribution object with common statistical methods.
 */
export interface Distribution {
  /** Continuous or discrete classification. */
  readonly kind: DistributionKind;
  /** Location shift applied (default `0`; updated by `withLocScale`). */
  readonly loc: f64;
  /** Positive scale factor applied (default `1`; updated by `withLocScale`). */
  readonly scale: f64;
  /** Probability density (continuous) or mass (discrete) function. */
  pdf: (x: f64) => f64;
  /** Probability mass function (equals `pdf` for discrete; `0` for continuous, `NaN` on `NaN`). */
  pmf: (k: f64) => f64;
  /** Log probability density (or log mass) function, computed directly in log space. */
  logpdf: (x: f64) => f64;
  /** Log probability mass function (equals `logpdf` for discrete; `-Infinity` for continuous). */
  logpmf: (k: f64) => f64;
  /** Cumulative distribution function `P(X <= x)`. */
  cdf: (x: f64) => f64;
  /** Log cumulative distribution function `ln P(X <= x)`, accurate in the left tail. */
  logcdf: (x: f64) => f64;
  /** Survival function `P(X > x) = 1 - F(x)`, computed directly in the upper tail. */
  sf: (x: f64) => f64;
  /** Complementary CDF (alias of `sf`, matching `scipy.stats.UnivariateDistribution.ccdf`). */
  ccdf: (x: f64) => f64;
  /** Log survival function `ln P(X > x)`, accurate even where `sf(x)` underflows f64. */
  logsf: (x: f64) => f64;
  /** Log complementary CDF (alias of `logsf`). */
  logccdf: (x: f64) => f64;
  /** Quantile (inverse CDF) function `F^{-1}(p)`. */
  quantile: (p: f64) => f64;
  /** Inverse survival function `S^{-1}(q) = F^{-1}(1 - q)`, accurate for tiny `q`. */
  isf: (q: f64) => f64;
  /** Inverse complementary CDF (alias of `isf`). */
  iccdf: (q: f64) => f64;
  /** Inverse log-CDF: `x` such that `logcdf(x) = logp` for `logp <= 0`. */
  ilogcdf: (logp: f64) => f64;
  /** Inverse log-CCDF / log-SF: `x` such that `logsf(x) = logq` for `logq <= 0`. */
  ilogccdf: (logq: f64) => f64;
  /** Hazard function `h(x) = f(x) / S(x)`, computed stably in log space. */
  hazard: (x: f64) => f64;
  /** Distribution mean `E[X]`. */
  mean: f64;
  /** Distribution variance `Var(X)`. */
  variance: f64;
  /** Distribution standard deviation `sqrt(Var(X))`. */
  std: f64;
  /** Alias of `std` (matching `scipy.stats.UnivariateDistribution.standard_deviation`). */
  standardDeviation: f64;
  /** Distribution skewness (third standardized moment). */
  skewness: f64;
  /** Distribution excess (Fisher) kurtosis (fourth standardized moment minus 3). */
  kurtosis: f64;
  /** Distribution mode. */
  mode: f64;
  /** Distribution median (50th percentile). */
  median: () => f64;
  /** Differential entropy (continuous) or Shannon entropy (discrete), in nats. */
  entropy: () => f64;
  /** Principal complex logarithm of entropy `ln(H)` (matching `scipy.stats.UnivariateDistribution.logentropy`). */
  logentropy: () => Complex;
  /** Support bounds `[a, b]` of the distribution. */
  support: () => [f64, f64];
  /** `order`-th raw (default), central, or standardized moment. */
  moment: (order: number, opts?: MomentOptions) => f64;
  /** `order`-th L-moment `lambda_r` (`order >= 1` integer). */
  lmoment: (order: number) => f64;
  /** Equal-tailed central interval `[quantile((1 - c) / 2), isf((1 - c) / 2)]` for `c in [0, 1]`. */
  interval: (confidence: f64) => [f64, f64];
  /** Expected value `E[fn(X)]` over `[lb, ub]` (defaults to `x => x` over full support). */
  expect: (fn?: (x: f64) => f64, opts?: ExpectOptions) => f64;
  /** Summary moments selected by a string of `'m'`, `'v'`, `'s'`, `'k'` (default `'mv'`). */
  stats: (moments?: string) => DistributionStats;
  /** Negative log-likelihood `-sum(logpdf(x_i))` for a sample. */
  nnlf: (data: ArrayLike<f64>) => f64;
  /** Log-likelihood `sum(logpdf(x_i))` for a sample. */
  logLikelihood: (data: ArrayLike<f64>) => f64;
  /** Likelihood `prod(pdf(x_i))` for a sample. */
  likelihood: (data: ArrayLike<f64>) => f64;
  /** Characteristic function `E[exp(i * t * X)]`. */
  characteristicFunction: (t: f64) => Complex;
  /** Moment generating function `E[exp(t * X)]`. */
  mgf: (t: f64) => f64;
  /** Central moment generating function `E[exp(t * (X - mu))]`. */
  cmgf: (t: f64) => f64;
  /** Cumulant generating function `log E[exp(t * X)]`. */
  cgf: (t: f64) => f64;
  /** Factorial moment generating function `E[t^X]`. */
  fmgf: (t: f64) => f64;
  /** `order`-th cumulant `kappa_n` (`order >= 1` integer). */
  cumulant: (order: number) => f64;
  /** Return the location-scale transformed distribution `Y = loc + scale * X`. */
  withLocScale: (loc?: f64, scale?: f64) => Distribution;
  /**
   * One random sample (synchronous), or `sample(n)`: `n` samples in a `Float64Array` (unseeded).
   * `n` must be an integer from 0 to 2**26 (67,108,864); above that it throws `RangeError`.
   * For synchronous seeded sampling, use {@link sampleWith}; for async worker batches, use {@link sampleN}.
   */
  sample: { (): f64; (n: number): Float64Array };
  /**
   * Synchronous seeded sampling using a caller-supplied `Generator` or uniform `() => number` RNG.
   *
   * - `sampleWith(rng)` returns one sample.
   * - `sampleWith(rng, n)` returns a `Float64Array` of `n` samples (`0 <= n <= 2**26`).
   */
  sampleWith?: { (rng: SampleWithRng): f64; (rng: SampleWithRng, n: number): Float64Array };
  /**
   * Generate `n` random samples.
   *
   * - When `n < DIST_WORKER_THRESHOLD` returns a plain `Float64Array`
   *   synchronously (wrapped in a resolved Promise for a uniform call-site).
   * - When `n >= DIST_WORKER_THRESHOLD` **and** the distribution supports
   *   the worker kernel, fans out across workers asynchronously.
   * - For distributions without a dedicated worker kernel (binomialDist,
   *   chiSquaredDist, etc.) always uses the JS loop regardless of `n`.
   *
   * The options are `seed` and `workerCount`. An unknown key rejects the returned promise.
   */
  sampleN: (n: number, opts?: SampleNOptions) => Promise<Float64Array>;
}

/** A multivariate distribution exposing density, log-density, entropy, and sampling. */
export interface MultivariateDistribution {
  /** Probability density function. */
  pdf: (x: number[]) => f64;
  /** Log probability density function. */
  logpdf: (x: number[]) => f64;
  /** Differential entropy in nats. */
  entropy: () => f64;
  /** Mean vector. */
  mean: number[];
  /** Covariance matrix. */
  cov: number[][];
  /** Synchronous seeded vector sampling using a `Generator` or uniform `() => number` RNG. */
  sampleWith?: { (rng: SampleWithRng): number[]; (rng: SampleWithRng, n: number): number[][] };
}
