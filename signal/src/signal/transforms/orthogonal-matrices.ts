/**
 * Matrices of the discrete cosine and sine transforms and the orthonormal Hadamard transform
 * (Wolfram `FourierDCTMatrix`, `FourierDSTMatrix`, `DiscreteHadamardTransform`).
 *
 * @packageDocumentation
 */

import { assertAllocSize } from '../../shared/limits.js';
import { unwrapRealND } from '../nd-fft-core.js';
import { type FwhtOrdering, fwht } from '../transforms-extra.js';

/** The type of a discrete cosine or sine transform. */
export type TrigTransformType = 1 | 2 | 3 | 4;

function checkSize(caller: string, n: number, type: number, smallest: number): void {
  if (![1, 2, 3, 4].includes(type))
    throw new RangeError(`${caller}: the type must be 1, 2, 3 or 4`);
  if (!Number.isInteger(n) || n < smallest) {
    throw new RangeError(`${caller}: n must be an integer of at least ${smallest}, got ${n}`);
  }
  assertAllocSize(caller, [n, n]);
}

const table = (n: number, entry: (s: number, r: number) => number): number[][] =>
  Array.from({ length: n }, (_, s) => Array.from({ length: n }, (_, r) => entry(s, r)));

/**
 * `cos(pi*a/b)` for integers, exact at multiples of a quarter turn. The angle is reduced to
 * the first octant with integers, so a large product keeps full precision.
 */
function cosPi(a: number, b: number): number {
  let k = a % (2 * b);
  if (k > b) k = 2 * b - k;
  const sign = 2 * k > b ? -1 : 1;
  if (sign < 0) k = b - k;
  if (2 * k === b) return 0;
  return (
    sign * (4 * k <= b ? Math.cos((Math.PI * k) / b) : Math.sin((Math.PI * (b - 2 * k)) / (2 * b)))
  );
}

/** `sin(pi*a/b)` for integers `a >= 0`, `b > 0`. */
const sinPi = (a: number, b: number): number => {
  // sin(x) = cos(pi/2 - x) = cos(x - pi/2)
  const k = 2 * (a % (2 * b)) - b;
  return cosPi(Math.abs(k), 2 * b);
};

/**
 * The matrix of the discrete cosine transform with the scale factors of Wolfram's `FourierDCT`.
 * The product of the matrix and a column vector is the transform. Types 1 and 4 are their own
 * inverse, and types 2 and 3 are inverse to each other.
 *
 * @param n - Size (at least 2 for type 1)
 * @param type - 1 to 4 (default 2)
 *
 * @example
 * FourierDCTMatrix(2); // => [[0.707, 0.707], [0.5, -0.5]] (rounded)
 */
export function FourierDCTMatrix(n: number, type: TrigTransformType = 2): number[][] {
  checkSize('FourierDCTMatrix', n, type, type === 1 ? 2 : 1);
  if (type === 1) {
    const c = Math.sqrt(2 / (n - 1));
    return table(n, (s, r) => (r === 0 || r === n - 1 ? c / 2 : c) * cosPi(r * s, n - 1));
  }
  if (type === 2) return table(n, (s, r) => cosPi((2 * r + 1) * s, 2 * n) / Math.sqrt(n));
  if (type === 3) {
    const c = 1 / Math.sqrt(n);
    return table(n, (s, r) => (r === 0 ? c : 2 * c * cosPi(r * (2 * s + 1), 2 * n)));
  }
  const c = Math.sqrt(2 / n);
  return table(n, (s, r) => c * cosPi((2 * r + 1) * (2 * s + 1), 4 * n));
}

/**
 * The matrix of the discrete sine transform with the scale factors of Wolfram's `FourierDST`.
 * The product of the matrix and a column vector is the transform. Types 1 and 4 are their own
 * inverse, and types 2 and 3 are inverse to each other.
 *
 * @param n - Size
 * @param type - 1 to 4 (default 2)
 *
 * @example
 * FourierDSTMatrix(2); // => [[0.5, 0.5], [0.707, -0.707]] (rounded)
 */
export function FourierDSTMatrix(n: number, type: TrigTransformType = 2): number[][] {
  checkSize('FourierDSTMatrix', n, type, 1);
  if (type === 1) {
    const c = Math.sqrt(2 / (n + 1));
    return table(n, (s, r) => c * sinPi((r + 1) * (s + 1), n + 1));
  }
  if (type === 2) return table(n, (s, r) => sinPi((2 * r + 1) * (s + 1), 2 * n) / Math.sqrt(n));
  if (type === 3) {
    const c = 1 / Math.sqrt(n);
    return table(n, (s, r) =>
      r === n - 1 ? (s % 2 === 0 ? c : -c) : 2 * c * sinPi((r + 1) * (2 * s + 1), 2 * n)
    );
  }
  const c = Math.sqrt(2 / n);
  return table(n, (s, r) => c * sinPi((2 * r + 1) * (2 * s + 1), 4 * n));
}

/** Options of {@link DiscreteHadamardTransform}. */
export interface HadamardTransformOptions {
  /** Order of the basis: `'sequency'` (default), `'hadamard'` or `'dyadic'`. */
  ordering?: FwhtOrdering;
}

/**
 * The orthonormal discrete Hadamard (Walsh) transform (Wolfram `DiscreteHadamardTransform`). The
 * transform is its own inverse. A length that is not a power of 2 gets zeros at the end.
 *
 * @param data - Real vector, or a matrix for the transform of both dimensions
 * @param options - Order of the basis
 *
 * @example
 * DiscreteHadamardTransform([1, 2, 3, 4]); // => [5, -2, 0, -1]
 */
export function DiscreteHadamardTransform(
  data: readonly number[] | Float64Array,
  options?: HadamardTransformOptions
): number[];
export function DiscreteHadamardTransform(
  data: ReadonlyArray<readonly number[]>,
  options?: HadamardTransformOptions
): number[][];
export function DiscreteHadamardTransform(
  data: unknown,
  options: HadamardTransformOptions = {}
): number[] | number[][] {
  const caller = 'DiscreteHadamardTransform';
  const { shape, data: flat } = unwrapRealND(caller, data);
  const line = (v: readonly number[]): number[] => {
    const y = fwht(v, options.ordering ?? 'sequency');
    const c = Math.sqrt(y.length);
    return y.map((x) => x * c);
  };
  if (shape.length === 1) return line(Array.from(flat));
  if (shape.length !== 2) throw new RangeError(`${caller}: give a vector or a matrix`);
  const [m, n] = shape;
  const rows = Array.from({ length: m }, (_, i) =>
    line(Array.from(flat.subarray(i * n, (i + 1) * n)))
  );
  if (rows.length === 0 || rows[0].length === 0) return rows;
  const columns = rows[0].map((_, j) => line(rows.map((r) => r[j])));
  return columns[0].map((_, i) => columns.map((c) => c[i]));
}
