/**
 * Vector inequalities for a cone (#1704): Wolfram `VectorGreater`, `VectorGreaterEqual`,
 * `VectorLess` and `VectorLessEqual`.
 *
 * @packageDocumentation
 */

import { eigvalsh } from '../decompositions-1703/eigh-svd.js';
import { pageShapeSize, readNdReal, type PageArrayInput } from '../batched-page/tensor-bridge.js';

/**
 * A cone that orders vectors: `x ≽ y` when `x - y` is in the cone.
 *
 * - `'NonNegativeCone'`: every component is at least 0. This is the default.
 * - `'NormCone'`: `norm(x1, …, x(n-1)) <= xn`.
 * - `'SemidefiniteCone'`: symmetric positive semidefinite matrices.
 * - `'ExponentialCone'`: the closure of `y > 0, y exp(x / y) <= z`.
 * - `'DualExponentialCone'`: the closure of `x < 0, -x exp(y / x) <= e z`.
 * - `{ cone: 'PowerCone', alpha }`: `x^alpha y^(1 - alpha) >= |z|`, `x >= 0`, `y >= 0`.
 * - `{ cone: 'DualPowerCone', alpha }`:
 *   `(x / alpha)^alpha (y / (1 - alpha))^(1 - alpha) >= |z|`, `x >= 0`, `y >= 0`.
 */
export type OrderingCone =
  | 'NonNegativeCone'
  | 'NormCone'
  | 'SemidefiniteCone'
  | 'ExponentialCone'
  | 'DualExponentialCone'
  | {
      /** Name of the cone. */
      readonly cone: 'PowerCone' | 'DualPowerCone';
      /** The exponent, between 0 and 1. */
      readonly alpha: number;
    };

function threeComponents(fn: string, shape: readonly number[]): void {
  if (shape.length !== 1 || shape[0] !== 3) {
    throw new RangeError(`${fn}: this cone needs vectors with 3 components`);
  }
}

/** Whether a difference is in a cone, or in its interior when `strict` is true. */
function inCone(
  fn: string,
  shape: readonly number[],
  d: Float64Array,
  cone: OrderingCone,
  strict: boolean
): boolean {
  if (d.some(Number.isNaN)) return false;
  const below = (a: number, b: number): boolean => (strict ? a < b : a <= b);
  if (cone === 'NonNegativeCone') return d.every((x) => below(0, x));
  if (cone === 'NormCone') {
    if (shape.length !== 1 || shape[0] < 1) throw new RangeError(`${fn}: NormCone needs vectors`);
    return below(Math.hypot(...d.subarray(0, -1)), d[d.length - 1]);
  }
  if (cone === 'SemidefiniteCone') {
    if (shape.length !== 2 || shape[0] !== shape[1]) {
      throw new RangeError(`${fn}: SemidefiniteCone needs square matrices`);
    }
    const n = shape[0];
    let size = 0;
    for (const x of d) size = Math.max(size, Math.abs(x));
    if (size === Infinity) throw new RangeError(`${fn}: the matrices must be finite`);
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < i; j++) {
        if (Math.abs(d[i * n + j] - d[j * n + i]) > 1e-12 * size) return false;
      }
    }
    if (n === 0) return true;
    const values = eigvalsh(
      Array.from({ length: n }, (_, i) => Array.from(d.subarray(i * n, (i + 1) * n)))
    );
    // An eigenvalue that is zero in exact arithmetic has a rounding error of this size.
    const rounding = 4 * n * Number.EPSILON * size * n;
    return strict ? values[0] > rounding : values[0] >= -rounding;
  }
  if (cone === 'ExponentialCone' || cone === 'DualExponentialCone') {
    threeComponents(fn, shape);
    const [x, y, z] = d;
    if (cone === 'ExponentialCone') {
      return y > 0 ? below(y * Math.exp(x / y), z) : !strict && y === 0 && x <= 0 && z >= 0;
    }
    return x < 0 ? below(-x * Math.exp(y / x), Math.E * z) : !strict && x === 0 && y >= 0 && z >= 0;
  }
  if (
    typeof cone === 'object' &&
    cone !== null &&
    (cone.cone === 'PowerCone' || cone.cone === 'DualPowerCone')
  ) {
    const { alpha } = cone;
    if (typeof alpha !== 'number' || !(alpha > 0 && alpha < 1)) {
      throw new RangeError(`${fn}: alpha must be between 0 and 1, got ${String(alpha)}`);
    }
    threeComponents(fn, shape);
    const dual = cone.cone === 'DualPowerCone';
    const x = dual ? d[0] / alpha : d[0];
    const y = dual ? d[1] / (1 - alpha) : d[1];
    if (!below(0, x) || !below(0, y)) return false;
    return below(Math.abs(d[2]), x ** alpha * y ** (1 - alpha));
  }
  throw new RangeError(`${fn}: unknown cone ${String(cone)}`);
}

/** Whether each value and the next one are in the relation `sign · (a - b) ∈ cone`. */
function chain(
  fn: string,
  values: readonly (PageArrayInput | Float64Array | number)[],
  cone: OrderingCone,
  sign: 1 | -1,
  strict: boolean
): boolean {
  if (!Array.isArray(values) || values.length < 2) {
    throw new RangeError(`${fn}: a list of at least two vectors is necessary`);
  }
  const buffers = values.map((x) => readNdReal(fn, x));
  const shape = buffers.find((b) => b.shape.length > 0)?.shape ?? [];
  const size = pageShapeSize(shape);
  for (const b of buffers) {
    if (b.shape.length > 0 && b.shape.join() !== shape.join()) {
      throw new RangeError(
        `${fn}: the dimensions [${b.shape.join(', ')}] and [${shape.join(', ')}] differ`
      );
    }
  }
  let result = true;
  for (let k = 0; k + 1 < buffers.length; k++) {
    const a = buffers[k];
    const b = buffers[k + 1];
    const d = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      const x = a.data[a.shape.length === 0 ? 0 : i];
      const y = b.data[b.shape.length === 0 ? 0 : i];
      // Equal infinities differ by zero.
      d[i] = x === y ? 0 : sign * (x - y);
    }
    result = inCone(fn, shape, d, cone, strict) && result;
  }
  return result;
}

/**
 * Whether `x ≻ y` (Wolfram `VectorGreater[{x, y}, κ]`): `x - y` is in the interior of the cone. For
 * the default cone, every component of `x` is greater than that of `y`.
 *
 * @param values - The vectors (or arrays) to compare. For more than two, each pair of neighbours
 *   must be in order. A number stands for a constant array.
 * @param cone - The cone. Default `'NonNegativeCone'`.
 * @throws RangeError when there are fewer than two vectors or the dimensions do not fit.
 * @example
 * VectorGreater([[2, 3], [1, 1]]) // true
 */
export function VectorGreater(
  values: readonly (PageArrayInput | Float64Array | number)[],
  cone: OrderingCone = 'NonNegativeCone'
): boolean {
  return chain('VectorGreater', values, cone, 1, true);
}

/**
 * Whether `x ≽ y` (Wolfram `VectorGreaterEqual[{x, y}, κ]`): `x - y` is in the cone.
 *
 * @param values - The vectors (or arrays) to compare; see {@link VectorGreater}.
 * @param cone - The cone. Default `'NonNegativeCone'`.
 * @throws RangeError when there are fewer than two vectors or the dimensions do not fit.
 * @example
 * VectorGreaterEqual([[5, 5], [3, 4]], 'NonNegativeCone') // true
 */
export function VectorGreaterEqual(
  values: readonly (PageArrayInput | Float64Array | number)[],
  cone: OrderingCone = 'NonNegativeCone'
): boolean {
  return chain('VectorGreaterEqual', values, cone, 1, false);
}

/**
 * Whether `x ≺ y` (Wolfram `VectorLess[{x, y}, κ]`): `y - x` is in the interior of the cone.
 *
 * @param values - The vectors (or arrays) to compare; see {@link VectorGreater}.
 * @param cone - The cone. Default `'NonNegativeCone'`.
 * @throws RangeError when there are fewer than two vectors or the dimensions do not fit.
 */
export function VectorLess(
  values: readonly (PageArrayInput | Float64Array | number)[],
  cone: OrderingCone = 'NonNegativeCone'
): boolean {
  return chain('VectorLess', values, cone, -1, true);
}

/**
 * Whether `x ≼ y` (Wolfram `VectorLessEqual[{x, y}, κ]`): `y - x` is in the cone.
 *
 * @param values - The vectors (or arrays) to compare; see {@link VectorGreater}.
 * @param cone - The cone. Default `'NonNegativeCone'`.
 * @throws RangeError when there are fewer than two vectors or the dimensions do not fit.
 */
export function VectorLessEqual(
  values: readonly (PageArrayInput | Float64Array | number)[],
  cone: OrderingCone = 'NonNegativeCone'
): boolean {
  return chain('VectorLessEqual', values, cone, -1, false);
}
