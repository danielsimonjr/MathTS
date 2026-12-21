import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  parallelStatSum,
  parallelStatMean,
  parallelStatVariance,
  parallelStatStd,
} from './moments.js';
import {
  parallelStatMin,
  parallelStatMax,
  parallelStatMinMax,
  parallelStatMedian,
  parallelStatMode,
  parallelStatProd,
} from './order-and-product.js';
import {
  parallelStatNorm,
  parallelStatDistance,
  parallelStatCorr,
  parallelStatMAD,
  parallelStatMeanAD,
} from './metrics.js';
import {
  parallelStatCumsum,
  parallelStatQuantile,
  parallelStatPercentile,
  parallelStatHistogram,
} from './cumulative-and-quantiles.js';
import { quickSelect, medianSelect, minSelect, maxSelect } from './selection.js';

// =============================================================================
// Export All Parallel Statistics Functions
// =============================================================================

/**
 * Primary export: typed statistics functions
 */
export const typedStatistics = {
  sum: parallelStatSum,
  mean: parallelStatMean,
  variance: parallelStatVariance,
  std: parallelStatStd,
  min: parallelStatMin,
  max: parallelStatMax,
  minMax: parallelStatMinMax,
  median: parallelStatMedian,
  mode: parallelStatMode,
  prod: parallelStatProd,
  norm: parallelStatNorm,
  distance: parallelStatDistance,
  corr: parallelStatCorr,
  /** Mean absolute deviation from the mean — not factory {@link mad} (median AD). */
  mad: parallelStatMAD,
  meanAD: parallelStatMeanAD,
  cumsum: parallelStatCumsum,
  quantile: parallelStatQuantile,
  percentile: parallelStatPercentile,
  histogram: parallelStatHistogram,
  quickSelect,
  medianSelect,
  minSelect,
  maxSelect,
};

/**
 * Initialize statistics processing pool
 */
export async function initializeStatistics(): Promise<void> {
  await computePool.initialize();
}

/**
 * Terminate statistics processing pool
 */
export async function terminateStatistics(): Promise<void> {
  await computePool.terminate();
}
