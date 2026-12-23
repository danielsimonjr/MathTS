/**
 * The MATLAB names of the multivariate normal, multivariate t and multinomial laws. A point is a
 * row, and a matrix of points gives one value for each row.
 *
 * @packageDocumentation
 */
import { type NumericArg, flattenArg } from '../../named-distributions/broadcasting.js';
import { type StreamOptions, streamOf } from '../../matlab-procedures/random-stream.js';
import { drawMultinomial, multinomialLogMass, outcomeProbabilities } from './multinomial.js';
import { multivariateNormal } from '../multivariate-normal.js';
import { multivariateTDist, studentRectangle } from './multivariate-t.js';
import { type MvnCdfOptions, normalRectangle } from './normal-orthant.js';

/** Rows of a point argument; `single` when the argument was one point, not a matrix. */
interface Points {
  rows: number[][];
  single: boolean;
}

function pointRows(fn: string, name: string, value: unknown): Points {
  const { shape, data } = flattenArg(fn, name, value);
  if (shape.length > 2) throw new RangeError(`${fn}: ${name} must have at most two dimensions`);
  if (shape.length === 2) {
    const width = shape[1];
    return {
      rows: Array.from({ length: shape[0] }, (_, i) => data.slice(i * width, (i + 1) * width)),
      single: false,
    };
  }
  return { rows: [data], single: true };
}

function squareMatrix(fn: string, name: string, value: unknown, d: number): number[][] {
  const { rows, single } = pointRows(fn, name, value);
  // A vector of variances is a diagonal covariance, as in MATLAB.
  const matrix = single
    ? rows[0].map((v, i) => rows[0].map((_, j) => (i === j ? v : 0)))
    : rows.length === 1 && d > 1 && rows[0].length === d
      ? rows[0].map((v, i) => rows[0].map((_, j) => (i === j ? v : 0)))
      : rows;
  if (matrix.length !== d || matrix.some((row) => row.length !== d)) {
    throw new RangeError(`${fn}: ${name} must be ${d} x ${d}`);
  }
  matrix.forEach((row, i) =>
    row.forEach((v, j) => {
      const scale = Math.sqrt(Math.abs(matrix[i][i] * matrix[j][j]));
      if (Math.abs(v - matrix[j][i]) > 1e-10 * scale) {
        throw new RangeError(`${fn}: ${name} must be symmetric`);
      }
    })
  );
  return matrix;
}

const isOptions = (value: unknown): value is MvnCdfOptions =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  !ArrayBuffer.isView(value) &&
  !('toArray' in value);

/** Upper and lower limits, with one of them possibly a single row for all. */
function limitRows(fn: string, lower: unknown, upper: unknown): { lo: number[][]; hi: Points } {
  const hi = pointRows(fn, 'x', upper);
  if (lower === undefined) return { lo: hi.rows.map((r) => r.map(() => -Infinity)), hi };
  const lo = pointRows(fn, 'lower limits', lower).rows;
  const width = hi.rows[0]?.length ?? 0;
  if (lo.length !== hi.rows.length || lo.some((r) => r.length !== width)) {
    throw new RangeError(`${fn}: the lower and upper limits must have the same size`);
  }
  return { lo, hi };
}

const unwrap = (values: number[], single: boolean): number | number[] =>
  single ? values[0] : values;

/**
 * Multivariate normal distribution function (MATLAB `mvncdf`).
 *
 * Forms: `mvncdf(x)`, `mvncdf(x, mu, Sigma)` and `mvncdf(xl, xu, mu, Sigma)`, each with an
 * optional last `{ lower, absTol, maxPoints, seed }`. One, two and three dimensions are
 * deterministic with an error of about 1e-13. From four on the value is a randomized lattice
 * estimate with the absolute error `absTol` (default 1e-6) and a fixed seed.
 *
 * @param args - `x` (one point, or one point per row), `mu` (default 0) and `Sigma` (default `I`;
 *   a vector gives the variances)
 * @returns One probability for a point, or an array with one for each row
 *
 * @example
 * ```ts
 * mvncdf([0, 0], [0, 0], [[1, 0.5], [0.5, 1]]); // 1/3
 * mvncdf([-1, -1], [1, 1], [0, 0], [[1, 0], [0, 1]]); // 0.466...
 * ```
 */
export function mvncdf(...args: (NumericArg | MvnCdfOptions)[]): number | number[] {
  const fn = 'mvncdf';
  const last = args[args.length - 1];
  const options = isOptions(last) ? last : {};
  const given = isOptions(last) ? args.slice(0, -1) : args;
  if (given.length < 1 || given.length > 4) {
    throw new TypeError(`${fn}: use (x, mu, Sigma) or (xl, xu, mu, Sigma)`);
  }
  const [lower, upper, mu, sigma] =
    given.length === 4 ? given : [options.lower, given[0], given[1], given[2]];
  const { lo, hi } = limitRows(fn, lower, upper);
  const d = hi.rows[0]?.length ?? 0;
  if (d === 0) return unwrap([], false);
  const mean = mu === undefined ? new Array<number>(d).fill(0) : pointRows(fn, 'mu', mu).rows[0];
  const location = mean.length === 1 ? new Array<number>(d).fill(mean[0]) : mean;
  if (location.length !== d) throw new RangeError(`${fn}: mu must have ${d} entries`);
  const cov =
    sigma === undefined
      ? location.map((_, i) => location.map((__, j) => (i === j ? 1 : 0)))
      : squareMatrix(fn, 'Sigma', sigma, d);
  // The object checks that Sigma is positive definite.
  multivariateNormal(location, cov);
  return unwrap(
    hi.rows.map((row, i) => normalRectangle(location, cov, lo[i], row, options).value),
    hi.single
  );
}

/**
 * The correlation matrix of a covariance matrix, as MATLAB rescales the argument of `mvt*`. A NaN
 * entry of the covariance matrix gives a matrix of NaN.
 */
function correlationOf(fn: string, cov: number[][]): number[][] {
  if (cov.some((row) => row.some(Number.isNaN))) return cov.map((row) => row.map(() => NaN));
  if (cov.some((row, i) => row[i] <= 0)) {
    throw new RangeError(`${fn}: the diagonal of C must be positive`);
  }
  const sd = cov.map((row, i) => Math.sqrt(row[i]));
  return cov.map((row, i) => row.map((v, j) => (i === j ? 1 : v / (sd[i] * sd[j]))));
}

function degreesOfFreedom(fn: string, value: unknown, count: number): number[] {
  const { data } = flattenArg(fn, 'df', value);
  if (data.length !== 1 && data.length !== count) {
    throw new RangeError(`${fn}: df must be a scalar or have one entry for each row`);
  }
  if (data.some((v) => v <= 0)) throw new RangeError(`${fn}: df must be positive`);
  return data.length === 1 ? new Array<number>(count).fill(data[0]) : data;
}

/**
 * Multivariate t density (MATLAB `mvtpdf`). `C` is a correlation matrix; a covariance matrix is
 * rescaled to one, as in MATLAB. Use {@link multivariateTDist} for a location and a scale.
 *
 * @param x - One point, or one point per row
 * @param C - Symmetric positive definite matrix
 * @param df - Degrees of freedom: a scalar, or one for each row
 * @returns One density for a point, or an array with one for each row
 *
 * @example
 * ```ts
 * mvtpdf([0, 0], [[1, 0], [0, 1]], 2); // 0.15915494309189535
 * ```
 */
export function mvtpdf(x: NumericArg, C: NumericArg, df: NumericArg): number | number[] {
  const fn = 'mvtpdf';
  const { rows, single } = pointRows(fn, 'x', x);
  const d = rows[0]?.length ?? 0;
  if (d === 0) return unwrap([], false);
  const corr = correlationOf(fn, squareMatrix(fn, 'C', C, d));
  const nu = degreesOfFreedom(fn, df, rows.length);
  const zero = corr.map(() => 0);
  if (Number.isNaN(corr[0][0]) || nu.every(Number.isNaN)) {
    return unwrap(
      rows.map(() => NaN),
      single
    );
  }
  let law = multivariateTDist(zero, corr, nu.find((v) => v > 0) ?? 1);
  return unwrap(
    rows.map((row, i) => {
      if (Number.isNaN(nu[i])) return NaN;
      if (nu[i] !== law.df) law = multivariateTDist(zero, corr, nu[i]);
      return law.pdf(row);
    }),
    single
  );
}

/**
 * Multivariate t distribution function (MATLAB `mvtcdf`).
 *
 * Forms: `mvtcdf(x, C, df)` and `mvtcdf(xl, xu, C, df)`, each with an optional last
 * `{ lower, absTol, maxPoints, seed }`. Up to three dimensions the error is about 1e-12; from four
 * on it is an estimate with the absolute error `absTol` (default 1e-5) and a fixed seed.
 *
 * @param args - Points (one per row), correlation matrix and degrees of freedom
 * @returns One probability for a point, or an array with one for each row
 *
 * @example
 * ```ts
 * mvtcdf([0, 0], [[1, 0.5], [0.5, 1]], 3); // 1/3
 * ```
 */
export function mvtcdf(...args: (NumericArg | MvnCdfOptions)[]): number | number[] {
  const fn = 'mvtcdf';
  const last = args[args.length - 1];
  const options = isOptions(last) ? last : {};
  const given = isOptions(last) ? args.slice(0, -1) : args;
  if (given.length !== 3 && given.length !== 4) {
    throw new TypeError(`${fn}: use (x, C, df) or (xl, xu, C, df)`);
  }
  const [lower, upper, C, df] = given.length === 4 ? given : [options.lower, ...given];
  const { lo, hi } = limitRows(fn, lower, upper);
  const d = hi.rows[0]?.length ?? 0;
  if (d === 0) return unwrap([], false);
  const corr = correlationOf(fn, squareMatrix(fn, 'C', C, d));
  const zero = corr.map(() => 0);
  const nu = degreesOfFreedom(fn, df, hi.rows.length);
  const missing = Number.isNaN(corr[0][0]);
  if (!missing) multivariateNormal(zero, corr);
  return unwrap(
    hi.rows.map((row, i) =>
      missing || Number.isNaN(nu[i])
        ? NaN
        : studentRectangle(zero, corr, nu[i], lo[i], row, options).value
    ),
    hi.single
  );
}

/** Integer >= 0, or a clear error. */
function sampleCount(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  }
  return value;
}

/**
 * Multivariate t random vectors (MATLAB `mvtrnd`).
 *
 * @param C - Correlation matrix (a covariance matrix is rescaled to one, as in MATLAB)
 * @param df - Degrees of freedom: a scalar, or one for each row
 * @param n - Number of rows (default 1, or the length of `df`)
 * @param options - `{ seed }` or `{ stream }`; default: the global stream of `rng`
 * @returns `n` rows
 *
 * @example
 * ```ts
 * mvtrnd([[1, 0.8], [0.8, 1]], 3, 100, { seed: 1 }); // 100 x 2
 * ```
 */
export function mvtrnd(
  C: NumericArg,
  df: NumericArg,
  n?: number,
  options: StreamOptions = {}
): number[][] {
  const fn = 'mvtrnd';
  const raw = pointRows(fn, 'C', C).rows;
  const corr = correlationOf(fn, squareMatrix(fn, 'C', C, raw[0]?.length ?? 0));
  const count = n === undefined ? flattenArg(fn, 'df', df).data.length : sampleCount(fn, 'n', n);
  const nu = degreesOfFreedom(fn, df, count);
  const generator = streamOf(fn, options);
  const uniform = (): number => generator.random();
  const zero = corr.map(() => 0);
  if (Number.isNaN(corr[0]?.[0])) return nu.map(() => corr.map(() => NaN));
  let law = multivariateTDist(zero, corr, nu.find((v) => v > 0) ?? 1);
  return nu.map((v) => {
    if (Number.isNaN(v)) return zero.slice().fill(NaN);
    if (v !== law.df) law = multivariateTDist(zero, corr, v);
    return law.sampleWith(uniform);
  });
}

/**
 * Multinomial probabilities (MATLAB `mnpdf`). The number of trials of a row is its sum.
 *
 * @param x - Counts: one row, or one row for each observation
 * @param prob - Outcome probabilities: one row for all, or one row for each observation
 * @returns One probability for a single row, or an array with one for each row
 *
 * @example
 * ```ts
 * mnpdf([1, 3, 4], [0.3, 0.2, 0.5]); // 0.042
 * ```
 */
export function mnpdf(x: NumericArg, prob: NumericArg): number | number[] {
  const fn = 'mnpdf';
  const counts = pointRows(fn, 'x', x);
  const probs = pointRows(fn, 'prob', prob);
  const p = probs.rows.map((row) => outcomeProbabilities(fn, row));
  const total = counts.rows.length === 1 ? p.length : counts.rows.length;
  if (p.length !== 1 && p.length !== total) {
    throw new RangeError(`${fn}: prob must have one row, or one for each row of x`);
  }
  const values = Array.from({ length: total }, (_, i) => {
    const row = counts.rows[counts.rows.length === 1 ? 0 : i];
    const pi = p[p.length === 1 ? 0 : i];
    if (row.length !== pi.length) {
      throw new RangeError(`${fn}: x and prob must have the same number of columns`);
    }
    return Math.exp(multinomialLogMass(row, pi));
  });
  return unwrap(values, counts.single && probs.single);
}

/**
 * Multinomial random counts (MATLAB `mnrnd`).
 *
 * @param n - Number of trials: a scalar, or one for each row
 * @param prob - Outcome probabilities: one row for all, or one row for each result row
 * @param m - Number of rows (default: that of `n` or `prob`)
 * @param options - `{ seed }` or `{ stream }`; default: the global stream of `rng`
 * @returns `m` rows of counts, each with the sum `n`
 *
 * @example
 * ```ts
 * mnrnd(10, [0.2, 0.3, 0.5], 4, { seed: 1 }); // 4 rows, each with the sum 10
 * ```
 */
export function mnrnd(
  n: NumericArg,
  prob: NumericArg,
  m?: number,
  options: StreamOptions = {}
): number[][] {
  const fn = 'mnrnd';
  const trials = flattenArg(fn, 'n', n).data;
  trials.forEach((v) => sampleCount(fn, 'n', v));
  const p = pointRows(fn, 'prob', prob).rows.map((row) => outcomeProbabilities(fn, row));
  const count = m === undefined ? Math.max(trials.length, p.length) : sampleCount(fn, 'm', m);
  if ((trials.length !== 1 && trials.length !== count) || (p.length !== 1 && p.length !== count)) {
    throw new RangeError(`${fn}: n, prob and m do not agree on the number of rows`);
  }
  const generator = streamOf(fn, options);
  const uniform = (): number => generator.random();
  return Array.from({ length: count }, (_, i) =>
    drawMultinomial(trials[trials.length === 1 ? 0 : i], p[p.length === 1 ? 0 : i], uniform)
  );
}
