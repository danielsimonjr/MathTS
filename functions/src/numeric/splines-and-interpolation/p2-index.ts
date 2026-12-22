/**
 * Parity barrel for `#1642` (`FN-NUM-6-p2`: Interpolation and splines, part 2/2).
 *
 * Kept strictly disjoint from `#1641`'s `index.ts` and leaf files so both
 * interpolation parity PRs merge cleanly with zero file or symbol collisions.
 *
 * @packageDocumentation
 */

export { P2BSpline } from './p2-core.js';
export type {
  P2VectorInput,
  P2MatrixInput,
  P2ExtrapolateMode,
  P2TckTuple,
  P2ParametricTckTuple,
  P2BSplineLike,
  P2TckInput,
  P2ComplexValue,
} from './p2-core.js';

export {
  generate_knots,
  splinsert,
  bsplineInsert,
  InterpolatedUnivariateSpline,
  LSQUnivariateSpline,
  make_lsq_spline,
  make_smoothing_spline,
  make_splrep,
  make_splprep,
  spalde,
  splder,
  splantider,
  splint,
  splprep,
  sproot,
  Spline2,
} from './p2-bspline-fitpack.js';
export type {
  GenerateKnotsOptions,
  InterpolatedUnivariateSplineOptions,
  LSQUnivariateSplineOptions,
  MakeLsqSplineOptions,
  MakeSmoothingSplineOptions,
  MakeSplrepOptions,
  MakeSplprepOptions,
  SplprepOptions,
  Spline2Options,
  Spline2Result,
} from './p2-bspline-fitpack.js';

export {
  FloaterHormannInterpolator,
  KroghInterpolator,
  krogh_interpolate,
  rationalint,
  Thielecoeff,
  Thiele,
} from './p2-rational-polynomial.js';
export type { FloaterHormannOptions, ThieleOptions } from './p2-rational-polynomial.js';

export { NdBSpline, NdPPoly, NearestNDInterpolator } from './p2-nd-splines.js';
export type {
  P2NDNumericArray,
  NdBSplineOptions,
  NdBSplineEvalOptions,
  NdPPolyOptions,
  NearestNDInterpolatorOptions,
} from './p2-nd-splines.js';

export {
  LSQBivariateSpline,
  SmoothBivariateSpline,
  RectSphereBivariateSpline,
  LSQSphereBivariateSpline,
  SmoothSphereBivariateSpline,
} from './p2-bivariate-sphere.js';
export type {
  LSQBivariateSplineOptions,
  SmoothBivariateSplineOptions,
  RectSphereBivariateSplineOptions,
  LSQSphereBivariateSplineOptions,
  SmoothSphereBivariateSplineOptions,
} from './p2-bivariate-sphere.js';

export {
  SplineClosed,
  SplineDegree,
  SplineKnots,
  SplineWeights,
} from './p2-wolfram-spline-options.js';
export type {
  SplineKnotMode,
  SplineClosedOption,
  SplineDegreeOption,
  SplineKnotsOption,
  SplineWeightsOption,
  SplineInspectable,
} from './p2-wolfram-spline-options.js';
