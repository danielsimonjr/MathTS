import { normalizationFromSecondArg } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { type StatisticScalar as f64, type NormalizationType, toFloat64Array } from './helpers.js';

// =============================================================================
// Parallel Sum Functions
// =============================================================================

/**
 * Parallel sum with typed-function dispatch
 */
export const parallelStatSum = mathTyped('parallelStatSum', {
  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.sum(data);
    return result.result;
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    const data = toFloat64Array(arr);
    const result = await computePool.sum(data);
    return result.result;
  },

  // Variadic form - multiple numbers
  'number, number': (a: f64, b: f64) => a + b,

  'number, number, number': (a: f64, b: f64, c: f64) => a + b + c,

  'number, number, number, number': (a: f64, b: f64, c: f64, d: f64) => a + b + c + d,
});

// =============================================================================
// Parallel Mean Functions
// =============================================================================

/**
 * Parallel mean with typed-function dispatch
 */
export const parallelStatMean = mathTyped('parallelStatMean', {
  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.mean(data);
    return result.result;
  },

  // Number array - parallel execution
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return NaN;
    const data = toFloat64Array(arr);
    const result = await computePool.mean(data);
    return result.result;
  },

  // Variadic form
  'number, number': (a: f64, b: f64) => (a + b) / 2,

  'number, number, number': (a: f64, b: f64, c: f64) => (a + b + c) / 3,

  'number, number, number, number': (a: f64, b: f64, c: f64, d: f64) => (a + b + c + d) / 4,
});

// =============================================================================
// Parallel Variance Functions
// =============================================================================

/**
 * Parallel variance with typed-function dispatch
 *
 * Uses Welford's algorithm for numerical stability
 */
export const parallelStatVariance = mathTyped('parallelStatVariance', {
  // Float64Array with default normalization (unbiased)
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.variance(data);
    // Default to unbiased (n-1 denominator)
    const n = data.length;
    if (n <= 1) return 0;
    // The computePool returns population variance, convert to sample variance
    return (result.result.variance * n) / (n - 1);
  },

  // Float64Array with normalization
  'Float64Array, string': async (
    data: Float64Array,
    normalization: NormalizationType
  ): Promise<f64> => {
    // An unknown normalization throws the TypeError of `variance`; it read as 'unbiased'.
    normalizationFromSecondArg(normalization);
    const result = await computePool.variance(data);
    const n = data.length;

    if (n === 0) return NaN;

    const populationVariance = result.result.variance;

    switch (normalization) {
      case 'uncorrected':
        return populationVariance;
      case 'biased':
        return (populationVariance * n) / (n + 1);
      case 'unbiased':
      default:
        if (n === 1) return 0;
        return (populationVariance * n) / (n - 1);
    }
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return NaN;
    const data = toFloat64Array(arr);
    return parallelStatVariance(data) as Promise<f64>;
  },

  // Number array with normalization
  'Array, string': async (arr: number[], normalization: NormalizationType): Promise<f64> => {
    if (arr.length === 0) return NaN;
    const data = toFloat64Array(arr);
    return parallelStatVariance(data, normalization) as Promise<f64>;
  },

  // Variadic form
  'number, number': (a: f64, b: f64) => {
    const mean = (a + b) / 2;
    return ((a - mean) ** 2 + (b - mean) ** 2) / 1; // unbiased
  },

  'number, number, number': (a: f64, b: f64, c: f64) => {
    const mean = (a + b + c) / 3;
    return ((a - mean) ** 2 + (b - mean) ** 2 + (c - mean) ** 2) / 2; // unbiased
  },
});

// =============================================================================
// Parallel Standard Deviation Functions
// =============================================================================

/**
 * Parallel standard deviation with typed-function dispatch
 */
export const parallelStatStd = mathTyped('parallelStatStd', {
  // Float64Array with default normalization (unbiased)
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.std(data);
    const n = data.length;
    if (n <= 1) return 0;
    // Convert population std to sample std
    return result.result * Math.sqrt(n / (n - 1));
  },

  // Float64Array with normalization
  'Float64Array, string': async (
    data: Float64Array,
    normalization: NormalizationType
  ): Promise<f64> => {
    // The std comes from the pool's population std, not from a root of the variance: the squares
    // of data of order 1e-160 are subnormal, so a root of the variance lost digits (#1280). The
    // factor sqrt(n / (n - k)) is a degree-1 scale, so it cannot underflow. An unknown
    // normalization throws the TypeError of `std`; it read as 'unbiased'.
    normalizationFromSecondArg(normalization);
    const n = data.length;
    if (n === 0) return NaN;
    const populationStd = (await computePool.variance(data)).result.std;
    switch (normalization) {
      case 'uncorrected':
        return populationStd;
      case 'biased':
        return populationStd * Math.sqrt(n / (n + 1));
      case 'unbiased':
      default:
        if (n === 1) return 0;
        return populationStd * Math.sqrt(n / (n - 1));
    }
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return NaN;
    const data = toFloat64Array(arr);
    return parallelStatStd(data) as Promise<f64>;
  },

  // Number array with normalization
  'Array, string': async (arr: number[], normalization: NormalizationType): Promise<f64> => {
    if (arr.length === 0) return NaN;
    const data = toFloat64Array(arr);
    return parallelStatStd(data, normalization) as Promise<f64>;
  },
});
