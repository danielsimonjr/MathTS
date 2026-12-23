/** Interpolants through nodes and tensor-product splines in N dimensions. */
export {
  FloaterHormannInterpolator,
  krogh_interpolate,
  KroghInterpolator,
  NearestNDInterpolator,
  rationalint,
  Thiele,
  Thielecoeff,
} from './node-interpolants.js';
export type {
  FloaterHormannOptions,
  NearestNDInterpolatorOptions,
  NearestQueryOptions,
} from './node-interpolants.js';
export type { NodeValues } from './value-columns.js';
export { NdBSpline, NdPPoly } from './tensor-splines.js';
export type { NdEvaluateOptions } from './tensor-splines.js';
