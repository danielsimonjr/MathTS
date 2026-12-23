/**
 * Series of first-kind Chebyshev polynomials `T_k`: arithmetic, evaluation, calculus, fits, roots and
 * conversions, with the names and conventions of `numpy.polynomial.chebyshev`.
 * The shared kernel is `series-kernel.ts`.
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../../shared/limits.js';
import { cleanZero } from '../helpers.js';
import { MAX_POLYNOMIAL_DEGREE } from '../size-limits.js';
import {
  bindAdd,
  bindCompanion,
  bindDerivative,
  bindDiv,
  bindFit,
  bindFromPower,
  bindFromRoots,
  bindGrid2d,
  bindGrid3d,
  bindIntegral,
  bindLine,
  bindMul,
  bindMulx,
  bindPow,
  bindRoots,
  bindToPower,
  bindTrim,
  bindVal,
  bindVal2d,
  bindVal3d,
  bindValNd,
  bindVander,
  bindVander2d,
  bindVander3d,
  bindWeight,
  readCount,
  type SeriesBinary,
  type SeriesCompanion,
  type SeriesDerivative,
  type SeriesDivision,
  type SeriesEvaluation,
  type SeriesEvaluation2D,
  type SeriesEvaluation3D,
  type SeriesEvaluationND,
  type SeriesFit,
  type SeriesFromRoots,
  type SeriesIntegral,
  type SeriesLine,
  type SeriesPower,
  type SeriesRoots,
  type SeriesTrim,
  type SeriesUnary,
  type SeriesVandermonde,
  type SeriesVandermonde2D,
  type SeriesVandermonde3D,
  type SeriesWeight,
} from './series-bindings.js';
import { CHEBYSHEV_FAMILY } from './series-families.js';
import { vandermonde } from './series-kernel.js';

/**
 * Sum of two Chebyshev series, as `numpy.polynomial.chebyshev.chebadd`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * chebadd([1, 2, 3], [3, 2, 1]); // [4, 4, 4]
 * ```
 */
export const chebadd: SeriesBinary = /* @__PURE__ */ bindAdd('chebadd', 1);

/**
 * Difference `c1 - c2` of two Chebyshev series, as `numpy.polynomial.chebyshev.chebsub`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * chebsub([1, 2, 3], [3, 2, 1]); // [-2, 0, 2]
 * ```
 */
export const chebsub: SeriesBinary = /* @__PURE__ */ bindAdd('chebsub', -1);

/**
 * Product of a Chebyshev series and the variable `x`, as `numpy.polynomial.chebyshev.chebmulx`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * chebmulx([1, 2, 3]); // [1, 2.5, 1, 1.5]
 * ```
 */
export const chebmulx: SeriesUnary = /* @__PURE__ */ bindMulx('chebmulx', CHEBYSHEV_FAMILY);

/**
 * Product of two Chebyshev series, written as a Chebyshev series, as `numpy.polynomial.chebyshev.chebmul`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * chebmul([1, 2], [0, 1]); // [1, 1, 1]
 * ```
 */
export const chebmul: SeriesBinary = /* @__PURE__ */ bindMul('chebmul', CHEBYSHEV_FAMILY);

/**
 * Quotient and remainder of two Chebyshev series, as `numpy.polynomial.chebyshev.chebdiv`:
 * `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.
 *
 * @param c1 - Coefficients of the dividend, in ascending degree
 * @param c2 - Coefficients of the divisor, in ascending degree
 * @returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`
 *
 * @example
 * ```typescript
 * chebdiv([1, 2, 3], [0, 1]); // { quotient: [2, 6], remainder: [-2] }
 * ```
 */
export const chebdiv: SeriesDivision = /* @__PURE__ */ bindDiv('chebdiv', CHEBYSHEV_FAMILY);

/**
 * Integer power of a Chebyshev series, as `numpy.polynomial.chebyshev.chebpow`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @param pow - Non-negative integer exponent
 * @param maxpower - Largest exponent to accept (default 16; `Infinity` for no limit)
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * chebpow([1, 1], 2); // [1.5, 2, 0.5]
 * ```
 */
export const chebpow: SeriesPower = /* @__PURE__ */ bindPow('chebpow', CHEBYSHEV_FAMILY);

/**
 * Value of a Chebyshev series at the points `x` by Clenshaw summation, as `numpy.polynomial.chebyshev.chebval`.
 *
 * For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated
 * at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the
 * points against the series. The `domain` option maps the points to the window of the family first.
 *
 * @param x - Real or complex point, (nested) array or Matrix of points
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @param options - `tensor` flag, or `{ tensor, domain, window }`
 * @returns The values, with the shape of `x` for one series
 *
 * @example
 * ```typescript
 * chebval(0.5, [1, 2, 3]); // 0.5
 * ```
 */
export const chebval: SeriesEvaluation = /* @__PURE__ */ bindVal('chebval', CHEBYSHEV_FAMILY);

/**
 * Values of the 2-D Chebyshev series `sum c[i][j] T_i(x) T_j(y)` at paired points, as `numpy.polynomial.chebyshev.chebval2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * chebval2d(2, 3, [[1, 2], [3, 4]]); // 37
 * ```
 */
export const chebval2d: SeriesEvaluation2D = /* @__PURE__ */ bindVal2d(
  'chebval2d',
  CHEBYSHEV_FAMILY
);

/**
 * Values of the 3-D Chebyshev series `sum c[i][j][k] T_i(x) T_j(y) T_k(z)` at paired points,
 * as `numpy.polynomial.chebyshev.chebval3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * chebval3d(1, 2, 3, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 122
 * ```
 */
export const chebval3d: SeriesEvaluation3D = /* @__PURE__ */ bindVal3d(
  'chebval3d',
  CHEBYSHEV_FAMILY
);

/**
 * Values of an N-dimensional Chebyshev series at paired points, as `numpy.polynomial.chebyshev.chebvalnd`.
 *
 * @param pts - Array of the N coordinates, all with the same shape
 * @param c - N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`
 * @returns The values, with the shape of one coordinate
 *
 * @example
 * ```typescript
 * chebvalnd([2, 3], [[1, 2], [3, 4]]); // 37
 * ```
 */
export const chebvalnd: SeriesEvaluationND = /* @__PURE__ */ bindValNd(
  'chebvalnd',
  CHEBYSHEV_FAMILY
);

/**
 * Values of a 2-D Chebyshev series on the Cartesian product of `x` and `y`, as `numpy.polynomial.chebyshev.chebgrid2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape `[...x.shape, ...y.shape]`
 *
 * @example
 * ```typescript
 * chebgrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[22, 28], [37, 47]]
 * ```
 */
export const chebgrid2d: SeriesEvaluation2D = /* @__PURE__ */ bindGrid2d(
  'chebgrid2d',
  CHEBYSHEV_FAMILY
);

/**
 * Values of a 3-D Chebyshev series on the Cartesian product of `x`, `y` and `z`,
 * as `numpy.polynomial.chebyshev.chebgrid3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Third coordinates
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape `[...x.shape, ...y.shape, ...z.shape]`
 *
 * @example
 * ```typescript
 * chebgrid3d([1, 2], [2], [3], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // [[[122]], [[207]]]
 * ```
 */
export const chebgrid3d: SeriesEvaluation3D = /* @__PURE__ */ bindGrid3d(
  'chebgrid3d',
  CHEBYSHEV_FAMILY
);

/**
 * Derivative of a Chebyshev series as a Chebyshev series, as `numpy.polynomial.chebyshev.chebder`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @param m - Order of the derivative (default 1), or an options object `{ m, scl, axis }`
 * @param scl - Factor applied at each differentiation, for a linear change of variable (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the derivative
 *
 * @example
 * ```typescript
 * chebder([1, 2, 3, 4]); // [14, 12, 24]
 * ```
 */
export const chebder: SeriesDerivative = /* @__PURE__ */ bindDerivative(
  'chebder',
  CHEBYSHEV_FAMILY
);

/**
 * Integral of a Chebyshev series as a Chebyshev series, as `numpy.polynomial.chebyshev.chebint`. After each integration
 * the result has the value `k[i]` at `lbnd`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @param m - Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`
 * @param k - Integration constants, at most `m` of them (default 0)
 * @param lbnd - Lower bound of the integral (default 0)
 * @param scl - Factor applied at each integration (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the integral
 *
 * @example
 * ```typescript
 * chebint([1, 2, 3]); // [0.5, -0.5, 0.5, 0.5]
 * ```
 */
export const chebint: SeriesIntegral = /* @__PURE__ */ bindIntegral('chebint', CHEBYSHEV_FAMILY);

/**
 * Chebyshev series of the straight line `off + scl * x`, as `numpy.polynomial.chebyshev.chebline`.
 *
 * @param off - Value at `x = 0`
 * @param scl - Slope
 * @returns The coefficients of the line; `[off]` for a zero slope
 *
 * @example
 * ```typescript
 * chebline(3, 2); // [3, 2]
 * ```
 */
export const chebline: SeriesLine = /* @__PURE__ */ bindLine('chebline', CHEBYSHEV_FAMILY);

/**
 * Remove the trailing coefficients of magnitude at most `tol` from a Chebyshev series,
 * as `numpy.polynomial.chebyshev.chebtrim`. The zero series is `[0]`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @param tol - Largest magnitude to remove (default 0)
 * @returns The remaining coefficients
 *
 * @example
 * ```typescript
 * chebtrim([1, 2, 0.001, 0], 0.01); // [1, 2]
 * ```
 */
export const chebtrim: SeriesTrim = /* @__PURE__ */ bindTrim('chebtrim');

/**
 * Convert a Chebyshev series to the coefficients of the powers of `x`, as `numpy.polynomial.chebyshev.cheb2poly`.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @returns The power coefficients in ascending order
 *
 * @example
 * ```typescript
 * cheb2poly([0, 1, 2]); // [-2, 1, 4]
 * ```
 */
export const cheb2poly: SeriesUnary = /* @__PURE__ */ bindToPower('cheb2poly', CHEBYSHEV_FAMILY);

/**
 * Convert the coefficients of the powers of `x` to a Chebyshev series, as `numpy.polynomial.chebyshev.poly2cheb`.
 *
 * @param c - Power coefficients, in ascending order
 * @returns The coefficients of the Chebyshev series
 *
 * @example
 * ```typescript
 * poly2cheb([0, 1, 2]); // [1, 1, 1]
 * ```
 */
export const poly2cheb: SeriesUnary = /* @__PURE__ */ bindFromPower('poly2cheb', CHEBYSHEV_FAMILY);

/**
 * Chebyshev series of the monic polynomial with the given roots, as `numpy.polynomial.chebyshev.chebfromroots`.
 *
 * Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest
 * coefficient are rounding).
 *
 * @param roots - Real or complex roots; a multiple root occurs as often as its multiplicity
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * chebfromroots([-1, 1]); // [-0.5, 0, 0.5]
 * ```
 */
export const chebfromroots: SeriesFromRoots = /* @__PURE__ */ bindFromRoots(
  'chebfromroots',
  CHEBYSHEV_FAMILY
);

/**
 * Companion matrix of a Chebyshev series, as `numpy.polynomial.chebyshev.chebcompanion`. The basis is scaled so that the
 * matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.
 *
 * @param c - Coefficients of a series of degree 1 or more, in ascending degree
 * @returns The square matrix with one row for each degree below the degree of the series
 *
 * @example
 * ```typescript
 * chebcompanion([1, 2]); // [[-0.5]]
 * ```
 */
export const chebcompanion: SeriesCompanion = /* @__PURE__ */ bindCompanion(
  'chebcompanion',
  CHEBYSHEV_FAMILY
);

/**
 * All roots of a Chebyshev series, as `numpy.polynomial.chebyshev.chebroots`, sorted by real part and then by
 * imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.
 *
 * @param c - Coefficients of `T_0, T_1, ...`, real or complex, in ascending degree
 * @returns The roots as `Complex` numbers; empty for a constant series
 *
 * @example
 * ```typescript
 * chebroots([1, 2]); // [-0.5] (as Complex)
 * ```
 */
export const chebroots: SeriesRoots = /* @__PURE__ */ bindRoots('chebroots', CHEBYSHEV_FAMILY);

/**
 * Vandermonde matrix with the columns `T_0(x), ..., T_deg(x)`, as `numpy.polynomial.chebyshev.chebvander`.
 *
 * @param x - Sample points; a scalar gives one row
 * @param deg - Largest degree
 * @param options - `{ domain, window }` to map the points first
 * @returns Matrix of the shape `[...x.shape, deg + 1]`
 *
 * @example
 * ```typescript
 * chebvander([0, 2], 2); // [[1, 0, -1], [1, 2, 7]]
 * ```
 */
export const chebvander: SeriesVandermonde = /* @__PURE__ */ bindVander(
  'chebvander',
  CHEBYSHEV_FAMILY
);

/**
 * Vandermonde matrix of two variables, as `numpy.polynomial.chebyshev.chebvander2d`: the column
 * `(deg[1] + 1) * i + j` is `T_i(x) T_j(y)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * chebvander2d([2], [3], [1, 1]); // [[1, 3, 2, 6]]
 * ```
 */
export const chebvander2d: SeriesVandermonde2D = /* @__PURE__ */ bindVander2d(
  'chebvander2d',
  CHEBYSHEV_FAMILY
);

/**
 * Vandermonde matrix of three variables, as `numpy.polynomial.chebyshev.chebvander3d`: the column
 * `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `T_i(x) T_j(y) T_k(z)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY, degZ]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * chebvander3d([2], [3], [4], [1, 1, 0]); // [[1, 3, 2, 6]]
 * ```
 */
export const chebvander3d: SeriesVandermonde3D = /* @__PURE__ */ bindVander3d(
  'chebvander3d',
  CHEBYSHEV_FAMILY
);

/**
 * Least-squares fit of a Chebyshev series to data, as `numpy.polynomial.chebyshev.chebfit`.
 *
 * The solve uses the SVD of the Vandermonde matrix with columns of unit norm. NumPy warns about a
 * rank-deficient system; here, read `rank` from the result with `full: true`.
 *
 * @param x - Real sample points
 * @param y - Real or complex data, a vector or one column for each data set
 * @param deg - Largest degree, or a list of the degrees to include
 * @param options - `{ w, rcond, full, domain, window }`; `domain` maps `x` to the window of the family first
 * @returns The coefficients, or a `SeriesFitResult` with `full: true`
 *
 * @example
 * ```typescript
 * chebfit([0, 1, 2], [1, 3, 5], 1); // [1, 2] within rounding
 * ```
 */
export const chebfit: SeriesFit = /* @__PURE__ */ bindFit('chebfit', CHEBYSHEV_FAMILY);

/**
 * Weight function `1 / (sqrt(1 + x) * sqrt(1 - x))` for which the Chebyshev polynomials are orthogonal,
 * as `numpy.polynomial.chebyshev.chebweight`.
 * It is infinite at -1 and 1 and NaN outside that interval.
 *
 * @param x - Real point, (nested) array or Matrix of points
 * @returns The weights, with the shape of `x`
 *
 * @example
 * ```typescript
 * chebweight(0); // 1
 * ```
 */
export const chebweight: SeriesWeight = /* @__PURE__ */ bindWeight(
  'chebweight',
  (x) => 1 / (Math.sqrt(1 + x) * Math.sqrt(1 - x))
);

/**
 * Chebyshev points of the first kind: the `npts` zeros of `T_npts` in ascending order, as
 * `numpy.polynomial.chebyshev.chebpts1`. `rootsChebyshevT` gives the same nodes with the
 * quadrature weights.
 *
 * @param npts - Number of points, 1 or more
 * @returns The points in ascending order; the middle point of an odd count is exactly 0
 *
 * @example
 * ```typescript
 * chebpts1(3); // [-0.8660254037844386, 0, 0.8660254037844386]
 * ```
 */
export function chebpts1(npts: number): number[] {
  const n = readCount('chebpts1', 'npts', npts);
  if (n < 1) throw new RangeError('chebpts1: npts must be at least 1');
  assertAllocSize('chebpts1', [n]);
  return Array.from({ length: n }, (_, k) =>
    cleanZero(Math.sin(((0.5 * Math.PI) / n) * (2 * k + 1 - n)))
  );
}

/**
 * Chebyshev points of the second kind: `npts` points `cos(pi * k / (npts - 1))` in ascending
 * order, with both ends of `[-1, 1]`, as `numpy.polynomial.chebyshev.chebpts2`.
 *
 * @param npts - Number of points, 2 or more
 * @returns The points in ascending order; the middle point of an odd count is exactly 0
 *
 * @example
 * ```typescript
 * chebpts2(3); // [-1, 0, 1]
 * ```
 */
export function chebpts2(npts: number): number[] {
  const n = readCount('chebpts2', 'npts', npts);
  if (n < 2) throw new RangeError('chebpts2: npts must be at least 2');
  assertAllocSize('chebpts2', [n]);
  // sin keeps the points symmetric about an exact 0, which cos(pi/2) does not.
  return Array.from({ length: n }, (_, k) =>
    cleanZero(Math.sin(((0.5 * Math.PI) / (n - 1)) * (2 * k + 1 - n)))
  );
}

/**
 * Chebyshev series that interpolates a function at the Chebyshev points of the first kind, as
 * `numpy.polynomial.chebyshev.chebinterpolate`.
 *
 * NumPy calls the function once with the array of the points; this function calls it once for each
 * point. `Chebyshev.interpolate` interpolates on another interval.
 *
 * @param func - Real function on `[-1, 1]`, called as `func(x, ...args)`
 * @param deg - Degree of the series
 * @param args - More arguments for `func`
 * @returns The `deg + 1` coefficients in ascending degree
 *
 * @example
 * ```typescript
 * chebinterpolate((x) => x * x, 2); // [0.5, 0, 0.5] within rounding
 * ```
 */
export function chebinterpolate<Args extends readonly unknown[] = []>(
  func: (x: number, ...args: Args) => number,
  deg: number,
  args?: Args
): number[] {
  if (typeof func !== 'function') {
    throw new TypeError('chebinterpolate: func must be a function');
  }
  const degree = readCount('chebinterpolate', 'deg', deg);
  if (degree > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `chebinterpolate: degree ${degree} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  if (args !== undefined && !Array.isArray(args)) {
    throw new TypeError('chebinterpolate: args must be an array');
  }
  const order = degree + 1;
  const re = chebpts1(order);
  const call = func as (x: number, ...rest: readonly unknown[]) => unknown;
  const values = re.map((x) => {
    const value = call(x, ...(args ?? []));
    if (typeof value !== 'number') {
      throw new TypeError('chebinterpolate: func must return a number');
    }
    return value;
  });
  const basis = vandermonde(
    'chebinterpolate',
    CHEBYSHEV_FAMILY,
    { shape: [order], re, im: null },
    degree
  ).re;
  return Array.from({ length: order }, (_, k) => {
    let sum = 0;
    for (let i = 0; i < order; i++) sum += basis[i * order + k] * values[i];
    return cleanZero(sum / (k === 0 ? order : order / 2));
  });
}
