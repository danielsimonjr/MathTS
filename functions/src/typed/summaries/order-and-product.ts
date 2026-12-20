import { mathTyped } from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { sortF64Dispatch } from '../../wasm/sort/wasm-bridge.js';
import { medianInPlace } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  type StatisticScalar as f64,
  type StatisticIndex as i32,
  toFloat64Array,
} from './helpers.js';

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
    if (computePool.shouldParallelize(data.length, 'parallelStatProd')) {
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
