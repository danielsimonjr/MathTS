/**
 * Shared N-D boundary extension helpers (`padIndex`, `normalizeBoundaryMode`)
 * and MATLAB-compatible `padarray`.
 *
 * Conventions follow `scipy.ndimage` 1.18.1 and MATLAB Image Processing Toolbox:
 * - `'reflect'` / `'symmetric'` / `'grid-mirror'`: `d c b a | a b c d | d c b a`
 * - `'mirror'`: `d c b | a b c d | c b a`
 * - `'nearest'` / `'replicate'`: `a a a a | a b c d | d d d d`
 * - `'wrap'` / `'circular'` / `'grid-wrap'`: `a b c d | a b c d | a b c d`
 * - `'constant'` / `'grid-constant'`: out-of-bounds reads constant `cval`
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type NDImage,
  computeImgStrides,
  flattenND,
  unflattenND,
} from './types.js';
import { assertAllocSize } from '../../shared/limits.js';

/** Padding direction for {@link padarray}. */
export type PadDirection = 'both' | 'pre' | 'post';

/** Pad value specification for {@link padarray}: constant fill number or boundary mode. */
export type PadValue = number | BoundaryMode;

/**
 * Normalizes a SciPy or MATLAB boundary mode name into one of the five canonical modes.
 *
 * @param fn - Calling function name for error messages
 * @param mode - Boundary extension mode
 * @returns Canonical boundary mode
 */
export function normalizeBoundaryMode(fn: string, mode: unknown): CanonicalBoundaryMode {
  switch (mode) {
    case 'reflect':
    case 'symmetric':
    case 'grid-mirror':
      return 'reflect';
    case 'constant':
    case 'grid-constant':
      return 'constant';
    case 'nearest':
    case 'replicate':
      return 'nearest';
    case 'mirror':
      return 'mirror';
    case 'wrap':
    case 'circular':
    case 'grid-wrap':
      return 'wrap';
    default:
      throw new TypeError(`${fn}: unsupported boundary mode "${String(mode)}"`);
  }
}

/**
 * Maps an out-of-bounds index `i` for an axis of length `n` into `[0, n - 1]`,
 * or returns `-1` for `'constant'` mode when `i` is outside `[0, n - 1]`.
 *
 * @param i - Signed integer index along the axis
 * @param n - Length of the axis (`n >= 1`)
 * @param mode - Canonical boundary extension mode
 * @returns Mapped valid index in `[0, n - 1]`, or `-1` for out-of-bounds in `'constant'` mode
 */
export function padIndex(i: number, n: number, mode: CanonicalBoundaryMode): number {
  if (i >= 0 && i < n) return i;
  if (mode === 'constant') return -1;
  if (n <= 1) return 0;
  if (mode === 'nearest') {
    return i < 0 ? 0 : n - 1;
  }
  if (mode === 'wrap') {
    const m = i % n;
    return m < 0 ? m + n : m;
  }
  if (mode === 'reflect') {
    const period = 2 * n;
    let m = i % period;
    if (m < 0) m += period;
    return m >= n ? period - 1 - m : m;
  }
  // mode === 'mirror' (whole-sample symmetric: period = 2*(n - 1))
  const period = 2 * (n - 1);
  let m = i % period;
  if (m < 0) m += period;
  return m >= n ? period - m : m;
}

/**
 * Samples a 1-D slice at signed coordinate `i` using the specified boundary mode and `cval`.
 */
export function sample1D(
  buf: Float64Array,
  offset: number,
  stride: number,
  n: number,
  i: number,
  mode: CanonicalBoundaryMode,
  cval: number
): number {
  const idx = padIndex(i, n, mode);
  if (idx < 0) return cval;
  return buf[offset + idx * stride]!;
}

/**
 * Pads an N-D numeric array along each axis (MATLAB `padarray` parity).
 *
 * Supports constant scalar padding as well as `'replicate'` (`'nearest'`),
 * `'symmetric'` (`'reflect'`), `'mirror'`, and `'circular'` (`'wrap'`) modes,
 * in `'both'`, `'pre'`, or `'post'` directions.
 *
 * @param input - Input N-D numeric array
 * @param padsize - Non-negative integer or per-axis array of pad widths
 * @param padval - Constant fill value (default `0`) or boundary mode name
 * @param direction - `'both'` (default), `'pre'`, or `'post'`
 * @returns Padded N-D numeric array
 */
export function padarray(
  input: NDImage,
  padsize: number | readonly number[],
  padval: PadValue = 0,
  direction: PadDirection = 'both'
): NDImage {
  const flat = flattenND('padarray', input);
  const { data, shape, strides } = flat;
  const ndim = shape.length;

  let pads: number[];
  if (typeof padsize === 'number') {
    if (!Number.isInteger(padsize) || padsize < 0) {
      throw new RangeError('padarray: padsize must be a non-negative integer');
    }
    pads = new Array<number>(ndim).fill(padsize);
  } else if (Array.isArray(padsize)) {
    if (padsize.length === 0 || padsize.length > ndim) {
      throw new RangeError(`padarray: padsize length must be between 1 and ${ndim}`);
    }
    pads = new Array<number>(ndim).fill(0);
    for (let d = 0; d < padsize.length; d++) {
      const p = padsize[d];
      if (typeof p !== 'number' || !Number.isInteger(p) || p < 0) {
        throw new RangeError(`padarray: padsize[${d}] must be a non-negative integer`);
      }
      pads[d] = p;
    }
  } else {
    throw new TypeError('padarray: padsize must be a non-negative integer or array of integers');
  }

  if (direction !== 'both' && direction !== 'pre' && direction !== 'post') {
    throw new TypeError(`padarray: invalid direction "${String(direction)}"`);
  }

  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padval === 'number') {
    mode = 'constant';
    cval = padval;
  } else {
    mode = normalizeBoundaryMode('padarray', padval);
  }

  const pre = new Array<number>(ndim);
  const outShape = new Array<number>(ndim);
  let outTotal = 1;
  for (let d = 0; d < ndim; d++) {
    const p = pads[d]!;
    const pPre = direction === 'post' ? 0 : p;
    const pPost = direction === 'pre' ? 0 : p;
    pre[d] = pPre;
    outShape[d] = shape[d]! + pPre + pPost;
    outTotal *= outShape[d]!;
  }
  assertAllocSize('padarray', outShape);

  // Handle empty input arrays cleanly
  const inEmpty = data.length === 0;
  if (inEmpty) {
    if (mode !== 'constant' && outTotal > 0) {
      throw new RangeError('padarray: cannot pad an empty array with a non-constant boundary mode');
    }
    const out = new Float64Array(outTotal);
    out.fill(cval);
    return unflattenND(out, outShape);
  }

  const outData = new Float64Array(outTotal);
  const outStrides = computeImgStrides(outShape);

  // Precompute mapped coordinate lookup tables along each axis
  const lut: Int32Array[] = new Array<Int32Array>(ndim);
  for (let d = 0; d < ndim; d++) {
    const outLen = outShape[d]!;
    const inLen = shape[d]!;
    const preOff = pre[d]!;
    const table = new Int32Array(outLen);
    for (let i = 0; i < outLen; i++) {
      table[i] = padIndex(i - preOff, inLen, mode);
    }
    lut[d] = table;
  }

  const fillAxis = (depth: number, outOffset: number, inOffset: number): void => {
    const outLen = outShape[depth]!;
    const outStride = outStrides[depth]!;
    const inStride = strides[depth]!;
    const table = lut[depth]!;

    if (depth === ndim - 1) {
      for (let i = 0; i < outLen; i++) {
        const mapped = table[i]!;
        outData[outOffset + i] = mapped < 0 ? cval : data[inOffset + mapped * inStride]!;
      }
      return;
    }

    for (let i = 0; i < outLen; i++) {
      const mapped = table[i]!;
      if (mapped < 0) {
        const start = outOffset + i * outStride;
        outData.fill(cval, start, start + outStride);
      } else {
        fillAxis(depth + 1, outOffset + i * outStride, inOffset + mapped * inStride);
      }
    }
  };

  if (outTotal > 0) {
    fillAxis(0, 0, 0);
  }
  return unflattenND(outData, outShape);
}
