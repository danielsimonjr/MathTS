import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type f64, type MultivariateDistribution } from './types.js';
import { _noIgnoredOptions, _numberArg } from './arguments.js';
import { normalRectangle, type MvnCdfOptions } from './multivariate-families/normal-orthant.js';
import { vectorSampler } from './multivariate-families/vector-sampler.js';
import { normalSampleRng } from '../probability-laws/gamma-sample.js';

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

/** A multivariate normal distribution: the common members, the distribution function, marginals. */
export interface MultivariateNormalDistribution extends MultivariateDistribution {
  /**
   * `P(X <= x)`, or `P(lower < X <= x)` with `options.lower`. Up to three dimensions the error is
   * about 1e-13; from four on it is an estimate with the absolute error `options.absTol`.
   */
  cdf: (x: ArrayLike<number>, options?: MvnCdfOptions) => f64;
  /** Logarithm of `cdf`. */
  logcdf: (x: ArrayLike<number>, options?: MvnCdfOptions) => f64;
  /** Joint distribution of the components at `indices`. */
  marginal: (indices: readonly number[]) => MultivariateNormalDistribution;
}

/** Options of {@link fitMultivariateNormal}. */
export interface FitMultivariateNormalOptions {
  /** Known mean vector: only the covariance is estimated. */
  fixMean?: readonly number[];
  /** Known covariance matrix: only the mean is estimated. */
  fixCov?: readonly (readonly number[])[];
}

/**
 * Maximum likelihood fit of a multivariate normal distribution to the rows of `data`, as
 * `scipy.stats.multivariate_normal.fit`: the sample mean, and the covariance with the divisor `n`.
 *
 * @param data - `n` observations (rows) of `k` numbers
 * @param options - `fixMean` or `fixCov` holds a known parameter
 * @returns The fitted distribution; its `mean` and `cov` are the estimates
 *
 * @example
 * ```ts
 * fitMultivariateNormal([[0, 0], [2, 1], [1, 2]]).mean; // [1, 1]
 * ```
 */
export function fitMultivariateNormal(
  data: NativeMatrixInput<number[][]>,
  options: FitMultivariateNormalOptions = {}
): MultivariateNormalDistribution {
  const fn = 'fitMultivariateNormal';
  const rows: number[][] = nativeMatrixRows(data);
  if (!Array.isArray(rows) || rows.length === 0 || !Array.isArray(rows[0]) || !rows[0].length) {
    throw new RangeError(`${fn}: data must have at least one row and one column`);
  }
  const k = rows[0].length;
  for (const row of rows) {
    if (row.length !== k) throw new RangeError(`${fn}: every row must have ${k} entries`);
    for (const v of row) {
      if (typeof v !== 'number') throw new TypeError(`${fn}: data must hold numbers`);
      if (!Number.isFinite(v)) throw new RangeError(`${fn}: data must be finite`);
    }
  }
  const mean = options.fixMean
    ? Array.from(options.fixMean)
    : rows[0].map((_, j) => rows.reduce((acc, row) => acc + row[j], 0) / rows.length);
  if (mean.length !== k) throw new RangeError(`${fn}: fixMean must have ${k} entries`);
  const cov = options.fixCov
    ? options.fixCov.map((row) => Array.from(row))
    : mean.map((mi, i) =>
        mean.map(
          (mj, j) => rows.reduce((acc, row) => acc + (row[i] - mi) * (row[j] - mj), 0) / rows.length
        )
      );
  return multivariateNormal(mean, cov);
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
): MultivariateNormalDistribution {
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
  const drawOne = (uniform: () => number): number[] => {
    const z = new Array<number>(k);
    for (let i = 0; i < k; i++) z[i] = normalSampleRng(uniform);
    const out = new Array<number>(k);
    for (let i = 0; i < k; i++) {
      let acc = mean[i];
      for (let j = 0; j <= i; j++) acc += L[i][j] * z[j];
      out[i] = acc;
    }
    return out;
  };

  const logpdf = (x: number[]): f64 => {
    if (x.length !== k) throw new Error('multivariateNormal.pdf: x must have length k');
    // Solve L z = (x - mean); quadratic form = z^T z.
    const z = new Array<number>(k).fill(0);
    for (let i = 0; i < k; i++) {
      let s = x[i] - mean[i];
      for (let j = 0; j < i; j++) s -= L[i][j] * z[j];
      z[i] = s / L[i][i];
    }
    let quad = 0;
    for (let i = 0; i < k; i++) quad += z[i] * z[i];
    return -0.5 * (k * Math.log(2 * Math.PI) + logDet + quad);
  };

  const cdf = (x: ArrayLike<number>, options: MvnCdfOptions = {}): f64 => {
    const upper = Array.from(x);
    const lower = options.lower ? Array.from(options.lower) : upper.map(() => -Infinity);
    if (upper.length !== k || lower.length !== k) {
      throw new Error('multivariateNormal.cdf: x and lower must have length k');
    }
    if ([...upper, ...lower].some((v) => typeof v !== 'number')) {
      throw new TypeError('multivariateNormal.cdf: x and lower must hold numbers');
    }
    return normalRectangle(mean, cov, lower, upper, options).value;
  };

  return {
    mean,
    cov,
    pdf: (x: number[]): f64 => Math.exp(logpdf(x)),
    logpdf,
    entropy: (): f64 => 0.5 * (k * (1 + Math.log(2 * Math.PI)) + logDet),
    cdf,
    logcdf: (x, options) => Math.log(cdf(x, options)),
    marginal: (indices) => {
      if (indices.length === 0) {
        throw new RangeError('multivariateNormal.marginal: indices must not be empty');
      }
      for (const i of indices) {
        if (!Number.isInteger(i) || i < 0 || i >= k) {
          throw new RangeError(
            `multivariateNormal.marginal: each index must be an integer from 0 to ${k - 1}`
          );
        }
      }
      return multivariateNormal(
        indices.map((i) => mean[i]),
        indices.map((i) => indices.map((j) => cov[i][j]))
      );
    },
    sampleWith: vectorSampler(drawOne),
  };
}
