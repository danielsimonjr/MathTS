/** Smoothing splines after Dierckx (FITPACK) for curves, surfaces and the sphere. */
export {
  BSplineCurve,
  generate_knots,
  make_lsq_spline,
  make_smoothing_spline,
  make_splprep,
  make_splrep,
  splprep,
} from './smoothing-curves.js';
export type {
  CurveTckInput,
  GenerateKnotsOptions,
  MakeSplprepOptions,
  MakeSplprepResult,
  MakeSplrepOptions,
  SmoothingBoundary,
  SplprepOptions,
  SplprepResult,
} from './smoothing-curves.js';

export {
  LSQBivariateSpline,
  LSQSphereBivariateSpline,
  RectSphereBivariateSpline,
  SmoothBivariateSpline,
  SmoothSphereBivariateSpline,
} from './smooth-surfaces.js';
export type {
  LSQBivariateSplineOptions,
  LSQSphereBivariateSplineOptions,
  PolePair,
  RectSphereBivariateSplineOptions,
  SmoothBivariateSplineOptions,
  SmoothSphereBivariateSplineOptions,
} from './smooth-surfaces.js';

export {
  InterpolatedUnivariateSpline,
  LSQUnivariateSpline,
  spalde,
  splantider,
  splder,
  splinsert,
  splint,
  sproot,
} from './spline-calculus.js';
export type {
  CurveTck,
  InterpolatedUnivariateSplineOptions,
  LSQUnivariateSplineOptions,
  ScalarTck,
  SplinsertOptions,
} from './spline-calculus.js';

export { DWS, Spline2 } from './durbin-watson-spline.js';
export type { Spline2Options, Spline2Result } from './durbin-watson-spline.js';

export {
  BSplineFunction,
  SplineClosed,
  SplineDegree,
  SplineKnots,
  SplineWeights,
} from './spline-descriptors.js';
export type { BSplineFunctionOptions, DescribedSpline } from './spline-descriptors.js';
