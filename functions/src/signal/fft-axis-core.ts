/**
 * Minimal single-axis complex FFT engine built on {@link fftExactFloat64}.
 *
 * Kept separate from `nd-fft-core.ts` so `matrix-functions/spectral/{fft,ifft}`
 * only pull in the small 1-D axis machinery (not the N-D RFFT/HFFT engine),
 * preserving tight bundle budgets for `factories/internal`, `evaluate`, and `compat`.
 *
 * Internal. Not exported directly from the package barrel.
 *
 * @packageDocumentation
 */
import { boxedOfNative } from '@danielsimonjr/mathts-matrix/internal';
import { isMatrix } from '../shared/is.js';
import { assertAllocSize } from '../shared/limits.js';
import { fftExactFloat64 } from './transforms/fft-core-f64.js';

/** Normalization mode shared by all Fourier, cosine, sine, and Hartley transforms. */
export type FftNorm = 'backward' | 'ortho' | 'forward';

/** Split real/imaginary representation used by MathTS signal transforms. */
export interface ComplexSplit<T = unknown> {
  /** Real part (same shape as `im`). */
  re: T;
  /** Imaginary part (same shape as `re`). */
  im: T;
}

/** Options for 1-D (or single-axis) Fourier transforms (`rfft`, `irfft`, `hfft`, `ihfft`, `fft`, `ifft`). */
export interface Fft1DOptions {
  /** Length of the transformed axis (zero-padded or cropped). */
  n?: number;
  /** Axis over which to compute the transform (default `-1`, the last axis). */
  axis?: number;
  /** Normalization mode: `'backward'` (default), `'ortho'`, or `'forward'`. */
  norm?: FftNorm;
}

/** Flat row-major N-D complex tensor buffer. */
export interface NdComplexBuffer {
  /** Dimensions along each axis. */
  shape: number[];
  /** Flat row-major real parts. */
  re: Float64Array;
  /** Flat row-major imaginary parts. */
  im: Float64Array;
}

/** Flat row-major N-D real tensor buffer. */
export interface NdRealBuffer {
  /** Dimensions along each axis. */
  shape: number[];
  /** Flat row-major real values. */
  data: Float64Array;
}

/** Check whether a value is a plain options object (not null, array, typed array, or Matrix). */
export function isPlainObject(v: unknown): v is Record<string, unknown> {
  return (
    typeof v === 'object' &&
    v !== null &&
    !Array.isArray(v) &&
    !ArrayBuffer.isView(v) &&
    !isMatrix(v)
  );
}

/** Validate a normalization string (`'backward' | 'ortho' | 'forward'`). */
export function parseNorm(fn: string, norm: unknown): FftNorm {
  if (norm === undefined) return 'backward';
  if (norm === 'backward' || norm === 'ortho' || norm === 'forward') return norm;
  throw new RangeError(
    `${fn}: norm must be 'backward', 'ortho', or 'forward' (got ${String(norm)})`
  );
}

/**
 * Multiplier applied to the output of `fftExactFloat64(re, im, inverse)` to realize `norm`.
 * `fftExactFloat64(..., false)` is unscaled (factor 1); `fftExactFloat64(..., true)` already scales by `1/n`.
 */
export function normScale(n: number, norm: FftNorm, inverse: boolean): number {
  if (n <= 0) return 1;
  if (!inverse) {
    if (norm === 'ortho') return 1 / Math.sqrt(n);
    if (norm === 'forward') return 1 / n;
    return 1;
  }
  if (norm === 'ortho') return Math.sqrt(n);
  if (norm === 'forward') return n;
  return 1;
}

/** Validate an optional non-negative integer length `n`. */
export function checkNonNegInt(fn: string, label: string, value: unknown): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${label} must be a number (got ${typeof value})`);
  }
  if (!Number.isInteger(value) || value < 0) {
    throw new RangeError(`${fn}: ${label} must be a non-negative integer (got ${value})`);
  }
  assertAllocSize(fn, [value]);
  return value;
}

/** Normalize a possibly-negative axis index into `[0, ndim)`. */
export function normalizeSignalAxis(fn: string, axis: unknown, ndim: number): number {
  if (typeof axis !== 'number') {
    throw new TypeError(`${fn}: axis must be an integer (got ${typeof axis})`);
  }
  if (!Number.isInteger(axis)) {
    throw new RangeError(`${fn}: axis must be an integer (got ${axis})`);
  }
  const norm = axis < 0 ? axis + ndim : axis;
  if (norm < 0 || norm >= ndim) {
    throw new RangeError(`${fn}: axis ${axis} is out of bounds for ${ndim}-D input`);
  }
  return norm;
}

/** Parse positional or options-object arguments for 1-D FFT family functions. */
export function parseFft1DArgs(
  fn: string,
  arg1?: number | Fft1DOptions,
  arg2?: number | Fft1DOptions,
  arg3?: FftNorm
): { n?: number; axis?: number; norm: FftNorm } {
  let n: number | undefined;
  let axis: number | undefined;
  let normRaw: unknown;

  if (isPlainObject(arg1)) {
    n = checkNonNegInt(fn, 'n', arg1.n);
    if (arg1.axis !== undefined) {
      if (typeof arg1.axis !== 'number' || !Number.isInteger(arg1.axis)) {
        throw new RangeError(`${fn}: axis must be an integer (got ${String(arg1.axis)})`);
      }
      axis = arg1.axis;
    }
    normRaw = arg1.norm;
  } else {
    n = checkNonNegInt(fn, 'n', arg1);
    if (isPlainObject(arg2)) {
      if (arg2.n !== undefined && n === undefined) n = checkNonNegInt(fn, 'n', arg2.n);
      if (arg2.axis !== undefined) {
        if (typeof arg2.axis !== 'number' || !Number.isInteger(arg2.axis)) {
          throw new RangeError(`${fn}: axis must be an integer (got ${String(arg2.axis)})`);
        }
        axis = arg2.axis;
      }
      normRaw = arg2.norm;
    } else {
      if (arg2 !== undefined) {
        if (typeof arg2 !== 'number' || !Number.isInteger(arg2)) {
          throw new RangeError(`${fn}: axis must be an integer (got ${String(arg2)})`);
        }
        axis = arg2;
      }
      normRaw = arg3;
    }
  }

  return { n, axis, norm: parseNorm(fn, normRaw) };
}

/** Unwrap Matrix (native or mathjs) or TypedArray to a plain nested array. */
export function unwrapToNestedArray(fn: string, x: unknown): unknown[] {
  const boxed = boxedOfNative(x);
  const data = isMatrix(boxed) ? (boxed as { valueOf(): unknown }).valueOf() : boxed;
  if (ArrayBuffer.isView(data) && !(data instanceof DataView)) {
    return Array.from(data as ArrayBufferView & ArrayLike<unknown>);
  }
  if (!Array.isArray(data)) {
    throw new TypeError(`${fn}: expected an array or Matrix (got ${typeof data})`);
  }
  return data;
}

/** Determine and validate the rectangular shape of a nested JS array (supports typed-array rows). */
export function inferShape(fn: string, arr: unknown[]): number[] {
  const shape: number[] = [];
  let cur: unknown = arr;
  while (Array.isArray(cur) || (ArrayBuffer.isView(cur) && !(cur instanceof DataView))) {
    const len = (cur as ArrayLike<unknown>).length;
    shape.push(len);
    if (len === 0) break;
    cur = (cur as ArrayLike<unknown>)[0];
  }

  function checkLevel(node: unknown, depth: number): void {
    const expected = shape[depth];
    const isSeq = Array.isArray(node) || (ArrayBuffer.isView(node) && !(node instanceof DataView));
    if (!isSeq) {
      throw new RangeError(`${fn}: ragged array at dimension ${depth}`);
    }
    const seq = node as ArrayLike<unknown>;
    if (seq.length !== expected) {
      throw new RangeError(
        `${fn}: ragged array at dimension ${depth} (expected length ${expected}, got ${seq.length})`
      );
    }
    if (depth + 1 < shape.length) {
      for (let i = 0; i < expected; i++) {
        checkLevel(seq[i], depth + 1);
      }
    } else if (expected > 0) {
      for (let i = 0; i < expected; i++) {
        const leaf = seq[i];
        if (Array.isArray(leaf) || (ArrayBuffer.isView(leaf) && !(leaf instanceof DataView))) {
          throw new RangeError(`${fn}: ragged array (unexpected nested sequence at leaf)`);
        }
      }
    }
  }

  checkLevel(arr, 0);
  return shape;
}

/** Total element count of a shape. */
export function shapeSize(shape: readonly number[]): number {
  let total = 1;
  for (let i = 0; i < shape.length; i++) total *= shape[i];
  return total;
}

/** Read a scalar leaf as `{ re, im }` (accepts number or `{ re, im }` complex object). */
function readComplexLeaf(fn: string, leaf: unknown): { re: number; im: number } {
  if (typeof leaf === 'number') return { re: leaf, im: 0 };
  if (
    typeof leaf === 'object' &&
    leaf !== null &&
    're' in leaf &&
    'im' in leaf &&
    typeof (leaf as { re: unknown }).re === 'number' &&
    typeof (leaf as { im: unknown }).im === 'number'
  ) {
    const c = leaf as { re: number; im: number };
    return { re: c.re, im: c.im };
  }
  throw new TypeError(`${fn}: expected numeric or complex elements (got ${typeof leaf})`);
}

/** Read a nested array / Matrix / TypedArray of real numbers into a flat row-major N-D buffer. */
export function unwrapRealND(fn: string, x: unknown): NdRealBuffer {
  const arr = unwrapToNestedArray(fn, x);
  const shape = inferShape(fn, arr);
  const total = shapeSize(shape);
  assertAllocSize(fn, shape);
  const data = new Float64Array(total);
  if (total === 0) return { shape, data };

  let offset = 0;
  function fill(node: unknown, depth: number): void {
    const seq = node as ArrayLike<unknown>;
    const len = shape[depth];
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        const v = seq[i];
        if (typeof v !== 'number') {
          throw new TypeError(`${fn}: expected real numeric elements (got ${typeof v})`);
        }
        data[offset++] = v;
      }
    } else {
      for (let i = 0; i < len; i++) fill(seq[i], depth + 1);
    }
  }
  fill(arr, 0);
  return { shape, data };
}

/**
 * Read a complex N-D input — either `{ re, im }` split arrays/Matrices or a nested
 * array/Matrix/TypedArray of numbers / `{ re, im }` Complex objects — into flat buffers.
 */
export function unwrapComplexND(fn: string, x: unknown): NdComplexBuffer {
  if (isPlainObject(x) && 're' in x && 'im' in x) {
    const reBuf = unwrapRealND(fn, x.re);
    const imBuf = unwrapRealND(fn, x.im);
    if (
      reBuf.shape.length !== imBuf.shape.length ||
      reBuf.shape.some((d, i) => d !== imBuf.shape[i])
    ) {
      throw new RangeError(
        `${fn}: real shape [${reBuf.shape.join(', ')}] does not match imaginary shape [${imBuf.shape.join(', ')}]`
      );
    }
    return { shape: reBuf.shape, re: reBuf.data, im: imBuf.data };
  }

  const arr = unwrapToNestedArray(fn, x);
  const shape = inferShape(fn, arr);
  const total = shapeSize(shape);
  assertAllocSize(fn, shape);
  const re = new Float64Array(total);
  const im = new Float64Array(total);
  if (total === 0) return { shape, re, im };

  let offset = 0;
  function fill(node: unknown, depth: number): void {
    const seq = node as ArrayLike<unknown>;
    const len = shape[depth];
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) {
        const c = readComplexLeaf(fn, seq[i]);
        re[offset] = c.re;
        im[offset] = c.im;
        offset++;
      }
    } else {
      for (let i = 0; i < len; i++) fill(seq[i], depth + 1);
    }
  }
  fill(arr, 0);
  return { shape, re, im };
}

/** Compute `(outer, axisLen, inner)` strides around `axis`. */
export function axisStrides(
  shape: readonly number[],
  axis: number
): {
  outer: number;
  axisLen: number;
  inner: number;
} {
  let outer = 1;
  for (let i = 0; i < axis; i++) outer *= shape[i];
  const axisLen = shape[axis];
  let inner = 1;
  for (let i = axis + 1; i < shape.length; i++) inner *= shape[i];
  return { outer, axisLen, inner };
}

/** Transform a single axis of a complex N-D buffer using `fftExactFloat64`. */
export function transformAxisComplex(
  buf: NdComplexBuffer,
  axis: number,
  targetLen: number,
  inverse: boolean,
  norm: FftNorm
): NdComplexBuffer {
  const { outer, axisLen, inner } = axisStrides(buf.shape, axis);
  const outShape = buf.shape.slice();
  outShape[axis] = targetLen;
  const total = outer * targetLen * inner;
  const outRe = new Float64Array(total);
  const outIm = new Float64Array(total);
  if (total === 0) return { shape: outShape, re: outRe, im: outIm };

  const scale = normScale(targetLen, norm, inverse);
  const copyLen = Math.min(axisLen, targetLen);
  const laneRe = new Float64Array(targetLen);
  const laneIm = new Float64Array(targetLen);

  for (let o = 0; o < outer; o++) {
    const inOuter = o * axisLen * inner;
    const outOuter = o * targetLen * inner;
    for (let i = 0; i < inner; i++) {
      let hasNaN = false;
      for (let k = 0; k < copyLen; k++) {
        const idx = inOuter + k * inner + i;
        const r = buf.re[idx];
        const m = buf.im[idx];
        laneRe[k] = r;
        laneIm[k] = m;
        if (r !== r || m !== m) hasNaN = true;
      }
      for (let k = copyLen; k < targetLen; k++) {
        laneRe[k] = 0;
        laneIm[k] = 0;
      }
      if (hasNaN) {
        for (let k = 0; k < targetLen; k++) {
          const outIdx = outOuter + k * inner + i;
          outRe[outIdx] = NaN;
          outIm[outIdx] = NaN;
        }
      } else {
        const spec = fftExactFloat64(laneRe, laneIm, inverse);
        for (let k = 0; k < targetLen; k++) {
          const outIdx = outOuter + k * inner + i;
          outRe[outIdx] = spec.real[k] * scale;
          outIm[outIdx] = spec.imag[k] * scale;
        }
      }
    }
  }

  return { shape: outShape, re: outRe, im: outIm };
}

/** Reshape a flat N-D complex buffer into nested arrays of boxed Complex values. */
export function boxComplexND(
  buf: NdComplexBuffer,
  makeComplex: (re: number, im: number) => unknown
): unknown[] {
  let offset = 0;
  function build(depth: number): unknown[] {
    const len = buf.shape[depth];
    if (depth === buf.shape.length - 1) {
      const out = new Array<unknown>(len);
      for (let i = 0; i < len; i++) {
        out[i] = makeComplex(buf.re[offset], buf.im[offset]);
        offset++;
      }
      return out;
    }
    const out = new Array<unknown>(len);
    for (let i = 0; i < len; i++) out[i] = build(depth + 1);
    return out;
  }
  return build(0);
}

/**
 * Run a 1-D (single-axis) forward or inverse FFT returning nested boxed Complex arrays,
 * shared by the extended native `fft` and `ifft` factories.
 */
export function runBoxedFft1D(
  fn: string,
  input: unknown,
  inverse: boolean,
  makeComplex: (re: number, im: number) => unknown,
  arg1?: number | Fft1DOptions,
  arg2?: number | Fft1DOptions,
  arg3?: FftNorm
): unknown[] {
  const { n, axis, norm } = parseFft1DArgs(fn, arg1, arg2, arg3);
  const buf = unwrapComplexND(fn, input);
  const ax = normalizeSignalAxis(fn, axis ?? -1, buf.shape.length);
  const targetLen = n ?? buf.shape[ax];
  const out = transformAxisComplex(buf, ax, targetLen, inverse, norm);
  return boxComplexND(out, makeComplex);
}
