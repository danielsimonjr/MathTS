/**
 * Parallel async siblings for O(n^2) pairwise statistical estimators:
 * `parallelKendallTau` and `parallelTheilSen` (Wave 4.2, #1803).
 *
 * The synchronous `kendallTau` and `theilSen` symbols remain untouched; these
 * async siblings dispatch balanced upper-triangular pair bands through the
 * shared `computePool` once `x.length` reaches `DEFAULT_THRESHOLD_BY_OP.kendallTau`
 * / `DEFAULT_THRESHOLD_BY_OP.theilSen`, falling back inline below threshold,
 * under deterministic mode, or when the pool is unavailable.
 */

import { hasNaN, numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { computePool, type DispatchOptions } from '@danielsimonjr/mathts-parallel';

type SampleArray = readonly number[] | Float64Array;
type Vec = SampleArray | VectorMatrix;

/** Count tie pairs sum c*(c-1)/2 in `arr`. */
function countTiePairs(arr: readonly number[]): number {
  const counts = new Map<number, number>();
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    counts.set(v, (counts.get(v) ?? 0) + 1);
  }
  let s = 0;
  for (const c of counts.values()) {
    s += (c * (c - 1)) / 2;
  }
  return s;
}

/** Median of a numeric array or Float64Array without mutating the input. */
function medianOfValues(values: readonly number[] | Float64Array): number {
  const n = values.length;
  if (n === 0) return NaN;
  const sorted = new Float64Array(values);
  sorted.sort();
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Parallel async sibling of `kendallTau`: computes Kendall's rank correlation
 * coefficient `tau-b` by splitting the O(n^2) pair comparisons into balanced
 * row bands across `computePool` workers when `x.length` reaches
 * `DEFAULT_THRESHOLD_BY_OP.kendallTau`.
 *
 * Produces bit-identical results to synchronous `kendallTau` and leaves the
 * synchronous symbol untouched.
 *
 * @param x - First paired numeric sample (array, `Float64Array`, or 1-D matrix).
 * @param y - Second paired numeric sample of equal length.
 * @param options - Optional worker dispatch override (`forceParallel` / `forceSequential`).
 * @returns Promise resolving to Kendall's `tau-b` (or `NaN` on `< 2` points, NaNs, or all-tied input).
 */
export async function parallelKendallTau(
  x: Vec,
  y: Vec,
  options?: DispatchOptions
): Promise<number> {
  const xs = numberVector('parallelKendallTau', x);
  const ys = numberVector('parallelKendallTau', y);
  const n = xs.length;
  if (n !== ys.length) {
    throw new Error('parallelKendallTau: inputs must have equal length');
  }
  if (n < 2 || hasNaN(xs) || hasNaN(ys)) {
    return NaN;
  }
  const xF64 = Float64Array.from(xs);
  const yF64 = Float64Array.from(ys);
  const { result } = await computePool.kendallTauPairs(xF64, yF64, options);
  const n0 = (n * (n - 1)) / 2;
  const n1 = countTiePairs(xs);
  const n2 = countTiePairs(ys);
  const denom = Math.sqrt((n0 - n1) * (n0 - n2));
  if (denom === 0) return NaN;
  return (result.P - result.Q) / denom;
}

/**
 * Parallel async sibling of `theilSen`: computes the Theil-Sen robust linear
 * regression estimator (`slope = median` of all pairwise slopes,
 * `intercept = median(y) - slope * median(x)`) by computing pairwise slopes
 * across balanced row bands on `computePool` workers when `x.length` reaches
 * `DEFAULT_THRESHOLD_BY_OP.theilSen`.
 *
 * Produces bit-identical results to synchronous `theilSen` and leaves the
 * synchronous symbol untouched.
 *
 * @param x - Predictor numeric sample (array, `Float64Array`, or 1-D matrix).
 * @param y - Response numeric sample of equal length.
 * @param options - Optional worker dispatch override (`forceParallel` / `forceSequential`).
 * @returns Promise resolving to `{ slope, intercept }`.
 */
export async function parallelTheilSen(
  x: Vec,
  y: Vec,
  options?: DispatchOptions
): Promise<{ slope: number; intercept: number }> {
  const xs = numberVector('parallelTheilSen', x);
  const ys = numberVector('parallelTheilSen', y);
  if (xs.length !== ys.length) {
    throw new RangeError('parallelTheilSen: x and y must have the same length');
  }
  if (xs.length < 2) {
    throw new RangeError('parallelTheilSen: needs at least 2 points');
  }
  if (hasNaN(xs) || hasNaN(ys)) {
    return { slope: NaN, intercept: NaN };
  }
  const xF64 = Float64Array.from(xs);
  const yF64 = Float64Array.from(ys);
  const { result: slopes } = await computePool.theilSenSlopes(xF64, yF64, options);
  if (slopes.length === 0) {
    throw new RangeError('parallelTheilSen: all x values are equal');
  }
  const slope = medianOfValues(slopes);
  return {
    slope,
    intercept: medianOfValues(ys) - slope * medianOfValues(xs),
  };
}
