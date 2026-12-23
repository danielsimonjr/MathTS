/**
 * Series of Legendre polynomials `P_k`: arithmetic, evaluation, calculus, fits, roots and
 * conversions, with the names and conventions of `numpy.polynomial.legendre`.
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
import { LEGENDRE_FAMILY } from './series-families.js';
import { unitAt } from './series-kernel.js';

/**
 * Sum of two Legendre series, as `numpy.polynomial.legendre.legadd`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * legadd([1, 2, 3], [3, 2, 1]); // [4, 4, 4]
 * ```
 */
export const legadd: SeriesBinary = /* @__PURE__ */ bindAdd('legadd', 1);

/**
 * Difference `c1 - c2` of two Legendre series, as `numpy.polynomial.legendre.legsub`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * legsub([1, 2, 3], [3, 2, 1]); // [-2, 0, 2]
 * ```
 */
export const legsub: SeriesBinary = /* @__PURE__ */ bindAdd('legsub', -1);

/**
 * Product of a Legendre series and the variable `x`, as `numpy.polynomial.legendre.legmulx`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * legmulx([1, 2, 3]); // [0.666666666667, 2.2, 1.333333333333, 1.8]
 * ```
 */
export const legmulx: SeriesUnary = /* @__PURE__ */ bindMulx('legmulx', LEGENDRE_FAMILY);

/**
 * Product of two Legendre series, written as a Legendre series, as `numpy.polynomial.legendre.legmul`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * legmul([1, 2], [0, 1]); // [0.666666666667, 1, 1.333333333333]
 * ```
 */
export const legmul: SeriesBinary = /* @__PURE__ */ bindMul('legmul', LEGENDRE_FAMILY);

/**
 * Quotient and remainder of two Legendre series, as `numpy.polynomial.legendre.legdiv`:
 * `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.
 *
 * @param c1 - Coefficients of the dividend, in ascending degree
 * @param c2 - Coefficients of the divisor, in ascending degree
 * @returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`
 *
 * @example
 * ```typescript
 * legdiv([1, 2, 3], [0, 1]); // { quotient: [2, 4.5], remainder: [-0.5] }
 * ```
 */
export const legdiv: SeriesDivision = /* @__PURE__ */ bindDiv('legdiv', LEGENDRE_FAMILY);

/**
 * Integer power of a Legendre series, as `numpy.polynomial.legendre.legpow`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @param pow - Non-negative integer exponent
 * @param maxpower - Largest exponent to accept (default 16; `Infinity` for no limit)
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * legpow([1, 1], 2); // [1.333333333333, 2, 0.666666666667]
 * ```
 */
export const legpow: SeriesPower = /* @__PURE__ */ bindPow('legpow', LEGENDRE_FAMILY);

/**
 * Value of a Legendre series at the points `x` by Clenshaw summation, as `numpy.polynomial.legendre.legval`.
 *
 * For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated
 * at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the
 * points against the series. The `domain` option maps the points to the window of the family first.
 *
 * @param x - Real or complex point, (nested) array or Matrix of points
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @param options - `tensor` flag, or `{ tensor, domain, window }`
 * @returns The values, with the shape of `x` for one series
 *
 * @example
 * ```typescript
 * legval(0.5, [1, 2, 3]); // 1.625
 * ```
 */
export const legval: SeriesEvaluation = /* @__PURE__ */ bindVal('legval', LEGENDRE_FAMILY);

/**
 * Values of the 2-D Legendre series `sum c[i][j] P_i(x) P_j(y)` at paired points, as `numpy.polynomial.legendre.legval2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * legval2d(2, 3, [[1, 2], [3, 4]]); // 37
 * ```
 */
export const legval2d: SeriesEvaluation2D = /* @__PURE__ */ bindVal2d('legval2d', LEGENDRE_FAMILY);

/**
 * Values of the 3-D Legendre series `sum c[i][j][k] P_i(x) P_j(y) P_k(z)` at paired points,
 * as `numpy.polynomial.legendre.legval3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * legval3d(1, 2, 3, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 122
 * ```
 */
export const legval3d: SeriesEvaluation3D = /* @__PURE__ */ bindVal3d('legval3d', LEGENDRE_FAMILY);

/**
 * Values of an N-dimensional Legendre series at paired points, as `numpy.polynomial.legendre.legvalnd`.
 *
 * @param pts - Array of the N coordinates, all with the same shape
 * @param c - N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`
 * @returns The values, with the shape of one coordinate
 *
 * @example
 * ```typescript
 * legvalnd([2, 3], [[1, 2], [3, 4]]); // 37
 * ```
 */
export const legvalnd: SeriesEvaluationND = /* @__PURE__ */ bindValNd('legvalnd', LEGENDRE_FAMILY);

/**
 * Values of a 2-D Legendre series on the Cartesian product of `x` and `y`, as `numpy.polynomial.legendre.leggrid2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape `[...x.shape, ...y.shape]`
 *
 * @example
 * ```typescript
 * leggrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[22, 28], [37, 47]]
 * ```
 */
export const leggrid2d: SeriesEvaluation2D = /* @__PURE__ */ bindGrid2d(
  'leggrid2d',
  LEGENDRE_FAMILY
);

/**
 * Values of a 3-D Legendre series on the Cartesian product of `x`, `y` and `z`,
 * as `numpy.polynomial.legendre.leggrid3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Third coordinates
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape `[...x.shape, ...y.shape, ...z.shape]`
 *
 * @example
 * ```typescript
 * leggrid3d([1, 2], [2], [3], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // [[[122]], [[207]]]
 * ```
 */
export const leggrid3d: SeriesEvaluation3D = /* @__PURE__ */ bindGrid3d(
  'leggrid3d',
  LEGENDRE_FAMILY
);

/**
 * Derivative of a Legendre series as a Legendre series, as `numpy.polynomial.legendre.legder`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @param m - Order of the derivative (default 1), or an options object `{ m, scl, axis }`
 * @param scl - Factor applied at each differentiation, for a linear change of variable (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the derivative
 *
 * @example
 * ```typescript
 * legder([1, 2, 3, 4]); // [6, 9, 20]
 * ```
 */
export const legder: SeriesDerivative = /* @__PURE__ */ bindDerivative('legder', LEGENDRE_FAMILY);

/**
 * Integral of a Legendre series as a Legendre series, as `numpy.polynomial.legendre.legint`. After each integration
 * the result has the value `k[i]` at `lbnd`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @param m - Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`
 * @param k - Integration constants, at most `m` of them (default 0)
 * @param lbnd - Lower bound of the integral (default 0)
 * @param scl - Factor applied at each integration (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the integral
 *
 * @example
 * ```typescript
 * legint([1, 2, 3]); // [0.333333333333, 0.4, 0.666666666667, 0.6]
 * ```
 */
export const legint: SeriesIntegral = /* @__PURE__ */ bindIntegral('legint', LEGENDRE_FAMILY);

/**
 * Legendre series of the straight line `off + scl * x`, as `numpy.polynomial.legendre.legline`.
 *
 * @param off - Value at `x = 0`
 * @param scl - Slope
 * @returns The coefficients of the line; `[off]` for a zero slope
 *
 * @example
 * ```typescript
 * legline(3, 2); // [3, 2]
 * ```
 */
export const legline: SeriesLine = /* @__PURE__ */ bindLine('legline', LEGENDRE_FAMILY);

/**
 * Remove the trailing coefficients of magnitude at most `tol` from a Legendre series,
 * as `numpy.polynomial.legendre.legtrim`. The zero series is `[0]`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @param tol - Largest magnitude to remove (default 0)
 * @returns The remaining coefficients
 *
 * @example
 * ```typescript
 * legtrim([1, 2, 0.001, 0], 0.01); // [1, 2]
 * ```
 */
export const legtrim: SeriesTrim = /* @__PURE__ */ bindTrim('legtrim');

/**
 * Convert a Legendre series to the coefficients of the powers of `x`, as `numpy.polynomial.legendre.leg2poly`.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @returns The power coefficients in ascending order
 *
 * @example
 * ```typescript
 * leg2poly([0, 1, 2]); // [-1, 1, 3]
 * ```
 */
export const leg2poly: SeriesUnary = /* @__PURE__ */ bindToPower('leg2poly', LEGENDRE_FAMILY);

/**
 * Convert the coefficients of the powers of `x` to a Legendre series, as `numpy.polynomial.legendre.poly2leg`.
 *
 * @param c - Power coefficients, in ascending order
 * @returns The coefficients of the Legendre series
 *
 * @example
 * ```typescript
 * poly2leg([0, 1, 2]); // [0.666666666667, 1, 1.333333333333]
 * ```
 */
export const poly2leg: SeriesUnary = /* @__PURE__ */ bindFromPower('poly2leg', LEGENDRE_FAMILY);

/**
 * Legendre series of the monic polynomial with the given roots, as `numpy.polynomial.legendre.legfromroots`.
 *
 * Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest
 * coefficient are rounding).
 *
 * @param roots - Real or complex roots; a multiple root occurs as often as its multiplicity
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * legfromroots([-1, 1]); // [-0.666666666667, 0, 0.666666666667]
 * ```
 */
export const legfromroots: SeriesFromRoots = /* @__PURE__ */ bindFromRoots(
  'legfromroots',
  LEGENDRE_FAMILY
);

/**
 * Companion matrix of a Legendre series, as `numpy.polynomial.legendre.legcompanion`. The basis is scaled so that the
 * matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.
 *
 * @param c - Coefficients of a series of degree 1 or more, in ascending degree
 * @returns The square matrix with one row for each degree below the degree of the series
 *
 * @example
 * ```typescript
 * legcompanion([1, 2]); // [[-0.5]]
 * ```
 */
export const legcompanion: SeriesCompanion = /* @__PURE__ */ bindCompanion(
  'legcompanion',
  LEGENDRE_FAMILY
);

/**
 * All roots of a Legendre series, as `numpy.polynomial.legendre.legroots`, sorted by real part and then by
 * imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.
 *
 * @param c - Coefficients of `P_0, P_1, ...`, real or complex, in ascending degree
 * @returns The roots as `Complex` numbers; empty for a constant series
 *
 * @example
 * ```typescript
 * legroots([1, 2]); // [-0.5] (as Complex)
 * ```
 */
export const legroots: SeriesRoots = /* @__PURE__ */ bindRoots('legroots', LEGENDRE_FAMILY);

/**
 * Vandermonde matrix with the columns `P_0(x), ..., P_deg(x)`, as `numpy.polynomial.legendre.legvander`.
 *
 * @param x - Sample points; a scalar gives one row
 * @param deg - Largest degree
 * @param options - `{ domain, window }` to map the points first
 * @returns Matrix of the shape `[...x.shape, deg + 1]`
 *
 * @example
 * ```typescript
 * legvander([0, 2], 2); // [[1, 0, -0.5], [1, 2, 5.5]]
 * ```
 */
export const legvander: SeriesVandermonde = /* @__PURE__ */ bindVander(
  'legvander',
  LEGENDRE_FAMILY
);

/**
 * Vandermonde matrix of two variables, as `numpy.polynomial.legendre.legvander2d`: the column
 * `(deg[1] + 1) * i + j` is `P_i(x) P_j(y)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * legvander2d([2], [3], [1, 1]); // [[1, 3, 2, 6]]
 * ```
 */
export const legvander2d: SeriesVandermonde2D = /* @__PURE__ */ bindVander2d(
  'legvander2d',
  LEGENDRE_FAMILY
);

/**
 * Vandermonde matrix of three variables, as `numpy.polynomial.legendre.legvander3d`: the column
 * `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `P_i(x) P_j(y) P_k(z)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY, degZ]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * legvander3d([2], [3], [4], [1, 1, 0]); // [[1, 3, 2, 6]]
 * ```
 */
export const legvander3d: SeriesVandermonde3D = /* @__PURE__ */ bindVander3d(
  'legvander3d',
  LEGENDRE_FAMILY
);

/**
 * Least-squares fit of a Legendre series to data, as `numpy.polynomial.legendre.legfit`.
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
 * legfit([0, 1, 2], [1, 3, 5], 1); // [1, 2] within rounding
 * ```
 */
export const legfit: SeriesFit = /* @__PURE__ */ bindFit('legfit', LEGENDRE_FAMILY);

/**
 * Weight function `1` for which the Legendre polynomials are orthogonal,
 * as `numpy.polynomial.legendre.legweight`.
 *
 * @param x - Real point, (nested) array or Matrix of points
 * @returns The weights, with the shape of `x`
 *
 * @example
 * ```typescript
 * legweight(0); // 1
 * ```
 */
export const legweight: SeriesWeight = /* @__PURE__ */ bindWeight('legweight', unitAt);
