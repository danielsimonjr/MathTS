/**
 * Series of physicists' Hermite polynomials `H_k`: arithmetic, evaluation, calculus, fits, roots and
 * conversions, with the names and conventions of `numpy.polynomial.hermite`.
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
import { HERMITE_FAMILY } from './series-families.js';

/**
 * Sum of two Hermite series, as `numpy.polynomial.hermite.hermadd`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * hermadd([1, 2, 3], [3, 2, 1]); // [4, 4, 4]
 * ```
 */
export const hermadd: SeriesBinary = /* @__PURE__ */ bindAdd('hermadd', 1);

/**
 * Difference `c1 - c2` of two Hermite series, as `numpy.polynomial.hermite.hermsub`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * hermsub([1, 2, 3], [3, 2, 1]); // [-2, 0, 2]
 * ```
 */
export const hermsub: SeriesBinary = /* @__PURE__ */ bindAdd('hermsub', -1);

/**
 * Product of a Hermite series and the variable `x`, as `numpy.polynomial.hermite.hermmulx`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermmulx([1, 2, 3]); // [2, 6.5, 1, 1.5]
 * ```
 */
export const hermmulx: SeriesUnary = /* @__PURE__ */ bindMulx('hermmulx', HERMITE_FAMILY);

/**
 * Product of two Hermite series, written as a Hermite series, as `numpy.polynomial.hermite.hermmul`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermmul([1, 2], [0, 1]); // [4, 1, 2]
 * ```
 */
export const hermmul: SeriesBinary = /* @__PURE__ */ bindMul('hermmul', HERMITE_FAMILY);

/**
 * Quotient and remainder of two Hermite series, as `numpy.polynomial.hermite.hermdiv`:
 * `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.
 *
 * @param c1 - Coefficients of the dividend, in ascending degree
 * @param c2 - Coefficients of the divisor, in ascending degree
 * @returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`
 *
 * @example
 * ```typescript
 * hermdiv([1, 2, 3], [0, 1]); // { quotient: [2, 3], remainder: [-5] }
 * ```
 */
export const hermdiv: SeriesDivision = /* @__PURE__ */ bindDiv('hermdiv', HERMITE_FAMILY);

/**
 * Integer power of a Hermite series, as `numpy.polynomial.hermite.hermpow`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @param pow - Non-negative integer exponent
 * @param maxpower - Largest exponent to accept (default 16; `Infinity` for no limit)
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermpow([1, 1], 2); // [3, 2, 1]
 * ```
 */
export const hermpow: SeriesPower = /* @__PURE__ */ bindPow('hermpow', HERMITE_FAMILY);

/**
 * Value of a Hermite series at the points `x` by Clenshaw summation, as `numpy.polynomial.hermite.hermval`.
 *
 * For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated
 * at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the
 * points against the series. The `domain` option maps the points to the window of the family first.
 *
 * @param x - Real or complex point, (nested) array or Matrix of points
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @param options - `tensor` flag, or `{ tensor, domain, window }`
 * @returns The values, with the shape of `x` for one series
 *
 * @example
 * ```typescript
 * hermval(0.5, [1, 2, 3]); // 0
 * ```
 */
export const hermval: SeriesEvaluation = /* @__PURE__ */ bindVal('hermval', HERMITE_FAMILY);

/**
 * Values of the 2-D Hermite series `sum c[i][j] H_i(x) H_j(y)` at paired points, as `numpy.polynomial.hermite.hermval2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermval2d(2, 3, [[1, 2], [3, 4]]); // 121
 * ```
 */
export const hermval2d: SeriesEvaluation2D = /* @__PURE__ */ bindVal2d('hermval2d', HERMITE_FAMILY);

/**
 * Values of the 3-D Hermite series `sum c[i][j][k] H_i(x) H_j(y) H_k(z)` at paired points,
 * as `numpy.polynomial.hermite.hermval3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermval3d(1, 2, 3, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 643
 * ```
 */
export const hermval3d: SeriesEvaluation3D = /* @__PURE__ */ bindVal3d('hermval3d', HERMITE_FAMILY);

/**
 * Values of an N-dimensional Hermite series at paired points, as `numpy.polynomial.hermite.hermvalnd`.
 *
 * @param pts - Array of the N coordinates, all with the same shape
 * @param c - N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`
 * @returns The values, with the shape of one coordinate
 *
 * @example
 * ```typescript
 * hermvalnd([2, 3], [[1, 2], [3, 4]]); // 121
 * ```
 */
export const hermvalnd: SeriesEvaluationND = /* @__PURE__ */ bindValNd('hermvalnd', HERMITE_FAMILY);

/**
 * Values of a 2-D Hermite series on the Cartesian product of `x` and `y`, as `numpy.polynomial.hermite.hermgrid2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape `[...x.shape, ...y.shape]`
 *
 * @example
 * ```typescript
 * hermgrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[67, 87], [121, 157]]
 * ```
 */
export const hermgrid2d: SeriesEvaluation2D = /* @__PURE__ */ bindGrid2d(
  'hermgrid2d',
  HERMITE_FAMILY
);

/**
 * Values of a 3-D Hermite series on the Cartesian product of `x`, `y` and `z`,
 * as `numpy.polynomial.hermite.hermgrid3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Third coordinates
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape `[...x.shape, ...y.shape, ...z.shape]`
 *
 * @example
 * ```typescript
 * hermgrid3d([1, 2], [2], [3], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // [[[643]], [[1165]]]
 * ```
 */
export const hermgrid3d: SeriesEvaluation3D = /* @__PURE__ */ bindGrid3d(
  'hermgrid3d',
  HERMITE_FAMILY
);

/**
 * Derivative of a Hermite series as a Hermite series, as `numpy.polynomial.hermite.hermder`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @param m - Order of the derivative (default 1), or an options object `{ m, scl, axis }`
 * @param scl - Factor applied at each differentiation, for a linear change of variable (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the derivative
 *
 * @example
 * ```typescript
 * hermder([1, 2, 3, 4]); // [4, 12, 24]
 * ```
 */
export const hermder: SeriesDerivative = /* @__PURE__ */ bindDerivative('hermder', HERMITE_FAMILY);

/**
 * Integral of a Hermite series as a Hermite series, as `numpy.polynomial.hermite.hermint`. After each integration
 * the result has the value `k[i]` at `lbnd`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @param m - Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`
 * @param k - Integration constants, at most `m` of them (default 0)
 * @param lbnd - Lower bound of the integral (default 0)
 * @param scl - Factor applied at each integration (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the integral
 *
 * @example
 * ```typescript
 * hermint([1, 2, 3]); // [1, 0.5, 0.5, 0.5]
 * ```
 */
export const hermint: SeriesIntegral = /* @__PURE__ */ bindIntegral('hermint', HERMITE_FAMILY);

/**
 * Hermite series of the straight line `off + scl * x`, as `numpy.polynomial.hermite.hermline`.
 *
 * @param off - Value at `x = 0`
 * @param scl - Slope
 * @returns The coefficients of the line; `[off]` for a zero slope
 *
 * @example
 * ```typescript
 * hermline(3, 2); // [3, 1]
 * ```
 */
export const hermline: SeriesLine = /* @__PURE__ */ bindLine('hermline', HERMITE_FAMILY);

/**
 * Remove the trailing coefficients of magnitude at most `tol` from a Hermite series,
 * as `numpy.polynomial.hermite.hermtrim`. The zero series is `[0]`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @param tol - Largest magnitude to remove (default 0)
 * @returns The remaining coefficients
 *
 * @example
 * ```typescript
 * hermtrim([1, 2, 0.001, 0], 0.01); // [1, 2]
 * ```
 */
export const hermtrim: SeriesTrim = /* @__PURE__ */ bindTrim('hermtrim');

/**
 * Convert a Hermite series to the coefficients of the powers of `x`, as `numpy.polynomial.hermite.herm2poly`.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @returns The power coefficients in ascending order
 *
 * @example
 * ```typescript
 * herm2poly([0, 1, 2]); // [-4, 2, 8]
 * ```
 */
export const herm2poly: SeriesUnary = /* @__PURE__ */ bindToPower('herm2poly', HERMITE_FAMILY);

/**
 * Convert the coefficients of the powers of `x` to a Hermite series, as `numpy.polynomial.hermite.poly2herm`.
 *
 * @param c - Power coefficients, in ascending order
 * @returns The coefficients of the Hermite series
 *
 * @example
 * ```typescript
 * poly2herm([0, 1, 2]); // [1, 0.5, 0.5]
 * ```
 */
export const poly2herm: SeriesUnary = /* @__PURE__ */ bindFromPower('poly2herm', HERMITE_FAMILY);

/**
 * Hermite series of the monic polynomial with the given roots, as `numpy.polynomial.hermite.hermfromroots`.
 *
 * Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest
 * coefficient are rounding).
 *
 * @param roots - Real or complex roots; a multiple root occurs as often as its multiplicity
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermfromroots([-1, 1]); // [-0.5, 0, 0.25]
 * ```
 */
export const hermfromroots: SeriesFromRoots = /* @__PURE__ */ bindFromRoots(
  'hermfromroots',
  HERMITE_FAMILY
);

/**
 * Companion matrix of a Hermite series, as `numpy.polynomial.hermite.hermcompanion`. The basis is scaled so that the
 * matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.
 *
 * @param c - Coefficients of a series of degree 1 or more, in ascending degree
 * @returns The square matrix with one row for each degree below the degree of the series
 *
 * @example
 * ```typescript
 * hermcompanion([1, 2]); // [[-0.25]]
 * ```
 */
export const hermcompanion: SeriesCompanion = /* @__PURE__ */ bindCompanion(
  'hermcompanion',
  HERMITE_FAMILY
);

/**
 * All roots of a Hermite series, as `numpy.polynomial.hermite.hermroots`, sorted by real part and then by
 * imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.
 *
 * @param c - Coefficients of `H_0, H_1, ...`, real or complex, in ascending degree
 * @returns The roots as `Complex` numbers; empty for a constant series
 *
 * @example
 * ```typescript
 * hermroots([1, 2]); // [-0.25] (as Complex)
 * ```
 */
export const hermroots: SeriesRoots = /* @__PURE__ */ bindRoots('hermroots', HERMITE_FAMILY);

/**
 * Vandermonde matrix with the columns `H_0(x), ..., H_deg(x)`, as `numpy.polynomial.hermite.hermvander`.
 *
 * @param x - Sample points; a scalar gives one row
 * @param deg - Largest degree
 * @param options - `{ domain, window }` to map the points first
 * @returns Matrix of the shape `[...x.shape, deg + 1]`
 *
 * @example
 * ```typescript
 * hermvander([0, 2], 2); // [[1, 0, -2], [1, 4, 14]]
 * ```
 */
export const hermvander: SeriesVandermonde = /* @__PURE__ */ bindVander(
  'hermvander',
  HERMITE_FAMILY
);

/**
 * Vandermonde matrix of two variables, as `numpy.polynomial.hermite.hermvander2d`: the column
 * `(deg[1] + 1) * i + j` is `H_i(x) H_j(y)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * hermvander2d([2], [3], [1, 1]); // [[1, 6, 4, 24]]
 * ```
 */
export const hermvander2d: SeriesVandermonde2D = /* @__PURE__ */ bindVander2d(
  'hermvander2d',
  HERMITE_FAMILY
);

/**
 * Vandermonde matrix of three variables, as `numpy.polynomial.hermite.hermvander3d`: the column
 * `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `H_i(x) H_j(y) H_k(z)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY, degZ]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * hermvander3d([2], [3], [4], [1, 1, 0]); // [[1, 6, 4, 24]]
 * ```
 */
export const hermvander3d: SeriesVandermonde3D = /* @__PURE__ */ bindVander3d(
  'hermvander3d',
  HERMITE_FAMILY
);

/**
 * Least-squares fit of a Hermite series to data, as `numpy.polynomial.hermite.hermfit`.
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
 * hermfit([0, 1, 2], [1, 5, 9], 1); // [1, 2] within rounding
 * ```
 */
export const hermfit: SeriesFit = /* @__PURE__ */ bindFit('hermfit', HERMITE_FAMILY);

/**
 * Weight function `exp(-x^2)` for which the Hermite polynomials are orthogonal,
 * as `numpy.polynomial.hermite.hermweight`.
 *
 * @param x - Real point, (nested) array or Matrix of points
 * @returns The weights, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermweight(0); // 1
 * ```
 */
export const hermweight: SeriesWeight = /* @__PURE__ */ bindWeight('hermweight', (x) =>
  Math.exp(-(x * x))
);
