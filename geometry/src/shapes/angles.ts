import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64 } from './types.js';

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
