/**
 * Typed Statistics Functions (Parallel-First)
 *
 * AssemblyScript-friendly TypeScript implementations with typed-function
 * integration and workerpool parallel execution.
 *
 * Following the parallel-first philosophy per CLAUDE.md:
 * - Use workers for ALL array transformations (Float64Array)
 * - Use workers for ALL numerical computations that can be batched
 * - Only fall back to sequential for trivial scalar operations
 *
 * @packageDocumentation
 */

export { type NormalizationType } from './summaries/helpers.js';
export {
  parallelStatSum,
  parallelStatMean,
  parallelStatVariance,
  parallelStatStd,
} from './summaries/moments.js';
export {
  parallelStatMin,
  parallelStatMax,
  parallelStatMinMax,
  parallelStatMedian,
  parallelStatMode,
  parallelStatProd,
} from './summaries/order-and-product.js';
export {
  parallelStatNorm,
  parallelStatDistance,
  parallelStatCorr,
  parallelStatMAD,
  parallelStatMeanAD,
} from './summaries/metrics.js';
export {
  parallelStatCumsum,
  parallelStatQuantile,
  parallelStatPercentile,
  parallelStatHistogram,
} from './summaries/cumulative-and-quantiles.js';
export { quickSelect, medianSelect, minSelect, maxSelect } from './summaries/selection.js';
export {
  typedStatistics,
  initializeStatistics,
  terminateStatistics,
} from './summaries/collection.js';
