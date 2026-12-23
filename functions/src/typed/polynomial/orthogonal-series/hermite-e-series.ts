/**
 * Series of probabilists' Hermite polynomials `He_k`: arithmetic, evaluation, calculus, fits, roots and
 * conversions, with the names and conventions of `numpy.polynomial.hermite_e`.
 * The shared kernel is `series-kernel.ts`.
 *
 * @packageDocumentation
 */

import type { GaussRule } from '../../../numeric/quadrature/weighted-gauss-nodes.js';
import { rootsHermite } from '../../../numeric/quadrature/weighted-gauss-nodes.js';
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
import { HERMITE_E_FAMILY } from './series-families.js';

/**
 * Sum of two HermiteE series, as `numpy.polynomial.hermite_e.hermeadd`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * hermeadd([1, 2, 3], [3, 2, 1]); // [4, 4, 4]
 * ```
 */
export const hermeadd: SeriesBinary = /* @__PURE__ */ bindAdd('hermeadd', 1);

/**
 * Difference `c1 - c2` of two HermiteE series, as `numpy.polynomial.hermite_e.hermesub`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree, without trailing zeros
 *
 * @example
 * ```typescript
 * hermesub([1, 2, 3], [3, 2, 1]); // [-2, 0, 2]
 * ```
 */
export const hermesub: SeriesBinary = /* @__PURE__ */ bindAdd('hermesub', -1);

/**
 * Product of a HermiteE series and the variable `x`, as `numpy.polynomial.hermite_e.hermemulx`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermemulx([1, 2, 3]); // [2, 7, 2, 3]
 * ```
 */
export const hermemulx: SeriesUnary = /* @__PURE__ */ bindMulx('hermemulx', HERMITE_E_FAMILY);

/**
 * Product of two HermiteE series, written as a HermiteE series, as `numpy.polynomial.hermite_e.hermemul`.
 *
 * @param c1 - Coefficients of the first series, in ascending degree
 * @param c2 - Coefficients of the second series, in ascending degree
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermemul([1, 2], [0, 1]); // [2, 1, 2]
 * ```
 */
export const hermemul: SeriesBinary = /* @__PURE__ */ bindMul('hermemul', HERMITE_E_FAMILY);

/**
 * Quotient and remainder of two HermiteE series, as `numpy.polynomial.hermite_e.hermediv`:
 * `c1 = quotient * c2 + remainder`. A zero divisor throws a `RangeError`.
 *
 * @param c1 - Coefficients of the dividend, in ascending degree
 * @param c2 - Coefficients of the divisor, in ascending degree
 * @returns `{ quotient, remainder }`; the degree of the remainder is below the degree of `c2`
 *
 * @example
 * ```typescript
 * hermediv([1, 2, 3], [0, 1]); // { quotient: [2, 3], remainder: [-2] }
 * ```
 */
export const hermediv: SeriesDivision = /* @__PURE__ */ bindDiv('hermediv', HERMITE_E_FAMILY);

/**
 * Integer power of a HermiteE series, as `numpy.polynomial.hermite_e.hermepow`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @param pow - Non-negative integer exponent
 * @param maxpower - Largest exponent to accept (default 16; `Infinity` for no limit)
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermepow([1, 1], 2); // [2, 2, 1]
 * ```
 */
export const hermepow: SeriesPower = /* @__PURE__ */ bindPow('hermepow', HERMITE_E_FAMILY);

/**
 * Value of a HermiteE series at the points `x` by Clenshaw summation, as `numpy.polynomial.hermite_e.hermeval`.
 *
 * For coefficients of rank 2 or more, the first axis is the degree. By default every series is evaluated
 * at every point (`[...c.shape.slice(1), ...x.shape]`); `tensor: false` (or `false`) broadcasts the
 * points against the series. The `domain` option maps the points to the window of the family first.
 *
 * @param x - Real or complex point, (nested) array or Matrix of points
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @param options - `tensor` flag, or `{ tensor, domain, window }`
 * @returns The values, with the shape of `x` for one series
 *
 * @example
 * ```typescript
 * hermeval(0.5, [1, 2, 3]); // -0.25
 * ```
 */
export const hermeval: SeriesEvaluation = /* @__PURE__ */ bindVal('hermeval', HERMITE_E_FAMILY);

/**
 * Values of the 2-D HermiteE series `sum c[i][j] He_i(x) He_j(y)` at paired points, as `numpy.polynomial.hermite_e.hermeval2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermeval2d(2, 3, [[1, 2], [3, 4]]); // 37
 * ```
 */
export const hermeval2d: SeriesEvaluation2D = /* @__PURE__ */ bindVal2d(
  'hermeval2d',
  HERMITE_E_FAMILY
);

/**
 * Values of the 3-D HermiteE series `sum c[i][j][k] He_i(x) He_j(y) He_k(z)` at paired points,
 * as `numpy.polynomial.hermite_e.hermeval3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermeval3d(1, 2, 3, [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // 122
 * ```
 */
export const hermeval3d: SeriesEvaluation3D = /* @__PURE__ */ bindVal3d(
  'hermeval3d',
  HERMITE_E_FAMILY
);

/**
 * Values of an N-dimensional HermiteE series at paired points, as `numpy.polynomial.hermite_e.hermevalnd`.
 *
 * @param pts - Array of the N coordinates, all with the same shape
 * @param c - N-dimensional coefficients; axis `i` holds the degrees of coordinate `i`
 * @returns The values, with the shape of one coordinate
 *
 * @example
 * ```typescript
 * hermevalnd([2, 3], [[1, 2], [3, 4]]); // 37
 * ```
 */
export const hermevalnd: SeriesEvaluationND = /* @__PURE__ */ bindValNd(
  'hermevalnd',
  HERMITE_E_FAMILY
);

/**
 * Values of a 2-D HermiteE series on the Cartesian product of `x` and `y`, as `numpy.polynomial.hermite_e.hermegrid2d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param c - Coefficients `c[i][j]`
 * @returns The values, with the shape `[...x.shape, ...y.shape]`
 *
 * @example
 * ```typescript
 * hermegrid2d([1, 2], [3, 4], [[1, 2], [3, 4]]); // [[22, 28], [37, 47]]
 * ```
 */
export const hermegrid2d: SeriesEvaluation2D = /* @__PURE__ */ bindGrid2d(
  'hermegrid2d',
  HERMITE_E_FAMILY
);

/**
 * Values of a 3-D HermiteE series on the Cartesian product of `x`, `y` and `z`,
 * as `numpy.polynomial.hermite_e.hermegrid3d`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates
 * @param z - Third coordinates
 * @param c - Coefficients `c[i][j][k]`
 * @returns The values, with the shape `[...x.shape, ...y.shape, ...z.shape]`
 *
 * @example
 * ```typescript
 * hermegrid3d([1, 2], [2], [3], [[[1, 2], [3, 4]], [[5, 6], [7, 8]]]); // [[[122]], [[207]]]
 * ```
 */
export const hermegrid3d: SeriesEvaluation3D = /* @__PURE__ */ bindGrid3d(
  'hermegrid3d',
  HERMITE_E_FAMILY
);

/**
 * Derivative of a HermiteE series as a HermiteE series, as `numpy.polynomial.hermite_e.hermeder`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @param m - Order of the derivative (default 1), or an options object `{ m, scl, axis }`
 * @param scl - Factor applied at each differentiation, for a linear change of variable (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the derivative
 *
 * @example
 * ```typescript
 * hermeder([1, 2, 3, 4]); // [2, 6, 12]
 * ```
 */
export const hermeder: SeriesDerivative = /* @__PURE__ */ bindDerivative(
  'hermeder',
  HERMITE_E_FAMILY
);

/**
 * Integral of a HermiteE series as a HermiteE series, as `numpy.polynomial.hermite_e.hermeint`. After each integration
 * the result has the value `k[i]` at `lbnd`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @param m - Number of integrations (default 1), or an options object `{ m, k, lbnd, scl, axis }`
 * @param k - Integration constants, at most `m` of them (default 0)
 * @param lbnd - Lower bound of the integral (default 0)
 * @param scl - Factor applied at each integration (default 1)
 * @param axis - Axis of `c` that holds the degrees (default 0)
 * @returns The coefficients of the integral
 *
 * @example
 * ```typescript
 * hermeint([1, 2, 3]); // [1, 1, 1, 1]
 * ```
 */
export const hermeint: SeriesIntegral = /* @__PURE__ */ bindIntegral('hermeint', HERMITE_E_FAMILY);

/**
 * HermiteE series of the straight line `off + scl * x`, as `numpy.polynomial.hermite_e.hermeline`.
 *
 * @param off - Value at `x = 0`
 * @param scl - Slope
 * @returns The coefficients of the line; `[off]` for a zero slope
 *
 * @example
 * ```typescript
 * hermeline(3, 2); // [3, 2]
 * ```
 */
export const hermeline: SeriesLine = /* @__PURE__ */ bindLine('hermeline', HERMITE_E_FAMILY);

/**
 * Remove the trailing coefficients of magnitude at most `tol` from a HermiteE series,
 * as `numpy.polynomial.hermite_e.hermetrim`. The zero series is `[0]`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @param tol - Largest magnitude to remove (default 0)
 * @returns The remaining coefficients
 *
 * @example
 * ```typescript
 * hermetrim([1, 2, 0.001, 0], 0.01); // [1, 2]
 * ```
 */
export const hermetrim: SeriesTrim = /* @__PURE__ */ bindTrim('hermetrim');

/**
 * Convert a HermiteE series to the coefficients of the powers of `x`, as `numpy.polynomial.hermite_e.herme2poly`.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @returns The power coefficients in ascending order
 *
 * @example
 * ```typescript
 * herme2poly([0, 1, 2]); // [-2, 1, 2]
 * ```
 */
export const herme2poly: SeriesUnary = /* @__PURE__ */ bindToPower('herme2poly', HERMITE_E_FAMILY);

/**
 * Convert the coefficients of the powers of `x` to a HermiteE series, as `numpy.polynomial.hermite_e.poly2herme`.
 *
 * @param c - Power coefficients, in ascending order
 * @returns The coefficients of the HermiteE series
 *
 * @example
 * ```typescript
 * poly2herme([0, 1, 2]); // [2, 1, 2]
 * ```
 */
export const poly2herme: SeriesUnary = /* @__PURE__ */ bindFromPower(
  'poly2herme',
  HERMITE_E_FAMILY
);

/**
 * HermiteE series of the monic polynomial with the given roots, as `numpy.polynomial.hermite_e.hermefromroots`.
 *
 * Conjugate pairs of roots give real coefficients (imaginary parts below `1e-12` of the largest
 * coefficient are rounding).
 *
 * @param roots - Real or complex roots; a multiple root occurs as often as its multiplicity
 * @returns The coefficients of the result in ascending degree
 *
 * @example
 * ```typescript
 * hermefromroots([-1, 1]); // [0, 0, 1]
 * ```
 */
export const hermefromroots: SeriesFromRoots = /* @__PURE__ */ bindFromRoots(
  'hermefromroots',
  HERMITE_E_FAMILY
);

/**
 * Companion matrix of a HermiteE series, as `numpy.polynomial.hermite_e.hermecompanion`. The basis is scaled so that the
 * matrix is symmetric for a single basis polynomial. The eigenvalues are the roots of the series.
 *
 * @param c - Coefficients of a series of degree 1 or more, in ascending degree
 * @returns The square matrix with one row for each degree below the degree of the series
 *
 * @example
 * ```typescript
 * hermecompanion([1, 2]); // [[-0.5]]
 * ```
 */
export const hermecompanion: SeriesCompanion = /* @__PURE__ */ bindCompanion(
  'hermecompanion',
  HERMITE_E_FAMILY
);

/**
 * All roots of a HermiteE series, as `numpy.polynomial.hermite_e.hermeroots`, sorted by real part and then by
 * imaginary part. The roots are eigenvalues of the companion matrix, refined by Newton steps.
 *
 * @param c - Coefficients of `He_0, He_1, ...`, real or complex, in ascending degree
 * @returns The roots as `Complex` numbers; empty for a constant series
 *
 * @example
 * ```typescript
 * hermeroots([1, 2]); // [-0.5] (as Complex)
 * ```
 */
export const hermeroots: SeriesRoots = /* @__PURE__ */ bindRoots('hermeroots', HERMITE_E_FAMILY);

/**
 * Vandermonde matrix with the columns `He_0(x), ..., He_deg(x)`, as `numpy.polynomial.hermite_e.hermevander`.
 *
 * @param x - Sample points; a scalar gives one row
 * @param deg - Largest degree
 * @param options - `{ domain, window }` to map the points first
 * @returns Matrix of the shape `[...x.shape, deg + 1]`
 *
 * @example
 * ```typescript
 * hermevander([0, 2], 2); // [[1, 0, -1], [1, 2, 3]]
 * ```
 */
export const hermevander: SeriesVandermonde = /* @__PURE__ */ bindVander(
  'hermevander',
  HERMITE_E_FAMILY
);

/**
 * Vandermonde matrix of two variables, as `numpy.polynomial.hermite_e.hermevander2d`: the column
 * `(deg[1] + 1) * i + j` is `He_i(x) He_j(y)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * hermevander2d([2], [3], [1, 1]); // [[1, 3, 2, 6]]
 * ```
 */
export const hermevander2d: SeriesVandermonde2D = /* @__PURE__ */ bindVander2d(
  'hermevander2d',
  HERMITE_E_FAMILY
);

/**
 * Vandermonde matrix of three variables, as `numpy.polynomial.hermite_e.hermevander3d`: the column
 * `(deg[1] + 1) * (deg[2] + 1) * i + (deg[2] + 1) * j + k` is `He_i(x) He_j(y) He_k(z)`.
 *
 * @param x - First coordinates
 * @param y - Second coordinates, with the shape of `x`
 * @param z - Third coordinates, with the shape of `x`
 * @param deg - Largest degrees `[degX, degY, degZ]`
 * @returns Matrix with one row for each point
 *
 * @example
 * ```typescript
 * hermevander3d([2], [3], [4], [1, 1, 0]); // [[1, 3, 2, 6]]
 * ```
 */
export const hermevander3d: SeriesVandermonde3D = /* @__PURE__ */ bindVander3d(
  'hermevander3d',
  HERMITE_E_FAMILY
);

/**
 * Least-squares fit of a HermiteE series to data, as `numpy.polynomial.hermite_e.hermefit`.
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
 * hermefit([0, 1, 2], [1, 3, 5], 1); // [1, 2] within rounding
 * ```
 */
export const hermefit: SeriesFit = /* @__PURE__ */ bindFit('hermefit', HERMITE_E_FAMILY);

/**
 * Weight function `exp(-x^2 / 2)` for which the HermiteE polynomials are orthogonal,
 * as `numpy.polynomial.hermite_e.hermeweight`.
 *
 * @param x - Real point, (nested) array or Matrix of points
 * @returns The weights, with the shape of `x`
 *
 * @example
 * ```typescript
 * hermeweight(0); // 1
 * ```
 */
export const hermeweight: SeriesWeight = /* @__PURE__ */ bindWeight('hermeweight', (x) =>
  Math.exp(-(x * x) / 2)
);

/**
 * Gauss quadrature rule for the weight `exp(-x^2 / 2)` on the real line, as
 * `numpy.polynomial.hermite_e.hermegauss`. The rule is exact for polynomials of degree
 * `2 * deg - 1`. It is `rootsHermite` with the nodes and the weights multiplied by `sqrt(2)`.
 *
 * @param deg - Number of nodes, 1 or more
 * @returns `{ nodes, weights }` with the nodes in ascending order
 *
 * @example
 * ```typescript
 * hermegauss(2); // nodes [-1, 1], weights [1.2533141373155, 1.2533141373155] within rounding
 * ```
 */
export function hermegauss(deg: number): GaussRule {
  const n = readCount('hermegauss', 'deg', deg);
  if (n < 1) throw new RangeError('hermegauss: deg must be at least 1');
  const { nodes, weights } = rootsHermite(n);
  return { nodes: nodes.map((x) => x * Math.SQRT2), weights: weights.map((w) => w * Math.SQRT2) };
}
