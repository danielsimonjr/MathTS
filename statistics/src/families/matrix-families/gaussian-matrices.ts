import { _lgamma, digammaScalar } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../types.js';
import { _noIgnoredOptions, _numberArg } from '../arguments.js';
import { requirePositive } from '../parametric-families/family-helper.js';
import { gammaSampleRng, normalSampleRng } from '../../probability-laws/gamma-sample.js';
import {
  factorPositiveDefinite,
  matrixSampler,
  multiply,
  readMatrix,
  readPositiveDefinite,
  scaleMatrix,
  solveLowerRows,
  squaredNorm,
  transposedMatrix,
  type MatrixVariateDistribution,
  type MatrixRows,
  type PositiveDefinite,
} from './matrix-support.js';

const LN_2PI = Math.log(2 * Math.PI);
const LN_PI = Math.log(Math.PI);

/** `ln` of the multivariate gamma function of the dimension `p`. */
export function logMultivariateGamma(p: number, a: f64): f64 {
  let total = (p * (p - 1) * LN_PI) / 4;
  for (let i = 0; i < p; i++) total += _lgamma(a - i / 2);
  return total;
}

/** Sum of `digamma(a - i / 2)`: the derivative of {@link logMultivariateGamma}. */
function multivariateDigamma(p: number, a: f64): f64 {
  let total = 0;
  for (let i = 0; i < p; i++) total += digammaScalar(a - i / 2);
  return total;
}

/** The lower triangular Bartlett factor of a standard Wishart matrix. */
function bartlettFactor(p: number, df: number, rng: () => number): MatrixRows {
  return Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (__, j) =>
      j > i ? 0 : i === j ? Math.sqrt(2 * gammaSampleRng((df - i) / 2, rng)) : normalSampleRng(rng)
    )
  );
}

/** Check that `x` has the shape of the mean and hold it as numbers. */
function readArgument(
  fn: string,
  x: readonly (readonly number[])[],
  rows: number,
  cols: number
): MatrixRows {
  if (!Array.isArray(x) || x.length !== rows || x.some((r) => r?.length !== cols)) {
    throw new RangeError(`${fn}: the argument must be a ${rows} x ${cols} matrix`);
  }
  return x.map((row) =>
    Array.from(row as readonly unknown[], (v) => {
      if (typeof v !== 'number') throw new TypeError(`${fn}: the argument must hold numbers`);
      return v;
    })
  );
}

const hasNaN = (m: MatrixRows): boolean => m.some((row) => row.some(Number.isNaN));

/** Read the mean and the two covariance matrices of a matrix-valued elliptical law. */
function readSpreads(
  fn: string,
  mean: unknown,
  rowCov: unknown,
  colCov: unknown
): { mean: MatrixRows; row: PositiveDefinite; col: PositiveDefinite } {
  const m = readMatrix(fn, 'mean', mean);
  const row = readPositiveDefinite(fn, 'rowCov', rowCov);
  const col = readPositiveDefinite(fn, 'colCov', colCov);
  if (row.size !== m.length || col.size !== m[0].length) {
    throw new RangeError(`${fn}: rowCov must be n x n and colCov p x p for an n x p mean`);
  }
  return { mean: m, row, col };
}

/** `L_row^-1 (X - M) L_col^-T`. */
function whiten(
  x: MatrixRows,
  mean: MatrixRows,
  row: PositiveDefinite,
  col: PositiveDefinite
): MatrixRows {
  const centered = x.map((r, i) => r.map((v, j) => v - mean[i][j]));
  return solveLowerRows(col.factor, transposedMatrix(solveLowerRows(row.factor, centered)));
}

/** `M + A Z B'` for a standard normal matrix `Z`. */
function gaussianMatrix(
  mean: MatrixRows,
  a: MatrixRows,
  b: MatrixRows,
  rng: () => number
): MatrixRows {
  const z = mean.map((row) => row.map(() => normalSampleRng(rng)));
  const y = multiply(multiply(a, z), transposedMatrix(b));
  return mean.map((row, i) => row.map((v, j) => v + y[i][j]));
}

/**
 * Matrix normal distribution: an `n x p` matrix with normal entries, the covariance `rowCov`
 * between rows and `colCov` between columns, so
 * `cov(X_ij, X_kl) = rowCov[i][k] colCov[j][l]`.
 *
 * SciPy: `matrix_normal(mean, rowcov, colcov)`; Wolfram:
 * `MatrixNormalDistribution[mean, rowcov, colcov]` (`MatrixNormalDistribution[rowcov, colcov]` has
 * the mean 0).
 *
 * @param mean - Mean matrix, `n x p`
 * @param rowCov - Symmetric positive definite `n x n` matrix
 * @param colCov - Symmetric positive definite `p x p` matrix
 * @returns A {@link MatrixVariateDistribution}
 *
 * @example
 * ```ts
 * matrixNormalDist([[0, 0]], [[1]], [[1, 0], [0, 1]]).pdf([[0, 0]]); // 1 / (2 pi)
 * ```
 */
export function matrixNormalDist(
  mean: readonly (readonly number[])[],
  rowCov: readonly (readonly number[])[],
  colCov: readonly (readonly number[])[]
): MatrixVariateDistribution {
  const fn = 'matrixNormalDist';
  _noIgnoredOptions(fn, arguments, 3);
  const { mean: m, row, col } = readSpreads(fn, mean, rowCov, colCov);
  const [n, p] = [row.size, col.size];
  const logScale = -0.5 * (n * p * LN_2PI + p * row.logDet + n * col.logDet);
  const logpdf = (x: readonly (readonly number[])[]): f64 => {
    const y = readArgument(fn, x, n, p);
    if (hasNaN(y)) return NaN;
    return logScale - 0.5 * squaredNorm(whiten(y, m, row, col));
  };
  return {
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: m,
    mode: m,
    variance: m.map((r, i) => r.map((_, j) => row.matrix[i][i] * col.matrix[j][j])),
    entropy: () => (n * p) / 2 - logScale,
    sampleWith: matrixSampler((rng) => gaussianMatrix(m, row.factor, col.factor, rng)),
  };
}

/**
 * Matrix t distribution: an `n x p` matrix with the density proportional to
 * `|I + rowSpread^-1 (X - M) colSpread^-1 (X - M)'|^(-(df + n + p - 1) / 2)`.
 *
 * SciPy: `matrix_t(mean, row_spread, col_spread, df)`; Wolfram:
 * `MatrixTDistribution[mean, rowspread, colspread, df]`. For one row or one column it is a
 * multivariate t law whose shape matrix is the spread over `df`.
 *
 * @param mean - Location matrix, `n x p`; the mean for `df > 1`
 * @param rowSpread - Symmetric positive definite `n x n` matrix
 * @param colSpread - Symmetric positive definite `p x p` matrix
 * @param df - Degrees of freedom > 0
 * @returns A {@link MatrixVariateDistribution}
 *
 * @example
 * ```ts
 * matrixTDist([[0]], [[1]], [[3]], 3).pdf([[0]]); // the Student t density with 3 degrees at 0
 * ```
 */
export function matrixTDist(
  mean: readonly (readonly number[])[],
  rowSpread: readonly (readonly number[])[],
  colSpread: readonly (readonly number[])[],
  df: number
): MatrixVariateDistribution {
  const fn = 'matrixTDist';
  _noIgnoredOptions(fn, arguments, 4);
  df = _numberArg(fn, 'df', df);
  requirePositive(fn, 'df', df);
  const { mean: m, row, col } = readSpreads(fn, mean, rowSpread, colSpread);
  const [n, p] = [row.size, col.size];
  const power = (df + n + p - 1) / 2;
  const logScale =
    logMultivariateGamma(p, power) -
    logMultivariateGamma(p, (df + p - 1) / 2) -
    0.5 * (n * p * LN_PI + p * row.logDet + n * col.logDet);
  const logpdf = (x: readonly (readonly number[])[]): f64 => {
    const y = readArgument(fn, x, n, p);
    if (hasNaN(y)) return NaN;
    // det(I + W W') of the smaller size.
    const w = whiten(y, m, row, col);
    const side = p <= n ? w : transposedMatrix(w);
    const gram = side.map((a, i) =>
      side.map((b, j) => a.reduce((s, v, k) => s + v * b[k], i === j ? 1 : 0))
    );
    return logScale - power * (factorPositiveDefinite(gram)?.logDet ?? Infinity);
  };
  return {
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: m.map((r) => r.map((v) => (df > 1 ? v : NaN))),
    mode: m,
    variance: m.map((r, i) =>
      r.map((_, j) =>
        df > 2 ? (row.matrix[i][i] * col.matrix[j][j]) / (df - 2) : df > 1 ? Infinity : NaN
      )
    ),
    // E[ln |I + ...|] is a difference of digamma sums.
    entropy: () =>
      -logScale +
      power * (multivariateDigamma(p, power) - multivariateDigamma(p, (df + p - 1) / 2)),
    sampleWith: matrixSampler((rng) => {
      // X = M + L_row Z T' with T T' inverse Wishart(df + p - 1, colSpread).
      const a = bartlettFactor(p, df + p - 1, rng);
      const t = transposedMatrix(solveLowerRows(a, transposedMatrix(col.factor)));
      return gaussianMatrix(m, row.factor, t, rng);
    }),
  };
}

/** Read the parameters of the two Wishart laws. */
function readWishart(fn: string, df: number, scale: unknown): PositiveDefinite {
  const s = readPositiveDefinite(fn, 'scale', scale);
  if (!(df > s.size - 1) || df === Infinity) {
    throw new RangeError(`${fn}: df must be finite and above ${s.size - 1}`);
  }
  return s;
}

/** `tr(A^-1 B)` for factored positive definite matrices: `|L_A^-1 L_B|^2`. */
const traceRatio = (a: PositiveDefinite, b: PositiveDefinite): f64 =>
  squaredNorm(solveLowerRows(a.factor, b.factor));

/**
 * Wishart distribution: the law of `G G'` for a matrix `G` with `df` independent normal columns of
 * the covariance `scale`. SciPy: `wishart(df, scale)`; Wolfram:
 * `WishartMatrixDistribution[df, scale]`. {@link wishartSample} is its sampler alone.
 *
 * The density is that of the entries on and below the diagonal. It is 0 for a matrix that is not
 * symmetric and positive definite.
 *
 * @param df - Degrees of freedom, a real number above `p - 1`
 * @param scale - Symmetric positive definite `p x p` matrix
 * @returns A {@link MatrixVariateDistribution}
 *
 * @example
 * ```ts
 * wishartDist(5, [[2, 0.5], [0.5, 1]]).mean; // [[10, 2.5], [2.5, 5]]
 * ```
 */
export function wishartDist(
  df: number,
  scale: readonly (readonly number[])[]
): MatrixVariateDistribution {
  const fn = 'wishartDist';
  _noIgnoredOptions(fn, arguments, 2);
  df = _numberArg(fn, 'df', df);
  const s = readWishart(fn, df, scale);
  const p = s.size;
  const v = s.matrix;
  const logNorm = 0.5 * df * (p * Math.LN2 + s.logDet) + logMultivariateGamma(p, df / 2);
  const logpdf = (x: readonly (readonly number[])[]): f64 => {
    const y = readArgument(fn, x, p, p);
    if (hasNaN(y)) return NaN;
    const w = factorPositiveDefinite(y);
    if (w === null) return -Infinity;
    return 0.5 * ((df - p - 1) * w.logDet - traceRatio(s, w)) - logNorm;
  };
  return {
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: scaleMatrix(v, df),
    mode: scaleMatrix(v, df >= p + 1 ? df - p - 1 : NaN),
    variance: v.map((r, i) => r.map((_, j) => df * (v[i][j] ** 2 + v[i][i] * v[j][j]))),
    entropy: () => {
      const meanLogDet = multivariateDigamma(p, df / 2) + p * Math.LN2 + s.logDet;
      return logNorm - 0.5 * (df - p - 1) * meanLogDet + (df * p) / 2;
    },
    sampleWith: matrixSampler((rng) => {
      const a = multiply(s.factor, bartlettFactor(p, df, rng));
      return multiply(a, transposedMatrix(a));
    }),
  };
}

/**
 * Inverse Wishart distribution: the law of the inverse of a Wishart matrix with the scale
 * `scale^-1`. SciPy: `invwishart(df, scale)`; Wolfram:
 * `InverseWishartMatrixDistribution[df, scale]`. MATLAB `iwishrnd(scale, df)` is its sampler alone.
 *
 * @param df - Degrees of freedom, a real number above `p - 1`; the mean exists for `df > p + 1`
 * and the variances for `df > p + 3`
 * @param scale - Symmetric positive definite `p x p` matrix
 * @returns A {@link MatrixVariateDistribution}
 *
 * @example
 * ```ts
 * inverseWishartDist(6, [[2, 0.5], [0.5, 1]]).mean; // [[2/3, 1/6], [1/6, 1/3]]
 * ```
 */
export function inverseWishartDist(
  df: number,
  scale: readonly (readonly number[])[]
): MatrixVariateDistribution {
  const fn = 'inverseWishartDist';
  _noIgnoredOptions(fn, arguments, 2);
  df = _numberArg(fn, 'df', df);
  const s = readWishart(fn, df, scale);
  const p = s.size;
  const v = s.matrix;
  const logNorm = 0.5 * df * (p * Math.LN2 - s.logDet) + logMultivariateGamma(p, df / 2);
  const logpdf = (x: readonly (readonly number[])[]): f64 => {
    const y = readArgument(fn, x, p, p);
    if (hasNaN(y)) return NaN;
    const w = factorPositiveDefinite(y);
    if (w === null) return -Infinity;
    return -0.5 * ((df + p + 1) * w.logDet + traceRatio(w, s)) - logNorm;
  };
  const c = df - p;
  const variance = (i: number, j: number): f64 => {
    if (!(c > 3)) return c > 1 ? Infinity : NaN;
    const top = (c + 1) * v[i][j] ** 2 + (c - 1) * v[i][i] * v[j][j];
    return top / (c * (c - 1) ** 2 * (c - 3));
  };
  return {
    logpdf,
    pdf: (x) => Math.exp(logpdf(x)),
    mean: scaleMatrix(v, c > 1 ? 1 / (c - 1) : NaN),
    mode: scaleMatrix(v, 1 / (df + p + 1)),
    variance: v.map((r, i) => r.map((_, j) => variance(i, j))),
    entropy: () => {
      const meanLogDet = s.logDet - multivariateDigamma(p, df / 2) - p * Math.LN2;
      return logNorm + 0.5 * (df + p + 1) * meanLogDet + (df * p) / 2;
    },
    sampleWith: matrixSampler((rng) => {
      // With scale = L L' the inverse of L^-T A A' L^-1 is T T' for T = L A^-T.
      const t = transposedMatrix(
        solveLowerRows(bartlettFactor(p, df, rng), transposedMatrix(s.factor))
      );
      return multiply(t, transposedMatrix(t));
    }),
  };
}
