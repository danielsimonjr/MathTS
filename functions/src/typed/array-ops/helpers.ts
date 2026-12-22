/**
 * Internal shared N-D unwrapping, NumPy broadcasting, axis normalization, truthiness,
 * and scalar comparison helpers for elementwise array operations and predicates (`#1608`).
 */
import {
  BigNumber,
  Complex,
  Fraction,
  isBigNumber,
  isComplex,
  isFraction,
  rowMajorStrides,
} from '@danielsimonjr/mathts-core';
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertInt,
  assertNonNegInt,
  assertOptionalBoolean,
  inferRectangularShape,
  isMatrixInput,
  isNumericTypedArray,
  isOptionsRecord as isBaseOptionsRecord,
  isTensorInput,
  shapesEqual,
  unwrapToPlain,
  type ArrayConvertibleMatrix,
  type NestedConvertibleTensor,
  type NestedValues,
  type NumericTypedArray,
} from '../array-creation/helpers.js';

export {
  assertInt,
  assertNonNegInt,
  assertOptionalBoolean,
  inferRectangularShape,
  isMatrixInput,
  isNumericTypedArray,
  isTensorInput,
  rowMajorStrides,
  shapesEqual,
  unwrapToPlain,
  type ArrayConvertibleMatrix,
  type NestedConvertibleTensor,
  type NestedValues,
  type NumericTypedArray,
};

/** TypedArray views including 64-bit BigInt views accepted by byte-level utilities. */
export type AnyNumericTypedArray = NumericTypedArray | BigInt64Array | BigUint64Array;

/** Scalar value accepted by general array predicates, selection, and comparison functions. */
export type ArrayOpsScalar = number | boolean | string | bigint | Complex | BigNumber | Fraction;

/** General container or scalar accepted by `#1608` array operations. */
export type ArrayOpsInput =
  | ArrayOpsScalar
  | AnyNumericTypedArray
  | ArrayConvertibleMatrix
  | NestedConvertibleTensor
  | readonly unknown[];

/** Flat row-major representation of a scalar or rectangular N-D array-like value. */
export interface FlatNdArray<T = unknown> {
  /** Dimension extents (`[]` for 0-D scalars). */
  readonly shape: number[];
  /** Row-major flat elements (length equals `arrayShapeSize(shape)`). */
  readonly data: T[];
}

/** Return true when `value` is a numeric TypedArray (including `BigInt64Array`/`BigUint64Array`). */
export function isAnyNumericTypedArray(value: unknown): value is AnyNumericTypedArray {
  return (
    isNumericTypedArray(value) || value instanceof BigInt64Array || value instanceof BigUint64Array
  );
}

/** Return true when `value` is a MathTS rich scalar (`Complex`, `BigNumber`, or `Fraction`). */
export function isRichScalar(value: unknown): value is Complex | BigNumber | Fraction {
  return isComplex(value) || isBigNumber(value) || isFraction(value);
}

/** Return true when `value` is a plain options object (excludes Complex, BigNumber, and Fraction). */
export function isPlainOptionsRecord(value: unknown): value is Record<string, unknown> {
  return isBaseOptionsRecord(value) && !isRichScalar(value);
}

/** Validate an optional options object, rejecting non-plain objects and rich scalars. */
export function assertOptionalPlainOptions(
  fn: string,
  options: unknown
): Record<string, unknown> | undefined {
  if (options === undefined) return undefined;
  if (!isPlainOptionsRecord(options)) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  return options;
}

/** Return true when `value` is an array-like container (array, TypedArray, matrix, or tensor). */
export function isArrayContainer(value: unknown): boolean {
  return (
    Array.isArray(value) ||
    isAnyNumericTypedArray(value) ||
    isMatrixInput(value) ||
    isTensorInput(value)
  );
}

/** Compute the total number of elements for a shape (`1` for `[]`, `0` if any extent is `0`). */
export function arrayShapeSize(shape: readonly number[]): number {
  let total = 1;
  for (let i = 0; i < shape.length; i++) {
    total *= shape[i];
  }
  return total;
}

/**
 * Compute NumPy right-aligned broadcasted shape across one or more shapes.
 *
 * @throws RangeError if shapes are not broadcast-compatible or exceed allocation limits.
 */
export function broadcastArrayOpsShapes(
  fn: string,
  shapes: readonly (readonly number[])[]
): number[] {
  let maxRank = 0;
  for (let i = 0; i < shapes.length; i++) {
    if (shapes[i].length > maxRank) maxRank = shapes[i].length;
  }
  const result = new Array<number>(maxRank).fill(1);
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    const offset = maxRank - s.length;
    for (let d = 0; d < s.length; d++) {
      const dim = s[d];
      const cur = result[offset + d];
      if (cur === 1) {
        result[offset + d] = dim;
      } else if (dim !== 1 && dim !== cur) {
        throw new RangeError(
          `${fn}: operands could not be broadcast together with shapes ${shapes.map((sh) => `(${sh.join(',')})`).join(' ')}`
        );
      }
    }
  }
  assertAllocSize(fn, result);
  return result;
}

/**
 * Compute row-major strides for reading `srcShape` broadcast to `targetShape`.
 * Prepended dimensions and dimensions of size `1` receive stride `0`.
 */
export function broadcastStrides(
  srcShape: readonly number[],
  targetShape: readonly number[]
): number[] {
  const srcStrides = rowMajorStrides(srcShape);
  const outRank = targetShape.length;
  const offset = outRank - srcShape.length;
  const strides = new Array<number>(outRank).fill(0);
  for (let d = 0; d < srcShape.length; d++) {
    strides[offset + d] = srcShape[d] === 1 ? 0 : srcStrides[d];
  }
  return strides;
}

/** Flatten plain nested value into `out` following exact `shape` (validates no raggedness). */
function collectFlatFromPlain(
  value: unknown,
  shape: readonly number[],
  depth: number,
  out: unknown[]
): void {
  if (depth === shape.length) {
    out.push(value);
    return;
  }
  const len = shape[depth];
  const arr = value as readonly unknown[];
  if (len === 0) return;
  for (let i = 0; i < len; i++) {
    collectFlatFromPlain(arr[i], shape, depth + 1, out);
  }
}

/**
 * Unwrap any scalar, plain nested array, TypedArray, Matrix, or Tensor into a validated
 * rectangular `{ shape, data }` representation.
 *
 * Rejects `null`, `undefined`, and ragged nested arrays.
 */
export function toFlatNd(fn: string, value: unknown): FlatNdArray<unknown> {
  if (value === null || value === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  if (value instanceof BigInt64Array || value instanceof BigUint64Array) {
    const data = new Array<bigint>(value.length);
    for (let i = 0; i < value.length; i++) {
      data[i] = value[i];
    }
    return { shape: [value.length], data };
  }
  const shape = inferRectangularShape(fn, value);
  if (shape.length === 0) {
    return { shape, data: [value] };
  }
  if (isNumericTypedArray(value)) {
    const data = new Array<number>(value.length);
    for (let i = 0; i < value.length; i++) {
      data[i] = value[i];
    }
    return { shape, data };
  }
  const plain = unwrapToPlain(value, false);
  const total = arrayShapeSize(shape);
  if (total === 0) {
    return { shape, data: [] };
  }
  const data: unknown[] = [];
  collectFlatFromPlain(plain, shape, 0, data);
  return { shape, data };
}

/**
 * Validate that every leaf in a flat array is a real `number` (not `boolean`, `string`,
 * `Complex`, or object) and return a typed `number[]`.
 */
export function assertFlatRealNumbers(fn: string, flat: readonly unknown[]): number[] {
  const out = new Array<number>(flat.length);
  for (let i = 0; i < flat.length; i++) {
    const v = flat[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: expected real numeric elements, got ${describeValueType(v)}`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Validate that every leaf is a real `number` or `Complex` and return the flat array.
 */
export function assertFlatNumericOrComplex(
  fn: string,
  flat: readonly unknown[]
): (number | Complex)[] {
  const out = new Array<number | Complex>(flat.length);
  for (let i = 0; i < flat.length; i++) {
    const v = flat[i];
    if (typeof v !== 'number' && !isComplex(v)) {
      throw new TypeError(
        `${fn}: expected real or Complex numeric elements, got ${describeValueType(v)}`
      );
    }
    out[i] = v;
  }
  return out;
}

/** Return a human-readable type name for diagnostics. */
export function describeValueType(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'Array';
  if (isComplex(value)) return 'Complex';
  if (isBigNumber(value)) return 'BigNumber';
  if (isFraction(value)) return 'Fraction';
  return typeof value;
}

/**
 * Reconstruct a nested JS array (or 0-D scalar when `shape.length === 0`) from row-major flat data.
 * Preserves empty inner dimensions (e.g., shape `[2, 0]` produces `[[], []]`).
 */
export function reshapeFlat<T>(shape: readonly number[], flat: readonly T[]): NestedValues<T> {
  if (shape.length === 0) {
    return flat[0];
  }
  let cursor = 0;
  const build = (depth: number): NestedValues<T>[] => {
    const len = shape[depth];
    const out = new Array<NestedValues<T>>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        out[i] = flat[cursor++];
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

/**
 * Execute an elementwise operation over `n` flat operands broadcast to a shared target shape.
 * Calls `kernel(indices)` for each row-major output element where `indices[k]` is the flat
 * index into operand `k`.
 */
export function broadcastMap<T>(
  fn: string,
  operands: readonly FlatNdArray<unknown>[],
  kernel: (indices: readonly number[]) => T
): NestedValues<T> {
  const targetShape = broadcastArrayOpsShapes(
    fn,
    operands.map((op) => op.shape)
  );
  const total = arrayShapeSize(targetShape);
  if (targetShape.length === 0) {
    const zeros = new Array<number>(operands.length).fill(0);
    return kernel(zeros);
  }
  if (total === 0) {
    return reshapeFlat<T>(targetShape, []);
  }
  const k = operands.length;
  const strides = operands.map((op) => broadcastStrides(op.shape, targetShape));
  const coords = new Array<number>(targetShape.length).fill(0);
  const indices = new Array<number>(k).fill(0);
  const out = new Array<T>(total);
  const rank = targetShape.length;

  for (let flatIdx = 0; flatIdx < total; flatIdx++) {
    for (let j = 0; j < k; j++) {
      let off = 0;
      const st = strides[j];
      for (let d = 0; d < rank; d++) {
        off += coords[d] * st[d];
      }
      indices[j] = off;
    }
    out[flatIdx] = kernel(indices);

    // Increment multi-index in row-major order.
    for (let d = rank - 1; d >= 0; d--) {
      coords[d]++;
      if (coords[d] < targetShape[d]) break;
      coords[d] = 0;
    }
  }
  return reshapeFlat(targetShape, out);
}

/**
 * Normalize an `axis` specification (`undefined`, `null`, integer, or integer array)
 * against array rank `ndim`. Returns sorted unique non-negative axis indices.
 *
 * @throws TypeError if `axis` is not an integer or array of integers.
 * @throws RangeError if any axis is out of bounds `[-ndim, ndim - 1]` or duplicated.
 */
export function normalizeArrayAxes(
  fn: string,
  ndim: number,
  axis: number | readonly number[] | null | undefined
): number[] {
  if (axis === undefined || axis === null) {
    const allAxes = new Array<number>(ndim);
    for (let i = 0; i < ndim; i++) allAxes[i] = i;
    return allAxes;
  }
  const rawList: unknown[] =
    typeof axis === 'number' ? [axis] : Array.isArray(axis) ? [...axis] : [];
  if (typeof axis !== 'number' && !Array.isArray(axis)) {
    throw new TypeError(`${fn}: axis must be an integer, an array of integers, or null`);
  }
  const seen = new Set<number>();
  for (let i = 0; i < rawList.length; i++) {
    const a = assertInt(fn, 'axis', rawList[i]);
    const norm = a < 0 ? a + ndim : a;
    if (norm < 0 || norm >= ndim) {
      throw new RangeError(`${fn}: axis ${a} is out of bounds for array of dimension ${ndim}`);
    }
    if (seen.has(norm)) {
      throw new RangeError(`${fn}: duplicate value in axis`);
    }
    seen.add(norm);
  }
  return [...seen].sort((a, b) => a - b);
}

/**
 * NumPy/MATLAB truthiness for array elements:
 * - `boolean`: value itself
 * - `number`: `v !== 0` (note: `NaN` is truthy in NumPy `np.all`/`np.any`/`np.nonzero`)
 * - `bigint`: `v !== 0n`
 * - `string`: `v.length > 0`
 * - `Complex`: `v.re !== 0 || v.im !== 0`
 * - `BigNumber`: `!v.isZero()`
 * - `Fraction`: `v.numerator !== 0n`
 * - `null` / `undefined`: `false`
 * - otherwise: `Boolean(v)`
 */
export function isTruthyElement(value: unknown): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'bigint') return value !== 0n;
  if (typeof value === 'string') return value.length > 0;
  if (value === null || value === undefined) return false;
  if (isComplex(value)) return value.re !== 0 || value.im !== 0;
  if (isBigNumber(value)) return !value.isZero();
  if (isFraction(value)) return value.numerator !== 0n;
  return Boolean(value);
}

/** Return true if a scalar `number` or `Complex` is NaN (in NumPy, complex is NaN if either part is NaN). */
export function isScalarNanValue(value: unknown): boolean {
  if (typeof value === 'number') return Number.isNaN(value);
  if (isComplex(value)) return Number.isNaN(value.re) || Number.isNaN(value.im);
  if (isBigNumber(value)) return value.isNaN();
  return false;
}

/**
 * Test exact element equality for `arrayEqual` / `arrayEquiv` / `isequaln`.
 * Handles `number`, `Complex`, `BigNumber`, `Fraction`, `bigint`, `boolean`, `string`.
 */
export function exactElementEqual(a: unknown, b: unknown, equalNan: boolean): boolean {
  if (equalNan && isScalarNanValue(a) && isScalarNanValue(b)) {
    return true;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return a === b;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a === b;
  }
  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a === b;
  }
  if (isComplex(a) || isComplex(b)) {
    const aRe = isComplex(a) ? a.re : typeof a === 'number' ? a : NaN;
    const aIm = isComplex(a) ? a.im : typeof a === 'number' ? 0 : NaN;
    const bRe = isComplex(b) ? b.re : typeof b === 'number' ? b : NaN;
    const bIm = isComplex(b) ? b.im : typeof b === 'number' ? 0 : NaN;
    if ((typeof a !== 'number' && !isComplex(a)) || (typeof b !== 'number' && !isComplex(b))) {
      return false;
    }
    return aRe === bRe && aIm === bIm;
  }
  if (isBigNumber(a) && isBigNumber(b)) {
    if (a.isNaN() || b.isNaN()) return equalNan && a.isNaN() && b.isNaN();
    return BigNumber.compare(a, b) === 0;
  }
  if (isFraction(a) && isFraction(b)) {
    return Fraction.compare(a, b) === 0;
  }
  // Cross-type numeric comparisons matching NumPy (e.g., 1 === true is false in strict TS,
  // wait: in NumPy 1 == True is True, bigint 1n == 1 is True; keep number/bigint/Fraction/BigNumber exact)
  if (
    (typeof a === 'number' || typeof a === 'bigint' || isBigNumber(a) || isFraction(a)) &&
    (typeof b === 'number' || typeof b === 'bigint' || isBigNumber(b) || isFraction(b))
  ) {
    if (isScalarNanValue(a) || isScalarNanValue(b)) return false;
    return compareOrderedNumeric('exactElementEqual', a, b) === 0;
  }
  return a === b;
}

/**
 * Exact real numeric comparison returning `-1`, `0`, `1`, or `NaN` when either operand is `NaN`.
 * Supports `number`, `bigint`, `BigNumber`, and `Fraction` without precision loss on same-type exact operands.
 *
 * @throws TypeError if either operand is not a real ordered numeric type.
 */
export function compareOrderedNumeric(fn: string, a: unknown, b: unknown): number {
  const valid = (v: unknown): boolean =>
    typeof v === 'number' || typeof v === 'bigint' || isBigNumber(v) || isFraction(v);
  if (!valid(a) || !valid(b)) {
    throw new TypeError(
      `${fn}: expected real numeric values (number, bigint, BigNumber, or Fraction), got ${describeValueType(a)} and ${describeValueType(b)}`
    );
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (isFraction(a) && isFraction(b)) {
    return Fraction.compare(a, b);
  }
  if (isBigNumber(a) && isBigNumber(b)) {
    if (a.isNaN() || b.isNaN()) return NaN;
    return BigNumber.compare(a, b);
  }
  // Mixed exact / float comparisons
  if (isScalarNanValue(a) || isScalarNanValue(b)) return NaN;
  if (typeof a === 'number' && !Number.isFinite(a)) {
    if (typeof b === 'number' && b === a) return 0;
    if (isBigNumber(b) && !b.isFinite()) {
      const bSign = b.isNegative() ? -Infinity : Infinity;
      return a < bSign ? -1 : a > bSign ? 1 : 0;
    }
    return a < 0 ? -1 : 1;
  }
  if (typeof b === 'number' && !Number.isFinite(b)) {
    if (isBigNumber(a) && !a.isFinite()) {
      const aSign = a.isNegative() ? -Infinity : Infinity;
      return aSign < b ? -1 : aSign > b ? 1 : 0;
    }
    return b < 0 ? 1 : -1;
  }
  if (isBigNumber(a) && !a.isFinite()) {
    return a.isNegative() ? -1 : 1;
  }
  if (isBigNumber(b) && !b.isFinite()) {
    return b.isNegative() ? 1 : -1;
  }
  const toDecimal = (v: unknown): BigNumber => {
    if (isBigNumber(v)) return v;
    if (typeof v === 'bigint') return new BigNumber(v.toString());
    if (typeof v === 'number') return new BigNumber(v);
    const f = v as Fraction;
    return new BigNumber(f.numerator.toString()).div(new BigNumber(f.denominator.toString()));
  };
  if (isFraction(a) && typeof b === 'bigint') {
    const lhs = a.numerator;
    const rhs = b * a.denominator;
    return lhs < rhs ? -1 : lhs > rhs ? 1 : 0;
  }
  if (typeof a === 'bigint' && isFraction(b)) {
    const lhs = a * b.denominator;
    const rhs = b.numerator;
    return lhs < rhs ? -1 : lhs > rhs ? 1 : 0;
  }
  return BigNumber.compare(toDecimal(a), toDecimal(b));
}
