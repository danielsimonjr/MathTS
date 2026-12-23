/**
 * Spline and interpolation parity barrel (`@danielsimonjr/mathts-functions`).
 *
 * Re-exports all 1-D, 2-D, N-D, B-spline, Bernstein, piecewise-polynomial,
 * rational, scattered-data, surface, and smoothing interpolation primitives.
 *
 * @packageDocumentation
 */

export type { SplineVectorInput } from './helpers.js';

export { PPoly, mkpp, ppmak, unmkpp, ppval } from './ppoly.js';
export type { ExtrapolateMode, PPForm, PPForm2D, UnmkppResult } from './ppoly.js';

export { BernsteinBasis, BPoly } from './bpoly.js';

export { CubicSpline, spline, csapi, csape, lspline, pspline } from './cubic-splines.js';
export type {
  CubicSplineSideBC,
  CubicSplineBC,
  CubicSplineOptions,
  MathcadSplineEvaluator,
  UnitSplineEvaluator,
  CsapeCondition,
} from './cubic-splines.js';

export { PchipInterpolator, Akima1DInterpolator, makima } from './shape-preserving.js';
export type { Akima1DOptions } from './shape-preserving.js';

export { interp, linterp, interp1, interp1d, interpft } from './interp1d.js';
export type {
  InterpOptions,
  UnitInterpOptions,
  UnitInterp1dOptions,
  UnitInterp1dCallable,
  Interp1Method,
  Interp1dKind,
  Interp1dOptions,
  Interp1dCallable,
  Interp1dMatrixCallable,
} from './interp1d.js';

export {
  sorted,
  brk2knt,
  knt2brk,
  knt2mlt,
  augknt,
  aveknt,
  aptknt,
  chbpnt,
  optknt,
  newknt,
} from './knots.js';
export type { Knt2BrkResult, Knt2MltResult } from './knots.js';

export {
  BSpline,
  make_interp_spline,
  splrep,
  splev,
  UnivariateSpline,
  spmak,
  spapi,
  spap2,
  spaps,
  spcrv,
  Binterp,
} from './bspline-ops.js';
export type {
  BForm,
  BForm2D,
  MakeInterpSplineOptions,
  SplrepOptions,
  TckInput,
  UnivariateSplineOptions,
  SpapsResult,
  BinterpOptions,
  BinterpResult,
} from './bspline-ops.js';

export { stmak, tpaps } from './tpaps-rbf.js';
export type { STBasisType, STForm } from './tpaps-rbf.js';

export { csaps, cscvn, rpmak, rsmak, rscvn } from './matlab-forms.js';
export type { RPForm, RBForm, CsapsPPForm, SplineForm, RsmakShape } from './matlab-forms.js';

export {
  fnval,
  fn2fm,
  fnbrk,
  fnchg,
  fncmb,
  fnder,
  fndir,
  fnint,
  fnjmp,
  fnmin,
  fnrfn,
  fntlr,
  fnxtr,
  fnzeros,
} from './fn-ops.js';
export type { FnMinResult } from './fn-ops.js';

export { RegularGridInterpolator, griddedInterpolant, interp2, interp3 } from './grid-nd.js';
export type {
  GridNDArray,
  RegularGridMethod,
  RegularGridInterpolatorOptions,
  GriddedInterpolantMethod,
  GriddedExtrapolationMethod,
  Interp23Method,
} from './grid-nd.js';

export {
  BivariateSpline,
  RectBivariateSpline,
  bisplrep,
  bisplev,
  Bicubic2D,
} from './bivariate-splines.js';
export type {
  BivariateBSplineTuple,
  BivariateTckInput,
  RectBivariateSplineOptions,
  BisplrepOptions,
} from './bivariate-splines.js';

export {
  LinearNDInterpolator,
  CloughTocher2DInterpolator,
  scatteredInterpolant,
  griddatan,
} from './scattered-nd.js';
export type {
  LinearNDInterpolatorOptions,
  CloughTocher2DOptions,
  ScatteredMethod,
  ScatteredExtrapolationMethod,
  GriddatanMethod,
  Griddata2DMethod,
} from './scattered-nd.js';

export {
  BarycentricInterpolator,
  barycentric_interpolate,
  AAA,
  padecoef,
} from './rational-and-barycentric.js';
export type {
  ComplexRoot,
  BarycentricOptions,
  AAAOptions,
  PadeCoefResult,
} from './rational-and-barycentric.js';

export {
  BezierSurface,
  BSplineSurface,
  franke,
  smooth,
  datastats,
  EstimatedBackground,
} from './surfaces-and-smoothing.js';
export type {
  BezierSurfaceOptions,
  BSplineSurfaceOptions,
  SmoothMethod,
  DataStatsSummary,
  DataStatsPair,
  EstimatedBackgroundOptions,
} from './surfaces-and-smoothing.js';
