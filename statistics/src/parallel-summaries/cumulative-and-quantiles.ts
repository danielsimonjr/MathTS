import { mathTyped, neumaierCumsum } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { acceleration } from '../api-bindings/acceleration.js';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import {
  type StatisticScalar as f64,
  type StatisticIndex as i32,
  toFloat64Array,
} from './helpers.js';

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
  acceleration.sort(sorted);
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
