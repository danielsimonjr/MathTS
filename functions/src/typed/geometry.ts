/**
 * Typed Geometry Functions
 *
 * Pure TypeScript implementations of geometric operations including
 * angles, products, areas, spatial queries, transforms, distances,
 * and intersections. The 2-D convex hull's coordinate sort consults the argsort
 * bridge for large n; `wasmPolicyAllows` has no argsort band (`policy.ts`).
 *
 * @packageDocumentation
 */

import {
  unaryVectorTransform,
  binaryVectorTransform,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../matrix-functions/acceleration/native-matrix-rows.js';
import {
  mathTyped,
  divideByScale,
  norm2,
  pairwiseDot,
  powerOfTwoScaleOf,
  scaledDistance,
  SQUARES_SAFE_MIN,
} from '@danielsimonjr/mathts-core';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { argsortF64Dispatch, WASM_SORT_THRESHOLD } from '../wasm/sort/wasm-bridge.js';

// =============================================================================
// Type Aliases
// =============================================================================

type f64 = number;
type i32 = number;

// =============================================================================
// Angle Functions
// =============================================================================

/**
 * Angle (radians) between two vectors using the first `n` components.
 *
 * Summation order matches the former unrolled dot and magnitude sums so NaN
 * propagation and zero-length detection stay identical.
 */
function angleBetween(v1: number[], v2: number[], n: number): f64 {
  let dot: f64 = 0;
  let mag1Sq: f64 = 0;
  let mag2Sq: f64 = 0;
  for (let i = 0; i < n; i++) {
    dot += v1[i] * v2[i];
    mag1Sq += v1[i] ** 2;
    mag2Sq += v2[i] ** 2;
  }
  const mag1: f64 = Math.sqrt(mag1Sq);
  const mag2: f64 = Math.sqrt(mag2Sq);
  if (mag1 === 0 || mag2 === 0) return NaN;
  return Math.acos(Math.max(-1, Math.min(1, dot / (mag1 * mag2))));
}

/**
 * Compute the angle (in radians) between two 2D vectors.
 *
 * @param v1Input - First 2D vector
 * @param v2Input - Second 2D vector
 * @returns Angle in radians [0, pi]
 */
export const angle2D = /* @__PURE__ */ mathTyped('angle2D', {
  'any, any': angle2DValue,
}) as typeof angle2DValue;

function angle2DValue(v1Input: ScientificVector, v2Input: ScientificVector): f64 {
  const v1 = vectorCoordinates('angle2D', v1Input);
  const v2 = vectorCoordinates('angle2D', v2Input);
  return angleBetween(v1, v2, 2);
}

/**
 * Compute the angle (in radians) between two 3D vectors.
 *
 * @param v1Input - First 3D vector
 * @param v2Input - Second 3D vector
 * @returns Angle in radians [0, pi]
 */
export const angle3D = /* @__PURE__ */ mathTyped('angle3D', {
  'any, any': angle3DValue,
}) as typeof angle3DValue;

function angle3DValue(v1Input: ScientificVector, v2Input: ScientificVector): f64 {
  const v1 = vectorCoordinates('angle3D', v1Input);
  const v2 = vectorCoordinates('angle3D', v2Input);
  return angleBetween(v1, v2, 3);
}

// =============================================================================
// Products
// =============================================================================

/**
 * Compute the cross product of two 3D vectors.
 *
 * @param a - First 3D vector
 * @param b - Second 3D vector
 * @returns Cross product vector
 */
export const cross3D = /* @__PURE__ */ binaryVectorTransform(
  'cross3D',
  (a: number[], b: number[]): number[] => {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
);

/**
 * Compute the dot product of two 3D vectors.
 *
 * @param aInput - First 3D vector
 * @param bInput - Second 3D vector
 * @returns Dot product scalar
 */
export const dot3D = /* @__PURE__ */ mathTyped('dot3D', {
  'any, any': dot3DValue,
}) as typeof dot3DValue;

function dot3DValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('dot3D', aInput);
  const b = vectorCoordinates('dot3D', bInput);
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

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

// =============================================================================
// Transform Functions
// =============================================================================

/**
 * Rotate a 2D vector by a given angle (radians).
 *
 * @param v - The 2D vector [x, y]
 * @param angle - Rotation angle in radians
 * @returns Rotated vector
 */
export const rotateVector2D = /* @__PURE__ */ unaryVectorTransform(
  'rotateVector2D',
  function (v: number[], angle: f64): number[] {
    const cos: f64 = Math.cos(angle);
    const sin: f64 = Math.sin(angle);
    return [v[0] * cos - v[1] * sin, v[0] * sin + v[1] * cos];
  },
  'number'
);

/**
 * Rotate a 3D vector around an arbitrary axis by a given angle (Rodrigues' formula).
 *
 * @param v - The 3D vector
 * @param axis - The rotation axis (will be normalized)
 * @param angle - Rotation angle in radians
 * @returns Rotated vector
 */
export const rotateVector3D = /* @__PURE__ */ binaryVectorTransform(
  'rotateVector3D',
  function (v: number[], axis: number[], angle: f64): number[] {
    const mag: f64 = Math.sqrt(axis[0] ** 2 + axis[1] ** 2 + axis[2] ** 2);
    if (mag === 0) return v.slice();
    const k = [axis[0] / mag, axis[1] / mag, axis[2] / mag];
    const cos: f64 = Math.cos(angle);
    const sin: f64 = Math.sin(angle);
    const dotKV: f64 = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
    const crossKV = [
      k[1] * v[2] - k[2] * v[1],
      k[2] * v[0] - k[0] * v[2],
      k[0] * v[1] - k[1] * v[0],
    ];
    return [
      v[0] * cos + crossKV[0] * sin + k[0] * dotKV * (1 - cos),
      v[1] * cos + crossKV[1] * sin + k[1] * dotKV * (1 - cos),
      v[2] * cos + crossKV[2] * sin + k[2] * dotKV * (1 - cos),
    ];
  },
  'number'
);

function scaledVectorProjection(v: number[], direction: number[]) {
  const scaledDirection = divideByScale(direction, powerOfTwoScaleOf(direction));
  const length = norm2(scaledDirection);
  if (length === 0) return null;
  const unit = scaledDirection.map((x) => x / length);
  const unscaled = pairwiseDot(v, unit);
  if (Number.isFinite(unscaled) && unscaled !== 0) {
    return { unit, scale: 1, vector: v, dot: unscaled };
  }
  const scale = powerOfTwoScaleOf(v);
  const vector = divideByScale(v, scale);
  return { unit, scale, vector, dot: pairwiseDot(vector, unit) };
}

/**
 * Reflect a vector across a plane defined by its normal.
 *
 * @param v - The vector to reflect
 * @param normal - The normal of the reflection plane (will be normalized)
 * @returns Reflected vector
 */
export const reflectVector = /* @__PURE__ */ binaryVectorTransform(
  'reflectVector',
  function (v: number[], normal: number[]): number[] {
    const projection = scaledVectorProjection(v, normal);
    if (projection === null) return v.slice();
    const { unit, scale, vector, dot } = projection;
    return vector.map((c, i) => {
      const projected = dot * unit[i];
      return scale * (c - projected - projected);
    });
  }
);

/**
 * Project vector v onto vector onto.
 *
 * @param v - The vector to project
 * @param onto - The vector to project onto
 * @returns Projected vector
 */
export const projectVector = /* @__PURE__ */ binaryVectorTransform(
  'projectVector',
  function (v: number[], onto: number[]): number[] {
    const projection = scaledVectorProjection(v, onto);
    if (projection === null) return onto.map(() => 0);
    const { unit, scale, dot } = projection;
    return unit.map((component) => scale * (dot * component));
  }
);

// =============================================================================
// Distance Functions
// =============================================================================

/**
 * Euclidean distance between two 2D points.
 */
export const distance2D = /* @__PURE__ */ mathTyped('distance2D', {
  'any, any': distance2DValue,
}) as typeof distance2DValue;

function distance2DValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('distance2D', aInput);
  const b = vectorCoordinates('distance2D', bInput);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const s = dx ** 2 + dy ** 2;
  // A sum below SQUARES_SAFE_MIN holds subnormal squares (or underflowed to 0), and a sum that
  // overflowed or is NaN has no digits: both take `Math.hypot`, which scales (#1280). An infinite
  // difference gives Infinity, also with a NaN (the IEEE rule of `hypot`, #1259). Coincident
  // points (every difference 0) have the exact distance 0 and keep the fast path.
  if (s >= SQUARES_SAFE_MIN && s < Infinity) return Math.sqrt(s);
  return dx === 0 && dy === 0 ? 0 : Math.hypot(dx, dy);
}

/**
 * Euclidean distance between two 3D points.
 */
export const distance3D = /* @__PURE__ */ mathTyped('distance3D', {
  'any, any': distance3DValue,
}) as typeof distance3DValue;

function distance3DValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('distance3D', aInput);
  const b = vectorCoordinates('distance3D', bInput);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const dz = b[2] - a[2];
  const s = dx ** 2 + dy ** 2 + dz ** 2;
  // See `distance2D`.
  if (s >= SQUARES_SAFE_MIN && s < Infinity) return Math.sqrt(s);
  return dx === 0 && dy === 0 && dz === 0 ? 0 : Math.hypot(dx, dy, dz);
}

/**
 * Euclidean distance between two N-dimensional points.
 */
export const distanceND = /* @__PURE__ */ mathTyped('distanceND', {
  'any, any': distanceNDValue,
}) as typeof distanceNDValue;

function distanceNDValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('distanceND', aInput);
  const b = vectorCoordinates('distanceND', bInput);
  let sum: f64 = 0;
  const n: i32 = Math.min(a.length, b.length);
  for (let i: i32 = 0; i < n; i++) {
    sum += (b[i] - a[i]) ** 2;
  }
  // See `distance2D`. `scaledDistance` does not lose digits, does not overflow and applies the
  // IEEE rule (#1259, #1280). A sum of 0 from points that coincide is the exact distance 0 (and
  // an input that is no array has no `n`, so the loop did not run: it keeps the result 0).
  if (sum >= SQUARES_SAFE_MIN && sum < Infinity) return Math.sqrt(sum);
  if (sum === 0 && coincide(a, b, n)) return 0;
  return scaledDistance(a.slice(0, n), b.slice(0, n));
}

/** Tells if the first `n` coordinates of `a` and `b` are equal. */
function coincide(a: number[], b: number[], n: i32): boolean {
  for (let i: i32 = 0; i < n; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/**
 * Shortest distance from a point to a line segment in 2D.
 *
 * @param pointInput - The point [x, y]
 * @param lineStartInput - Start of the line segment [x, y]
 * @param lineEndInput - End of the line segment [x, y]
 * @returns Distance from point to the line segment
 */
export const distancePointToLine2D = /* @__PURE__ */ mathTyped('distancePointToLine2D', {
  'any, any, any': distancePointToLine2DValue,
}) as typeof distancePointToLine2DValue;

function distancePointToLine2DValue(
  pointInput: ScientificVector,
  lineStartInput: ScientificVector,
  lineEndInput: ScientificVector
): f64 {
  const point = vectorCoordinates('distancePointToLine2D', pointInput);
  const lineStart = vectorCoordinates('distancePointToLine2D', lineStartInput);
  const lineEnd = vectorCoordinates('distancePointToLine2D', lineEndInput);
  const dx: f64 = lineEnd[0] - lineStart[0];
  const dy: f64 = lineEnd[1] - lineStart[1];
  const lenSq: f64 = dx * dx + dy * dy;

  if (lenSq === 0) {
    // Degenerate segment (point)
    return distance2D(point, lineStart);
  }

  // Parameter t of the projection onto the line
  let t: f64 = ((point[0] - lineStart[0]) * dx + (point[1] - lineStart[1]) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  const proj = [lineStart[0] + t * dx, lineStart[1] + t * dy];
  return distance2D(point, proj);
}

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

// =============================================================================
// Extended Geometry Functions
// =============================================================================

/**
 * Shape type for area calculation.
 */
export type Shape =
  | { type: 'circle'; radius: f64 }
  | { type: 'triangle'; vertices: [number[], number[], number[]] }
  | { type: 'polygon'; vertices: number[][] }
  | { type: 'rectangle'; width: f64; height: f64 };

/**
 * Compute the area of a shape.
 *
 * @param shape - Shape descriptor
 * @returns Area
 *
 * @example
 * area({ type: 'circle', radius: 1 }) // => pi
 * area({ type: 'rectangle', width: 3, height: 4 }) // => 12
 */
export function area(shape: Shape): f64 {
  switch (shape.type) {
    case 'circle':
      return Math.PI * shape.radius * shape.radius;
    case 'triangle':
      return triangleArea(shape.vertices[0], shape.vertices[1], shape.vertices[2]);
    case 'polygon':
      return polygonArea(shape.vertices);
    case 'rectangle':
      return shape.width * shape.height;
    default:
      throw new Error('area: unsupported shape type');
  }
}

/**
 * Compute the centroid of a polygon.
 *
 * @param verticesInput - Array of [x, y] vertices in order
 * @returns Centroid [x, y]
 *
 * @example
 * centroid([[0,0], [4,0], [4,3], [0,3]]) // => [2, 1.5]
 */
export function centroid(verticesInput: NativeMatrixInput<number[][]>): number[] {
  const vertices: number[][] = nativeMatrixRows(verticesInput);
  const n: i32 = vertices.length;
  if (n === 0) throw new Error('centroid: empty polygon');
  if (n <= 2) {
    // Average of points
    const cx = vertices.reduce((s, v) => s + v[0], 0) / n;
    const cy = vertices.reduce((s, v) => s + v[1], 0) / n;
    return [cx, cy];
  }

  let signedArea: f64 = 0;
  let cx: f64 = 0;
  let cy: f64 = 0;

  for (let i: i32 = 0; i < n; i++) {
    const j: i32 = (i + 1) % n;
    const cross: f64 = vertices[i][0] * vertices[j][1] - vertices[j][0] * vertices[i][1];
    signedArea += cross;
    cx += (vertices[i][0] + vertices[j][0]) * cross;
    cy += (vertices[i][1] + vertices[j][1]) * cross;
  }

  signedArea /= 2;
  cx /= 6 * signedArea;
  cy /= 6 * signedArea;

  return [cx, cy];
}

/**
 * Convert between coordinate systems.
 *
 * @param point - Input coordinates
 * @param from - Source system: 'cartesian' | 'polar' | 'spherical' | 'cylindrical'
 * @param to - Target system
 * @returns Converted coordinates
 */
export const coordinateTransform = /* @__PURE__ */ unaryVectorTransform(
  'coordinateTransform',
  function (
    point: number[],
    from: 'cartesian' | 'polar' | 'spherical' | 'cylindrical',
    to: 'cartesian' | 'polar' | 'spherical' | 'cylindrical'
  ): number[] {
    // Convert to cartesian first
    let x: f64, y: f64, z: f64;

    switch (from) {
      case 'cartesian':
        x = point[0];
        y = point[1];
        z = point[2] ?? 0;
        break;
      case 'polar': {
        const [r, theta] = point;
        x = r * Math.cos(theta);
        y = r * Math.sin(theta);
        z = 0;
        break;
      }
      case 'spherical': {
        const [rho, theta, phi] = point;
        x = rho * Math.sin(phi) * Math.cos(theta);
        y = rho * Math.sin(phi) * Math.sin(theta);
        z = rho * Math.cos(phi);
        break;
      }
      case 'cylindrical': {
        const [r, theta2, zc] = point;
        x = r * Math.cos(theta2);
        y = r * Math.sin(theta2);
        z = zc;
        break;
      }
      default:
        throw new Error(`coordinateTransform: unknown source "${from}"`);
    }

    // Convert from cartesian to target
    switch (to) {
      case 'cartesian':
        return z === 0 ? [x, y] : [x, y, z];
      case 'polar':
        return [Math.sqrt(x * x + y * y), Math.atan2(y, x)];
      case 'spherical': {
        const rho = Math.sqrt(x * x + y * y + z * z);
        return [rho, Math.atan2(y, x), rho === 0 ? 0 : Math.acos(z / rho)];
      }
      case 'cylindrical':
        return [Math.sqrt(x * x + y * y), Math.atan2(y, x), z];
      default:
        throw new Error(`coordinateTransform: unknown target "${to}"`);
    }
  },
  'string',
  'string'
);

/**
 * Perimeter of a polygon.
 *
 * @param verticesInput - Array of [x, y] vertices in order
 * @returns Perimeter length
 */
export function polygonPerimeter(verticesInput: NativeMatrixInput<number[][]>): f64 {
  const vertices: number[][] = nativeMatrixRows(verticesInput);
  const n: i32 = vertices.length;
  if (n < 2) return 0;
  let perimeter: f64 = 0;
  for (let i: i32 = 0; i < n; i++) {
    const j: i32 = (i + 1) % n;
    perimeter += distance2D(vertices[i], vertices[j]);
  }
  return perimeter;
}

/**
 * Manhattan (L1) distance between two points.
 *
 * @param aInput - First point
 * @param bInput - Second point
 * @returns L1 distance
 */
export const manhattanDistance = /* @__PURE__ */ mathTyped('manhattanDistance', {
  'any, any': manhattanDistanceValue,
}) as typeof manhattanDistanceValue;

function manhattanDistanceValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('manhattanDistance', aInput);
  const b = vectorCoordinates('manhattanDistance', bInput);
  let sum: f64 = 0;
  const n: i32 = Math.min(a.length, b.length);
  for (let i: i32 = 0; i < n; i++) sum += Math.abs(a[i] - b[i]);
  return sum;
}

/**
 * Chebyshev (L-infinity) distance between two points.
 *
 * @param aInput - First point
 * @param bInput - Second point
 * @returns L-infinity distance
 */
export const chebyshevDistance = /* @__PURE__ */ mathTyped('chebyshevDistance', {
  'any, any': chebyshevDistanceValue,
}) as typeof chebyshevDistanceValue;

function chebyshevDistanceValue(aInput: ScientificVector, bInput: ScientificVector): f64 {
  const a = vectorCoordinates('chebyshevDistance', aInput);
  const b = vectorCoordinates('chebyshevDistance', bInput);
  let maxD: f64 = 0;
  const n: i32 = Math.min(a.length, b.length);
  for (let i: i32 = 0; i < n; i++) maxD = Math.max(maxD, Math.abs(a[i] - b[i]));
  return maxD;
}

/**
 * Minkowski (Lp) distance between two points.
 *
 * @param aInput - First point
 * @param bInput - Second point
 * @param p - Distance order (p >= 1)
 * @returns Lp distance
 */
export const minkowskiDistance = /* @__PURE__ */ mathTyped('minkowskiDistance', {
  'any, any, number': minkowskiDistanceValue,
}) as typeof minkowskiDistanceValue;

function minkowskiDistanceValue(aInput: ScientificVector, bInput: ScientificVector, p: f64): f64 {
  const a = vectorCoordinates('minkowskiDistance', aInput);
  const b = vectorCoordinates('minkowskiDistance', bInput);
  if (p < 1) throw new Error('minkowskiDistance: p must be >= 1');
  if (p === Infinity) return chebyshevDistance(a, b);

  let sum: f64 = 0;
  const n: i32 = Math.min(a.length, b.length);
  for (let i: i32 = 0; i < n; i++) sum += Math.pow(Math.abs(a[i] - b[i]), p);
  return Math.pow(sum, 1 / p);
}

/**
 * Delaunay triangulation using Bowyer-Watson algorithm.
 *
 * @param pointsInput - Array of [x, y] points
 * @returns Array of triangles, each an array of 3 point indices
 */
export function delaunayTriangulation(pointsInput: NativeMatrixInput<number[][]>): number[][] {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n: i32 = points.length;
  if (n < 3) return [];

  // NOTE: always the JS Bowyer–Watson path below — there is no WASM kernel.
  // The legacy native-WASM `delaunay_wasm` kernel was disabled because it
  // returned a bogus triangle count (e.g. 1363 triangles for a 119-point set
  // whose true count is 197), reading past its output buffer and yielding
  // garbage indices / triangles with enormous area; the AssemblyScript binary
  // (the only WASM backend) exports no Delaunay kernel. The public
  // `delaunay`/`voronoi`/`alphaShape` engine (functions/src/geometry/) depends
  // on this being correct at every n.

  // Create super-triangle that contains all points
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p[0]);
    minY = Math.min(minY, p[1]);
    maxX = Math.max(maxX, p[0]);
    maxY = Math.max(maxY, p[1]);
  }
  const dx: f64 = maxX - minX;
  const dy: f64 = maxY - minY;
  const dmax: f64 = Math.max(dx, dy) * 10;

  const superTri: number[][] = [
    [minX - dmax, minY - dmax],
    [minX + 2 * dmax, minY - dmax],
    [minX + dx / 2, minY + 2 * dmax],
  ];

  const allPoints = [...points, ...superTri];
  const st0: i32 = n,
    st1: i32 = n + 1,
    st2: i32 = n + 2;

  type Tri = [i32, i32, i32];
  let triangles: Tri[] = [[st0, st1, st2]];

  function circumcircleContains(tri: Tri, px: f64, py: f64): boolean {
    const [a, b, c] = tri.map((i) => allPoints[i]);
    const ax = a[0] - px,
      ay = a[1] - py;
    const bx = b[0] - px,
      by = b[1] - py;
    const cx = c[0] - px,
      cy = c[1] - py;
    const det =
      (ax * ax + ay * ay) * (bx * cy - cx * by) -
      (bx * bx + by * by) * (ax * cy - cx * ay) +
      (cx * cx + cy * cy) * (ax * by - bx * ay);
    return det > 0;
  }

  for (let i: i32 = 0; i < n; i++) {
    const badTris: Tri[] = [];
    for (const tri of triangles) {
      if (circumcircleContains(tri, points[i][0], points[i][1])) {
        badTris.push(tri);
      }
    }

    // Find boundary polygon of bad triangles
    const edges: [i32, i32][] = [];
    for (const tri of badTris) {
      const triEdges: [i32, i32][] = [
        [tri[0], tri[1]],
        [tri[1], tri[2]],
        [tri[2], tri[0]],
      ];
      for (const edge of triEdges) {
        const shared = badTris.some(
          (other) => other !== tri && other.includes(edge[0]) && other.includes(edge[1])
        );
        if (!shared) edges.push(edge);
      }
    }

    // Remove bad triangles
    triangles = triangles.filter((t) => !badTris.includes(t));

    // Create new triangles
    for (const [a, b] of edges) {
      triangles.push([a, b, i]);
    }
  }

  // Remove triangles that share vertices with super-triangle
  return triangles.filter((t) => !t.some((v) => v >= n)).map((t) => [...t]);
}

/**
 * Voronoi diagram from Delaunay triangulation (dual graph).
 * Returns Voronoi vertices and regions.
 *
 * @param pointsInput - Array of [x, y] points
 * @param bounds - Clipping bounds [minX, minY, maxX, maxY]
 * @returns `{ vertices: number[][], regions: number[][] }`
 */
export function voronoiDiagram(
  pointsInput: NativeMatrixInput<number[][]>,
  bounds: [f64, f64, f64, f64]
): { vertices: number[][]; regions: number[][] } {
  const points: number[][] = nativeMatrixRows(pointsInput);
  if (!Array.isArray(bounds) || bounds.length !== 4) {
    throw new TypeError(
      'voronoiDiagram: bounds must be a [xMin, yMin, xMax, yMax] tuple (the clipping box)'
    );
  }
  const triangles = delaunayTriangulation(points);
  const vertices: number[][] = [];
  const triCircumcenters: Map<string, i32> = new Map();

  // Compute circumcenter of each triangle
  for (const tri of triangles) {
    const [a, b, c] = tri.map((i) => points[i]);
    const D: f64 = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
    if (Math.abs(D) < 1e-15) continue;
    const ux: f64 =
      ((a[0] * a[0] + a[1] * a[1]) * (b[1] - c[1]) +
        (b[0] * b[0] + b[1] * b[1]) * (c[1] - a[1]) +
        (c[0] * c[0] + c[1] * c[1]) * (a[1] - b[1])) /
      D;
    const uy: f64 =
      ((a[0] * a[0] + a[1] * a[1]) * (c[0] - b[0]) +
        (b[0] * b[0] + b[1] * b[1]) * (a[0] - c[0]) +
        (c[0] * c[0] + c[1] * c[1]) * (b[0] - a[0])) /
      D;

    // Clip to bounds
    const cx = Math.max(bounds[0], Math.min(bounds[2], ux));
    const cy = Math.max(bounds[1], Math.min(bounds[3], uy));

    const key = tri.slice().sort().join(',');
    triCircumcenters.set(key, vertices.length);
    vertices.push([cx, cy]);
  }

  // Build regions for each point
  const regions: number[][] = Array.from({ length: points.length }, () => []);
  for (const tri of triangles) {
    const key = tri.slice().sort().join(',');
    const vIdx = triCircumcenters.get(key);
    if (vIdx !== undefined) {
      for (const pIdx of tri) {
        if (!regions[pIdx].includes(vIdx)) {
          regions[pIdx].push(vIdx);
        }
      }
    }
  }

  return { vertices, regions };
}

/**
 * K-d tree node.
 */
export interface KDTreeNode {
  point: number[];
  index: i32;
  left: KDTreeNode | null;
  right: KDTreeNode | null;
  axis: i32;
}

/**
 * Build a k-d tree for spatial queries.
 *
 * @param pointsInput - Array of points (each same dimensionality)
 * @returns Root node of the k-d tree
 */
export function kdTree(pointsInput: NativeMatrixInput<number[][]>): KDTreeNode | null {
  const points: number[][] = nativeMatrixRows(pointsInput);
  if (points.length === 0) return null;
  const dim: i32 = points[0].length;

  const indexed = points.map((p, i) => ({ point: p, index: i }));

  function build(items: { point: number[]; index: i32 }[], depth: i32): KDTreeNode | null {
    if (items.length === 0) return null;

    const axis: i32 = depth % dim;
    items.sort((a, b) => a.point[axis] - b.point[axis]);
    const mid: i32 = Math.floor(items.length / 2);

    return {
      point: items[mid].point,
      index: items[mid].index,
      axis,
      left: build(items.slice(0, mid), depth + 1),
      right: build(items.slice(mid + 1), depth + 1),
    };
  }

  return build(indexed, 0);
}

/**
 * Find the nearest neighbor in a k-d tree.
 *
 * @param root - K-d tree root
 * @param target - Query point
 * @returns `{ point, index, distance }`
 */
export function kdTreeNearest(
  root: KDTreeNode | null,
  target: number[]
): { point: number[]; index: i32; distance: f64 } | null {
  if (!root) return null;

  let best = { point: root.point, index: root.index, distance: distanceNDSq(root.point, target) };

  function search(node: KDTreeNode | null): void {
    if (!node) return;
    const d = distanceNDSq(node.point, target);
    if (d < best.distance) {
      best = { point: node.point, index: node.index, distance: d };
    }

    const diff: f64 = target[node.axis] - node.point[node.axis];
    const first = diff < 0 ? node.left : node.right;
    const second = diff < 0 ? node.right : node.left;

    search(first);
    if (diff * diff < best.distance) {
      search(second);
    }
  }

  search(root);
  best.distance = Math.sqrt(best.distance);
  return best;
}

function distanceNDSq(a: number[], b: number[]): f64 {
  let sum: f64 = 0;
  for (let i: i32 = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return sum;
}

/**
 * One-shot nearest-neighbor search: builds a k-d tree and queries it.
 *
 * @param pointsInput - Array of points (each same dimensionality)
 * @param query - Query point
 * @returns `{ point, index, distance }` of the nearest neighbor, or null
 */
export const nearestNeighbor = /* @__PURE__ */ mathTyped('nearestNeighbor', {
  'any, any': nearestNeighborValue,
}) as typeof nearestNeighborValue;

function nearestNeighborValue(
  pointsInput: NativeMatrixInput<number[][]>,
  query: ScientificVector
): { point: number[]; index: i32; distance: f64 } | null {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n = points.length;
  if (n === 0) return null;

  const root = kdTree(points);
  return kdTreeNearest(root, vectorCoordinates('nearestNeighbor', query));
}

// =============================================================================
// Convex Hull 3D
// =============================================================================

/**
 * Represents a triangular face of a 3-D convex hull as three vertex indices
 * into the input point array.  The vertices are in counter-clockwise order
 * when viewed from outside the hull.
 */
export type HullFace3D = [i32, i32, i32];

/**
 * Compute the 3-D convex hull of a set of points using QuickHull (incremental
 * variant — Barber, Dobkin, Huhdanpaa 1996).
 *
 * @param pointsInput - Array of 3-D points, each `[x, y, z]`.
 * @returns Array of triangular faces.  Each face is `[i, j, k]` where i/j/k
 *          are indices into `points`, oriented CCW from outside.
 * @throws Error when the input is degenerate (fewer than 4 non-coplanar points).
 */
export function convexHull3D(pointsInput: NativeMatrixInput<number[][]>): HullFace3D[] {
  const points: number[][] = nativeMatrixRows(pointsInput);
  const n: i32 = points.length;
  if (n < 4) {
    throw new Error('convexHull3D: at least 4 non-coplanar points are required');
  }

  return convexHull3DJS(points);
}

/**
 * Pure-TypeScript QuickHull-3D implementation behind {@link convexHull3D}.
 */
function convexHull3DJS(points: number[][]): HullFace3D[] {
  const n: i32 = points.length;

  function orient3d(a: number[], b: number[], c: number[], p: number[]): f64 {
    const bax = b[0] - a[0];
    const bay = b[1] - a[1];
    const baz = b[2] - a[2];
    const cax = c[0] - a[0];
    const cay = c[1] - a[1];
    const caz = c[2] - a[2];
    const pax = p[0] - a[0];
    const pay = p[1] - a[1];
    const paz = p[2] - a[2];
    return (
      bax * (cay * paz - caz * pay) - bay * (cax * paz - caz * pax) + baz * (cax * pay - cay * pax)
    );
  }

  // Make a face outward-pointing relative to an interior reference point.
  function makeFaceOutward(a: i32, b: i32, c: i32, refPt: number[]): HullFace3D {
    const d = orient3d(points[a], points[b], points[c], refPt);
    return d > 0 ? [a, c, b] : [a, b, c];
  }

  function faceDist(face: HullFace3D, p: i32): f64 {
    return orient3d(points[face[0]], points[face[1]], points[face[2]], points[p]);
  }

  // Find 4 extreme points for the initial tetrahedron.
  let i0 = 0;
  let i1 = 0;
  for (let i = 1; i < n; i++) {
    if (points[i][0] < points[i0][0]) i0 = i;
    if (points[i][0] > points[i1][0]) i1 = i;
  }
  if (Math.abs(points[i1][0] - points[i0][0]) < 1e-12) {
    throw new Error('convexHull3D: degenerate input (all points share the same x-coordinate)');
  }

  let i2 = -1;
  let bestD = -1;
  for (let i = 0; i < n; i++) {
    if (i === i0 || i === i1) continue;
    const ax = points[i1][0] - points[i0][0];
    const ay = points[i1][1] - points[i0][1];
    const az = points[i1][2] - points[i0][2];
    const vx = points[i][0] - points[i0][0];
    const vy = points[i][1] - points[i0][1];
    const vz = points[i][2] - points[i0][2];
    const cx = ay * vz - az * vy;
    const cy = az * vx - ax * vz;
    const cz = ax * vy - ay * vx;
    const d = cx * cx + cy * cy + cz * cz;
    if (d > bestD) {
      bestD = d;
      i2 = i;
    }
  }
  if (i2 < 0 || bestD < 1e-24) {
    throw new Error('convexHull3D: degenerate input (all points collinear)');
  }

  let i3 = -1;
  bestD = -1;
  for (let i = 0; i < n; i++) {
    if (i === i0 || i === i1 || i === i2) continue;
    const d = Math.abs(faceDist([i0, i1, i2] as HullFace3D, i));
    if (d > bestD) {
      bestD = d;
      i3 = i;
    }
  }
  if (i3 < 0 || bestD < 1e-12) {
    throw new Error('convexHull3D: degenerate input (all points co-planar)');
  }

  const refPt = [
    (points[i0][0] + points[i1][0] + points[i2][0] + points[i3][0]) / 4,
    (points[i0][1] + points[i1][1] + points[i2][1] + points[i3][1]) / 4,
    (points[i0][2] + points[i1][2] + points[i2][2] + points[i3][2]) / 4,
  ];

  let hull: HullFace3D[] = [
    makeFaceOutward(i0, i1, i2, refPt),
    makeFaceOutward(i0, i1, i3, refPt),
    makeFaceOutward(i0, i2, i3, refPt),
    makeFaceOutward(i1, i2, i3, refPt),
  ];

  const tetSet = new Set([i0, i1, i2, i3]);

  for (let p = 0; p < n; p++) {
    if (tetSet.has(p)) continue;

    const visible: i32[] = [];
    for (let fi = 0; fi < hull.length; fi++) {
      if (faceDist(hull[fi], p) > 1e-12) visible.push(fi);
    }
    if (visible.length === 0) continue;

    const visSet = new Set(visible);

    // Collect horizon edges.
    const horizon: [i32, i32][] = [];
    for (const fi of visible) {
      const fv = hull[fi];
      const edges: [i32, i32][] = [
        [fv[0], fv[1]],
        [fv[1], fv[2]],
        [fv[2], fv[0]],
      ];
      for (const [ea, eb] of edges) {
        let shared = false;
        for (const fj of visible) {
          if (fj === fi) continue;
          const gv = hull[fj];
          if (
            (gv[0] === eb && gv[1] === ea) ||
            (gv[1] === eb && gv[2] === ea) ||
            (gv[2] === eb && gv[0] === ea)
          ) {
            shared = true;
            break;
          }
        }
        if (!shared) horizon.push([ea, eb]);
      }
    }

    hull = hull.filter((_, fi) => !visSet.has(fi));
    for (const [ea, eb] of horizon) {
      hull.push([ea, eb, p]);
    }
  }

  return hull;
}

// =============================================================================
// All-Pairs Distance Matrix
// =============================================================================

/**
 * Compute the all-pairs Euclidean distance matrix for a set of points.
 *
 * Returns the symmetric `n x n` matrix whose entry `(i, j)` is the Euclidean
 * distance between point `i` and point `j`. Every output row is independent, so
 * large point sets are computed across the worker pool; small sets — or an
 * uninitialized pool — fall back to a sequential computation.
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
