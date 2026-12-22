/**
 * Mathcad-compatible coordinate conversion helpers (angles in radians).
 *
 * Conventions (matching PTC Mathcad Prime and {@link coordinateTransform}):
 * - Polar `(r, theta)`: `x = r cos(theta)`, `y = r sin(theta)`; inverse
 *   `r = hypot(x, y)`, `theta = atan2(y, x) ∈ (-π, π]`.
 * - Cylindrical `(r, theta, z)`: `x = r cos(theta)`, `y = r sin(theta)`, `z = z`;
 *   inverse `r = hypot(x, y)`, `theta = atan2(y, x) ∈ (-π, π]`, `z = z`.
 * - Spherical `(r, theta, phi)`: `r` is the radial distance, `theta` is the
 *   azimuthal angle in the xy-plane from `+x` toward `+y`, and `phi` is the
 *   polar (inclination) angle from the `+z` axis (`phi ∈ [0, π]`):
 *   `x = r sin(phi) cos(theta)`, `y = r sin(phi) sin(theta)`, `z = r cos(phi)`;
 *   inverse `r = hypot(x, y, z)`, `theta = atan2(y, x)`,
 *   `phi = r === 0 ? 0 : acos(clamp(z / r, -1, 1))`.
 *
 * @packageDocumentation
 */

/** A 2-D coordinate tuple `[a, b]`. */
export type Coord2Tuple = [number, number];

/** A 3-D coordinate tuple `[a, b, c]`. */
export type Coord3Tuple = [number, number, number];

/** A 2-D coordinate vector accepted by 2-D converters. */
export type Coord2Input = readonly [number, number] | readonly number[] | Float64Array;

/** A 3-D coordinate vector accepted by 3-D converters. */
export type Coord3Input = readonly [number, number, number] | readonly number[] | Float64Array;

function assertNumber(fn: string, value: unknown, label: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${label} must be a number`);
  }
  return value;
}

function readVec2(fn: string, input: unknown, labels: readonly [string, string]): Coord2Tuple {
  if (input instanceof Float64Array) {
    if (input.length !== 2) {
      throw new RangeError(
        `${fn}: expected a 2-element coordinate vector, got length ${input.length}`
      );
    }
    return [input[0], input[1]];
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fn}: expected a 2-element coordinate vector`);
  }
  if (input.length !== 2) {
    throw new RangeError(
      `${fn}: expected a 2-element coordinate vector, got length ${input.length}`
    );
  }
  return [assertNumber(fn, input[0], labels[0]), assertNumber(fn, input[1], labels[1])];
}

function readVec3(
  fn: string,
  input: unknown,
  labels: readonly [string, string, string]
): Coord3Tuple {
  if (input instanceof Float64Array) {
    if (input.length !== 3) {
      throw new RangeError(
        `${fn}: expected a 3-element coordinate vector, got length ${input.length}`
      );
    }
    return [input[0], input[1], input[2]];
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fn}: expected a 3-element coordinate vector`);
  }
  if (input.length !== 3) {
    throw new RangeError(
      `${fn}: expected a 3-element coordinate vector, got length ${input.length}`
    );
  }
  return [
    assertNumber(fn, input[0], labels[0]),
    assertNumber(fn, input[1], labels[1]),
    assertNumber(fn, input[2], labels[2]),
  ];
}

function dispatch2D(
  fn: string,
  labels: readonly [string, string],
  kernel: (a: number, b: number) => Coord2Tuple,
  arg0: unknown,
  arg1: unknown,
  argCount: number
): Coord2Tuple | Coord2Tuple[] {
  if (argCount === 0) {
    throw new TypeError(`${fn}: expected (${labels[0]}, ${labels[1]}) or a coordinate vector`);
  }
  if (typeof arg0 === 'number') {
    if (argCount !== 2) {
      throw new TypeError(`${fn}: expected 2 scalar arguments (${labels[0]}, ${labels[1]})`);
    }
    return kernel(arg0, assertNumber(fn, arg1, labels[1]));
  }
  if (argCount > 1 && arg1 !== undefined) {
    throw new TypeError(`${fn}: unexpected extra argument after coordinate vector`);
  }
  if (arg0 instanceof Float64Array) {
    const [a, b] = readVec2(fn, arg0, labels);
    return kernel(a, b);
  }
  if (Array.isArray(arg0)) {
    if (arg0.length === 0) return [];
    const first: unknown = arg0[0];
    if (typeof first === 'number') {
      const [a, b] = readVec2(fn, arg0, labels);
      return kernel(a, b);
    }
    if (Array.isArray(first) || first instanceof Float64Array) {
      const out: Coord2Tuple[] = new Array(arg0.length);
      for (let i = 0; i < arg0.length; i++) {
        const [a, b] = readVec2(fn, arg0[i], labels);
        out[i] = kernel(a, b);
      }
      return out;
    }
    throw new TypeError(`${fn}: coordinate elements must be numbers or 2-element vectors`);
  }
  throw new TypeError(`${fn}: expected numeric coordinates or a coordinate vector`);
}

function dispatch3D(
  fn: string,
  labels: readonly [string, string, string],
  kernel: (a: number, b: number, c: number) => Coord3Tuple,
  arg0: unknown,
  arg1: unknown,
  arg2: unknown,
  argCount: number
): Coord3Tuple | Coord3Tuple[] {
  if (argCount === 0) {
    throw new TypeError(
      `${fn}: expected (${labels[0]}, ${labels[1]}, ${labels[2]}) or a coordinate vector`
    );
  }
  if (typeof arg0 === 'number') {
    if (argCount !== 3) {
      throw new TypeError(
        `${fn}: expected 3 scalar arguments (${labels[0]}, ${labels[1]}, ${labels[2]})`
      );
    }
    return kernel(arg0, assertNumber(fn, arg1, labels[1]), assertNumber(fn, arg2, labels[2]));
  }
  if (argCount > 1 && (arg1 !== undefined || arg2 !== undefined)) {
    throw new TypeError(`${fn}: unexpected extra arguments after coordinate vector`);
  }
  if (arg0 instanceof Float64Array) {
    const [a, b, c] = readVec3(fn, arg0, labels);
    return kernel(a, b, c);
  }
  if (Array.isArray(arg0)) {
    if (arg0.length === 0) return [];
    const first: unknown = arg0[0];
    if (typeof first === 'number') {
      const [a, b, c] = readVec3(fn, arg0, labels);
      return kernel(a, b, c);
    }
    if (Array.isArray(first) || first instanceof Float64Array) {
      const out: Coord3Tuple[] = new Array(arg0.length);
      for (let i = 0; i < arg0.length; i++) {
        const [a, b, c] = readVec3(fn, arg0[i], labels);
        out[i] = kernel(a, b, c);
      }
      return out;
    }
    throw new TypeError(`${fn}: coordinate elements must be numbers or 3-element vectors`);
  }
  throw new TypeError(`${fn}: expected numeric coordinates or a coordinate vector`);
}

function pol2xyScalar(r: number, theta: number): Coord2Tuple {
  if (Number.isNaN(r) || Number.isNaN(theta)) return [NaN, NaN];
  return [r * Math.cos(theta), r * Math.sin(theta)];
}

function xy2polScalar(x: number, y: number): Coord2Tuple {
  if (Number.isNaN(x) || Number.isNaN(y)) return [NaN, NaN];
  return [Math.hypot(x, y), Math.atan2(y, x)];
}

function cyl2xyzScalar(r: number, theta: number, z: number): Coord3Tuple {
  if (Number.isNaN(r) || Number.isNaN(theta)) return [NaN, NaN, z];
  return [r * Math.cos(theta), r * Math.sin(theta), z];
}

function xyz2cylScalar(x: number, y: number, z: number): Coord3Tuple {
  if (Number.isNaN(x) || Number.isNaN(y)) return [NaN, NaN, z];
  return [Math.hypot(x, y), Math.atan2(y, x), z];
}

function sph2xyzScalar(r: number, theta: number, phi: number): Coord3Tuple {
  if (Number.isNaN(r) || Number.isNaN(theta) || Number.isNaN(phi)) return [NaN, NaN, NaN];
  const sinPhi = Math.sin(phi);
  return [r * sinPhi * Math.cos(theta), r * sinPhi * Math.sin(theta), r * Math.cos(phi)];
}

function xyz2sphScalar(x: number, y: number, z: number): Coord3Tuple {
  if (Number.isNaN(x) || Number.isNaN(y) || Number.isNaN(z)) return [NaN, NaN, NaN];
  const r = Math.hypot(x, y, z);
  const theta = Math.atan2(y, x);
  if (r === 0) return [0, theta, 0];
  const ratio = z / r;
  const clamped = Number.isNaN(ratio) ? NaN : Math.max(-1, Math.min(1, ratio));
  return [r, theta, Math.acos(clamped)];
}

/**
 * Convert 2-D polar coordinates `(r, theta)` (radians) to Cartesian `[x, y]`.
 *
 * Accepts scalar arguments `(r, theta)`, a single 2-element vector `[r, theta]`,
 * or an array of 2-element polar vectors.
 *
 * @param r - Radial coordinate, or a `[r, theta]` vector, or a list of polar vectors
 * @param theta - Azimuthal angle in radians (when passing scalar arguments)
 * @returns Cartesian `[x, y]` tuple, or an array of `[x, y]` tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 2
 */
export function pol2xy(r: number, theta: number): Coord2Tuple;
export function pol2xy(point: readonly [number, number] | Float64Array): Coord2Tuple;
export function pol2xy(points: ReadonlyArray<Coord2Input>): Coord2Tuple[];
export function pol2xy(point: readonly number[]): Coord2Tuple;
export function pol2xy(
  r: number | Coord2Input | ReadonlyArray<Coord2Input>,
  theta?: number
): Coord2Tuple | Coord2Tuple[] {
  return dispatch2D('pol2xy', ['r', 'theta'], pol2xyScalar, r, theta, arguments.length);
}

/**
 * Convert 2-D Cartesian coordinates `(x, y)` to polar `[r, theta]` (radians).
 *
 * `r = hypot(x, y) >= 0` and `theta = atan2(y, x) ∈ (-π, π]`.
 *
 * @param x - X-coordinate, or an `[x, y]` vector, or a list of Cartesian vectors
 * @param y - Y-coordinate (when passing scalar arguments)
 * @returns Polar `[r, theta]` tuple, or an array of `[r, theta]` tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 2
 */
export function xy2pol(x: number, y: number): Coord2Tuple;
export function xy2pol(point: readonly [number, number] | Float64Array): Coord2Tuple;
export function xy2pol(points: ReadonlyArray<Coord2Input>): Coord2Tuple[];
export function xy2pol(point: readonly number[]): Coord2Tuple;
export function xy2pol(
  x: number | Coord2Input | ReadonlyArray<Coord2Input>,
  y?: number
): Coord2Tuple | Coord2Tuple[] {
  return dispatch2D('xy2pol', ['x', 'y'], xy2polScalar, x, y, arguments.length);
}

/**
 * Convert 3-D cylindrical coordinates `(r, theta, z)` (radians) to Cartesian `[x, y, z]`.
 *
 * Accepts scalar arguments `(r, theta, z)`, a single 3-element vector `[r, theta, z]`,
 * or an array of 3-element cylindrical vectors.
 *
 * @param r - Radial distance from the z-axis, or a `[r, theta, z]` vector, or a list of vectors
 * @param theta - Azimuthal angle in radians (when passing scalar arguments)
 * @param z - Height along the z-axis (when passing scalar arguments)
 * @returns Cartesian `[x, y, z]` tuple, or an array of `[x, y, z]` tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 3
 */
export function cyl2xyz(r: number, theta: number, z: number): Coord3Tuple;
export function cyl2xyz(point: readonly [number, number, number] | Float64Array): Coord3Tuple;
export function cyl2xyz(points: ReadonlyArray<Coord3Input>): Coord3Tuple[];
export function cyl2xyz(point: readonly number[]): Coord3Tuple;
export function cyl2xyz(
  r: number | Coord3Input | ReadonlyArray<Coord3Input>,
  theta?: number,
  z?: number
): Coord3Tuple | Coord3Tuple[] {
  return dispatch3D('cyl2xyz', ['r', 'theta', 'z'], cyl2xyzScalar, r, theta, z, arguments.length);
}

/**
 * Convert 3-D Cartesian coordinates `(x, y, z)` to cylindrical `[r, theta, z]` (radians).
 *
 * `r = hypot(x, y) >= 0`, `theta = atan2(y, x) ∈ (-π, π]`, and `z` is unchanged.
 *
 * @param x - X-coordinate, or an `[x, y, z]` vector, or a list of Cartesian vectors
 * @param y - Y-coordinate (when passing scalar arguments)
 * @param z - Z-coordinate (when passing scalar arguments)
 * @returns Cylindrical `[r, theta, z]` tuple, or an array of tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 3
 */
export function xyz2cyl(x: number, y: number, z: number): Coord3Tuple;
export function xyz2cyl(point: readonly [number, number, number] | Float64Array): Coord3Tuple;
export function xyz2cyl(points: ReadonlyArray<Coord3Input>): Coord3Tuple[];
export function xyz2cyl(point: readonly number[]): Coord3Tuple;
export function xyz2cyl(
  x: number | Coord3Input | ReadonlyArray<Coord3Input>,
  y?: number,
  z?: number
): Coord3Tuple | Coord3Tuple[] {
  return dispatch3D('xyz2cyl', ['x', 'y', 'z'], xyz2cylScalar, x, y, z, arguments.length);
}

/**
 * Convert 3-D spherical coordinates `(r, theta, phi)` (radians, Mathcad convention)
 * to Cartesian `[x, y, z]`.
 *
 * `theta` is the azimuthal angle in the xy-plane (`atan2(y, x)`) and `phi` is the
 * polar angle measured from the `+z` axis (`acos(z / r)`):
 * `x = r sin(phi) cos(theta)`, `y = r sin(phi) sin(theta)`, `z = r cos(phi)`.
 *
 * @param r - Radial distance from the origin, or a `[r, theta, phi]` vector, or a list of vectors
 * @param theta - Azimuthal angle in radians in the xy-plane (when passing scalar arguments)
 * @param phi - Polar angle in radians from the `+z` axis (when passing scalar arguments)
 * @returns Cartesian `[x, y, z]` tuple, or an array of tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 3
 */
export function sph2xyz(r: number, theta: number, phi: number): Coord3Tuple;
export function sph2xyz(point: readonly [number, number, number] | Float64Array): Coord3Tuple;
export function sph2xyz(points: ReadonlyArray<Coord3Input>): Coord3Tuple[];
export function sph2xyz(point: readonly number[]): Coord3Tuple;
export function sph2xyz(
  r: number | Coord3Input | ReadonlyArray<Coord3Input>,
  theta?: number,
  phi?: number
): Coord3Tuple | Coord3Tuple[] {
  return dispatch3D(
    'sph2xyz',
    ['r', 'theta', 'phi'],
    sph2xyzScalar,
    r,
    theta,
    phi,
    arguments.length
  );
}

/**
 * Convert 3-D Cartesian coordinates `(x, y, z)` to spherical `[r, theta, phi]`
 * (radians, Mathcad convention).
 *
 * Returns `r = hypot(x, y, z)`, azimuthal angle `theta = atan2(y, x) ∈ (-π, π]`,
 * and polar angle from `+z` `phi = r === 0 ? 0 : acos(clamp(z / r, -1, 1)) ∈ [0, π]`.
 *
 * @param x - X-coordinate, or an `[x, y, z]` vector, or a list of Cartesian vectors
 * @param y - Y-coordinate (when passing scalar arguments)
 * @param z - Z-coordinate (when passing scalar arguments)
 * @returns Spherical `[r, theta, phi]` tuple, or an array of tuples for batch input
 * @throws {TypeError} When arguments have invalid types or wrong arity
 * @throws {RangeError} When a coordinate vector does not have length 3
 */
export function xyz2sph(x: number, y: number, z: number): Coord3Tuple;
export function xyz2sph(point: readonly [number, number, number] | Float64Array): Coord3Tuple;
export function xyz2sph(points: ReadonlyArray<Coord3Input>): Coord3Tuple[];
export function xyz2sph(point: readonly number[]): Coord3Tuple;
export function xyz2sph(
  x: number | Coord3Input | ReadonlyArray<Coord3Input>,
  y?: number,
  z?: number
): Coord3Tuple | Coord3Tuple[] {
  return dispatch3D('xyz2sph', ['x', 'y', 'z'], xyz2sphScalar, x, y, z, arguments.length);
}
