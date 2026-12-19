import { binaryVectorTransform } from '../../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64 } from './types.js';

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
