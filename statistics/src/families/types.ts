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

/**
 * Synchronous uniform random source accepted by {@link Distribution.sampleWith}:
 * either a `() => number` closure returning values in `[0, 1)` or any `Generator` instance.
 */
export type SampleWithRng = (() => number) | { readonly bitGenerator: { nextDouble(): number } };

/**
 * A probability distribution object with common statistical methods.
 */
export interface Distribution {
  /** Probability density (or mass) function */
  pdf: (x: f64) => f64;
  /** Cumulative distribution function */
  cdf: (x: f64) => f64;
  /** Quantile (inverse CDF) function */
  quantile: (p: f64) => f64;
  /** Distribution mean */
  mean: f64;
  /** Distribution variance */
  variance: f64;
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

/** A multivariate distribution exposing a density function and optional seeded sampler. */
export interface MultivariateDistribution {
  pdf: (x: number[]) => f64;
  mean: number[];
  cov: number[][];
  /** Synchronous seeded vector sampling using a `Generator` or uniform `() => number` RNG. */
  sampleWith?: { (rng: SampleWithRng): number[]; (rng: SampleWithRng, n: number): number[][] };
}
