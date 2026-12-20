import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { type CoordinateIndex as i32 } from './types.js';

// =============================================================================
// All-Pairs Distance Matrix
// =============================================================================

/**
 * Compute the all-pairs Euclidean distance matrix for a set of points.
 *
 * Returns the symmetric `n x n` matrix whose entry `(i, j)` is the Euclidean
 * distance between point `i` and point `j`. Every output row is independent, so
 * large point sets are computed across the worker pool; small sets — or an
 * uninitialized pool — fall back to a sequential computation. The cut is the
 * `distanceMatrix` entry of `DEFAULT_THRESHOLD_BY_OP` (50,000 by default),
 * compared with `n * n`, the number of distances.
 *
 * @param pointsInput - Array of `n` points, each a coordinate array of equal length
 * @returns `n x n` distance matrix
 *
 * @example
 * await distanceMatrix([[0, 0], [3, 0], [0, 4]])
 * // [[0, 3, 4], [3, 0, 5], [4, 5, 0]]
 */
export async function distanceMatrix(
  pointsInput: NativeMatrixInput<number[][]>
): Promise<number[][]> {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n: i32 = points.length;
  if (n === 0) return [];
  const dim: i32 = points[0].length;

  // Flatten to a row-major Float64Array for the worker pool.
  const flat = new Float64Array(n * dim);
  for (let i: i32 = 0; i < n; i++) {
    const row = points[i];
    for (let d: i32 = 0; d < dim; d++) {
      flat[i * dim + d] = row[d];
    }
  }

  const { result } = await computePool.distanceMatrix(flat, n, dim);

  // Unflatten the flat n x n result into nested arrays.
  const out: number[][] = new Array(n);
  for (let i: i32 = 0; i < n; i++) {
    const outRow: number[] = new Array(n);
    for (let j: i32 = 0; j < n; j++) {
      outRow[j] = result[i * n + j];
    }
    out[i] = outRow;
  }
  return out;
}
