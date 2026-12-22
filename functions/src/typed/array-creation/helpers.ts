/**
 * Internal shared validation, shape inspection, and container-unwrapping helpers
 * for the array creation and grid builders (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';

/** Recursive nested plain JS array whose leaf elements have type `T`. */
export type NestedValues<T> = T | NestedValues<T>[];

/** Numeric TypedArray views accepted as array-like inputs. */
export type NumericTypedArray =
  | Float64Array
  | Float32Array
  | Int32Array
  | Uint32Array
  | Int16Array
  | Uint16Array
  | Int8Array
  | Uint8Array
  | Uint8ClampedArray;

/** Structural interface for MathTS `DenseMatrix` / `SparseMatrix` / bridge matrices. */
export interface ArrayConvertibleMatrix {
  /** Convert the matrix contents to nested plain JS arrays. */
  toArray(): unknown;
  /** Optional dimension metadata (bridge `size()` method or native `MatrixDimensions` getter). */
  readonly size?: unknown;
  /** Optional dimension vector `[rows, cols, ...]` on native `DenseMatrix` / `SparseMatrix`. */
  readonly shape?: readonly number[];
}

/** Structural interface for MathTS `Tensor` instances. */
export interface NestedConvertibleTensor {
  /** Dimension extents of the tensor. */
  readonly shape: readonly number[];
  /** Convert the tensor contents to nested plain JS arrays. */
  toNested(): unknown;
}

/** Input accepted by array-like creation and coercion functions. */
export type ArrayCreationInput =
  | number
  | boolean
  | string
  | bigint
  | NumericTypedArray
  | ArrayConvertibleMatrix
  | NestedConvertibleTensor
  | readonly unknown[];

/** Return true when `value` is a numeric TypedArray (excluding BigInt views and DataView). */
export function isNumericTypedArray(value: unknown): value is NumericTypedArray {
  return (
    value instanceof Float64Array ||
    value instanceof Float32Array ||
    value instanceof Int32Array ||
    value instanceof Uint32Array ||
    value instanceof Int16Array ||
    value instanceof Uint16Array ||
    value instanceof Int8Array ||
    value instanceof Uint8Array ||
    value instanceof Uint8ClampedArray
  );
}

/** Return true when `value` is a matrix-like object exposing `toArray()`. */
export function isMatrixInput(value: unknown): value is ArrayConvertibleMatrix {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return 'toArray' in value && typeof value.toArray === 'function';
}

/** Return true when `value` is a tensor-like object exposing `shape` and `toNested()`. */
export function isTensorInput(value: unknown): value is NestedConvertibleTensor {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return (
    'toNested' in value &&
    typeof value.toNested === 'function' &&
    'shape' in value &&
    Array.isArray(value.shape)
  );
}

/** Return true when `value` is a plain options object (not null, array, typed array, matrix, or tensor). */
export function isOptionsRecord(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !ArrayBuffer.isView(value) &&
    !isMatrixInput(value) &&
    !isTensorInput(value)
  );
}

/** Validate that `value` is a primitive number. */
export function assertNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number`);
  }
  return value;
}

/** Validate that `value` is a finite primitive number. */
export function assertFiniteNumber(fn: string, name: string, value: unknown): number {
  const num = assertNumber(fn, name, value);
  if (!Number.isFinite(num)) {
    throw new RangeError(`${fn}: ${name} must be a finite number`);
  }
  return num;
}

/** Validate that `value` is a finite integer. */
export function assertInt(fn: string, name: string, value: unknown): number {
  const num = assertNumber(fn, name, value);
  if (!Number.isInteger(num)) {
    throw new RangeError(`${fn}: ${name} must be an integer`);
  }
  return num;
}

/** Validate that `value` is a non-negative safe integer. */
export function assertNonNegInt(fn: string, name: string, value: unknown): number {
  const num = assertNumber(fn, name, value);
  if (!Number.isInteger(num) || num < 0) {
    throw new RangeError(`${fn}: ${name} must be a non-negative integer`);
  }
  return num;
}

/** Validate an optional boolean option field. */
export function assertOptionalBoolean(
  fn: string,
  name: string,
  value: unknown,
  fallback: boolean
): boolean {
  if (value === undefined) return fallback;
  if (typeof value !== 'boolean') {
    throw new TypeError(`${fn}: option ${name} must be a boolean`);
  }
  return value;
}

/** Validate an optional options object. */
export function assertOptionalOptions(
  fn: string,
  options: unknown
): Record<string, unknown> | undefined {
  if (options === undefined) return undefined;
  if (!isOptionsRecord(options)) {
    throw new TypeError(`${fn}: options must be a plain object`);
  }
  return options;
}

/** Validate a shape specification (`number` or sequence of non-negative integers) and enforce `assertAllocSize`. */
export function assertShape(fn: string, shape: unknown): number[] {
  let dims: number[];
  if (typeof shape === 'number') {
    dims = [assertNonNegInt(fn, 'shape', shape)];
  } else if (Array.isArray(shape)) {
    dims = new Array<number>(shape.length);
    for (let i = 0; i < shape.length; i++) {
      dims[i] = assertNonNegInt(fn, `shape[${i}]`, shape[i]);
    }
  } else if (isNumericTypedArray(shape)) {
    dims = new Array<number>(shape.length);
    for (let i = 0; i < shape.length; i++) {
      dims[i] = assertNonNegInt(fn, `shape[${i}]`, shape[i]);
    }
  } else {
    throw new TypeError(
      `${fn}: shape must be a non-negative integer or an array of non-negative integers`
    );
  }
  assertAllocSize(fn, dims);
  return dims;
}

/** Convert a numeric TypedArray into a plain JS `number[]`. */
export function typedArrayToArray(view: NumericTypedArray): number[] {
  const out = new Array<number>(view.length);
  for (let i = 0; i < view.length; i++) {
    out[i] = view[i];
  }
  return out;
}

/** Return true if a nested value contains only plain JS arrays and scalar leaves (no inner TypedArray/Matrix/Tensor). */
export function isAlreadyPlainNested(value: unknown): boolean {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      if (!isAlreadyPlainNested(value[i])) return false;
    }
    return true;
  }
  return !isNumericTypedArray(value) && !isMatrixInput(value) && !isTensorInput(value);
}

/** Deep-copy a plain nested value; leaves are returned as-is. */
export function deepCopyPlain(value: unknown): unknown {
  if (Array.isArray(value)) {
    const out = new Array<unknown>(value.length);
    for (let i = 0; i < value.length; i++) {
      out[i] = deepCopyPlain(value[i]);
    }
    return out;
  }
  return value;
}

/** Recursively unwrap Matrix, Tensor, and TypedArray containers into plain JS arrays. */
export function unwrapToPlain(value: unknown, forceCopy: boolean): unknown {
  if (isMatrixInput(value)) {
    return unwrapToPlain(value.toArray(), forceCopy);
  }
  if (isTensorInput(value)) {
    return unwrapToPlain(value.toNested(), forceCopy);
  }
  if (isNumericTypedArray(value)) {
    return typedArrayToArray(value);
  }
  if (Array.isArray(value)) {
    if (!forceCopy && isAlreadyPlainNested(value)) {
      return value;
    }
    const out = new Array<unknown>(value.length);
    for (let i = 0; i < value.length; i++) {
      out[i] = unwrapToPlain(value[i], forceCopy);
    }
    return out;
  }
  return value;
}

/** Check whether two dimension arrays are elementwise equal. */
export function shapesEqual(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

/** Infer the rectangular shape of a plain nested array; throws `RangeError` if ragged. */
export function inferPlainShape(fn: string, value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  if (value.length === 0) return [0];
  const firstShape = inferPlainShape(fn, value[0]);
  for (let i = 1; i < value.length; i++) {
    const subShape = inferPlainShape(fn, value[i]);
    if (!shapesEqual(firstShape, subShape)) {
      throw new RangeError(`${fn}: input array must be rectangular (non-ragged)`);
    }
  }
  return [value.length, ...firstShape];
}

/** Infer the rectangular shape of an array, matrix, tensor, TypedArray, or scalar. */
export function inferRectangularShape(fn: string, value: unknown): number[] {
  if (value === null || value === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  if (isTensorInput(value)) {
    const dims: number[] = [];
    for (let i = 0; i < value.shape.length; i++) {
      dims.push(assertNonNegInt(fn, `shape[${i}]`, value.shape[i]));
    }
    return dims;
  }
  if (isMatrixInput(value)) {
    if (typeof value.size === 'function') {
      const sz: unknown = Reflect.apply(value.size, value, []);
      if (Array.isArray(sz)) {
        return sz.map((d, i) => assertNonNegInt(fn, `size[${i}]`, d));
      }
    }
    if (Array.isArray(value.shape)) {
      return value.shape.map((d, i) => assertNonNegInt(fn, `shape[${i}]`, d));
    }
    return inferPlainShape(fn, unwrapToPlain(value.toArray(), false));
  }
  if (isNumericTypedArray(value)) {
    return [value.length];
  }
  if (Array.isArray(value)) {
    return inferPlainShape(fn, unwrapToPlain(value, false));
  }
  return [];
}

/** Flatten any scalar, TypedArray, Matrix, Tensor, or nested array in row-major order. */
export function flattenValues(value: unknown, out: unknown[] = []): unknown[] {
  if (isMatrixInput(value)) {
    return flattenValues(value.toArray(), out);
  }
  if (isTensorInput(value)) {
    return flattenValues(value.toNested(), out);
  }
  if (isNumericTypedArray(value)) {
    for (let i = 0; i < value.length; i++) {
      out.push(value[i]);
    }
    return out;
  }
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) {
      flattenValues(value[i], out);
    }
    return out;
  }
  out.push(value);
  return out;
}

/** Flatten an array-like input into `number[]`, throwing `TypeError` on any non-number leaf. */
export function flattenNumbers(fn: string, value: unknown): number[] {
  if (value === null || value === undefined) {
    throw new TypeError(`${fn}: input must not be null or undefined`);
  }
  const raw = flattenValues(value);
  const nums = new Array<number>(raw.length);
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (typeof item !== 'number') {
      throw new TypeError(`${fn}: expected numeric elements`);
    }
    nums[i] = item;
  }
  return nums;
}

/** Build a nested array of `shape` filled with `fillValue`. */
export function fillNested<T>(shape: readonly number[], fillValue: T): NestedValues<T> {
  if (shape.length === 0) return fillValue;
  const len = shape[0];
  if (shape.length === 1) {
    const row = new Array<T>(len);
    row.fill(fillValue);
    return row;
  }
  const rest = shape.slice(1);
  const out = new Array<NestedValues<T>>(len);
  for (let i = 0; i < len; i++) {
    out[i] = fillNested(rest, fillValue);
  }
  return out;
}

/** Build a nested array of `shape` by invoking `fn(...coords)` at every coordinate. */
export function buildFromCoords<T>(
  shape: readonly number[],
  fn: (...coords: number[]) => T
): NestedValues<T> {
  if (shape.length === 0) {
    return fn();
  }
  const coords = new Array<number>(shape.length).fill(0);
  const build = (depth: number): NestedValues<T>[] => {
    const len = shape[depth];
    const out = new Array<NestedValues<T>>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        coords[depth] = i;
        out[i] = fn(...coords);
      }
      return out;
    }
    for (let i = 0; i < len; i++) {
      coords[depth] = i;
      out[i] = build(depth + 1);
    }
    return out;
  };
  return build(0);
}
