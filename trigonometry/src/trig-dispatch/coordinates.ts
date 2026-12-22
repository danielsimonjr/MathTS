/**
 * MATLAB-convention coordinate system conversions.
 *
 * Implements `cart2pol`, `pol2cart`, `cart2sph`, and `sph2cart` for scalar numbers,
 * `Float64Array`, nested numeric arrays, and MathTS matrices with scalar broadcasting.
 *
 * @packageDocumentation
 */

import type { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  mapBinaryPairOp,
  mapTernaryTripleOp,
  type NumericCollection,
  type TrigMatrix,
} from './collection-map.js';

/** 2-D polar coordinates returned by `cart2pol(x, y)`. */
export interface Polar2DCoordinates<T = NumericCollection> {
  /** Counterclockwise angle in radians from the positive x-axis, in `(-pi, pi]`. */
  theta: T;
  /** Radial distance `sqrt(x^2 + y^2)` from the origin. */
  rho: T;
}

/** 3-D cylindrical coordinates returned by `cart2pol(x, y, z)`. */
export interface CylindricalCoordinates<T = NumericCollection> {
  /** Counterclockwise angle in radians from the positive x-axis in the xy-plane, in `(-pi, pi]`. */
  theta: T;
  /** Radial distance `sqrt(x^2 + y^2)` from the z-axis. */
  rho: T;
  /** Elevation coordinate `z` above the xy-plane. */
  z: T;
}

/** 2-D Cartesian coordinates returned by `pol2cart(theta, rho)`. */
export interface Cartesian2DCoordinates<T = NumericCollection> {
  /** Horizontal coordinate `rho * cos(theta)`. */
  x: T;
  /** Vertical coordinate `rho * sin(theta)`. */
  y: T;
}

/** 3-D Cartesian coordinates returned by `pol2cart(theta, rho, z)` and `sph2cart(azimuth, elevation, r)`. */
export interface Cartesian3DCoordinates<T = NumericCollection> {
  /** x-axis coordinate. */
  x: T;
  /** y-axis coordinate. */
  y: T;
  /** z-axis coordinate. */
  z: T;
}

/** 3-D spherical coordinates returned by `cart2sph(x, y, z)` (MATLAB convention). */
export interface SphericalCoordinates<T = NumericCollection> {
  /** Counterclockwise azimuth angle in radians in the xy-plane from the positive x-axis, in `(-pi, pi]`. */
  azimuth: T;
  /** Elevation angle in radians from the xy-plane toward the positive z-axis, in `[-pi/2, pi/2]`. */
  elevation: T;
  /** Radial distance `sqrt(x^2 + y^2 + z^2)` from the origin. */
  r: T;
}

function cart2pol2Scalar(x: number, y: number): readonly [number, number] {
  return [Math.atan2(y, x), Math.hypot(x, y)];
}

function cart2pol3Scalar(x: number, y: number, z: number): readonly [number, number, number] {
  return [Math.atan2(y, x), Math.hypot(x, y), z];
}

function pol2cart2Scalar(theta: number, rho: number): readonly [number, number] {
  return [rho * Math.cos(theta), rho * Math.sin(theta)];
}

function pol2cart3Scalar(theta: number, rho: number, z: number): readonly [number, number, number] {
  return [rho * Math.cos(theta), rho * Math.sin(theta), z];
}

function cart2sphScalar(x: number, y: number, z: number): readonly [number, number, number] {
  const hypotxy = Math.hypot(x, y);
  return [Math.atan2(y, x), Math.atan2(z, hypotxy), Math.hypot(hypotxy, z)];
}

function sph2cartScalar(
  azimuth: number,
  elevation: number,
  r: number
): readonly [number, number, number] {
  const rcoselev = r * Math.cos(elevation);
  return [rcoselev * Math.cos(azimuth), rcoselev * Math.sin(azimuth), r * Math.sin(elevation)];
}

/**
 * Convert Cartesian coordinates to polar (`cart2pol(x, y)`) or cylindrical (`cart2pol(x, y, z)`)
 * coordinates using the MATLAB convention.
 *
 * Angles `theta` are in radians in `(-pi, pi]` (`atan2(y, x)`) and radial distances `rho`
 * use overflow-safe `hypot(x, y)`. Supports scalars, `Float64Array`, nested arrays, and
 * MathTS matrices with scalar broadcasting.
 *
 * @param x - Cartesian x-coordinate(s)
 * @param y - Cartesian y-coordinate(s)
 * @param z - Optional Cartesian z-coordinate(s) for 3-D cylindrical output
 * @returns `{ theta, rho }` for 2-D inputs or `{ theta, rho, z }` for 3-D inputs
 * @throws TypeError when any operand or element is not a numeric scalar or supported collection
 * @throws RangeError when collection shapes do not match
 */
export function cart2pol(x: number, y: number): Polar2DCoordinates<number>;
export function cart2pol(x: number, y: number, z: number): CylindricalCoordinates<number>;
export function cart2pol(
  x: Float64Array,
  y: Float64Array | number
): Polar2DCoordinates<Float64Array>;
export function cart2pol(x: number, y: Float64Array): Polar2DCoordinates<Float64Array>;
export function cart2pol(
  x: Float64Array | number,
  y: Float64Array | number,
  z: Float64Array | number
): CylindricalCoordinates<Float64Array | number>;
export function cart2pol(x: number[], y: number[] | number): Polar2DCoordinates<number[]>;
export function cart2pol(x: number, y: number[]): Polar2DCoordinates<number[]>;
export function cart2pol(
  x: number[] | number,
  y: number[] | number,
  z: number[] | number
): CylindricalCoordinates<number[] | number>;
export function cart2pol(x: number[][], y: number[][] | number): Polar2DCoordinates<number[][]>;
export function cart2pol(x: number, y: number[][]): Polar2DCoordinates<number[][]>;
export function cart2pol(x: DenseMatrix, y: DenseMatrix | number): Polar2DCoordinates<DenseMatrix>;
export function cart2pol(x: number, y: DenseMatrix): Polar2DCoordinates<DenseMatrix>;
export function cart2pol(
  x: SparseMatrix,
  y: SparseMatrix | number
): Polar2DCoordinates<SparseMatrix>;
export function cart2pol(x: number, y: SparseMatrix): Polar2DCoordinates<SparseMatrix>;
export function cart2pol(x: TrigMatrix, y: TrigMatrix | number): Polar2DCoordinates<TrigMatrix>;
export function cart2pol(
  x: NumericCollection,
  y: NumericCollection
): Polar2DCoordinates<NumericCollection>;
export function cart2pol(
  x: NumericCollection,
  y: NumericCollection,
  z: NumericCollection
): CylindricalCoordinates<NumericCollection>;
export function cart2pol(
  x: unknown,
  y: unknown,
  z?: unknown
): Polar2DCoordinates<unknown> | CylindricalCoordinates<unknown> {
  if (arguments.length >= 3 && z !== undefined) {
    const [theta, rho, zOut] = mapTernaryTripleOp('cart2pol', x, y, z, cart2pol3Scalar);
    return { theta, rho, z: zOut };
  }
  const [theta, rho] = mapBinaryPairOp('cart2pol', x, y, cart2pol2Scalar);
  return { theta, rho };
}

/**
 * Convert polar (`pol2cart(theta, rho)`) or cylindrical (`pol2cart(theta, rho, z)`)
 * coordinates to Cartesian coordinates using the MATLAB convention.
 *
 * Computes `x = rho * cos(theta)`, `y = rho * sin(theta)`, and preserves `z` for 3-D calls.
 * Supports scalars, `Float64Array`, nested arrays, and MathTS matrices with scalar broadcasting.
 *
 * @param theta - Counterclockwise angle(s) in radians from the positive x-axis
 * @param rho - Radial distance(s) from the origin or z-axis
 * @param z - Optional vertical coordinate(s) for 3-D cylindrical input
 * @returns `{ x, y }` for 2-D inputs or `{ x, y, z }` for 3-D inputs
 * @throws TypeError when any operand or element is not a numeric scalar or supported collection
 * @throws RangeError when collection shapes do not match
 */
export function pol2cart(theta: number, rho: number): Cartesian2DCoordinates<number>;
export function pol2cart(theta: number, rho: number, z: number): Cartesian3DCoordinates<number>;
export function pol2cart(
  theta: Float64Array,
  rho: Float64Array | number
): Cartesian2DCoordinates<Float64Array>;
export function pol2cart(theta: number, rho: Float64Array): Cartesian2DCoordinates<Float64Array>;
export function pol2cart(
  theta: Float64Array | number,
  rho: Float64Array | number,
  z: Float64Array | number
): Cartesian3DCoordinates<Float64Array | number>;
export function pol2cart(theta: number[], rho: number[] | number): Cartesian2DCoordinates<number[]>;
export function pol2cart(theta: number, rho: number[]): Cartesian2DCoordinates<number[]>;
export function pol2cart(
  theta: number[] | number,
  rho: number[] | number,
  z: number[] | number
): Cartesian3DCoordinates<number[] | number>;
export function pol2cart(
  theta: number[][],
  rho: number[][] | number
): Cartesian2DCoordinates<number[][]>;
export function pol2cart(theta: number, rho: number[][]): Cartesian2DCoordinates<number[][]>;
export function pol2cart(
  theta: DenseMatrix,
  rho: DenseMatrix | number
): Cartesian2DCoordinates<DenseMatrix>;
export function pol2cart(theta: number, rho: DenseMatrix): Cartesian2DCoordinates<DenseMatrix>;
export function pol2cart(
  theta: SparseMatrix,
  rho: SparseMatrix | number
): Cartesian2DCoordinates<SparseMatrix>;
export function pol2cart(theta: number, rho: SparseMatrix): Cartesian2DCoordinates<SparseMatrix>;
export function pol2cart(
  theta: TrigMatrix,
  rho: TrigMatrix | number
): Cartesian2DCoordinates<TrigMatrix>;
export function pol2cart(
  theta: NumericCollection,
  rho: NumericCollection
): Cartesian2DCoordinates<NumericCollection>;
export function pol2cart(
  theta: NumericCollection,
  rho: NumericCollection,
  z: NumericCollection
): Cartesian3DCoordinates<NumericCollection>;
export function pol2cart(
  theta: unknown,
  rho: unknown,
  z?: unknown
): Cartesian2DCoordinates<unknown> | Cartesian3DCoordinates<unknown> {
  if (arguments.length >= 3 && z !== undefined) {
    const [x, y, zOut] = mapTernaryTripleOp('pol2cart', theta, rho, z, pol2cart3Scalar);
    return { x, y, z: zOut };
  }
  const [x, y] = mapBinaryPairOp('pol2cart', theta, rho, pol2cart2Scalar);
  return { x, y };
}

/**
 * Convert 3-D Cartesian coordinates `(x, y, z)` to spherical coordinates
 * `{ azimuth, elevation, r }` using the MATLAB convention.
 *
 * - `azimuth = atan2(y, x)` in `(-pi, pi]` (counterclockwise in the xy-plane from +x)
 * - `elevation = atan2(z, hypot(x, y))` in `[-pi/2, pi/2]` (angle above the xy-plane)
 * - `r = hypot(hypot(x, y), z)` (radial distance from the origin)
 *
 * Supports scalars, `Float64Array`, nested arrays, and MathTS matrices with scalar broadcasting.
 *
 * @param x - Cartesian x-coordinate(s)
 * @param y - Cartesian y-coordinate(s)
 * @param z - Cartesian z-coordinate(s)
 * @returns `{ azimuth, elevation, r }`
 * @throws TypeError when any operand or element is not a numeric scalar or supported collection
 * @throws RangeError when collection shapes do not match
 */
export function cart2sph(x: number, y: number, z: number): SphericalCoordinates<number>;
export function cart2sph(
  x: Float64Array,
  y: Float64Array | number,
  z: Float64Array | number
): SphericalCoordinates<Float64Array>;
export function cart2sph(
  x: number[],
  y: number[] | number,
  z: number[] | number
): SphericalCoordinates<number[]>;
export function cart2sph(
  x: number[][],
  y: number[][] | number,
  z: number[][] | number
): SphericalCoordinates<number[][]>;
export function cart2sph(
  x: DenseMatrix,
  y: DenseMatrix | number,
  z: DenseMatrix | number
): SphericalCoordinates<DenseMatrix>;
export function cart2sph(
  x: SparseMatrix,
  y: SparseMatrix | number,
  z: SparseMatrix | number
): SphericalCoordinates<SparseMatrix>;
export function cart2sph(
  x: NumericCollection,
  y: NumericCollection,
  z: NumericCollection
): SphericalCoordinates<NumericCollection>;
export function cart2sph(x: unknown, y: unknown, z: unknown): SphericalCoordinates<unknown> {
  const [azimuth, elevation, r] = mapTernaryTripleOp('cart2sph', x, y, z, cart2sphScalar);
  return { azimuth, elevation, r };
}

/**
 * Convert 3-D spherical coordinates `(azimuth, elevation, r)` to Cartesian coordinates
 * `{ x, y, z }` using the MATLAB convention.
 *
 * - `x = r * cos(elevation) * cos(azimuth)`
 * - `y = r * cos(elevation) * sin(azimuth)`
 * - `z = r * sin(elevation)`
 *
 * Supports scalars, `Float64Array`, nested arrays, and MathTS matrices with scalar broadcasting.
 *
 * @param azimuth - Azimuth angle(s) in radians in the xy-plane from the positive x-axis
 * @param elevation - Elevation angle(s) in radians from the xy-plane
 * @param r - Radial distance(s) from the origin
 * @returns `{ x, y, z }`
 * @throws TypeError when any operand or element is not a numeric scalar or supported collection
 * @throws RangeError when collection shapes do not match
 */
export function sph2cart(
  azimuth: number,
  elevation: number,
  r: number
): Cartesian3DCoordinates<number>;
export function sph2cart(
  azimuth: Float64Array,
  elevation: Float64Array | number,
  r: Float64Array | number
): Cartesian3DCoordinates<Float64Array>;
export function sph2cart(
  azimuth: number[],
  elevation: number[] | number,
  r: number[] | number
): Cartesian3DCoordinates<number[]>;
export function sph2cart(
  azimuth: number[][],
  elevation: number[][] | number,
  r: number[][] | number
): Cartesian3DCoordinates<number[][]>;
export function sph2cart(
  azimuth: DenseMatrix,
  elevation: DenseMatrix | number,
  r: DenseMatrix | number
): Cartesian3DCoordinates<DenseMatrix>;
export function sph2cart(
  azimuth: SparseMatrix,
  elevation: SparseMatrix | number,
  r: SparseMatrix | number
): Cartesian3DCoordinates<SparseMatrix>;
export function sph2cart(
  azimuth: NumericCollection,
  elevation: NumericCollection,
  r: NumericCollection
): Cartesian3DCoordinates<NumericCollection>;
export function sph2cart(
  azimuth: unknown,
  elevation: unknown,
  r: unknown
): Cartesian3DCoordinates<unknown> {
  const [x, y, z] = mapTernaryTripleOp('sph2cart', azimuth, elevation, r, sph2cartScalar);
  return { x, y, z };
}
