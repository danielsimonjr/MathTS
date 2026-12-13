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

import { vectorCoordinates, type ScientificVector } from '../shared/number-matrix.js';
import { unaryVectorTransform } from '../shared/vector-transform.js';
import { mathTyped, neumaierCumsum, norm2, SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { sortF64Dispatch } from '../wasm/sort/wasm-bridge.js';
import {
  medianInPlace,
  minFrom,
  quickSelectInPlace,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from '../utils/limits.js';
import { assertNumberScalar, hasNaN } from '../shared/number-matrix.js';
import { normalizationFromSecondArg } from '../statistics/numeric-data.js';

// =============================================================================
// AssemblyScript-Compatible Type Aliases
// =============================================================================

/** 64-bit float (default for decimals) */
type f64 = number;

/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Normalization Types
// =============================================================================

/**
 * Normalization type for variance computation
 */
export type NormalizationType = 'unbiased' | 'uncorrected' | 'biased';

// =============================================================================
// Utility Functions (AssemblyScript-Friendly)
// =============================================================================

/**
 * Convert array to Float64Array
 */
function toFloat64Array(arr: number[]): Float64Array {
  return new Float64Array(arr);
}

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

// =============================================================================
// Parallel Min/Max Functions
// =============================================================================

/**
 * Parallel minimum with typed-function dispatch
 */
export const parallelStatMin = mathTyped('parallelStatMin', {
  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.min(data);
    return result.result;
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return Infinity;
    const data = toFloat64Array(arr);
    const result = await computePool.min(data);
    return result.result;
  },

  // Two numbers
  'number, number': (a: f64, b: f64) => Math.min(a, b),

  // Three numbers
  'number, number, number': (a: f64, b: f64, c: f64) => Math.min(a, b, c),

  // Four numbers
  'number, number, number, number': (a: f64, b: f64, c: f64, d: f64) => Math.min(a, b, c, d),
});

/**
 * Parallel maximum with typed-function dispatch
 */
export const parallelStatMax = mathTyped('parallelStatMax', {
  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const result = await computePool.max(data);
    return result.result;
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return -Infinity;
    const data = toFloat64Array(arr);
    const result = await computePool.max(data);
    return result.result;
  },

  // Two numbers
  'number, number': (a: f64, b: f64) => Math.max(a, b),

  // Three numbers
  'number, number, number': (a: f64, b: f64, c: f64) => Math.max(a, b, c),

  // Four numbers
  'number, number, number, number': (a: f64, b: f64, c: f64, d: f64) => Math.max(a, b, c, d),
});

/**
 * Parallel minmax with typed-function dispatch
 * Returns both min and max in a single pass
 */
export const parallelStatMinMax = mathTyped('parallelStatMinMax', {
  // Float64Array - parallel execution
  Float64Array: async (
    data: Float64Array
  ): Promise<{ min: f64; max: f64; minIdx: i32; maxIdx: i32 }> => {
    const result = await computePool.minMax(data);
    return result.result;
  },

  // Number array
  Array: async (arr: number[]): Promise<{ min: f64; max: f64; minIdx: i32; maxIdx: i32 }> => {
    const data = toFloat64Array(arr);
    const result = await computePool.minMax(data);
    return result.result;
  },
});

// =============================================================================
// Parallel Median Functions
// =============================================================================

/**
 * Parallel median with typed-function dispatch
 *
 * The median is one order statistic (two for an even length), so the values are selected
 * (quickselect, O(n) average) and never sorted. Input that holds a NaN keeps the sort, which
 * orders NaN last; quickselect has no defined result for NaN.
 */
export const parallelStatMedian = mathTyped('parallelStatMedian', {
  // Float64Array
  Float64Array: async (data: Float64Array): Promise<f64> => {
    const n: i32 = data.length;
    if (n === 0) return NaN;
    if (n === 1) return data[0];

    // Select on a copy. NaN-free input never reaches a sort.
    const work = new Float64Array(data);
    let hasNaN = false;
    for (let i = 0; i < n; i++) {
      if (work[i] !== work[i]) {
        hasNaN = true;
        break;
      }
    }
    if (!hasNaN) return medianInPlace(work);

    // NaN sorts last. sort_f64 AS only when wasmPolicyAllows('sort_f64', n) (n ≥ 1_048_576).
    sortF64Dispatch(work);

    const mid: i32 = Math.floor(n / 2);
    if (n % 2 === 0) {
      return (work[mid - 1] + work[mid]) / 2;
    }
    return work[mid];
  },

  // Number array
  Array: async (arr: number[]): Promise<f64> => {
    if (arr.length === 0) return NaN;
    return parallelStatMedian(toFloat64Array(arr)) as Promise<f64>;
  },

  // Variadic form
  'number, number': (a: f64, b: f64) => (a + b) / 2,

  'number, number, number': (a: f64, b: f64, c: f64) => {
    // A NaN makes the comparator return NaN. The sort order then becomes undefined.
    if (a !== a || b !== b || c !== c) return NaN;
    // Median of three: sort and take middle
    const arr = [a, b, c].sort((x, y) => x - y);
    return arr[1];
  },
});

// =============================================================================
// Parallel Mode Functions
// =============================================================================

/** Most frequent value(s) of a numeric sequence, ascending. Shared by the Array and Float64Array overloads. */
function modeOf(arr: ArrayLike<number>): number[] {
  if (arr.length === 0) return [];

  const counts = new Map<number, i32>();
  let maxCount: i32 = 0;

  for (let i: i32 = 0; i < arr.length; i++) {
    const val = arr[i];
    const count = (counts.get(val) || 0) + 1;
    counts.set(val, count);
    if (count > maxCount) maxCount = count;
  }

  const modes: number[] = [];
  counts.forEach((count, value) => {
    if (count === maxCount) modes.push(value);
  });

  return modes.sort((a, b) => a - b);
}

/**
 * Parallel mode with typed-function dispatch
 * Returns the most frequently occurring value(s)
 *
 * The result is always a list. An empty input gives `[]` (no value, no mode). The factory `mode`
 * has a different contract: `number[] | number`, with `NaN` for an empty input. A change of the
 * empty result here is a breaking change of this function.
 */
export const parallelStatMode = mathTyped('parallelStatMode', {
  // Number array
  Array: (arr: number[]): number[] => modeOf(arr),

  // Float64Array
  Float64Array: (data: Float64Array): number[] => {
    return modeOf(data);
  },
});

// =============================================================================
// Parallel Product Functions
// =============================================================================

/**
 * Parallel product with typed-function dispatch
 */
export const parallelStatProd = mathTyped('parallelStatProd', {
  // Number array
  Array: (arr: number[]): f64 => {
    if (arr.length === 0) return 1;
    let prod: f64 = 1;
    for (let i: i32 = 0; i < arr.length; i++) {
      prod *= arr[i];
    }
    return prod;
  },

  // Float64Array - parallel execution
  Float64Array: async (data: Float64Array): Promise<f64> => {
    if (data.length === 0) return 1;
    if (computePool.shouldParallelize(data.length)) {
      return (await computePool.prod(data)).result;
    }
    let prod: f64 = 1;
    for (let i: i32 = 0; i < data.length; i++) {
      prod *= data[i];
    }
    return prod;
  },

  // Variadic form
  'number, number': (a: f64, b: f64) => a * b,

  'number, number, number': (a: f64, b: f64, c: f64) => a * b * c,

  'number, number, number, number': (a: f64, b: f64, c: f64, d: f64) => a * b * c * d,
});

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
 * import { mad, parallelStatMAD, parallelStatMeanAD } from '@danielsimonjr/mathts-functions';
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

// =============================================================================
// Parallel Cumulative Sum
// =============================================================================

/**
 * Parallel cumulative sum
 */
export const parallelStatCumsum = mathTyped('parallelStatCumsum', {
  // Float64Array — Neumaier-compensated prefix scan (exact where np.cumsum drifts O(n)·ε).
  Float64Array: (data: Float64Array): Float64Array => {
    const result = new Float64Array(data.length);
    neumaierCumsum(data, result);
    return result;
  },

  // Number array
  Array: (arr: number[]): number[] => {
    const result = new Array<number>(arr.length);
    neumaierCumsum(arr, result);
    return result;
  },
});

// =============================================================================
// Parallel Quantile Functions
// =============================================================================

function checkQuantile(q: f64): void {
  if (q < 0 || q > 1) {
    throw new Error('Quantile must be between 0 and 1');
  }
}

/** Sorted copy — sort_f64 AS only when wasmPolicyAllows('sort_f64', n) (n ≥ 1_048_576; policy.ts). */
function sortedCopy(data: Float64Array): Float64Array {
  const sorted = new Float64Array(data);
  sortF64Dispatch(sorted);
  return sorted;
}

/** Linear-interpolated quantile of an already sorted, non-empty array. */
function interpolateQuantile(sorted: Float64Array, q: f64): f64 {
  const pos = (sorted.length - 1) * q;
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  if (lower === upper) return sorted[lower];
  const frac = pos - lower;
  return sorted[lower] * (1 - frac) + sorted[upper] * frac;
}

/**
 * Parallel quantile computation
 */
export const parallelStatQuantile = mathTyped('parallelStatQuantile', {
  // Float64Array with quantile value
  'Float64Array, number': (data: Float64Array, q: f64): f64 => {
    checkQuantile(q);
    if (data.length === 0) return NaN;
    if (data.length === 1) return data[0];
    return interpolateQuantile(sortedCopy(data), q);
  },

  // Number array
  'Array, number': (arr: number[], q: f64): f64 => {
    return parallelStatQuantile(toFloat64Array(arr), q) as f64;
  },

  // Multiple quantiles
  'Float64Array, Array': (data: Float64Array, quantiles: number[]): number[] => {
    quantiles.forEach(checkQuantile);
    if (data.length === 0) return quantiles.map(() => NaN);
    if (data.length === 1) return quantiles.map(() => data[0]);
    // Sort once, interpolate each q (same arithmetic as the scalar overload).
    const sorted = sortedCopy(data);
    return quantiles.map((q) => interpolateQuantile(sorted, q));
  },
});

// =============================================================================
// Percentile (thin wrapper on quantile, 0-100 scale — Slice 5.7b)
// =============================================================================

/**
 * Compute the p-th percentile of a Float64Array.
 *
 * Identical to `parallelStatQuantile(data, p / 100)`.
 * Uses `sortF64Dispatch`; AS sort runs only when `wasmPolicyAllows('sort_f64', n)` (n ≥
 * 1_048_576, see `functions/src/wasm/policy.ts`).
 *
 * @param data - Input data array.
 * @param p    - Percentile in [0, 100].
 */
export function parallelStatPercentile(data: Float64Array, p: f64): f64 {
  if (p < 0 || p > 100) throw new Error('Percentile must be between 0 and 100');
  return parallelStatQuantile(data, p / 100) as f64;
}

// =============================================================================
// Parallel Histogram
// =============================================================================

/**
 * Parallel histogram computation
 */
export const parallelStatHistogram = mathTyped('parallelStatHistogram', {
  // Float64Array with number of bins
  'Float64Array, number': async (data: Float64Array, bins: f64): Promise<number[]> => {
    assertAllocSize('parallelStatHistogram', [bins]);
    const result = await computePool.histogram(data, bins as i32);
    return result.result;
  },

  // Float64Array with bins, min, and max
  'Float64Array, number, number, number': async (
    data: Float64Array,
    bins: f64,
    min: f64,
    max: f64
  ): Promise<number[]> => {
    assertAllocSize('parallelStatHistogram', [bins]);
    const result = await computePool.histogram(data, bins as i32, min, max);
    return result.result;
  },

  // Number array
  'Array, number': async (arr: number[], bins: f64): Promise<number[]> => {
    assertAllocSize('parallelStatHistogram', [bins]);
    return parallelStatHistogram(toFloat64Array(arr), bins) as Promise<number[]>;
  },
});

// =============================================================================
// Selection Algorithms
// =============================================================================

/**
 * Select the k-th smallest element from an array by quickselect. Average O(n) time, and at
 * most O(n log n) on any input: the selection is `quickSelectInPlace`, the one that `median`
 * and `quantileSeq` use.
 *
 * @param arrInput - Input array (not modified)
 * @param k - Zero-based index of the desired order statistic
 * @returns The k-th smallest element
 * @throws RangeError If the input contains a NaN or k is out of range
 */
export const quickSelect = /* @__PURE__ */ mathTyped('quickSelect', {
  'any, number': quickSelectValue,
}) as typeof quickSelectValue;

function quickSelectValue(arrInput: ScientificVector, k: i32): f64 {
  const arr = vectorCoordinates('quickSelect', arrInput);
  if (k < 0 || k >= arr.length) {
    throw new RangeError(`k=${k} is out of range for array of length ${arr.length}`);
  }
  if (hasNaN(arr)) throw new RangeError('quickSelect: input contains NaN');
  const a = new Float64Array(arr); // work on a copy
  return quickSelectInPlace(a, 0, a.length - 1, k);
}

/**
 * Find the median of an array in O(n) average time using quickselect.
 *
 * @param arrInput - Input array (not modified)
 * @returns The median value, or NaN for an empty array or an array that holds a NaN
 *   (quickselect has no order for NaN; `median` and `numpy.median` also give NaN)
 */
export const medianSelect = /* @__PURE__ */ mathTyped('medianSelect', {
  any: medianSelectValue,
}) as typeof medianSelectValue;

function medianSelectValue(arrInput: ScientificVector): f64 {
  const arr = vectorCoordinates('medianSelect', arrInput);
  const n: i32 = arr.length;
  if (n === 0) return NaN;
  const a = new Float64Array(n);
  let containsNaN = false;
  for (let i = 0; i < n; i++) {
    const value = arr[i];
    assertNumberScalar('medianSelect', value);
    containsNaN ||= Number.isNaN(value);
    a[i] = value;
  }
  if (containsNaN) return NaN;
  if (n === 1) return a[0];

  const mid: i32 = Math.floor(n / 2);
  if (n % 2 === 1) {
    return quickSelectInPlace(a, 0, n - 1, mid);
  }
  // For even length, average of two middle elements. After the select at `mid - 1`, the next
  // order statistic is the smallest value right of it.
  const lower = quickSelectInPlace(a, 0, n - 1, mid - 1);
  const upper = minFrom(a, mid);
  return (lower + upper) / 2;
}

/**
 * Find the k smallest elements from an array.
 *
 * @param arr - Input array (not modified)
 * @param k - Number of smallest elements to return
 * @returns Array of k smallest elements, sorted ascending
 * @throws RangeError If k is positive and the input contains a NaN
 */
export const minSelect = /* @__PURE__ */ unaryVectorTransform(
  'minSelect',
  (arr: number[], k: i32): number[] => {
    if (k <= 0) return [];
    if (hasNaN(arr)) throw new RangeError('minSelect: input contains NaN');
    if (k >= arr.length) return arr.slice().sort((a, b) => a - b);

    const a = new Float64Array(arr);
    // Partition around the k-th smallest
    quickSelectInPlace(a, 0, a.length - 1, k - 1);
    // Everything in a[0..k-1] is <= a[k-1], just sort that portion
    return Array.from(a.subarray(0, k).sort());
  },
  'number'
);

/**
 * Find the k largest elements from an array.
 *
 * @param arr - Input array (not modified)
 * @param k - Number of largest elements to return
 * @returns Array of k largest elements, sorted descending
 * @throws RangeError If k is positive and the input contains a NaN
 */
export const maxSelect = /* @__PURE__ */ unaryVectorTransform(
  'maxSelect',
  (arr: number[], k: i32): number[] => {
    if (k <= 0) return [];
    if (hasNaN(arr)) throw new RangeError('maxSelect: input contains NaN');
    if (k >= arr.length) return arr.slice().sort((a, b) => b - a);

    const a = new Float64Array(arr);
    // Partition around (n-k)-th smallest to get k largest at the end
    const pivot: i32 = a.length - k;
    quickSelectInPlace(a, 0, a.length - 1, pivot);
    return Array.from(a.subarray(pivot).sort()).reverse();
  },
  'number'
);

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
