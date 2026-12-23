/**
 * NumPy reductions that MathTS had no name for: index reductions, NaN-aware reductions,
 * percentiles and the cumulative functions of the array API (`#1609`). The options `axis`,
 * `keepdims`, `where`, `initial`, `dtype` and `out` of `sum`, `prod`, `mean`, `median`, `max`,
 * `min`, `std`, `variance`, `cumsum`, `cumprod` and `ptp` use the same engine.
 *
 * @packageDocumentation
 */

/** `numpy.amax` and `numpy.amin`: other names of `max` and `min`. */
export { max as amax, min as amin } from '@danielsimonjr/mathts-arithmetic/internal';

export {
  argmax,
  argmin,
  nanargmax,
  nanargmin,
  countNonzero,
  type ArgExtremumOptions,
  type CountNonzeroOptions,
} from './index-extrema.js';
export {
  nanmax,
  nanmin,
  nansum,
  nanprod,
  nancumsum,
  nancumprod,
  cumulativeSum,
  cumulativeProd,
  type NanAccumulateOptions,
  type NanCumulateOptions,
  type NanExtremumOptions,
} from './nan-aware.js';
export { percentile, nanpercentile, nanquantile, type PercentileOptions } from './percentiles.js';
export type { AxisArgument } from './arguments.js';
export type {
  AxisReductionCall,
  AxisReductionInput,
  NanReduceOptions,
} from '@danielsimonjr/mathts-arithmetic/internal';
export type {
  AxisCumulateOptions,
  AxisReduceOptions,
  ReductionDtype,
  ReductionOutType,
} from '@danielsimonjr/mathts-matrix/internal';
