/**
 * NumPy 2.5.5 and MATLAB-aligned dtype system, machine limits, promotion rules,
 * casting/typecasting, integer division, and structural/value predicates for
 * `@danielsimonjr/mathts-tensor` (#1707).
 */

import { Complex, isBigNumber, isComplex, isDual, isFraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { Tensor } from './Tensor.js';
import {
  DTYPE_META,
  FINFO_TABLE,
  FLINTMAX_TABLE,
  IINFO_TABLE,
  allocTypedArray,
  canCastDtype,
  convertContiguousTypedArray,
  epsFloat16FromBits,
  epsFloat32,
  epsFloat64,
  float16BitsToFloat64,
  float64ToFloat16Bits,
  inferTypedArrayDtype,
  isBigIntDtype,
  isComplexDtype,
  isFloatDtype,
  isIntegerDtype,
  isRealFloatDtype,
  itemsizeOf,
  normalizeDtype,
  promoteManyDtypes,
  promoteTwoDtypes,
  readLogicalElement,
  writeLogicalElement,
  type CastingRule,
  type DtypeDescriptor,
  type FloatInfo,
  type IntInfo,
  type NestedTensorValue,
  type TensorDtype,
  type TensorDtypeInput,
  type TensorScalarInput,
  type TensorScalarValue,
  type TensorTypedArray,
} from './dtype-core.js';

export type {
  CastingRule,
  DtypeDescriptor,
  DtypeKind,
  FloatInfo,
  IntInfo,
  NestedTensorValue,
  TensorDtype,
  TensorDtypeAlias,
  TensorDtypeInput,
  TensorScalarInput,
  TensorScalarValue,
  TensorTypedArray,
} from './dtype-core.js';

/** Options for {@link cast}. */
export interface CastOptions {
  /**
   * When `true`, integer casts round floats to nearest (ties away from zero),
   * map `NaN` to `0`, and clamp out-of-range values to `[min, max]` (MATLAB
   * saturating integer semantics). Default `false` (NumPy truncating wrap).
   */
  readonly saturate?: boolean;
}

/** Rounding mode for MATLAB-compatible integer division {@link idivide}. */
export type IdivideRounding = 'fix' | 'floor' | 'ceil' | 'round';

/** Accepted inputs for {@link resultType}. */
export type ResultTypeInput =
  | TensorDtypeInput
  | Tensor
  | TensorTypedArray
  | Uint8ClampedArray
  | number
  | bigint
  | boolean
  | Complex;

/** Nested JavaScript array of booleans returned by {@link isinf} on plain arrays. */
export type NestedBooleanArray = boolean | NestedBooleanArray[];

/**
 * Callable dtype constructor & metadata descriptor.
 *
 * Can be passed directly wherever a {@link TensorDtypeInput} is accepted
 * (`Tensor.zeros([2, 3], float32)`, `t.astype(int32)`, `finfo(single)`,
 * `promoteTypes(int8, uint8)`), or invoked to construct/convert a {@link Tensor}
 * of that dtype (`int32([1, 2, 3])`, `float32(5)`).
 */
export interface DtypeConstructor extends DtypeDescriptor {
  /** Convert a scalar, nested array, TypedArray, or `Tensor` into a `Tensor` of this dtype. */
  (value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor;
}

/**
 * Callable complex dtype constructor & metadata descriptor.
 * Supports both single-argument conversion and `(re, im)` scalar construction.
 */
export interface ComplexDtypeConstructor extends DtypeDescriptor {
  /** Convert a value to a complex `Tensor`, or construct a rank-0 complex `Tensor` from `(re, im)`. */
  (value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor;
  (re: number, im: number): Tensor;
}

function createDtypeConstructor(canonical: TensorDtype, displayName: string): DtypeConstructor {
  const meta = DTYPE_META[canonical];
  const fn = (value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor => {
    if (value === null || value === undefined) {
      throw new TypeError(`${displayName}: expected a scalar, array, TypedArray, or Tensor`);
    }
    if (value instanceof Tensor) {
      return value.astype(canonical);
    }
    return Tensor.fromArray(value, canonical);
  };
  Object.defineProperty(fn, 'name', { value: displayName, configurable: true });
  return Object.assign(fn, {
    dtype: meta.dtype,
    bits: meta.bits,
    itemsize: meta.itemsize,
    kind: meta.kind,
  });
}

function createComplexDtypeConstructor(
  canonical: 'complex64' | 'complex128',
  displayName: string
): ComplexDtypeConstructor {
  const meta = DTYPE_META[canonical];
  function fn(value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue): Tensor;
  function fn(re: number, im: number): Tensor;
  function fn(
    value: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue,
    im?: number
  ): Tensor {
    if (im !== undefined) {
      if (typeof value !== 'number' || typeof im !== 'number') {
        throw new TypeError(`${displayName}(re, im): expected numeric real and imaginary parts`);
      }
      return Tensor.fromArray(new Complex(value, im), canonical);
    }
    if (value === null || value === undefined) {
      throw new TypeError(`${displayName}: expected a scalar, array, TypedArray, or Tensor`);
    }
    if (value instanceof Tensor) {
      return value.astype(canonical);
    }
    return Tensor.fromArray(value, canonical);
  }
  Object.defineProperty(fn, 'name', { value: displayName, configurable: true });
  return Object.assign(fn, {
    dtype: meta.dtype,
    bits: meta.bits,
    itemsize: meta.itemsize,
    kind: meta.kind,
  });
}

// ---------------------------------------------------------------------------
// Dtype constructors & descriptors (NumPy 2.5.5 + MATLAB)
// ---------------------------------------------------------------------------

/** Boolean dtype constructor & descriptor (`'bool'`, 1 byte, backed by `Uint8Array`). */
export const bool: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('bool', 'bool');

/** Signed 8-bit integer dtype constructor & descriptor (`'int8'`, `[-128, 127]`). */
export const int8: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('int8', 'int8');

/** Signed 16-bit integer dtype constructor & descriptor (`'int16'`, `[-32768, 32767]`). */
export const int16: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('int16', 'int16');

/** Signed 32-bit integer dtype constructor & descriptor (`'int32'`, `[-2^31, 2^31 - 1]`). */
export const int32: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('int32', 'int32');

/** Signed 64-bit integer dtype constructor & descriptor (`'int64'`, backed by `BigInt64Array`). */
export const int64: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('int64', 'int64');

/** Unsigned 8-bit integer dtype constructor & descriptor (`'uint8'`, `[0, 255]`). */
export const uint8: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('uint8', 'uint8');

/** Unsigned 16-bit integer dtype constructor & descriptor (`'uint16'`, `[0, 65535]`). */
export const uint16: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('uint16', 'uint16');

/** Unsigned 32-bit integer dtype constructor & descriptor (`'uint32'`, `[0, 2^32 - 1]`). */
export const uint32: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('uint32', 'uint32');

/** Unsigned 64-bit integer dtype constructor & descriptor (`'uint64'`, backed by `BigUint64Array`). */
export const uint64: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('uint64', 'uint64');

/**
 * IEEE-754 binary16 half-precision float dtype constructor & descriptor
 * (`'float16'`, 2 bytes, stored in `Uint16Array` with exact round-to-nearest-even).
 */
export const float16: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('float16', 'float16');

/** IEEE-754 binary32 single-precision float dtype constructor & descriptor (`'float32'`). */
export const float32: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('float32', 'float32');

/** IEEE-754 binary64 double-precision float dtype constructor & descriptor (`'float64'`). */
export const float64: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('float64', 'float64');

/** MATLAB single-precision alias for {@link float32} (`'float32'`). */
export const single: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('float32', 'single');

/** MATLAB double-precision alias for {@link float64} (`'float64'`). */
export const double: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('float64', 'double');

/**
 * Complex 64-bit dtype constructor & descriptor (`'complex64'`, interleaved
 * `Float32Array` of real/imaginary binary32 pairs, 8 bytes per element).
 */
export const complex64: ComplexDtypeConstructor = /*#__PURE__*/ createComplexDtypeConstructor(
  'complex64',
  'complex64'
);

/**
 * Complex 128-bit dtype constructor & descriptor (`'complex128'`, interleaved
 * `Float64Array` of real/imaginary binary64 pairs, 16 bytes per element).
 */
export const complex128: ComplexDtypeConstructor = /*#__PURE__*/ createComplexDtypeConstructor(
  'complex128',
  'complex128'
);

/**
 * Platform pointer-sized signed integer dtype (`'int64'`, matching 64-bit NumPy `np.intp`).
 */
export const intp: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('int64', 'intp');

/**
 * Platform pointer-sized unsigned integer dtype (`'uint64'`, matching 64-bit NumPy `np.uintp`).
 */
export const uintp: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor('uint64', 'uintp');

/**
 * Platform extended-precision float alias (`'float64'`).
 *
 * JavaScript exposes IEEE-754 binary64 as its widest native floating-point
 * format (matching Windows and ARM64 NumPy where `np.longdouble === np.float64`);
 * for arbitrary-precision decimal arithmetic use `BigNumber` from `@danielsimonjr/mathts-core`.
 */
export const longdouble: DtypeConstructor = /*#__PURE__*/ createDtypeConstructor(
  'float64',
  'longdouble'
);

/**
 * Platform extended-precision complex alias (`'complex128'`).
 *
 * Mapped honestly to paired IEEE-754 binary64 values because JavaScript has no
 * native 80- or 128-bit floating-point type (matching Windows and ARM64 NumPy
 * where `np.clongdouble === np.complex128`).
 */
export const clongdouble: ComplexDtypeConstructor = /*#__PURE__*/ createComplexDtypeConstructor(
  'complex128',
  'clongdouble'
);

// ---------------------------------------------------------------------------
// Promotion & casting rules (NumPy 2.5.5)
// ---------------------------------------------------------------------------

/**
 * Return the smallest canonical {@link TensorDtype} to which both `a` and `b`
 * can be safely cast (NumPy 2.5.5 `numpy.promote_types`).
 */
export function promoteTypes(a: TensorDtypeInput, b: TensorDtypeInput): TensorDtype {
  return promoteTwoDtypes(a, b);
}

/**
 * Determine whether casting from `fromDtype` (or a `Tensor`'s dtype) to
 * `toDtype` is allowed under NumPy 2.5.5 `casting` rules (default `'safe'`).
 */
export function canCast(
  fromDtype: TensorDtypeInput | Tensor,
  toDtype: TensorDtypeInput,
  casting: CastingRule = 'safe'
): boolean {
  const from = fromDtype instanceof Tensor ? fromDtype.dtype : fromDtype;
  return canCastDtype(from, toDtype, casting);
}

function inferResultTypeItem(item: ResultTypeInput): TensorDtype {
  if (item instanceof Tensor) return item.dtype;
  if (typeof item === 'number') return 'float64';
  if (typeof item === 'boolean') return 'bool';
  if (typeof item === 'bigint') return 'int64';
  if (isComplex(item)) return 'complex128';
  const ta = inferTypedArrayDtype(item);
  if (ta !== null) return ta;
  return normalizeDtype(item);
}

/**
 * Return the canonical {@link TensorDtype} resulting from applying NumPy 2.5.5
 * type promotion rules to all arguments (`numpy.result_type`).
 *
 * Accepts dtype specifiers, `Tensor`s, native TypedArrays, or JS scalars.
 * Throws `TypeError` if called with no arguments or an unrecognized value.
 */
export function resultType(...inputs: ResultTypeInput[]): TensorDtype {
  if (inputs.length === 0) {
    throw new TypeError('resultType: at least one dtype or value is required');
  }
  const dtypes: TensorDtype[] = inputs.map(inferResultTypeItem);
  return promoteManyDtypes(dtypes);
}

/**
 * Return a floating-point or complex {@link TensorDtype} common to all inputs
 * (NumPy 2.5.5 `numpy.common_type`).
 *
 * - With zero arguments, returns `'float16'`.
 * - Throws `TypeError` if any input has `'bool'` dtype.
 * - Maps all integer dtypes to `'float64'` and promotes across all arguments.
 */
export function commonType(
  ...inputs: ReadonlyArray<Tensor | TensorDtypeInput | TensorTypedArray>
): TensorDtype {
  if (inputs.length === 0) return 'float16';
  const mapped: TensorDtype[] = [];
  for (const item of inputs) {
    let dt: TensorDtype;
    if (item instanceof Tensor) {
      dt = item.dtype;
    } else {
      const ta = inferTypedArrayDtype(item);
      dt = ta !== null ? ta : normalizeDtype(item);
    }
    if (dt === 'bool') {
      throw new TypeError("commonType: cannot get common type for non-numeric 'bool' dtype");
    }
    mapped.push(isIntegerDtype(dt) ? 'float64' : dt);
  }
  return promoteManyDtypes(mapped);
}

// ---------------------------------------------------------------------------
// Floating-point & integer machine limits (NumPy 2.5.5 + MATLAB)
// ---------------------------------------------------------------------------

function resolveFloatLimitDtype(
  input: TensorDtypeInput | Tensor | undefined,
  defaultDtype: 'float64',
  fnName: string,
  allowComplex: boolean
): 'float16' | 'float32' | 'float64' {
  if (input === undefined) return defaultDtype;
  const dt = input instanceof Tensor ? input.dtype : normalizeDtype(input);
  if (isRealFloatDtype(dt)) return dt;
  if (allowComplex) {
    if (dt === 'complex64') return 'float32';
    if (dt === 'complex128') return 'float64';
  }
  throw new TypeError(`${fnName}: expected a floating-point dtype, got '${dt}'`);
}

function resolveIntLimitDtype(
  input: TensorDtypeInput | Tensor | undefined,
  defaultDtype: IntInfo['dtype'] | undefined,
  fnName: string
): IntInfo['dtype'] {
  if (input === undefined) {
    if (defaultDtype !== undefined) return defaultDtype;
    throw new TypeError(`${fnName}: expected an integer dtype`);
  }
  const dt = input instanceof Tensor ? input.dtype : normalizeDtype(input);
  if (isIntegerDtype(dt)) return dt;
  throw new TypeError(`${fnName}: expected an integer dtype, got '${dt}'`);
}

/**
 * Machine limits for floating-point types, matching NumPy 2.5.5 `numpy.finfo`.
 *
 * Accepts a floating-point or complex dtype specifier (`'float16'`, `'float32'`,
 * `'float64'`, `'single'`, `'double'`, `'longdouble'`, `'complex64'`,
 * `'complex128'`, `'clongdouble'`) or a floating/complex {@link Tensor}.
 * Throws `TypeError` for integer, boolean, or unrecognized types.
 */
export function finfo(dtype: TensorDtypeInput | Tensor): FloatInfo {
  const realDt = resolveFloatLimitDtype(dtype, 'float64', 'finfo', true);
  return FINFO_TABLE[realDt];
}

/**
 * Machine limits for integer types, matching NumPy 2.5.5 `numpy.iinfo`.
 *
 * Accepts an integer dtype specifier (`'int8'`..`'int64'`, `'uint8'`..`'uint64'`,
 * `'intp'`, `'uintp'`) or an integer {@link Tensor}. Returns `bigint` bounds for
 * 64-bit dtypes and `number` bounds for 8/16/32-bit dtypes.
 * Throws `TypeError` for floating-point, boolean, complex, or unrecognized types.
 */
export function iinfo(dtype: TensorDtypeInput | Tensor): IntInfo {
  const intDt = resolveIntLimitDtype(dtype, undefined, 'iinfo');
  return IINFO_TABLE[intDt];
}

/**
 * Spacing of floating-point numbers (MATLAB `eps`).
 *
 * - `eps()` → `2^-52` (`2.220446049250313e-16`)
 * - `eps(dtype)` → machine epsilon of the float/complex dtype (`2^-10`, `2^-23`, or `2^-52`)
 * - `eps(x: number)` → positive bit-level binary64 spacing at `|x|` (`Number.MIN_VALUE`
 *   for `|x| <= realmin`, `NaN` for `±Infinity` and `NaN`)
 * - `eps(z: Complex)` → `eps(Math.hypot(z.re, z.im))`
 * - `eps(t: Tensor)` → elementwise spacing tensor matching `t`'s float precision
 */
export function eps(): number;
export function eps(x: number | Complex | TensorDtypeInput): number;
export function eps(x: Tensor): Tensor;
export function eps(x?: number | Complex | TensorDtypeInput | Tensor): number | Tensor {
  if (x === undefined) return FINFO_TABLE.float64.eps;
  if (typeof x === 'number') return epsFloat64(x);
  if (isComplex(x)) return epsFloat64(Math.hypot(x.re, x.im));
  if (x instanceof Tensor) {
    const dt = x.dtype;
    if (!isFloatDtype(dt)) {
      throw new TypeError(`eps: expected a floating-point Tensor, got dtype '${dt}'`);
    }
    const raw = x.rawData;
    const size = x.size;
    if (dt === 'float64') {
      const src = raw as Float64Array;
      const out = new Float64Array(size);
      for (let i = 0; i < size; i++) out[i] = epsFloat64(src[i]!);
      return new Tensor([...x.shape], out, x.axisLabels);
    }
    if (dt === 'float32') {
      const src = raw as Float32Array;
      const out = new Float32Array(size);
      for (let i = 0; i < size; i++) out[i] = epsFloat32(src[i]!);
      return new Tensor([...x.shape], out, x.axisLabels, { dtype: 'float32' });
    }
    if (dt === 'float16') {
      const src = raw as Uint16Array;
      const out = new Uint16Array(size);
      for (let i = 0; i < size; i++) {
        out[i] = float64ToFloat16Bits(epsFloat16FromBits(src[i]!));
      }
      return new Tensor([...x.shape], out, x.axisLabels, { dtype: 'float16' });
    }
    if (dt === 'complex64') {
      const src = raw as Float32Array;
      const out = new Float32Array(size);
      for (let i = 0; i < size; i++) {
        out[i] = epsFloat32(Math.hypot(src[i * 2]!, src[i * 2 + 1]!));
      }
      return new Tensor([...x.shape], out, x.axisLabels, { dtype: 'float32' });
    }
    const src = raw as Float64Array;
    const out = new Float64Array(size);
    for (let i = 0; i < size; i++) {
      out[i] = epsFloat64(Math.hypot(src[i * 2]!, src[i * 2 + 1]!));
    }
    return new Tensor([...x.shape], out, x.axisLabels);
  }
  const realDt = resolveFloatLimitDtype(x, 'float64', 'eps', true);
  return FINFO_TABLE[realDt].eps;
}

/**
 * Largest finite floating-point number for `dtype` (MATLAB `realmax`).
 * Defaults to `'float64'` (`1.7976931348623157e+308`).
 */
export function realmax(dtype?: TensorDtypeInput | Tensor): number {
  const realDt = resolveFloatLimitDtype(dtype, 'float64', 'realmax', false);
  return FINFO_TABLE[realDt].max;
}

/**
 * Smallest positive normalized floating-point number for `dtype` (MATLAB `realmin`).
 * Defaults to `'float64'` (`2.2250738585072014e-308`).
 */
export function realmin(dtype?: TensorDtypeInput | Tensor): number {
  const realDt = resolveFloatLimitDtype(dtype, 'float64', 'realmin', false);
  return FINFO_TABLE[realDt].smallestNormal;
}

/**
 * Largest consecutive integer representable in floating-point `dtype` (MATLAB `flintmax`).
 * Defaults to `'float64'` (`2^53 = 9007199254740992`).
 */
export function flintmax(dtype?: TensorDtypeInput | Tensor): number {
  const realDt = resolveFloatLimitDtype(dtype, 'float64', 'flintmax', false);
  return FLINTMAX_TABLE[realDt];
}

/**
 * Largest representable value of integer type `dtype` (MATLAB `intmax`).
 * Defaults to `'int32'` (`2147483647`). Returns `bigint` for 64-bit integer dtypes.
 */
export function intmax(dtype?: TensorDtypeInput | Tensor): number | bigint {
  const intDt = resolveIntLimitDtype(dtype, 'int32', 'intmax');
  return IINFO_TABLE[intDt].max;
}

/**
 * Smallest representable value of integer type `dtype` (MATLAB `intmin`).
 * Defaults to `'int32'` (`-2147483648`). Returns `bigint` for 64-bit integer dtypes.
 */
export function intmin(dtype?: TensorDtypeInput | Tensor): number | bigint {
  const intDt = resolveIntLimitDtype(dtype, 'int32', 'intmin');
  return IINFO_TABLE[intDt].min;
}

// ---------------------------------------------------------------------------
// Casting, byte reinterpretation, and integer division (MATLAB)
// ---------------------------------------------------------------------------

function inferPrototypeDtype(proto: unknown): TensorDtype {
  if (proto instanceof Tensor) return proto.dtype;
  if (typeof proto === 'number') return 'float64';
  if (typeof proto === 'boolean') return 'bool';
  if (typeof proto === 'bigint') return 'int64';
  if (isComplex(proto)) return 'complex128';
  const ta = inferTypedArrayDtype(proto);
  if (ta !== null) return ta;
  throw new TypeError(`cast: invalid 'like' prototype of type ${typeof proto}`);
}

/**
 * Convert `x` to a different data type (MATLAB `cast`).
 *
 * Supports both `cast(x, newType, options?)` and `cast(x, 'like', prototype, options?)`.
 * Pass `{ saturate: true }` for MATLAB saturating integer rounding/clamping.
 */
export function cast(
  x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue,
  newType: TensorDtypeInput,
  options?: CastOptions
): Tensor;
export function cast(
  x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue,
  mode: 'like',
  prototype: Tensor | TensorTypedArray | Uint8ClampedArray | TensorScalarInput,
  options?: CastOptions
): Tensor;
export function cast(
  x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue,
  newTypeOrMode: TensorDtypeInput | 'like',
  prototypeOrOptions?:
    Tensor | TensorTypedArray | Uint8ClampedArray | TensorScalarInput | CastOptions,
  maybeOptions?: CastOptions
): Tensor {
  if (x === null || x === undefined) {
    throw new TypeError('cast: input must be a Tensor, array, TypedArray, or scalar');
  }
  let targetDtype: TensorDtype;
  let saturate = false;
  if (newTypeOrMode === 'like') {
    if (prototypeOrOptions === undefined) {
      throw new TypeError("cast(x, 'like', prototype): missing prototype argument");
    }
    targetDtype = inferPrototypeDtype(prototypeOrOptions);
    saturate = maybeOptions?.saturate ?? false;
  } else {
    targetDtype = normalizeDtype(newTypeOrMode);
    if (
      prototypeOrOptions !== undefined &&
      typeof prototypeOrOptions === 'object' &&
      prototypeOrOptions !== null &&
      'saturate' in prototypeOrOptions
    ) {
      saturate = Boolean(prototypeOrOptions.saturate);
    }
  }

  const srcTensor = x instanceof Tensor ? x : Tensor.fromArray(x);
  if (!saturate) {
    return srcTensor.astype(targetDtype);
  }
  const srcRaw = srcTensor.rawData;
  const outBuf = convertContiguousTypedArray(srcTensor.dtype, srcRaw, targetDtype, true);
  return new Tensor([...srcTensor.shape], outBuf, srcTensor.axisLabels, { dtype: targetDtype });
}

/**
 * Reinterpret the raw bytes of `x` as `targetDtype` without changing the
 * underlying bit pattern (MATLAB `typecast` / NumPy `ndarray.view`).
 *
 * Uses native little-endian byte order and returns an independent copy.
 * Throws `RangeError` if the input byte length is not a multiple of the target
 * dtype's `itemsize`, or `TypeError` for non-numeric / invalid inputs.
 */
export function typecast(
  x: Tensor | TensorTypedArray | number | bigint,
  targetDtype: TensorDtypeInput
): Tensor {
  const dst = normalizeDtype(targetDtype);
  let srcTensor: Tensor;
  if (x instanceof Tensor) {
    srcTensor = x;
  } else if (typeof x === 'number') {
    srcTensor = Tensor.fromArray([x], 'float64');
  } else if (typeof x === 'bigint') {
    srcTensor = Tensor.fromArray([x], 'int64');
  } else {
    const inferred = inferTypedArrayDtype(x);
    if (inferred === null) {
      throw new TypeError('typecast: input must be a Tensor, TypedArray, number, or bigint');
    }
    srcTensor = Tensor.fromArray(x, inferred);
  }

  const contig = srcTensor.contiguous();
  const srcBuf = contig.rawBuffer;
  const srcByteLen = srcBuf.byteLength;
  const dstItemSize = itemsizeOf(dst);

  if (srcByteLen % dstItemSize !== 0) {
    throw new RangeError(
      `typecast: input byte length ${srcByteLen} is not a multiple of target '${dst}' itemsize (${dstItemSize})`
    );
  }

  const outCount = srcByteLen / dstItemSize;
  const outBuf = allocTypedArray(dst, outCount);
  if (srcByteLen > 0) {
    const srcBytes = new Uint8Array(srcBuf.buffer, srcBuf.byteOffset, srcByteLen);
    const dstBytes = new Uint8Array(outBuf.buffer, outBuf.byteOffset, outBuf.byteLength);
    dstBytes.set(srcBytes);
  }

  let outShape: number[];
  if (contig.shape.length <= 1) {
    outShape = [outCount];
  } else {
    const lastDim = contig.shape[contig.shape.length - 1]!;
    const lastRowBytes = lastDim * contig.itemsize;
    if (lastRowBytes % dstItemSize === 0) {
      outShape = [...contig.shape.slice(0, -1), lastRowBytes / dstItemSize];
    } else {
      outShape = [outCount];
    }
  }
  return new Tensor(outShape, outBuf, undefined, { dtype: dst });
}

function idivideBigInt(
  a: bigint,
  b: bigint,
  opt: IdivideRounding,
  minVal: bigint,
  maxVal: bigint
): bigint {
  if (b === 0n) {
    if (a > 0n) return maxVal;
    if (a < 0n) return minVal;
    return 0n;
  }
  const q = a / b;
  const r = a % b;
  let res = q;
  if (r !== 0n) {
    const sameSign = a < 0n === b < 0n;
    if (opt === 'floor' && !sameSign) {
      res = q - 1n;
    } else if (opt === 'ceil' && sameSign) {
      res = q + 1n;
    } else if (opt === 'round') {
      const absR2 = (r < 0n ? -r : r) * 2n;
      const absB = b < 0n ? -b : b;
      if (absR2 >= absB) {
        res = sameSign ? q + 1n : q - 1n;
      }
    }
  }
  if (res < minVal) return minVal;
  if (res > maxVal) return maxVal;
  return res;
}

function toExactBigInt(v: TensorScalarValue): bigint {
  if (typeof v === 'bigint') return v;
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) {
      throw new RangeError('idivide: non-finite operand is not supported');
    }
    return BigInt(Math.trunc(v));
  }
  throw new TypeError(`idivide: expected integer operand, got ${typeof v}`);
}

/**
 * Integer division with explicit rounding mode (MATLAB `idivide`).
 *
 * Supports rounding options `'fix'` (default, toward zero), `'floor'` (toward
 * `-Infinity`), `'ceil'` (toward `+Infinity`), and `'round'` (nearest integer,
 * ties away from zero). Division by zero and signed minimum divided by `-1`
 * saturate to the target integer bounds, matching MATLAB.
 */
export function idivide(
  a: Tensor | number | bigint,
  b: Tensor | number | bigint,
  opt: IdivideRounding = 'fix'
): Tensor {
  if (opt !== 'fix' && opt !== 'floor' && opt !== 'ceil' && opt !== 'round') {
    throw new TypeError(
      `idivide: rounding option must be 'fix', 'floor', 'ceil', or 'round', got ${JSON.stringify(opt)}`
    );
  }
  const aIsTensor = a instanceof Tensor;
  const bIsTensor = b instanceof Tensor;

  let outDtype: IntInfo['dtype'];
  if (aIsTensor && bIsTensor) {
    if (!isIntegerDtype(a.dtype) || !isIntegerDtype(b.dtype)) {
      throw new TypeError(`idivide: integer tensors required, got '${a.dtype}' and '${b.dtype}'`);
    }
    const promoted = promoteTwoDtypes(a.dtype, b.dtype);
    if (!isIntegerDtype(promoted)) {
      throw new TypeError(
        `idivide: incompatible integer dtypes '${a.dtype}' and '${b.dtype}' (promote to '${promoted}')`
      );
    }
    outDtype = promoted;
  } else if (aIsTensor) {
    if (!isIntegerDtype(a.dtype)) {
      throw new TypeError(`idivide: integer tensor required, got '${a.dtype}'`);
    }
    outDtype = a.dtype;
  } else if (bIsTensor) {
    if (!isIntegerDtype(b.dtype)) {
      throw new TypeError(`idivide: integer tensor required, got '${b.dtype}'`);
    }
    outDtype = b.dtype;
  } else if (typeof a === 'bigint' || typeof b === 'bigint') {
    outDtype = 'int64';
  } else if (typeof a === 'number' && typeof b === 'number') {
    outDtype = 'int32';
  } else {
    throw new TypeError('idivide: operands must be integer Tensors, numbers, or bigints');
  }

  const aT = aIsTensor ? a : Tensor.fromArray(a, outDtype);
  const bT = bIsTensor ? b : Tensor.fromArray(b, outDtype);
  const outShape = Tensor.broadcastShape(aT.shape, bT.shape);
  const rank = outShape.length;
  const outSize = Tensor.sizeOf(outShape);

  const aRaw = aT.rawData;
  const bRaw = bT.rawData;
  const aStrides = Tensor.rowMajorStrides(aT.shape);
  const bStrides = Tensor.rowMajorStrides(bT.shape);
  const aRankOffset = rank - aT.shape.length;
  const bRankOffset = rank - bT.shape.length;
  const aEff = new Array<number>(rank).fill(0);
  const bEff = new Array<number>(rank).fill(0);
  for (let i = 0; i < rank; i++) {
    const ai = i - aRankOffset;
    if (ai >= 0 && aT.shape[ai] !== 1) aEff[i] = aStrides[ai]!;
    const bi = i - bRankOffset;
    if (bi >= 0 && bT.shape[bi] !== 1) bEff[i] = bStrides[bi]!;
  }

  const info = IINFO_TABLE[outDtype];
  const minVal = typeof info.min === 'bigint' ? info.min : BigInt(info.min);
  const maxVal = typeof info.max === 'bigint' ? info.max : BigInt(info.max);
  const out = allocTypedArray(outDtype, outSize);
  const coords = new Array<number>(rank).fill(0);

  for (let n = 0; n < outSize; n++) {
    let aFlat = 0;
    let bFlat = 0;
    for (let k = 0; k < rank; k++) {
      aFlat += coords[k]! * aEff[k]!;
      bFlat += coords[k]! * bEff[k]!;
    }
    const av = toExactBigInt(readLogicalElement(aT.dtype, aRaw, aFlat));
    const bv = toExactBigInt(readLogicalElement(bT.dtype, bRaw, bFlat));
    const q = idivideBigInt(av, bv, opt, minVal, maxVal);
    writeLogicalElement(outDtype, out, n, isBigIntDtype(outDtype) ? q : Number(q), true);
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < outShape[k]!) break;
      coords[k] = 0;
    }
  }
  return new Tensor(outShape, out, undefined, { dtype: outDtype });
}

// ---------------------------------------------------------------------------
// Predicates & structural queries (#1707 rows 1-4, 18-20, 35, 37)
// ---------------------------------------------------------------------------

function isScalarInf(v: unknown): boolean {
  if (typeof v === 'number') return !Number.isFinite(v) && !Number.isNaN(v);
  if (typeof v === 'bigint' || typeof v === 'boolean') return false;
  if (isComplex(v)) {
    return (
      (!Number.isFinite(v.re) && !Number.isNaN(v.re)) ||
      (!Number.isFinite(v.im) && !Number.isNaN(v.im))
    );
  }
  throw new TypeError(`isinf: unsupported element type ${typeof v}`);
}

/**
 * Test elementwise for positive or negative infinity (MATLAB `isinf` / NumPy `np.isinf`).
 *
 * - For scalars (`number`, `bigint`, `boolean`, `Complex`), returns `boolean`.
 * - For a {@link Tensor}, returns a `'bool'` `Tensor` of the same shape.
 * - For TypedArrays or nested JS arrays, returns matching `boolean[]` / nested booleans.
 */
export function isinf(x: Tensor): Tensor;
export function isinf(x: number | bigint | boolean | Complex): boolean;
export function isinf(x: TensorTypedArray | Uint8ClampedArray): boolean[];
export function isinf(x: NestedTensorValue): NestedBooleanArray;
export function isinf(
  x: Tensor | TensorTypedArray | Uint8ClampedArray | NestedTensorValue
): boolean | Tensor | NestedBooleanArray {
  if (x instanceof Tensor) {
    const size = x.size;
    const out = new Uint8Array(size);
    const dt = x.dtype;
    if (isFloatDtype(dt)) {
      const raw = x.rawData;
      if (dt === 'float64' || dt === 'float32') {
        const arr = raw as Float64Array | Float32Array;
        for (let i = 0; i < size; i++) {
          const v = arr[i]!;
          out[i] = !Number.isFinite(v) && !Number.isNaN(v) ? 1 : 0;
        }
      } else if (dt === 'float16') {
        const arr = raw as Uint16Array;
        for (let i = 0; i < size; i++) {
          const v = float16BitsToFloat64(arr[i]!);
          out[i] = !Number.isFinite(v) && !Number.isNaN(v) ? 1 : 0;
        }
      } else {
        const arr = raw as Float32Array | Float64Array;
        for (let i = 0; i < size; i++) {
          const re = arr[i * 2]!;
          const im = arr[i * 2 + 1]!;
          out[i] =
            (!Number.isFinite(re) && !Number.isNaN(re)) ||
            (!Number.isFinite(im) && !Number.isNaN(im))
              ? 1
              : 0;
        }
      }
    }
    return new Tensor([...x.shape], out, x.axisLabels, { dtype: 'bool' });
  }
  if (typeof x === 'number' || typeof x === 'bigint' || typeof x === 'boolean' || isComplex(x)) {
    return isScalarInf(x);
  }
  const ta = inferTypedArrayDtype(x);
  if (ta !== null) {
    const arr = x as TensorTypedArray | Uint8ClampedArray;
    if (ta !== 'float32' && ta !== 'float64') {
      return new Array<boolean>(arr.length).fill(false);
    }
    const f = arr as Float32Array | Float64Array;
    const out = new Array<boolean>(f.length);
    for (let i = 0; i < f.length; i++) {
      const v = f[i]!;
      out[i] = !Number.isFinite(v) && !Number.isNaN(v);
    }
    return out;
  }
  if (Array.isArray(x)) {
    return x.map((el) => isinf(el as NestedTensorValue));
  }
  throw new TypeError(`isinf: expected a Tensor, array, TypedArray, or numeric scalar`);
}

function checkAllFiniteValue(x: unknown): boolean {
  if (typeof x === 'number') return Number.isFinite(x);
  if (typeof x === 'bigint' || typeof x === 'boolean') return true;
  if (isComplex(x)) return Number.isFinite(x.re) && Number.isFinite(x.im);
  if (x instanceof Tensor) {
    if (!isFloatDtype(x.dtype)) return true;
    const raw = x.rawData;
    if (x.dtype === 'float16') {
      const arr = raw as Uint16Array;
      for (let i = 0; i < arr.length; i++) {
        if (!Number.isFinite(float16BitsToFloat64(arr[i]!))) return false;
      }
      return true;
    }
    const arr = raw as Float32Array | Float64Array;
    for (let i = 0; i < arr.length; i++) {
      if (!Number.isFinite(arr[i]!)) return false;
    }
    return true;
  }
  if (x instanceof DenseMatrix) {
    const arr = x.toFloat64Array();
    for (let i = 0; i < arr.length; i++) {
      if (!Number.isFinite(arr[i]!)) return false;
    }
    return true;
  }
  const ta = inferTypedArrayDtype(x);
  if (ta !== null) {
    if (ta !== 'float32' && ta !== 'float64') return true;
    const f = x as Float32Array | Float64Array;
    for (let i = 0; i < f.length; i++) {
      if (!Number.isFinite(f[i]!)) return false;
    }
    return true;
  }
  if (Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) {
      if (!checkAllFiniteValue(x[i])) return false;
    }
    return true;
  }
  throw new TypeError('allfinite: expected a Tensor, Matrix, array, TypedArray, or numeric scalar');
}

/**
 * Determine if all array elements are finite — neither `NaN` nor `±Infinity`
 * (MATLAB `allfinite`). Returns `true` for empty arrays/tensors.
 */
export function allfinite(
  x: Tensor | DenseMatrix | TensorTypedArray | Uint8ClampedArray | NestedTensorValue
): boolean {
  return checkAllFiniteValue(x);
}

function checkAnyNaNValue(x: unknown): boolean {
  if (typeof x === 'number') return Number.isNaN(x);
  if (typeof x === 'bigint' || typeof x === 'boolean') return false;
  if (isComplex(x)) return Number.isNaN(x.re) || Number.isNaN(x.im);
  if (x instanceof Tensor) {
    if (!isFloatDtype(x.dtype)) return false;
    const raw = x.rawData;
    if (x.dtype === 'float16') {
      const arr = raw as Uint16Array;
      for (let i = 0; i < arr.length; i++) {
        if (Number.isNaN(float16BitsToFloat64(arr[i]!))) return true;
      }
      return false;
    }
    const arr = raw as Float32Array | Float64Array;
    for (let i = 0; i < arr.length; i++) {
      if (Number.isNaN(arr[i]!)) return true;
    }
    return false;
  }
  if (x instanceof DenseMatrix) {
    const arr = x.toFloat64Array();
    for (let i = 0; i < arr.length; i++) {
      if (Number.isNaN(arr[i]!)) return true;
    }
    return false;
  }
  const ta = inferTypedArrayDtype(x);
  if (ta !== null) {
    if (ta !== 'float32' && ta !== 'float64') return false;
    const f = x as Float32Array | Float64Array;
    for (let i = 0; i < f.length; i++) {
      if (Number.isNaN(f[i]!)) return true;
    }
    return false;
  }
  if (Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) {
      if (checkAnyNaNValue(x[i])) return true;
    }
    return false;
  }
  throw new TypeError('anynan: expected a Tensor, Matrix, array, TypedArray, or numeric scalar');
}

/**
 * Determine if any array element is `NaN` (MATLAB `anynan`).
 * Returns `false` for empty arrays/tensors and all integer/boolean tensors.
 */
export function anynan(
  x: Tensor | DenseMatrix | TensorTypedArray | Uint8ClampedArray | NestedTensorValue
): boolean {
  return checkAnyNaNValue(x);
}

/**
 * Determine whether `x` is a floating-point array or scalar (MATLAB `isfloat`).
 *
 * Returns `true` for floating-point/complex {@link Tensor}s (`float16`,
 * `float32`, `float64`, `complex64`, `complex128`), `Float32Array`,
 * `Float64Array`, `DenseMatrix`, JS `number`, and `Complex`. Returns `false`
 * for integer/boolean tensors, integer TypedArrays, `bigint`, `boolean`, and
 * non-numeric values.
 */
export function isfloat(x: unknown): boolean {
  if (x instanceof Tensor) return isFloatDtype(x.dtype);
  if (typeof x === 'number' || isComplex(x)) return true;
  if (x instanceof Float64Array || x instanceof Float32Array || x instanceof DenseMatrix) {
    return true;
  }
  return false;
}

/**
 * Determine whether `x` has an integer class/dtype (MATLAB `isinteger`).
 *
 * Unlike value-based `isInteger(5) === true`, `isinteger(5)` is `false` because
 * JavaScript `number` is IEEE-754 double precision. Returns `true` for integer
 * {@link Tensor}s (`int8`..`int64`, `uint8`..`uint64`), integer TypedArrays, and
 * `bigint`.
 */
export function isinteger(x: unknown): boolean {
  if (x instanceof Tensor) return isIntegerDtype(x.dtype);
  if (typeof x === 'bigint') return true;
  const ta = inferTypedArrayDtype(x);
  return ta !== null && isIntegerDtype(ta);
}

/**
 * Determine whether `x` is real-valued (MATLAB `isreal`).
 *
 * - For a {@link Tensor}: returns `true` for real, integer, and boolean dtypes,
 *   and `false` for `'complex64'` and `'complex128'` (matching MATLAB's
 *   storage-complexity rule `isreal(complex(1, 0)) === false`).
 * - For a scalar `Complex`: returns `x.im === 0` (matching `Complex.isReal()`).
 * - For real numbers, `bigint`, `boolean`, TypedArrays, and `DenseMatrix`: `true`.
 * - For nested arrays: `true` iff every leaf is real.
 */
export function isreal(x: unknown): boolean {
  if (x instanceof Tensor) return !isComplexDtype(x.dtype);
  if (typeof x === 'number' || typeof x === 'bigint' || typeof x === 'boolean') return true;
  if (isComplex(x)) return x.im === 0;
  if (x instanceof DenseMatrix || inferTypedArrayDtype(x) !== null) return true;
  if (Array.isArray(x)) {
    for (let i = 0; i < x.length; i++) {
      if (!isreal(x[i])) return false;
    }
    return true;
  }
  return false;
}

/**
 * Return `true` if `x` is a scalar type (NumPy 2.5.5 `numpy.isscalar`).
 *
 * Returns `true` for `number`, `bigint`, `boolean`, `string`, `Complex`,
 * `Fraction`, `BigNumber`, and `Dual`. Returns `false` for {@link Tensor}
 * (including rank-0 tensors, matching `np.isscalar(np.array(5)) === False`),
 * JS arrays, TypedArrays, matrices, `null`, `undefined`, and plain objects.
 */
export function isscalar(x: unknown): boolean {
  if (
    typeof x === 'number' ||
    typeof x === 'bigint' ||
    typeof x === 'boolean' ||
    typeof x === 'string'
  ) {
    return true;
  }
  if (x === null || typeof x !== 'object') return false;
  return isComplex(x) || isFraction(x) || isBigNumber(x) || isDual(x);
}

function inferArrayShapeChecked(arr: unknown[]): number[] {
  const dims: number[] = [];
  let probe: unknown = arr;
  while (Array.isArray(probe)) {
    dims.push(probe.length);
    if (probe.length === 0) break;
    probe = probe[0];
  }
  const verify = (node: unknown, depth: number): void => {
    if (depth === dims.length) {
      if (Array.isArray(node)) {
        throw new TypeError('shape: jagged array has inconsistent nesting depth');
      }
      return;
    }
    if (!Array.isArray(node) || node.length !== dims[depth]) {
      throw new TypeError(`shape: jagged array has inconsistent dimension at axis ${depth}`);
    }
    for (let i = 0; i < node.length; i++) {
      verify(node[i], depth + 1);
    }
  };
  verify(arr, 0);
  return dims;
}

/**
 * Return the shape of an array-like object or scalar (NumPy 2.5.5 `numpy.shape`).
 *
 * - {@link Tensor} → copy of `x.shape`
 * - `DenseMatrix` / matrix with `.size()` → `[rows, cols]`
 * - TypedArray → `[x.length]`
 * - Rectangular nested JS array → `[d0, d1, ...]` (throws `TypeError` on jagged arrays)
 * - Scalar (`isscalar(x)`) → `[]`
 */
export function shape(x: unknown): number[] {
  if (x instanceof Tensor) return [...x.shape];
  if (x instanceof DenseMatrix) return [x.rows, x.cols];
  if (Array.isArray(x)) return inferArrayShapeChecked(x);
  if (ArrayBuffer.isView(x) && 'length' in x && typeof x.length === 'number') {
    return [x.length];
  }
  if (isscalar(x)) return [];
  if (
    typeof x === 'object' &&
    x !== null &&
    'size' in x &&
    typeof Reflect.get(x, 'size') === 'function'
  ) {
    const s = (Reflect.get(x, 'size') as () => unknown).call(x);
    if (Array.isArray(s) && s.every((n) => typeof n === 'number')) {
      return [...(s as number[])];
    }
  }
  throw new TypeError(`shape: unsupported input of type ${x === null ? 'null' : typeof x}`);
}

/**
 * Return the number of dimensions (rank) of an array-like object or scalar
 * (NumPy 2.5.5 `numpy.ndim`). Equivalent to `shape(x).length`.
 */
export function ndim(x: unknown): number {
  if (x instanceof Tensor) return x.shape.length;
  return shape(x).length;
}
