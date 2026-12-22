/**
 * Shared axis normalization, NumPy 2.5.5 ordering/comparison, index-mode
 * clamping/wrapping, and IEEE-754 round-half-to-even helpers for ndarray
 * operations in `@danielsimonjr/mathts-tensor`.
 *
 * Kept free of `Tensor.ts` imports so all ndarray kernels remain acyclic.
 */

import { isComplex } from '@danielsimonjr/mathts-core';
import {
  isBigIntDtype,
  isComplexDtype,
  readLogicalElement,
  scalarToNumber,
  type TensorDtype,
  type TensorScalarValue,
  type TensorTypedArray,
} from '../../dtype-core.js';

/** Out-of-bounds index handling mode (NumPy `'raise' | 'wrap' | 'clip'`). */
export type IndexMode = 'raise' | 'wrap' | 'clip';

/** Sorting algorithm tag accepted by `sort` and `argsort` (NumPy-aligned). */
export type SortKind = 'stable' | 'mergesort' | 'quicksort' | 'heapsort';

/** Options for sorting operations (`Tensor.sort`, `Tensor.argsort`, `argsort`). */
export interface SortOptions {
  /** Sorting algorithm tag; MathTS always executes a stable merge sort (NaN last). */
  readonly kind?: SortKind;
}

/** Validate an {@link IndexMode} string and throw `TypeError` on unknown values. */
export function validateIndexMode(mode: unknown, opName: string): IndexMode {
  if (mode === 'raise' || mode === 'wrap' || mode === 'clip') {
    return mode;
  }
  throw new TypeError(
    `${opName}: mode must be 'raise', 'wrap', or 'clip', got ${JSON.stringify(mode)}`
  );
}

/** Validate a {@link SortKind} string when supplied. */
export function validateSortKind(kind: unknown, opName: string): SortKind {
  if (kind === undefined) return 'stable';
  if (kind === 'stable' || kind === 'mergesort' || kind === 'quicksort' || kind === 'heapsort') {
    return kind;
  }
  throw new TypeError(
    `${opName}: kind must be 'stable', 'mergesort', 'quicksort', or 'heapsort', got ${JSON.stringify(kind)}`
  );
}

/**
 * Normalize a single axis index into `[0, rank)` with negative-axis wrapping.
 * Throws `TypeError` for non-integers and `RangeError` for out-of-range axes.
 */
export function normalizeAxis(axis: number, rank: number, opName: string): number {
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError(`${opName}: axis must be an integer, got ${String(axis)}`);
  }
  const norm = axis < 0 ? axis + rank : axis;
  if (norm < 0 || norm >= rank) {
    throw new RangeError(`${opName}: axis ${axis} is out of bounds for tensor of rank ${rank}`);
  }
  return norm;
}

/**
 * Normalize `axis` (`undefined` ⇒ all axes, single integer, or array of unique
 * integers, supporting negative axes) into an array of unique axes in `[0, rank)`.
 */
export function normalizeAxes(
  axis: number | ReadonlyArray<number> | undefined,
  rank: number,
  opName: string
): number[] {
  if (axis === undefined) {
    return Array.from({ length: rank }, (_, i) => i);
  }
  if (typeof axis === 'number') {
    return [normalizeAxis(axis, rank, opName)];
  }
  if (!Array.isArray(axis)) {
    throw new TypeError(`${opName}: axis must be an integer or array of integers`);
  }
  const seen = new Set<number>();
  const out: number[] = [];
  for (const ax of axis) {
    const norm = normalizeAxis(ax, rank, opName);
    if (seen.has(norm)) {
      throw new RangeError(`${opName}: duplicate axis ${norm}`);
    }
    seen.add(norm);
    out.push(norm);
  }
  return out;
}

/**
 * Normalize an integer index against `dim` under NumPy's `mode`.
 * `allowNegativeInRaise` is `true` for `take`/`put` and `false` for `choose`.
 */
export function resolveIndex(
  rawIdx: number,
  dim: number,
  mode: IndexMode,
  allowNegativeInRaise: boolean,
  opName: string
): number {
  if (typeof rawIdx !== 'number' || !Number.isInteger(rawIdx)) {
    throw new TypeError(`${opName}: index must be an integer, got ${String(rawIdx)}`);
  }
  if (dim <= 0) {
    throw new RangeError(`${opName}: cannot index into an empty axis of size 0`);
  }
  if (mode === 'wrap') {
    const m = rawIdx % dim;
    return m < 0 ? m + dim : m;
  }
  if (mode === 'clip') {
    if (rawIdx < 0) return 0;
    if (rawIdx >= dim) return dim - 1;
    return rawIdx;
  }
  const norm = allowNegativeInRaise && rawIdx < 0 ? rawIdx + dim : rawIdx;
  if (norm < 0 || norm >= dim) {
    throw new RangeError(`${opName}: index ${rawIdx} is out of bounds for axis with size ${dim}`);
  }
  return norm;
}

/** True iff `v` is `NaN` (or a `Complex` with a `NaN` real or imaginary component). */
export function isScalarNaN(v: TensorScalarValue): boolean {
  if (typeof v === 'number') return Number.isNaN(v);
  if (isComplex(v)) return Number.isNaN(v.re) || Number.isNaN(v.im);
  return false;
}

function complexNaNRank(re: number, im: number): number {
  const rNaN = Number.isNaN(re);
  const iNaN = Number.isNaN(im);
  if (!rNaN && !iNaN) return 0;
  if (!rNaN && iNaN) return 1;
  if (rNaN && !iNaN) return 2;
  return 3;
}

/**
 * Compare two logical tensor scalar values using NumPy 2.5.5 total ordering
 * (ascending, `-0 == +0`, `NaN` last; complex lexicographic `(re, im)` with
 * `(finite, NaN) < (NaN, finite) < (NaN, NaN)`).
 */
export function compareScalars(a: TensorScalarValue, b: TensorScalarValue): number {
  if (typeof a === 'number' && typeof b === 'number') {
    const aNaN = Number.isNaN(a);
    const bNaN = Number.isNaN(b);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;
    if (bNaN) return -1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'bigint' && typeof b === 'bigint') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return a === b ? 0 : a ? 1 : -1;
  }
  if (isComplex(a) || isComplex(b)) {
    const ar = isComplex(a) ? a.re : scalarToNumber(a);
    const ai = isComplex(a) ? a.im : 0;
    const br = isComplex(b) ? b.re : scalarToNumber(b);
    const bi = isComplex(b) ? b.im : 0;
    const ra = complexNaNRank(ar, ai);
    const rb = complexNaNRank(br, bi);
    if (ra !== rb) return ra - rb;
    if (ra === 0) {
      if (ar !== br) return ar < br ? -1 : 1;
      return ai < bi ? -1 : ai > bi ? 1 : 0;
    }
    if (ra === 1) return ar < br ? -1 : ar > br ? 1 : 0;
    if (ra === 2) return ai < bi ? -1 : ai > bi ? 1 : 0;
    return 0;
  }
  const na = scalarToNumber(a);
  const nb = scalarToNumber(b);
  const aNaN = Number.isNaN(na);
  const bNaN = Number.isNaN(nb);
  if (aNaN && bNaN) return 0;
  if (aNaN) return 1;
  if (bNaN) return -1;
  return na < nb ? -1 : na > nb ? 1 : 0;
}

/**
 * Copy a single element at `srcIdx` from `src` (of `srcDtype`) to `dstIdx` in
 * `dst` (of the same `srcDtype`) without intermediate boxing where possible.
 */
export function copyElementSameDtype(
  dtype: TensorDtype,
  src: TensorTypedArray,
  srcIdx: number,
  dst: TensorTypedArray,
  dstIdx: number
): void {
  if (isComplexDtype(dtype)) {
    const s = src as Float32Array | Float64Array;
    const d = dst as Float32Array | Float64Array;
    d[dstIdx * 2] = s[srcIdx * 2]!;
    d[dstIdx * 2 + 1] = s[srcIdx * 2 + 1]!;
    return;
  }
  if (isBigIntDtype(dtype)) {
    const s = src as BigInt64Array | BigUint64Array;
    const d = dst as BigInt64Array | BigUint64Array;
    d[dstIdx] = s[srcIdx]!;
    return;
  }
  const s = src as Exclude<TensorTypedArray, BigInt64Array | BigUint64Array>;
  const d = dst as Exclude<TensorTypedArray, BigInt64Array | BigUint64Array>;
  d[dstIdx] = s[srcIdx]!;
}

/**
 * IEEE-754 round-half-to-even (banker's rounding), matching NumPy `np.round`.
 * Preserves `-0`, `NaN`, and `±Infinity`.
 */
export function roundHalfToEven(x: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  const ax = Math.abs(x);
  if (ax >= 4503599627370496) return x; // >= 2^52 is already an integer
  const fl = Math.floor(ax);
  const frac = ax - fl;
  let r: number;
  if (frac < 0.5) {
    r = fl;
  } else if (frac > 0.5) {
    r = fl + 1;
  } else {
    r = fl % 2 === 0 ? fl : fl + 1;
  }
  return x < 0 ? -r : r;
}

/**
 * Round `x` to `decimals` decimal places using IEEE-754 half-to-even rounding
 * (supports positive, zero, and negative `decimals`), matching NumPy 2.5.5.
 */
export function roundNumberDecimals(x: number, decimals: number): number {
  if (!Number.isFinite(x) || x === 0) return x;
  if (decimals === 0) return roundHalfToEven(x);
  if (decimals > 0) {
    const scale = Math.pow(10, decimals);
    if (!Number.isFinite(scale)) return x;
    const scaled = x * scale;
    if (!Number.isFinite(scaled)) return x;
    return roundHalfToEven(scaled) / scale;
  }
  const scale = Math.pow(10, -decimals);
  if (!Number.isFinite(scale)) return x < 0 ? -0 : 0;
  return roundHalfToEven(x / scale) * scale;
}

/**
 * Exact 64-bit `bigint` half-to-even rounding for negative `decimals`.
 */
export function roundBigIntDecimals(v: bigint, decimals: number): bigint {
  if (decimals >= 0 || v === 0n) return v;
  const pow = 10n ** BigInt(-decimals);
  const neg = v < 0n;
  const av = neg ? -v : v;
  const q = av / pow;
  const r = av % pow;
  const twiceR = r * 2n;
  let roundedQ = q;
  if (twiceR > pow || (twiceR === pow && (q & 1n) === 1n)) {
    roundedQ = q + 1n;
  }
  const res = roundedQ * pow;
  return neg ? -res : res;
}

/**
 * Extract a contiguous array of logical scalar values along one 1-D lane of a
 * contiguous buffer, given outer/inner loop geometry.
 */
export function readLane(
  dtype: TensorDtype,
  raw: TensorTypedArray,
  baseOffset: number,
  axisStride: number,
  axisLen: number
): TensorScalarValue[] {
  const lane = new Array<TensorScalarValue>(axisLen);
  for (let i = 0; i < axisLen; i++) {
    lane[i] = readLogicalElement(dtype, raw, baseOffset + i * axisStride);
  }
  return lane;
}
