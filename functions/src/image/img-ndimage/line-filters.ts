/**
 * One-dimensional filters along one axis of an N-D array (`scipy.ndimage` parity):
 * `correlate1d`, `convolve1d`, `uniform_filter1d`, `minimum_filter1d`,
 * `maximum_filter1d` and `generic_filter1d`.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type FlatND,
  type NDImage,
  assertImagePositiveInt,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { correlate1dFlat } from '../img-spatial/nd-convolve.js';
import { uniform1dFlat } from '../img-spatial/box-uniform.js';
import { extremum1dFlat } from '../img-rank/minmax.js';
import { assertWindowOrigin, normalizeImageAxis, resolveImageCval } from './window-core.js';

/** Options shared by the 1-D line filters. */
export interface LineFilterOptions {
  /** Axis to filter along (default `-1`, the last axis). */
  axis?: number;
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Window centre offset (default `0`). */
  origin?: number;
}

/** Callback of {@link genericFilter1d}: reads the padded line and returns the filtered line. */
export type LineFilterFunction = (paddedLine: number[], lineLength: number) => readonly number[];

interface LineSetup {
  flat: FlatND;
  axis: number;
  mode: CanonicalBoundaryMode;
  cval: number;
  origin: number;
}

function setupLine(fn: string, input: unknown, options: LineFilterOptions): LineSetup {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${fn}: options must be an object`);
  }
  const flat = flattenND(fn, input);
  const origin = options.origin ?? 0;
  if (typeof origin !== 'number') throw new TypeError(`${fn}: origin must be an integer`);
  return {
    flat,
    axis: normalizeImageAxis(fn, options.axis ?? -1, flat.shape.length),
    mode: normalizeBoundaryMode(fn, options.mode ?? 'reflect'),
    cval: resolveImageCval(fn, options.cval),
    origin,
  };
}

function lineWeights(fn: string, weights: unknown): number[] {
  if (!Array.isArray(weights) && !(weights instanceof Float64Array)) {
    throw new TypeError(`${fn}: weights must be a 1-D numeric array`);
  }
  const out = Array.from(weights as ArrayLike<unknown>, (w) => {
    if (typeof w !== 'number') throw new TypeError(`${fn}: weights must be numbers`);
    return w;
  });
  if (out.length === 0) throw new RangeError(`${fn}: weights must not be empty`);
  return out;
}

/**
 * Correlates an N-D array with a 1-D kernel along one axis (`scipy.ndimage.correlate1d`).
 *
 * The output at `i` is `sum(weights[k] * input[i + k - floor(n / 2) - origin])`.
 *
 * @param input - N-D numeric array
 * @param weights - 1-D kernel
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 * @example
 * correlate1d([2, 8, 0, 4, 1, 9, 9, 0], [1, 3]); // [8, 26, 8, 12, 7, 28, 36, 9]
 */
export function correlate1d(
  input: NDImage,
  weights: readonly number[] | Float64Array,
  options: LineFilterOptions = {}
): NDImage {
  const s = setupLine('correlate1d', input, options);
  const w = lineWeights('correlate1d', weights);
  assertWindowOrigin('correlate1d', s.origin, w.length);
  return unflattenND(
    correlate1dFlat(s.flat.data, s.flat.shape, s.axis, w, s.mode, s.cval, s.origin),
    s.flat.shape
  );
}

/**
 * Convolves an N-D array with a 1-D kernel along one axis (`scipy.ndimage.convolve1d`).
 *
 * This is {@link correlate1d} with the reversed kernel and the mirrored origin
 * (shifted by one more element for an even kernel length, as SciPy does).
 *
 * @param input - N-D numeric array
 * @param weights - 1-D kernel
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 * @example
 * convolve1d([2, 8, 0, 4, 1, 9, 9, 0], [1, 3]); // [14, 24, 4, 13, 12, 36, 27, 0]
 */
export function convolve1d(
  input: NDImage,
  weights: readonly number[] | Float64Array,
  options: LineFilterOptions = {}
): NDImage {
  const s = setupLine('convolve1d', input, options);
  const w = lineWeights('convolve1d', weights).reverse();
  const origin = -s.origin - (w.length % 2 === 0 ? 1 : 0);
  assertWindowOrigin('convolve1d', origin, w.length);
  return unflattenND(
    correlate1dFlat(s.flat.data, s.flat.shape, s.axis, w, s.mode, s.cval, origin),
    s.flat.shape
  );
}

/**
 * Moving average along one axis with boundary extension (`scipy.ndimage.uniform_filter1d`).
 * Unlike `movingAverage`, the output keeps the input length.
 *
 * @param input - N-D numeric array
 * @param size - Window length (positive integer)
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 */
export function uniformFilter1d(
  input: NDImage,
  size: number,
  options: LineFilterOptions = {}
): NDImage {
  const s = setupLine('uniformFilter1d', input, options);
  assertImagePositiveInt('uniformFilter1d', 'size', size);
  assertWindowOrigin('uniformFilter1d', s.origin, size);
  return unflattenND(
    uniform1dFlat(s.flat.data, s.flat.shape, s.axis, size, s.mode, s.cval, s.origin),
    s.flat.shape
  );
}

function extremumLine(
  fn: string,
  input: NDImage,
  size: number,
  options: LineFilterOptions,
  isMax: boolean
): NDImage {
  const s = setupLine(fn, input, options);
  assertImagePositiveInt(fn, 'size', size);
  assertWindowOrigin(fn, s.origin, size);
  return unflattenND(
    extremum1dFlat(s.flat.data, s.flat.shape, s.axis, size, s.mode, s.cval, s.origin, isMax),
    s.flat.shape
  );
}

/**
 * Sliding minimum along one axis (`scipy.ndimage.minimum_filter1d`). A window with a `NaN`
 * gives `NaN`.
 *
 * @param input - N-D numeric array
 * @param size - Window length (positive integer)
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 */
export function minimumFilter1d(
  input: NDImage,
  size: number,
  options: LineFilterOptions = {}
): NDImage {
  return extremumLine('minimumFilter1d', input, size, options, false);
}

/**
 * Sliding maximum along one axis (`scipy.ndimage.maximum_filter1d`). A window with a `NaN`
 * gives `NaN`.
 *
 * @param input - N-D numeric array
 * @param size - Window length (positive integer)
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 */
export function maximumFilter1d(
  input: NDImage,
  size: number,
  options: LineFilterOptions = {}
): NDImage {
  return extremumLine('maximumFilter1d', input, size, options, true);
}

/**
 * Applies a function to each boundary-extended line along one axis
 * (`scipy.ndimage.generic_filter1d`).
 *
 * The callback receives the line extended by `floor(filterSize / 2) + origin` samples on the
 * left and by the rest of `filterSize - 1` samples on the right. It must return one line of
 * the original length.
 *
 * @param input - N-D numeric array
 * @param fn - Line function `(paddedLine, lineLength) => outputLine`
 * @param filterSize - Window length that sets the extension
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0, origin = 0 }`
 * @returns Filtered array with the shape of `input`
 * @example
 * // three-point sums
 * genericFilter1d([1, 2, 4], (p, n) => Array.from({ length: n }, (_, i) => p[i] + p[i + 1] + p[i + 2]), 3);
 * // [4, 7, 10]
 */
export function genericFilter1d(
  input: NDImage,
  fn: LineFilterFunction,
  filterSize: number,
  options: LineFilterOptions = {}
): NDImage {
  const s = setupLine('genericFilter1d', input, options);
  if (typeof fn !== 'function') throw new TypeError('genericFilter1d: fn must be a function');
  assertImagePositiveInt('genericFilter1d', 'filterSize', filterSize);
  assertWindowOrigin('genericFilter1d', s.origin, filterSize);
  const { data, shape, strides } = s.flat;
  const out = new Float64Array(data.length);
  if (data.length === 0) return unflattenND(out, shape);
  const n = shape[s.axis]!;
  const stride = strides[s.axis]!;
  const left = Math.floor(filterSize / 2) + s.origin;
  const padded = n + filterSize - 1;
  for (let outer = 0; outer < data.length; outer += stride * n) {
    for (let base = outer; base < outer + stride; base++) {
      const line = new Array<number>(padded);
      for (let i = 0; i < padded; i++) {
        const m = padIndex(i - left, n, s.mode);
        line[i] = m < 0 ? s.cval : data[base + m * stride]!;
      }
      const res = fn(line, n);
      if (!Array.isArray(res) || res.length !== n) {
        throw new RangeError(`genericFilter1d: fn must return an array of length ${n}`);
      }
      for (let i = 0; i < n; i++) {
        const v: unknown = res[i];
        if (typeof v !== 'number') throw new TypeError('genericFilter1d: fn must return numbers');
        out[base + i * stride] = v;
      }
    }
  }
  return unflattenND(out, shape);
}
