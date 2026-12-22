/**
 * Wolfram Language list primitives, structural tokens, `Reap`/`Sow` collectors,
 * head/length inspection, and typed `NumericArray` containers (`#1613`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertNonNegInt,
  flattenValues,
  inferRectangularShape,
  isMatrixInput,
  isNumericTypedArray,
  isTensorInput,
  type NestedValues,
} from '../array-creation/helpers.js';

/** Frozen sentinel token representing Wolfram `Nothing` (elided inside {@link list}). */
export interface NothingToken {
  /** Discriminant tag identifying the `Nothing` sentinel. */
  readonly kind: 'Nothing';
}

/**
 * Sentinel value representing Wolfram `Nothing`.
 *
 * When passed to {@link list} or returned from a replacement rule in `sequenceReplace`,
 * `nothing` is automatically removed from the resulting list.
 */
export const nothing: NothingToken = /* #__PURE__ */ Object.freeze({ kind: 'Nothing' as const });

/**
 * Return `true` when `value` is the {@link nothing} sentinel token.
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is {@link nothing}.
 */
export function isNothing(value: unknown): value is NothingToken {
  return (
    value === nothing ||
    (typeof value === 'object' &&
      value !== null &&
      'kind' in value &&
      value.kind === 'Nothing' &&
      Object.keys(value).length === 1)
  );
}

/** Frozen wrapper representing Wolfram `Splice[{e1, e2, ...}]`. */
export interface SpliceValue<T = unknown> {
  /** Discriminant tag identifying a `Splice` wrapper. */
  readonly kind: 'Splice';
  /** Elements to splice inline into an enclosing list. */
  readonly items: readonly T[];
}

/**
 * Wrap a list of elements to be spliced inline into an enclosing {@link list}
 * or `sequenceReplace` result, matching Wolfram `Splice[{e1, e2, ...}]`.
 *
 * @param items - Array of elements to splice.
 * @returns Frozen {@link SpliceValue} wrapper.
 * @throws TypeError if `items` is not an array.
 */
export function splice<T>(items: readonly T[]): SpliceValue<T> {
  if (!Array.isArray(items)) {
    throw new TypeError('splice: items must be an array');
  }
  return Object.freeze({
    kind: 'Splice' as const,
    items: Object.freeze(items.slice()),
  });
}

/**
 * Return `true` when `value` is a {@link SpliceValue} created by {@link splice}.
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is a `SpliceValue`.
 */
export function isSplice(value: unknown): value is SpliceValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    value.kind === 'Splice' &&
    'items' in value &&
    Array.isArray(value.items)
  );
}

/** Frozen upper-bound count specification representing Wolfram `UpTo[n]`. */
export interface UpToSpec {
  /** Discriminant tag identifying an `UpTo` specification. */
  readonly kind: 'UpTo';
  /** Maximum number of elements (non-negative integer or `Infinity`). */
  readonly count: number;
}

/**
 * Create a bounded length specification representing Wolfram `UpTo[n]`.
 *
 * Honored by `partition`, `takeDrop`, `takeList`, `subsequences`, `blockMap`,
 * `positionLargest`, and `positionSmallest` to accept up to `n` available
 * elements without throwing when fewer than `n` elements exist.
 *
 * @param count - Maximum element count (non-negative integer or `Infinity`).
 * @returns Frozen {@link UpToSpec} object.
 * @throws TypeError if `count` is not a number.
 * @throws RangeError if `count` is negative, `NaN`, or a non-integer finite number.
 */
export function upTo(count: number): UpToSpec {
  if (typeof count !== 'number') {
    throw new TypeError('upTo: count must be a number');
  }
  if (count === Number.POSITIVE_INFINITY) {
    return Object.freeze({ kind: 'UpTo' as const, count });
  }
  const n = assertNonNegInt('upTo', 'count', count);
  return Object.freeze({ kind: 'UpTo' as const, count: n });
}

/**
 * Return `true` when `value` is an {@link UpToSpec} created by {@link upTo}.
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is an `UpToSpec`.
 */
export function isUpTo(value: unknown): value is UpToSpec {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    value.kind === 'UpTo' &&
    'count' in value &&
    typeof value.count === 'number'
  );
}

/** Frozen broadcasting wrapper representing Wolfram `Threaded[value]` / `Threaded[value, level]`. */
export interface ThreadedValue<T = unknown> {
  /** Discriminant tag identifying a `Threaded` wrapper. */
  readonly kind: 'Threaded';
  /** Inner array or scalar value to thread at the deepest levels. */
  readonly value: T;
  /** Optional explicit level offset (`undefined` threads at deepest matching levels). */
  readonly level?: number;
}

/**
 * Wrap a value to thread automatically at the deepest levels of nested arrays
 * when used with `thread`, `mapThread`, or `elementwise`, matching Wolfram `Threaded`.
 *
 * @param value - Array or scalar value to broadcast.
 * @param level - Optional integer level specification (positive or negative).
 * @returns Frozen {@link ThreadedValue} wrapper.
 * @throws TypeError if `level` is provided and is not a number.
 * @throws RangeError if `level` is provided and is not a finite non-zero integer.
 */
export function threaded<T>(value: T, level?: number): ThreadedValue<T> {
  if (level !== undefined) {
    if (typeof level !== 'number') {
      throw new TypeError('threaded: level must be a number');
    }
    if (!Number.isInteger(level) || level === 0) {
      throw new RangeError('threaded: level must be a non-zero integer');
    }
    return Object.freeze({ kind: 'Threaded' as const, value, level });
  }
  return Object.freeze({ kind: 'Threaded' as const, value });
}

/**
 * Return `true` when `value` is a {@link ThreadedValue} created by {@link threaded}.
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is a `ThreadedValue`.
 */
export function isThreaded(value: unknown): value is ThreadedValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    value.kind === 'Threaded' &&
    'value' in value
  );
}

/**
 * Construct a plain JavaScript array from `items`, automatically eliding any
 * {@link nothing} sentinels and expanding any {@link splice} wrappers inline,
 * matching Wolfram `List[e1, e2, ...]`.
 *
 * @param items - Elements, {@link nothing} tokens, or {@link splice} wrappers.
 * @returns Constructed array with `nothing` removed and `splice` expanded.
 */
export function list<T = unknown>(...items: readonly (T | NothingToken | SpliceValue<T>)[]): T[] {
  const out: T[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (isNothing(item)) {
      continue;
    }
    if (isSplice(item)) {
      for (let j = 0; j < item.items.length; j++) {
        const sub = item.items[j];
        if (!isNothing(sub)) {
          out.push(sub);
        }
      }
      continue;
    }
    out.push(item);
  }
  return out;
}

/** Canonical Wolfram numeric array element type names supported by {@link numericArray}. */
export type NumericArrayCanonicalType =
  | 'Integer8'
  | 'UnsignedInteger8'
  | 'Integer16'
  | 'UnsignedInteger16'
  | 'Integer32'
  | 'UnsignedInteger32'
  | 'Integer64'
  | 'UnsignedInteger64'
  | 'Real32'
  | 'Real64';

/** Accepted type aliases for {@link numericArray} (Wolfram names and short NumPy-style names). */
export type NumericArrayType =
  | NumericArrayCanonicalType
  | 'int8'
  | 'uint8'
  | 'int16'
  | 'uint16'
  | 'int32'
  | 'uint32'
  | 'int64'
  | 'uint64'
  | 'float32'
  | 'float64';

/** Conversion method for {@link numericArray}, matching Wolfram's 3rd argument. */
export type NumericArrayMethod = 'Check' | 'ClipAndCoerce' | 'ClipAndRound' | 'Coerce';

/** Backing TypedArray buffer held by a {@link NumericArrayObject}. */
export type NumericArrayBuffer =
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Int32Array
  | Uint32Array
  | BigInt64Array
  | BigUint64Array
  | Float32Array
  | Float64Array;

/** Packed typed numeric array container returned by {@link numericArray}. */
export interface NumericArrayObject {
  /** Discriminant tag identifying a `NumericArrayObject`. */
  readonly kind: 'NumericArray';
  /** Canonical Wolfram element type name. */
  readonly type: NumericArrayCanonicalType;
  /** Rectangular shape of the array. */
  readonly shape: readonly number[];
  /** Packed row-major TypedArray storage. */
  readonly data: NumericArrayBuffer;
  /** Reconstruct a plain nested JS array matching {@link shape}. */
  toArray(): NestedValues<number | bigint>;
}

/**
 * Return `true` when `value` is a {@link NumericArrayObject} created by {@link numericArray}.
 *
 * @param value - Value to inspect.
 * @returns `true` if `value` is a `NumericArrayObject`.
 */
export function isNumericArray(value: unknown): value is NumericArrayObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    value.kind === 'NumericArray' &&
    'type' in value &&
    'shape' in value &&
    'data' in value &&
    Array.isArray(value.shape) &&
    ArrayBuffer.isView(value.data)
  );
}

const NUMERIC_TYPE_MAP: Readonly<Record<NumericArrayType, NumericArrayCanonicalType>> = {
  Integer8: 'Integer8',
  int8: 'Integer8',
  UnsignedInteger8: 'UnsignedInteger8',
  uint8: 'UnsignedInteger8',
  Integer16: 'Integer16',
  int16: 'Integer16',
  UnsignedInteger16: 'UnsignedInteger16',
  uint16: 'UnsignedInteger16',
  Integer32: 'Integer32',
  int32: 'Integer32',
  UnsignedInteger32: 'UnsignedInteger32',
  uint32: 'UnsignedInteger32',
  Integer64: 'Integer64',
  int64: 'Integer64',
  UnsignedInteger64: 'UnsignedInteger64',
  uint64: 'UnsignedInteger64',
  Real32: 'Real32',
  float32: 'Real32',
  Real64: 'Real64',
  float64: 'Real64',
};

const INT_RANGES: Readonly<Record<string, readonly [number, number]>> = {
  Integer8: [-128, 127],
  UnsignedInteger8: [0, 255],
  Integer16: [-32768, 32767],
  UnsignedInteger16: [0, 65535],
  Integer32: [-2147483648, 2147483647],
  UnsignedInteger32: [0, 4294967295],
};

const INT64_MIN = -(1n << 63n);
const INT64_MAX = (1n << 63n) - 1n;
const UINT64_MAX = (1n << 64n) - 1n;

/** Convert one numeric leaf into a bounded JS integer according to `method`. */
function coerceIntNumber(
  raw: unknown,
  min: number,
  max: number,
  method: NumericArrayMethod,
  canonical: NumericArrayCanonicalType
): number {
  let num: number;
  if (typeof raw === 'bigint') {
    num = Number(raw);
    if (method === 'Check' && (raw < BigInt(min) || raw > BigInt(max))) {
      throw new RangeError(`numericArray: value ${raw} out of range for ${canonical}`);
    }
  } else if (typeof raw === 'number') {
    num = raw;
  } else {
    throw new TypeError(`numericArray: expected numeric or bigint elements for ${canonical}`);
  }

  if (Number.isNaN(num)) {
    throw new RangeError(`numericArray: cannot convert NaN to ${canonical}`);
  }
  if (method === 'Check') {
    if (!Number.isInteger(num) || num < min || num > max) {
      throw new RangeError(`numericArray: value ${num} is not a valid ${canonical}`);
    }
    return num;
  }
  if (method === 'Coerce') {
    if (!Number.isFinite(num)) {
      throw new RangeError(`numericArray: cannot coerce non-finite value to ${canonical}`);
    }
    return Math.trunc(num);
  }
  if (!Number.isFinite(num)) {
    return num > 0 ? max : min;
  }
  const rounded = method === 'ClipAndRound' ? Math.round(num) : Math.trunc(num);
  return Math.max(min, Math.min(max, rounded));
}

/** Convert one numeric leaf into a 64-bit `bigint` according to `method`. */
function coerceBigInt64(
  raw: unknown,
  min: bigint,
  max: bigint,
  method: NumericArrayMethod,
  canonical: NumericArrayCanonicalType
): bigint {
  let bi: bigint;
  if (typeof raw === 'bigint') {
    bi = raw;
  } else if (typeof raw === 'number') {
    if (Number.isNaN(raw)) {
      throw new RangeError(`numericArray: cannot convert NaN to ${canonical}`);
    }
    if (!Number.isFinite(raw)) {
      if (method === 'ClipAndCoerce' || method === 'ClipAndRound') {
        return raw > 0 ? max : min;
      }
      throw new RangeError(`numericArray: cannot convert non-finite value to ${canonical}`);
    }
    if (method === 'Check' && !Number.isInteger(raw)) {
      throw new RangeError(`numericArray: value ${raw} is not an integer for ${canonical}`);
    }
    const v = method === 'ClipAndRound' ? Math.round(raw) : Math.trunc(raw);
    bi = BigInt(v);
  } else {
    throw new TypeError(`numericArray: expected numeric or bigint elements for ${canonical}`);
  }

  if (method === 'Check') {
    if (bi < min || bi > max) {
      throw new RangeError(`numericArray: value ${bi} out of range for ${canonical}`);
    }
    return bi;
  }
  if (method === 'Coerce') {
    return bi;
  }
  return bi < min ? min : bi > max ? max : bi;
}

/** Rebuild a nested array of `shape` from a flat `NumericArrayBuffer`. */
function rebuildNestedBuffer(
  data: NumericArrayBuffer,
  shape: readonly number[]
): NestedValues<number | bigint> {
  if (shape.length === 0) {
    return data[0];
  }
  let offset = 0;
  const build = (dim: number): NestedValues<number | bigint>[] => {
    const len = shape[dim];
    const out = new Array<NestedValues<number | bigint>>(len);
    if (dim === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        out[i] = data[offset++];
      }
      return out;
    }
    for (let i = 0; i < len; i++) {
      out[i] = build(dim + 1);
    }
    return out;
  };
  return build(0);
}

/**
 * Create a packed typed numeric array container matching Wolfram `NumericArray[array, type, method]`.
 *
 * Accepts nested JS arrays, TypedArrays, existing `NumericArrayObject` values,
 * MathTS matrices, and tensors, validating rectangular shape and allocation limits.
 *
 * @param input - Array-like rectangular numeric input.
 * @param type - Element type (`'Real64'` default; accepts Wolfram names and short aliases).
 * @param method - Conversion mode (`'Check'` default, `'ClipAndCoerce'`, `'ClipAndRound'`, `'Coerce'`).
 * @returns Frozen {@link NumericArrayObject} containing canonical type, shape, TypedArray buffer, and `toArray()`.
 * @throws TypeError if `input`, `type`, or `method` has an invalid type.
 * @throws RangeError if `input` is ragged, exceeds allocation limits, or fails range/integer checks.
 */
export function numericArray(
  input: unknown,
  type: NumericArrayType = 'Real64',
  method: NumericArrayMethod = 'Check'
): NumericArrayObject {
  if (typeof type !== 'string' || !Object.hasOwn(NUMERIC_TYPE_MAP, type)) {
    throw new TypeError(`numericArray: unsupported numeric type "${String(type)}"`);
  }
  if (
    method !== 'Check' &&
    method !== 'ClipAndCoerce' &&
    method !== 'ClipAndRound' &&
    method !== 'Coerce'
  ) {
    throw new TypeError(`numericArray: unsupported conversion method "${String(method)}"`);
  }
  if (input === null || input === undefined) {
    throw new TypeError('numericArray: input must be an array-like numeric collection');
  }
  if (
    !Array.isArray(input) &&
    !isNumericTypedArray(input) &&
    !(input instanceof BigInt64Array) &&
    !(input instanceof BigUint64Array) &&
    !isNumericArray(input) &&
    !isMatrixInput(input) &&
    !isTensorInput(input)
  ) {
    throw new TypeError('numericArray: input must be an array, TypedArray, Matrix, or Tensor');
  }

  const canonical = NUMERIC_TYPE_MAP[type];
  let shape: number[];
  let flat: unknown[];
  if (isNumericArray(input)) {
    shape = [...input.shape];
    flat = new Array<unknown>(input.data.length);
    for (let i = 0; i < input.data.length; i++) {
      flat[i] = input.data[i];
    }
  } else if (input instanceof BigInt64Array || input instanceof BigUint64Array) {
    shape = [input.length];
    flat = new Array<unknown>(input.length);
    for (let i = 0; i < input.length; i++) {
      flat[i] = input[i];
    }
  } else {
    shape = inferRectangularShape('numericArray', input);
    flat = flattenValues(input);
  }

  assertAllocSize('numericArray', shape.length > 0 ? shape : [flat.length]);

  let data: NumericArrayBuffer;
  if (canonical === 'Real64' || canonical === 'Real32') {
    const out =
      canonical === 'Real64' ? new Float64Array(flat.length) : new Float32Array(flat.length);
    for (let i = 0; i < flat.length; i++) {
      const item = flat[i];
      if (typeof item === 'number') {
        out[i] = item;
      } else if (typeof item === 'bigint') {
        out[i] = Number(item);
      } else {
        throw new TypeError(`numericArray: expected numeric elements for ${canonical}`);
      }
    }
    data = out;
  } else if (canonical === 'Integer64' || canonical === 'UnsignedInteger64') {
    const isSigned = canonical === 'Integer64';
    const min = isSigned ? INT64_MIN : 0n;
    const max = isSigned ? INT64_MAX : UINT64_MAX;
    const out = isSigned ? new BigInt64Array(flat.length) : new BigUint64Array(flat.length);
    for (let i = 0; i < flat.length; i++) {
      out[i] = coerceBigInt64(flat[i], min, max, method, canonical);
    }
    data = out;
  } else {
    const [min, max] = INT_RANGES[canonical];
    let out: Int8Array | Uint8Array | Int16Array | Uint16Array | Int32Array | Uint32Array;
    switch (canonical) {
      case 'Integer8':
        out = new Int8Array(flat.length);
        break;
      case 'UnsignedInteger8':
        out = new Uint8Array(flat.length);
        break;
      case 'Integer16':
        out = new Int16Array(flat.length);
        break;
      case 'UnsignedInteger16':
        out = new Uint16Array(flat.length);
        break;
      case 'Integer32':
        out = new Int32Array(flat.length);
        break;
      case 'UnsignedInteger32':
        out = new Uint32Array(flat.length);
        break;
    }
    for (let i = 0; i < flat.length; i++) {
      out[i] = coerceIntNumber(flat[i], min, max, method, canonical);
    }
    data = out;
  }

  const frozenShape = Object.freeze(shape);
  return Object.freeze({
    kind: 'NumericArray' as const,
    type: canonical,
    shape: frozenShape,
    data,
    toArray(): NestedValues<number | bigint> {
      return rebuildNestedBuffer(data, frozenShape);
    },
  });
}

/**
 * Return the Wolfram-style head / type tag of any value, matching Wolfram `Head[expr]`.
 *
 * Named `exprHead` to preserve MATLAB's array preview `head(a, k = 8)` (paired with `tail`).
 *
 * - Arrays -> `'List'`
 * - Integer `number` / `bigint` -> `'Integer'`, finite non-integer `number` -> `'Real'`,
 *   `±Infinity` -> `'DirectedInfinity'`, `NaN` -> `'Indeterminate'`
 * - Strings -> `'String'`, booleans -> `'Boolean'`, functions -> `'Function'`
 * - Tagged wrappers -> `'Nothing'`, `'Splice'`, `'UpTo'`, `'Threaded'`, `'NumericArray'`
 * - TypedArrays -> `'NumericArray'`, Matrices -> `'Matrix'`, Tensors -> `'Tensor'`
 * - `Complex` / `Fraction` / `BigNumber` -> `'Complex'` / `'Rational'` / `'BigNumber'`
 * - Plain objects / `Map` -> `'Association'`, `null` -> `'Null'`, `undefined` -> `'Undefined'`
 *
 * @param expr - Value to inspect.
 * @returns Symbolic head name string.
 */
export function exprHead(expr: unknown): string {
  if (expr === null) return 'Null';
  if (expr === undefined) return 'Undefined';
  if (Array.isArray(expr)) return 'List';
  if (isNothing(expr)) return 'Nothing';
  if (isSplice(expr)) return 'Splice';
  if (isUpTo(expr)) return 'UpTo';
  if (isThreaded(expr)) return 'Threaded';
  if (isNumericArray(expr)) return 'NumericArray';

  const t = typeof expr;
  if (t === 'number') {
    const n = expr as number;
    if (Number.isNaN(n)) return 'Indeterminate';
    if (!Number.isFinite(n)) return 'DirectedInfinity';
    return Number.isInteger(n) ? 'Integer' : 'Real';
  }
  if (t === 'bigint') return 'Integer';
  if (t === 'string') return 'String';
  if (t === 'boolean') return 'Boolean';
  if (t === 'function') return 'Function';
  if (t === 'symbol') return 'Symbol';

  if (
    isNumericTypedArray(expr) ||
    expr instanceof BigInt64Array ||
    expr instanceof BigUint64Array
  ) {
    return 'NumericArray';
  }
  if (isTensorInput(expr)) return 'Tensor';
  if (isMatrixInput(expr)) return 'Matrix';
  if (expr instanceof Map) return 'Association';
  if (expr instanceof Set) return 'Set';
  if (expr instanceof RegExp) return 'RegExp';
  if (expr instanceof Date) return 'DateObject';

  const obj = expr as Record<string, unknown>;
  if (obj.isComplex === true) return 'Complex';
  if (obj.isFraction === true) return 'Rational';
  if (obj.isBigNumber === true) return 'BigNumber';
  if (obj.isUnit === true) return 'Quantity';

  const proto = Object.getPrototypeOf(obj);
  if (proto === null || proto === Object.prototype) {
    return 'Association';
  }
  const ctorName = obj.constructor?.name;
  return typeof ctorName === 'string' && ctorName.length > 0 ? ctorName : 'Object';
}

/**
 * Return the top-level element count of `expr`, matching Wolfram `Length[expr]`.
 *
 * Exported publicly as `length` (leaving existing `size` and `count` unchanged).
 *
 * - Arrays, TypedArrays -> `.length`
 * - `NumericArrayObject`, `Tensor`, `Matrix` -> outermost extent `shape[0]` (`0` for 0-D)
 * - `Map`, `Set` -> `.size`
 * - Plain objects -> number of own enumerable keys
 * - Atomic primitives (`number`, `bigint`, `string`, `boolean`, `symbol`, `nothing`) -> `0`
 *
 * @param expr - Expression or collection to measure.
 * @returns Non-negative top-level element count.
 * @throws TypeError if `expr` is `null` or `undefined`.
 */
export function listLength(expr: unknown): number {
  if (expr === null || expr === undefined) {
    throw new TypeError('length: expr must not be null or undefined');
  }
  if (Array.isArray(expr)) return expr.length;
  if (
    isNumericTypedArray(expr) ||
    expr instanceof BigInt64Array ||
    expr instanceof BigUint64Array
  ) {
    return expr.length;
  }
  if (isNumericArray(expr)) {
    return expr.shape.length > 0 ? expr.shape[0] : 0;
  }
  if (isTensorInput(expr)) {
    return expr.shape.length > 0 ? expr.shape[0] : 0;
  }
  if (isMatrixInput(expr)) {
    if (Array.isArray(expr.shape)) {
      return expr.shape.length > 0 ? expr.shape[0] : 0;
    }
    if (typeof expr.size === 'function') {
      const sz: unknown = Reflect.apply(expr.size, expr, []);
      if (Array.isArray(sz)) {
        return sz.length > 0 && typeof sz[0] === 'number' ? sz[0] : 0;
      }
    }
    const arr = expr.toArray();
    return Array.isArray(arr) ? arr.length : 0;
  }
  if (expr instanceof Map || expr instanceof Set) return expr.size;
  if (isNothing(expr) || isUpTo(expr)) return 0;
  if (isSplice(expr)) return expr.items.length;
  if (isThreaded(expr)) return Array.isArray(expr.value) ? expr.value.length : 0;

  const t = typeof expr;
  if (t === 'number' || t === 'bigint' || t === 'string' || t === 'boolean' || t === 'symbol') {
    return 0;
  }
  if (t === 'function') {
    return 0;
  }
  const obj = expr as Record<string, unknown>;
  if (
    obj.isComplex === true ||
    obj.isFraction === true ||
    obj.isBigNumber === true ||
    obj.isUnit === true
  ) {
    return 0;
  }
  return Object.keys(obj).length;
}

/** Internal sentinel tag used by {@link sow} when no tag argument is supplied. */
const DEFAULT_SOW_TAG = Symbol('mathts.wolfram.defaultSowTag');

/** Re-entrant stack of active {@link reap} tag buckets. */
const reapStack: Array<Map<unknown, unknown[]>> = [];

/** Tag filter accepted by {@link reap}: predicate, array of tag filters, or exact tag value. */
export type WolframReapTagSpec = ((tag: unknown) => boolean) | readonly unknown[] | unknown;

/**
 * Emit `value` to the innermost enclosing {@link reap} scope under optional `tag`,
 * returning `value` unchanged, matching Wolfram `Sow[e]` / `Sow[e, tag]` / `Sow[e, {t1, t2}]`.
 *
 * When called outside any {@link reap} scope, `sow` is a no-op that simply returns `value`.
 *
 * @param value - Value to emit and return.
 * @param tag - Optional tag key, or array of tag keys to emit under multiple tags.
 * @returns `value` unchanged.
 */
export function sow<T>(value: T, tag?: unknown): T {
  if (reapStack.length === 0) {
    return value;
  }
  const bucketMap = reapStack[reapStack.length - 1];
  const record = (key: unknown): void => {
    const existing = bucketMap.get(key);
    if (existing !== undefined) {
      existing.push(value);
    } else {
      bucketMap.set(key, [value]);
    }
  };

  if (tag === undefined) {
    record(DEFAULT_SOW_TAG);
  } else if (Array.isArray(tag)) {
    for (let i = 0; i < tag.length; i++) {
      record(tag[i]);
    }
  } else {
    record(tag);
  }
  return value;
}

/** Collect sown tag groups matching a single tag filter. */
function collectReapGroups<R>(
  entries: readonly [unknown, unknown[]][],
  filter: unknown,
  combine?: (tag: unknown, values: unknown[]) => R
): (unknown[] | R)[] {
  const out: (unknown[] | R)[] = [];
  const isPred = typeof filter === 'function';
  for (let i = 0; i < entries.length; i++) {
    const [rawKey, values] = entries[i];
    const exposedKey = rawKey === DEFAULT_SOW_TAG ? undefined : rawKey;
    const matched =
      filter === undefined
        ? true
        : isPred
          ? Boolean((filter as (t: unknown) => unknown)(exposedKey))
          : Object.is(rawKey, filter);
    if (matched) {
      out.push(combine ? combine(exposedKey, values) : values);
    }
  }
  return out;
}

/**
 * Execute `fn` and collect values emitted via {@link sow}, returning `[result, sownGroups]`,
 * matching Wolfram `Reap[expr]`, `Reap[expr, patt]`, `Reap[expr, {p1, p2}]`, and `Reap[expr, patt, f]`.
 *
 * Scopes are strictly stack-disciplined and cleaned up in a `finally` block if `fn` throws.
 *
 * @param fn - Zero-argument callback to execute.
 * @param tagFilter - Optional tag value, predicate `(tag) => boolean`, or array of tag specs.
 * @param combine - Optional reducer `(tag, values) => R` applied to each matched tag group.
 * @returns Two-element tuple `[result, collected]`.
 * @throws TypeError if `fn` is not a function or `combine` is provided and not a function.
 */
export function reap<T>(fn: () => T): [T, unknown[][]];
export function reap<T>(fn: () => T, tagFilter: readonly unknown[]): [T, unknown[][][]];
export function reap<T>(fn: () => T, tagFilter: WolframReapTagSpec): [T, unknown[][]];
export function reap<T, R>(
  fn: () => T,
  tagFilter: readonly unknown[],
  combine: (tag: unknown, values: unknown[]) => R
): [T, R[][]];
export function reap<T, R>(
  fn: () => T,
  tagFilter: WolframReapTagSpec | undefined,
  combine: (tag: unknown, values: unknown[]) => R
): [T, R[]];
export function reap<T, R = unknown[]>(
  fn: () => T,
  tagFilter?: WolframReapTagSpec,
  combine?: (tag: unknown, values: unknown[]) => R
): [T, unknown[]] {
  if (typeof fn !== 'function') {
    throw new TypeError('reap: fn must be a function');
  }
  if (combine !== undefined && typeof combine !== 'function') {
    throw new TypeError('reap: combine must be a function');
  }

  const bucketMap = new Map<unknown, unknown[]>();
  reapStack.push(bucketMap);
  let result: T;
  try {
    result = fn();
  } finally {
    reapStack.pop();
  }

  const entries = Array.from(bucketMap.entries());
  if (Array.isArray(tagFilter)) {
    const groups = tagFilter.map((subFilter) => collectReapGroups(entries, subFilter, combine));
    return [result, groups];
  }
  const groups = collectReapGroups(entries, tagFilter, combine);
  return [result, groups];
}
