/**
 * Bit-manipulation, indicator, scaling, sequence, and function-property ufuncs:
 * `bitget`, `bitset`, `bitwiseCount`, `packbits`, `unpackbits`, `heaviside`, `boole`,
 * `unitize`, `rescale`, `ratios`, `cantorStaircase`, `numericalOrder`,
 * `functionInjective`, `functionSign`.
 *
 * @packageDocumentation
 */

import {
  mathTyped,
  BigNumber,
  Complex,
  Fraction,
  isBigNumber,
  isComplex,
  isFraction,
} from '@danielsimonjr/mathts-core';
import { f64Unary, unaryCollection } from '@danielsimonjr/mathts-matrix/internal';
import { type f64, type i64, type ScalarOp } from '../arith-dispatch/arithmetic-helpers.js';
import {
  broadcastBinaryPair,
  buildBinaryCollectionRows,
  deepMapArray,
  isUfuncMatrixLike,
  mapMatrixLeaves,
  wrapMatrixResult,
  type UfuncMatrixLike,
} from './helpers.js';

// =============================================================================
// bitget & bitset (MATLAB 1-based bit operations)
// =============================================================================

function assertSafeInteger(x: f64, fnName: string, label: string): void {
  if (!Number.isFinite(x) || !Number.isInteger(x)) {
    throw new Error(`${fnName}: ${label} must be an integer (got ${x})`);
  }
}

function assertBitPosNumber(bit: f64, fnName: string, maxBit: number): void {
  if (!Number.isFinite(bit) || !Number.isInteger(bit) || bit < 1 || bit > maxBit) {
    throw new RangeError(
      `${fnName}: bit position must be an integer in [1, ${maxBit}] (got ${bit})`
    );
  }
}

function bitgetNumber(a: f64, bit: f64): f64 {
  assertSafeInteger(a, 'bitget', 'operand');
  assertBitPosNumber(bit, 'bitget', 53);
  return Number((BigInt(a) >> BigInt(bit - 1)) & 1n);
}

function bitgetBigInt(a: i64, bit: i64): i64 {
  if (bit < 1n) throw new RangeError(`bitget: bit position must be >= 1 (got ${bit})`);
  return (a >> (bit - 1n)) & 1n;
}

const bitgetHolder: { fn?: ScalarOp } = {};

/**
 * Get the bit at 1-based position `bit` (LSB is `1`; MATLAB `bitget`).
 *
 * @param a - Integer scalar or collection.
 * @param bit - 1-based bit position(s).
 * @returns Bit value (`0` or `1`, or `0n`/`1n` for `bigint`).
 * @throws Error when an operand is not a finite integer; RangeError when `bit < 1`.
 */
export const bitget = mathTyped('bitget', {
  'number, number': (a: f64, bit: f64): f64 => bitgetNumber(a, bit),
  'bigint, bigint': (a: i64, bit: i64): i64 => bitgetBigInt(a, bit),
  'bigint, number': (a: i64, bit: f64): i64 => {
    assertSafeInteger(bit, 'bitget', 'bit position');
    return bitgetBigInt(a, BigInt(bit));
  },
  ...buildBinaryCollectionRows(bitgetHolder, bitgetNumber, ['number', 'bigint']),
});
bitgetHolder.fn = bitget as ScalarOp;

function bitsetNumber(a: f64, bit: f64, v: boolean): f64 {
  assertSafeInteger(a, 'bitset', 'operand');
  assertBitPosNumber(bit, 'bitset', 53);
  const mask = 1n << BigInt(bit - 1);
  const bi = BigInt(a);
  return Number(v ? bi | mask : bi & ~mask);
}

function bitsetBigInt(a: i64, bit: i64, v: boolean): i64 {
  if (bit < 1n) throw new RangeError(`bitset: bit position must be >= 1 (got ${bit})`);
  const mask = 1n << (bit - 1n);
  return v ? a | mask : a & ~mask;
}

function parseBitValue(v: f64 | boolean): boolean {
  if (typeof v === 'boolean') return v;
  if (!Number.isFinite(v) || (v !== 0 && v !== 1)) {
    throw new RangeError(`bitset: bit value must be 0, 1, or boolean (got ${v})`);
  }
  return v === 1;
}

function broadcastBitset(a: unknown, bit: unknown, v: boolean): unknown {
  const [first] = broadcastBinaryPair(a, bit, (x, b) => [bitset(x as f64, b as f64, v), 0]);
  return first;
}

/**
 * Set or clear the bit at 1-based position `bit` (MATLAB `bitset`).
 *
 * Defaults to setting the bit to `1`; pass `0` or `false` as the third argument to clear it.
 *
 * @param a - Integer scalar or collection.
 * @param bit - 1-based bit position(s).
 * @param v - Optional target bit value (`0`, `1`, `false`, or `true`; default `1`).
 * @returns Updated integer value(s).
 * @throws Error when an operand is not a finite integer; RangeError for invalid `bit` or `v`.
 */
export const bitset = mathTyped('bitset', {
  'number, number': (a: f64, bit: f64): f64 => bitsetNumber(a, bit, true),
  'number, number, number | boolean': (a: f64, bit: f64, v: f64 | boolean): f64 =>
    bitsetNumber(a, bit, parseBitValue(v)),
  'bigint, bigint': (a: i64, bit: i64): i64 => bitsetBigInt(a, bit, true),
  'bigint, bigint, number | boolean': (a: i64, bit: i64, v: f64 | boolean): i64 =>
    bitsetBigInt(a, bit, parseBitValue(v)),
  'bigint, number': (a: i64, bit: f64): i64 => {
    assertSafeInteger(bit, 'bitset', 'bit position');
    return bitsetBigInt(a, BigInt(bit), true);
  },
  'bigint, number, number | boolean': (a: i64, bit: f64, v: f64 | boolean): i64 => {
    assertSafeInteger(bit, 'bitset', 'bit position');
    return bitsetBigInt(a, BigInt(bit), parseBitValue(v));
  },
  'Array | Matrix, Array | Matrix': (a: unknown, bit: unknown): unknown =>
    broadcastBitset(a, bit, true),
  'Array | Matrix, Array | Matrix, number | boolean': (
    a: unknown,
    bit: unknown,
    v: f64 | boolean
  ): unknown => broadcastBitset(a, bit, parseBitValue(v)),
  'Array | Matrix, number | bigint': (a: unknown, bit: unknown): unknown =>
    broadcastBitset(a, bit, true),
  'Array | Matrix, number | bigint, number | boolean': (
    a: unknown,
    bit: unknown,
    v: f64 | boolean
  ): unknown => broadcastBitset(a, bit, parseBitValue(v)),
  'number | bigint, Array | Matrix': (a: unknown, bit: unknown): unknown =>
    broadcastBitset(a, bit, true),
  'number | bigint, Array | Matrix, number | boolean': (
    a: unknown,
    bit: unknown,
    v: f64 | boolean
  ): unknown => broadcastBitset(a, bit, parseBitValue(v)),
});

// =============================================================================
// bitwiseCount (NumPy bitwise_count — popcount of |x|)
// =============================================================================

function popcountBigInt(n: i64): number {
  let v = n < 0n ? -n : n;
  let count = 0;
  while (v > 0n) {
    v &= v - 1n;
    count++;
  }
  return count;
}

function popcountNumber(x: f64): number {
  assertSafeInteger(x, 'bitwiseCount', 'operand');
  return popcountBigInt(BigInt(Math.abs(x)));
}

function mapIntTypedArray(a: Int32Array | Uint32Array | Uint8Array): Uint8Array {
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = popcountNumber(a[i]);
  return out;
}

/**
 * Count the number of 1-bits in the absolute value of each integer (NumPy `bitwise_count`).
 *
 * Follows NumPy 2.x signed-integer convention: `bitwiseCount(-7) === bitwiseCount(7) === 3`.
 *
 * @param x - Integer scalar, typed integer array, Array, or Matrix.
 * @returns Popcount(s).
 * @throws Error when given a non-integer or non-finite number.
 */
export const bitwiseCount = mathTyped('bitwiseCount', {
  number: (x: f64): number => popcountNumber(x),
  bigint: (x: i64): number => popcountBigInt(x),
  Int32Array: (a: Int32Array): Uint8Array => mapIntTypedArray(a),
  Uint32Array: (a: Uint32Array): Uint8Array => mapIntTypedArray(a),
  Uint8Array: (a: Uint8Array): Uint8Array => mapIntTypedArray(a),
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => bitwiseCount(item as f64)),
  'DenseMatrix | SparseMatrix': (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => bitwiseCount(item as f64)),
});

// =============================================================================
// packbits & unpackbits (NumPy binary bit packing)
// =============================================================================

/** Bit ordering for {@link packbits} and {@link unpackbits}. */
export type BitOrder = 'big' | 'little';

/** Options for {@link packbits}. */
export interface PackbitsOptions {
  /** Axis along which to pack (for 2-D arrays; omit to flatten). */
  axis?: number;
  /** Bit significance order within each byte (`'big'` MSB-first default, or `'little'`). */
  bitorder?: BitOrder;
}

/** Options for {@link unpackbits}. */
export interface UnpackbitsOptions {
  /** Axis along which to unpack (for 2-D arrays; omit to flatten). */
  axis?: number;
  /** Number of bits to unpack (`> 0` truncates or zero-pads; `< 0` trims from the end). */
  count?: number;
  /** Bit significance order within each byte (`'big'` MSB-first default, or `'little'`). */
  bitorder?: BitOrder;
}

function validateBitorder(order: string | undefined): BitOrder {
  const resolved = order ?? 'big';
  if (resolved !== 'big' && resolved !== 'little') {
    throw new RangeError(`Invalid bitorder "${resolved}" (expected 'big' or 'little')`);
  }
  return resolved;
}

function pack1D(bits: readonly number[], bitorder: BitOrder): Uint8Array {
  const nBytes = Math.ceil(bits.length / 8);
  const out = new Uint8Array(nBytes);
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] !== 0) {
      const byteIdx = i >> 3;
      const bitIdx = i & 7;
      out[byteIdx] |= bitorder === 'big' ? 1 << (7 - bitIdx) : 1 << bitIdx;
    }
  }
  return out;
}

function flattenNumbers(input: unknown, fnName: string): number[] {
  if (
    input instanceof Uint8Array ||
    input instanceof Int32Array ||
    input instanceof Uint32Array ||
    input instanceof Float64Array
  ) {
    return Array.from(input);
  }
  const raw = isUfuncMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw)) {
    throw new TypeError(`${fnName}: expected an array, typed array, or Matrix`);
  }
  const out: number[] = [];
  const visit = (v: unknown): void => {
    if (Array.isArray(v)) {
      for (const item of v) visit(item);
    } else if (typeof v === 'number' || typeof v === 'boolean') {
      out.push(typeof v === 'boolean' ? (v ? 1 : 0) : v);
    } else {
      throw new TypeError(`${fnName}: elements must be numbers or booleans`);
    }
  };
  visit(raw);
  return out;
}

function to2DNumbers(input: unknown, fnName: string): number[][] {
  const raw = isUfuncMatrixLike(input) ? input.toArray() : input;
  if (!Array.isArray(raw) || raw.some((row) => !Array.isArray(row))) {
    throw new TypeError(`${fnName}: axis mode requires a 2-D array or Matrix`);
  }
  return raw.map((row) =>
    (row as unknown[]).map((v) => {
      if (typeof v === 'boolean') return v ? 1 : 0;
      if (typeof v === 'number') return v;
      throw new TypeError(`${fnName}: elements must be numbers or booleans`);
    })
  );
}

/**
 * Pack elements of a binary-valued array into bits in a `Uint8Array` (NumPy `packbits`).
 *
 * Nonzero entries become `1`-bits, zeros become `0`-bits, and partial final bytes are zero-padded.
 *
 * @param a - Binary-valued Array, typed array, or Matrix.
 * @param options - Optional `{ axis, bitorder }` (`bitorder` defaults to `'big'`).
 * @returns `Uint8Array` when `axis` is omitted, or nested `number[][]` when packing along a 2-D axis.
 * @throws TypeError on invalid input type; RangeError on invalid `bitorder` or `axis`.
 */
export function packbits(a: unknown, options?: PackbitsOptions): Uint8Array | number[][] {
  const bitorder = validateBitorder(options?.bitorder);
  if (options?.axis === undefined) {
    return pack1D(flattenNumbers(a, 'packbits'), bitorder);
  }
  const rows = to2DNumbers(a, 'packbits');
  const axis = options.axis < 0 ? options.axis + 2 : options.axis;
  if (axis !== 0 && axis !== 1) {
    throw new RangeError(`packbits: axis ${options.axis} out of bounds for 2-D array`);
  }
  if (axis === 1) {
    return rows.map((row) => Array.from(pack1D(row, bitorder)));
  }
  const nRows = rows.length;
  const nCols = nRows > 0 ? rows[0].length : 0;
  const packedRows = Math.ceil(nRows / 8);
  const out: number[][] = Array.from({ length: packedRows }, () =>
    new Array<number>(nCols).fill(0)
  );
  for (let j = 0; j < nCols; j++) {
    const col = new Array<number>(nRows);
    for (let i = 0; i < nRows; i++) col[i] = rows[i][j];
    const packed = pack1D(col, bitorder);
    for (let r = 0; r < packedRows; r++) out[r][j] = packed[r];
  }
  return out;
}

function unpack1D(bytes: readonly number[], bitorder: BitOrder, count?: number): Uint8Array {
  for (const b of bytes) {
    if (!Number.isInteger(b) || b < 0 || b > 255) {
      throw new RangeError(`unpackbits: byte values must be integers in [0, 255] (got ${b})`);
    }
  }
  const total = bytes.length * 8;
  let targetLen = total;
  if (count !== undefined) {
    if (!Number.isInteger(count)) {
      throw new RangeError(`unpackbits: count must be an integer (got ${count})`);
    }
    if (count < 0) {
      if (-count > total) {
        throw new RangeError('unpackbits: -count larger than number of elements');
      }
      targetLen = total + count;
    } else {
      targetLen = count;
    }
  }
  const out = new Uint8Array(targetLen);
  const limit = Math.min(total, targetLen);
  for (let i = 0; i < limit; i++) {
    const byteVal = bytes[i >> 3];
    const bitIdx = i & 7;
    out[i] = bitorder === 'big' ? (byteVal >> (7 - bitIdx)) & 1 : (byteVal >> bitIdx) & 1;
  }
  return out;
}

/**
 * Unpack elements of a `uint8` array into a binary-valued output array (NumPy `unpackbits`).
 *
 * @param a - Byte-valued `Uint8Array`, Array, or Matrix with entries in `0..255`.
 * @param options - Optional `{ axis, count, bitorder }`.
 * @returns `Uint8Array` of `0`s and `1`s (or `number[][]` when unpacking along a 2-D axis).
 * @throws TypeError on invalid input type; RangeError on invalid byte, `bitorder`, `axis`, or `count`.
 */
export function unpackbits(a: unknown, options?: UnpackbitsOptions): Uint8Array | number[][] {
  const bitorder = validateBitorder(options?.bitorder);
  const count = options?.count;
  if (options?.axis === undefined) {
    return unpack1D(flattenNumbers(a, 'unpackbits'), bitorder, count);
  }
  const rows = to2DNumbers(a, 'unpackbits');
  const axis = options.axis < 0 ? options.axis + 2 : options.axis;
  if (axis !== 0 && axis !== 1) {
    throw new RangeError(`unpackbits: axis ${options.axis} out of bounds for 2-D array`);
  }
  if (axis === 1) {
    return rows.map((row) => Array.from(unpack1D(row, bitorder, count)));
  }
  const nRows = rows.length;
  const nCols = nRows > 0 ? rows[0].length : 0;
  const unpackedCols: Uint8Array[] = [];
  for (let j = 0; j < nCols; j++) {
    const col = new Array<number>(nRows);
    for (let i = 0; i < nRows; i++) col[i] = rows[i][j];
    unpackedCols.push(unpack1D(col, bitorder, count));
  }
  const outRows = unpackedCols.length > 0 ? unpackedCols[0].length : 0;
  return Array.from({ length: outRows }, (_, r) =>
    Array.from({ length: nCols }, (_, c) => unpackedCols[c][r])
  );
}

// =============================================================================
// heaviside (NumPy heaviside step function)
// =============================================================================

function heavisideNumber(x1: f64, x2: f64): f64 {
  if (Number.isNaN(x1)) return NaN;
  if (x1 < 0) return 0;
  if (x1 > 0) return 1;
  return x2;
}

const heavisideHolder: { fn?: ScalarOp } = {};

/**
 * Compute the Heaviside step function (NumPy `heaviside`).
 *
 * Returns `0` for `x1 < 0`, `x2` for `x1 === 0`, `1` for `x1 > 0`, and `NaN` when `x1` is `NaN`.
 *
 * @param x1 - Input value(s).
 * @param x2 - Value(s) at `x1 === 0`.
 * @returns Step value(s) with NumPy broadcasting.
 */
export const heaviside = mathTyped('heaviside', {
  number: (x1: f64): f64 => heavisideNumber(x1, 0.5),
  Fraction: (x1: Fraction): Fraction =>
    x1.isZero() ? new Fraction(1, 2) : new Fraction(x1.isNegative() ? 0 : 1),
  BigNumber: (x1: BigNumber): BigNumber => {
    if (x1.isNaN()) return BigNumber.fromNumber(NaN);
    if (x1.isZero()) return new BigNumber(0.5);
    return new BigNumber(x1.isNegative() ? 0 : 1);
  },
  'Float64Array | Array | Matrix': (a: unknown): unknown => {
    if (a instanceof Float64Array) return f64Unary(a, (v) => heavisideNumber(v, 0.5));
    const raw = isUfuncMatrixLike(a) ? (a.toArray() as unknown[]) : (a as unknown[]);
    const mapped = deepMapArray(raw, (v) => heaviside(v, 0.5));
    return isUfuncMatrixLike(a) ? wrapMatrixResult(a, mapped) : mapped;
  },
  'number, number': (x1: f64, x2: f64): f64 => heavisideNumber(x1, x2),
  'Fraction, Fraction': (x1: Fraction, x2: Fraction): Fraction =>
    x1.isZero() ? x2 : new Fraction(x1.isNegative() ? 0 : 1),
  'BigNumber, BigNumber': (x1: BigNumber, x2: BigNumber): BigNumber => {
    if (x1.isNaN()) return BigNumber.fromNumber(NaN);
    if (x1.isZero()) return x2;
    return new BigNumber(x1.isNegative() ? 0 : 1);
  },
  ...buildBinaryCollectionRows(heavisideHolder, heavisideNumber, [
    'number',
    'Fraction',
    'BigNumber',
  ]),
});
heavisideHolder.fn = heaviside as ScalarOp;

// =============================================================================
// boole & unitize (Mathematica Boole / Unitize)
// =============================================================================

/**
 * Convert `true` to `1` and `false` to `0`, element-wise (Mathematica `Boole`).
 *
 * A SparseMatrix stores numbers only, so it holds a boolean as `0` or `1` (the
 * form of a sparse boolean result); its entries read as booleans by truth value.
 *
 * @param x - Boolean, Array of booleans, or Matrix of booleans.
 * @returns `1` or `0` (or collection of the same shape).
 */
export const boole = mathTyped('boole', {
  boolean: (x: boolean): number => (x ? 1 : 0),
  Array: (a: unknown[]): unknown[] => deepMapArray(a, (item) => boole(item as boolean)),
  DenseMatrix: (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => boole(item as boolean)),
  SparseMatrix: (m: UfuncMatrixLike): unknown =>
    mapMatrixLeaves(m, (item) => boole(typeof item === 'number' ? item !== 0 : item)),
});

function unitizeNumber(x: f64): f64 {
  if (Number.isNaN(x)) return NaN;
  return x === 0 ? 0 : 1;
}

/**
 * Return `0` when `x === 0` and `1` when `x !== 0`, element-wise (Mathematica `Unitize`).
 *
 * Propagates `NaN`.
 *
 * @param x - Number, bigint, BigNumber, Fraction, Complex, Float64Array, Array, or Matrix.
 * @returns `0` or `1` (or `NaN` for `NaN`).
 */
export const unitize = mathTyped('unitize', {
  number: (x: f64): f64 => unitizeNumber(x),
  bigint: (x: i64): number => (x === 0n ? 0 : 1),
  Fraction: (x: Fraction): number => (x.isZero() ? 0 : 1),
  BigNumber: (x: BigNumber): f64 => (x.isNaN() ? NaN : x.isZero() ? 0 : 1),
  Complex: (z: Complex): f64 =>
    Number.isNaN(z.re) || Number.isNaN(z.im) ? NaN : z.re === 0 && z.im === 0 ? 0 : 1,
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, unitizeNumber),
  'Array | Matrix': unaryCollection({ real: unitizeNumber }),
});

// =============================================================================
// rescale (Mathematica Rescale)
// =============================================================================

function rescaleScalar(x: f64, lo: f64, hi: f64, yLo: f64, yHi: f64): f64 {
  if (
    Number.isNaN(x) ||
    Number.isNaN(lo) ||
    Number.isNaN(hi) ||
    Number.isNaN(yLo) ||
    Number.isNaN(yHi)
  ) {
    return NaN;
  }
  if (lo === hi) return x === lo ? (yLo + yHi) / 2 : NaN;
  return yLo + ((x - lo) / (hi - lo)) * (yHi - yLo);
}

function parseBounds(bounds: readonly unknown[], label: string): [f64, f64] {
  if (bounds.length !== 2 || typeof bounds[0] !== 'number' || typeof bounds[1] !== 'number') {
    throw new TypeError(`rescale: ${label} must be a 2-element numeric array [min, max]`);
  }
  return [bounds[0], bounds[1]];
}

function minMaxNested(arr: readonly unknown[]): [f64, f64] {
  let lo = Infinity;
  let hi = -Infinity;
  const visit = (v: unknown): void => {
    if (Array.isArray(v)) {
      for (const item of v) visit(item);
    } else if (typeof v === 'number') {
      if (Number.isNaN(v)) {
        lo = NaN;
        hi = NaN;
      } else if (!Number.isNaN(lo)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    } else {
      throw new TypeError('rescale: expected numeric elements');
    }
  };
  visit(arr);
  return [lo, hi];
}

function rescaleCollection(
  input: unknown,
  domain?: [f64, f64],
  range: [f64, f64] = [0, 1]
): unknown {
  if (input instanceof Float64Array) {
    if (input.length === 0) return new Float64Array(0);
    let lo: f64;
    let hi: f64;
    if (domain) {
      [lo, hi] = domain;
    } else {
      lo = Infinity;
      hi = -Infinity;
      for (let i = 0; i < input.length; i++) {
        const v = input[i];
        if (Number.isNaN(v)) {
          lo = NaN;
          hi = NaN;
          break;
        }
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    return f64Unary(input, (v) => rescaleScalar(v, lo, hi, range[0], range[1]));
  }
  const raw = isUfuncMatrixLike(input) ? (input.toArray() as unknown[]) : (input as unknown[]);
  if (raw.length === 0) return isUfuncMatrixLike(input) ? wrapMatrixResult(input, []) : [];
  const [lo, hi] = domain ?? minMaxNested(raw);
  const mapped = deepMapArray(raw, (v) => {
    if (typeof v !== 'number') throw new TypeError('rescale: expected numeric elements');
    return rescaleScalar(v, lo, hi, range[0], range[1]);
  });
  return isUfuncMatrixLike(input) ? wrapMatrixResult(input, mapped) : mapped;
}

/**
 * Rescale values linearly from `[min, max]` to `[ymin, ymax]` (Mathematica `Rescale`).
 *
 * - `rescale(list)` maps `[min(list), max(list)]` to `[0, 1]`.
 * - `rescale(x, [min, max])` maps `[min, max]` to `[0, 1]`.
 * - `rescale(x, [min, max], [ymin, ymax])` maps `[min, max]` to `[ymin, ymax]`.
 *
 * @param x - Number, Float64Array, Array, or Matrix.
 * @param domain - Optional `[min, max]` source interval.
 * @param range - Optional `[ymin, ymax]` target interval (default `[0, 1]`).
 * @returns Rescaled scalar or collection.
 */
export const rescale = mathTyped('rescale', {
  'number, Array': (x: f64, domain: unknown[]): f64 => {
    const [lo, hi] = parseBounds(domain, 'domain');
    return rescaleScalar(x, lo, hi, 0, 1);
  },
  'number, Array, Array': (x: f64, domain: unknown[], range: unknown[]): f64 => {
    const [lo, hi] = parseBounds(domain, 'domain');
    const [yLo, yHi] = parseBounds(range, 'range');
    return rescaleScalar(x, lo, hi, yLo, yHi);
  },
  'Float64Array | Array | Matrix': (a: unknown): unknown => rescaleCollection(a),
  'Float64Array | Array | Matrix, Array': (a: unknown, domain: unknown[]): unknown =>
    rescaleCollection(a, parseBounds(domain, 'domain')),
  'Float64Array | Array | Matrix, Array, Array': (
    a: unknown,
    domain: unknown[],
    range: unknown[]
  ): unknown => rescaleCollection(a, parseBounds(domain, 'domain'), parseBounds(range, 'range')),
  'Float64Array | Array | Matrix, Object': (a: unknown, opts: Record<string, unknown>): unknown =>
    rescaleMatlabBounds(a, 0, 1, opts),
  'Float64Array | Array | Matrix, number, number': (a: unknown, lower: f64, upper: f64): unknown =>
    rescaleMatlabBounds(a, lower, upper),
  'Float64Array | Array | Matrix, number, number, Object': (
    a: unknown,
    lower: f64,
    upper: f64,
    opts: Record<string, unknown>
  ): unknown => rescaleMatlabBounds(a, lower, upper, opts),
});

function rescaleMatlabBounds(
  input: unknown,
  lower: f64,
  upper: f64,
  opts?: Record<string, unknown>
): unknown {
  if (Number.isNaN(lower) || Number.isNaN(upper)) {
    throw new TypeError('rescale: lower and upper bounds must be numbers');
  }
  if (lower > upper) {
    throw new RangeError('rescale: lower bound must be <= upper bound');
  }
  const optMin = opts?.inputMin;
  const optMax = opts?.inputMax;
  if (optMin !== undefined && typeof optMin !== 'number') {
    throw new TypeError('rescale: inputMin must be a number');
  }
  if (optMax !== undefined && typeof optMax !== 'number') {
    throw new TypeError('rescale: inputMax must be a number');
  }
  let dataMin = Infinity;
  let dataMax = -Infinity;
  const raw =
    input instanceof Float64Array
      ? input
      : isUfuncMatrixLike(input)
        ? (input.toArray() as unknown[])
        : (input as unknown[]);
  const scan = (v: unknown): void => {
    if (v instanceof Float64Array) {
      for (let i = 0; i < v.length; i++) {
        const val = v[i];
        if (!Number.isNaN(val)) {
          if (val < dataMin) dataMin = val;
          if (val > dataMax) dataMax = val;
        }
      }
    } else if (Array.isArray(v)) {
      for (let i = 0; i < v.length; i++) scan(v[i]);
    } else if (typeof v === 'number') {
      if (!Number.isNaN(v)) {
        if (v < dataMin) dataMin = v;
        if (v > dataMax) dataMax = v;
      }
    } else {
      throw new TypeError('rescale: expected numeric elements');
    }
  };
  scan(raw);
  const inMin = optMin ?? dataMin;
  const inMax = optMax ?? dataMax;
  if (inMin > inMax) {
    throw new RangeError('rescale: inputMin must be <= inputMax');
  }
  const scaleOne = (v: f64): f64 => {
    if (Number.isNaN(v)) return NaN;
    const clamped = v < inMin ? inMin : v > inMax ? inMax : v;
    if (inMin === inMax) return lower;
    return lower + ((clamped - inMin) / (inMax - inMin)) * (upper - lower);
  };
  if (input instanceof Float64Array) return f64Unary(input, scaleOne);
  const mapped = deepMapArray(raw as unknown[], (v) => {
    if (typeof v !== 'number') throw new TypeError('rescale: expected numeric elements');
    return scaleOne(v);
  });
  return isUfuncMatrixLike(input) ? wrapMatrixResult(input, mapped) : mapped;
}

// =============================================================================
// ratios (Mathematica Ratios[list, k = 1])
// =============================================================================

function ratioPair(next: unknown, prev: unknown): unknown {
  if (typeof next === 'number' && typeof prev === 'number') return next / prev;
  if (isBigNumber(next) && isBigNumber(prev)) return next.div(prev);
  if (isFraction(next) && isFraction(prev)) return next.divide(prev);
  if (isComplex(next) && isComplex(prev)) return next.divide(prev);
  throw new TypeError(
    'ratios: elements must be uniform numbers, BigNumbers, Fractions, or Complex values'
  );
}

function ratiosOnce(items: readonly unknown[]): unknown[] {
  if (items.length <= 1) return [];
  const out = new Array<unknown>(items.length - 1);
  for (let i = 0; i < items.length - 1; i++) out[i] = ratioPair(items[i + 1], items[i]);
  return out;
}

/**
 * Compute successive ratios `[a[1]/a[0], a[2]/a[1], ...]` of a sequence (Mathematica `Ratios`).
 *
 * Pass `k` to apply `ratios` `k` times (`k = 0` returns a shallow copy).
 *
 * @param list - 1-D Array, Float64Array, or Matrix.
 * @param k - Non-negative integer order (default `1`).
 * @returns Sequence of successive ratios.
 * @throws RangeError when `k` is negative or not an integer; TypeError on invalid input.
 */
export function ratios(list: unknown, k: number = 1): unknown[] | Float64Array {
  if (!Number.isInteger(k) || k < 0) {
    throw new RangeError(`ratios: order k must be a non-negative integer (got ${k})`);
  }
  if (list instanceof Float64Array) {
    let cur = list;
    for (let step = 0; step < k; step++) {
      if (cur.length <= 1) return new Float64Array(0);
      const next = new Float64Array(cur.length - 1);
      for (let i = 0; i < next.length; i++) next[i] = cur[i + 1] / cur[i];
      cur = next;
    }
    return k === 0 ? new Float64Array(cur) : cur;
  }
  const raw = isUfuncMatrixLike(list) ? list.toArray() : list;
  if (!Array.isArray(raw)) {
    throw new TypeError('ratios: expected an Array, Float64Array, or Matrix');
  }
  let cur: unknown[] = raw.slice();
  for (let step = 0; step < k; step++) {
    cur = ratiosOnce(cur);
    if (cur.length === 0) break;
  }
  return cur;
}

// =============================================================================
// cantorStaircase (Mathematica CantorStaircase[x])
// =============================================================================

function cantorScalar(x: f64): f64 {
  if (Number.isNaN(x)) return NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  let v = x;
  let result = 0;
  let bit = 0.5;
  for (let i = 0; i < 55; i++) {
    const t = v * 3;
    if (t < 1) {
      v = t;
    } else if (t < 2) {
      result += bit;
      break;
    } else {
      result += bit;
      v = t - 2;
    }
    bit *= 0.5;
  }
  return result;
}

/**
 * Evaluate the Cantor function (Devil's staircase; Mathematica `CantorStaircase`).
 *
 * Returns `0` for `x <= 0`, `1` for `x >= 1`, `NaN` for `NaN`, and the ternary-to-binary
 * Cantor expansion on `(0, 1)`.
 *
 * @param x - Real scalar, Float64Array, Array, or Matrix.
 * @returns Cantor staircase value(s) in `[0, 1]`.
 */
export const cantorStaircase = mathTyped('cantorStaircase', {
  number: (x: f64): f64 => cantorScalar(x),
  Float64Array: (a: Float64Array): Float64Array => f64Unary(a, cantorScalar),
  'Array | Matrix': unaryCollection({ real: cantorScalar }),
});

// =============================================================================
// numericalOrder (Mathematica NumericalOrder[e1, e2])
// =============================================================================

function orderReal(a: f64, b: f64): f64 {
  if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
  return a < b ? 1 : a > b ? -1 : 0;
}

function orderComplex(a: Complex, b: Complex): f64 {
  if (Number.isNaN(a.re) || Number.isNaN(a.im) || Number.isNaN(b.re) || Number.isNaN(b.im)) {
    return NaN;
  }
  if (a.re !== b.re) return a.re < b.re ? 1 : -1;
  if (a.im !== b.im) return a.im < b.im ? 1 : -1;
  return 0;
}

/**
 * Mathematica canonical numerical ordering (`NumericalOrder[a, b]`).
 *
 * Returns `1` if `a < b`, `0` if `a == b`, and `-1` if `a > b` (note the opposite sign from `compare`).
 * Complex numbers are compared lexicographically by `(re, im)`.
 *
 * @param a - First value.
 * @param b - Second value.
 * @returns `1`, `0`, `-1`, or `NaN` if either operand is `NaN`.
 */
export const numericalOrder = mathTyped('numericalOrder', {
  'number, number': (a: f64, b: f64): f64 => orderReal(a, b),
  'bigint, bigint': (a: i64, b: i64): number => (a < b ? 1 : a > b ? -1 : 0),
  'Fraction, Fraction': (a: Fraction, b: Fraction): number => {
    const c = a.compare(b);
    return c < 0 ? 1 : c > 0 ? -1 : 0;
  },
  'BigNumber, BigNumber': (a: BigNumber, b: BigNumber): f64 => {
    if (a.isNaN() || b.isNaN()) return NaN;
    const c = a.cmp(b);
    return c < 0 ? 1 : c > 0 ? -1 : 0;
  },
  'Complex, Complex': (a: Complex, b: Complex): f64 => orderComplex(a, b),
  'Complex, number': (a: Complex, b: f64): f64 => orderComplex(a, Complex.fromNumber(b)),
  'number, Complex': (a: f64, b: Complex): f64 => orderComplex(Complex.fromNumber(a), b),
});

// =============================================================================
// functionInjective & functionSign (Mathematica FunctionInjective / FunctionSign)
// =============================================================================

/** Sampling options for {@link functionInjective} and {@link functionSign}. */
export interface FunctionAnalysisOptions {
  /** Number of grid sample points across the domain (default `257`). */
  samples?: number;
  /** Tolerance for distinguishing values (default `1e-12`). */
  tol?: number;
}

function sampleFunctionDomain(
  f: (x: number) => number,
  domain: [number, number],
  samples: number,
  fnName: string
): number[] {
  if (typeof f !== 'function') {
    throw new TypeError(`${fnName}: expected a function as the first argument`);
  }
  const [a, b] = domain;
  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
    throw new RangeError(`${fnName}: domain must be a finite interval [a, b] with a < b`);
  }
  if (!Number.isInteger(samples) || samples < 3) {
    throw new RangeError(`${fnName}: samples must be an integer >= 3`);
  }
  const ys = new Array<number>(samples);
  const step = (b - a) / (samples - 1);
  for (let i = 0; i < samples; i++) {
    ys[i] = f(i === samples - 1 ? b : a + i * step);
  }
  return ys;
}

/**
 * Numerically test whether a real univariate function `f` is injective (one-to-one) on `[a, b]`
 * (Mathematica `FunctionInjective`).
 *
 * Checks strict monotonicity and absence of output collisions across a dense sample grid.
 *
 * @param f - Real univariate function `x => y`.
 * @param domain - Finite interval `[a, b]` (default `[-10, 10]`).
 * @param options - Optional `{ samples, tol }`.
 * @returns `true` if `f` appears strictly injective on `[a, b]`, `false` otherwise.
 * @throws TypeError if `f` is not a function; RangeError if `domain` or `samples` is invalid.
 */
export function functionInjective(
  f: (x: number) => number,
  domain: [number, number] = [-10, 10],
  options?: FunctionAnalysisOptions
): boolean {
  const samples = options?.samples ?? 257;
  const tol = options?.tol ?? 1e-12;
  const ys = sampleFunctionDomain(f, domain, samples, 'functionInjective');
  let increasing = true;
  let decreasing = true;
  for (let i = 0; i < ys.length; i++) {
    if (Number.isNaN(ys[i])) return false;
    if (i > 0) {
      const diff = ys[i] - ys[i - 1];
      if (diff <= tol) increasing = false;
      if (diff >= -tol) decreasing = false;
    }
  }
  if (increasing || decreasing) return true;
  // For discontinuous functions (e.g. piecewise bijections), check for duplicate values after sorting.
  const sorted = ys.slice().sort((u, v) => u - v);
  for (let i = 1; i < sorted.length; i++) {
    if (Math.abs(sorted[i] - sorted[i - 1]) <= tol) return false;
  }
  // A continuous-looking function with a turning point is not injective on the interval.
  let signChanges = 0;
  let prevDir = 0;
  for (let i = 1; i < ys.length; i++) {
    const dir = ys[i] > ys[i - 1] ? 1 : -1;
    if (prevDir !== 0 && dir !== prevDir) signChanges++;
    prevDir = dir;
  }
  return signChanges === 0;
}

/**
 * Numerically determine the constant sign of a real univariate function `f` on `[a, b]`
 * (Mathematica `FunctionSign`).
 *
 * @param f - Real univariate function `x => y`.
 * @param domain - Finite interval `[a, b]` (default `[-10, 10]`).
 * @param options - Optional `{ samples, tol }`.
 * @returns `1` if strictly positive, `-1` if strictly negative, `0` if identically zero, or `null` if indeterminate/mixed.
 * @throws TypeError if `f` is not a function; RangeError if `domain` or `samples` is invalid.
 */
export function functionSign(
  f: (x: number) => number,
  domain: [number, number] = [-10, 10],
  options?: FunctionAnalysisOptions
): 1 | -1 | 0 | null {
  const samples = options?.samples ?? 257;
  const tol = options?.tol ?? 0;
  const ys = sampleFunctionDomain(f, domain, samples, 'functionSign');
  let hasPos = false;
  let hasNeg = false;
  let hasZero = false;
  for (const y of ys) {
    if (Number.isNaN(y)) return null;
    if (y > tol) hasPos = true;
    else if (y < -tol) hasNeg = true;
    else hasZero = true;
  }
  if (hasPos && !hasNeg && !hasZero) return 1;
  if (hasNeg && !hasPos && !hasZero) return -1;
  if (hasZero && !hasPos && !hasNeg) return 0;
  return null;
}
