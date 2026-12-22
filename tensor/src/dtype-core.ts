/**
 * Core dtype definitions, metadata tables, NumPy 2.5.5 promotion/casting
 * lattice, IEEE-754 binary16 (float16) bit conversions, and low-level typed
 * array storage helpers for `@danielsimonjr/mathts-tensor`.
 *
 * Kept free of `Tensor` imports so `Tensor.ts` and `dtype.ts` form a clean
 * acyclic dependency graph.
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';

/**
 * Canonical storage dtype tags supported by {@link Tensor}.
 *
 * Platform aliases (`'intp'`, `'uintp'`, `'longdouble'`, `'clongdouble'`,
 * `'single'`, `'double'`, `'half'`, `'logical'`, `'boolean'`) normalize to one
 * of these 14 canonical dtypes via {@link normalizeDtype}.
 */
export type TensorDtype =
  | 'bool'
  | 'int8'
  | 'int16'
  | 'int32'
  | 'int64'
  | 'uint8'
  | 'uint16'
  | 'uint32'
  | 'uint64'
  | 'float16'
  | 'float32'
  | 'float64'
  | 'complex64'
  | 'complex128';

/**
 * Accepted non-canonical dtype aliases (MATLAB and NumPy platform names).
 *
 * - `'boolean'` / `'logical'` → `'bool'`
 * - `'half'` → `'float16'`
 * - `'single'` → `'float32'`
 * - `'double'` → `'float64'`
 * - `'intp'` → `'int64'` (64-bit platform pointer-sized signed integer, matching 64-bit NumPy)
 * - `'uintp'` → `'uint64'` (64-bit platform pointer-sized unsigned integer, matching 64-bit NumPy)
 * - `'longdouble'` → `'float64'` (JS IEEE-754 binary64 is the widest native float, matching Windows/ARM64 NumPy)
 * - `'clongdouble'` → `'complex128'` (paired IEEE-754 binary64, matching Windows/ARM64 NumPy)
 */
export type TensorDtypeAlias =
  | 'boolean'
  | 'logical'
  | 'half'
  | 'single'
  | 'double'
  | 'intp'
  | 'uintp'
  | 'longdouble'
  | 'clongdouble';

/** NumPy-compatible single-character dtype kind code (`b`, `i`, `u`, `f`, `c`). */
export type DtypeKind = 'b' | 'i' | 'u' | 'f' | 'c';

/** NumPy-compatible casting rule for {@link canCast}. */
export type CastingRule = 'no' | 'equiv' | 'safe' | 'same_kind' | 'unsafe';

/** Static metadata descriptor for a tensor dtype or alias. */
export interface DtypeDescriptor {
  /** Canonical {@link TensorDtype} tag. */
  readonly dtype: TensorDtype;
  /** Display name (canonical tag or alias name). */
  readonly name: string;
  /** Storage width per logical element in bits. */
  readonly bits: number;
  /** Storage width per logical element in bytes (`bits / 8`). */
  readonly itemsize: number;
  /** NumPy single-character kind code (`'b' | 'i' | 'u' | 'f' | 'c'`). */
  readonly kind: DtypeKind;
}

/** Any accepted dtype specifier: canonical name, alias, or descriptor/constructor. */
export type TensorDtypeInput = TensorDtype | TensorDtypeAlias | DtypeDescriptor;

/**
 * Union of native JavaScript TypedArrays that back {@link Tensor} storage.
 *
 * - `'bool'` uses `Uint8Array` (`0` = `false`, `1` = `true`).
 * - `'float16'` uses `Uint16Array` storing IEEE-754 binary16 bit patterns.
 * - `'complex64'` uses an interleaved `Float32Array` of length `2 * size`.
 * - `'complex128'` uses an interleaved `Float64Array` of length `2 * size`.
 */
export type TensorTypedArray =
  | Float64Array
  | Float32Array
  | Int8Array
  | Int16Array
  | Int32Array
  | Uint8Array
  | Uint16Array
  | Uint32Array
  | BigInt64Array
  | BigUint64Array;

/** Logical scalar value returned by `Tensor.get`, `Tensor.item`, and `Tensor.toArray`. */
export type TensorScalarValue = number | bigint | boolean | Complex;

/** Scalar value accepted when constructing or writing into a {@link Tensor}. */
export type TensorScalarInput = number | bigint | boolean | Complex;

/** Nested JavaScript array of logical tensor scalar values (or a rank-0 scalar). */
export type NestedTensorValue = TensorScalarValue | NestedTensorValue[];

/**
 * Machine limits for floating-point types, matching NumPy 2.5.5 `numpy.finfo`.
 */
export interface FloatInfo {
  /** Underlying real floating-point dtype (`'float16' | 'float32' | 'float64'`). */
  readonly dtype: 'float16' | 'float32' | 'float64';
  /** Number of bits occupied by the real floating-point type (`16 | 32 | 64`). */
  readonly bits: 16 | 32 | 64;
  /** Difference between `1.0` and the next smallest representable float larger than `1.0`. */
  readonly eps: number;
  /** Difference between `1.0` and the next smallest representable float less than `1.0`. */
  readonly epsneg: number;
  /** Largest representable finite number (`realmax`). */
  readonly max: number;
  /** Smallest representable finite number (`-max`). */
  readonly min: number;
  /** Smallest positive normal number (alias of `smallestNormal`, MATLAB `realmin`). */
  readonly tiny: number;
  /** Smallest positive normal floating-point number (`2^minexp`). */
  readonly smallestNormal: number;
  /** Smallest positive subnormal floating-point number. */
  readonly smallestSubnormal: number;
  /** Smallest positive power of the base (2) that causes overflow. */
  readonly maxexp: number;
  /** Most negative power of the base (2) consistent with no leading zeros in the mantissa. */
  readonly minexp: number;
  /** Exponent that yields `eps` (`2^machep === eps`). */
  readonly machep: number;
  /** Exponent that yields `epsneg` (`2^negep === epsneg`). */
  readonly negep: number;
  /** Number of bits in the exponent (including its sign and bias). */
  readonly nexp: number;
  /** Number of explicit mantissa bits (excluding the implicit leading bit). */
  readonly nmant: number;
  /** Approximate number of decimal digits to which this float type is precise. */
  readonly precision: number;
  /** Approximate decimal resolution of this type (`10^-precision` rounded to the dtype). */
  readonly resolution: number;
}

/**
 * Machine limits for integer types, matching NumPy 2.5.5 `numpy.iinfo`.
 *
 * Uses `number` for 8-, 16-, and 32-bit integers and exact `bigint` for 64-bit
 * (`'int64'`, `'uint64'`, `'intp'`, `'uintp'`) integers.
 */
export interface IntInfo {
  /** Canonical integer dtype name. */
  readonly dtype: 'int8' | 'int16' | 'int32' | 'int64' | 'uint8' | 'uint16' | 'uint32' | 'uint64';
  /** Number of bits occupied by the integer type (`8 | 16 | 32 | 64`). */
  readonly bits: 8 | 16 | 32 | 64;
  /** Smallest representable integer (`bigint` for 64-bit dtypes, `number` otherwise). */
  readonly min: number | bigint;
  /** Largest representable integer (`bigint` for 64-bit dtypes, `number` otherwise). */
  readonly max: number | bigint;
  /** Kind code: `'i'` for signed integer, `'u'` for unsigned integer. */
  readonly kind: 'i' | 'u';
}

/** Canonical promotion priority order matching NumPy 2.5.5 `promote_types` / `result_type`. */
export const PROMOTION_ORDER: readonly TensorDtype[] = [
  'bool',
  'uint8',
  'int8',
  'uint16',
  'int16',
  'uint32',
  'int32',
  'uint64',
  'int64',
  'float16',
  'float32',
  'float64',
  'complex64',
  'complex128',
];

const PROMOTION_INDEX: Readonly<Record<TensorDtype, number>> = {
  bool: 0,
  uint8: 1,
  int8: 2,
  uint16: 3,
  int16: 4,
  uint32: 5,
  int32: 6,
  uint64: 7,
  int64: 8,
  float16: 9,
  float32: 10,
  float64: 11,
  complex64: 12,
  complex128: 13,
};

/**
 * Exact 14×14 safe-casting bitmask indexed by {@link PROMOTION_ORDER}.
 * Bit `j` of `SAFE_CAST_MASK[i]` is 1 iff NumPy 2.5.5 `can_cast(order[i], order[j], 'safe')` is true.
 * Verified against all 196 pairs and all 2,744 triples of NumPy 2.5.5 `promote_types` / `result_type`.
 */
const SAFE_CAST_MASK: readonly number[] = [
  0x3fff, // 0: bool
  0x3ffa, // 1: uint8
  0x3f54, // 2: int8
  0x3de8, // 3: uint16
  0x3d50, // 4: int16
  0x29a0, // 5: uint32
  0x2940, // 6: int32
  0x2880, // 7: uint64
  0x2900, // 8: int64
  0x3e00, // 9: float16
  0x3c00, // 10: float32
  0x2800, // 11: float64
  0x3000, // 12: complex64
  0x2000, // 13: complex128
];

const ALL_PROMOTION_MASK = 0x3fff;

const KIND_RANK: Readonly<Record<DtypeKind, number>> = {
  b: 0,
  u: 1,
  i: 2,
  f: 3,
  c: 4,
};

/** Static metadata table for all 14 canonical dtypes. */
export const DTYPE_META: Readonly<Record<TensorDtype, DtypeDescriptor>> = {
  bool: { dtype: 'bool', name: 'bool', bits: 8, itemsize: 1, kind: 'b' },
  int8: { dtype: 'int8', name: 'int8', bits: 8, itemsize: 1, kind: 'i' },
  int16: { dtype: 'int16', name: 'int16', bits: 16, itemsize: 2, kind: 'i' },
  int32: { dtype: 'int32', name: 'int32', bits: 32, itemsize: 4, kind: 'i' },
  int64: { dtype: 'int64', name: 'int64', bits: 64, itemsize: 8, kind: 'i' },
  uint8: { dtype: 'uint8', name: 'uint8', bits: 8, itemsize: 1, kind: 'u' },
  uint16: { dtype: 'uint16', name: 'uint16', bits: 16, itemsize: 2, kind: 'u' },
  uint32: { dtype: 'uint32', name: 'uint32', bits: 32, itemsize: 4, kind: 'u' },
  uint64: { dtype: 'uint64', name: 'uint64', bits: 64, itemsize: 8, kind: 'u' },
  float16: { dtype: 'float16', name: 'float16', bits: 16, itemsize: 2, kind: 'f' },
  float32: { dtype: 'float32', name: 'float32', bits: 32, itemsize: 4, kind: 'f' },
  float64: { dtype: 'float64', name: 'float64', bits: 64, itemsize: 8, kind: 'f' },
  complex64: { dtype: 'complex64', name: 'complex64', bits: 64, itemsize: 8, kind: 'c' },
  complex128: { dtype: 'complex128', name: 'complex128', bits: 128, itemsize: 16, kind: 'c' },
};

const ALIAS_TO_CANONICAL: Readonly<Record<string, TensorDtype>> = {
  bool: 'bool',
  boolean: 'bool',
  logical: 'bool',
  int8: 'int8',
  int16: 'int16',
  int32: 'int32',
  int64: 'int64',
  intp: 'int64',
  uint8: 'uint8',
  uint16: 'uint16',
  uint32: 'uint32',
  uint64: 'uint64',
  uintp: 'uint64',
  float16: 'float16',
  half: 'float16',
  float32: 'float32',
  single: 'float32',
  float64: 'float64',
  double: 'float64',
  longdouble: 'float64',
  complex64: 'complex64',
  complex128: 'complex128',
  clongdouble: 'complex128',
};

/** Exact NumPy 2.5.5 `finfo` tables keyed by real float dtype. */
export const FINFO_TABLE: Readonly<Record<'float16' | 'float32' | 'float64', FloatInfo>> = {
  float16: {
    dtype: 'float16',
    bits: 16,
    eps: 0.0009765625, // 2^-10
    epsneg: 0.00048828125, // 2^-11
    max: 65504,
    min: -65504,
    tiny: 6.103515625e-5, // 2^-14
    smallestNormal: 6.103515625e-5,
    smallestSubnormal: 5.960464477539063e-8, // 2^-24
    maxexp: 16,
    minexp: -14,
    machep: -10,
    negep: -11,
    nexp: 5,
    nmant: 10,
    precision: 3,
    resolution: 1049 / 1048576, // exact float16(1e-3) = 1049 * 2^-20
  },
  float32: {
    dtype: 'float32',
    bits: 32,
    eps: 1.1920928955078125e-7, // 2^-23
    epsneg: 5.960464477539063e-8, // 2^-24
    max: 3.4028234663852886e38,
    min: -3.4028234663852886e38,
    tiny: 1.1754943508222875e-38, // 2^-126
    smallestNormal: 1.1754943508222875e-38,
    smallestSubnormal: 1.401298464324817e-45, // 2^-149
    maxexp: 128,
    minexp: -126,
    machep: -23,
    negep: -24,
    nexp: 8,
    nmant: 23,
    precision: 6,
    resolution: 9.999999974752427e-7, // float32(1e-6)
  },
  float64: {
    dtype: 'float64',
    bits: 64,
    eps: 2.220446049250313e-16, // 2^-52
    epsneg: 1.1102230246251565e-16, // 2^-53
    max: 1.7976931348623157e308,
    min: -1.7976931348623157e308,
    tiny: 2.2250738585072014e-308, // 2^-1022
    smallestNormal: 2.2250738585072014e-308,
    smallestSubnormal: 5e-324, // 2^-1074
    maxexp: 1024,
    minexp: -1022,
    machep: -52,
    negep: -53,
    nexp: 11,
    nmant: 52,
    precision: 15,
    resolution: 1e-15,
  },
};

/** Exact MATLAB `flintmax` values keyed by real float dtype. */
export const FLINTMAX_TABLE: Readonly<Record<'float16' | 'float32' | 'float64', number>> = {
  float16: 2048, // 2^11
  float32: 16777216, // 2^24
  float64: 9007199254740992, // 2^53
};

/** Exact NumPy 2.5.5 `iinfo` tables keyed by canonical integer dtype. */
export const IINFO_TABLE: Readonly<Record<IntInfo['dtype'], IntInfo>> = {
  int8: { dtype: 'int8', bits: 8, min: -128, max: 127, kind: 'i' },
  int16: { dtype: 'int16', bits: 16, min: -32768, max: 32767, kind: 'i' },
  int32: { dtype: 'int32', bits: 32, min: -2147483648, max: 2147483647, kind: 'i' },
  int64: {
    dtype: 'int64',
    bits: 64,
    min: -9223372036854775808n,
    max: 9223372036854775807n,
    kind: 'i',
  },
  uint8: { dtype: 'uint8', bits: 8, min: 0, max: 255, kind: 'u' },
  uint16: { dtype: 'uint16', bits: 16, min: 0, max: 65535, kind: 'u' },
  uint32: { dtype: 'uint32', bits: 32, min: 0, max: 4294967295, kind: 'u' },
  uint64: {
    dtype: 'uint64',
    bits: 64,
    min: 0n,
    max: 18446744073709551615n,
    kind: 'u',
  },
};

const INT64_MIN = -9223372036854775808n;
const INT64_MAX = 9223372036854775807n;
const UINT64_MAX = 18446744073709551615n;
const TWO_POW_63 = 9223372036854775808; // exact in float64
const TWO_POW_64 = 18446744073709551616; // exact in float64

// Lazily allocated 8-byte scratch view so importing unrelated symbols keeps
// zero top-level side effects for tree-shaking.
let scratchView: DataView | undefined;
function getScratchView(): DataView {
  if (scratchView === undefined) {
    scratchView = new DataView(new ArrayBuffer(8));
  }
  return scratchView;
}

/**
 * Normalize a dtype string, alias, or descriptor/constructor to its canonical
 * {@link TensorDtype}. Throws a clear `TypeError` for unrecognized inputs.
 */
export function normalizeDtype(input: unknown): TensorDtype {
  if (typeof input === 'string') {
    if (Object.hasOwn(ALIAS_TO_CANONICAL, input)) {
      return ALIAS_TO_CANONICAL[input]!;
    }
    throw new TypeError(`Unknown tensor dtype: ${JSON.stringify(input)}`);
  }
  if (
    (typeof input === 'object' || typeof input === 'function') &&
    input !== null &&
    'dtype' in input
  ) {
    const tag = Reflect.get(input, 'dtype');
    if (typeof tag === 'string' && Object.hasOwn(ALIAS_TO_CANONICAL, tag)) {
      return ALIAS_TO_CANONICAL[tag]!;
    }
  }
  throw new TypeError(`Invalid tensor dtype specifier: ${String(input)}`);
}

/** True when `dtype` is a complex floating-point dtype (`'complex64'` or `'complex128'`). */
export function isComplexDtype(dtype: TensorDtype): dtype is 'complex64' | 'complex128' {
  return dtype === 'complex64' || dtype === 'complex128';
}

/** True when `dtype` is a real floating-point dtype (`'float16'`, `'float32'`, or `'float64'`). */
export function isRealFloatDtype(dtype: TensorDtype): dtype is 'float16' | 'float32' | 'float64' {
  return dtype === 'float16' || dtype === 'float32' || dtype === 'float64';
}

/** True when `dtype` is a real or complex floating-point dtype (MATLAB `isfloat` semantics). */
export function isFloatDtype(dtype: TensorDtype): boolean {
  return isRealFloatDtype(dtype) || isComplexDtype(dtype);
}

/** True when `dtype` is a signed or unsigned integer dtype (`int8`..`uint64`). */
export function isIntegerDtype(dtype: TensorDtype): dtype is IntInfo['dtype'] {
  const k = DTYPE_META[dtype].kind;
  return k === 'i' || k === 'u';
}

/** True when `dtype` is a 64-bit integer dtype backed by `BigInt64Array` / `BigUint64Array`. */
export function isBigIntDtype(dtype: TensorDtype): dtype is 'int64' | 'uint64' {
  return dtype === 'int64' || dtype === 'uint64';
}

/** Number of underlying TypedArray slots per logical element (`2` for complex, `1` otherwise). */
export function slotsPerElement(dtype: TensorDtype): 1 | 2 {
  return isComplexDtype(dtype) ? 2 : 1;
}

/** Storage width per logical element in bytes. */
export function itemsizeOf(dtype: TensorDtype): number {
  return DTYPE_META[dtype].itemsize;
}

/**
 * Convert an IEEE-754 binary64 `number` directly to an IEEE-754 binary16
 * (`float16`) 16-bit unsigned bit pattern using round-to-nearest-even without
 * double rounding. Matches NumPy 2.5.5 `np.float16` bit-for-bit.
 */
export function float64ToFloat16Bits(x: number): number {
  const view = getScratchView();
  view.setFloat64(0, x, true);
  const lo = view.getUint32(0, true);
  const hi = view.getUint32(4, true);

  const signBit = (hi >>> 16) & 0x8000;
  const exp64 = (hi >>> 20) & 0x7ff;
  const fracHi = hi & 0x000fffff;

  // Infinity or NaN
  if (exp64 === 0x7ff) {
    if (fracHi === 0 && lo === 0) {
      return signBit | 0x7c00;
    }
    return 0x7e00;
  }

  const e = exp64 - 1023;
  // Overflow to ±Infinity
  if (e > 15) {
    return signBit | 0x7c00;
  }

  // Normal float16 range: e in [-14, 15]
  if (e >= -14) {
    let hExp = e + 15;
    let hMant = fracHi >>> 10;
    const remTop = fracHi & 0x3ff;
    if (remTop > 0x200 || (remTop === 0x200 && (lo !== 0 || (hMant & 1) === 1))) {
      hMant += 1;
      if (hMant === 0x400) {
        hMant = 0;
        hExp += 1;
        if (hExp >= 31) {
          return signBit | 0x7c00;
        }
      }
    }
    return signBit | (hExp << 10) | hMant;
  }

  // Strictly below half of smallest subnormal (2^-25) → ±0
  if (e < -25) {
    return signBit;
  }

  // Subnormal float16 (e in [-25, -15]). Note exp64 >= 998 so x is normal in f64.
  const sigHi = 0x00100000 | fracHi;
  const shift = -4 - e; // in [11, 21]
  let hMant = sigHi >>> shift;
  const guardMask = 1 << (shift - 1);
  const stickyMask = guardMask - 1;
  const guard = (sigHi & guardMask) !== 0;
  const sticky = (sigHi & stickyMask) !== 0 || lo !== 0;
  if (guard && (sticky || (hMant & 1) === 1)) {
    hMant += 1;
  }
  // If hMant incremented from 0x3ff to 0x400, signBit | 0x0400 is the exact
  // bit pattern of the smallest positive/negative normal (2^-14).
  return signBit | hMant;
}

/**
 * Decode an IEEE-754 binary16 (`float16`) 16-bit unsigned bit pattern to an
 * exact IEEE-754 binary64 `number`.
 */
export function float16BitsToFloat64(bits: number): number {
  const h = bits & 0xffff;
  const sign = (h & 0x8000) !== 0 ? -1 : 1;
  const exp = (h >>> 10) & 0x1f;
  const frac = h & 0x03ff;
  if (exp === 0) {
    if (frac === 0) return sign === -1 ? -0 : 0;
    return sign * frac * 5.960464477539063e-8; // 2^-24
  }
  if (exp === 0x1f) {
    return frac === 0 ? sign * Infinity : NaN;
  }
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

/**
 * Bit-level IEEE-754 binary64 positive spacing at `|x|` (MATLAB `eps(x)`).
 *
 * - For `±Infinity` or `NaN`: returns `NaN`.
 * - For `|x| <= realmin` (including `0` and subnormals): returns `2^-1074` (`Number.MIN_VALUE`).
 * - For `realmin < |x| <= realmax`: returns `2^(floor(log2(|x|)) - 52)`.
 */
export function epsFloat64(x: number): number {
  const view = getScratchView();
  view.setFloat64(0, x, true);
  const hi = view.getUint32(4, true);
  const exp = (hi >>> 20) & 0x7ff;
  if (exp === 0x7ff) return NaN;
  if (exp <= 1) return Number.MIN_VALUE; // 2^-1074
  if (exp <= 52) {
    // Subnormal power of 2: 2^(exp - 1075), bit position = exp - 1 in [1, 51]
    const bit = exp - 1;
    if (bit < 32) {
      view.setUint32(0, 1 << bit, true);
      view.setUint32(4, 0, true);
    } else {
      view.setUint32(0, 0, true);
      view.setUint32(4, 1 << (bit - 32), true);
    }
    return view.getFloat64(0, true);
  }
  // Normal power of 2: biased exponent = exp - 52, zero mantissa
  view.setUint32(0, 0, true);
  view.setUint32(4, (exp - 52) << 20, true);
  return view.getFloat64(0, true);
}

/**
 * Bit-level IEEE-754 binary32 positive spacing at `|x|` (MATLAB `eps(single(x))`).
 */
export function epsFloat32(x: number): number {
  const view = getScratchView();
  view.setFloat32(0, x, true);
  const bits = view.getUint32(0, true);
  const exp = (bits >>> 23) & 0xff;
  if (exp === 0xff) return NaN;
  if (exp <= 1) return 1.401298464324817e-45; // 2^-149
  if (exp <= 23) {
    view.setUint32(0, 1 << (exp - 1), true);
    return view.getFloat32(0, true);
  }
  view.setUint32(0, (exp - 23) << 23, true);
  return view.getFloat32(0, true);
}

/**
 * Bit-level IEEE-754 binary16 positive spacing at `|x|`.
 */
export function epsFloat16FromBits(bits: number): number {
  const exp = (bits >>> 10) & 0x1f;
  if (exp === 0x1f) return NaN;
  if (exp <= 1) return 5.960464477539063e-8; // 2^-24
  return Math.pow(2, exp - 25);
}

/** Allocate a zero-initialized backing TypedArray for `logicalLength` elements of `dtype`. */
export function allocTypedArray(dtype: TensorDtype, logicalLength: number): TensorTypedArray {
  switch (dtype) {
    case 'bool':
      return new Uint8Array(logicalLength);
    case 'int8':
      return new Int8Array(logicalLength);
    case 'int16':
      return new Int16Array(logicalLength);
    case 'int32':
      return new Int32Array(logicalLength);
    case 'int64':
      return new BigInt64Array(logicalLength);
    case 'uint8':
      return new Uint8Array(logicalLength);
    case 'uint16':
      return new Uint16Array(logicalLength);
    case 'uint32':
      return new Uint32Array(logicalLength);
    case 'uint64':
      return new BigUint64Array(logicalLength);
    case 'float16':
      return new Uint16Array(logicalLength);
    case 'float32':
      return new Float32Array(logicalLength);
    case 'float64':
      return new Float64Array(logicalLength);
    case 'complex64':
      return new Float32Array(logicalLength * 2);
    case 'complex128':
      return new Float64Array(logicalLength * 2);
  }
}

/** True iff `data` is the exact native TypedArray class backing `dtype`. */
export function isMatchingTypedArray(dtype: TensorDtype, data: unknown): data is TensorTypedArray {
  switch (dtype) {
    case 'bool':
    case 'uint8':
      return data instanceof Uint8Array;
    case 'int8':
      return data instanceof Int8Array;
    case 'int16':
      return data instanceof Int16Array;
    case 'int32':
      return data instanceof Int32Array;
    case 'int64':
      return data instanceof BigInt64Array;
    case 'uint16':
    case 'float16':
      return data instanceof Uint16Array;
    case 'uint32':
      return data instanceof Uint32Array;
    case 'uint64':
      return data instanceof BigUint64Array;
    case 'float32':
    case 'complex64':
      return data instanceof Float32Array;
    case 'float64':
    case 'complex128':
      return data instanceof Float64Array;
  }
}

/** Human-readable expected TypedArray constructor name for error messages. */
export function expectedTypedArrayName(dtype: TensorDtype): string {
  switch (dtype) {
    case 'bool':
    case 'uint8':
      return 'Uint8Array';
    case 'int8':
      return 'Int8Array';
    case 'int16':
      return 'Int16Array';
    case 'int32':
      return 'Int32Array';
    case 'int64':
      return 'BigInt64Array';
    case 'uint16':
    case 'float16':
      return 'Uint16Array';
    case 'uint32':
      return 'Uint32Array';
    case 'uint64':
      return 'BigUint64Array';
    case 'float32':
    case 'complex64':
      return 'Float32Array';
    case 'float64':
    case 'complex128':
      return 'Float64Array';
  }
}

/** Infer the canonical {@link TensorDtype} from a native JS TypedArray, or `null` if not one. */
export function inferTypedArrayDtype(value: unknown): TensorDtype | null {
  if (value instanceof Float64Array) return 'float64';
  if (value instanceof Float32Array) return 'float32';
  if (value instanceof Int8Array) return 'int8';
  if (value instanceof Int16Array) return 'int16';
  if (value instanceof Int32Array) return 'int32';
  if (value instanceof Uint8Array || value instanceof Uint8ClampedArray) return 'uint8';
  if (value instanceof Uint16Array) return 'uint16';
  if (value instanceof Uint32Array) return 'uint32';
  if (value instanceof BigInt64Array) return 'int64';
  if (value instanceof BigUint64Array) return 'uint64';
  return null;
}

/** Round to nearest integer with ties away from zero (MATLAB `round`). */
function roundTiesAwayFromZero(v: number): number {
  if (v >= 0) return Math.floor(v + 0.5);
  return -Math.floor(-v + 0.5);
}

/** Coerce a scalar input to a boolean following NumPy semantics (`NaN` is truthy). */
export function scalarToBool(v: TensorScalarInput): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0; // NaN !== 0 is true, matching NumPy
  if (typeof v === 'bigint') return v !== 0n;
  if (isComplex(v)) return v.re !== 0 || v.im !== 0;
  throw new TypeError(`Cannot convert value of type ${typeof v} to bool`);
}

/** Coerce a scalar input to a real `number` (complex takes real part, matching NumPy). */
export function scalarToNumber(v: TensorScalarInput): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'bigint') return Number(v);
  if (isComplex(v)) return v.re;
  throw new TypeError(`Cannot convert value of type ${typeof v} to number`);
}

/** Coerce a scalar input to a 32-bit-or-smaller integer `number` (wrapping or saturating). */
function scalarToSmallInt(
  v: TensorScalarInput,
  min: number,
  max: number,
  saturate: boolean
): number {
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'bigint') {
    if (saturate) {
      const bMin = BigInt(min);
      const bMax = BigInt(max);
      if (v <= bMin) return min;
      if (v >= bMax) return max;
      return Number(v);
    }
    // Preserve exact low 32 bits before narrowing into Int8/16/32 or Uint8/16/32
    return Number(BigInt.asIntN(32, v));
  }
  const num = typeof v === 'number' ? v : isComplex(v) ? v.re : NaN;
  if (typeof v !== 'number' && !isComplex(v)) {
    throw new TypeError(`Cannot convert value of type ${typeof v} to integer`);
  }
  if (saturate) {
    if (Number.isNaN(num)) return 0;
    const rounded = roundTiesAwayFromZero(num);
    if (rounded <= min) return min;
    if (rounded >= max) return max;
    return rounded;
  }
  if (!Number.isFinite(num)) return 0;
  return Math.trunc(num);
}

/** Coerce a scalar input to a 64-bit signed or unsigned `bigint` (wrapping or saturating). */
function scalarToBigInt64(v: TensorScalarInput, signed: boolean, saturate: boolean): bigint {
  if (typeof v === 'boolean') return v ? 1n : 0n;
  if (typeof v === 'bigint') {
    if (saturate) {
      if (signed) {
        if (v <= INT64_MIN) return INT64_MIN;
        if (v >= INT64_MAX) return INT64_MAX;
        return v;
      }
      if (v <= 0n) return 0n;
      if (v >= UINT64_MAX) return UINT64_MAX;
      return v;
    }
    return signed ? BigInt.asIntN(64, v) : BigInt.asUintN(64, v);
  }
  const num = typeof v === 'number' ? v : isComplex(v) ? v.re : NaN;
  if (typeof v !== 'number' && !isComplex(v)) {
    throw new TypeError(`Cannot convert value of type ${typeof v} to 64-bit integer`);
  }
  if (saturate) {
    if (Number.isNaN(num)) return 0n;
    if (signed) {
      if (num >= TWO_POW_63) return INT64_MAX;
      if (num <= -TWO_POW_63) return INT64_MIN;
      return BigInt(roundTiesAwayFromZero(num));
    }
    if (num <= 0) return 0n;
    if (num >= TWO_POW_64) return UINT64_MAX;
    return BigInt(roundTiesAwayFromZero(num));
  }
  if (!Number.isFinite(num)) return 0n;
  const bi = BigInt(Math.trunc(num));
  return signed ? BigInt.asIntN(64, bi) : BigInt.asUintN(64, bi);
}

/** Read the logical element at `logicalIndex` from `buf` according to `dtype`. */
export function readLogicalElement(
  dtype: TensorDtype,
  buf: TensorTypedArray,
  logicalIndex: number
): TensorScalarValue {
  switch (dtype) {
    case 'bool':
      return (buf as Uint8Array)[logicalIndex]! !== 0;
    case 'float16':
      return float16BitsToFloat64((buf as Uint16Array)[logicalIndex]!);
    case 'int64':
      return (buf as BigInt64Array)[logicalIndex]!;
    case 'uint64':
      return (buf as BigUint64Array)[logicalIndex]!;
    case 'complex64': {
      const f32 = buf as Float32Array;
      const base = logicalIndex * 2;
      return new Complex(f32[base]!, f32[base + 1]!);
    }
    case 'complex128': {
      const f64 = buf as Float64Array;
      const base = logicalIndex * 2;
      return new Complex(f64[base]!, f64[base + 1]!);
    }
    case 'int8':
      return (buf as Int8Array)[logicalIndex]!;
    case 'int16':
      return (buf as Int16Array)[logicalIndex]!;
    case 'int32':
      return (buf as Int32Array)[logicalIndex]!;
    case 'uint8':
      return (buf as Uint8Array)[logicalIndex]!;
    case 'uint16':
      return (buf as Uint16Array)[logicalIndex]!;
    case 'uint32':
      return (buf as Uint32Array)[logicalIndex]!;
    case 'float32':
      return (buf as Float32Array)[logicalIndex]!;
    case 'float64':
      return (buf as Float64Array)[logicalIndex]!;
  }
}

/** Write a logical element at `logicalIndex` into `buf` with dtype coercion. */
export function writeLogicalElement(
  dtype: TensorDtype,
  buf: TensorTypedArray,
  logicalIndex: number,
  value: TensorScalarInput,
  saturate = false
): void {
  switch (dtype) {
    case 'bool':
      (buf as Uint8Array)[logicalIndex] = scalarToBool(value) ? 1 : 0;
      return;
    case 'int8':
      (buf as Int8Array)[logicalIndex] = scalarToSmallInt(value, -128, 127, saturate);
      return;
    case 'int16':
      (buf as Int16Array)[logicalIndex] = scalarToSmallInt(value, -32768, 32767, saturate);
      return;
    case 'int32':
      (buf as Int32Array)[logicalIndex] = scalarToSmallInt(
        value,
        -2147483648,
        2147483647,
        saturate
      );
      return;
    case 'uint8':
      (buf as Uint8Array)[logicalIndex] = scalarToSmallInt(value, 0, 255, saturate);
      return;
    case 'uint16':
      (buf as Uint16Array)[logicalIndex] = scalarToSmallInt(value, 0, 65535, saturate);
      return;
    case 'uint32':
      (buf as Uint32Array)[logicalIndex] = scalarToSmallInt(value, 0, 4294967295, saturate);
      return;
    case 'int64':
      (buf as BigInt64Array)[logicalIndex] = scalarToBigInt64(value, true, saturate);
      return;
    case 'uint64':
      (buf as BigUint64Array)[logicalIndex] = scalarToBigInt64(value, false, saturate);
      return;
    case 'float16':
      (buf as Uint16Array)[logicalIndex] = float64ToFloat16Bits(scalarToNumber(value));
      return;
    case 'float32':
      (buf as Float32Array)[logicalIndex] = scalarToNumber(value);
      return;
    case 'float64':
      (buf as Float64Array)[logicalIndex] = scalarToNumber(value);
      return;
    case 'complex64': {
      const f32 = buf as Float32Array;
      const base = logicalIndex * 2;
      if (isComplex(value)) {
        f32[base] = value.re;
        f32[base + 1] = value.im;
      } else {
        f32[base] = scalarToNumber(value);
        f32[base + 1] = 0;
      }
      return;
    }
    case 'complex128': {
      const f64 = buf as Float64Array;
      const base = logicalIndex * 2;
      if (isComplex(value)) {
        f64[base] = value.re;
        f64[base + 1] = value.im;
      } else {
        f64[base] = scalarToNumber(value);
        f64[base + 1] = 0;
      }
      return;
    }
  }
}

/**
 * Copy a possibly non-contiguous strided view into a new C-contiguous native
 * TypedArray preserving exact bit patterns for every dtype.
 */
export function copyStridedToContiguous(
  dtype: TensorDtype,
  srcBuf: TensorTypedArray,
  shape: ReadonlyArray<number>,
  offset: number,
  strides: ReadonlyArray<number>
): TensorTypedArray {
  const size = shape.reduce((a, b) => a * b, 1);
  const out = allocTypedArray(dtype, size);
  if (size === 0) return out;

  const rank = shape.length;
  const coords = new Array<number>(rank).fill(0);
  const complex = isComplexDtype(dtype);
  const isBig = isBigIntDtype(dtype);

  if (complex) {
    const srcF = srcBuf as Float32Array | Float64Array;
    const dstF = out as Float32Array | Float64Array;
    for (let flat = 0; flat < size; flat++) {
      let idx = offset;
      for (let k = 0; k < rank; k++) idx += coords[k]! * strides[k]!;
      dstF[flat * 2] = srcF[idx * 2]!;
      dstF[flat * 2 + 1] = srcF[idx * 2 + 1]!;
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < shape[k]!) break;
        coords[k] = 0;
      }
    }
    return out;
  }

  if (isBig) {
    const srcB = srcBuf as BigInt64Array | BigUint64Array;
    const dstB = out as BigInt64Array | BigUint64Array;
    for (let flat = 0; flat < size; flat++) {
      let idx = offset;
      for (let k = 0; k < rank; k++) idx += coords[k]! * strides[k]!;
      dstB[flat] = srcB[idx]!;
      for (let k = rank - 1; k >= 0; k--) {
        if (++coords[k]! < shape[k]!) break;
        coords[k] = 0;
      }
    }
    return out;
  }

  const srcN = srcBuf as
    | Float64Array
    | Float32Array
    | Int8Array
    | Int16Array
    | Int32Array
    | Uint8Array
    | Uint16Array
    | Uint32Array;
  const dstN = out as
    | Float64Array
    | Float32Array
    | Int8Array
    | Int16Array
    | Int32Array
    | Uint8Array
    | Uint16Array
    | Uint32Array;
  for (let flat = 0; flat < size; flat++) {
    let idx = offset;
    for (let k = 0; k < rank; k++) idx += coords[k]! * strides[k]!;
    dstN[flat] = srcN[idx]!;
    for (let k = rank - 1; k >= 0; k--) {
      if (++coords[k]! < shape[k]!) break;
      coords[k] = 0;
    }
  }
  return out;
}

/**
 * Convert a contiguous backing buffer from `srcDtype` to a fresh contiguous
 * backing buffer of `dstDtype`.
 */
export function convertContiguousTypedArray(
  srcDtype: TensorDtype,
  srcBuf: TensorTypedArray,
  dstDtype: TensorDtype,
  saturate = false
): TensorTypedArray {
  if (srcDtype === dstDtype) {
    return srcBuf.slice();
  }
  const logicalLen = isComplexDtype(srcDtype) ? srcBuf.length / 2 : srcBuf.length;
  const dst = allocTypedArray(dstDtype, logicalLen);
  if (logicalLen === 0) return dst;

  // Fast path: real numeric TypedArray (non-float16, non-bigint, non-bool) -> float64
  if (
    dstDtype === 'float64' &&
    !isComplexDtype(srcDtype) &&
    !isBigIntDtype(srcDtype) &&
    srcDtype !== 'float16'
  ) {
    const out = dst as Float64Array;
    if (srcDtype === 'bool') {
      const s = srcBuf as Uint8Array;
      for (let i = 0; i < logicalLen; i++) out[i] = s[i]! !== 0 ? 1 : 0;
    } else {
      out.set(srcBuf as Exclude<TensorTypedArray, BigInt64Array | BigUint64Array>);
    }
    return out;
  }

  for (let i = 0; i < logicalLen; i++) {
    const v = readLogicalElement(srcDtype, srcBuf, i);
    writeLogicalElement(dstDtype, dst, i, v, saturate);
  }
  return dst;
}

/**
 * Extract a contiguous `Float64Array` of logical numeric values for a real,
 * integer, or boolean tensor. Throws a `TypeError` for complex tensors because
 * a flat `Float64Array` of length `size` cannot represent imaginary parts.
 */
export function extractFloat64Data(
  dtype: TensorDtype,
  rawBuf: TensorTypedArray,
  shape: ReadonlyArray<number>,
  offset: number,
  strides: ReadonlyArray<number>,
  isContiguous: boolean
): Float64Array {
  if (isComplexDtype(dtype)) {
    throw new TypeError(
      `Tensor.data: complex dtype '${dtype}' cannot be viewed as a real Float64Array; ` +
        `use rawData, toArray(), real(), or imag() instead`
    );
  }
  if (dtype === 'float64') {
    if (isContiguous) return rawBuf as Float64Array;
    return copyStridedToContiguous('float64', rawBuf, shape, offset, strides) as Float64Array;
  }
  const contig = isContiguous
    ? rawBuf
    : copyStridedToContiguous(dtype, rawBuf, shape, offset, strides);
  return convertContiguousTypedArray(dtype, contig, 'float64') as Float64Array;
}

/**
 * Determine whether casting from `fromDtype` to `toDtype` is permitted under
 * NumPy 2.5.5 `casting` rules (`'no' | 'equiv' | 'safe' | 'same_kind' | 'unsafe'`).
 *
 * @param fromDtype - Source dtype specifier.
 * @param toDtype - Target dtype specifier.
 * @param casting - Casting rule (default `'safe'`).
 */
export function canCastDtype(
  fromDtype: TensorDtypeInput,
  toDtype: TensorDtypeInput,
  casting: CastingRule = 'safe'
): boolean {
  const from = normalizeDtype(fromDtype);
  const to = normalizeDtype(toDtype);
  switch (casting) {
    case 'no':
    case 'equiv':
      return from === to;
    case 'safe': {
      const i = PROMOTION_INDEX[from];
      const j = PROMOTION_INDEX[to];
      return ((SAFE_CAST_MASK[i]! >>> j) & 1) !== 0;
    }
    case 'same_kind':
      return KIND_RANK[DTYPE_META[from].kind] <= KIND_RANK[DTYPE_META[to].kind];
    case 'unsafe':
      return true;
    default:
      throw new TypeError(`canCast: invalid casting rule ${JSON.stringify(casting)}`);
  }
}

/**
 * Return the smallest canonical {@link TensorDtype} to which both `a` and `b`
 * can be safely cast, matching NumPy 2.5.5 `numpy.promote_types`.
 */
export function promoteTwoDtypes(a: TensorDtypeInput, b: TensorDtypeInput): TensorDtype {
  const da = normalizeDtype(a);
  const db = normalizeDtype(b);
  if (da === db) return da;
  const mask = SAFE_CAST_MASK[PROMOTION_INDEX[da]]! & SAFE_CAST_MASK[PROMOTION_INDEX[db]]!;
  for (let i = 0; i < PROMOTION_ORDER.length; i++) {
    if (((mask >>> i) & 1) !== 0) return PROMOTION_ORDER[i]!;
  }
  return 'complex128';
}

/**
 * Return the smallest canonical {@link TensorDtype} to which every dtype in
 * `dtypes` can be safely cast, matching NumPy 2.5.5 `numpy.result_type`.
 */
export function promoteManyDtypes(dtypes: ReadonlyArray<TensorDtype>): TensorDtype {
  if (dtypes.length === 0) {
    throw new TypeError('resultType: at least one dtype or value is required');
  }
  let mask = ALL_PROMOTION_MASK;
  for (let i = 0; i < dtypes.length; i++) {
    mask &= SAFE_CAST_MASK[PROMOTION_INDEX[dtypes[i]!]]!;
  }
  for (let i = 0; i < PROMOTION_ORDER.length; i++) {
    if (((mask >>> i) & 1) !== 0) return PROMOTION_ORDER[i]!;
  }
  return 'complex128';
}

/**
 * Return the NumPy 2.5.5 `true_divide` result dtype for two operands:
 * integer/bool combinations promote to `'float64'`, while floating/complex
 * combinations keep their promoted floating/complex dtype.
 */
export function trueDivideDtype(a: TensorDtype, b: TensorDtype): TensorDtype {
  const promoted = promoteTwoDtypes(a, b);
  return isFloatDtype(promoted) ? promoted : 'float64';
}
