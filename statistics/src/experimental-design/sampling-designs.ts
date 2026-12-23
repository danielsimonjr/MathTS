/**
 * Latin Hypercube Sampling (`lhsdesign`, `lhsnorm`) built on {@link LatinHypercube} (#1690)
 * and Mathcad Monte Carlo simulation (`montecarlo`) with distribution specifiers
 * (`Normal`, `LogNormal`, `Uniform`, `Weibull`).
 */
import { assertAllocSize, cholesky } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
import { LatinHypercube } from '../distribution-functions/qmc.js';
import { normalDist } from '../families/normal.js';
import { logNormalDist } from '../families/log-normal.js';
import { uniformDist } from '../families/uniform.js';
import { weibullDist } from '../families/weibull.js';
import { _normalQuantileStd } from '../families/scalars.js';
import type { Distribution, SampleNOptions } from '../families/types.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
  assertDoePositiveInt,
  makeInternalRng,
  type DoeSeed,
} from './helpers.js';

/** Optimization criterion for {@link lhsdesign}. */
export type LhsCriterion = 'maximin' | 'correlation' | 'none';

/**
 * Largest `n * p` sample that `lhsdesign` and `lhsnorm` allocate as nested arrays.
 *
 * `lhsdesign(4000, 2500, { criterion: 'none' })` took 354 ms and about 985 MB.
 */
const MAX_LHS_SAMPLE_ELEMENTS = 10_000_000;

/**
 * Largest maximin work `iterations * n * n * p` that `lhsdesign` accepts.
 *
 * `lhsdesign(2000, 2000)` with the default 5 maximin iterations took 18.5 s.
 */
const MAX_LHS_MAXIMIN_WORK = 40_000_000_000;

/** Options for {@link lhsdesign}. */
export interface LhsDesignOptions {
  /**
   * Stratification smoothing (default `'on'`):
   * - `'on'`: random point inside each stratum (`LatinHypercube` with `scramble: true`)
   * - `'off'`: stratum midpoints `(k + 0.5) / n` (`LatinHypercube` with `scramble: false`)
   */
  smooth?: 'on' | 'off';
  /**
   * Space-filling improvement criterion (default `'maximin'`, matching MATLAB `lhsdesign`):
   * - `'maximin'`: maximize minimum pairwise Euclidean distance across `iterations` candidates
   * - `'correlation'`: minimize sum of squared off-diagonal column correlations
   * - `'none'`: return the first stratified LHS draw
   */
  criterion?: LhsCriterion;
  /** Number of candidate LHS iterations to evaluate for `'maximin'` / `'correlation'` (default `5`). */
  iterations?: number;
  /** Deterministic seed for reproducible samples. */
  seed?: DoeSeed;
}

/**
 * Generate an `n x p` Latin Hypercube Sample on `(0, 1)^p` (MATLAB `lhsdesign`),
 * reusing the {@link LatinHypercube} QMC engine.
 *
 * Every column places exactly one point in each of the `n` equiprobable intervals
 * `[k/n, (k+1)/n)`.
 *
 * @param n - Number of sample rows (`>= 1`)
 * @param p - Number of variables / columns (`>= 1`)
 * @param opts - Optional `{ smooth, criterion, iterations, seed }`
 * @returns `n x p` matrix with entries in `(0, 1)`
 */
export function lhsdesign(n: number, p: number, opts?: LhsDesignOptions): number[][] {
  const nRows = assertDoePositiveInt('lhsdesign', 'n', n);
  const nCols = assertDoePositiveInt('lhsdesign', 'p', p);
  if (nRows > MAX_LHS_SAMPLE_ELEMENTS / nCols) {
    throw new RangeError(
      `lhsdesign: result too large (${nRows}×${nCols} exceeds limit of ${MAX_LHS_SAMPLE_ELEMENTS} elements)`
    );
  }
  assertAllocSize('lhsdesign', [nRows, nCols]);

  const smooth = opts?.smooth ?? 'on';
  if (smooth !== 'on' && smooth !== 'off') {
    throw new TypeError("lhsdesign: smooth must be 'on' or 'off'");
  }
  const criterion: LhsCriterion = opts?.criterion ?? 'maximin';
  if (criterion !== 'maximin' && criterion !== 'correlation' && criterion !== 'none') {
    throw new TypeError("lhsdesign: criterion must be 'maximin', 'correlation', or 'none'");
  }
  const iterations =
    opts?.iterations === undefined
      ? 5
      : assertDoePositiveInt('lhsdesign', 'iterations', opts.iterations);
  assertLoopOrder('lhsdesign', 'iterations', iterations);

  const scramble = smooth === 'on';
  const totalIter = criterion === 'none' || nRows <= 1 ? 1 : iterations;
  if (criterion === 'maximin' && nRows > 1) {
    const pairs = (nRows * (nRows - 1)) / 2;
    if (totalIter > MAX_LHS_MAXIMIN_WORK / (pairs * nCols)) {
      throw new RangeError(
        `lhsdesign: maximin search of ${nRows}×${nCols} over ${totalIter} iterations exceeds the supported work limit`
      );
    }
  }
  const rng = makeInternalRng('lhsdesign', opts?.seed);

  let bestSample: number[][] | null = null;
  let bestScore = criterion === 'maximin' ? -Infinity : Infinity;

  for (let it = 0; it < totalIter; it++) {
    const iterSeed =
      opts?.seed !== undefined && opts.seed !== null ? rng.nextInt(0x7fffffff) : null;
    const engine = new LatinHypercube(nCols, { scramble, seed: iterSeed });
    const cand = engine.random(nRows);

    if (criterion === 'none' || nRows <= 1) {
      return cand;
    }

    if (criterion === 'maximin') {
      const score = minPairwiseDistSq(cand);
      if (score > bestScore) {
        bestScore = score;
        bestSample = cand;
      }
    } else {
      const score = sumOffDiagCorrSq(cand);
      if (score < bestScore) {
        bestScore = score;
        bestSample = cand;
      }
    }
  }

  return bestSample!;
}

function minPairwiseDistSq(X: readonly (readonly number[])[]): number {
  const n = X.length;
  const d = X[0].length;
  let minSq = Infinity;
  for (let i = 0; i < n; i++) {
    const xi = X[i];
    for (let j = i + 1; j < n; j++) {
      const xj = X[j];
      let s = 0;
      for (let k = 0; k < d; k++) {
        const diff = xi[k] - xj[k];
        s += diff * diff;
      }
      if (s < minSq) minSq = s;
    }
  }
  return minSq;
}

function sumOffDiagCorrSq(X: readonly (readonly number[])[]): number {
  const n = X.length;
  const d = X[0].length;
  if (d <= 1) return 0;
  const means = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) means[j] += X[i][j];
  }
  for (let j = 0; j < d; j++) means[j] /= n;

  const norms = new Float64Array(d);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) {
      const diff = X[i][j] - means[j];
      norms[j] += diff * diff;
    }
  }

  let total = 0;
  for (let a = 0; a < d; a++) {
    for (let b = a + 1; b < d; b++) {
      const denom = Math.sqrt(norms[a] * norms[b]);
      if (denom === 0) continue;
      let cov = 0;
      for (let i = 0; i < n; i++) {
        cov += (X[i][a] - means[a]) * (X[i][b] - means[b]);
      }
      const r = cov / denom;
      total += r * r;
    }
  }
  return total;
}

/** Options for {@link lhsnorm}. */
export interface LhsNormOptions {
  /**
   * `'on'` (default): random point within each equiprobable normal stratum;
   * `'off'`: midpoint `(rank - 0.5) / n` of each normal stratum.
   */
  smooth?: 'on' | 'off';
  /** Deterministic seed for reproducible samples. */
  seed?: DoeSeed;
}

/**
 * Generate an `n x p` Latin Hypercube sample from a multivariate normal distribution
 * `N(mu, sigma)` (MATLAB `lhsnorm`), reusing {@link LatinHypercube}.
 *
 * Uses rank-correlated Latin Hypercube sampling (MATLAB `lhsnorm` / Iman-Conover): each marginal
 * column places exactly one sample in each of the `n` equiprobable marginal normal strata while
 * matching the target covariance structure `sigma`.
 *
 * @param mu - Mean vector of length `p`
 * @param sigma - Symmetric positive-definite `p x p` covariance matrix
 * @param n - Number of samples (`>= 1`)
 * @param opts - Optional `{ smooth, seed }`
 * @returns `n x p` multivariate normal Latin Hypercube sample matrix
 */
export function lhsnorm(
  mu: readonly number[] | Float64Array,
  sigma: readonly (readonly number[])[],
  n: number,
  opts?: LhsNormOptions
): number[][] {
  const meanVec = assertFiniteVector('lhsnorm', 'mu', mu, 1);
  const p = meanVec.length;
  const covMat = assertFiniteMatrix2D('lhsnorm', 'sigma', sigma, p, p);
  if (covMat.length !== p || covMat[0].length !== p) {
    throw new RangeError(`lhsnorm: sigma must be a ${p}x${p} matrix matching mu length`);
  }
  const nRows = assertDoePositiveInt('lhsnorm', 'n', n);
  if (nRows > MAX_LHS_SAMPLE_ELEMENTS / p) {
    throw new RangeError(
      `lhsnorm: result too large (${nRows}×${p} exceeds limit of ${MAX_LHS_SAMPLE_ELEMENTS} elements)`
    );
  }
  assertAllocSize('lhsnorm', [nRows, p]);
  const smooth = opts?.smooth ?? 'on';
  if (smooth !== 'on' && smooth !== 'off') {
    throw new TypeError("lhsnorm: smooth must be 'on' or 'off'");
  }

  // Validate symmetry and positive definiteness via Cholesky factorization.
  for (let i = 0; i < p; i++) {
    if (covMat[i][i] <= 0) {
      throw new RangeError(`lhsnorm: sigma[${i}][${i}] must be strictly positive`);
    }
    for (let j = i + 1; j < p; j++) {
      if (Math.abs(covMat[i][j] - covMat[j][i]) > 1e-10 * (1 + Math.abs(covMat[i][j]))) {
        throw new RangeError('lhsnorm: sigma must be symmetric');
      }
    }
  }

  let L: number[][];
  try {
    const chol = cholesky(covMat);
    L = chol.L;
  } catch {
    throw new RangeError('lhsnorm: sigma must be symmetric positive definite');
  }

  const rng = makeInternalRng('lhsnorm', opts?.seed);

  // Fast exact path for p = 1 using LatinHypercube directly.
  if (p === 1) {
    const engine = new LatinHypercube(1, {
      scramble: smooth === 'on',
      seed: opts?.seed !== undefined && opts.seed !== null ? rng.nextInt(0x7fffffff) : null,
    });
    const u = engine.random(nRows);
    const sd = Math.sqrt(covMat[0][0]);
    return u.map((row) => [meanVec[0] + sd * _normalQuantileStd(clampProb(row[0]))]);
  }

  // Generate correlated normal template Z * L^T to induce the target rank structure (MATLAB lhsnorm).
  const correlated: number[][] = Array.from({ length: nRows }, () => {
    const z = new Array<number>(p);
    for (let j = 0; j < p; j++) z[j] = rng.normal();
    const row = new Array<number>(p).fill(0);
    for (let i = 0; i < p; i++) {
      let s = 0;
      for (let j = 0; j <= i; j++) s += L[i][j] * z[j];
      row[i] = s;
    }
    return row;
  });

  // For each column, obtain 0-based ranks and map stratified probabilities via inverse normal CDF.
  const out: number[][] = Array.from({ length: nRows }, () => new Array<number>(p));
  for (let j = 0; j < p; j++) {
    const order = Array.from({ length: nRows }, (_, i) => i).sort(
      (a, b) => correlated[a][j] - correlated[b][j]
    );
    const sd = Math.sqrt(covMat[j][j]);
    for (let rank = 0; rank < nRows; rank++) {
      const rowIdx = order[rank];
      const u = smooth === 'on' ? rng.next() : 0.5;
      const prob = clampProb((rank + u) / nRows);
      out[rowIdx][j] = meanVec[j] + sd * _normalQuantileStd(prob);
    }
  }

  return out;
}

function clampProb(p: number): number {
  if (p <= 1e-15) return 1e-15;
  if (p >= 1 - 1e-15) return 1 - 1e-15;
  return p;
}

// =============================================================================
// Mathcad Monte Carlo distribution specifiers & montecarlo() driver
// =============================================================================

/** Distribution specifier returned by {@link Normal}, {@link LogNormal}, {@link Uniform}, {@link Weibull}. */
export interface MonteCarloDistSpec extends Omit<Distribution, 'kind'> {
  /** Distribution family tag (`'Normal'`, `'LogNormal'`, `'Uniform'`, `'Weibull'`). */
  readonly kind: 'Normal' | 'LogNormal' | 'Uniform' | 'Weibull';
  /** Underlying distribution parameter tuple. */
  readonly params: readonly number[];
}

function wrapMonteCarloSpec(
  kind: MonteCarloDistSpec['kind'],
  params: readonly number[],
  dist: Distribution
): MonteCarloDistSpec {
  return {
    ...dist,
    kind,
    params,
    sampleN: (n: number, opts?: SampleNOptions) => dist.sampleN(n, opts),
  };
}

/**
 * Mathcad-compatible Normal distribution specifier for {@link montecarlo}, wrapping
 * {@link normalDist}.
 *
 * @param mu - Mean (default `0`)
 * @param sigma - Standard deviation (default `1`, must be positive)
 * @returns Distribution specifier usable directly with {@link montecarlo} or as a {@link Distribution}
 */
export function Normal(mu = 0, sigma = 1): MonteCarloDistSpec {
  assertDoeFiniteNumber('Normal', 'mu', mu);
  assertDoeFiniteNumber('Normal', 'sigma', sigma);
  return wrapMonteCarloSpec('Normal', [mu, sigma], normalDist(mu, sigma));
}

/**
 * Mathcad-compatible Log-Normal distribution specifier for {@link montecarlo}, wrapping
 * {@link logNormalDist}.
 *
 * @param mu - Mean of the natural logarithm (default `0`)
 * @param sigma - Standard deviation of the natural logarithm (default `1`, must be positive)
 * @returns Distribution specifier usable directly with {@link montecarlo} or as a {@link Distribution}
 */
export function LogNormal(mu = 0, sigma = 1): MonteCarloDistSpec {
  assertDoeFiniteNumber('LogNormal', 'mu', mu);
  assertDoeFiniteNumber('LogNormal', 'sigma', sigma);
  return wrapMonteCarloSpec('LogNormal', [mu, sigma], logNormalDist(mu, sigma));
}

/**
 * Mathcad-compatible Uniform distribution specifier for {@link montecarlo}, wrapping
 * {@link uniformDist}.
 *
 * @param a - Lower bound (default `0`)
 * @param b - Upper bound (default `1`, must be `> a`)
 * @returns Distribution specifier usable directly with {@link montecarlo} or as a {@link Distribution}
 */
export function Uniform(a = 0, b = 1): MonteCarloDistSpec {
  assertDoeFiniteNumber('Uniform', 'a', a);
  assertDoeFiniteNumber('Uniform', 'b', b);
  return wrapMonteCarloSpec('Uniform', [a, b], uniformDist(a, b));
}

/**
 * Mathcad-compatible Weibull distribution specifier for {@link montecarlo}, wrapping
 * {@link weibullDist}.
 *
 * @param shape - Shape parameter `k` (must be positive)
 * @param scale - Scale parameter `lambda` (default `1`, must be positive)
 * @returns Distribution specifier usable directly with {@link montecarlo} or as a {@link Distribution}
 */
export function Weibull(shape: number, scale = 1): MonteCarloDistSpec {
  assertDoeFiniteNumber('Weibull', 'shape', shape);
  assertDoeFiniteNumber('Weibull', 'scale', scale);
  return wrapMonteCarloSpec('Weibull', [shape, scale], weibullDist(shape, scale));
}

/** Options for {@link montecarlo}. */
export interface MonteCarloSimOptions {
  /** Deterministic seed for reproducible Monte Carlo draws. */
  seed?: DoeSeed;
  /**
   * Sampling scheme:
   * - `'random'` (default): independent pseudorandom inverse-CDF sampling
   * - `'lhs'`: stratified Latin Hypercube Sampling via {@link LatinHypercube} for lower variance
   */
  sampling?: 'random' | 'lhs';
}

/** Result returned when {@link montecarlo} propagates samples through a model function `fn`. */
export interface MonteCarloSimResult {
  /** Sampled input matrix (`n x d`). */
  samples: number[][];
  /** Model output vector `fn(samples[i])` (length `n`). */
  outputs: number[];
  /** Mathcad-style combined matrix (`n x (d + 1)`) with columns `[x_1, ..., x_d, fn(x)]`. */
  combined: number[][];
  /** Sample mean of `outputs`. */
  mean: number;
  /** Sample standard deviation (`ddof = 1`) of `outputs`. */
  std: number;
  /** Minimum output value. */
  min: number;
  /** Maximum output value. */
  max: number;
  /** Selected empirical quantiles (`p5`, `p25`, `p50`, `p75`, `p95`). */
  quantiles: { p5: number; p25: number; p50: number; p75: number; p95: number };
}

function isDistLike(v: unknown): v is Distribution | MonteCarloDistSpec {
  return (
    v !== null &&
    typeof v === 'object' &&
    typeof Reflect.get(v, 'quantile') === 'function' &&
    typeof Reflect.get(v, 'sample') === 'function'
  );
}

function drawMonteCarloMatrix(
  specs: readonly (Distribution | MonteCarloDistSpec)[],
  n: number,
  opts?: MonteCarloSimOptions
): number[][] {
  if (!Array.isArray(specs) || specs.length === 0) {
    throw new RangeError('montecarlo: distribution specs must be a non-empty array');
  }
  const d = specs.length;
  for (let j = 0; j < d; j++) {
    if (!isDistLike(specs[j])) {
      throw new TypeError(
        `montecarlo: specs[${j}] must be a distribution specifier (Normal, LogNormal, Uniform, Weibull, or *Dist)`
      );
    }
  }
  const nRows = assertDoePositiveInt('montecarlo', 'n', n);
  const sampling = opts?.sampling ?? 'random';
  if (sampling !== 'random' && sampling !== 'lhs') {
    throw new TypeError("montecarlo: sampling must be 'random' or 'lhs'");
  }

  let uMat: number[][];
  if (sampling === 'lhs') {
    const engine = new LatinHypercube(d, {
      scramble: true,
      seed: opts?.seed ?? null,
    });
    uMat = engine.random(nRows);
  } else {
    const rng = makeInternalRng('montecarlo', opts?.seed);
    uMat = Array.from({ length: nRows }, () => Array.from({ length: d }, () => rng.next()));
  }

  const samples: number[][] = Array.from({ length: nRows }, (_, i) => {
    const row = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      row[j] = specs[j].quantile(clampProb(uMat[i][j]));
    }
    return row;
  });
  return samples;
}

function sortedQuantile(sorted: readonly number[], p: number): number {
  const n = sorted.length;
  if (n === 1) return sorted[0];
  const idx = p * (n - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  return sorted[lo] + (idx - lo) * (sorted[hi] - sorted[lo]);
}

/**
 * Generate a Monte Carlo parameter sample matrix or propagate parameter distributions through
 * a model function `fn` (Mathcad `montecarlo`).
 *
 * Supports two calling conventions:
 * 1. Sample-matrix form: `montecarlo(specs, n, opts?)` -> returns an `n x d` sample matrix where
 *    column `j` is drawn from `specs[j]` (`Normal`, `LogNormal`, `Uniform`, `Weibull`, or any `*Dist`).
 * 2. Model-propagation form: `montecarlo(fn, n, specs, opts?)` -> draws `n` input rows, evaluates
 *    `y_i = fn(x_i)`, and returns `{ samples, outputs, combined, mean, std, min, max, quantiles }`.
 *
 * @param fnOrSpecs - Model function `(x: number[]) => number` or array of distribution specifiers
 * @param n - Number of Monte Carlo trials (`>= 1`)
 * @param specsOrOpts - Distribution specifiers array (when first arg is `fn`) or options
 * @param opts - Options (`{ seed, sampling }`) when first arg is `fn`
 * @returns `number[][]` sample matrix or {@link MonteCarloSimResult}
 */
export function montecarlo(
  specs: readonly (Distribution | MonteCarloDistSpec)[],
  n: number,
  opts?: MonteCarloSimOptions
): number[][];
export function montecarlo(
  fn: (row: number[]) => number,
  n: number,
  specs: readonly (Distribution | MonteCarloDistSpec)[],
  opts?: MonteCarloSimOptions
): MonteCarloSimResult;
export function montecarlo(
  fnOrSpecs: readonly (Distribution | MonteCarloDistSpec)[] | ((row: number[]) => number),
  n: number,
  specsOrOpts?: readonly (Distribution | MonteCarloDistSpec)[] | MonteCarloSimOptions,
  opts?: MonteCarloSimOptions
): number[][] | MonteCarloSimResult {
  if (typeof fnOrSpecs === 'function') {
    if (!Array.isArray(specsOrOpts)) {
      throw new TypeError(
        'montecarlo: third argument must be an array of distribution specifiers when first argument is a function'
      );
    }
    const samples = drawMonteCarloMatrix(specsOrOpts, n, opts);
    const nRows = samples.length;
    const outputs = new Array<number>(nRows);
    const combined: number[][] = new Array(nRows);
    let sum = 0;
    let minVal = Infinity;
    let maxVal = -Infinity;

    for (let i = 0; i < nRows; i++) {
      const y = fnOrSpecs(samples[i]);
      if (typeof y !== 'number' || !Number.isFinite(y)) {
        throw new RangeError(`montecarlo: model function returned non-finite value at trial ${i}`);
      }
      outputs[i] = y;
      combined[i] = [...samples[i], y];
      sum += y;
      if (y < minVal) minVal = y;
      if (y > maxVal) maxVal = y;
    }

    const mean = sum / nRows;
    let ss = 0;
    for (let i = 0; i < nRows; i++) {
      const diff = outputs[i] - mean;
      ss += diff * diff;
    }
    const std = nRows > 1 ? Math.sqrt(ss / (nRows - 1)) : 0;
    const sorted = outputs.slice().sort((a, b) => a - b);

    return {
      samples,
      outputs,
      combined,
      mean,
      std,
      min: minVal,
      max: maxVal,
      quantiles: {
        p5: sortedQuantile(sorted, 0.05),
        p25: sortedQuantile(sorted, 0.25),
        p50: sortedQuantile(sorted, 0.5),
        p75: sortedQuantile(sorted, 0.75),
        p95: sortedQuantile(sorted, 0.95),
      },
    };
  }

  if (!Array.isArray(fnOrSpecs)) {
    throw new TypeError(
      'montecarlo: first argument must be an array of distribution specifiers or a model function'
    );
  }
  const options: MonteCarloSimOptions | undefined = isMonteCarloSimOptions(specsOrOpts)
    ? specsOrOpts
    : opts;
  return drawMonteCarloMatrix(fnOrSpecs, n, options);
}

function isMonteCarloSimOptions(v: unknown): v is MonteCarloSimOptions {
  return v !== undefined && v !== null && typeof v === 'object' && !Array.isArray(v);
}
