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

export { type NormalizationType } from '../parallel-summaries/helpers.js';
export {
  parallelStatSum,
  parallelStatMean,
  parallelStatVariance,
  parallelStatStd,
} from '../parallel-summaries/moments.js';
export {
  parallelStatMin,
  parallelStatMax,
  parallelStatMinMax,
  parallelStatMedian,
  parallelStatMode,
  parallelStatProd,
} from '../parallel-summaries/order-and-product.js';
export {
  parallelStatNorm,
  parallelStatDistance,
  parallelStatCorr,
  parallelStatMAD,
  parallelStatMeanAD,
} from '../parallel-summaries/metrics.js';
export {
  parallelStatCumsum,
  parallelStatQuantile,
  parallelStatPercentile,
  parallelStatHistogram,
} from '../parallel-summaries/cumulative-and-quantiles.js';
export {
  quickSelect,
  medianSelect,
  minSelect,
  maxSelect,
} from '../parallel-summaries/selection.js';
export {
  typedStatistics,
  initializeStatistics,
  terminateStatistics,
} from '../parallel-summaries/collection.js';
export { parallelKendallTau, parallelTheilSen } from '../parallel-summaries/pairwise-stats.js';
