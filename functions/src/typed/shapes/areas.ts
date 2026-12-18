import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64, type CoordinateIndex as i32 } from './types.js';

// =============================================================================
// Areas
// =============================================================================

/**
 * Compute the area of a triangle given three 2D vertices using the shoelace formula.
 *
 * @param aInput - First vertex [x, y]
 * @param bInput - Second vertex [x, y]
 * @param cInput - Third vertex [x, y]
 * @returns Unsigned area of the triangle
 */
export const triangleArea = /* @__PURE__ */ mathTyped('triangleArea', {
  'any, any, any': triangleAreaValue,
}) as typeof triangleAreaValue;

function triangleAreaValue(
  aInput: ScientificVector,
  bInput: ScientificVector,
  cInput: ScientificVector
): f64 {
  const a = vectorCoordinates('triangleArea', aInput);
  const b = vectorCoordinates('triangleArea', bInput);
  const c = vectorCoordinates('triangleArea', cInput);
  return Math.abs((a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1])) / 2);
}

/**
 * Compute the area of a simple polygon given its vertices (2D) using the shoelace formula.
 * Vertices should be ordered (clockwise or counter-clockwise).
 *
 * @param verticesInput - Array of [x, y] vertices
 * @returns Unsigned area of the polygon
 */
export function polygonArea(verticesInput: NativeMatrixInput<number[][]>): f64 {
  const vertices: number[][] = nativeMatrixRows(verticesInput);
  const n: i32 = vertices.length;
  if (n < 3) return 0;
  let area: f64 = 0;
  for (let i: i32 = 0; i < n; i++) {
    const j: i32 = (i + 1) % n;
    area += vertices[i][0] * vertices[j][1];
    area -= vertices[j][0] * vertices[i][1];
  }
  return Math.abs(area) / 2;
}
