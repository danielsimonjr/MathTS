import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64 } from './types.js';

// =============================================================================
// Intersection Functions
// =============================================================================
type Coordinates4<T> = [T, T, T, T];

/** Run a planar intersection on coordinates and preserve a matrix result's storage and orientation. */
function intersectionTransform(
  name: string,
  intersect: (...coordinates: Coordinates4<number[]>) => number[] | null
) {
  function apply(...inputs: Coordinates4<number[]>): number[] | null;
  function apply(...inputs: Coordinates4<ScientificVector>): number[] | OutputMatrix | null;
  function apply(
    a: ScientificVector,
    b: ScientificVector,
    c: ScientificVector,
    d: ScientificVector
  ) {
    const crossing = intersect(
      vectorCoordinates(name, a),
      vectorCoordinates(name, b),
      vectorCoordinates(name, c),
      vectorCoordinates(name, d)
    );
    const reference = [a, b, c, d].find(matrixVector);
    return crossing && reference ? vectorResult(reference, crossing) : crossing;
  }
  return mathTyped(name, { 'any, any, any, any': apply }) as typeof apply;
}

/**
 * Find the intersection point of two infinite 2D lines.
 * Each line is defined by a point and a direction vector.
 *
 * @param p1 - Point on line 1
 * @param d1 - Direction of line 1
 * @param p2 - Point on line 2
 * @param d2 - Direction of line 2
 * @returns Intersection point [x, y] or null if parallel
 */
export const intersectLines2D = /* @__PURE__ */ intersectionTransform(
  'intersectLines2D',
  function (p1: number[], d1: number[], p2: number[], d2: number[]): number[] | null {
    const denom: f64 = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(denom) < 1e-12) return null; // parallel or coincident

    const t: f64 = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / denom;

    return [p1[0] + t * d1[0], p1[1] + t * d1[1]];
  }
);

/**
 * Find the intersection point of two 2D line segments.
 *
 * @param a1 - Start of segment A
 * @param a2 - End of segment A
 * @param b1 - Start of segment B
 * @param b2 - End of segment B
 * @returns Intersection point [x, y] or null if segments do not intersect
 */
export const intersectSegments2D = /* @__PURE__ */ intersectionTransform(
  'intersectSegments2D',
  function (a1: number[], a2: number[], b1: number[], b2: number[]): number[] | null {
    const dAx: f64 = a2[0] - a1[0];
    const dAy: f64 = a2[1] - a1[1];
    const dBx: f64 = b2[0] - b1[0];
    const dBy: f64 = b2[1] - b1[1];

    const denom: f64 = dAx * dBy - dAy * dBx;
    if (Math.abs(denom) < 1e-12) return null; // parallel

    const t: f64 = ((b1[0] - a1[0]) * dBy - (b1[1] - a1[1]) * dBx) / denom;
    const u: f64 = ((b1[0] - a1[0]) * dAy - (b1[1] - a1[1]) * dAx) / denom;

    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
      return [a1[0] + t * dAx, a1[1] + t * dAy];
    }

    return null; // no intersection within segments
  }
);
