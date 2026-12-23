import {
  normalRectangle,
  type MvnCdfOptions,
} from '../families/multivariate-families/normal-orthant.js';
import { assertOptions, normalizedWeights } from '../families/parametric-families/data-families.js';
import { zigguratNormal } from '../random-generators/ziggurat.js';
import { fcluster } from '../spatial-clustering/hierarchical-analysis.js';
import { choleskyFactor, validateSpatialMatrix } from '../spatial-clustering/validation.js';
import {
  gaussianMixtureMethods,
  type GaussianMixtureModel,
  type GmmClusterResult,
  type GmmCovarianceType,
} from '../spatial-clustering/vq-partition.js';
import { streamOf, type StreamOptions } from './random-stream.js';

type Rows = readonly (readonly number[])[];

/** Options of the `random` method of a {@link GaussianMixtureDistribution}. */
export type GmmRandomOptions = StreamOptions;

/** Gaussian mixture distribution with given parameters; see {@link gmdistribution}. */
export interface GaussianMixtureDistribution extends Pick<
  GaussianMixtureModel,
  | 'k'
  | 'd'
  | 'weights'
  | 'means'
  | 'covariances'
  | 'covarianceType'
  | 'sharedCovariance'
  | 'pdf'
  | 'posterior'
  | 'mahalanobis'
  | 'cluster'
> {
  /** Mean vector of the mixture. */
  readonly mean: number[];
  /** Covariance matrix of the mixture. */
  readonly cov: number[][];
  /** Probability of `x < point` in every coordinate, for each row of `points`. */
  cdf(points: Rows, options?: Omit<MvnCdfOptions, 'lower'>): number[];
  /** Draw `n` rows; `components` holds the 0-based component of each. */
  random(n: number, options?: GmmRandomOptions): { samples: number[][]; components: number[] };
}

/** A covariance for one component (`d x d`), or the variances of a diagonal one. */
export type GmmCovariance = Rows | readonly number[];

const isMatrix = (value: unknown): value is Rows => Array.isArray(value) && Array.isArray(value[0]);

/** Read one covariance; a vector holds the diagonal. */
function readCovariance(
  fn: string,
  value: unknown,
  d: number
): { full: boolean; matrix: number[][] } {
  const full = isMatrix(value);
  if (!full && !Array.isArray(value))
    throw new TypeError(`${fn}: sigma must hold arrays of numbers`);
  const rows = validateSpatialMatrix(full ? value : [value], fn, 'sigma');
  if (
    rows.some((r) => r.length !== d || !r.every(Number.isFinite)) ||
    (full && rows.length !== d)
  ) {
    throw new RangeError(`${fn}: a covariance must be ${d} x ${d}, or ${d} variances`);
  }
  if (!full) {
    if (rows[0].some((v) => !(v > 0))) throw new RangeError(`${fn}: variances must be positive`);
    return { full, matrix: rows[0].map((v, i) => rows[0].map((_, j) => (i === j ? v : 0))) };
  }
  const symmetric = rows.every((r, i) =>
    r.every(
      (v, j) => Math.abs(v - rows[j][i]) <= 1e-10 * Math.sqrt(Math.abs(rows[i][i] * rows[j][j]))
    )
  );
  if (!symmetric || choleskyFactor(rows) === null) {
    throw new RangeError(`${fn}: a covariance must be symmetric and positive definite`);
  }
  return { full, matrix: rows };
}

/**
 * Create a Gaussian mixture distribution from its parameters (MATLAB `gmdistribution`). To estimate
 * one from data use `fitgmdist`.
 *
 * `sigma` is one covariance for all components (a `d x d` matrix, or a vector of `d` variances) or
 * `{ components: [...] }` with one of these for each component.
 *
 * @param mu - `k x d` matrix: one mean per row
 * @param sigma - Shared covariance, or `{ components }`
 * @param p - Mixing proportions, scaled to the sum 1 (default: equal)
 *
 * @example
 * ```ts
 * const gm = gmdistribution([[0], [4]], [[1]], [0.5, 0.5]);
 * gm.cdf([[2]]); // [0.5]
 * ```
 */
export function gmdistribution(
  mu: Rows,
  sigma: GmmCovariance | { components: readonly GmmCovariance[] },
  p?: ArrayLike<number>
): GaussianMixtureDistribution {
  const fn = 'gmdistribution';
  const means = validateSpatialMatrix(mu, fn, 'mu');
  if (!means.every((r) => r.every(Number.isFinite)))
    throw new RangeError(`${fn}: mu must be finite`);
  const [k, d] = [means.length, means[0].length];
  const weights = normalizedWeights(fn, p, k);
  if (weights.some((w) => w === 0)) throw new RangeError(`${fn}: p must be positive`);
  const sharedCovariance = !('components' in sigma);
  let parts: { full: boolean; matrix: number[][] }[];
  if ('components' in sigma) {
    if (!Array.isArray(sigma.components) || sigma.components.length !== k) {
      throw new RangeError(`${fn}: sigma.components must hold ${k} covariances`);
    }
    parts = sigma.components.map((c: unknown) => readCovariance(fn, c, d));
  } else {
    const shared = readCovariance(fn, sigma, d);
    parts = means.map(() => ({ full: shared.full, matrix: shared.matrix.map((r) => r.slice()) }));
  }
  const covariances = parts.map((c) => c.matrix);
  const covarianceType: GmmCovarianceType = parts.some((c) => c.full) ? 'full' : 'diagonal';
  const mean = means[0].map((_, j) => weights.reduce((s, w, c) => s + w * means[c][j], 0));
  const cov = mean.map((_, i) =>
    mean.map((__, j) =>
      weights.reduce(
        (s, w, c) =>
          s + w * (covariances[c][i][j] + (means[c][i] - mean[i]) * (means[c][j] - mean[j])),
        0
      )
    )
  );
  return {
    k,
    d,
    weights,
    means,
    covariances,
    covarianceType,
    sharedCovariance,
    ...gaussianMixtureMethods(weights, means, covariances, covarianceType),
    mean,
    cov,
    cdf(points, options = {}) {
      const rows = validateSpatialMatrix(points, `${fn}.cdf`, 'points');
      if (rows[0].length !== d) throw new RangeError(`${fn}.cdf: points must have ${d} columns`);
      const lower = new Array<number>(d).fill(-Infinity);
      return rows.map((x) =>
        weights.reduce(
          (s, w, c) => s + w * normalRectangle(means[c], covariances[c], lower, x, options).value,
          0
        )
      );
    },
    random(n, options = {}) {
      assertOptions(`${fn}.random`, options, ['stream', 'seed']);
      if (!Number.isInteger(n) || n < 1) {
        throw new RangeError(`${fn}.random: n must be a positive integer`);
      }
      const gen = streamOf(`${fn}.random`, options);
      const factors = covariances.map((c) => choleskyFactor(c));
      const components: number[] = [];
      const samples = Array.from({ length: n }, () => {
        let c = 0;
        for (let u = gen.random() - weights[0]; u >= 0 && c < k - 1; u -= weights[c]) c++;
        components.push(c);
        const z = Array.from({ length: d }, () => zigguratNormal(gen.bitGenerator));
        const factor = factors[c] ?? [];
        return means[c].map((m, i) => {
          let v = m;
          for (let j = 0; j <= i; j++) v += factor[i][j] * z[j];
          return v;
        });
      });
      return { samples, components };
    },
  };
}

/** Options of {@link cluster} on a linkage matrix. Give `cutoff` or `maxclust`. */
export interface ClusterTreeOptions {
  /** Threshold of the criterion; several thresholds give one column each. */
  cutoff?: number | readonly number[];
  /** Largest number of clusters; several numbers give one column each. */
  maxclust?: number | readonly number[];
  /** Criterion of `cutoff`: `'inconsistent'` (default) or `'distance'`. */
  criterion?: 'inconsistent' | 'distance';
  /** Depth of the inconsistency coefficient (default 2). */
  depth?: number;
}

/**
 * Assign clusters (MATLAB `cluster`): cut a hierarchical tree, or use a Gaussian mixture.
 *
 * `cluster(Z, { cutoff })` and `cluster(Z, { maxclust })` cut the tree of the linkage matrix `Z` and
 * give 1-based labels, as `fcluster` and `clusterdata` do; an array of thresholds gives an `n x l`
 * matrix with one column each. `cluster(gm, X)` gives the result of the `cluster` method of a
 * mixture from `fitgmdist` or `gmdistribution`, with 0-based components.
 *
 * @param source - Linkage matrix from `linkage`, or a Gaussian mixture
 * @param argument - Options for a tree, the data matrix for a mixture
 *
 * @example
 * ```ts
 * cluster([[0, 1, 1, 2], [2, 3, 5, 3]], { cutoff: 2, criterion: 'distance' }); // [1, 1, 2]
 * ```
 */
export function cluster(
  source: Pick<GaussianMixtureModel, 'cluster'>,
  argument: Rows
): GmmClusterResult;
export function cluster(source: Rows, argument: ClusterTreeOptions): number[] | number[][];
export function cluster(
  source: Rows | Pick<GaussianMixtureModel, 'cluster'>,
  argument: ClusterTreeOptions | Rows
): number[] | number[][] | GmmClusterResult {
  const fn = 'cluster';
  if (typeof source !== 'object' || source === null) {
    throw new TypeError(`${fn}: the first argument must be a linkage matrix or a Gaussian mixture`);
  }
  if ('cluster' in source) {
    if (!isMatrix(argument)) throw new TypeError(`${fn}: X must be a matrix`);
    return source.cluster(argument);
  }
  assertOptions(fn, argument, ['cutoff', 'maxclust', 'criterion', 'depth']);
  if (Array.isArray(argument)) throw new TypeError(`${fn}: options must be an object`);
  const {
    cutoff,
    maxclust,
    criterion = 'inconsistent',
    depth = 2,
  } = argument as ClusterTreeOptions;
  if ((cutoff === undefined) === (maxclust === undefined)) {
    throw new TypeError(`${fn}: give either cutoff or maxclust`);
  }
  if (criterion !== 'inconsistent' && criterion !== 'distance') {
    throw new TypeError(`${fn}: criterion must be 'inconsistent' or 'distance'`);
  }
  if (!Number.isInteger(depth) || depth < 1) {
    throw new RangeError(`${fn}: depth must be a positive integer`);
  }
  const cut = (value: number): number[] => {
    if (typeof value !== 'number') throw new TypeError(`${fn}: a threshold must be a number`);
    if (maxclust !== undefined) {
      if (!Number.isInteger(value) || value < 1) {
        throw new RangeError(`${fn}: maxclust must be a positive integer`);
      }
      return fcluster(source, value, { criterion: 'maxclust' });
    }
    if (!(value > 0)) throw new RangeError(`${fn}: cutoff must be positive`);
    return fcluster(source, value, { criterion, depth });
  };
  const threshold = cutoff ?? maxclust ?? 0;
  if (typeof threshold === 'number') return cut(threshold);
  if (!Array.isArray(threshold) || threshold.length === 0) {
    throw new TypeError(`${fn}: a threshold must be a number or an array of numbers`);
  }
  const columns = threshold.map(cut);
  return columns[0].map((_, i) => columns.map((c) => c[i]));
}
