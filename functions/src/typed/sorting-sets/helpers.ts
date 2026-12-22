/**
 * Shared validation, shape manipulation, total-order comparison, and axis-lane
 * helpers for sorting, searching, unique, membership, and set operations (`#1610`).
 */
import {
  BigNumber,
  Fraction,
  isBigNumber,
  isComplex,
  isFraction,
  isUnit,
} from '@danielsimonjr/mathts-core';
import { assertAllocSize } from '../../shared/limits.js';
import { argsortF64Dispatch } from '../../wasm/sort/wasm-bridge.js';
import { compareNatural } from '../relational.js';
import {
  assertInt,
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  deepCopyPlain,
  inferPlainShape,
  isMatrixInput,
  isNumericTypedArray,
  isOptionsRecord,
  isTensorInput,
  shapesEqual,
  unwrapToPlain,
  type ArrayConvertibleMatrix,
  type ArrayCreationInput,
  type NestedConvertibleTensor,
  type NestedValues,
  type NumericTypedArray,
} from '../array-creation/helpers.js';

export {
  assertInt,
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
  deepCopyPlain,
  inferPlainShape,
  isMatrixInput,
  isNumericTypedArray,
  isOptionsRecord,
  isTensorInput,
  shapesEqual,
  unwrapToPlain,
  type ArrayConvertibleMatrix,
  type ArrayCreationInput,
  type NestedConvertibleTensor,
  type NestedValues,
  type NumericTypedArray,
};

/** Input collection accepted by sorting, searching, partitioning, and set functions. */
export type SortableInput =
  readonly unknown[] | NumericTypedArray | ArrayConvertibleMatrix | NestedConvertibleTensor;

/** Input accepting either a collection or a MathTS scalar value. */
export type SortableOrScalarInput =
  SortableInput | number | string | boolean | bigint | BigNumber | Fraction | object;

/** Unwrapped rectangular array with its inferred dimension vector. */
export interface UnwrappedArray {
  /** Plain nested JS array (never null/undefined). */
  readonly plain: unknown[];
  /** Dimension vector of the rectangular array. */
  readonly shape: number[];
}

/** Unwrapped 2-D rectangular matrix representation. */
export interface Unwrapped2D {
  /** Plain 2-D array of rows. */
  readonly rows: unknown[][];
  /** Row count. */
  readonly nrows: number;
  /** Column count. */
  readonly ncols: number;
}

/** Return true when `value` is an array, numeric TypedArray, Matrix, or Tensor. */
export function isArrayLikeInput(value: unknown): value is SortableInput {
  return (
    Array.isArray(value) ||
    isNumericTypedArray(value) ||
    isMatrixInput(value) ||
    isTensorInput(value)
  );
}

/** Return true when `value` is a recognized MathTS scalar value. */
export function isMathScalar(value: unknown): boolean {
  const t = typeof value;
  if (t === 'number' || t === 'string' || t === 'boolean' || t === 'bigint') return true;
  if (t === 'object' && value !== null) {
    return isBigNumber(value) || isFraction(value) || isComplex(value) || isUnit(value);
  }
  return false;
}

/** Validate that `value` is a non-null array-like collection and unwrap it with rectangular shape checks. */
export function assertArrayLike(fn: string, name: string, value: unknown): UnwrappedArray {
  if (!isArrayLikeInput(value)) {
    throw new TypeError(`${fn}: ${name} must be an array, TypedArray, Matrix, or Tensor`);
  }
  const unwrapped = unwrapToPlain(value, false);
  if (!Array.isArray(unwrapped)) {
    throw new TypeError(`${fn}: ${name} must unwrap to an array`);
  }
  const shape = inferPlainShape(fn, unwrapped);
  assertAllocSize(fn, shape);
  return { plain: unwrapped, shape };
}

/** Validate that `value` is a 1-D array-like collection and return its plain element array. */
export function assert1DArrayLike(fn: string, name: string, value: unknown): unknown[] {
  const { plain, shape } = assertArrayLike(fn, name, value);
  if (shape.length !== 1) {
    throw new RangeError(`${fn}: ${name} must be 1-dimensional, got ${shape.length}-D`);
  }
  return plain;
}

/** Validate that `value` is a 2-D rectangular matrix (allowing empty `[]` as 0x0). */
export function assert2DArrayLike(fn: string, name: string, value: unknown): Unwrapped2D {
  const { plain, shape } = assertArrayLike(fn, name, value);
  if (shape.length === 1 && shape[0] === 0) {
    return { rows: [], nrows: 0, ncols: 0 };
  }
  if (shape.length !== 2) {
    throw new RangeError(`${fn}: ${name} must be a 2-dimensional matrix, got ${shape.length}-D`);
  }
  const nrows = shape[0];
  const ncols = shape[1];
  const rows: unknown[][] = new Array<unknown[]>(nrows);
  for (let i = 0; i < nrows; i++) {
    const r = plain[i];
    if (!Array.isArray(r)) {
      throw new RangeError(`${fn}: ${name} must be a 2-dimensional matrix`);
    }
    rows[i] = r;
  }
  return { rows, nrows, ncols };
}

/** Unwrap a scalar or array-like input into `{ plain, shape }`, rejecting invalid types with `TypeError`. */
export function unwrapCollectionOrScalar(
  fn: string,
  name: string,
  value: unknown
): { readonly plain: unknown; readonly shape: number[] } {
  if (isArrayLikeInput(value)) {
    return assertArrayLike(fn, name, value);
  }
  if (isMathScalar(value)) {
    return { plain: value, shape: [] };
  }
  throw new TypeError(
    `${fn}: ${name} must be an array, TypedArray, Matrix, Tensor, or scalar value`
  );
}

/** Validate and normalize an axis index against `ndim`. */
export function normalizeSortAxis(fn: string, axis: unknown, ndim: number): number {
  const raw = assertInt(fn, 'axis', axis);
  const norm = raw < 0 ? raw + ndim : raw;
  if (norm < 0 || norm >= ndim) {
    throw new RangeError(`${fn}: axis ${raw} is out of bounds for array of dimension ${ndim}`);
  }
  return norm;
}

/** Return true when `value` is a `number` or `BigNumber` representing NaN. */
export function isValueNaN(value: unknown): boolean {
  if (typeof value === 'number') return Number.isNaN(value);
  if (isBigNumber(value)) return value.isNaN();
  return false;
}

/**
 * Total-order comparator across numbers, strings, bigints, booleans, BigNumbers,
 * Fractions, and mixed MathTS types.
 *
 * - Primitive numbers: `-0` and `+0` compare equal (`0`); NaNs compare equal (`0`)
 *   to each other and sort last when `nanLast` is `true` (first when `false`).
 * - Strings: lexicographic (UTF-16 code unit order), matching NumPy and MATLAB.
 * - BigNumber / Fraction: exact value comparison with no tolerance.
 * - Mixed types: delegates to `compareNatural`.
 */
export function compareValues(a: unknown, b: unknown, nanLast = true): number {
  if (typeof a === 'number' && typeof b === 'number') {
    if (a < b) return -1;
    if (a > b) return 1;
    if (a === b) return 0;
    const aNaN = Number.isNaN(a);
    const bNaN = Number.isNaN(b);
    if (aNaN && bNaN) return 0;
    if (aNaN) return nanLast ? 1 : -1;
    return nanLast ? -1 : 1;
  }

  if (typeof a === 'string' && typeof b === 'string') {
    return a < b ? -1 : a > b ? 1 : 0;
  }

  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a < b ? -1 : a > b ? 1 : 0;
  }

  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b ? 0 : a ? 1 : -1;
  }

  if (isBigNumber(a) && isBigNumber(b)) {
    const aNaN = a.isNaN();
    const bNaN = b.isNaN();
    if (aNaN && bNaN) return 0;
    if (aNaN) return nanLast ? 1 : -1;
    if (bNaN) return nanLast ? -1 : 1;
    return BigNumber.compare(a, b);
  }

  if (isFraction(a) && isFraction(b)) {
    return Fraction.compare(a, b);
  }

  const aNaN = isValueNaN(a);
  const bNaN = isValueNaN(b);
  if (aNaN || bNaN) {
    if (aNaN && bNaN) return 0;
    if (aNaN) return nanLast ? 1 : -1;
    return nanLast ? -1 : 1;
  }

  const res: unknown = compareNatural(a, b);
  return typeof res === 'number' ? res : Number(res);
}

/**
 * Exact equality check for set/unique/membership operations.
 *
 * When `equalNan` is `true`, two NaN values compare equal; when `false`, NaN
 * never equals any value (including another NaN). `-0` and `+0` are equal.
 */
export function valuesEqual(a: unknown, b: unknown, equalNan: boolean): boolean {
  const aNaN = isValueNaN(a);
  const bNaN = isValueNaN(b);
  if (aNaN || bNaN) {
    return equalNan && aNaN && bNaN;
  }
  if (typeof a === 'number' && typeof b === 'number') return a === b;
  if (typeof a === 'string' && typeof b === 'string') return a === b;
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b;
  if (typeof a === 'bigint' && typeof b === 'bigint') return a === b;
  if (isBigNumber(a) && isBigNumber(b)) return BigNumber.compare(a, b) === 0;
  if (isFraction(a) && isFraction(b)) return Fraction.compare(a, b) === 0;
  if (typeof a !== typeof b) {
    // Mixed numeric types (e.g., number vs BigNumber) compare via compareNatural.
    return compareValues(a, b, true) === 0;
  }
  return compareValues(a, b, true) === 0;
}

/** Recursive lexicographic comparison of nested rectangular subarrays. */
export function compareSubarrays(a: unknown, b: unknown, nanLast = true): number {
  if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const c = compareSubarrays(a[i], b[i], nanLast);
      if (c !== 0) return c;
    }
    return a.length - b.length;
  }
  return compareValues(a, b, nanLast);
}

/** Recursive exact equality test for nested rectangular subarrays. */
export function subarraysEqual(a: unknown, b: unknown, equalNan: boolean): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!subarraysEqual(a[i], b[i], equalNan)) return false;
    }
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;
  return valuesEqual(a, b, equalNan);
}

/** Return true if a scalar or nested array contains any NaN element. */
export function subarrayHasNaN(value: unknown): boolean {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (subarrayHasNaN(value[i])) return true;
    }
    return false;
  }
  return isValueNaN(value);
}

/** Flatten a plain nested rectangular value into a 1-D row-major array of length `prod(shape)`. */
export function flattenRowMajor(plain: unknown, shape: readonly number[]): unknown[] {
  if (shape.length === 0) return [plain];
  let total = 1;
  for (let i = 0; i < shape.length; i++) total *= shape[i];
  const out: unknown[] = new Array<unknown>(total);
  if (total === 0) return out;
  let pos = 0;
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      out[pos++] = node;
      return;
    }
    if (Array.isArray(node)) {
      const len = shape[depth];
      for (let i = 0; i < len; i++) {
        walk(node[i], depth + 1);
      }
    }
  };
  walk(plain, 0);
  return out;
}

/** Reshape a flat row-major array into a nested plain JS array with exact dimension vector `shape`. */
export function reshapeFromFlat<T>(flat: readonly T[], shape: readonly number[]): NestedValues<T> {
  if (shape.length === 0) {
    return flat[0];
  }
  let pos = 0;
  const build = (depth: number): NestedValues<T>[] => {
    const len = shape[depth];
    const out = new Array<NestedValues<T>>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        out[i] = flat[pos++];
      }
      return out;
    }
    for (let i = 0; i < len; i++) {
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}

/** Apply a lane-to-lane transform along `axis` of a rectangular array, preserving its shape. */
export function transformAlongAxis<T>(
  plain: unknown[],
  shape: readonly number[],
  axis: number,
  fn: (lane: unknown[]) => T[]
): NestedValues<T> {
  if (shape.length === 1) {
    return fn(plain);
  }
  const flat = flattenRowMajor(plain, shape);
  const total = flat.length;
  const outFlat = new Array<T>(total);
  if (total === 0) {
    return reshapeFromFlat(outFlat, shape);
  }

  let outer = 1;
  for (let d = 0; d < axis; d++) outer *= shape[d];
  const axisLen = shape[axis];
  let inner = 1;
  for (let d = axis + 1; d < shape.length; d++) inner *= shape[d];

  const lane = new Array<unknown>(axisLen);
  for (let o = 0; o < outer; o++) {
    const base = o * axisLen * inner;
    for (let i = 0; i < inner; i++) {
      for (let k = 0; k < axisLen; k++) {
        lane[k] = flat[base + k * inner + i];
      }
      const res = fn(lane);
      for (let k = 0; k < axisLen; k++) {
        outFlat[base + k * inner + i] = res[k];
      }
    }
  }
  return reshapeFromFlat(outFlat, shape);
}

/** Extract the `shape[axis]` subarrays along `axis` (each of shape with `axis` removed). */
export function extractAxisSubarrays(
  plain: unknown[],
  shape: readonly number[],
  axis: number
): unknown[] {
  const axisLen = shape[axis];
  if (axis === 0) {
    const out = new Array<unknown>(axisLen);
    for (let k = 0; k < axisLen; k++) out[k] = plain[k];
    return out;
  }
  const flat = flattenRowMajor(plain, shape);
  const subShape = [...shape.slice(0, axis), ...shape.slice(axis + 1)];
  let outer = 1;
  for (let d = 0; d < axis; d++) outer *= shape[d];
  let inner = 1;
  for (let d = axis + 1; d < shape.length; d++) inner *= shape[d];
  const subTotal = outer * inner;

  const subs = new Array<unknown>(axisLen);
  for (let k = 0; k < axisLen; k++) {
    const subFlat = new Array<unknown>(subTotal);
    let p = 0;
    for (let o = 0; o < outer; o++) {
      const base = (o * axisLen + k) * inner;
      for (let i = 0; i < inner; i++) {
        subFlat[p++] = flat[base + i];
      }
    }
    subs[k] = reshapeFromFlat(subFlat, subShape);
  }
  return subs;
}

/** Reassemble selected subarrays back along `axis` into a rectangular nested array. */
export function reassembleAlongAxis(
  subarrays: readonly unknown[],
  originalShape: readonly number[],
  axis: number
): unknown[] {
  const newShape = [
    ...originalShape.slice(0, axis),
    subarrays.length,
    ...originalShape.slice(axis + 1),
  ];
  if (axis === 0) {
    return subarrays.map((s) => deepCopyPlain(s));
  }
  const subShape = [...originalShape.slice(0, axis), ...originalShape.slice(axis + 1)];
  let outer = 1;
  for (let d = 0; d < axis; d++) outer *= originalShape[d];
  const newAxisLen = subarrays.length;
  let inner = 1;
  for (let d = axis + 1; d < originalShape.length; d++) inner *= originalShape[d];

  const outFlat = new Array<unknown>(outer * newAxisLen * inner);
  for (let k = 0; k < newAxisLen; k++) {
    const subFlat = flattenRowMajor(subarrays[k], subShape);
    let p = 0;
    for (let o = 0; o < outer; o++) {
      const base = (o * newAxisLen + k) * inner;
      for (let i = 0; i < inner; i++) {
        outFlat[base + i] = subFlat[p++];
      }
    }
  }
  const reshaped = reshapeFromFlat(outFlat, newShape);
  return Array.isArray(reshaped) ? reshaped : [reshaped];
}

/** Convert a plain 1-D lane into a `Float64Array` if every element is a primitive `number`, else `null`. */
export function tryExtractFloat64(lane: readonly unknown[]): Float64Array | null {
  const n = lane.length;
  for (let i = 0; i < n; i++) {
    if (typeof lane[i] !== 'number') return null;
  }
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const v = lane[i];
    if (typeof v === 'number') out[i] = v;
  }
  return out;
}

/**
 * Stable argsort permutation of a 1-D lane.
 *
 * Uses `argsortF64Dispatch` as the fast path for ascending NaN-last numeric lanes.
 * Equal elements always preserve their original input order.
 */
export function stableArgsortLane(
  lane: readonly unknown[],
  descending = false,
  nanLast = true
): number[] {
  const n = lane.length;
  if (n === 0) return [];
  if (n === 1) return [0];

  if (!descending && nanLast) {
    const f64 = tryExtractFloat64(lane);
    if (f64 !== null) {
      const idx = argsortF64Dispatch(f64);
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) out[i] = idx[i];
      return out;
    }
  }

  const indices = new Array<number>(n);
  for (let i = 0; i < n; i++) indices[i] = i;

  indices.sort((i, j) => {
    const a = lane[i];
    const b = lane[j];
    const aNaN = isValueNaN(a);
    const bNaN = isValueNaN(b);
    if (aNaN || bNaN) {
      if (aNaN && bNaN) return 0;
      if (aNaN) return nanLast ? 1 : -1;
      return nanLast ? -1 : 1;
    }
    const c = compareValues(a, b, true);
    return descending ? -c : c;
  });
  return indices;
}

/** Validate that every leaf in `flat` is a primitive `number`, returning `number[]`. */
export function assertAllNumericFlat(fn: string, name: string, flat: readonly unknown[]): number[] {
  const out = new Array<number>(flat.length);
  for (let i = 0; i < flat.length; i++) {
    const v = flat[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${name} must contain only numeric values`);
    }
    out[i] = v;
  }
  return out;
}

/** Validate a tolerance argument (`number >= 0`, finite). */
export function assertTolerance(fn: string, tol: unknown, defaultTol: number): number {
  if (tol === undefined) return defaultTol;
  if (typeof tol !== 'number') {
    throw new TypeError(`${fn}: tolerance must be a number`);
  }
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`${fn}: tolerance must be a finite non-negative number`);
  }
  return tol;
}

/** Return true when two numbers match within absolute tolerance `absTol` (Inf matches same-sign Inf, NaN never matches). */
export function scalarWithinTol(a: number, b: number, absTol: number): boolean {
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  if (a === b) return true;
  if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
  return Math.abs(a - b) <= absTol;
}

/** Return true when two numeric rows match elementwise within per-column tolerances `absTols`. */
export function rowWithinTol(
  a: readonly number[],
  b: readonly number[],
  absTols: readonly number[]
): boolean {
  for (let j = 0; j < a.length; j++) {
    if (!scalarWithinTol(a[j], b[j], absTols[j])) return false;
  }
  return true;
}

/** Compute the maximum finite absolute value across one or more numeric arrays (0 if none finite). */
export function maxFiniteAbs(...arrays: readonly (readonly number[])[]): number {
  let m = 0;
  for (let a = 0; a < arrays.length; a++) {
    const arr = arrays[a];
    for (let i = 0; i < arr.length; i++) {
      const v = arr[i];
      if (Number.isFinite(v)) {
        const av = Math.abs(v);
        if (av > m) m = av;
      }
    }
  }
  return m;
}
