import {
  cdist,
  resolveDistanceMetric,
  type DistanceMetric,
  type PairwiseDistanceOptions,
} from './distance-metrics.js';
import {
  assertFiniteMatrix,
  assertSpatialFiniteVector,
  choleskyFactor,
  columnVariances,
  isArrayLike1D,
  makeSpatialRng,
  sampleCovarianceMatrix,
  sampleStandardNormal,
  shuffleInPlace,
  solveLowerTriangular,
  validateSpatialMatrix,
  validateNumericVector,
  type SpatialSeed,
} from './validation.js';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';

/** Options for uniform white-noise generation via {@link whiten}(n, opts). */
export interface WhitenNoiseOptions {
  /** Deterministic integer seed for Mulberry32 PRNG. */
  seed?: number;
  /** Lower bound (default `-1`). */
  min?: number;
  /** Upper bound (default `1`). */
  max?: number;
}

/** Result of vector quantization ({@link vq} / {@link pyVq}). */
export interface VqResult {
  /** Nearest codebook centroid index (`0..k-1`) for each observation. */
  code: number[];
  /** Euclidean distance from each observation to its assigned centroid. */
  dist: number[];
}

/** Initialization mode for {@link kmeans2}. */
export type KMeans2Init = 'random' | 'points' | '++' | 'matrix';

/** Empty-cluster handling strategy for {@link kmeans2}. */
export type KMeans2Missing = 'warn' | 'raise' | 'ignore';

/** Options for {@link kmeans2}. */
export interface KMeans2Options {
  /** Number of k-means iterations (default `10`). */
  iter?: number;
  /** Convergence threshold kept for SciPy signature compatibility (default `1e-5`). */
  thresh?: number;
  /** Initialization method: `'random'` (default), `'points'`, `'++'`, or `'matrix'`. */
  minit?: KMeans2Init;
  /** Empty-cluster policy: `'warn'` (default), `'raise'`, or `'ignore'`. */
  missing?: KMeans2Missing;
  /** Whether to validate finiteness of input arrays (default `true`). */
  checkFinite?: boolean;
  /** Optional random seed for deterministic initialization. */
  seed?: SpatialSeed;
}

/** Result of {@link kmeans2} on 2-D observation matrices. */
export interface KMeans2Result {
  /** Final cluster centroids (`k × d`). */
  centroids: number[][];
  /** Cluster assignment index (`0..k-1`) for each observation. */
  labels: number[];
}

/** Algorithm selector for {@link kmedoids}. */
export type KMedoidsAlgorithm = 'pam' | 'small' | 'large';

/** Initialization strategy for {@link kmedoids}. */
export type KMedoidsStart = 'plus' | 'sample' | 'cluster' | readonly number[];

/** Options for {@link kmedoids}. */
export interface KMedoidsOptions extends PairwiseDistanceOptions {
  /** Pairwise distance metric (default `'sqeuclidean'`, matching MATLAB `kmedoids`). */
  distance?: DistanceMetric;
  /** Optimization algorithm: `'pam'` (default), `'small'`, or `'large'`. */
  algorithm?: KMedoidsAlgorithm;
  /** Number of random restarts; the lowest-cost solution is returned (default `1`). */
  replicates?: number;
  /** Maximum iterations per replicate (default `100`). */
  maxIter?: number;
  /** Medoid initialization strategy or explicit 0-based initial medoid indices (default `'plus'`). */
  start?: KMedoidsStart;
  /** Optional random seed for reproducibility. */
  seed?: SpatialSeed;
}

/** Result of {@link kmedoids}. */
export interface KMedoidsResult {
  /** 0-based cluster index (`0..k-1`) for each observation. */
  labels: number[];
  /** Selected medoid coordinates (`k × d`). */
  medoids: number[][];
  /** 0-based row indices into `X` of the selected medoids. */
  medoidIndices: number[];
  /** Within-cluster sum of point-to-medoid distances for each cluster. */
  sumd: number[];
  /** Total clustering cost `sum(sumd)`. */
  totalCost: number;
  /** `n × k` matrix of distances from each observation to each medoid. */
  distances: number[][];
  /** Number of iterations executed in the winning replicate. */
  iterations: number;
  /** Whether the winning replicate reached a local optimum before `maxIter`. */
  converged: boolean;
}

/** Covariance parameterization for {@link fitgmdist}. */
export type GmmCovarianceType = 'full' | 'diagonal';

/** Custom starting parameters for {@link fitgmdist}. */
export interface FitGmDistStart {
  /** Initial component means (`k × d`). */
  means: readonly (readonly number[])[];
  /** Optional initial component covariances (`k × d × d` full or `k × d` diagonal). */
  covariances?: readonly (readonly (readonly number[])[])[] | readonly (readonly number[])[];
  /** Optional initial mixing proportions (length `k`, positive, summing to 1). */
  weights?: readonly number[];
}

/** Options for {@link fitgmdist}. */
export interface FitGmDistOptions {
  /** Covariance matrix structure: `'full'` (default) or `'diagonal'`. */
  covarianceType?: GmmCovarianceType;
  /** If `true`, all components share a single pooled covariance matrix (default `false`). */
  sharedCovariance?: boolean;
  /** Non-negative diagonal ridge added to covariance matrices for numerical stability (default `0`). */
  regularizationValue?: number;
  /** Number of EM restarts; the highest log-likelihood model is returned (default `1`). */
  replicates?: number;
  /** Maximum EM iterations per replicate (default `100`). */
  maxIter?: number;
  /** Relative log-likelihood convergence tolerance (default `1e-6`). */
  tol?: number;
  /** Initialization strategy (`'plus'` default, `'randSample'`, or explicit starting parameters). */
  start?: 'plus' | 'randSample' | FitGmDistStart;
  /** Optional random seed for reproducible EM initialization. */
  seed?: SpatialSeed;
}

/** Result of calling `model.cluster(points)` on a fitted {@link GaussianMixtureModel}. */
export interface GmmClusterResult {
  /** 0-based component index (`0..k-1`) with highest posterior probability per row. */
  labels: number[];
  /** Negative log-likelihood `-sum_i log p(x_i)` evaluated on `points`. */
  negativeLogLikelihood: number;
  /** `m × k` matrix of posterior component probabilities. */
  posterior: number[][];
  /** Length-`m` vector of log mixture densities `log p(x_i)`. */
  logPdf: number[];
  /** `m × k` matrix of squared Mahalanobis distances `(x_i - mu_c)^T Sigma_c^{-1} (x_i - mu_c)`. */
  mahalanobis: number[][];
}

/** Fitted Gaussian Mixture Model returned by {@link fitgmdist}. */
export interface GaussianMixtureModel {
  /** Number of Gaussian components `k`. */
  readonly k: number;
  /** Feature dimensionality `d`. */
  readonly d: number;
  /** Mixing proportions of length `k` summing to 1. */
  readonly weights: number[];
  /** Component mean vectors (`k × d`). */
  readonly means: number[][];
  /** Component covariance matrices (`k` matrices of shape `d × d`). */
  readonly covariances: number[][][];
  /** Covariance structure (`'full'` or `'diagonal'`). */
  readonly covarianceType: GmmCovarianceType;
  /** Whether components share a single pooled covariance matrix. */
  readonly sharedCovariance: boolean;
  /** Maximized log-likelihood on the training data. */
  readonly logLikelihood: number;
  /** Negative log-likelihood (`-logLikelihood`). */
  readonly negativeLogLikelihood: number;
  /** Akaike Information Criterion `2 * numParameters - 2 * logLikelihood`. */
  readonly aic: number;
  /** Bayesian Information Criterion `numParameters * log(n) - 2 * logLikelihood`. */
  readonly bic: number;
  /** Total number of free model parameters. */
  readonly numParameters: number;
  /** Number of EM iterations executed in the winning replicate. */
  readonly iterations: number;
  /** Whether the EM algorithm converged within `tol` before `maxIter`. */
  readonly converged: boolean;
  /** Evaluates the mixture probability density at each row of `points`. */
  pdf(points: readonly (readonly number[])[]): number[];
  /** Evaluates the `m × k` posterior component responsibilities for each row of `points`. */
  posterior(points: readonly (readonly number[])[]): number[][];
  /** Evaluates the `m × k` squared Mahalanobis distances to each component. */
  mahalanobis(points: readonly (readonly number[])[]): number[][];
  /** Assigns each row of `points` to its maximum-posterior component and returns diagnostics. */
  cluster(points: readonly (readonly number[])[]): GmmClusterResult;
}

/** Squared Euclidean distance between two equal-length rows. */
function sqDistRow(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    s += d * d;
  }
  return s;
}

function makeWhitenNoiseRng(seed: number | undefined): () => number {
  if (seed === undefined) {
    return () => {
      const u = Math.random();
      return u === 0 ? 1e-16 : u;
    };
  }
  if (typeof seed !== 'number' || !Number.isFinite(seed)) {
    throw new TypeError(`whiten: seed must be a finite number`);
  }
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return u === 0 ? 1e-16 : u;
  };
}

/**
 * Overloaded `whiten`:
 * - **Noise form (`whiten(n, opts?)`, Mathcad parity):** generates a length-`n` uniform
 *   white-noise vector in `[min, max]` (default `[-1, 1]`).
 * - **Matrix form (`whiten(obs, checkFinite?)`, SciPy `scipy.cluster.vq.whiten` parity):**
 *   normalizes each feature column of an `n × d` observation matrix by its population
 *   standard deviation (`ddof = 0`), leaving zero-variance columns unchanged.
 *
 * @param obsOrN - Observation matrix (`n × d`) or noise vector length `n`
 * @param checkFiniteOrOpts - `checkFinite` boolean (matrix form) or `{ seed?, min?, max? }` (noise form)
 * @returns Whitened `n × d` matrix or length-`n` uniform white-noise vector
 */
export function whiten(n: number, opts?: WhitenNoiseOptions): number[];
export function whiten(obs: readonly (readonly number[])[], checkFinite?: boolean): number[][];
export function whiten(
  obsOrN: number | readonly (readonly number[])[],
  checkFiniteOrOpts?: boolean | WhitenNoiseOptions
): number[] | number[][] {
  if (typeof obsOrN === 'number') {
    const n = obsOrN;
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError(`whiten: length n must be a non-negative integer, got ${n}`);
    }
    assertAllocSize('whiten', [n]);
    const opts =
      checkFiniteOrOpts !== undefined && typeof checkFiniteOrOpts === 'object'
        ? checkFiniteOrOpts
        : undefined;
    const min = opts?.min ?? -1;
    const max = opts?.max ?? 1;
    if (typeof min !== 'number' || !Number.isFinite(min)) {
      throw new TypeError('whiten: min must be a finite number');
    }
    if (typeof max !== 'number' || !Number.isFinite(max)) {
      throw new TypeError('whiten: max must be a finite number');
    }
    if (min > max) throw new RangeError(`whiten: min (${min}) must be <= max (${max})`);
    if (n === 0) return [];
    const rng = makeWhitenNoiseRng(opts?.seed);
    const span = max - min;
    const out = new Array<number>(n);
    for (let i = 0; i < n; i++) out[i] = min + span * rng();
    return out;
  }

  const checkFinite = typeof checkFiniteOrOpts === 'boolean' ? checkFiniteOrOpts : true;
  const rows = validateSpatialMatrix(obsOrN, 'whiten', 'obs');
  if (checkFinite) assertFiniteMatrix(rows, 'whiten', 'obs');
  const n = rows.length;
  const d = rows[0].length;
  const vars = columnVariances(rows, 0);
  const stds = vars.map((v) => {
    const s = Math.sqrt(v);
    return s === 0 ? 1 : s;
  });
  const out = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(d);
    for (let j = 0; j < d; j++) {
      row[j] = rows[i][j] / stds[j];
    }
    out[i] = row;
  }
  return out;
}

/** Normalizes 1-D or 2-D vector quantization inputs to matched 2-D row arrays. */
function normalizeVqInputs(
  obs: readonly number[] | readonly (readonly number[])[],
  codeBook: readonly number[] | readonly (readonly number[])[],
  checkFinite: boolean,
  fnName: string
): { obsRows: number[][]; cbRows: number[][] } {
  if (!isArrayLike1D(obs) || !isArrayLike1D(codeBook)) {
    throw new TypeError(`${fnName}: obs and codeBook must be 1-D or 2-D numeric arrays`);
  }
  const obsIs2D = Array.isArray(obs) && obs.length > 0 && isArrayLike1D(obs[0]);
  const cbIs2D = Array.isArray(codeBook) && codeBook.length > 0 && isArrayLike1D(codeBook[0]);
  if (obsIs2D !== cbIs2D) {
    throw new RangeError(`${fnName}: observation and codeBook should have the same rank`);
  }
  let obsRows: number[][];
  let cbRows: number[][];
  if (obsIs2D) {
    obsRows = validateSpatialMatrix(obs, fnName, 'obs');
    cbRows = validateSpatialMatrix(codeBook, fnName, 'codeBook');
  } else {
    const obsVec = validateNumericVector(obs, fnName, 'obs');
    const cbVec = validateNumericVector(codeBook, fnName, 'codeBook');
    if (obsVec.length === 0 || cbVec.length === 0) {
      throw new RangeError(`${fnName}: obs and codeBook must not be empty`);
    }
    obsRows = obsVec.map((v) => [v]);
    cbRows = cbVec.map((v) => [v]);
  }
  if (checkFinite) {
    assertFiniteMatrix(obsRows, fnName, 'obs');
    assertFiniteMatrix(cbRows, fnName, 'codeBook');
  }
  if (obsRows[0].length !== cbRows[0].length) {
    throw new RangeError(
      `${fnName}: obs and codeBook must have the same number of columns (${obsRows[0].length} vs ${cbRows[0].length})`
    );
  }
  return { obsRows, cbRows };
}

/**
 * Assigns each observation in `obs` to its nearest Euclidean centroid in `codeBook`.
 *
 * Matches `scipy.cluster.vq.vq(obs, code_book, check_finite=True)`.
 *
 * @param obs - Observation vectors (`n × d` or 1-D length `n`)
 * @param codeBook - Centroid codebook (`k × d` or 1-D length `k`)
 * @param checkFinite - Whether to reject NaN/Infinity entries (default `true`)
 * @returns `{ code, dist }` containing nearest centroid indices and Euclidean distances
 */
export function vq(
  obs: readonly number[] | readonly (readonly number[])[],
  codeBook: readonly number[] | readonly (readonly number[])[],
  checkFinite = true
): VqResult {
  const { obsRows, cbRows } = normalizeVqInputs(obs, codeBook, checkFinite, 'vq');
  const n = obsRows.length;
  const k = cbRows.length;
  const code = new Array<number>(n);
  const dist = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const row = obsRows[i];
    let bestC = 0;
    let bestD2 = Infinity;
    for (let c = 0; c < k; c++) {
      const d2 = sqDistRow(row, cbRows[c]);
      if (d2 < bestD2) {
        bestD2 = d2;
        bestC = c;
      }
    }
    code[i] = bestC;
    dist[i] = Math.sqrt(bestD2);
  }
  return { code, dist };
}

/**
 * Reference pure-JavaScript vector quantization built directly on {@link cdist}, matching
 * `scipy.cluster.vq.py_vq(obs, code_book, check_finite=True)`.
 *
 * @param obs - Observation vectors (`n × d` or 1-D length `n`)
 * @param codeBook - Centroid codebook (`k × d` or 1-D length `k`)
 * @param checkFinite - Whether to reject NaN/Infinity entries (default `true`)
 * @returns `{ code, dist }` containing nearest centroid indices and Euclidean distances
 */
export function pyVq(
  obs: readonly number[] | readonly (readonly number[])[],
  codeBook: readonly number[] | readonly (readonly number[])[],
  checkFinite = true
): VqResult {
  const { obsRows, cbRows } = normalizeVqInputs(obs, codeBook, checkFinite, 'pyVq');
  const mat = cdist(obsRows, cbRows, 'euclidean');
  const n = mat.length;
  const k = cbRows.length;
  const code = new Array<number>(n);
  const dist = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const dRow = mat[i];
    let bestC = 0;
    let bestD = dRow[0];
    for (let c = 1; c < k; c++) {
      if (dRow[c] < bestD) {
        bestD = dRow[c];
        bestC = c;
      }
    }
    code[i] = bestC;
    dist[i] = bestD;
  }
  return { code, dist };
}

/** Selects `k` initial centroids via k-means++ (D^2 weighted sampling). */
export function kmeansPlusPlusSeeds(
  data: readonly (readonly number[])[],
  k: number,
  rng: () => number,
  distFn: (a: readonly number[], b: readonly number[]) => number = sqDistRow
): number[][] {
  const n = data.length;
  const first = Math.floor(rng() * n);
  const centroids: number[][] = [data[first].slice()];
  const minD2 = new Float64Array(n).fill(Infinity);

  for (let c = 1; c < k; c++) {
    const latest = centroids[c - 1];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const d = distFn(data[i], latest);
      const d2 = d >= 0 ? d : 0;
      if (d2 < minD2[i]) minD2[i] = d2;
      total += minD2[i];
    }
    if (!(total > 0) || !Number.isFinite(total)) {
      const pick = Math.floor(rng() * n);
      centroids.push(data[pick].slice());
      continue;
    }
    const target = rng() * total;
    let acc = 0;
    let chosen = n - 1;
    for (let i = 0; i < n; i++) {
      acc += minD2[i];
      if (acc >= target) {
        chosen = i;
        break;
      }
    }
    centroids.push(data[chosen].slice());
  }
  return centroids;
}

/** Initializes `k` centroids from `N(mean, cov)` matching SciPy `kmeans2(..., minit='random')`. */
function kmeans2RandomInit(
  data: readonly (readonly number[])[],
  k: number,
  rng: () => number
): number[][] {
  const n = data.length;
  const d = data[0].length;
  const mean = new Array<number>(d).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < d; j++) mean[j] += data[i][j] / n;
  }
  const cov = sampleCovarianceMatrix(data, 0);
  const L = choleskyFactor(cov);
  const vars = columnVariances(data, 0);
  const centroids = new Array<number[]>(k);
  for (let c = 0; c < k; c++) {
    const z = Array.from({ length: d }, () => sampleStandardNormal(rng));
    const row = new Array<number>(d);
    if (L !== null) {
      for (let i = 0; i < d; i++) {
        let s = mean[i];
        for (let j = 0; j <= i; j++) s += L[i][j] * z[j];
        row[i] = s;
      }
    } else {
      for (let i = 0; i < d; i++) {
        row[i] = mean[i] + Math.sqrt(Math.max(0, vars[i])) * z[i];
      }
    }
    centroids[c] = row;
  }
  return centroids;
}

/**
 * Classifies observations into `k` clusters using the k-means algorithm with SciPy
 * initialization (`'random'`, `'points'`, `'++'`, `'matrix'`) and empty-cluster policies
 * (`'warn'`, `'raise'`, `'ignore'`).
 *
 * Matches `scipy.cluster.vq.kmeans2`.
 *
 * @param data - Observation matrix (`n × d`)
 * @param kOrCentroids - Number of clusters `k` or initial centroid matrix (`k × d`)
 * @param opts - Optional `iter`, `thresh`, `minit`, `missing`, `checkFinite`, and `seed`
 * @returns `{ centroids, labels }` containing the `k × d` centroid matrix and length-`n` label vector
 */
export function kmeans2(
  data: readonly (readonly number[])[],
  kOrCentroids: number | readonly (readonly number[])[],
  opts: KMeans2Options = {}
): KMeans2Result {
  const iter = opts.iter ?? 10;
  const minit: KMeans2Init = opts.minit ?? 'random';
  const missing: KMeans2Missing = opts.missing ?? 'warn';
  const checkFinite = opts.checkFinite ?? true;

  if (!Number.isInteger(iter) || iter < 1) {
    throw new RangeError(`kmeans2: invalid iter (${iter}), must be a positive integer`);
  }
  if (missing !== 'warn' && missing !== 'raise' && missing !== 'ignore') {
    throw new RangeError(`kmeans2: unknown missing method '${String(missing)}'`);
  }

  const rows = validateSpatialMatrix(data, 'kmeans2', 'data');
  if (checkFinite) assertFiniteMatrix(rows, 'kmeans2', 'data');
  const n = rows.length;
  const d = rows[0].length;
  const rng = makeSpatialRng(opts.seed);

  let codeBook: number[][];
  if (Array.isArray(kOrCentroids)) {
    const initMat = validateSpatialMatrix(kOrCentroids, 'kmeans2', 'k');
    if (checkFinite) assertFiniteMatrix(initMat, 'kmeans2', 'k');
    if (initMat[0].length !== d) {
      throw new RangeError('kmeans2: initial centroid matrix dimension does not match data');
    }
    codeBook = initMat.map((r) => r.slice());
  } else {
    if (typeof kOrCentroids !== 'number' || !Number.isFinite(kOrCentroids)) {
      throw new TypeError('kmeans2: k must be a positive integer or centroid matrix');
    }
    const k = Math.floor(kOrCentroids);
    if (k < 1) {
      throw new RangeError(`kmeans2: cannot ask kmeans2 for ${k} clusters`);
    }
    if (minit === 'matrix') {
      throw new RangeError("kmeans2: minit='matrix' requires an explicit centroid matrix for k");
    }
    if (minit === 'random') {
      codeBook = kmeans2RandomInit(rows, k, rng);
    } else if (minit === 'points') {
      if (k > n) {
        throw new RangeError("kmeans2: k exceeds number of observations for minit='points'");
      }
      const perm = Array.from({ length: n }, (_, i) => i);
      shuffleInPlace(perm, rng);
      codeBook = perm.slice(0, k).map((idx) => rows[idx].slice());
    } else if (minit === '++') {
      codeBook = kmeansPlusPlusSeeds(rows, k, rng);
    } else {
      throw new RangeError(`kmeans2: unknown init method '${String(minit)}'`);
    }
  }

  const nc = codeBook.length;
  let labels = new Array<number>(n).fill(0);

  for (let step = 0; step < iter; step++) {
    labels = vq(rows, codeBook, false).code;
    const sums = Array.from({ length: nc }, () => new Array<number>(d).fill(0));
    const counts = new Int32Array(nc);
    for (let i = 0; i < n; i++) {
      const c = labels[i];
      counts[c] += 1;
      const row = rows[i];
      const acc = sums[c];
      for (let j = 0; j < d; j++) acc[j] += row[j];
    }
    for (let c = 0; c < nc; c++) {
      if (counts[c] === 0) {
        if (missing === 'raise') {
          throw new RangeError('kmeans2: one of the clusters is empty');
        }
        // 'warn' and 'ignore' preserve the previous centroid
        continue;
      }
      const inv = 1 / counts[c];
      for (let j = 0; j < d; j++) codeBook[c][j] = sums[c][j] * inv;
    }
  }

  return { centroids: codeBook, labels };
}

/** Selects `k` distinct initial medoid indices from `0..n-1`. */
function initMedoidIndices(
  D: readonly (readonly number[])[],
  k: number,
  start: KMedoidsStart,
  rng: () => number
): number[] {
  const n = D.length;
  if (Array.isArray(start)) {
    if (start.length !== k) {
      throw new RangeError(`kmedoids: start index array must have length k (${k})`);
    }
    const seen = new Set<number>();
    const idx = new Array<number>(k);
    for (let i = 0; i < k; i++) {
      const v = start[i];
      if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= n) {
        throw new RangeError(`kmedoids: invalid initial medoid index ${String(v)}`);
      }
      if (seen.has(v)) {
        throw new RangeError('kmedoids: initial medoid indices must be distinct');
      }
      seen.add(v);
      idx[i] = v;
    }
    return idx;
  }

  if (start === 'sample') {
    const perm = Array.from({ length: n }, (_, i) => i);
    shuffleInPlace(perm, rng);
    return perm.slice(0, k);
  }

  // 'plus' (k-medoids++) and 'cluster' (default D^2-like weighted seeding)
  const chosen: number[] = [Math.floor(rng() * n)];
  const inChosen = new Uint8Array(n);
  inChosen[chosen[0]] = 1;
  const minDist = new Float64Array(n).fill(Infinity);

  for (let c = 1; c < k; c++) {
    const latest = chosen[c - 1];
    let total = 0;
    for (let i = 0; i < n; i++) {
      const distVal = Math.max(0, D[i][latest]);
      if (distVal < minDist[i]) minDist[i] = distVal;
      if (inChosen[i] === 0) total += minDist[i];
    }
    let pick = -1;
    if (total > 0 && Number.isFinite(total)) {
      const target = rng() * total;
      let acc = 0;
      for (let i = 0; i < n; i++) {
        if (inChosen[i] === 1) continue;
        acc += minDist[i];
        if (acc >= target) {
          pick = i;
          break;
        }
      }
    }
    if (pick === -1) {
      for (let i = 0; i < n; i++) {
        if (inChosen[i] === 0) {
          pick = i;
          break;
        }
      }
    }
    chosen.push(pick);
    inChosen[pick] = 1;
  }
  return chosen;
}

/** Runs PAM (Partitioning Around Medoids) swap refinement on a precomputed `n × n` distance matrix. */
function runPamSwap(
  D: readonly (readonly number[])[],
  initMedoids: readonly number[],
  maxIter: number
): { medoidIndices: number[]; iterations: number; converged: boolean } {
  const n = D.length;
  const k = initMedoids.length;
  const medoids = initMedoids.slice();
  const isMedoid = new Uint8Array(n);
  for (let c = 0; c < k; c++) isMedoid[medoids[c]] = 1;

  const nearestSlot = new Int32Array(n);
  const d1 = new Float64Array(n);
  const d2 = new Float64Array(n);

  let iterations = 0;
  let converged = false;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    // Compute nearest & second-nearest medoid for every point
    for (let i = 0; i < n; i++) {
      let bestC = 0;
      let bestD = Infinity;
      let secD = Infinity;
      const row = D[i];
      for (let c = 0; c < k; c++) {
        const dist = row[medoids[c]];
        if (dist < bestD) {
          secD = bestD;
          bestD = dist;
          bestC = c;
        } else if (dist < secD) {
          secD = dist;
        }
      }
      nearestSlot[i] = bestC;
      d1[i] = bestD;
      d2[i] = secD;
    }

    let bestDelta = -1e-12;
    let bestSwapC = -1;
    let bestSwapH = -1;

    for (let c = 0; c < k; c++) {
      for (let h = 0; h < n; h++) {
        if (isMedoid[h] === 1) continue;
        let delta = 0;
        for (let i = 0; i < n; i++) {
          const dih = D[i][h];
          if (nearestSlot[i] === c) {
            delta += (dih < d2[i] ? dih : d2[i]) - d1[i];
          } else if (dih < d1[i]) {
            delta += dih - d1[i];
          }
        }
        if (delta < bestDelta) {
          bestDelta = delta;
          bestSwapC = c;
          bestSwapH = h;
        }
      }
    }

    if (bestSwapC === -1) {
      converged = true;
      break;
    }
    isMedoid[medoids[bestSwapC]] = 0;
    medoids[bestSwapC] = bestSwapH;
    isMedoid[bestSwapH] = 1;
  }

  return { medoidIndices: medoids, iterations, converged };
}

/** Runs Park & Jun (2009) alternating medoid update (`algorithm = 'small'`). */
function runSmallMedoids(
  D: readonly (readonly number[])[],
  initMedoids: readonly number[],
  maxIter: number
): { medoidIndices: number[]; iterations: number; converged: boolean } {
  const n = D.length;
  const k = initMedoids.length;
  const medoids = initMedoids.slice();
  const labels = new Int32Array(n);
  let iterations = 0;
  let converged = false;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    for (let i = 0; i < n; i++) {
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = D[i][medoids[c]];
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      labels[i] = bestC;
    }

    let changed = false;
    for (let c = 0; c < k; c++) {
      const members: number[] = [];
      for (let i = 0; i < n; i++) {
        if (labels[i] === c) members.push(i);
      }
      if (members.length === 0) continue;
      let bestIdx = medoids[c];
      let bestCost = Infinity;
      for (let a = 0; a < members.length; a++) {
        const cand = members[a];
        let cost = 0;
        const row = D[cand];
        for (let b = 0; b < members.length; b++) cost += row[members[b]];
        if (cost < bestCost) {
          bestCost = cost;
          bestIdx = cand;
        }
      }
      if (bestIdx !== medoids[c]) {
        medoids[c] = bestIdx;
        changed = true;
      }
    }
    if (!changed) {
      converged = true;
      break;
    }
  }
  return { medoidIndices: medoids, iterations, converged };
}

/**
 * Partitions observations `X` into `k` clusters around actual data points (medoids) using
 * PAM (Partitioning Around Medoids), fast alternating medoids (`'small'`), or CLARA-style
 * subsampling (`'large'`).
 *
 * Matches MATLAB `kmedoids`.
 *
 * @param X - Observation matrix (`n × d`)
 * @param k - Number of clusters (`1 <= k <= n`)
 * @param opts - Optional distance metric, algorithm, replicates, maxIter, start, and seed
 * @returns A {@link KMedoidsResult} with `labels`, `medoids`, `medoidIndices`, `sumd`, `totalCost`, `distances`, `iterations`, and `converged`
 */
export function kmedoids(
  X: readonly (readonly number[])[],
  k: number,
  opts: KMedoidsOptions = {}
): KMedoidsResult {
  const rows = validateSpatialMatrix(X, 'kmedoids', 'X');
  assertFiniteMatrix(rows, 'kmedoids', 'X');
  const n = rows.length;
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('kmedoids: k must be a positive integer');
  }
  if (k > n) {
    throw new RangeError(`kmedoids: k (${k}) exceeds number of observations (${n})`);
  }

  const metric: DistanceMetric = opts.distance ?? 'sqeuclidean';
  const algorithm: KMedoidsAlgorithm = opts.algorithm ?? 'pam';
  const replicates = opts.replicates ?? 1;
  const maxIter = opts.maxIter ?? 100;
  const start: KMedoidsStart = opts.start ?? 'plus';

  if (algorithm !== 'pam' && algorithm !== 'small' && algorithm !== 'large') {
    throw new RangeError(`kmedoids: unknown algorithm '${String(algorithm)}'`);
  }
  if (!Number.isInteger(replicates) || replicates < 1) {
    throw new RangeError('kmedoids: replicates must be a positive integer');
  }
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('kmedoids: maxIter must be a positive integer');
  }

  const distFn = resolveDistanceMetric(metric, rows, opts, 'kmedoids');
  const rng = makeSpatialRng(opts.seed);

  // Full n×n pairwise distance matrix for pam / small (and for large when small enough)
  const D: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const val = distFn(rows[i], rows[j]);
      D[i][j] = val;
      D[j][i] = val;
    }
  }

  const evaluateMedoids = (
    medoidIndices: number[],
    iterations: number,
    converged: boolean
  ): KMedoidsResult => {
    const labels = new Array<number>(n);
    const sumd = new Array<number>(k).fill(0);
    const distances = new Array<number[]>(n);
    for (let i = 0; i < n; i++) {
      const dRow = new Array<number>(k);
      let bestC = 0;
      let bestD = Infinity;
      for (let c = 0; c < k; c++) {
        const d = D[i][medoidIndices[c]];
        dRow[c] = d;
        if (d < bestD) {
          bestD = d;
          bestC = c;
        }
      }
      labels[i] = bestC;
      sumd[bestC] += bestD;
      distances[i] = dRow;
    }
    let totalCost = 0;
    for (let c = 0; c < k; c++) totalCost += sumd[c];
    const medoids = medoidIndices.map((idx) => rows[idx].slice());
    return {
      labels,
      medoids,
      medoidIndices: medoidIndices.slice(),
      sumd,
      totalCost,
      distances,
      iterations,
      converged,
    };
  };

  let bestResult: KMedoidsResult | null = null;
  const numReps = Array.isArray(start) ? 1 : replicates;

  for (let rep = 0; rep < numReps; rep++) {
    let run: { medoidIndices: number[]; iterations: number; converged: boolean };
    if (algorithm === 'large' && n > 40 + 2 * k) {
      const subSize = Math.min(n, 40 + 2 * k);
      const perm = Array.from({ length: n }, (_, i) => i);
      shuffleInPlace(perm, rng);
      const subIdx = perm.slice(0, subSize);
      const subD = subIdx.map((a) => subIdx.map((b) => D[a][b]));
      const subInit = initMedoidIndices(subD, k, start === 'cluster' ? 'plus' : start, rng);
      const subRun = runPamSwap(subD, subInit, maxIter);
      run = {
        medoidIndices: subRun.medoidIndices.map((si) => subIdx[si]),
        iterations: subRun.iterations,
        converged: subRun.converged,
      };
    } else {
      const initIdx = initMedoidIndices(D, k, start, rng);
      run =
        algorithm === 'small'
          ? runSmallMedoids(D, initIdx, maxIter)
          : runPamSwap(D, initIdx, maxIter);
    }
    const candidate = evaluateMedoids(run.medoidIndices, run.iterations, run.converged);
    if (bestResult === null || candidate.totalCost < bestResult.totalCost) {
      bestResult = candidate;
    }
  }

  if (bestResult === null) {
    throw new RangeError('kmedoids: failed to compute medoids');
  }
  return bestResult;
}

/** Evaluates log component densities, log mixture densities, posteriors, and Mahalanobis distances. */
function evaluateGmm(
  points: readonly (readonly number[])[],
  weights: readonly number[],
  means: readonly (readonly number[])[],
  covariances: readonly (readonly (readonly number[])[])[],
  covarianceType: GmmCovarianceType
): {
  logPdf: number[];
  posterior: number[][];
  mahalanobis: number[][];
  logLikelihood: number;
} {
  const n = points.length;
  const k = weights.length;
  const d = means[0].length;
  const log2PiD = d * Math.log(2 * Math.PI);

  // Precompute Cholesky factors (full) or diagonal reciprocals & log-determinants
  const cholFactors: Array<number[][] | null> = new Array<number[][] | null>(k).fill(null);
  const diagVars: number[][] = new Array<number[]>(k);
  const logDets = new Float64Array(k);
  const logWeights = new Float64Array(k);

  for (let c = 0; c < k; c++) {
    if (!(weights[c] > 0)) {
      throw new RangeError('fitgmdist: component weight collapsed to zero');
    }
    logWeights[c] = Math.log(weights[c]);
    if (covarianceType === 'diagonal') {
      const dv = new Array<number>(d);
      let ld = 0;
      for (let j = 0; j < d; j++) {
        const v = covariances[c][j][j];
        if (!(v > 0) || !Number.isFinite(v)) {
          throw new RangeError(
            'fitgmdist: ill-conditioned diagonal covariance; increase regularizationValue'
          );
        }
        dv[j] = v;
        ld += Math.log(v);
      }
      diagVars[c] = dv;
      logDets[c] = ld;
    } else {
      const L = choleskyFactor(covariances[c]);
      if (L === null) {
        throw new RangeError(
          'fitgmdist: ill-conditioned full covariance matrix; increase regularizationValue'
        );
      }
      cholFactors[c] = L;
      let ld = 0;
      for (let j = 0; j < d; j++) ld += Math.log(L[j][j]);
      logDets[c] = 2 * ld;
    }
  }

  const logPdf = new Array<number>(n);
  const posterior = new Array<number[]>(n);
  const mahalanobis = new Array<number[]>(n);
  let totalLogLik = 0;
  const diff = new Array<number>(d);
  const compLogProb = new Float64Array(k);

  for (let i = 0; i < n; i++) {
    const x = points[i];
    const mahaRow = new Array<number>(k);
    let maxLp = -Infinity;

    for (let c = 0; c < k; c++) {
      const mu = means[c];
      for (let j = 0; j < d; j++) diff[j] = x[j] - mu[j];
      let m2 = 0;
      if (covarianceType === 'diagonal') {
        const dv = diagVars[c];
        for (let j = 0; j < d; j++) m2 += (diff[j] * diff[j]) / dv[j];
      } else {
        const L = cholFactors[c];
        if (L === null) {
          throw new RangeError('fitgmdist: missing Cholesky factor');
        }
        const y = solveLowerTriangular(L, diff);
        for (let j = 0; j < d; j++) m2 += y[j] * y[j];
      }
      mahaRow[c] = m2;
      const lp = logWeights[c] - 0.5 * (log2PiD + logDets[c] + m2);
      compLogProb[c] = lp;
      if (lp > maxLp) maxLp = lp;
    }

    let sumExp = 0;
    for (let c = 0; c < k; c++) sumExp += Math.exp(compLogProb[c] - maxLp);
    const lse = maxLp + Math.log(sumExp);
    logPdf[i] = lse;
    totalLogLik += lse;

    const postRow = new Array<number>(k);
    for (let c = 0; c < k; c++) postRow[c] = Math.exp(compLogProb[c] - lse);
    posterior[i] = postRow;
    mahalanobis[i] = mahaRow;
  }

  return { logPdf, posterior, mahalanobis, logLikelihood: totalLogLik };
}

/** Builds a diagonal `d × d` matrix from a variance vector, applying regularization floor. */
function diagToMatrix(diag: readonly number[], reg: number): number[][] {
  const d = diag.length;
  const mat = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (let j = 0; j < d; j++) mat[j][j] = diag[j] + reg;
  return mat;
}

/**
 * The evaluation methods of a Gaussian mixture with the given parameters. {@link fitgmdist} and
 * `gmdistribution` share them.
 */
export function gaussianMixtureMethods(
  fittedWeights: readonly number[],
  fittedMeans: readonly (readonly number[])[],
  fittedCovs: readonly (readonly (readonly number[])[])[],
  covarianceType: GmmCovarianceType
): Pick<GaussianMixtureModel, 'pdf' | 'posterior' | 'mahalanobis' | 'cluster'> {
  const k = fittedWeights.length;
  const d = fittedMeans[0].length;
  const validateQuery = (points: readonly (readonly number[])[], method: string): number[][] => {
    const q = validateSpatialMatrix(points, `GaussianMixtureModel.${method}`, 'points');
    assertFiniteMatrix(q, `GaussianMixtureModel.${method}`, 'points');
    if (q[0].length !== d) {
      throw new RangeError(
        `GaussianMixtureModel.${method}: points must have ${d} columns (got ${q[0].length})`
      );
    }
    return q;
  };

  return {
    pdf(points: readonly (readonly number[])[]): number[] {
      const q = validateQuery(points, 'pdf');
      return evaluateGmm(q, fittedWeights, fittedMeans, fittedCovs, covarianceType).logPdf.map(
        (lp) => Math.exp(lp)
      );
    },
    posterior(points: readonly (readonly number[])[]): number[][] {
      const q = validateQuery(points, 'posterior');
      return evaluateGmm(q, fittedWeights, fittedMeans, fittedCovs, covarianceType).posterior;
    },
    mahalanobis(points: readonly (readonly number[])[]): number[][] {
      const q = validateQuery(points, 'mahalanobis');
      return evaluateGmm(q, fittedWeights, fittedMeans, fittedCovs, covarianceType).mahalanobis;
    },
    cluster(points: readonly (readonly number[])[]): GmmClusterResult {
      const q = validateQuery(points, 'cluster');
      const res = evaluateGmm(q, fittedWeights, fittedMeans, fittedCovs, covarianceType);
      const labels = res.posterior.map((row) => {
        let bestC = 0;
        let bestP = row[0];
        for (let c = 1; c < k; c++) {
          if (row[c] > bestP) {
            bestP = row[c];
            bestC = c;
          }
        }
        return bestC;
      });
      return {
        labels,
        negativeLogLikelihood: -res.logLikelihood,
        posterior: res.posterior,
        logPdf: res.logPdf,
        mahalanobis: res.mahalanobis,
      };
    },
  };
}

/**
 * Fits a `k`-component Gaussian Mixture Model to observation matrix `X` using the
 * Expectation-Maximization (EM) algorithm.
 *
 * Matches MATLAB `fitgmdist(X, k, ...)`.
 *
 * @param X - Observation matrix (`n × d`)
 * @param k - Number of Gaussian mixture components (`1 <= k <= n`)
 * @param opts - Optional covariance structure, sharing, regularization, replicates, tolerance, start, and seed
 * @returns Fitted {@link GaussianMixtureModel} with `pdf`, `posterior`, `mahalanobis`, and `cluster` methods
 */
export function fitgmdist(
  X: readonly (readonly number[])[],
  k: number,
  opts: FitGmDistOptions = {}
): GaussianMixtureModel {
  const rows = validateSpatialMatrix(X, 'fitgmdist', 'X');
  assertFiniteMatrix(rows, 'fitgmdist', 'X');
  const n = rows.length;
  const d = rows[0].length;
  if (typeof k !== 'number' || !Number.isInteger(k) || k < 1) {
    throw new RangeError('fitgmdist: k must be a positive integer');
  }
  if (k > n) {
    throw new RangeError(`fitgmdist: k (${k}) exceeds number of observations (${n})`);
  }

  const covarianceType: GmmCovarianceType = opts.covarianceType ?? 'full';
  const sharedCovariance = opts.sharedCovariance ?? false;
  const reg = opts.regularizationValue ?? 0;
  const replicates = opts.replicates ?? 1;
  const maxIter = opts.maxIter ?? 100;
  const tol = opts.tol ?? 1e-6;
  const start = opts.start ?? 'plus';

  if (covarianceType !== 'full' && covarianceType !== 'diagonal') {
    throw new RangeError(`fitgmdist: covarianceType must be 'full' or 'diagonal'`);
  }
  if (typeof reg !== 'number' || !Number.isFinite(reg) || reg < 0) {
    throw new RangeError('fitgmdist: regularizationValue must be a finite non-negative number');
  }
  if (!Number.isInteger(replicates) || replicates < 1) {
    throw new RangeError('fitgmdist: replicates must be a positive integer');
  }
  if (!Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('fitgmdist: maxIter must be a positive integer');
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('fitgmdist: tol must be a finite non-negative number');
  }

  const globalCov = sampleCovarianceMatrix(rows, 0);
  const globalVars = columnVariances(rows, 0);
  const rng = makeSpatialRng(opts.seed);

  const makePooledInitCov = (): number[][] => {
    const floor = reg > 0 ? reg : 1e-6;
    if (covarianceType === 'diagonal') {
      return diagToMatrix(
        globalVars.map((v) => (v > 0 ? v : floor)),
        reg
      );
    }
    const mat = globalCov.map((r) => r.slice());
    for (let j = 0; j < d; j++) mat[j][j] += reg;
    if (choleskyFactor(mat) !== null) return mat;
    for (let j = 0; j < d; j++) mat[j][j] += floor;
    return mat;
  };

  const runEmReplicate = (): {
    weights: number[];
    means: number[][];
    covariances: number[][][];
    logLikelihood: number;
    iterations: number;
    converged: boolean;
  } => {
    let weights: number[];
    let means: number[][];
    let covariances: number[][][];

    if (typeof start === 'object' && start !== null) {
      means = validateSpatialMatrix(start.means, 'fitgmdist', 'start.means');
      if (means.length !== k || means[0].length !== d) {
        throw new RangeError(`fitgmdist: start.means must have shape ${k}x${d}`);
      }
      if (start.weights !== undefined) {
        weights = validateNumericVector(start.weights, 'fitgmdist', 'start.weights');
        assertSpatialFiniteVector(weights, 'fitgmdist', 'start.weights');
        if (weights.length !== k) {
          throw new RangeError(`fitgmdist: start.weights must have length ${k}`);
        }
        let sumW = 0;
        for (let c = 0; c < k; c++) {
          if (!(weights[c] > 0)) {
            throw new RangeError('fitgmdist: start.weights must be strictly positive');
          }
          sumW += weights[c];
        }
        weights = weights.map((w) => w / sumW);
      } else {
        weights = new Array<number>(k).fill(1 / k);
      }
      if (start.covariances !== undefined) {
        if (!Array.isArray(start.covariances) || start.covariances.length !== k) {
          throw new RangeError(`fitgmdist: start.covariances must have length ${k}`);
        }
        covariances = new Array<number[][]>(k);
        for (let c = 0; c < k; c++) {
          const entry = start.covariances[c];
          if (Array.isArray(entry) && entry.length > 0 && isArrayLike1D(entry[0])) {
            const mat = validateSpatialMatrix(entry, 'fitgmdist', `start.covariances[${c}]`);
            if (mat.length !== d || mat[0].length !== d) {
              throw new RangeError(`fitgmdist: start.covariances[${c}] must be ${d}x${d}`);
            }
            covariances[c] = mat;
          } else {
            const vec = validateNumericVector(entry, 'fitgmdist', `start.covariances[${c}]`);
            if (vec.length !== d) {
              throw new RangeError(`fitgmdist: start.covariances[${c}] must have length ${d}`);
            }
            covariances[c] = diagToMatrix(vec, 0);
          }
        }
      } else {
        const base = makePooledInitCov();
        covariances = Array.from({ length: k }, () => base.map((r) => r.slice()));
      }
    } else if (start === 'randSample') {
      const perm = Array.from({ length: n }, (_, i) => i);
      shuffleInPlace(perm, rng);
      means = perm.slice(0, k).map((idx) => rows[idx].slice());
      weights = new Array<number>(k).fill(1 / k);
      const base = makePooledInitCov();
      covariances = Array.from({ length: k }, () => base.map((r) => r.slice()));
    } else {
      // 'plus': k-means++ seeding -> initial hard-assignment moments
      const seeds = kmeansPlusPlusSeeds(rows, k, rng);
      const assign = vq(rows, seeds, false).code;
      const counts = new Int32Array(k);
      means = Array.from({ length: k }, () => new Array<number>(d).fill(0));
      for (let i = 0; i < n; i++) {
        const c = assign[i];
        counts[c] += 1;
        for (let j = 0; j < d; j++) means[c][j] += rows[i][j];
      }
      weights = new Array<number>(k);
      for (let c = 0; c < k; c++) {
        if (counts[c] > 0) {
          weights[c] = counts[c] / n;
          for (let j = 0; j < d; j++) means[c][j] /= counts[c];
        } else {
          weights[c] = 1 / n;
          means[c] = seeds[c].slice();
        }
      }
      const sumW = weights.reduce((a, b) => a + b, 0);
      for (let c = 0; c < k; c++) weights[c] /= sumW;
      const base = makePooledInitCov();
      covariances = Array.from({ length: k }, () => base.map((r) => r.slice()));
    }

    let prevLogLik = -Infinity;
    let logLik = -Infinity;
    let iterations = 0;
    let converged = false;

    for (let iter = 0; iter < maxIter; iter++) {
      iterations = iter + 1;
      // E-step
      const evalRes = evaluateGmm(rows, weights, means, covariances, covarianceType);
      logLik = evalRes.logLikelihood;

      if (iter > 0 && Math.abs(logLik - prevLogLik) <= tol * (1 + Math.abs(logLik))) {
        converged = true;
        break;
      }
      prevLogLik = logLik;

      // M-step
      const resp = evalRes.posterior;
      const nk = new Float64Array(k);
      const newMeans = Array.from({ length: k }, () => new Array<number>(d).fill(0));
      for (let i = 0; i < n; i++) {
        const rRow = resp[i];
        const xRow = rows[i];
        for (let c = 0; c < k; c++) {
          const r = rRow[c];
          nk[c] += r;
          const mRow = newMeans[c];
          for (let j = 0; j < d; j++) mRow[j] += r * xRow[j];
        }
      }

      for (let c = 0; c < k; c++) {
        if (!(nk[c] > 1e-12)) {
          throw new RangeError('fitgmdist: component collapsed to zero effective points');
        }
        weights[c] = nk[c] / n;
        for (let j = 0; j < d; j++) newMeans[c][j] /= nk[c];
      }
      means = newMeans;

      if (sharedCovariance) {
        const pooled = Array.from({ length: d }, () => new Array<number>(d).fill(0));
        for (let i = 0; i < n; i++) {
          const xRow = rows[i];
          const rRow = resp[i];
          for (let c = 0; c < k; c++) {
            const r = rRow[c];
            const mu = means[c];
            if (covarianceType === 'diagonal') {
              for (let j = 0; j < d; j++) {
                const diff = xRow[j] - mu[j];
                pooled[j][j] += r * diff * diff;
              }
            } else {
              for (let a = 0; a < d; a++) {
                const da = xRow[a] - mu[a];
                for (let b = a; b < d; b++) {
                  pooled[a][b] += r * da * (xRow[b] - mu[b]);
                }
              }
            }
          }
        }
        for (let a = 0; a < d; a++) {
          for (let b = a; b < d; b++) {
            const v = pooled[a][b] / n + (a === b ? reg : 0);
            pooled[a][b] = v;
            pooled[b][a] = v;
          }
        }
        covariances = Array.from({ length: k }, () => pooled.map((r) => r.slice()));
      } else {
        const newCovs = new Array<number[][]>(k);
        for (let c = 0; c < k; c++) {
          const mat = Array.from({ length: d }, () => new Array<number>(d).fill(0));
          const mu = means[c];
          const invNk = 1 / nk[c];
          for (let i = 0; i < n; i++) {
            const r = resp[i][c];
            const xRow = rows[i];
            if (covarianceType === 'diagonal') {
              for (let j = 0; j < d; j++) {
                const diff = xRow[j] - mu[j];
                mat[j][j] += r * diff * diff;
              }
            } else {
              for (let a = 0; a < d; a++) {
                const da = xRow[a] - mu[a];
                for (let b = a; b < d; b++) {
                  mat[a][b] += r * da * (xRow[b] - mu[b]);
                }
              }
            }
          }
          for (let a = 0; a < d; a++) {
            for (let b = a; b < d; b++) {
              const v = mat[a][b] * invNk + (a === b ? reg : 0);
              mat[a][b] = v;
              mat[b][a] = v;
            }
          }
          newCovs[c] = mat;
        }
        covariances = newCovs;
      }
    }

    // Final exact log-likelihood at final parameters
    const finalEval = evaluateGmm(rows, weights, means, covariances, covarianceType);
    return {
      weights,
      means,
      covariances,
      logLikelihood: finalEval.logLikelihood,
      iterations,
      converged,
    };
  };

  const numReps = typeof start === 'object' ? 1 : replicates;
  let best: ReturnType<typeof runEmReplicate> | null = null;
  let lastErr: unknown = null;

  for (let rep = 0; rep < numReps; rep++) {
    try {
      const candidate = runEmReplicate();
      if (best === null || candidate.logLikelihood > best.logLikelihood) {
        best = candidate;
      }
    } catch (err) {
      lastErr = err;
    }
  }

  if (best === null) {
    throw lastErr instanceof Error ? lastErr : new RangeError('fitgmdist: EM failed to fit model');
  }

  const covParams =
    covarianceType === 'diagonal'
      ? sharedCovariance
        ? d
        : k * d
      : sharedCovariance
        ? (d * (d + 1)) / 2
        : (k * d * (d + 1)) / 2;
  const numParameters = k - 1 + k * d + covParams;
  const logLikelihood = best.logLikelihood;
  const negativeLogLikelihood = -logLikelihood;
  const aic = 2 * numParameters - 2 * logLikelihood;
  const bic = numParameters * Math.log(n) - 2 * logLikelihood;

  const fittedWeights = best.weights;
  const fittedMeans = best.means;
  const fittedCovs = best.covariances;

  return {
    k,
    d,
    weights: fittedWeights,
    means: fittedMeans,
    covariances: fittedCovs,
    covarianceType,
    sharedCovariance,
    logLikelihood,
    negativeLogLikelihood,
    aic,
    bic,
    numParameters,
    iterations: best.iterations,
    converged: best.converged,
    ...gaussianMixtureMethods(fittedWeights, fittedMeans, fittedCovs, covarianceType),
  };
}
