import { mathTyped, norm2, SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import {
  type StatisticScalar as f64,
  type StatisticIndex as i32,
  toFloat64Array,
} from './helpers.js';

// =============================================================================
// Parallel Norm Functions
// =============================================================================

/**
 * Parallel Euclidean norm (L2 norm) with typed-function dispatch
 */
export const parallelStatNorm = mathTyped('parallelStatNorm', {
  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.norm(data);
    return result.result;
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    const data = toFloat64Array(arr);
    const result = await computePool.norm(data);
    return result.result;
  },

  // With p-norm parameter
  'Float64Array, number': (data: Float64Array, p: f64): f64 => {
    if (p === 2) {
      // Euclidean norm. One plain pass keeps the speed and the bits of the plain path; the scaled
      // 2-norm of core (about 2 to 4.6 times slower) runs only when the sum of squares left the
      // range in which every digit is kept: subnormal squares, an underflow to 0 or an overflow
      // (#1280). A NaN sum is not in that range, so it takes the scaled norm too.
      let sumSq: f64 = 0;
      for (let i: i32 = 0; i < data.length; i++) {
        sumSq += data[i] * data[i];
      }
      return sumSq >= SQUARES_SAFE_MIN && sumSq < Infinity ? Math.sqrt(sumSq) : norm2(data);
    } else if (p === 1) {
      // Manhattan norm
      let sum: f64 = 0;
      for (let i: i32 = 0; i < data.length; i++) {
        sum += Math.abs(data[i]);
      }
      return sum;
    } else if (p === Infinity) {
      // Max norm
      let maxVal: f64 = 0;
      for (let i: i32 = 0; i < data.length; i++) {
        const absVal = Math.abs(data[i]);
        if (absVal > maxVal) maxVal = absVal;
      }
      return maxVal;
    } else if (p === -Infinity) {
      // Min norm
      let minVal: f64 = Infinity;
      for (let i: i32 = 0; i < data.length; i++) {
        const absVal = Math.abs(data[i]);
        if (absVal < minVal) minVal = absVal;
      }
      return minVal;
    } else {
      // General p-norm
      let sum: f64 = 0;
      for (let i: i32 = 0; i < data.length; i++) {
        sum += Math.pow(Math.abs(data[i]), p);
      }
      return Math.pow(sum, 1 / p);
    }
  },

  // Number array with p-norm
  'Array, number': (arr: number[], p: f64): f64 => {
    return parallelStatNorm(toFloat64Array(arr), p) as f64;
  },
});

// =============================================================================
// Parallel Distance Functions
// =============================================================================

/**
 * Parallel Euclidean distance with typed-function dispatch
 */
export const parallelStatDistance = mathTyped('parallelStatDistance', {
  // Float64Array - parallel execution
  'Float64Array, Float64Array': async (a: Float64Array, b: Float64Array): Promise<f64> => {
    const result = await computePool.distance(a, b);
    return result.result;
  },

  // Number arrays
  'Array, Array': async (a: number[], b: number[]): Promise<f64> => {
    const result = await computePool.distance(toFloat64Array(a), toFloat64Array(b));
    return result.result;
  },

  // Two 2D points
  'number, number, number, number': (x1: f64, y1: f64, x2: f64, y2: f64): f64 => {
    return Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
  },
});

// =============================================================================
// Parallel Correlation Functions
// =============================================================================

/**
 * Parallel Pearson correlation coefficient
 */
export const parallelStatCorr = mathTyped('parallelStatCorr', {
  // Float64Array pairs - compute correlation
  'Float64Array, Float64Array': async (x: Float64Array, y: Float64Array): Promise<f64> => {
    const n: i32 = Math.min(x.length, y.length);
    if (n === 0) return NaN;

    // Compute means
    const resultX = await computePool.variance(x);
    const resultY = await computePool.variance(y);

    const meanX = resultX.result.mean;
    const meanY = resultY.result.mean;
    const stdX = resultX.result.std;
    const stdY = resultY.result.std;

    if (stdX === 0 || stdY === 0) return NaN;

    // Compute covariance
    let cov: f64 = 0;
    for (let i: i32 = 0; i < n; i++) {
      cov += (x[i] - meanX) * (y[i] - meanY);
    }
    cov /= n;

    // Correlation coefficient
    return cov / (stdX * stdY);
  },

  // Number arrays
  'Array, Array': async (x: number[], y: number[]): Promise<f64> => {
    return parallelStatCorr(toFloat64Array(x), toFloat64Array(y)) as Promise<f64>;
  },
});

// =============================================================================
// Parallel MAD (Mean Absolute Deviation) Functions
// =============================================================================

/**
 * Mean absolute deviation from the arithmetic mean (divide summed |xᵢ − mean| by n).
 *
 * This is **not** the factory `mad`, which is the median of absolute deviations from
 * the median. For that name use {@link mad} from the statistics factories. Alias:
 * {@link parallelStatMeanAD}.
 *
 * @example
 * ```ts
 * import { mad, parallelStatMAD, parallelStatMeanAD } from '@danielsimonjr/mathts-statistics';
 * mad([1, 2, 3, 4, 5]); // 1 — median absolute deviation
 * await parallelStatMAD([1, 2, 3, 4, 5]); // 1.2 — mean absolute deviation
 * parallelStatMeanAD === parallelStatMAD; // true
 * ```
 */
export const parallelStatMAD = mathTyped('parallelStatMAD', {
  // Float64Array
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const n: i32 = data.length;
    if (n === 0) return NaN;

    // Get mean
    const result = await computePool.mean(data);
    const mean = result.result;

    // Compute mean absolute deviation
    let mad: f64 = 0;
    for (let i: i32 = 0; i < n; i++) {
      mad += Math.abs(data[i] - mean);
    }
    return mad / n;
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    return parallelStatMAD(toFloat64Array(arr)) as Promise<f64>;
  },
});

/** Clearer name for {@link parallelStatMAD} (mean absolute deviation, not median `mad`). */
export const parallelStatMeanAD = parallelStatMAD;
