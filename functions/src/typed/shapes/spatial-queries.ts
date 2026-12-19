import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { argsortF64Dispatch, WASM_SORT_THRESHOLD } from '../../wasm/sort/wasm-bridge.js';
import { type CoordinateScalar as f64, type CoordinateIndex as i32 } from './types.js';

// =============================================================================
// Spatial Queries
// =============================================================================

/**
 * Compute the convex hull of a set of 2D points using Andrew's monotone chain algorithm.
 * Returns vertices (as coordinates) in counter-clockwise order.
 *
 * Internal, WASM-sort-accelerated 2-D hull. The public, structured hull API
 * (indices + area/volume, 2-D and 3-D) is `convexHull` in
 * `../geometry/hulls-tessellation/hull.ts`.
 *
 * @param pointsInput - Array of [x, y] points
 * @returns Convex hull vertices (coordinates) in CCW order
 */
export function convexHull2D(pointsInput: NativeMatrixInput<number[][]>): number[][] {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n: i32 = points.length;
  if (n <= 1) return points.slice();
  if (n === 2) return points.slice();

  // Sort by x then by y.
  // argsort bridge above WASM_SORT_THRESHOLD; argsort has no WASM win in policy.ts — JS runs.
  let sorted: number[][];
  if (n >= WASM_SORT_THRESHOLD) {
    // Build x-coord Float64Array for WASM argsort (primary key).
    const xs = new Float64Array(n);
    for (let i = 0; i < n; i++) xs[i] = points[i][0];
    const idx = argsortF64Dispatch(xs);
    // Reorder by argsort, then sort ties by y (secondary key — typically few).
    sorted = Array.from(idx).map((i) => points[i]);
    // Stable-sort ties by y (JS sort is stable since ES2019).
    for (let i = 0; i < sorted.length - 1;) {
      let j = i + 1;
      while (j < sorted.length && sorted[j][0] === sorted[i][0]) j++;
      if (j - i > 1) {
        const slice = sorted.slice(i, j).sort((a, b) => a[1] - b[1]);
        for (let k = 0; k < slice.length; k++) sorted[i + k] = slice[k];
      }
      i = j;
    }
  } else {
    sorted = points.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  }

  // Cross product of OA and OB vectors
  function cross(o: number[], a: number[], b: number[]): f64 {
    return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  }

  // Build lower hull
  const lower: number[][] = [];
  for (const p of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }

  // Build upper hull
  const upper: number[][] = [];
  for (let i = sorted.length - 1; i >= 0; i--) {
    const p = sorted[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }

  // Remove last point of each half because it is repeated
  lower.pop();
  upper.pop();

  return lower.concat(upper);
}

/**
 * Determine if a 2D point lies inside a polygon using the ray casting algorithm.
 *
 * @param point - The test point [x, y]
 * @param polygonInput - Array of polygon vertices [x, y]
 * @returns true if point is inside the polygon
 */
export const pointInPolygon = /* @__PURE__ */ mathTyped('pointInPolygon', {
  'any, any': pointInPolygonValue,
}) as typeof pointInPolygonValue;

function pointInPolygonValue(
  pointInput: ScientificVector,
  polygonInput: NativeMatrixInput<number[][]>
): boolean {
  const point = vectorCoordinates('pointInPolygon', pointInput);
  const polygon: number[][] = nativeMatrixRows(polygonInput);
  const x: f64 = point[0];
  const y: f64 = point[1];
  const n: i32 = polygon.length;
  let inside = false;

  for (let i: i32 = 0, j: i32 = n - 1; i < n; j = i++) {
    const xi: f64 = polygon[i][0];
    const yi: f64 = polygon[i][1];
    const xj: f64 = polygon[j][0];
    const yj: f64 = polygon[j][1];

    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }

  return inside;
}
