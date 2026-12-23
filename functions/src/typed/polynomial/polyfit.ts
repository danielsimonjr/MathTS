/**
 * Least-squares polynomial fitting (`polyfit`) with weights, SVD rank diagnostics,
 * covariance matrix estimation, ordering control, and MATLAB-style centering/scaling.
 *
 * Coefficient-order convention:
 * - Default `order` is `'ascending'` (`c[0] + c[1]*x + ... + c[deg]*x^deg`),
 *   consistent with MathTS `polyFit` / `polyval` and `numpy.polynomial.polynomial.polyfit`.
 * - Pass `{ order: 'descending' }` for legacy `numpy.polyfit` and MATLAB `polyfit`
 *   highest-power-first ordering (`p[0]*x^deg + ... + p[deg]`).
 *
 * @packageDocumentation
 */

import { qr, svd } from '@danielsimonjr/mathts-matrix';
import {
  holdsUnits,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import { assertAllocSize } from '../../shared/limits.js';
import type { PredictorInput } from '../../numeric/regression-fits/fit-kernel.js';
import {
  polynomialRegression,
  type PolynomialRegressionFunction,
  type PolynomialTerms,
} from '../../numeric/regression-fits/polynomial-regression.js';
import {
  polyfitWithUnits,
  type UnitPolyFitOptions,
  type UnitPolyFitResult,
} from './polyfit-units.js';
import type { PolyFitOptions, PolyFitResult, PolyFitStructure } from './polyfit-types.js';
import { MAX_POLYNOMIAL_DEGREE } from './size-limits.js';
import {
  assertAllFinite,
  assertAllowedOptions,
  assertFiniteNumber,
  isPlainOptionsObject,
  parseOrder,
  readRealVector,
  type PolynomialOrder,
  type RealVectorInput,
} from './helpers.js';

export type { PolyFitOptions, PolyFitResult, PolyFitStructure } from './polyfit-types.js';

const isMultiColumn = (x: unknown): x is number[][] =>
  Array.isArray(x) && Array.isArray(x[0]) && x[0].length > 1;

const POLYFIT_ALLOWED_OPTIONS = new Set(['w', 'rcond', 'full', 'cov', 'order', 'normalize']);

/**
 * Least-squares polynomial fit via column-scaled SVD, matching
 * `numpy.polynomial.polynomial.polyfit`, `numpy.polyfit`, and MATLAB `polyfit`.
 *
 * Uses **ascending** coefficient order by default (`c[0] + c[1]*x + ... + c[deg]*x^deg`);
 * pass `{ order: 'descending' }` for highest-power-first ordering.
 *
 * When none of `full`, `cov`, or `normalize` is set, returns the coefficient array directly
 * (preserving `Matrix` storage when `x` or `y` is a `VectorMatrix`). When any of `full`,
 * `cov`, or `normalize` is enabled, returns a {@link PolyFitResult} record.
 *
 * The samples may be Units: the coefficient of `x^k` then has the unit of `y` over the unit of `x`
 * to the power `k` (see {@link UnitPolyFitResult}).
 *
 * Regression with several variables (Mathcad `polyfit`): when `x` is a matrix with more than one
 * column, or `deg` is a list of terms, the result is the fitted function. The terms are a total
 * degree, a text such as `'A B AB'`, or a matrix of exponents, see {@link PolynomialTerms}.
 *
 * @param x - 1-D vector of sample x-coordinates, or a matrix with one column per variable
 * @param y - 1-D vector of sample y-values (same length as `x`)
 * @param deg - Non-negative integer polynomial degree, or the terms of a regression
 * @param options - Optional `{ w?, rcond?, full?, cov?, order?, normalize? }`
 * @returns Coefficient vector (default) or {@link PolyFitResult} when diagnostics are requested
 *
 * @example
 * ```typescript
 * polyfit([0, 1, 2, 3], [1, 3, 7, 13], 2); // [1, 1, 1] (ascending)
 * polyfit([0, 1, 2, 3], [1, 3, 7, 13], 2, { order: 'descending', cov: true });
 * polyfit([[0, 0], [1, 0], [0, 1], [1, 1]], [1, 3, 4, 6], 'A B')(2, 2); // 11
 * ```
 */
export function polyfit(
  x: readonly number[] | Float64Array,
  y: readonly number[] | Float64Array,
  deg: number
): number[];
export function polyfit(
  x: RealVectorInput,
  y: RealVectorInput,
  deg: number,
  options: PolyFitOptions & ({ full: true } | { cov: true | 'unscaled' } | { normalize: true })
): PolyFitResult;
export function polyfit(
  x: readonly (readonly number[])[],
  y: readonly number[] | Float64Array,
  terms: PolynomialTerms
): PolynomialRegressionFunction;
export function polyfit(
  x: readonly number[] | Float64Array,
  y: readonly number[] | Float64Array,
  terms: string | readonly (readonly number[])[]
): PolynomialRegressionFunction;
export function polyfit(
  x: RealVectorInput,
  y: RealVectorInput,
  deg: number,
  options?: PolyFitOptions
): number[] | OutputMatrix | PolyFitResult;
export function polyfit(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  deg: number
): NumericOrUnit[];
export function polyfit(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  deg: number,
  options: UnitPolyFitOptions & ({ full: true } | { cov: true | 'unscaled' } | { normalize: true })
): UnitPolyFitResult;
export function polyfit(
  x: NumericOrUnitVector,
  y: NumericOrUnitVector,
  deg: number,
  options?: UnitPolyFitOptions
): NumericOrUnit[] | UnitPolyFitResult;
export function polyfit(
  x: RealVectorInput | NumericOrUnitVector | readonly (readonly number[])[],
  y: RealVectorInput | NumericOrUnitVector,
  deg: PolynomialTerms,
  options?: PolyFitOptions | UnitPolyFitOptions
):
  | number[]
  | OutputMatrix
  | PolyFitResult
  | NumericOrUnit[]
  | UnitPolyFitResult
  | PolynomialRegressionFunction {
  if (typeof deg === 'string' || typeof deg === 'object' || isMultiColumn(x)) {
    if (options !== undefined) {
      throw new RangeError(
        'polyfit: the options apply only to a fit with one variable and a degree'
      );
    }
    return polynomialRegression(x as PredictorInput, y as number[], deg);
  }
  if (holdsUnits(x) || holdsUnits(y)) {
    return polyfitWithUnits(
      (xs, ys, n, o) => polyfit(xs, ys, n, o) as number[] | PolyFitResult,
      x,
      y,
      deg,
      options as UnitPolyFitOptions | undefined
    );
  }
  if (typeof deg !== 'number' || !Number.isInteger(deg)) {
    throw new TypeError('polyfit: deg must be a non-negative integer');
  }
  if (deg < 0) {
    throw new RangeError('polyfit: deg must be a non-negative integer');
  }
  if (deg > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `polyfit: degree ${deg} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }

  let wVec: number[] | null = null;
  let rcondOpt: number | undefined;
  let full = false;
  let covOpt: boolean | 'unscaled' = false;
  let order: PolynomialOrder = 'ascending';
  let normalize = false;

  if (options !== undefined) {
    if (!isPlainOptionsObject(options)) {
      throw new TypeError('polyfit: options must be an object');
    }
    assertAllowedOptions('polyfit', options, POLYFIT_ALLOWED_OPTIONS);
    if (options.w !== undefined) {
      wVec = readRealVector('polyfit', options.w);
    }
    if (options.rcond !== undefined) {
      rcondOpt = assertFiniteNumber('polyfit', 'rcond', options.rcond);
      if (rcondOpt < 0) {
        throw new RangeError('polyfit: rcond must be non-negative');
      }
    }
    if (options.full !== undefined) {
      if (typeof options.full !== 'boolean') {
        throw new TypeError('polyfit: full must be a boolean');
      }
      full = options.full;
    }
    if (options.cov !== undefined) {
      if (typeof options.cov !== 'boolean' && options.cov !== 'unscaled') {
        throw new TypeError("polyfit: cov must be a boolean or 'unscaled'");
      }
      covOpt = options.cov;
    }
    order = parseOrder('polyfit', options.order, 'ascending');
    if (options.normalize !== undefined) {
      if (typeof options.normalize !== 'boolean') {
        throw new TypeError('polyfit: normalize must be a boolean');
      }
      normalize = options.normalize;
    }
  }

  const xsRaw = readRealVector('polyfit', x as RealVectorInput);
  const ysRaw = readRealVector('polyfit', y as RealVectorInput);
  const n = xsRaw.length;
  if (n === 0) {
    throw new RangeError('polyfit: expected non-empty vector for x');
  }
  if (ysRaw.length !== n) {
    throw new RangeError(`polyfit: x and y must have the same length (${n} vs ${ysRaw.length})`);
  }
  assertAllFinite('polyfit', xsRaw);
  assertAllFinite('polyfit', ysRaw);

  if (wVec !== null) {
    if (wVec.length !== n) {
      throw new RangeError(`polyfit: w must have the same length as x (${wVec.length} vs ${n})`);
    }
    assertAllFinite('polyfit', wVec);
  }

  const cols = deg + 1;
  assertAllocSize('polyfit', [n, cols]);

  // Optional MATLAB centering & scaling: mu = [mean(x), std(x, ddof=1)].
  let xs = xsRaw;
  let mu: [number, number] | undefined;
  if (normalize) {
    if (n < 2) {
      throw new RangeError('polyfit: normalize requires at least 2 data points');
    }
    let sum = 0;
    for (let i = 0; i < n; i++) sum += xsRaw[i];
    const meanX = sum / n;
    let ss = 0;
    for (let i = 0; i < n; i++) {
      const diff = xsRaw[i] - meanX;
      ss += diff * diff;
    }
    const stdX = Math.sqrt(ss / (n - 1));
    if (stdX === 0) {
      throw new RangeError('polyfit: cannot normalize when all x values are identical');
    }
    mu = [meanX, stdX];
    xs = xsRaw.map((v) => (v - meanX) / stdX);
  }

  // Build weighted Vandermonde matrix V (in the requested power order) and weighted rhs.
  const V: number[][] = new Array(n);
  const rhs = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const wi = wVec === null ? 1 : wVec[i];
    const row = new Array<number>(cols);
    const xi = xs[i];
    if (order === 'ascending') {
      let pow = 1;
      for (let j = 0; j < cols; j++) {
        row[j] = wi * pow;
        pow *= xi;
      }
    } else {
      let pow = 1;
      for (let j = cols - 1; j >= 0; j--) {
        row[j] = wi * pow;
        pow *= xi;
      }
    }
    V[i] = row;
    rhs[i] = wi * ysRaw[i];
  }

  // Column-scale V so each non-zero column has unit 2-norm (exact NumPy conditioning step).
  const scale = new Array<number>(cols);
  const lhs: number[][] = Array.from({ length: n }, () => new Array<number>(cols));
  for (let j = 0; j < cols; j++) {
    let colSq = 0;
    for (let i = 0; i < n; i++) {
      colSq += V[i][j] * V[i][j];
    }
    const s = Math.sqrt(colSq);
    scale[j] = s === 0 ? 1 : s;
    for (let i = 0; i < n; i++) {
      lhs[i][j] = V[i][j] / scale[j];
    }
  }

  const rcond = rcondOpt ?? n * Number.EPSILON;
  const { U, S: singularValues, V: svdV } = svd(lhs);
  const sMax = singularValues.length > 0 ? singularValues[0] : 0;
  const cutoff = rcond * sMax;
  let rank = 0;
  for (let k = 0; k < singularValues.length; k++) {
    if (singularValues[k] > cutoff) rank++;
  }

  // Minimum-norm SVD solution: c_scaled = sum_{k < rank} ((U[:,k]^T rhs) / S[k]) * V[:,k].
  const cScaled = new Array<number>(cols).fill(0);
  for (let k = 0; k < rank; k++) {
    let utb = 0;
    for (let i = 0; i < n; i++) {
      utb += U[i][k] * rhs[i];
    }
    const factor = utb / singularValues[k];
    for (let j = 0; j < cols; j++) {
      cScaled[j] += factor * svdV[j][k];
    }
  }

  const coefficients = new Array<number>(cols);
  for (let j = 0; j < cols; j++) {
    coefficients[j] = cScaled[j] / scale[j];
  }

  if (!full && !covOpt && !normalize) {
    if (matrixVector(x)) return vectorResult(x, coefficients);
    if (matrixVector(y)) return vectorResult(y, coefficients);
    return coefficients;
  }

  // Compute weighted residual sum of squares.
  let rss = 0;
  for (let i = 0; i < n; i++) {
    let pred = 0;
    for (let j = 0; j < cols; j++) {
      pred += V[i][j] * coefficients[j];
    }
    const diff = rhs[i] - pred;
    rss += diff * diff;
  }
  const residuals = rank === cols && n > cols ? [rss] : [];

  // Covariance matrix (if requested).
  let covMatrix: number[][] | undefined;
  if (covOpt) {
    if (covOpt === true && n <= cols) {
      throw new RangeError(
        'polyfit: the number of data points must exceed deg + 1 to scale the covariance matrix'
      );
    }
    const fac = covOpt === 'unscaled' ? 1 : rss / (n - cols);
    covMatrix = Array.from({ length: cols }, () => new Array<number>(cols).fill(0));
    for (let i = 0; i < cols; i++) {
      for (let j = i; j < cols; j++) {
        let sum = 0;
        for (let k = 0; k < rank; k++) {
          const sk = singularValues[k];
          sum += (svdV[i][k] * svdV[j][k]) / (sk * sk);
        }
        const entry = (sum / (scale[i] * scale[j])) * fac;
        covMatrix[i][j] = entry;
        covMatrix[j][i] = entry;
      }
    }
  }

  // MATLAB-style QR structure S = { R, df, normr }.
  const qrResult = qr(V);
  const R = qrResult.R.toArray();
  const S: PolyFitStructure = {
    R,
    df: Math.max(0, n - cols),
    normr: Math.sqrt(rss),
  };

  const out: PolyFitResult = {
    coefficients,
    residuals,
    rank,
    singularValues: singularValues.slice(),
    rcond,
    S,
  };
  if (covMatrix !== undefined) out.cov = covMatrix;
  if (mu !== undefined) out.mu = mu;
  return out;
}
