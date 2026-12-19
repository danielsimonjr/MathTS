import { unaryVectorTransform, binaryVectorTransform } from '../../shared/vector-transform.js';
import { divideByScale, norm2, pairwiseDot, powerOfTwoScaleOf } from '@danielsimonjr/mathts-core';
import { type CoordinateScalar as f64 } from './types.js';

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
