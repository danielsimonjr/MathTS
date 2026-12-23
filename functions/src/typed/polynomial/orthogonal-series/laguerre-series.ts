/**
 * Series of Laguerre polynomials `L_k`: arithmetic, evaluation, calculus, fits, roots and
 * conversions, with the names and conventions of `numpy.polynomial.laguerre`.
 * The shared kernel is `series-kernel.ts`.
 *
 * @packageDocumentation
 */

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
import { LAGUERRE_FAMILY } from './series-families.js';

/**
 * Sum of two Laguerre series, as `numpy.polynomial.laguerre.lagadd`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * lagadd([1, 2, 3], [3, 2, 1]); // [4, 4, 4]
 * ```
 */
export const lagadd: SeriesBinary = /* @__PURE__ */ bindAdd('lagadd', 1);

/**
 * Difference `c1 - c2` of two Laguerre series, as `numpy.polynomial.laguerre.lagsub`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * lagsub([1, 2, 3], [3, 2, 1]); // [-2, 0, 2]
 * ```
 */
export const lagsub: SeriesBinary = /* @__PURE__ */ bindAdd('lagsub', -1);

/**
 * Product of a Laguerre series and the variable `x`, as `numpy.polynomial.laguerre.lagmulx`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * lagmulx([1, 2, 3]); // [-1, -1, 11, -9]
 * ```
 */
export const lagmulx: SeriesUnary = /* @__PURE__ */ bindMulx('lagmulx', LAGUERRE_FAMILY);

/**
 * Product of two Laguerre series, written as a Laguerre series, as `numpy.polynomial.laguerre.lagmul`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * lagmul([1, 2], [0, 1]); // [2, -3, 4]
 * ```
 */
export const lagmul: SeriesBinary = /* @__PURE__ */ bindMul('lagmul', LAGUERRE_FAMILY);

/**
 * Quotient and remainder of two Laguerre series, as `numpy.polynomial.laguerre.lagdiv`:
 * `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.
 *
 * @param c1 - Coefficients of the dividend, in ascending degree
 * @param c2 - Coefficients of the divisor, in ascending degree
 * @returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`
 *
 * @example
 * ```typescript
 * lagdiv([1, 2, 3], [0, 1]); // { quotient: [5, 1.5], remainder: [-0.5] }
 * ```
 */
export const lagdiv: SeriesDivision = /* @__PURE__ */ bindDiv('lagdiv', LAGUERRE_FAMILY);

/**
 * Integer power of a Laguerre series, as `numpy.polynomial.laguerre.lagpow`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @param pow - Non-negative integer exponent
 * @param maxpower - Largest exponent to accept (default 16; `Infinity` for no limit)
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * lagpow([1, 1], 2); // [2, 0, 2]
 * ```
 */
export const lagpow: SeriesPower = /* @__PURE__ */ bindPow('lagpow', LAGUERRE_FAMILY);

/**
 * Value of a Laguerre series at the points `x` by Clenshaw summation, as `numpy.polynomial.laguerre.lagval`.
 *
 * For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated
 * at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the
 * points against the series. The `domain` option maps the points to the window of the family first.
 *
 * @param x - Real or complex point, (nested) array or Matrix of points
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @param options - `tensor` flag, or `{ tensor, domain, window }`
 * @returns The values, with the shape of `x` for one series
 *
 * @example
 * ```typescript
 * lagval(0.5, [1, 2, 3]); // 2.375
 * ```
 */
export const lagval: SeriesEvaluation = /* @__PURE__ */ bindVal('lagval', LAGUERRE_FAMILY);

/**
 * Values of the 2-D Laguerre series `sum c[i][j] L_i(x) L_j(y)` at paired points, as `numpy.polynomial.laguerre.lagval2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * lagval2d(2, 3, [[1, 2], [3, 4]]); // 2
 * ```
 */
export const lagval2d: SeriesEvaluation2D = /* @__PURE__ */ bindVal2d('lagval2d', LAGUERRE_FAMILY);

/**
 * Values of the 3-D Laguerre series `sum c[i][j][k] L_i(x) L_j(y) L_k(z)` at paired points,
 * as `numpy.polynomial.laguerre.lagval3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * lagval3d(1, 2, 3, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 2
 * ```
 */
export const lagval3d: SeriesEvaluation3D = /* @__PURE__ */ bindVal3d('lagval3d', LAGUERRE_FAMILY);

/**
 * Values of an N-dimensional Laguerre series at paired points, as `numpy.polynomial.laguerre.lagvalnd`.
 *
 * @param pts - Array of the N coordinates, all with the same shape
 * @param c - N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`
 * @returns The values, with the shape of one coordinate
 *
 * @example
 * ```typescript
 * lagvalnd([2, 3], [[1, 2], [3, 4]]); // 2
 * ```
 */
export const lagvalnd: SeriesEvaluationND = /* @__PURE__ */ bindValNd('lagvalnd', LAGUERRE_FAMILY);

/**
 * Values of a 2-D Laguerre series on the Cartesian product of `x` and `y`, as `numpy.polynomial.laguerre.laggrid2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape `[...x.shape, ...y.shape]`
 *
 * @example
 * ```typescript
 * laggrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[-3, -5], [2, 4]]
 * ```
 */
export const laggrid2d: SeriesEvaluation2D = /* @__PURE__ */ bindGrid2d(
  'laggrid2d',
  LAGUERRE_FAMILY
);

/**
 * Values of a 3-D Laguerre series on the Cartesian product of `x`, `y` and `z`,
 * as `numpy.polynomial.laguerre.laggrid3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Third coordinates
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape `[...x.shape, ...y.shape, ...z.shape]`
 *
 * @example
 * ```typescript
 * laggrid3d([1, 2], [2], [3], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // [[[2]], [[0]]]
 * ```
 */
export const laggrid3d: SeriesEvaluation3D = /* @__PURE__ */ bindGrid3d(
  'laggrid3d',
  LAGUERRE_FAMILY
);

/**
 * Derivative of a Laguerre series as a Laguerre series, as `numpy.polynomial.laguerre.lagder`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @param m - Order of the derivative (default 1), or an options object `{ m, scl, axis }`
 * @param scl - Factor applied at each differentiation, for a linear change of variable (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the derivative
 *
 * @example
 * ```typescript
 * lagder([1, 2, 3, 4]); // [-9, -7, -4]
 * ```
 */
export const lagder: SeriesDerivative = /* @__PURE__ */ bindDerivative('lagder', LAGUERRE_FAMILY);

/**
 * Integral of a Laguerre series as a Laguerre series, as `numpy.polynomial.laguerre.lagint`. After each integration
 * the result has the value `k[i]` at `lbnd`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @param m - Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`
 * @param k - Integration constants, at most `m` of them (default 0)
 * @param lbnd - Lower bound of the integral (default 0)
 * @param scl - Factor applied at each integration (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the integral
 *
 * @example
 * ```typescript
 * lagint([1, 2, 3]); // [1, 1, 1, -3]
 * ```
 */
export const lagint: SeriesIntegral = /* @__PURE__ */ bindIntegral('lagint', LAGUERRE_FAMILY);

/**
 * Laguerre series of the straight line `off + scl * x`, as `numpy.polynomial.laguerre.lagline`.
 *
 * @param off - Value at `x = 0`
 * @param scl - Slope
 * @returns The coefficients of the line; `[off]` for a zero slope
 *
 * @example
 * ```typescript
 * lagline(3, 2); // [5, -2]
 * ```
 */
export const lagline: SeriesLine = /* @__PURE__ */ bindLine('lagline', LAGUERRE_FAMILY);

/**
 * Remove the trailing coefficients of magnitude at most `tol` from a Laguerre series,
 * as `numpy.polynomial.laguerre.lagtrim`. The zero series is `[0]`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @param tol - Largest magnitude to remove (default 0)
 * @returns The remaining coefficients
 *
 * @example
 * ```typescript
 * lagtrim([1, 2, 0.001, 0], 0.01); // [1, 2]
 * ```
 */
export const lagtrim: SeriesTrim = /* @__PURE__ */ bindTrim('lagtrim');

/**
 * Convert a Laguerre series to the coefficients of the powers of `x`, as `numpy.polynomial.laguerre.lag2poly`.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @returns The power coefficients in ascending order
 *
 * @example
 * ```typescript
 * lag2poly([0, 1, 2]); // [3, -5, 1]
 * ```
 */
export const lag2poly: SeriesUnary = /* @__PURE__ */ bindToPower('lag2poly', LAGUERRE_FAMILY);

/**
 * Convert the coefficients of the powers of `x` to a Laguerre series, as `numpy.polynomial.laguerre.poly2lag`.
 *
 * @param c - Power coefficients, in ascending order
 * @returns The coefficients of the Laguerre series
 *
 * @example
 * ```typescript
 * poly2lag([0, 1, 2]); // [5, -9, 4]
 * ```
 */
export const poly2lag: SeriesUnary = /* @__PURE__ */ bindFromPower('poly2lag', LAGUERRE_FAMILY);

/**
 * Laguerre series of the monic polynomial with the given roots, as `numpy.polynomial.laguerre.lagfromroots`.
 *
 * Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest
 * coefficient are rounding).
 *
 * @param roots - Real or complex roots; a multiple root occurs as often as its multiplicity
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * lagfromroots([-1, 1]); // [1, -4, 2]
 * ```
 */
export const lagfromroots: SeriesFromRoots = /* @__PURE__ */ bindFromRoots(
  'lagfromroots',
  LAGUERRE_FAMILY
);

/**
 * Companion matrix of a Laguerre series, as `numpy.polynomial.laguerre.lagcompanion`. The basis is scaled so that the
 * matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.
 *
 * @param c - Coefficients of a series of degree 1 or more, in ascending degree
 * @returns The square matrix with one row for each degree below the degree of the series
 *
 * @example
 * ```typescript
 * lagcompanion([1, 2]); // [[1.5]]
 * ```
 */
export const lagcompanion: SeriesCompanion = /* @__PURE__ */ bindCompanion(
  'lagcompanion',
  LAGUERRE_FAMILY
);

/**
 * All roots of a Laguerre series, as `numpy.polynomial.laguerre.lagroots`, sorted by real part and then by
 * imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.
 *
 * @param c - Coefficients of `L_0, L_1, ...`, real or complex, in ascending degree
 * @returns The roots as `Complex` numbers; empty for a constant series
 *
 * @example
 * ```typescript
 * lagroots([1, 2]); // [1.5] (as Complex)
 * ```
 */
export const lagroots: SeriesRoots = /* @__PURE__ */ bindRoots('lagroots', LAGUERRE_FAMILY);

/**
 * Vandermonde matrix with the columns `L_0(x), ..., L_deg(x)`, as `numpy.polynomial.laguerre.lagvander`.
 *
 * @param x - Sample points; a scalar gives one row
 * @param deg - Largest degree
 * @param options - `{ domain, window }` to map the points first
 * @returns Matrix of the shape `[...x.shape, deg + 1]`
 *
 * @example
 * ```typescript
 * lagvander([0, 2], 2); // [[1, 1, 1], [1, -1, -1]]
 * ```
 */
export const lagvander: SeriesVandermonde = /* @__PURE__ */ bindVander(
  'lagvander',
  LAGUERRE_FAMILY
);

/**
 * Vandermonde matrix of two variables, as `numpy.polynomial.laguerre.lagvander2d`: the column
 * `(deg[1] + 1) * i + j` is `L_i(x) L_j(y)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * lagvander2d([2], [3], [1, 1]); // [[1, -2, -1, 2]]
 * ```
 */
export const lagvander2d: SeriesVandermonde2D = /* @__PURE__ */ bindVander2d(
  'lagvander2d',
  LAGUERRE_FAMILY
);

/**
 * Vandermonde matrix of three variables, as `numpy.polynomial.laguerre.lagvander3d`: the column
 * `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `L_i(x) L_j(y) L_k(z)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY, degZ]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * lagvander3d([2], [3], [4], [1, 1, 0]); // [[1, -2, -1, 2]]
 * ```
 */
export const lagvander3d: SeriesVandermonde3D = /* @__PURE__ */ bindVander3d(
  'lagvander3d',
  LAGUERRE_FAMILY
);

/**
 * Least-squares fit of a Laguerre series to data, as `numpy.polynomial.laguerre.lagfit`.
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
 * lagfit([0, 1, 2], [3, 1, -1], 1); // [1, 2] within rounding
 * ```
 */
export const lagfit: SeriesFit = /* @__PURE__ */ bindFit('lagfit', LAGUERRE_FAMILY);

/**
 * Weight function `exp(-x)` for which the Laguerre polynomials are orthogonal,
 * as `numpy.polynomial.laguerre.lagweight`.
 *
 * @param x - Real point, (nested) array or Matrix of points
 * @returns The weights, with the shape of `x`
 *
 * @example
 * ```typescript
 * lagweight(0); // 1
 * ```
 */
export const lagweight: SeriesWeight = /* @__PURE__ */ bindWeight('lagweight', (x) => Math.exp(-x));
