/**
 * Bind reductions to the same typed scope that arithmetic uses. Capture the scalar
 * add for sum first, then use the collection operations for dimension reductions.
 */
import { createIsNumeric, createIsInteger } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  factoryScope,
  createDotDivide,
  exactReductions,
  registerExactReductions,
} from '@danielsimonjr/mathts-arithmetic/internal';
import {
  createSum,
  createMean,
  createMin,
  createMax,
  createVariance,
  createVarianceDdof,
  createMedian,
  createMad,
  createProd,
  createMode,
  createCumSum,
  createCorr,
  createQuantileSeq,
  createPartitionSelect,
} from '@danielsimonjr/mathts-statistics/kernels';
import type { PublicMedian, PublicMode, PublicMad } from './overloads.generated.js';
import type {
  ModeOptions,
  ModeInfoResult,
  MadOptions,
} from '../descriptive-measures/reduction-extensions.js';
import { withCumsumOptions, withProdOptions } from './options-signatures.js';
import { createGamma } from '../probability-laws/gamma.js';
import { createBernoulli } from '../probability-laws/bernoulli.js';
import { createFactorial } from '../probability-laws/factorial.js';
import { createKldivergence } from '../probability-laws/kldivergence.js';
import {
  createCompare,
  createLarger,
  createSmaller,
  createSmallerEq,
  createMap,
} from '@danielsimonjr/mathts-matrix/internal';

const scope: typeof factoryScope = { ...factoryScope };

/** Resolve each factory once and make its result available to later factories. */
function bind<D, T>(creator: ((deps: D) => T) & { fn: string }): T {
  const value = creator(scope as D);
  scope[creator.fn] = value;
  return value;
}

bind(createIsNumeric);
bind(createIsInteger);
bind(createMap);
bind(createCompare);
bind(createLarger);
bind(createSmaller);
bind(createSmallerEq);
bind(createDotDivide);
bind(createPartitionSelect);
scope.add = scope.addScalar;
const sum = bind(createSum);
scope.add = factoryScope.add;
const mean = bind(createMean);
const min = bind(createMin);
const max = bind(createMax);
const variance = bind(createVariance);
registerExactReductions({
  ...exactReductions('variance'),
  sum,
  mean,
  min,
  max,
  variance,
  varianceDdof: createVarianceDdof(scope as Parameters<typeof createVarianceDdof>[0]),
});

export const gamma = bind(createGamma);
factoryScope.gamma = gamma;
factoryScope.factorial = bind(createFactorial);
factoryScope.bernoulli = bind(createBernoulli);
export const median = bind(createMedian) as PublicMedian;
export const mode = bind(createMode) as PublicMode & {
  (
    a: readonly number[] | readonly (readonly number[])[] | Float64Array | Float32Array,
    opts: ModeOptions
  ): number | number[] | ModeInfoResult;
};
export const prod = withProdOptions(bind(createProd));
export const cumsum = withCumsumOptions(bind(createCumSum));
export const quantileSeq = bind(createQuantileSeq);
export const mad = bind(createMad) as PublicMad & {
  (
    a: readonly number[] | readonly (readonly number[])[] | Float64Array | Float32Array,
    opts: MadOptions
  ): number;
};
export const corr = bind(createCorr);
export const kldivergence = bind(createKldivergence);
