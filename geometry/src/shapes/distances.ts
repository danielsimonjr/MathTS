import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped, scaledDistance, SQUARES_SAFE_MIN } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64, type CoordinateIndex as i32 } from './types.js';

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
