/**
 * Distribution Objects
 *
 * Each factory function returns an object with .pdf(x), .cdf(x),
 * .quantile(p), .mean, .variance, .sample() and .sampleN(n, opts?) methods.
 *
 * Supported distributions:
 * - normalDist, betaDist, binomialDist, chiSquaredDist
 * - exponentialDist, fDist, gammaDist, logNormalDist
 * - poissonDist, tDist, uniformDist, weibullDist
 *
 * Worker dispatch (Slice 5.12):
 * - `.sampleN(n, opts?)` routes to workers via `sampleChunk` kernel when
 *   `n >= DIST_WORKER_THRESHOLD` (100 000).
 * - Supports five distributions with worker paths: normalDist, gammaDist,
 *   betaDist, tDist, exponentialDist.
 * - Below threshold (or for distributions without a worker kernel), falls back
 *   to a synchronous JS loop.
 * - Seed splitting: chunk k uses seed `(baseSeed ^ (k * 0x9E3779B9)) >>> 0`
 *   (SplitMix64-style Fibonacci hashing — gives uncorrelated chunk streams
 *   even when baseSeed is 0 or small).
 *
 * @packageDocumentation
 */

import { isFraction } from '@danielsimonjr/mathts-core/internal';
import {
  prefixedDomainError,
  factoryIsBigNumber as isBigNumber,
} from '@danielsimonjr/mathts-core/factory-substrate';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import { isDeterministic, mulberry32 as _makeMulberry32 } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  _lgamma,
  betaincClosedScalar,
  chooseScalar,
  gammaincScalar,
} from '../wasm/special/scalars.js';
import { erfcScalar } from './special.js';
import { assertAllocSize } from '../shared/limits.js';
import { gammaSampleRng, normalSampleRng } from '../probability/gamma-sample.js';

// ======================================================================// Type Definitions
// ======================================================================
/** 64-bit float (default for decimals) */
type f64 = number;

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
   */
  sample: { (): f64; (n: number): Float64Array };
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

// ======================================================================// Internal Helpers
// ======================================================================
const SQRT_2PI = Math.sqrt(2 * Math.PI);

/**
 * The largest count that `sample(n)` accepts: 2**26 = 67,108,864 values, a 512 MiB
 * `Float64Array` and several seconds of synchronous draws. A larger count throws a
 * `RangeError` before any allocation. `sampleN(n, { seed })` is the route for a larger batch.
 */
const MAX_SAMPLE_COUNT = 2 ** 26;

/**
 * Adds the count form to a distribution's `sample`: `sample()` returns one draw,
 * `sample(n)` returns a `Float64Array` of `n` draws (`n = 0` gives an empty array;
 * `n` above {@link MAX_SAMPLE_COUNT} throws `RangeError`).
 * The batch form draws with `Math.random`, so it is not seeded; use `sampleN(n, { seed })`
 * for a reproducible batch. A second argument throws, because it would otherwise be ignored.
 */
function _withSampleCount(d: Omit<Distribution, 'sample'> & { sample: () => f64 }): Distribution {
  const drawOne = d.sample;
  const sample = (n?: number, extra?: unknown): f64 | Float64Array => {
    if (extra !== undefined) {
      throw new TypeError('sample takes one count: use sampleN(n, { seed }) for a seeded batch');
    }
    if (n === undefined) return drawOne();
    if (!Number.isSafeInteger(n) || n < 0) {
      throw new RangeError(`sample: count must be a non-negative integer (got ${n})`);
    }
    if (n > MAX_SAMPLE_COUNT) {
      throw new RangeError(
        `sample: count ${n} is above the limit of 2**26 (${MAX_SAMPLE_COUNT}) values; use sampleN(n, { seed }) for a larger batch`
      );
    }
    const values = new Float64Array(n);
    for (let i = 0; i < n; i++) values[i] = drawOne();
    return values;
  };
  return { ...d, sample: sample as Distribution['sample'] };
}

/**
 * Throws a `TypeError` when the argument right after the declared parameters is an options object.
 * JavaScript drops such an argument, so `gammaDist(2, 2, { scale: 2 })` gave the rate distribution
 * with no error (#940). Only `args[max]` is read. A value that is not an object, `undefined`, `null`,
 * an Array or a typed array is not an option and does not throw: an iteration helper such as
 * `Array.prototype.map` passes `(value, index, array)`, and `[1, 2, 3].map(poissonDist)` is valid.
 *
 * @param name - The factory name for the message.
 * @param args - The `arguments` object of the factory.
 * @param max - The number of declared parameters.
 */
function _noIgnoredOptions(name: string, args: IArguments, max: number): void {
  const extra: unknown = args[max];
  if (extra === null || typeof extra !== 'object') return;
  if (Array.isArray(extra) || ArrayBuffer.isView(extra)) return;
  throw new TypeError(
    `${name}: takes at most ${max} arguments; argument ${max + 1} would be ignored`
  );
}

/** A short name of the type of `v` for an error message. */
function _typeName(v: unknown): string {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  return typeof v;
}

/**
 * Returns the number that a number parameter reads as, and throws a `TypeError` when the
 * parameter has no numeric reading: an options object, `'x'`. An array or a typed array throws
 * as well (`[2]` reads as 2). `undefined` is returned as it is (the factory has its default, or
 * its present result). A number (also NaN) is returned as it is. `null`, a numeric string, a
 * BigNumber and a Fraction are returned as `Number(v)`: the factories are in the expression
 * scope, where a parameter can be a BigNumber, and the factory stores the parameter, so a
 * value that is not converted shows in the result (`normalDist('2', 1).mean` was `'2'`, #1384).
 *
 * @param name - The factory name for the message.
 * @param param - The parameter name for the message.
 * @param v - The value of the parameter binding (after its default).
 * @returns The number that the factory uses in place of `v`.
 */
function _numberArg(name: string, param: string, v: unknown): f64 {
  if (v === undefined || typeof v === 'number') return v as f64;
  // `Number([2])` is 2, so an array (and a typed array) would read as its only entry.
  if (!Array.isArray(v) && !ArrayBuffer.isView(v)) {
    const n = Number(v);
    if (!Number.isNaN(n)) return n;
  }
  throw new TypeError(`${name}: ${param} must be a number, got ${_typeName(v)}`);
}

/**
 * Throws a `TypeError` for each own key of `obj` that is not in `allowed`. An unknown key was
 * ignored (#940).
 *
 * @param name - The function name for the message.
 * @param obj - The options object.
 * @param allowed - The keys that the function reads.
 */
function _onlyKeys(name: string, obj: object, allowed: readonly string[]): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new TypeError(
        `${name}: unknown option "${key}"; the options are ${allowed.join(', ')}`
      );
    }
  }
}

/**
 * Standard-normal CDF Φ(z) = ½·erfc(−z/√2), using the package's accurate
 * `erfcScalar` (continued-fraction tail) so deep tails stay precise — the old
 * Abramowitz-&-Stegun `_erf` was only ~7 digits and collapsed to 0 in the tail.
 */
function _normalCdfStd(z: f64): f64 {
  return 0.5 * erfcScalar(-z / Math.SQRT2);
}

/**
 * Inverse standard-normal Φ⁻¹(p) via Acklam's rational approximation refined by
 * one Halley step against the accurate CDF — full double precision (~1e-15),
 * replacing the old Winitzki `_erfInv` (~1e-3).
 */
function _normalQuantileStd(p: f64): f64 {
  if (p !== p) return NaN;
  if (p <= 0) return -Infinity;
  if (p >= 1) return Infinity;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pLow = 0.02425;
  let x: f64;
  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= 1 - pLow) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // One Halley refinement: e = Φ(x) − p, u = e·√(2π)·exp(x²/2).
  const e = _normalCdfStd(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}

function _gamma(x: f64): f64 {
  return Math.exp(_lgamma(x));
}

/**
 * Log-factorial using Stirling for large n.
 */
function _logFactorial(n: number): f64 {
  if (n <= 1) return 0;
  if (n <= 20) {
    let result = 0;
    for (let i = 2; i <= n; i++) result += Math.log(i);
    return result;
  }
  return 0.5 * Math.log(2 * Math.PI * n) + n * Math.log(n) - n + 1 / (12 * n);
}

// ======================================================================// Batch Sampling Helpers (Slice 5.12)
// ======================================================================
/**
 * Fan out distribution sampling to workers or fall back to JS loop.
 *
 * @param distName  - Worker kernel name ('normal', 'gamma', etc.)
 * @param params    - Distribution parameters
 * @param n         - Number of samples
 * @param opts      - Optional seed and workerCount overrides
 * @param jsFallback - Synchronous JS generator for the below-threshold / no-kernel path
 */
async function _sampleNDispatch(
  distName: string | null,
  params: number[],
  n: number,
  opts: SampleNOptions | undefined,
  jsFallback: (n: number, rng: () => number) => Float64Array
): Promise<Float64Array> {
  // The count is checked before any allocation or worker dispatch. The function is async, so a
  // bad count is a rejected Promise. A negative or fractional count made `new Float64Array`
  // throw an engine error, and a huge one allocated until the process ran out of memory.
  if (!Number.isSafeInteger(n) || n < 0) {
    throw new RangeError(`sampleN: count must be a non-negative integer (got ${n})`);
  }
  assertAllocSize('sampleN', [n]);
  // The function is async, so an unknown key rejects the returned promise.
  if (opts !== undefined && opts !== null) _onlyKeys('sampleN', opts, ['seed', 'workerCount']);
  const seed = opts?.seed !== undefined ? opts.seed >>> 0 : (Math.random() * 0xffffffff) >>> 0;

  if (
    !isDeterministic() &&
    distName !== null &&
    n >= DIST_WORKER_THRESHOLD &&
    computePool.isReady()
  ) {
    const K = opts?.workerCount !== undefined ? opts.workerCount : computePool.workerCount;
    const effectiveK = Math.max(1, Math.min(K, n));
    return computePool.distributionSampleFanOut(distName, params, n, seed, effectiveK);
  }

  // JS fallback (synchronous, wrapped in Promise for uniform API)
  const rng = _makeMulberry32(seed);
  return Promise.resolve(jsFallback(n, rng));
}

// ======================================================================// normalDist
// ======================================================================
/**
 * Create a normal (Gaussian) distribution object.
 *
 * SciPy: `scipy.stats.norm(loc=mu, scale=sigma)`.
 *
 * @param mu - Mean (default 0)
 * @param sigma - Standard deviation (default 1, must be positive)
 * @returns Distribution object
 *
 * @example
 * const d = normalDist(0, 1);
 * d.pdf(0)       // ~0.3989
 * d.cdf(0)       // 0.5
 * d.quantile(0.975) // ~1.96
 */
export function normalDist(mu: f64 = 0, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('normalDist', arguments, 2);
  mu = _numberArg('normalDist', 'mu', mu);
  sigma = _numberArg('normalDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('normalDist', 'sigma must be positive');
  return _withSampleCount({
    pdf: (x: f64) => Math.exp(-0.5 * ((x - mu) / sigma) ** 2) / (sigma * SQRT_2PI),
    cdf: (x: f64) => _normalCdfStd((x - mu) / sigma),
    quantile: (p: f64) => mu + sigma * _normalQuantileStd(p),
    mean: mu,
    variance: sigma * sigma,
    sample: () => {
      // Box-Muller transform
      const u1 = Math.random();
      const u2 = Math.random();
      return mu + sigma * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('normal', [mu, sigma], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          // Keep the historical left-associative `mu + sigma * sqrt * cos`.
          // `mu + sigma * normalSampleRng(rng)` is `sigma * (sqrt * cos)` and
          // differs by 1 ULP for many (mu, sigma); chi-square / log-normal / t
          // already bound `z` first and stay identical through the helper.
          const u1 = rng();
          const u2 = rng();
          out[i] =
            mu +
            sigma *
              Math.sqrt(-2 * Math.log(u1 < 1e-300 ? 1e-300 : u1)) *
              Math.cos(2 * Math.PI * u2);
        }
        return out;
      }),
  });
}

// ======================================================================// betaDist
// ======================================================================
/**
 * Create a Beta distribution object.
 *
 * SciPy: `scipy.stats.beta(alpha, beta)`.
 *
 * @param alpha - Shape parameter alpha > 0
 * @param beta_ - Shape parameter beta > 0
 * @returns Distribution object
 *
 * @example
 * const d = betaDist(2, 5);
 * d.mean // 2/7
 */
export function betaDist(alpha: f64, beta_: f64): Distribution {
  _noIgnoredOptions('betaDist', arguments, 2);
  alpha = _numberArg('betaDist', 'alpha', alpha);
  beta_ = _numberArg('betaDist', 'beta_', beta_);
  if (alpha <= 0 || beta_ <= 0)
    throw prefixedDomainError('betaDist', 'alpha and beta must be positive');
  const B = (_gamma(alpha) * _gamma(beta_)) / _gamma(alpha + beta_);
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0 || x > 1) return 0;
      if (x === 0 && alpha < 1) return Infinity;
      if (x === 1 && beta_ < 1) return Infinity;
      return (Math.pow(x, alpha - 1) * Math.pow(1 - x, beta_ - 1)) / B;
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      return betaincClosedScalar(x, alpha, beta_);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      // Newton's method on the CDF
      if (p <= 0) return 0;
      if (p >= 1) return 1;
      let x = alpha / (alpha + beta_); // initial guess = mean
      for (let i = 0; i < 100; i++) {
        const fx = betaincClosedScalar(x, alpha, beta_) - p;
        const dx = (Math.pow(x, alpha - 1) * Math.pow(1 - x, beta_ - 1)) / B;
        if (dx === 0) break;
        const step = fx / dx;
        x = Math.max(1e-15, Math.min(1 - 1e-15, x - step));
        if (Math.abs(fx) < 1e-12) break;
      }
      return x;
    },
    mean: alpha / (alpha + beta_),
    variance: (alpha * beta_) / ((alpha + beta_) ** 2 * (alpha + beta_ + 1)),
    sample: () => {
      // Joehnk's method for small params, rejection for larger
      const ga = _gammaRandom(alpha);
      const gb = _gammaRandom(beta_);
      return ga / (ga + gb);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('beta', [alpha, beta_], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const ga = _gammaRandomRng(alpha, rng);
          const gb = _gammaRandomRng(beta_, rng);
          out[i] = ga / (ga + gb);
        }
        return out;
      }),
  });
}

/**
 * Generate a Gamma(alpha, 1) random variate using Marsaglia & Tsang's method.
 */
function _gammaRandom(alpha: f64): f64 {
  return gammaSampleRng(alpha, Math.random);
}

function _normalRandom(): f64 {
  return normalSampleRng(Math.random);
}

/**
 * Gamma(alpha, 1) variate with a caller-supplied PRNG (used by JS fallback
 * path in batch sampling to avoid calling Math.random()). Thin alias over the
 * shared {@link gammaSampleRng} generator.
 */
function _gammaRandomRng(alpha: f64, rng: () => number): f64 {
  return gammaSampleRng(alpha, rng);
}

// ======================================================================// binomialDist
// ======================================================================
/**
 * Create a Binomial distribution object.
 *
 * SciPy: `scipy.stats.binom(n, p)`.
 *
 * @param n - Number of trials (positive integer)
 * @param p - Success probability (0 <= p <= 1)
 * @returns Distribution object
 *
 * @example
 * const d = binomialDist(10, 0.5);
 * d.mean // 5
 */
export function binomialDist(n: number, p: f64): Distribution {
  _noIgnoredOptions('binomialDist', arguments, 2);
  n = _numberArg('binomialDist', 'n', n);
  p = _numberArg('binomialDist', 'p', p);
  if (!Number.isInteger(n) || n < 0)
    throw new Error('binomialDist: n must be a non-negative integer');
  if (p < 0 || p > 1) throw prefixedDomainError('binomialDist', 'p must be in [0, 1]');
  const q = 1 - p;
  return _withSampleCount({
    pdf: (k: f64) => {
      if (!Number.isInteger(k) || k < 0 || k > n) return 0;
      // Special cases: avoid 0 * log(0) = NaN
      if (p === 0) return k === 0 ? 1 : 0;
      if (p === 1) return k === n ? 1 : 0;
      const logC = _logFactorial(n) - _logFactorial(k) - _logFactorial(n - k);
      return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(q));
    },
    cdf: (k: f64) => {
      if (k < 0) return 0;
      if (k >= n) return 1;
      const kInt = Math.floor(k);
      // Use regularized incomplete beta: CDF = I_{1-p}(n-k, k+1)
      return betaincClosedScalar(q, n - kInt, kInt + 1);
    },
    quantile: (prob: f64) => {
      if (prob !== prob) return NaN;
      if (prob <= 0) return 0;
      if (prob >= 1) return n;
      let cumul = 0;
      for (let k = 0; k <= n; k++) {
        const logC = _logFactorial(n) - _logFactorial(k) - _logFactorial(n - k);
        cumul += Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(q));
        if (cumul >= prob) return k;
      }
      return n;
    },
    mean: n * p,
    variance: n * p * q,
    sample: () => {
      let successes = 0;
      for (let i = 0; i < n; i++) {
        if (Math.random() < p) successes++;
      }
      return successes;
    },
    sampleN: (count: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], count, opts, (sz, rng) => {
        const out = new Float64Array(sz);
        for (let j = 0; j < sz; j++) {
          let successes = 0;
          for (let i = 0; i < n; i++) {
            if (rng() < p) successes++;
          }
          out[j] = successes;
        }
        return out;
      }),
  });
}

// ======================================================================// chiSquaredDist
// ======================================================================
/**
 * Create a Chi-squared distribution object.
 *
 * SciPy: `scipy.stats.chi2(k)`.
 *
 * @param k - Degrees of freedom (positive integer)
 * @returns Distribution object
 *
 * @example
 * const d = chiSquaredDist(3);
 * d.mean // 3
 */
export function chiSquaredDist(k: number): Distribution {
  _noIgnoredOptions('chiSquaredDist', arguments, 1);
  k = _numberArg('chiSquaredDist', 'k', k);
  if (k <= 0) throw prefixedDomainError('chiSquaredDist', 'k must be positive');
  const halfK = k / 2;
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) return halfK < 1 ? Infinity : halfK === 1 ? 0.5 : 0;
      return Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - _lgamma(halfK));
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return gammaincScalar(halfK, x / 2);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      // Newton's method
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      let x = k; // initial guess
      for (let i = 0; i < 100; i++) {
        const fx = gammaincScalar(halfK, x / 2) - p;
        const dx = Math.exp((halfK - 1) * Math.log(x) - x / 2 - halfK * Math.LN2 - _lgamma(halfK));
        if (dx === 0) break;
        x = Math.max(1e-15, x - fx / dx);
        if (Math.abs(fx) < 1e-12) break;
      }
      return x;
    },
    mean: k,
    variance: 2 * k,
    sample: () => {
      let sum = 0;
      for (let i = 0; i < k; i++) {
        const z = _normalRandom();
        sum += z * z;
      }
      return sum;
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) {
          let sum = 0;
          for (let i = 0; i < k; i++) {
            const z = normalSampleRng(rng);
            sum += z * z;
          }
          out[j] = sum;
        }
        return out;
      }),
  });
}

// ======================================================================// exponentialDist
// ======================================================================
/**
 * Create an Exponential distribution object.
 *
 * SciPy: `scipy.stats.expon(scale=1/lambda)`. The argument is the RATE (`mean = 1/lambda`), so `scale = 1/rate`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = exponentialDist(2);
 * d.mean // 0.5
 */
export function exponentialDist(lambda: f64 = 1): Distribution {
  _noIgnoredOptions('exponentialDist', arguments, 1);
  lambda = _numberArg('exponentialDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('exponentialDist', 'lambda must be positive');
  return _withSampleCount({
    pdf: (x: f64) => (x < 0 ? 0 : lambda * Math.exp(-lambda * x)),
    cdf: (x: f64) => (x < 0 ? 0 : 1 - Math.exp(-lambda * x)),
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return -Math.log(1 - p) / lambda;
    },
    mean: 1 / lambda,
    variance: 1 / (lambda * lambda),
    sample: () => -Math.log(Math.random()) / lambda,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('exponential', [lambda], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = -Math.log(u < 1e-300 ? 1e-300 : u) / lambda;
        }
        return out;
      }),
  });
}

// ======================================================================// fDist
// ======================================================================
/**
 * Create an F-distribution object.
 *
 * SciPy: `scipy.stats.f(d1, d2)`.
 *
 * @param d1 - Numerator degrees of freedom (positive)
 * @param d2 - Denominator degrees of freedom (positive)
 * @returns Distribution object
 *
 * @example
 * const d = fDist(5, 10);
 * d.mean // 10 / (10 - 2) = 1.25
 */
export function fDist(d1: f64, d2: f64): Distribution {
  _noIgnoredOptions('fDist', arguments, 2);
  d1 = _numberArg('fDist', 'd1', d1);
  d2 = _numberArg('fDist', 'd2', d2);
  if (d1 <= 0 || d2 <= 0) throw prefixedDomainError('fDist', 'd1 and d2 must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) {
        if (d1 < 2) return Infinity;
        if (d1 === 2) return 1;
        return 0;
      }
      const num = Math.pow(d1 * x, d1) * Math.pow(d2, d2);
      const den = Math.pow(d1 * x + d2, d1 + d2);
      return (
        Math.sqrt(num / den) /
        (x * Math.exp(_lgamma(d1 / 2) + _lgamma(d2 / 2) - _lgamma((d1 + d2) / 2)))
      );
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return betaincClosedScalar((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      // Newton's method
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      let x: number; // rough initial guess assigned below
      // Prefer simply using bisection for robustness
      let lo = 0;
      let hi = 1000;
      for (let i = 0; i < 100; i++) {
        x = (lo + hi) / 2;
        const cx = betaincClosedScalar((d1 * x) / (d1 * x + d2), d1 / 2, d2 / 2);
        if (cx < p) lo = x;
        else hi = x;
        if (hi - lo < 1e-12) break;
      }
      return (lo + hi) / 2;
    },
    mean: d2 > 2 ? d2 / (d2 - 2) : NaN,
    variance: d2 > 4 ? (2 * d2 * d2 * (d1 + d2 - 2)) / (d1 * (d2 - 2) ** 2 * (d2 - 4)) : NaN,
    sample: () => {
      const x1 = _gammaRandom(d1 / 2) * 2;
      const x2 = _gammaRandom(d2 / 2) * 2;
      return x1 / d1 / (x2 / d2);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const x1 = _gammaRandomRng(d1 / 2, rng) * 2;
          const x2 = _gammaRandomRng(d2 / 2, rng) * 2;
          out[i] = x1 / d1 / (x2 / d2);
        }
        return out;
      }),
  });
}

// =============================================================================
// gammaDist
// =============================================================================

/** Explicit gamma rate or SciPy-style scale (scale = 1/rate). */
export type GammaDistOptions = { rate: f64; scale?: never } | { scale: f64; rate?: never };

/** Named shape + scale (SciPy-style) construction. */
export interface GammaDistNamedOptions {
  shape: f64;
  scale: f64;
}

function _gammaPositiveFinite(name: string, value: f64): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`gammaDist: ${name} must be finite and strictly positive`);
  }
}

/**
 * Create a Gamma distribution object.
 *
 * The positional second argument is the **rate** (R / exponential convention).
 * SciPy uses **scale** where `scale = 1/rate`. For SciPy parity pass
 * `{ scale }` as the second argument, or `{ shape, scale }` alone.
 * Passing `rate` and `scale` together throws. Shape, rate, and scale must be
 * finite and strictly positive (`NaN`, `±Infinity`, and non-positive values throw).
 *
 * SciPy: `scipy.stats.gamma(shape, scale=1/rate)` for `gammaDist(shape, rate)`, and `scipy.stats.gamma(shape, scale=scale)` for `gammaDist(shape, { scale })`.
 *
 * @param shapeOrOptions - Shape (positive), or `{ shape, scale }` for SciPy-style construction
 * @param rateOrOptions - Positive positional rate (default 1), `{ rate }` or `{ scale }`
 * @returns Distribution object
 *
 * @example
 * // Rate parameterization (default)
 * const d = gammaDist(2, 2);
 * d.pdf(1); // 0.541… (same as SciPy scale=0.5, rate=2)
 *
 * @example
 * // SciPy scale=2
 * gammaDist(2, { scale: 2 }).pdf(1); // 0.15163266492815836
 * gammaDist(2, { scale: 2 }).mean; // 4
 */
export function gammaDist(shape: f64, rateOrOptions?: f64 | GammaDistOptions): Distribution;
export function gammaDist(options: GammaDistNamedOptions): Distribution;
export function gammaDist(
  shapeOrOptions: f64 | GammaDistNamedOptions,
  rateOrOptions: f64 | GammaDistOptions = 1
): Distribution {
  let shape: f64;
  let rate: f64;
  _noIgnoredOptions('gammaDist', arguments, 2);
  if (typeof shapeOrOptions === 'object' && shapeOrOptions !== null && 'shape' in shapeOrOptions) {
    // An explicit `undefined` second argument is not a second argument (a forwarding wrapper).
    if (arguments[1] !== undefined || 'rate' in shapeOrOptions) {
      throw new Error('gammaDist: pass rate or scale, not both');
    }
    _onlyKeys('gammaDist', shapeOrOptions, ['shape', 'scale']);
    shape = _numberArg('gammaDist', 'shape', shapeOrOptions.shape);
    const scale = _numberArg('gammaDist', 'scale', shapeOrOptions.scale);
    _gammaPositiveFinite('shape', shape);
    _gammaPositiveFinite('scale', scale);
    rate = 1 / scale;
  } else {
    shape = shapeOrOptions as f64;
    shape = _numberArg('gammaDist', 'shape', shape);
    _gammaPositiveFinite('shape', shape);
    // A BigNumber or a Fraction is an object too, but it is a rate, not an options object
    // (#1360): `evaluate('gammaDist(2, 2)')` in a BigNumber scope passes one.
    if (
      typeof rateOrOptions === 'object' &&
      rateOrOptions !== null &&
      !isBigNumber(rateOrOptions) &&
      !isFraction(rateOrOptions)
    ) {
      if ('rate' in rateOrOptions && 'scale' in rateOrOptions) {
        throw new Error('gammaDist: pass rate or scale, not both');
      }
      _onlyKeys('gammaDist', rateOrOptions, ['rate', 'scale']);
      if ('rate' in rateOrOptions) {
        rate = _numberArg('gammaDist', 'rate', rateOrOptions.rate);
        _gammaPositiveFinite('rate', rate);
      } else {
        if (!('scale' in rateOrOptions)) {
          throw new Error('gammaDist: expected a positive rate, { rate } or { scale }');
        }
        const scale = _numberArg('gammaDist', 'scale', rateOrOptions.scale);
        _gammaPositiveFinite('scale', scale);
        rate = 1 / scale;
      }
    } else {
      rate = rateOrOptions as f64;
      rate = _numberArg('gammaDist', 'rate', rate);
      _gammaPositiveFinite('rate', rate);
    }
  }
  const scale = 1 / rate;
  let logNormalizer: number | undefined;
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) {
        if (shape < 1) return Infinity;
        if (shape === 1) return rate;
        return 0;
      }
      logNormalizer ??= shape * Math.log(rate) - _lgamma(shape);
      return Math.exp((shape - 1) * Math.log(x) - x * rate + logNormalizer);
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return gammaincScalar(shape, x * rate);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      // Bisection
      let lo = 0;
      let hi = shape * scale * 20;
      while (gammaincScalar(shape, hi * rate) < p) hi *= 2;
      for (let i = 0; i < 100; i++) {
        const mid = (lo + hi) / 2;
        if (gammaincScalar(shape, mid * rate) < p) lo = mid;
        else hi = mid;
        if (hi - lo < 1e-12) break;
      }
      return (lo + hi) / 2;
    },
    mean: shape * scale,
    variance: shape * scale * scale,
    sample: () => _gammaRandom(shape) * scale,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('gamma', [shape, scale], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          out[i] = _gammaRandomRng(shape, rng) * scale;
        }
        return out;
      }),
  });
}

// ======================================================================// logNormalDist
// ======================================================================
/**
 * Create a Log-Normal distribution object.
 *
 * SciPy: `scipy.stats.lognorm(s=sigma, scale=exp(mu))`.
 *
 * @param mu - Mean of the log (default 0)
 * @param sigma - Standard deviation of the log (default 1, positive)
 * @returns Distribution object
 *
 * @example
 * const d = logNormalDist(0, 1);
 * d.mean // e^0.5
 */
export function logNormalDist(mu: f64 = 0, sigma: f64 = 1): Distribution {
  _noIgnoredOptions('logNormalDist', arguments, 2);
  mu = _numberArg('logNormalDist', 'mu', mu);
  sigma = _numberArg('logNormalDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('logNormalDist', 'sigma must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x <= 0) return 0;
      const lnx = Math.log(x);
      return Math.exp(-0.5 * ((lnx - mu) / sigma) ** 2) / (x * sigma * SQRT_2PI);
    },
    cdf: (x: f64) => {
      if (x <= 0) return 0;
      return _normalCdfStd((Math.log(x) - mu) / sigma);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return Math.exp(mu + sigma * _normalQuantileStd(p));
    },
    mean: Math.exp(mu + (sigma * sigma) / 2),
    variance: (Math.exp(sigma * sigma) - 1) * Math.exp(2 * mu + sigma * sigma),
    sample: () => Math.exp(mu + sigma * _normalRandom()),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          out[i] = Math.exp(mu + sigma * normalSampleRng(rng));
        }
        return out;
      }),
  });
}

// ======================================================================// poissonDist
// ======================================================================
/**
 * Create a Poisson distribution object.
 *
 * SciPy: `scipy.stats.poisson(lambda)`.
 *
 * @param lambda - Rate parameter (positive)
 * @returns Distribution object
 *
 * @example
 * const d = poissonDist(5);
 * d.mean // 5
 */
export function poissonDist(lambda: f64): Distribution {
  _noIgnoredOptions('poissonDist', arguments, 1);
  lambda = _numberArg('poissonDist', 'lambda', lambda);
  if (lambda <= 0) throw prefixedDomainError('poissonDist', 'lambda must be positive');
  return _withSampleCount({
    pdf: (k: f64) => {
      if (!Number.isInteger(k) || k < 0) return 0;
      return Math.exp(k * Math.log(lambda) - lambda - _logFactorial(k));
    },
    cdf: (k: f64) => {
      if (k < 0) return 0;
      const kInt = Math.floor(k);
      // P(X <= k) = Q(k+1, lambda) = 1 - P(k+1, lambda)
      return 1 - gammaincScalar(kInt + 1, lambda);
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      let cumul = 0;
      for (let k = 0; k < 1000; k++) {
        cumul += Math.exp(k * Math.log(lambda) - lambda - _logFactorial(k));
        if (cumul >= p) return k;
      }
      return Infinity;
    },
    mean: lambda,
    variance: lambda,
    sample: () => {
      // Knuth's algorithm
      const L = Math.exp(-lambda);
      let k = 0;
      let p = 1;
      do {
        k++;
        p *= Math.random();
      } while (p > L);
      return k - 1;
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        const L = Math.exp(-lambda);
        for (let j = 0; j < count; j++) {
          let kk = 0;
          let pp = 1;
          do {
            kk++;
            pp *= rng();
          } while (pp > L);
          out[j] = kk - 1;
        }
        return out;
      }),
  });
}

// ======================================================================// tDist (Student's t)
// ======================================================================
/**
 * Create a Student's t-distribution object.
 *
 * SciPy: `scipy.stats.t(nu)`.
 *
 * @param nu - Degrees of freedom (positive)
 * @returns Distribution object
 *
 * @example
 * const d = tDist(10);
 * d.mean // 0
 */
export function tDist(nu: f64): Distribution {
  _noIgnoredOptions('tDist', arguments, 1);
  nu = _numberArg('tDist', 'nu', nu);
  if (nu <= 0) throw prefixedDomainError('tDist', 'nu must be positive');
  const coeff = Math.exp(_lgamma((nu + 1) / 2) - _lgamma(nu / 2)) / Math.sqrt(nu * Math.PI);
  return _withSampleCount({
    pdf: (x: f64) => {
      return coeff * Math.pow(1 + (x * x) / nu, -(nu + 1) / 2);
    },
    cdf: (x: f64) => {
      const t = nu / (nu + x * x);
      const ib = betaincClosedScalar(t, nu / 2, 0.5);
      return x >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return -Infinity;
      if (p >= 1) return Infinity;
      if (p === 0.5) return 0;
      // Bisection
      let lo = -1000;
      let hi = 1000;
      for (let i = 0; i < 100; i++) {
        const mid = (lo + hi) / 2;
        const t = nu / (nu + mid * mid);
        const ib = betaincClosedScalar(t, nu / 2, 0.5);
        const cx = mid >= 0 ? 1 - 0.5 * ib : 0.5 * ib;
        if (cx < p) lo = mid;
        else hi = mid;
        if (hi - lo < 1e-12) break;
      }
      return (lo + hi) / 2;
    },
    mean: nu > 1 ? 0 : NaN,
    variance: nu > 2 ? nu / (nu - 2) : nu > 1 ? Infinity : NaN,
    sample: () => {
      const z = _normalRandom();
      const chi = _gammaRandom(nu / 2) * 2;
      return z / Math.sqrt(chi / nu);
    },
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch('studentT', [nu], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const z = normalSampleRng(rng);
          const chi = _gammaRandomRng(nu / 2, rng) * 2;
          out[i] = z / Math.sqrt(chi / nu);
        }
        return out;
      }),
  });
}

// ======================================================================// uniformDist
// ======================================================================
/**
 * Create a Uniform distribution object.
 *
 * SciPy: `scipy.stats.uniform(loc=a, scale=b-a)`.
 *
 * @param a - Lower bound (default 0)
 * @param b - Upper bound (default 1, must be > a)
 * @returns Distribution object
 *
 * @example
 * const d = uniformDist(0, 10);
 * d.mean // 5
 */
export function uniformDist(a: f64 = 0, b: f64 = 1): Distribution {
  _noIgnoredOptions('uniformDist', arguments, 2);
  a = _numberArg('uniformDist', 'a', a);
  b = _numberArg('uniformDist', 'b', b);
  if (b <= a) throw new Error('uniformDist: b must be greater than a');
  const range = b - a;
  return _withSampleCount({
    pdf: (x: f64) => (x >= a && x <= b ? 1 / range : 0),
    cdf: (x: f64) => {
      if (x < a) return 0;
      if (x > b) return 1;
      return (x - a) / range;
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return a;
      if (p >= 1) return b;
      return a + p * range;
    },
    mean: (a + b) / 2,
    variance: (range * range) / 12,
    sample: () => a + Math.random() * range,
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          out[i] = a + rng() * range;
        }
        return out;
      }),
  });
}

// ======================================================================// weibullDist
// ======================================================================
/**
 * Create a Weibull distribution object.
 *
 * SciPy: `scipy.stats.weibull_min(k, scale=lambda)`.
 *
 * @param k - Shape parameter (positive)
 * @param lambda - Scale parameter (positive, default 1)
 * @returns Distribution object
 *
 * @example
 * const d = weibullDist(2, 1);
 * d.mean // sqrt(pi) / 2
 */
export function weibullDist(k: f64, lambda: f64 = 1): Distribution {
  _noIgnoredOptions('weibullDist', arguments, 2);
  k = _numberArg('weibullDist', 'k', k);
  lambda = _numberArg('weibullDist', 'lambda', lambda);
  if (k <= 0 || lambda <= 0)
    throw prefixedDomainError('weibullDist', 'k and lambda must be positive');
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < 0) return 0;
      if (x === 0) return k === 1 ? 1 / lambda : k < 1 ? Infinity : 0;
      return (k / lambda) * Math.pow(x / lambda, k - 1) * Math.exp(-Math.pow(x / lambda, k));
    },
    cdf: (x: f64) => {
      if (x < 0) return 0;
      return 1 - Math.exp(-Math.pow(x / lambda, k));
    },
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return 0;
      if (p >= 1) return Infinity;
      return lambda * Math.pow(-Math.log(1 - p), 1 / k);
    },
    mean: lambda * _gamma(1 + 1 / k),
    variance: lambda * lambda * (_gamma(1 + 2 / k) - _gamma(1 + 1 / k) ** 2),
    sample: () => lambda * Math.pow(-Math.log(Math.random()), 1 / k),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let i = 0; i < count; i++) {
          const u = rng();
          out[i] = lambda * Math.pow(-Math.log(u < 1e-300 ? 1e-300 : u), 1 / k);
        }
        return out;
      }),
  });
}

// ======================================================================// hypergeometricDist / negativeBinomialDist (Wave 3 — stats completeness)
// ======================================================================
/** log C(n, r) = ln(n! / (r!·(n−r)!)) via log-factorials (integer args). */
function _logChoose(n: number, r: number): f64 {
  if (r < 0 || r > n) return -Infinity;
  return _logFactorial(n) - _logFactorial(r) - _logFactorial(n - r);
}

/** Inverse-transform sampler for a discrete distribution: smallest k with cdf(k) ≥ u. */
function _discreteSample(cdf: (k: f64) => f64, rng: () => number, cap: number): f64 {
  const u = rng();
  for (let k = 0; k <= cap; k++) {
    if (cdf(k) >= u) return k;
  }
  return cap;
}

/**
 * Hypergeometric distribution — the number of successes in `draws` samples drawn
 * WITHOUT replacement from a `population` containing `successes` successes.
 * `hypergeometricDist(population, successes, draws)` matches
 * `scipy.stats.hypergeom(M=population, n=successes, N=draws)`.
 *
 * @example hypergeometricDist(50, 5, 10).pmf(1) // 0.4313371972
 */
export function hypergeometricDist(
  population: number,
  successes: number,
  draws: number
): Distribution {
  _noIgnoredOptions('hypergeometricDist', arguments, 3);
  population = _numberArg('hypergeometricDist', 'population', population);
  successes = _numberArg('hypergeometricDist', 'successes', successes);
  draws = _numberArg('hypergeometricDist', 'draws', draws);
  if (![population, successes, draws].every((v) => Number.isInteger(v) && v >= 0)) {
    throw new Error(
      'hypergeometricDist: population, successes, draws must be non-negative integers'
    );
  }
  if (successes > population || draws > population) {
    throw new Error('hypergeometricDist: successes and draws cannot exceed population');
  }
  const M = population;
  const K = successes;
  const N = draws;
  const kMin = Math.max(0, N - (M - K));
  const kMax = Math.min(K, N);
  // Exact binomials when C(M,N) fits in a double (the common case → full
  // precision); fall back to the log path for very large populations.
  const useExact = M <= 1000;
  const pmf = (k: f64): f64 => {
    if (!Number.isInteger(k) || k < kMin || k > kMax) return 0;
    return useExact
      ? (chooseScalar(K, k) * chooseScalar(M - K, N - k)) / chooseScalar(M, N)
      : Math.exp(_logChoose(K, k) + _logChoose(M - K, N - k) - _logChoose(M, N));
  };
  const cdf = (k: f64): f64 => {
    if (k < kMin) return 0;
    const kk = Math.min(Math.floor(k), kMax);
    let sum = 0;
    for (let i = kMin; i <= kk; i++) sum += pmf(i);
    return Math.min(1, sum);
  };
  const mean = (N * K) / M;
  const variance = N * (K / M) * ((M - K) / M) * ((M - N) / (M - 1));
  return _withSampleCount({
    pdf: pmf,
    cdf,
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return kMin;
      if (p >= 1) return kMax;
      for (let k = kMin; k <= kMax; k++) if (cdf(k) >= p) return k;
      return kMax;
    },
    mean,
    variance,
    sample: () => _discreteSample(cdf, Math.random, kMax),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _discreteSample(cdf, rng, kMax);
        return out;
      }),
  });
}

/**
 * Negative-binomial distribution — the number of failures before the `r`-th
 * success in i.i.d. Bernoulli(`p`) trials. `negativeBinomialDist(r, p)` matches
 * `scipy.stats.nbinom(r, p)` (integer `r`).
 *
 * @example negativeBinomialDist(5, 0.4).pmf(3) // 0.0774144
 */
export function negativeBinomialDist(r: number, p: f64): Distribution {
  _noIgnoredOptions('negativeBinomialDist', arguments, 2);
  r = _numberArg('negativeBinomialDist', 'r', r);
  p = _numberArg('negativeBinomialDist', 'p', p);
  if (!Number.isInteger(r) || r < 1)
    throw new Error('negativeBinomialDist: r must be a positive integer');
  if (p <= 0 || p > 1) throw prefixedDomainError('negativeBinomialDist', 'p must be in (0, 1]');
  const pmf = (k: f64): f64 => {
    if (!Number.isInteger(k) || k < 0) return 0;
    return Math.exp(_logChoose(k + r - 1, k) + r * Math.log(p) + k * Math.log(1 - p));
  };
  // P(X ≤ k) = I_p(r, k+1) — regularized incomplete beta (matches scipy nbinom.cdf).
  const cdf = (k: f64): f64 => {
    if (k < 0) return 0;
    return Math.min(1, betaincClosedScalar(p, r, Math.floor(k) + 1));
  };
  const mean = (r * (1 - p)) / p;
  const variance = (r * (1 - p)) / (p * p);
  return _withSampleCount({
    pdf: pmf,
    cdf,
    quantile: (prob: f64) => {
      if (prob !== prob) return NaN;
      if (prob <= 0) return 0;
      if (prob >= 1) return Infinity;
      let cumul = 0;
      for (let k = 0; k < 100000; k++) {
        cumul += pmf(k);
        if (cumul >= prob) return k;
      }
      return Infinity;
    },
    mean,
    variance,
    sample: () =>
      _discreteSample(cdf, Math.random, Math.ceil(mean + 20 * Math.sqrt(variance) + 20)),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        const cap = Math.ceil(mean + 20 * Math.sqrt(variance) + 20);
        for (let j = 0; j < count; j++) out[j] = _discreteSample(cdf, rng, cap);
        return out;
      }),
  });
}

// ======================================================================// Wave F — common distributions: Pareto, Rayleigh, triangular, discrete-uniform,
// Gumbel, inverse-Gaussian (Wald), and multivariate normal (stats gap-closure)
// ======================================================================
const EULER_GAMMA = 0.5772156649015329;

/** Inverse-transform continuous sampler using a distribution's quantile. */
function _contSample(quantile: (p: f64) => f64, rng: () => number): f64 {
  return quantile(rng());
}

/**
 * Pareto distribution (shape `b` > 0, scale `xm` > 0) — `scipy.stats.pareto(b, scale=xm)`.
 * @example paretoDist(3, 2).cdf(4) // 0.875
 */
export function paretoDist(b: number, xm: number): Distribution {
  _noIgnoredOptions('paretoDist', arguments, 2);
  b = _numberArg('paretoDist', 'b', b);
  xm = _numberArg('paretoDist', 'xm', xm);
  if (b <= 0 || xm <= 0)
    throw prefixedDomainError('paretoDist', 'shape b and scale xm must be positive');
  const quantile = (p: f64): f64 => (p <= 0 ? xm : p >= 1 ? Infinity : xm / Math.pow(1 - p, 1 / b));
  return _withSampleCount({
    pdf: (x: f64) => (x < xm ? 0 : (b * Math.pow(xm, b)) / Math.pow(x, b + 1)),
    cdf: (x: f64) => (x < xm ? 0 : 1 - Math.pow(xm / x, b)),
    quantile,
    mean: b > 1 ? (b * xm) / (b - 1) : Infinity,
    variance: b > 2 ? (xm * xm * b) / ((b - 1) * (b - 1) * (b - 2)) : Infinity,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}

/**
 * Rayleigh distribution (scale `sigma` > 0) — `scipy.stats.rayleigh(scale=sigma)`.
 * @example rayleighDist(2).mean // 2.5066282746
 */
export function rayleighDist(sigma: number): Distribution {
  _noIgnoredOptions('rayleighDist', arguments, 1);
  sigma = _numberArg('rayleighDist', 'sigma', sigma);
  if (sigma <= 0) throw prefixedDomainError('rayleighDist', 'sigma must be positive');
  const s2 = sigma * sigma;
  const quantile = (p: f64): f64 =>
    p <= 0 ? 0 : p >= 1 ? Infinity : sigma * Math.sqrt(-2 * Math.log(1 - p));
  return _withSampleCount({
    pdf: (x: f64) => (x < 0 ? 0 : (x / s2) * Math.exp(-(x * x) / (2 * s2))),
    cdf: (x: f64) => (x < 0 ? 0 : 1 - Math.exp(-(x * x) / (2 * s2))),
    quantile,
    mean: sigma * Math.sqrt(Math.PI / 2),
    variance: ((4 - Math.PI) / 2) * s2,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}

/**
 * Triangular distribution on `[a, b]` with mode `c` — matches
 * `scipy.stats.triang((c-a)/(b-a), loc=a, scale=b-a)`.
 * @example triangularDist(0, 4, 6).mean // 3.3333333333
 */
export function triangularDist(a: number, c: number, b: number): Distribution {
  _noIgnoredOptions('triangularDist', arguments, 3);
  a = _numberArg('triangularDist', 'a', a);
  c = _numberArg('triangularDist', 'c', c);
  b = _numberArg('triangularDist', 'b', b);
  if (!(a <= c && c <= b && a < b))
    throw new Error('triangularDist: require a <= mode <= b, a < b');
  const quantile = (p: f64): f64 => {
    if (p !== p) return NaN;
    if (p <= 0) return a;
    if (p >= 1) return b;
    const fc = (c - a) / (b - a);
    return p < fc
      ? a + Math.sqrt(p * (b - a) * (c - a))
      : b - Math.sqrt((1 - p) * (b - a) * (b - c));
  };
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x < a || x > b) return 0;
      if (x < c) return (2 * (x - a)) / ((b - a) * (c - a));
      if (x > c) return (2 * (b - x)) / ((b - a) * (b - c));
      return 2 / (b - a);
    },
    cdf: (x: f64) => {
      if (x <= a) return 0;
      if (x >= b) return 1;
      return x < c
        ? ((x - a) * (x - a)) / ((b - a) * (c - a))
        : 1 - ((b - x) * (b - x)) / ((b - a) * (b - c));
    },
    quantile,
    mean: (a + c + b) / 3,
    variance: (a * a + c * c + b * b - a * c - a * b - c * b) / 18,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}

/**
 * Discrete uniform distribution on the integers `lo..hi` (inclusive) — matches
 * `scipy.stats.randint(lo, hi+1)`.
 * @example discreteUniformDist(1, 6).pmf(3) // 0.1666666667
 */
export function discreteUniformDist(lo: number, hi: number): Distribution {
  _noIgnoredOptions('discreteUniformDist', arguments, 2);
  lo = _numberArg('discreteUniformDist', 'lo', lo);
  hi = _numberArg('discreteUniformDist', 'hi', hi);
  if (!Number.isInteger(lo) || !Number.isInteger(hi) || hi < lo) {
    throw new Error('discreteUniformDist: require integer lo <= hi');
  }
  const k = hi - lo + 1;
  const cdf = (x: f64): f64 => {
    if (x < lo) return 0;
    if (x >= hi) return 1;
    return (Math.floor(x) - lo + 1) / k;
  };
  return _withSampleCount({
    pdf: (x: f64) => (Number.isInteger(x) && x >= lo && x <= hi ? 1 / k : 0),
    cdf,
    quantile: (p: f64) => {
      if (p !== p) return NaN;
      if (p <= 0) return lo;
      if (p >= 1) return hi;
      return Math.min(hi, lo + Math.ceil(p * k) - 1);
    },
    mean: (lo + hi) / 2,
    variance: (k * k - 1) / 12,
    sample: () => lo + Math.floor(Math.random() * k),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = lo + Math.floor(rng() * k);
        return out;
      }),
  });
}

/**
 * Gumbel (right / maximum) distribution (location `mu`, scale `beta` > 0) —
 * `scipy.stats.gumbel_r(loc=mu, scale=beta)`.
 * @example gumbelDist(1, 2).cdf(3) // 0.6922006276
 */
export function gumbelDist(mu: number, beta: number): Distribution {
  _noIgnoredOptions('gumbelDist', arguments, 2);
  mu = _numberArg('gumbelDist', 'mu', mu);
  beta = _numberArg('gumbelDist', 'beta', beta);
  if (beta <= 0) throw prefixedDomainError('gumbelDist', 'scale beta must be positive');
  const quantile = (p: f64): f64 =>
    p <= 0 ? -Infinity : p >= 1 ? Infinity : mu - beta * Math.log(-Math.log(p));
  return _withSampleCount({
    pdf: (x: f64) => {
      const z = (x - mu) / beta;
      return (1 / beta) * Math.exp(-(z + Math.exp(-z)));
    },
    cdf: (x: f64) => Math.exp(-Math.exp(-(x - mu) / beta)),
    quantile,
    mean: mu + beta * EULER_GAMMA,
    variance: ((Math.PI * Math.PI) / 6) * beta * beta,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}

/**
 * Inverse-Gaussian (Wald) distribution — mean `mu` > 0, shape `lambda` > 0.
 * SciPy: `scipy.stats.invgauss(mu/lambda, scale=lambda)`. The SciPy mean is `mu_scipy * scale`;
 * here `mu` is the actual mean directly.
 * @example invGaussDist(1, 1).pdf(1) // 0.3989422804
 */
export function invGaussDist(mu: number, lambda: number): Distribution {
  _noIgnoredOptions('invGaussDist', arguments, 2);
  mu = _numberArg('invGaussDist', 'mu', mu);
  lambda = _numberArg('invGaussDist', 'lambda', lambda);
  if (mu <= 0 || lambda <= 0)
    throw prefixedDomainError('invGaussDist', 'mu and lambda must be positive');
  const quantile = (p: f64): f64 => {
    if (p !== p) return NaN;
    // No closed form — bisection on the (monotone) CDF.
    if (p <= 0) return 0;
    if (p >= 1) return Infinity;
    let lo = 1e-9;
    let hi = mu * 100;
    for (let it = 0; it < 200; it++) {
      const mid = (lo + hi) / 2;
      if (cdf(mid) < p) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const cdf = (x: f64): f64 => {
    if (x <= 0) return 0;
    const a = Math.sqrt(lambda / x) * (x / mu - 1);
    const b = -Math.sqrt(lambda / x) * (x / mu + 1);
    return _normalCdfStd(a) + Math.exp((2 * lambda) / mu) * _normalCdfStd(b);
  };
  return _withSampleCount({
    pdf: (x: f64) => {
      if (x <= 0) return 0;
      return (
        Math.sqrt(lambda / (2 * Math.PI * x * x * x)) *
        Math.exp((-lambda * (x - mu) * (x - mu)) / (2 * mu * mu * x))
      );
    },
    cdf,
    quantile,
    mean: mu,
    variance: (mu * mu * mu) / lambda,
    sample: () => _contSample(quantile, Math.random),
    sampleN: (n: number, opts?: SampleNOptions) =>
      _sampleNDispatch(null, [], n, opts, (count, rng) => {
        const out = new Float64Array(count);
        for (let j = 0; j < count; j++) out[j] = _contSample(quantile, rng);
        return out;
      }),
  });
}

/**
 * Lower-triangular Cholesky factor L (Σ = LLᵀ) of a symmetric positive-definite
 * matrix. Module-private: the public `cholesky` (`typed/matrix-ops.ts`) is a
 * different, independently-checked implementation (adds an explicit symmetry
 * check) — other consumers needing Σ = LLᵀ should import that one, not this.
 */
function _cholesky(m: number[][]): number[][] {
  const n = m.length;
  const L = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      if (i === j) {
        if (s <= 0) throw new Error('multivariateNormal: covariance is not positive-definite');
        L[i][j] = Math.sqrt(s);
      } else {
        L[i][j] = s / L[j][j];
      }
    }
  }
  return L;
}

/** A multivariate distribution exposing a density function. */
export interface MultivariateDistribution {
  pdf: (x: number[]) => f64;
  mean: number[];
  cov: number[][];
}

/**
 * Multivariate normal distribution with the given `mean` vector and `cov`
 * covariance matrix. Density via a Cholesky factorization (stable log-det +
 * triangular solve). Matches `scipy.stats.multivariate_normal(mean, cov).pdf`.
 *
 * @example multivariateNormal([0, 0], [[1, 0.5],[0.5, 2]]).pdf([0, 0]) // 0.1203098284
 */
export function multivariateNormal(
  mean: number[],
  covInput: NativeMatrixInput<number[][]>
): MultivariateDistribution {
  let cov: number[][] = nativeMatrixRows(covInput);
  _noIgnoredOptions('multivariateNormal', arguments, 2);
  const k = mean.length;
  if (cov.length !== k || cov.some((row) => row.length !== k)) {
    throw new Error('multivariateNormal: cov must be a k×k matrix matching mean');
  }
  // Each entry is stored as the number that it reads as (#1384): a numeric string was stored as
  // it was, and `+` on it joins strings.
  mean = Array.from(mean, (v, i) => _numberArg('multivariateNormal', `mean[${i}]`, v));
  cov = cov.map((row, i) =>
    Array.from(row, (v, j) => _numberArg('multivariateNormal', `cov[${i}][${j}]`, v))
  );
  const L = _cholesky(cov);
  let logDet = 0;
  for (let i = 0; i < k; i++) logDet += 2 * Math.log(L[i][i]);
  return {
    mean,
    cov,
    pdf: (x: number[]): f64 => {
      if (x.length !== k) throw new Error('multivariateNormal.pdf: x must have length k');
      // Solve L z = (x − mean); quadratic form = zᵀz.
      const z = new Array<number>(k).fill(0);
      for (let i = 0; i < k; i++) {
        let s = x[i] - mean[i];
        for (let j = 0; j < i; j++) s -= L[i][j] * z[j];
        z[i] = s / L[i][i];
      }
      let quad = 0;
      for (let i = 0; i < k; i++) quad += z[i] * z[i];
      return Math.exp(-0.5 * (k * Math.log(2 * Math.PI) + logDet + quad));
    },
  };
}
