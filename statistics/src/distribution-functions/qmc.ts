/**
 * Quasi-Monte Carlo (QMC) sampling engines matching `scipy.stats.qmc` (SciPy 1.18.1).
 *
 * Provides the base class {@link QMCEngine} and six concrete engines:
 * - {@link Halton}: prime-base Van der Corput sequence with optional Owen (2017) digit scrambling.
 * - {@link Sobol}: Gray-code Sobol' sequence with embedded Joe & Kuo (2008/2010) direction numbers
 *   up to 256 dimensions and optional linear matrix scrambling + digital shift.
 * - {@link LatinHypercube}: stratified Latin Hypercube Sampling (strength 1 classic/centered and
 *   strength 2 orthogonal-array LHS via Bose construction).
 * - {@link PoissonDisk}: Bridson's blue-noise Poisson disk sampler in `[lBounds, uBounds]` with
 *   volume or surface hypersphere candidate generation and `fillSpace()`.
 * - {@link MultivariateNormalQMC}: QMC sampling from `N(mean, cov)` via inverse normal CDF or
 *   Box-Muller and Cholesky / symmetric-eigen covariance factorization.
 * - {@link MultinomialQMC}: QMC sampling from a multinomial distribution using a 1-D QMC engine.
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { cholesky } from '@danielsimonjr/mathts-matrix/internal';
import { eig } from '@danielsimonjr/mathts-matrix';
import { _normalQuantileStd } from '../families/scalars.js';
import {
  firstNPrimes,
  optimizeLloyd,
  optimizeRandomCD,
  scale,
  validateBounds,
  validateMatrix2D,
} from './qmc-discrepancy.js';
import {
  SOBOL_MAX_DIM,
  SOBOL_POLYS,
  SOBOL_VINIT_FLAT,
  SOBOL_VINIT_OFFSETS,
} from './qmc-sobol-data.js';

/** Seed accepted by QMC engines: finite integer/number, string, or `null` for non-deterministic seeding. */
export type QMCSeed = number | string | null;

/** Optional post-sampling point-set optimization strategy matching SciPy `optimization`. */
export type QMCOptimization = 'random-cd' | 'lloyd' | null;

/** Base options shared by {@link QMCEngine} subclasses. */
export interface QMCEngineOptions {
  /** Post-sampling point-set optimization (`'random-cd'`, `'lloyd'`, or `null`). Defaults to `null`. */
  optimization?: QMCOptimization;
  /** Deterministic seed for reproducible scrambled / stochastic sampling. */
  seed?: QMCSeed;
}

/** Options for {@link QMCEngine.integers}. */
export interface QMCIntegersOptions {
  /**
   * Exclusive upper bound(s) (or inclusive when `endpoint: true`).
   * If omitted, `lBounds` is treated as the upper bound and `0` as the lower bound.
   */
  uBounds?: number | readonly number[];
  /** Number of integer samples to draw (default `1`). */
  n?: number;
  /** When `true`, draw from `[lBounds, uBounds]` inclusive instead of `[lBounds, uBounds)`. Defaults to `false`. */
  endpoint?: boolean;
}

/** Options for {@link Halton}. */
export interface HaltonOptions extends QMCEngineOptions {
  /**
   * When `true` (default, matching `scipy.stats.qmc.Halton`), apply Owen (2017) random digit
   * permutations per base. When `false`, produce the deterministic standard Halton sequence.
   */
  scramble?: boolean;
}

/** Options for {@link Sobol}. */
export interface SobolOptions extends QMCEngineOptions {
  /**
   * When `true` (default, matching `scipy.stats.qmc.Sobol`), apply linear matrix scrambling (LMS)
   * plus a random digital shift. When `false`, produce the deterministic Gray-code Sobol' sequence.
   */
  scramble?: boolean;
  /** Number of generator bits in `[1, 64]` (default `30`, matching `scipy.stats.qmc.Sobol`). */
  bits?: number;
}

/** Options for {@link LatinHypercube}. */
export interface LatinHypercubeOptions extends QMCEngineOptions {
  /**
   * When `true` (default), draw a random point inside each stratum.
   * When `false`, place points at the center of each stratum (`(k + 0.5) / n`).
   */
  scramble?: boolean;
  /**
   * Strength of the design: `1` (default, standard LHS) or `2` (orthogonal-array LHS requiring
   * `n = p^2` for prime `p` with `d <= p + 1`).
   */
  strength?: 1 | 2;
}

/** Candidate hypersphere sampling strategy for {@link PoissonDisk}. */
export type PoissonDiskHypersphere = 'volume' | 'surface';

/** Options for {@link PoissonDisk}. */
export interface PoissonDiskOptions extends QMCEngineOptions {
  /** Minimum Euclidean distance between any two generated points (default `0.05`). */
  radius?: number;
  /** Candidate sampling geometry around each active point: `'volume'` (default) or `'surface'`. */
  hypersphere?: PoissonDiskHypersphere;
  /** Number of candidate points tested per active point before deactivation (default `30`). */
  ncandidates?: number;
  /** Lower domain bounds (scalar or length-`d` array; default `0`). */
  lBounds?: number | readonly number[];
  /** Upper domain bounds (scalar or length-`d` array; default `1`). */
  uBounds?: number | readonly number[];
}

/** Options for {@link MultivariateNormalQMC} when `mean` is passed as the first argument. */
export interface MultivariateNormalQMCOptions {
  /** Symmetric positive-semidefinite covariance matrix of shape `(d, d)`. Defaults to identity. */
  cov?: readonly (readonly number[])[];
  /**
   * Upper-triangular (or general) root factor `R` of shape `(d, d)` satisfying `R^T R = cov`
   * (matching `scipy.stats.qmc.MultivariateNormalQMC`, where `cov_root = cholesky(cov).T`).
   */
  covRoot?: readonly (readonly number[])[];
  /**
   * When `true` (default), transform uniform QMC samples using the inverse standard normal CDF.
   * When `false`, use the Box-Muller transform (requiring an even-dimensional engine).
   */
  invTransform?: boolean;
  /** Underlying QMC engine (defaults to scrambled 30-bit {@link Sobol}). */
  engine?: QMCEngine;
  /** Seed used when constructing the default {@link Sobol} engine. */
  seed?: QMCSeed;
}

/** Single-object configuration for {@link MultivariateNormalQMC}. */
export interface MultivariateNormalQMCConfig extends MultivariateNormalQMCOptions {
  /** Mean vector of length `d`. */
  mean: readonly number[];
}

/** Options for {@link MultinomialQMC} when `pvals` and `nTrials` are passed positionally. */
export interface MultinomialQMCOptions {
  /** Underlying 1-D QMC engine (defaults to scrambled 30-bit 1-D {@link Sobol}). */
  engine?: QMCEngine;
  /** Seed used when constructing the default {@link Sobol} engine. */
  seed?: QMCSeed;
}

/** Single-object configuration for {@link MultinomialQMC}. */
export interface MultinomialQMCConfig extends MultinomialQMCOptions {
  /** Non-negative category probabilities summing to `1`. */
  pvals: readonly number[];
  /** Non-negative integer number of trials per multinomial draw. */
  nTrials: number;
}

// ---------------------------------------------------------------------------
// Validation & shared helpers
// ---------------------------------------------------------------------------

function validateDimension(d: number, fn: string): void {
  if (typeof d !== 'number') {
    throw new TypeError(`${fn}: d must be a positive integer`);
  }
  if (!Number.isInteger(d) || d < 1) {
    throw new RangeError(`${fn}: d must be a positive integer (got ${d})`);
  }
}

function validateCount(n: number, fn: string): void {
  if (typeof n !== 'number') {
    throw new TypeError(`${fn}: n must be a non-negative integer`);
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`${fn}: n must be a non-negative integer (got ${n})`);
  }
}

function validateSeed(seed: QMCSeed | undefined, fn: string): number | string {
  if (seed === undefined || seed === null) {
    return (Math.random() * 0x100000000) | 0;
  }
  if (typeof seed === 'number') {
    if (!Number.isFinite(seed)) {
      throw new RangeError(`${fn}: seed must be finite (got ${seed})`);
    }
    return seed;
  }
  if (typeof seed === 'string') {
    return seed;
  }
  throw new TypeError(`${fn}: seed must be a finite number, string, or null`);
}

function validateOptimization(
  optimization: QMCOptimization | undefined,
  fn: string
): QMCOptimization {
  if (optimization === undefined || optimization === null) return null;
  if (optimization === 'random-cd' || optimization === 'lloyd') return optimization;
  throw new RangeError(
    `${fn}: optimization must be 'random-cd', 'lloyd', or null (got ${JSON.stringify(optimization)})`
  );
}

function validateIntegerBoundArg(
  bound: number | readonly number[],
  d: number,
  label: string,
  fn: string
): number[] {
  if (typeof bound === 'number') {
    if (!Number.isSafeInteger(bound)) {
      throw new RangeError(`${fn}: ${label} must contain safe integers (got ${bound})`);
    }
    return new Array<number>(d).fill(bound);
  }
  if (!Array.isArray(bound)) {
    throw new TypeError(`${fn}: ${label} must be an integer or an array of integers`);
  }
  if (bound.length === 1) {
    const v = bound[0];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${label}[0] must be an integer`);
    }
    if (!Number.isSafeInteger(v)) {
      throw new RangeError(`${fn}: ${label}[0] must be a safe integer (got ${v})`);
    }
    return new Array<number>(d).fill(v);
  }
  if (bound.length !== d) {
    throw new RangeError(`${fn}: ${label} length ${bound.length} does not match dimension ${d}`);
  }
  const out = new Array<number>(d);
  for (let j = 0; j < d; j++) {
    const v = bound[j];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${label}[${j}] must be an integer`);
    }
    if (!Number.isSafeInteger(v)) {
      throw new RangeError(`${fn}: ${label}[${j}] must be a safe integer (got ${v})`);
    }
    out[j] = v;
  }
  return out;
}

function shuffleInPlace(arr: number[], rng: SeededRng): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function isPrimeInteger(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const limit = Math.floor(Math.sqrt(n));
  for (let k = 3; k <= limit; k += 2) {
    if (n % k === 0) return false;
  }
  return true;
}

function countTrailingZerosBigInt(x: bigint): number {
  let tz = 0;
  let v = x;
  while ((v & 1n) === 0n) {
    v >>= 1n;
    tz += 1;
  }
  return tz;
}

function countTrailingZeros32(x: number): number {
  return 31 - Math.clz32(x & -x);
}

function popcountParity32(x: number): number {
  let v = x >>> 0;
  v ^= v >>> 16;
  v ^= v >>> 8;
  v ^= v >>> 4;
  v ^= v >>> 2;
  v ^= v >>> 1;
  return v & 1;
}

function popcountParityBigInt(x: bigint): number {
  let p = 0;
  let v = x;
  while (v !== 0n) {
    v &= v - 1n;
    p ^= 1;
  }
  return p;
}

// ---------------------------------------------------------------------------
// QMCEngine base class
// ---------------------------------------------------------------------------

/**
 * Abstract base class for Quasi-Monte Carlo sampling engines.
 *
 * Mirrors `scipy.stats.qmc.QMCEngine` (SciPy 1.18.1), managing dimensionality `d`,
 * sample counter `numGenerated`, reproducible seeded PRNG state, optional post-sampling
 * optimization (`'random-cd'` / `'lloyd'`), integer scaling, `reset()`, and `fastForward()`.
 */
export abstract class QMCEngine {
  /** Dimensionality of generated points. */
  readonly d: number;
  /** Active optimization strategy (`'random-cd'`, `'lloyd'`, or `null`). */
  protected readonly _optimization: QMCOptimization;
  /** Initial seed captured on construction so {@link reset} reproduces the same stream. */
  protected readonly _initialSeed: number | string;
  /** Seeded PRNG stream used for scrambling and stochastic steps. */
  protected _rng: SeededRng;
  /** Total number of points generated (or skipped via {@link fastForward}) since creation / reset. */
  protected _numGenerated = 0;

  /**
   * Construct a QMC engine for `d`-dimensional sampling.
   *
   * @param d - Positive integer dimension.
   * @param options - Optional `{ optimization, seed }`.
   * @throws TypeError if `d` or `options.seed` has an invalid type.
   * @throws RangeError if `d < 1`, non-integer, or `options.optimization` is invalid.
   */
  constructor(d: number, options?: QMCEngineOptions) {
    validateDimension(d, new.target.name);
    this.d = d;
    this._optimization = validateOptimization(options?.optimization, new.target.name);
    this._initialSeed = validateSeed(options?.seed, new.target.name);
    this._rng = createSeededRng(this._initialSeed);
  }

  /** Total number of points generated or skipped since creation or last {@link reset}. */
  get numGenerated(): number {
    return this._numGenerated;
  }

  /**
   * Draw `n` points in `[0, 1)^d` (or in the engine's target domain for distribution engines).
   *
   * @param n - Non-negative integer number of samples to draw (default `1`).
   * @returns Array of `n` (or up to `n` for {@link PoissonDisk}) length-`d` point arrays.
   * @throws TypeError if `n` is not a number.
   * @throws RangeError if `n` is negative or not an integer.
   */
  random(n = 1): number[][] {
    validateCount(n, `${this.constructor.name}.random`);
    if (n === 0) return [];
    let sample = this._random(n);
    if (this._optimization !== null && sample.length > 1) {
      sample = this._applyOptimization(sample);
    }
    this._numGenerated += sample.length;
    return sample;
  }

  /**
   * Draw `n` integer samples from `[lBounds, uBounds)` (or `[lBounds, uBounds]` if `endpoint: true`).
   *
   * Matches `scipy.stats.qmc.QMCEngine.integers`: when `options.uBounds` is omitted,
   * `lBounds` serves as the upper bound and `0` is used as the lower bound.
   *
   * @param lBounds - Lower integer bound(s), or upper bound(s) if `options.uBounds` is omitted.
   * @param options - Optional `{ uBounds, n, endpoint }`.
   * @returns 2-D array of shape `(n, d)` containing integer values.
   * @throws TypeError if bounds or options have invalid types.
   * @throws RangeError if bounds are non-integers, mismatched in length, or `lBounds >= uBounds`.
   */
  integers(lBounds: number | readonly number[], options?: QMCIntegersOptions): number[][] {
    const fn = `${this.constructor.name}.integers`;
    const n = options?.n ?? 1;
    validateCount(n, fn);
    const endpoint = options?.endpoint ?? false;
    if (typeof endpoint !== 'boolean') {
      throw new TypeError(`${fn}: endpoint must be a boolean`);
    }

    const rawLower = options?.uBounds === undefined ? 0 : lBounds;
    const rawUpper = options?.uBounds === undefined ? lBounds : options.uBounds;
    const lower = validateIntegerBoundArg(rawLower, this.d, 'lBounds', fn);
    const upper = validateIntegerBoundArg(rawUpper, this.d, 'uBounds', fn);
    if (endpoint) {
      for (let j = 0; j < this.d; j++) upper[j] += 1;
    }
    validateBounds(lower, upper, this.d, fn);

    if (n === 0) return [];
    const sample = this.random(n);
    const scaled = scale(sample, lower, upper);
    for (let i = 0; i < scaled.length; i++) {
      const row = scaled[i];
      for (let j = 0; j < this.d; j++) {
        const floored = Math.floor(row[j]);
        row[j] = floored >= upper[j] ? upper[j] - 1 : floored;
      }
    }
    return scaled;
  }

  /**
   * Reset the engine back to its initial state (`numGenerated = 0`, initial PRNG stream).
   *
   * @returns `this` for chaining.
   */
  reset(): this {
    this._rng = createSeededRng(this._initialSeed);
    this._numGenerated = 0;
    return this;
  }

  /**
   * Advance the sequence by `n` points without returning them.
   *
   * @param n - Non-negative integer number of points to skip.
   * @returns `this` for chaining.
   * @throws TypeError if `n` is not a number.
   * @throws RangeError if `n` is negative or not an integer.
   */
  fastForward(n: number): this {
    validateCount(n, `${this.constructor.name}.fastForward`);
    if (n > 0) {
      this.random(n);
    }
    return this;
  }

  /** Subclass hook that produces `n` raw points before optional post-optimization. */
  protected abstract _random(n: number): number[][];

  /** Apply configured post-sampling optimization in `[0, 1)^d`. */
  protected _applyOptimization(sample: number[][]): number[][] {
    if (this._optimization === 'random-cd') {
      return optimizeRandomCD(sample, this._rng);
    }
    if (this._optimization === 'lloyd') {
      return optimizeLloyd(sample);
    }
    return sample;
  }
}

// ---------------------------------------------------------------------------
// Halton sequence engine
// ---------------------------------------------------------------------------

/**
 * Halton low-discrepancy sequence engine in `[0, 1)^d`.
 *
 * Uses the first `d` prime numbers as bases for independent Van der Corput radical-inverse
 * sequences. Matches `scipy.stats.qmc.Halton` (SciPy 1.18.1):
 * - `scramble: false` produces the exact unscrambled Halton sequence (first point `[0, ..., 0]`).
 * - `scramble: true` (default) applies Owen (2017) random digit permutations per base.
 *
 * @example
 * ```ts
 * import { Halton } from '@danielsimonjr/mathts-statistics';
 *
 * const h = new Halton(2, { scramble: false });
 * h.random(3); // [[0, 0], [0.5, 1/3], [0.25, 2/3]]
 * ```
 */
export class Halton extends QMCEngine {
  /** Whether Owen (2017) digit scrambling is enabled. */
  readonly scramble: boolean;
  /** Prime base per dimension (`firstNPrimes(d)`). */
  readonly bases: readonly number[];
  /** Per-dimension digit permutation tables when `scramble` is `true`. */
  private readonly _permutations: readonly (readonly (readonly number[])[])[] | null;

  /**
   * Create a `d`-dimensional Halton sequence engine.
   *
   * @param d - Positive integer dimension.
   * @param options - Optional `{ scramble?: boolean, optimization?: QMCOptimization, seed?: QMCSeed }`.
   */
  constructor(d: number, options?: HaltonOptions) {
    super(d, options);
    const scramble = options?.scramble ?? true;
    if (typeof scramble !== 'boolean') {
      throw new TypeError('Halton: scramble must be a boolean');
    }
    this.scramble = scramble;
    this.bases = firstNPrimes(d);

    if (scramble) {
      const scrambleRng = this._rng.fork('halton-scramble');
      const perms: number[][][] = new Array(d);
      for (let j = 0; j < d; j++) {
        const base = this.bases[j];
        // Owen (2017) Algorithm 1: count satisfies 1 - base^-count < 1 in IEEE-754 float64.
        const count = Math.ceil(54 / Math.log2(base)) - 1;
        const dimPerms: number[][] = new Array(count);
        for (let r = 0; r < count; r++) {
          const p = new Array<number>(base);
          for (let digit = 0; digit < base; digit++) p[digit] = digit;
          shuffleInPlace(p, scrambleRng);
          dimPerms[r] = p;
        }
        perms[j] = dimPerms;
      }
      this._permutations = perms;
    } else {
      this._permutations = null;
    }
  }

  /** Advance the Halton index by `n` in O(1) time. */
  override fastForward(n: number): this {
    validateCount(n, 'Halton.fastForward');
    this._numGenerated += n;
    return this;
  }

  protected _random(n: number): number[][] {
    const d = this.d;
    const start = this._numGenerated;
    const out: number[][] = new Array(n);

    if (!this.scramble || this._permutations === null) {
      for (let i = 0; i < n; i++) {
        const row = new Array<number>(d);
        const k = start + i;
        for (let j = 0; j < d; j++) {
          const base = this.bases[j];
          let idx = k;
          let val = 0;
          let f = 1 / base;
          while (idx > 0) {
            const rem = idx % base;
            val += rem * f;
            idx = (idx - rem) / base;
            f /= base;
          }
          row[j] = val;
        }
        out[i] = row;
      }
      return out;
    }

    const perms = this._permutations;
    for (let i = 0; i < n; i++) {
      const row = new Array<number>(d);
      const k = start + i;
      for (let j = 0; j < d; j++) {
        const base = this.bases[j];
        const dimPerms = perms[j];
        const count = dimPerms.length;
        const digits = new Int32Array(count);
        let idx = k;
        for (let r = 0; r < count && idx > 0; r++) {
          const rem = idx % base;
          digits[r] = rem;
          idx = (idx - rem) / base;
        }
        // Horner evaluation from least-significant fraction digit guarantees val in [0, 1).
        let val = 0;
        for (let r = count - 1; r >= 0; r--) {
          val = (val + dimPerms[r][digits[r]]) / base;
        }
        row[j] = val;
      }
      out[i] = row;
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Sobol' sequence engine (Joe & Kuo 2008/2010 direction numbers)
// ---------------------------------------------------------------------------

/**
 * Sobol' low-discrepancy sequence engine in `[0, 1)^d` using Gray-code ordering and
 * Joe & Kuo (2008/2010) direction numbers (`new-joe-kuo-6.21201`) up to `d = 256`.
 *
 * Matches `scipy.stats.qmc.Sobol` (SciPy 1.18.1):
 * - `scramble: false` reproduces SciPy's unscrambled Sobol' points to full float64 precision.
 * - `scramble: true` (default) applies Matousek linear matrix scrambling (LMS) + digital shift.
 * - `bits` defaults to `30` (supports `1 <= bits <= 64`).
 * - {@link randomBase2} draws `2^m` balanced points and validates that `numGenerated + 2^m` is a power of 2.
 *
 * @example
 * ```ts
 * import { Sobol } from '@danielsimonjr/mathts-statistics';
 *
 * const s = new Sobol(2, { scramble: false });
 * s.randomBase2(2); // [[0, 0], [0.5, 0.5], [0.75, 0.25], [0.25, 0.75]]
 * ```
 */
export class Sobol extends QMCEngine {
  /** Maximum supported dimensionality (`256`, backed by embedded Joe & Kuo direction numbers). */
  static readonly MAX_DIM = SOBOL_MAX_DIM;

  /** Whether LMS + digital shift scrambling is enabled. */
  readonly scramble: boolean;
  /** Bit depth of the generator (default `30`, in `[1, 64]`). */
  readonly bits: number;
  /** Maximum total number of distinct points (`2^bits`, stored as bigint for `bits > 53`). */
  private readonly _maxN: bigint;
  /** Scaling constant `2^-bits`. */
  private readonly _scale: number;
  /** Fast 32-bit direction numbers (`d * bits`) when `bits <= 32`. */
  private readonly _sv32: Uint32Array | null;
  /** Fast 32-bit digital shift (`d`) when `bits <= 32`. */
  private readonly _shift32: Uint32Array | null;
  /** Current 32-bit Gray-code state (`d`) when `bits <= 32`. */
  private readonly _quasi32: Uint32Array | null;
  /** 64-bit direction numbers (`d * bits`) when `33 <= bits <= 64`. */
  private readonly _sv64: BigUint64Array | null;
  /** 64-bit digital shift (`d`) when `33 <= bits <= 64`. */
  private readonly _shift64: BigUint64Array | null;
  /** Current 64-bit Gray-code state (`d`) when `33 <= bits <= 64`. */
  private readonly _quasi64: BigUint64Array | null;

  /**
   * Create a `d`-dimensional Sobol' sequence engine.
   *
   * @param d - Positive integer dimension (`1 <= d <= 256`).
   * @param options - Optional `{ scramble?: boolean, bits?: number, optimization?: QMCOptimization, seed?: QMCSeed }`.
   * @throws RangeError if `d > Sobol.MAX_DIM` or `bits` is not an integer in `[1, 64]`.
   */
  constructor(d: number, options?: SobolOptions) {
    super(d, options);
    if (d > Sobol.MAX_DIM) {
      throw new RangeError(
        `Sobol: maximum supported dimensionality is ${Sobol.MAX_DIM} (got ${d})`
      );
    }
    const scramble = options?.scramble ?? true;
    if (typeof scramble !== 'boolean') {
      throw new TypeError('Sobol: scramble must be a boolean');
    }
    const bits = options?.bits ?? 30;
    if (typeof bits !== 'number') {
      throw new TypeError('Sobol: bits must be an integer');
    }
    if (!Number.isInteger(bits) || bits < 1 || bits > 64) {
      throw new RangeError(`Sobol: bits must be an integer in [1, 64] (got ${bits})`);
    }

    this.scramble = scramble;
    this.bits = bits;
    this._maxN = 1n << BigInt(bits);
    this._scale = 2 ** -bits;

    if (bits <= 32) {
      const sv = new Uint32Array(d * bits);
      const shift = new Uint32Array(d);
      this._initDirectionNumbers32(sv, d, bits);
      if (scramble) {
        this._scramble32(sv, shift, d, bits);
      }
      this._sv32 = sv;
      this._shift32 = shift;
      this._quasi32 = new Uint32Array(shift);
      this._sv64 = null;
      this._shift64 = null;
      this._quasi64 = null;
    } else {
      const sv = new BigUint64Array(d * bits);
      const shift = new BigUint64Array(d);
      this._initDirectionNumbers64(sv, d, bits);
      if (scramble) {
        this._scramble64(sv, shift, d, bits);
      }
      this._sv32 = null;
      this._shift32 = null;
      this._quasi32 = null;
      this._sv64 = sv;
      this._shift64 = shift;
      this._quasi64 = new BigUint64Array(shift);
    }
  }

  /**
   * Draw `2^m` balanced Sobol' points.
   *
   * Matches `scipy.stats.qmc.Sobol.random_base2`: requires `numGenerated + 2^m` to be a power of 2
   * and at most `2^bits`.
   *
   * @param m - Non-negative integer exponent (`n = 2^m`).
   * @returns Array of `2^m` length-`d` points in `[0, 1)^d`.
   * @throws TypeError if `m` is not a number.
   * @throws RangeError if `m < 0`, non-integer, exceeds `bits`, or breaks power-of-2 balance.
   */
  randomBase2(m: number): number[][] {
    if (typeof m !== 'number') {
      throw new TypeError('Sobol.randomBase2: m must be a non-negative integer');
    }
    if (!Number.isInteger(m) || m < 0) {
      throw new RangeError(`Sobol.randomBase2: m must be a non-negative integer (got ${m})`);
    }
    if (m > this.bits || m > 52) {
      throw new RangeError(
        `Sobol.randomBase2: 2^${m} exceeds generator capacity for bits=${this.bits}`
      );
    }
    const n = 2 ** m;
    const total = BigInt(this._numGenerated) + BigInt(n);
    if (total > this._maxN) {
      throw new RangeError(
        `Sobol.randomBase2: at most 2^${this.bits} distinct points can be generated (requested total ${total})`
      );
    }
    if ((total & (total - 1n)) !== 0n) {
      throw new RangeError(
        `Sobol.randomBase2: balance properties require total generated points (${this._numGenerated} + 2^${m} = ${total}) to be a power of 2`
      );
    }
    return this.random(n);
  }

  /** Reset Sobol' state back to point 0 while preserving scrambled direction numbers & shift. */
  override reset(): this {
    super.reset();
    if (this._quasi32 !== null && this._shift32 !== null) {
      this._quasi32.set(this._shift32);
    } else if (this._quasi64 !== null && this._shift64 !== null) {
      this._quasi64.set(this._shift64);
    }
    return this;
  }

  /**
   * Jump forward by `n` Sobol' points in O(d · bits) time using direct Gray-code indexing.
   *
   * @param n - Non-negative integer number of points to skip.
   * @returns `this` for chaining.
   * @throws RangeError if `numGenerated + n > 2^bits`.
   */
  override fastForward(n: number): this {
    validateCount(n, 'Sobol.fastForward');
    if (n === 0) return this;
    const target = BigInt(this._numGenerated) + BigInt(n);
    if (target > this._maxN) {
      throw new RangeError(
        `Sobol.fastForward: at most 2^${this.bits} distinct points can be generated (requested total ${target})`
      );
    }
    this._numGenerated += n;
    const lastIdx = target - 1n;
    const gray = lastIdx ^ (lastIdx >> 1n);

    if (this._sv32 !== null && this._shift32 !== null && this._quasi32 !== null) {
      const sv = this._sv32;
      const shift = this._shift32;
      const quasi = this._quasi32;
      const bits = this.bits;
      for (let j = 0; j < this.d; j++) {
        let q = shift[j];
        let g = gray;
        let bit = 0;
        const rowOff = j * bits;
        while (g !== 0n) {
          if ((g & 1n) !== 0n) {
            q = (q ^ sv[rowOff + bit]) >>> 0;
          }
          g >>= 1n;
          bit += 1;
        }
        quasi[j] = q;
      }
    } else if (this._sv64 !== null && this._shift64 !== null && this._quasi64 !== null) {
      const sv = this._sv64;
      const shift = this._shift64;
      const quasi = this._quasi64;
      const bits = this.bits;
      for (let j = 0; j < this.d; j++) {
        let q = shift[j];
        let g = gray;
        let bit = 0;
        const rowOff = j * bits;
        while (g !== 0n) {
          if ((g & 1n) !== 0n) {
            q ^= sv[rowOff + bit];
          }
          g >>= 1n;
          bit += 1;
        }
        quasi[j] = q;
      }
    }
    return this;
  }

  protected _random(n: number): number[][] {
    const total = BigInt(this._numGenerated) + BigInt(n);
    if (total > this._maxN) {
      throw new RangeError(
        `Sobol.random: at most 2^${this.bits} distinct points can be generated (already ${this._numGenerated}, requested ${n})`
      );
    }

    const d = this.d;
    const bits = this.bits;
    const scaleFactor = this._scale;
    const startIdx = this._numGenerated;
    const out: number[][] = new Array(n);

    if (this._sv32 !== null && this._quasi32 !== null) {
      const sv = this._sv32;
      const quasi = this._quasi32;
      for (let i = 0; i < n; i++) {
        const idx = startIdx + i;
        if (idx > 0) {
          // For idx up to 2^32 - 1, idx >>> 0 is non-zero; for exact 2^32, c = 32 (unreachable since idx < 2^bits <= 2^32).
          const c = countTrailingZeros32(idx >>> 0);
          for (let j = 0; j < d; j++) {
            quasi[j] = (quasi[j] ^ sv[j * bits + c]) >>> 0;
          }
        }
        const row = new Array<number>(d);
        for (let j = 0; j < d; j++) {
          row[j] = quasi[j] * scaleFactor;
        }
        out[i] = row;
      }
      return out;
    }

    if (this._sv64 !== null && this._quasi64 !== null) {
      const sv64 = this._sv64;
      const quasi64 = this._quasi64;
      for (let i = 0; i < n; i++) {
        const idx = startIdx + i;
        if (idx > 0) {
          const c = countTrailingZerosBigInt(BigInt(idx));
          for (let j = 0; j < d; j++) {
            quasi64[j] ^= sv64[j * bits + c];
          }
        }
        const row = new Array<number>(d);
        for (let j = 0; j < d; j++) {
          row[j] = Number(quasi64[j]) * scaleFactor;
        }
        out[i] = row;
      }
    }
    return out;
  }

  private _initDirectionNumbers32(sv: Uint32Array, d: number, bits: number): void {
    // Dimension 0: m_j = 1 for all j -> v_j = 2^(bits - 1 - j).
    for (let j = 0; j < bits; j++) {
      sv[j] = (1 << (bits - 1 - j)) >>> 0;
    }
    const m = new Uint32Array(bits);
    for (let dim = 1; dim < d; dim++) {
      const poly = SOBOL_POLYS[dim];
      const deg = 31 - Math.clz32(poly);
      const off = SOBOL_VINIT_OFFSETS[dim];
      const initCount = deg < bits ? deg : bits;
      for (let j = 0; j < initCount; j++) {
        m[j] = SOBOL_VINIT_FLAT[off + j] >>> 0;
      }
      for (let j = deg; j < bits; j++) {
        let val = (m[j - deg] ^ ((m[j - deg] << deg) >>> 0)) >>> 0;
        for (let k = 1; k < deg; k++) {
          if (((poly >>> (deg - k)) & 1) !== 0) {
            val = (val ^ ((m[j - k] << k) >>> 0)) >>> 0;
          }
        }
        m[j] = val;
      }
      const rowOff = dim * bits;
      for (let j = 0; j < bits; j++) {
        sv[rowOff + j] = (m[j] << (bits - 1 - j)) >>> 0;
      }
    }
  }

  private _initDirectionNumbers64(sv: BigUint64Array, d: number, bits: number): void {
    const bitsBig = BigInt(bits);
    for (let j = 0; j < bits; j++) {
      sv[j] = 1n << (bitsBig - 1n - BigInt(j));
    }
    const m = new BigUint64Array(bits);
    for (let dim = 1; dim < d; dim++) {
      const poly = SOBOL_POLYS[dim];
      const deg = 31 - Math.clz32(poly);
      const degBig = BigInt(deg);
      const off = SOBOL_VINIT_OFFSETS[dim];
      const initCount = deg < bits ? deg : bits;
      for (let j = 0; j < initCount; j++) {
        m[j] = BigInt(SOBOL_VINIT_FLAT[off + j]);
      }
      for (let j = deg; j < bits; j++) {
        let val = m[j - deg] ^ (m[j - deg] << degBig);
        for (let k = 1; k < deg; k++) {
          if (((poly >>> (deg - k)) & 1) !== 0) {
            val ^= m[j - k] << BigInt(k);
          }
        }
        m[j] = val;
      }
      const rowOff = dim * bits;
      for (let j = 0; j < bits; j++) {
        sv[rowOff + j] = m[j] << (bitsBig - 1n - BigInt(j));
      }
    }
  }

  private _scramble32(sv: Uint32Array, shift: Uint32Array, d: number, bits: number): void {
    const scrambleRng = this._rng.fork('sobol-scramble');
    const rowMasks = new Uint32Array(bits);
    for (let dim = 0; dim < d; dim++) {
      // Random bits-bit digital shift.
      let s = 0;
      for (let b = 0; b < bits; b++) {
        if (scrambleRng.nextInt(2) === 1) {
          s = (s | (1 << b)) >>> 0;
        }
      }
      shift[dim] = s;

      // Unit lower-triangular binary matrix L over GF(2) (diagonal = 1 preserves (t,m,s)-net).
      for (let r = 0; r < bits; r++) {
        let mask = (1 << (bits - 1 - r)) >>> 0;
        for (let c = 0; c < r; c++) {
          if (scrambleRng.nextInt(2) === 1) {
            mask = (mask | (1 << (bits - 1 - c))) >>> 0;
          }
        }
        rowMasks[r] = mask;
      }

      const rowOff = dim * bits;
      for (let k = 0; k < bits; k++) {
        const v = sv[rowOff + k];
        let scrambled = 0;
        for (let r = 0; r < bits; r++) {
          if (popcountParity32((rowMasks[r] & v) >>> 0) === 1) {
            scrambled = (scrambled | (1 << (bits - 1 - r))) >>> 0;
          }
        }
        sv[rowOff + k] = scrambled;
      }
    }
  }

  private _scramble64(sv: BigUint64Array, shift: BigUint64Array, d: number, bits: number): void {
    const scrambleRng = this._rng.fork('sobol-scramble');
    const bitsBig = BigInt(bits);
    const rowMasks = new BigUint64Array(bits);
    for (let dim = 0; dim < d; dim++) {
      let s = 0n;
      for (let b = 0; b < bits; b++) {
        if (scrambleRng.nextInt(2) === 1) {
          s |= 1n << BigInt(b);
        }
      }
      shift[dim] = s;

      for (let r = 0; r < bits; r++) {
        let mask = 1n << (bitsBig - 1n - BigInt(r));
        for (let c = 0; c < r; c++) {
          if (scrambleRng.nextInt(2) === 1) {
            mask |= 1n << (bitsBig - 1n - BigInt(c));
          }
        }
        rowMasks[r] = mask;
      }

      const rowOff = dim * bits;
      for (let k = 0; k < bits; k++) {
        const v = sv[rowOff + k];
        let scrambled = 0n;
        for (let r = 0; r < bits; r++) {
          if (popcountParityBigInt(rowMasks[r] & v) === 1) {
            scrambled |= 1n << (bitsBig - 1n - BigInt(r));
          }
        }
        sv[rowOff + k] = scrambled;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Latin Hypercube Sampling engine
// ---------------------------------------------------------------------------

/**
 * Latin Hypercube Sampling (LHS) engine in `[0, 1)^d`.
 *
 * Matches `scipy.stats.qmc.LatinHypercube` (SciPy 1.18.1):
 * - `strength: 1` (default): classic LHS (`scramble: true`) or centered LHS (`scramble: false`).
 * - `strength: 2`: orthogonal-array LHS (Bose construction) requiring `n = p^2` for prime `p`
 *   with `d <= p + 1`, ensuring 2-D projections are stratified on `p × p` subgrids.
 * - Supports `optimization: 'random-cd'` and `'lloyd'`.
 *
 * @example
 * ```ts
 * import { LatinHypercube } from '@danielsimonjr/mathts-statistics';
 *
 * const lhs = new LatinHypercube(3, { scramble: false, seed: 42 });
 * lhs.random(4);
 * ```
 */
export class LatinHypercube extends QMCEngine {
  /** Whether each sample is jittered uniformly inside its stratum (`true`) or centered (`false`). */
  readonly scramble: boolean;
  /** Design strength (`1` = standard LHS, `2` = orthogonal-array LHS). */
  readonly strength: 1 | 2;

  /**
   * Create a `d`-dimensional Latin Hypercube engine.
   *
   * @param d - Positive integer dimension.
   * @param options - Optional `{ scramble?: boolean, strength?: 1 | 2, optimization?: QMCOptimization, seed?: QMCSeed }`.
   */
  constructor(d: number, options?: LatinHypercubeOptions) {
    super(d, options);
    const scramble = options?.scramble ?? true;
    if (typeof scramble !== 'boolean') {
      throw new TypeError('LatinHypercube: scramble must be a boolean');
    }
    const strength = options?.strength ?? 1;
    if (strength !== 1 && strength !== 2) {
      throw new RangeError(
        `LatinHypercube: strength must be 1 or 2 (got ${JSON.stringify(strength)})`
      );
    }
    this.scramble = scramble;
    this.strength = strength;
  }

  protected _random(n: number): number[][] {
    return this.strength === 1 ? this._randomLHS(n) : this._randomOALHS(n);
  }

  private _randomLHS(n: number): number[][] {
    const d = this.d;
    const out: number[][] = Array.from({ length: n }, () => new Array<number>(d));
    const perm = new Array<number>(n);

    for (let j = 0; j < d; j++) {
      for (let i = 0; i < n; i++) perm[i] = i + 1;
      shuffleInPlace(perm, this._rng);
      if (this.scramble) {
        for (let i = 0; i < n; i++) {
          out[i][j] = (perm[i] - this._rng.next()) / n;
        }
      } else {
        for (let i = 0; i < n; i++) {
          out[i][j] = (perm[i] - 0.5) / n;
        }
      }
    }
    return out;
  }

  private _randomOALHS(n: number): number[][] {
    const p = Math.round(Math.sqrt(n));
    if (p * p !== n || !isPrimeInteger(p)) {
      throw new RangeError(
        `LatinHypercube(strength=2): n must be the square of a prime number (got ${n})`
      );
    }
    if (this.d > p + 1) {
      throw new RangeError(
        `LatinHypercube(strength=2): n=${n} (p=${p}) is too small for d=${this.d}; must satisfy d <= p + 1`
      );
    }

    const nCols = p + 1;
    const oa: number[][] = Array.from({ length: n }, () => new Array<number>(nCols));
    // Bose strength-2 orthogonal array OA(p^2, p+1, p, 2).
    let rowIdx = 0;
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < p; b++) {
        oa[rowIdx][0] = a;
        oa[rowIdx][1] = b;
        for (let c = 1; c < p; c++) {
          oa[rowIdx][1 + c] = (a + c * b) % p;
        }
        rowIdx += 1;
      }
    }

    // Independently permute symbols 0..p-1 in each used column.
    const symPerm = new Array<number>(p);
    for (let j = 0; j < this.d; j++) {
      for (let k = 0; k < p; k++) symPerm[k] = k;
      shuffleInPlace(symPerm, this._rng);
      for (let i = 0; i < n; i++) {
        oa[i][j] = symPerm[oa[i][j]];
      }
    }

    // Refine each coarse stratum into a 1-D LHS of size p.
    const out: number[][] = Array.from({ length: n }, () => new Array<number>(this.d));
    const subPerm = new Array<number>(p);
    for (let j = 0; j < this.d; j++) {
      for (let sym = 0; sym < p; sym++) {
        for (let t = 0; t < p; t++) subPerm[t] = t + 1;
        shuffleInPlace(subPerm, this._rng);
        let t = 0;
        for (let i = 0; i < n; i++) {
          if (oa[i][j] === sym) {
            const offset = this.scramble ? this._rng.next() : 0.5;
            const subLhs = (subPerm[t] - offset) / p;
            out[i][j] = (sym + subLhs) / p;
            t += 1;
          }
        }
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Poisson Disk Sampling engine (Bridson's algorithm)
// ---------------------------------------------------------------------------

/**
 * Poisson Disk Sampling engine (Bridson's algorithm) in `[lBounds, uBounds]`.
 *
 * Generates blue-noise point sets where every pair of points is separated by Euclidean
 * distance at least `radius`. Matches `scipy.stats.qmc.PoissonDisk` (SciPy 1.18.1),
 * supporting `'volume'` and `'surface'` hypersphere candidate sampling, custom bounds,
 * incremental draws, and {@link fillSpace}.
 *
 * @example
 * ```ts
 * import { PoissonDisk } from '@danielsimonjr/mathts-statistics';
 *
 * const pd = new PoissonDisk(2, { radius: 0.2, seed: 42 });
 * const pts = pd.fillSpace();
 * ```
 */
export class PoissonDisk extends QMCEngine {
  /** Minimum Euclidean distance between generated points. */
  readonly radius: number;
  /** Candidate generation geometry (`'volume'` or `'surface'`). */
  readonly hypersphere: PoissonDiskHypersphere;
  /** Number of candidate points evaluated around each active sample. */
  readonly ncandidates: number;
  /** Lower domain bounds (length `d`). */
  readonly lBounds: readonly number[];
  /** Upper domain bounds (length `d`). */
  readonly uBounds: readonly number[];

  private readonly _radiusSquared: number;
  private readonly _cellSize: number;
  private readonly _gridLimit: number[];
  private readonly _useGridLookup: boolean;
  private _samplePool: number[][] = [];
  private _accepted: number[][] = [];
  private _grid = new Map<string, number[]>();

  /**
   * Create a `d`-dimensional Poisson disk sampling engine.
   *
   * @param d - Positive integer dimension.
   * @param options - Optional `{ radius, hypersphere, ncandidates, lBounds, uBounds, optimization, seed }`.
   */
  constructor(d: number, options?: PoissonDiskOptions) {
    super(d, options);
    const radius = options?.radius ?? 0.05;
    if (typeof radius !== 'number') {
      throw new TypeError('PoissonDisk: radius must be a positive finite number');
    }
    if (!Number.isFinite(radius) || radius <= 0) {
      throw new RangeError(`PoissonDisk: radius must be positive and finite (got ${radius})`);
    }

    const hypersphere: PoissonDiskHypersphere = options?.hypersphere ?? 'volume';
    if (hypersphere !== 'volume' && hypersphere !== 'surface') {
      throw new RangeError(
        `PoissonDisk: hypersphere must be 'volume' or 'surface' (got ${JSON.stringify(hypersphere)})`
      );
    }

    const ncandidates = options?.ncandidates ?? 30;
    if (typeof ncandidates !== 'number') {
      throw new TypeError('PoissonDisk: ncandidates must be a positive integer');
    }
    if (!Number.isInteger(ncandidates) || ncandidates < 1) {
      throw new RangeError(
        `PoissonDisk: ncandidates must be a positive integer (got ${ncandidates})`
      );
    }

    const { lower, upper } = validateBounds(
      options?.lBounds ?? 0,
      options?.uBounds ?? 1,
      d,
      'PoissonDisk'
    );

    this.radius = radius;
    this.hypersphere = hypersphere;
    this.ncandidates = ncandidates;
    this.lBounds = lower;
    this.uBounds = upper;
    this._radiusSquared = radius * radius;
    this._cellSize = radius / Math.sqrt(d);
    this._gridLimit = lower.map((lo, j) =>
      Math.max(1, Math.ceil((upper[j] - lo) / this._cellSize))
    );
    // For d <= 4, 5^d <= 625 neighbor cells -> sparse spatial hash is O(1).
    // For d >= 5, 5^d >= 3125 -> direct accepted-point scan avoids exponential cell visits.
    this._useGridLookup = d <= 4;
  }

  /**
   * Fill the remaining domain until the active pool is exhausted and no more candidates fit.
   *
   * Matches `scipy.stats.qmc.PoissonDisk.fill_space()`.
   *
   * @returns All newly generated points until saturation.
   */
  fillSpace(): number[][] {
    let sample = this._drawPoisson(Infinity);
    if (this._optimization !== null && sample.length > 1) {
      sample = this._applyOptimization(sample);
    }
    this._numGenerated += sample.length;
    return sample;
  }

  /** Reset the spatial grid, active pool, PRNG, and sample counter. */
  override reset(): this {
    super.reset();
    this._samplePool = [];
    this._accepted = [];
    this._grid.clear();
    return this;
  }

  protected _random(n: number): number[][] {
    return this._drawPoisson(n);
  }

  protected override _applyOptimization(sample: number[][]): number[][] {
    // Map custom bounds to [0, 1]^d before discrepancy / Lloyd optimization, then map back.
    const unit = scale(sample, this.lBounds, this.uBounds, { reverse: true });
    const optimized = super._applyOptimization(unit);
    return scale(optimized, this.lBounds, this.uBounds);
  }

  private _drawPoisson(limit: number): number[][] {
    if (limit === 0) return [];
    const d = this.d;
    const currSample: number[][] = [];

    const addSample = (pt: number[]): void => {
      this._samplePool.push(pt);
      this._accepted.push(pt);
      if (this._useGridLookup) {
        this._grid.set(this._cellKey(pt), pt);
      }
      currSample.push(pt.slice());
    };

    let numDrawn = 0;
    if (this._accepted.length === 0) {
      const initial = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        initial[j] = this.lBounds[j] + (this.uBounds[j] - this.lBounds[j]) * this._rng.next();
      }
      addSample(initial);
      numDrawn = 1;
    }

    while (this._samplePool.length > 0 && numDrawn < limit) {
      const idxCenter = this._rng.nextInt(this._samplePool.length);
      const center = this._samplePool[idxCenter];
      // Swap-and-pop O(1) removal from active pool.
      const last = this._samplePool.pop();
      if (last !== undefined && idxCenter < this._samplePool.length) {
        this._samplePool[idxCenter] = last;
      }

      for (let c = 0; c < this.ncandidates && numDrawn < limit; c++) {
        const cand = this._generateCandidate(center);
        if (this._inBounds(cand) && !this._inNeighborhood(cand)) {
          addSample(cand);
          numDrawn += 1;
        }
      }
    }

    return currSample;
  }

  private _generateCandidate(center: readonly number[]): number[] {
    const d = this.d;
    const dir = new Array<number>(d);
    let normSq = 0;
    for (let j = 0; j < d; j++) {
      const g = this._rng.normal();
      dir[j] = g;
      normSq += g * g;
    }
    if (normSq === 0) {
      dir[0] = 1;
      normSq = 1;
    }
    const invNorm = 1 / Math.sqrt(normSq);

    let dist: number;
    if (this.hypersphere === 'surface') {
      // Slightly beyond 1 * radius to avoid floating-point boundary rejections (matches SciPy 1.001).
      dist = this.radius * 1.001;
    } else {
      // Exact uniform volume draw in spherical annulus [r, 2r]:
      // R = 2r * (u + (1 - u) * 2^-d)^(1/d), overflow-free for all d >= 1.
      const u = this._rng.next();
      const twoNegD = 2 ** -d;
      dist = this.radius * 2 * (u + (1 - u) * twoNegD) ** (1 / d);
    }

    const scaleStep = dist * invNorm;
    const out = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      out[j] = center[j] + dir[j] * scaleStep;
    }
    return out;
  }

  private _inBounds(pt: readonly number[]): boolean {
    for (let j = 0; j < this.d; j++) {
      if (pt[j] < this.lBounds[j] || pt[j] > this.uBounds[j]) return false;
    }
    return true;
  }

  private _cellCoords(pt: readonly number[]): number[] {
    const coords = new Array<number>(this.d);
    for (let j = 0; j < this.d; j++) {
      const idx = Math.floor((pt[j] - this.lBounds[j]) / this._cellSize);
      coords[j] = idx >= this._gridLimit[j] ? this._gridLimit[j] - 1 : idx < 0 ? 0 : idx;
    }
    return coords;
  }

  private _cellKey(pt: readonly number[]): string {
    return this._cellCoords(pt).join(',');
  }

  private _inNeighborhood(candidate: readonly number[]): boolean {
    const rSq = this._radiusSquared;
    const d = this.d;

    if (!this._useGridLookup) {
      for (let i = 0; i < this._accepted.length; i++) {
        const pt = this._accepted[i];
        let distSq = 0;
        for (let j = 0; j < d; j++) {
          const diff = candidate[j] - pt[j];
          distSq += diff * diff;
        }
        if (distSq < rSq) return true;
      }
      return false;
    }

    const coords = this._cellCoords(candidate);
    if (this._grid.has(coords.join(','))) return true;

    const minC = new Array<number>(d);
    const maxC = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      minC[j] = Math.max(0, coords[j] - 2);
      maxC[j] = Math.min(this._gridLimit[j] - 1, coords[j] + 2);
    }

    const cur = minC.slice();
    for (;;) {
      const neighbor = this._grid.get(cur.join(','));
      if (neighbor !== undefined) {
        let distSq = 0;
        for (let j = 0; j < d; j++) {
          const diff = candidate[j] - neighbor[j];
          distSq += diff * diff;
        }
        if (distSq < rSq) return true;
      }
      let axis = d - 1;
      while (axis >= 0) {
        cur[axis] += 1;
        if (cur[axis] <= maxC[axis]) break;
        cur[axis] = minC[axis];
        axis -= 1;
      }
      if (axis < 0) break;
    }
    return false;
  }
}

// ---------------------------------------------------------------------------
// MultivariateNormalQMC engine
// ---------------------------------------------------------------------------

function computeCovRoot(cov: readonly (readonly number[])[], d: number): number[][] {
  const { n: rows, d: cols } = validateMatrix2D(cov, 'MultivariateNormalQMC');
  if (rows !== d || cols !== d) {
    throw new RangeError(
      `MultivariateNormalQMC: cov must be ${d}x${d} matching mean length ${d} (got ${rows}x${cols})`
    );
  }
  const copy: number[][] = Array.from({ length: d }, (_, i) => [...cov[i]]);
  for (let i = 0; i < d; i++) {
    for (let j = i + 1; j < d; j++) {
      const tol = 1e-8 * (1 + Math.abs(copy[i][j]) + Math.abs(copy[j][i]));
      if (Math.abs(copy[i][j] - copy[j][i]) > tol) {
        throw new RangeError('MultivariateNormalQMC: covariance matrix is not symmetric');
      }
      // Symmetrize tiny rounding differences.
      const avg = 0.5 * (copy[i][j] + copy[j][i]);
      copy[i][j] = avg;
      copy[j][i] = avg;
    }
  }

  // Primary path: Cholesky factorization cov = L * L^T -> store L^T matching SciPy.
  try {
    const { L } = cholesky(copy);
    const lt: number[][] = Array.from({ length: d }, () => new Array<number>(d));
    for (let i = 0; i < d; i++) {
      for (let j = 0; j < d; j++) {
        lt[i][j] = L[j][i];
      }
    }
    return lt;
  } catch {
    // Fallback for positive-semidefinite (singular) covariance matrices: symmetric eigendecomposition.
    const { values, vectors } = eig(copy, { computeVectors: true });
    const pairs = values.map((val, idx) => ({ val, vec: vectors[idx] }));
    for (const p of pairs) {
      if (Math.abs(p.val.im) > 1e-7 || p.val.re < -1e-8) {
        throw new RangeError(
          'MultivariateNormalQMC: covariance matrix is not positive semidefinite'
        );
      }
    }
    // Sort ascending by eigenvalue (matching numpy.linalg.eigh).
    pairs.sort((a, b) => a.val.re - b.val.re);
    const root: number[][] = Array.from({ length: d }, (_, k) => {
      const s = Math.sqrt(Math.max(0, pairs[k].val.re));
      const v = pairs[k].vec;
      const row = new Array<number>(d);
      for (let j = 0; j < d; j++) row[j] = v[j] * s;
      return row;
    });
    return root;
  }
}

function isReadonlyArray<T>(value: unknown): value is readonly T[] {
  return Array.isArray(value);
}

/**
 * Quasi-Monte Carlo sampler for a multivariate normal distribution `N(mean, cov)`.
 *
 * Matches `scipy.stats.qmc.MultivariateNormalQMC` (SciPy 1.18.1):
 * - Transforms uniform QMC samples via the inverse standard normal CDF
 *   (`Φ⁻¹(0.5 + (1 - 1e-10) * (u - 0.5))` when `invTransform: true`, default) or via
 *   Box-Muller (`invTransform: false`).
 * - Correlates standard normals using `cholesky(cov)^T` (with symmetric eigendecomposition
 *   fallback for positive-semidefinite singular covariances) or a caller-provided `covRoot`.
 * - Defaults to a scrambled 30-bit {@link Sobol} engine when `engine` is omitted.
 *
 * @example
 * ```ts
 * import { MultivariateNormalQMC, Sobol } from '@danielsimonjr/mathts-statistics';
 *
 * const mvn = new MultivariateNormalQMC([1, 2], {
 *   cov: [[2, 0.5], [0.5, 1]],
 *   engine: new Sobol(2, { scramble: false }),
 * });
 * mvn.random(4);
 * ```
 */
export class MultivariateNormalQMC extends QMCEngine {
  /** Mean vector of length `d`. */
  readonly mean: readonly number[];
  /** Underlying QMC engine generating uniform points in `[0, 1)`. */
  readonly engine: QMCEngine;
  /** Whether inverse-CDF transform (`true`) or Box-Muller (`false`) is used. */
  readonly invTransform: boolean;
  /** Correlation root matrix `R` (`baseSamples @ R + mean`), or `null` for identity covariance. */
  private readonly _corrMatrix: number[][] | null;

  /** Create a MultivariateNormalQMC sampler from `mean` and an options object. */
  constructor(mean: readonly number[], options?: MultivariateNormalQMCOptions);
  /** Create a MultivariateNormalQMC sampler from positional `mean`, `cov`, and optional settings. */
  constructor(
    mean: readonly number[],
    cov: readonly (readonly number[])[],
    options?: Omit<MultivariateNormalQMCOptions, 'cov'>
  );
  /** Create a MultivariateNormalQMC sampler from a single configuration object. */
  constructor(config: MultivariateNormalQMCConfig);
  constructor(
    meanOrConfig: readonly number[] | MultivariateNormalQMCConfig,
    covOrOptions?: readonly (readonly number[])[] | MultivariateNormalQMCOptions,
    maybeOptions?: Omit<MultivariateNormalQMCOptions, 'cov'>
  ) {
    let meanInput: readonly number[];
    let opts: MultivariateNormalQMCOptions;

    if (isReadonlyArray<number>(meanOrConfig)) {
      meanInput = meanOrConfig;
      if (isReadonlyArray<readonly number[]>(covOrOptions)) {
        opts = { ...maybeOptions, cov: covOrOptions };
      } else {
        opts = covOrOptions ?? {};
      }
    } else if (
      typeof meanOrConfig === 'object' &&
      meanOrConfig !== null &&
      'mean' in meanOrConfig
    ) {
      meanInput = meanOrConfig.mean;
      opts = meanOrConfig;
    } else {
      throw new TypeError(
        'MultivariateNormalQMC: mean must be a non-empty array of finite numbers'
      );
    }

    if (!Array.isArray(meanInput)) {
      throw new TypeError('MultivariateNormalQMC: mean must be an array of finite numbers');
    }
    const d = meanInput.length;
    if (d === 0) {
      throw new RangeError('MultivariateNormalQMC: mean must be non-empty');
    }
    const meanCopy = new Array<number>(d);
    for (let i = 0; i < d; i++) {
      const v = meanInput[i];
      if (typeof v !== 'number') {
        throw new TypeError(`MultivariateNormalQMC: mean[${i}] must be a number`);
      }
      if (!Number.isFinite(v)) {
        throw new RangeError(`MultivariateNormalQMC: mean[${i}] must be finite (got ${v})`);
      }
      meanCopy[i] = v;
    }

    super(d, { seed: opts.seed });

    const invTransform = opts.invTransform ?? true;
    if (typeof invTransform !== 'boolean') {
      throw new TypeError('MultivariateNormalQMC: invTransform must be a boolean');
    }
    this.invTransform = invTransform;
    this.mean = meanCopy;

    if (opts.cov !== undefined && opts.covRoot !== undefined) {
      throw new RangeError('MultivariateNormalQMC: specify at most one of cov or covRoot');
    }

    if (opts.cov !== undefined) {
      this._corrMatrix = computeCovRoot(opts.cov, d);
    } else if (opts.covRoot !== undefined) {
      const { n: rRows, d: rCols } = validateMatrix2D(opts.covRoot, 'MultivariateNormalQMC');
      if (rRows !== d || rCols !== d) {
        throw new RangeError(
          `MultivariateNormalQMC: covRoot must be ${d}x${d} matching mean length ${d} (got ${rRows}x${rCols})`
        );
      }
      this._corrMatrix = opts.covRoot.map((row) => [...row]);
    } else {
      this._corrMatrix = null;
    }

    const engineDim = invTransform ? d : 2 * Math.ceil(d / 2);
    if (opts.engine === undefined) {
      this.engine = new Sobol(engineDim, {
        scramble: true,
        bits: 30,
        seed: this._initialSeed,
      });
    } else if (opts.engine instanceof QMCEngine) {
      if (opts.engine.d !== engineDim) {
        throw new RangeError(
          `MultivariateNormalQMC: engine dimension ${opts.engine.d} must equal ${engineDim}` +
            (invTransform ? '' : ' (Box-Muller requires an even engine dimension)')
        );
      }
      this.engine = opts.engine;
    } else {
      throw new TypeError('MultivariateNormalQMC: engine must be an instance of QMCEngine');
    }
  }

  /** Reset the underlying QMC engine and sample counter. */
  override reset(): this {
    super.reset();
    this.engine.reset();
    return this;
  }

  /** Advance the underlying QMC engine by `n` samples. */
  override fastForward(n: number): this {
    validateCount(n, 'MultivariateNormalQMC.fastForward');
    if (n > 0) {
      this.engine.fastForward(n);
      this._numGenerated += n;
    }
    return this;
  }

  protected _random(n: number): number[][] {
    const base = this._standardNormalSamples(n);
    const d = this.d;
    const mean = this.mean;
    const corr = this._corrMatrix;
    const out: number[][] = new Array(n);

    if (corr === null) {
      for (let i = 0; i < n; i++) {
        const z = base[i];
        const row = new Array<number>(d);
        for (let j = 0; j < d; j++) row[j] = z[j] + mean[j];
        out[i] = row;
      }
      return out;
    }

    for (let i = 0; i < n; i++) {
      const z = base[i];
      const row = new Array<number>(d);
      for (let j = 0; j < d; j++) {
        let sum = mean[j];
        for (let k = 0; k < d; k++) {
          sum += z[k] * corr[k][j];
        }
        row[j] = sum;
      }
      out[i] = row;
    }
    return out;
  }

  private _standardNormalSamples(n: number): number[][] {
    const samples = this.engine.random(n);
    const d = this.d;
    const out: number[][] = new Array(n);

    if (this.invTransform) {
      const epsScale = 1 - 1e-10;
      for (let i = 0; i < n; i++) {
        const uRow = samples[i];
        const zRow = new Array<number>(d);
        for (let j = 0; j < d; j++) {
          // Matches SciPy: norm.ppf(0.5 + (1 - 1e-10) * (u - 0.5)) avoids +/-Infinity at 0 and 1.
          const p = 0.5 + epsScale * (uRow[j] - 0.5);
          zRow[j] = _normalQuantileStd(p);
        }
        out[i] = zRow;
      }
      return out;
    }

    // Box-Muller transform matching SciPy's exact pairing (2k, 2k+1).
    const engineDim = samples[0].length;
    for (let i = 0; i < n; i++) {
      const uRow = samples[i];
      const zRow = new Array<number>(d);
      let outIdx = 0;
      for (let j = 0; j < engineDim && outIdx < d; j += 2) {
        const r = Math.sqrt(-2 * Math.log(uRow[j]));
        const theta = 2 * Math.PI * uRow[j + 1];
        zRow[outIdx++] = r * Math.cos(theta);
        if (outIdx < d) {
          zRow[outIdx++] = r * Math.sin(theta);
        }
      }
      out[i] = zRow;
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// MultinomialQMC engine
// ---------------------------------------------------------------------------

/**
 * Quasi-Monte Carlo sampler for a multinomial distribution.
 *
 * Matches `scipy.stats.qmc.MultinomialQMC` (SciPy 1.18.1): draws `nTrials` 1-D QMC
 * points per multinomial sample from a 1-D {@link QMCEngine} (defaulting to a scrambled
 * 30-bit 1-D {@link Sobol}) and bins them against the cumulative category probabilities.
 * Each returned row sums to `nTrials`.
 *
 * @example
 * ```ts
 * import { MultinomialQMC, Halton } from '@danielsimonjr/mathts-statistics';
 *
 * const mn = new MultinomialQMC([0.2, 0.3, 0.5], 10, {
 *   engine: new Halton(1, { scramble: false }),
 * });
 * mn.random(2); // [[3, 3, 4], [2, 3, 5]]
 * ```
 */
export class MultinomialQMC extends QMCEngine {
  /** Category probabilities summing to `1`. */
  readonly pvals: readonly number[];
  /** Number of trials per multinomial sample. */
  readonly nTrials: number;
  /** Underlying 1-D QMC engine. */
  readonly engine: QMCEngine;
  /** Cumulative category probabilities with final entry fixed to `1`. */
  private readonly _pCumulative: number[];

  /** Create a MultinomialQMC sampler from positional `pvals`, `nTrials`, and optional settings. */
  constructor(pvals: readonly number[], nTrials: number, options?: MultinomialQMCOptions);
  /** Create a MultinomialQMC sampler from a single configuration object. */
  constructor(config: MultinomialQMCConfig);
  constructor(
    pvalsOrConfig: readonly number[] | MultinomialQMCConfig,
    maybeNTrials?: number,
    maybeOptions?: MultinomialQMCOptions
  ) {
    let pvalsInput: readonly number[];
    let nTrialsInput: number;
    let opts: MultinomialQMCOptions;

    if (Array.isArray(pvalsOrConfig)) {
      pvalsInput = pvalsOrConfig;
      if (maybeNTrials === undefined) {
        throw new TypeError('MultinomialQMC: nTrials is required');
      }
      nTrialsInput = maybeNTrials;
      opts = maybeOptions ?? {};
    } else if (
      typeof pvalsOrConfig === 'object' &&
      pvalsOrConfig !== null &&
      'pvals' in pvalsOrConfig
    ) {
      pvalsInput = pvalsOrConfig.pvals;
      nTrialsInput = pvalsOrConfig.nTrials;
      opts = pvalsOrConfig;
    } else {
      throw new TypeError('MultinomialQMC: pvals must be a non-empty array of probabilities');
    }

    if (!Array.isArray(pvalsInput)) {
      throw new TypeError('MultinomialQMC: pvals must be an array of numbers');
    }
    const k = pvalsInput.length;
    if (k === 0) {
      throw new RangeError('MultinomialQMC: pvals must be non-empty');
    }

    const pvalsCopy = new Array<number>(k);
    const pCum = new Array<number>(k);
    let total = 0;
    for (let i = 0; i < k; i++) {
      const p = pvalsInput[i];
      if (typeof p !== 'number') {
        throw new TypeError(`MultinomialQMC: pvals[${i}] must be a number`);
      }
      if (!Number.isFinite(p)) {
        throw new RangeError(`MultinomialQMC: pvals[${i}] must be finite (got ${p})`);
      }
      if (p < 0) {
        throw new RangeError(`MultinomialQMC: elements of pvals must be non-negative (got ${p})`);
      }
      pvalsCopy[i] = p;
      total += p;
      pCum[i] = total;
    }
    if (Math.abs(total - 1) > 1e-8) {
      throw new RangeError(`MultinomialQMC: elements of pvals must sum to 1 (sum = ${total})`);
    }
    pCum[k - 1] = 1;

    if (typeof nTrialsInput !== 'number') {
      throw new TypeError('MultinomialQMC: nTrials must be a non-negative integer');
    }
    if (!Number.isInteger(nTrialsInput) || nTrialsInput < 0) {
      throw new RangeError(
        `MultinomialQMC: nTrials must be a non-negative integer (got ${nTrialsInput})`
      );
    }

    super(k, { seed: opts.seed });
    this.pvals = pvalsCopy;
    this.nTrials = nTrialsInput;
    this._pCumulative = pCum;

    if (opts.engine === undefined) {
      this.engine = new Sobol(1, { scramble: true, bits: 30, seed: this._initialSeed });
    } else if (opts.engine instanceof QMCEngine) {
      if (opts.engine.d !== 1) {
        throw new RangeError(
          `MultinomialQMC: dimension of engine must be 1 (got ${opts.engine.d})`
        );
      }
      this.engine = opts.engine;
    } else {
      throw new TypeError('MultinomialQMC: engine must be an instance of QMCEngine');
    }
  }

  /** Reset the underlying 1-D QMC engine and sample counter. */
  override reset(): this {
    super.reset();
    this.engine.reset();
    return this;
  }

  /** Advance the underlying 1-D QMC engine by `n * nTrials` draws. */
  override fastForward(n: number): this {
    validateCount(n, 'MultinomialQMC.fastForward');
    if (n > 0) {
      if (this.nTrials > 0) {
        this.engine.fastForward(n * this.nTrials);
      }
      this._numGenerated += n;
    }
    return this;
  }

  protected _random(n: number): number[][] {
    const k = this.pvals.length;
    const nTrials = this.nTrials;
    const pCum = this._pCumulative;
    const out: number[][] = new Array(n);

    for (let i = 0; i < n; i++) {
      const counts = new Array<number>(k).fill(0);
      if (nTrials > 0) {
        const draws = this.engine.random(nTrials);
        for (let t = 0; t < nTrials; t++) {
          const u = draws[t][0];
          // Lower-bound binary search: first index j where pCum[j] >= u (matching SciPy _categorize).
          let lo = 0;
          let hi = k - 1;
          while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (pCum[mid] < u) {
              lo = mid + 1;
            } else {
              hi = mid;
            }
          }
          counts[lo] += 1;
        }
      }
      out[i] = counts;
    }
    return out;
  }
}
