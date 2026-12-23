/**
 * Generic, rank and percentile neighbourhood filters (`scipy.ndimage` parity):
 * `generic_filter`, `vectorized_filter`, `rank_filter`, `percentile_filter`, and the Mathcad
 * quantile filter `quantfilt`.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type NDImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';
import {
  type NeighborhoodOptions,
  forEachNeighborhood,
  normalizeImageAxes,
  resolveNeighborhood,
} from './window-core.js';

/** Options for {@link vectorizedFilter}. */
export interface VectorizedFilterOptions extends Omit<NeighborhoodOptions, 'mode'> {
  /** Boundary mode, or `'valid'` to keep only positions whose window is inside the array. */
  mode?: NeighborhoodOptions['mode'] | 'valid';
  /** Largest number of windows passed to one call of the function (default: all windows). */
  batchSize?: number;
}

/**
 * Applies a scalar function to the window samples at every element
 * (`scipy.ndimage.generic_filter`).
 *
 * @param input - N-D numeric array
 * @param fn - Function of the window samples (footprint row-major order) that returns one number
 * @param options - Window: `size` or `footprint`, plus `mode`, `cval`, `origin` and `axes`
 * @returns Filtered array with the shape of `input`
 * @example
 * genericFilter([1, 5, 2], (w) => Math.max(...w), { size: 3 }); // [5, 5, 5]
 */
export function genericFilter(
  input: NDImage,
  fn: (samples: number[]) => number,
  options: NeighborhoodOptions
): NDImage {
  const flat = flattenND('genericFilter', input);
  if (typeof fn !== 'function') throw new TypeError('genericFilter: fn must be a function');
  const win = resolveNeighborhood('genericFilter', flat.shape.length, options);
  const out = new Float64Array(flat.data.length);
  forEachNeighborhood(flat, win, (i, samples) => {
    const v: unknown = fn(Array.from(samples));
    if (typeof v !== 'number') throw new TypeError('genericFilter: fn must return a number');
    out[i] = v;
  });
  return unflattenND(out, flat.shape);
}

/**
 * Applies a function that maps a batch of windows to a batch of numbers
 * (`scipy.ndimage.vectorized_filter`).
 *
 * The function gets `windows[i]`, the samples of window `i`, in output order. `batchSize`
 * caps the number of windows of one call. The mode `'valid'` returns only the positions whose
 * window needs no boundary extension, so an axis of length `n` shrinks to `n - size + 1`.
 *
 * @param input - N-D numeric array
 * @param fn - Batch function `(windows) => number[]`
 * @param options - Window specification, boundary `mode` and `batchSize`
 * @returns Filtered array
 * @example
 * vectorizedFilter([1, 2, 3, 4], (ws) => ws.map((w) => w[0] + w[1]), { size: 2, mode: 'valid' });
 * // [3, 5, 7]
 */
export function vectorizedFilter(
  input: NDImage,
  fn: (windows: number[][]) => readonly number[],
  options: VectorizedFilterOptions
): NDImage {
  const name = 'vectorizedFilter';
  const flat = flattenND(name, input);
  if (typeof fn !== 'function') throw new TypeError(`${name}: fn must be a function`);
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${name}: options must be an object`);
  }
  const { mode, batchSize, ...rest } = options;
  const valid = mode === 'valid';
  const ndim = flat.shape.length;
  if (valid && options.origin !== undefined) {
    const o = normalizeAxisParam(name, 'origin', options.origin, options.axes?.length ?? ndim);
    if (o.some((v) => v !== 0)) throw new RangeError(`${name}: mode 'valid' requires origin 0`);
  }
  const win = resolveNeighborhood(
    name,
    ndim,
    valid ? rest : mode === undefined ? rest : { ...rest, mode }
  );
  const batch =
    batchSize === undefined ? Infinity : assertImagePositiveInt(name, 'batchSize', batchSize);

  // Positions of the output: every element, or the interior for 'valid'.
  const lo = new Array<number>(ndim).fill(0);
  const outShape = [...flat.shape];
  if (valid) {
    const axes = normalizeImageAxes(name, options.axes, ndim);
    const sizes =
      options.footprint !== undefined
        ? flattenND(name, options.footprint).shape
        : normalizeAxisParam(name, 'size', options.size ?? 1, axes.length);
    axes.forEach((ax, j) => {
      const len = flat.shape[ax]! - sizes[j]! + 1;
      if (len < 0)
        throw new RangeError(`${name}: window is larger than the array along axis ${ax}`);
      outShape[ax] = len;
      lo[ax] = Math.floor(sizes[j]! / 2);
    });
  }
  const outTotal = outShape.reduce((a, b) => a * b, 1);
  const out = new Float64Array(outTotal);
  if (outTotal === 0) return unflattenND(out, outShape);

  let pending: number[][] = [];
  let written = 0;
  const flush = (): void => {
    if (pending.length === 0) return;
    const expected = pending.length;
    const res = fn(pending);
    if (!Array.isArray(res) || res.length !== expected) {
      throw new RangeError(`${name}: fn must return one number per window (${expected})`);
    }
    for (const v of res as readonly unknown[]) {
      if (typeof v !== 'number') throw new TypeError(`${name}: fn must return numbers`);
      out[written++] = v;
    }
    pending = [];
  };
  forEachNeighborhood(flat, win, (i, samples) => {
    if (valid) {
      let rem = i;
      for (let d = 0; d < ndim; d++) {
        const c = Math.floor(rem / flat.strides[d]!);
        rem -= c * flat.strides[d]!;
        if (c < lo[d]! || c >= lo[d]! + outShape[d]!) return;
      }
    }
    pending.push(Array.from(samples));
    if (pending.length >= batch) flush();
  });
  flush();
  return unflattenND(out, outShape);
}

/** Sliding order statistic with the `rankOf(count)` element of each sorted window. */
function orderStatistic(
  fn: string,
  input: NDImage,
  options: NeighborhoodOptions,
  rankOf: (count: number) => number
): NDImage {
  const flat = flattenND(fn, input);
  const win = resolveNeighborhood(fn, flat.shape.length, options);
  const rank = rankOf(win.count);
  const out = new Float64Array(flat.data.length);
  forEachNeighborhood(flat, win, (i, samples) => {
    // Float64Array#sort is numeric and puts NaN last.
    samples.sort();
    out[i] = Number.isNaN(samples[samples.length - 1]!) ? NaN : samples[rank]!;
  });
  return unflattenND(out, flat.shape);
}

/**
 * Selects the element of a given rank from each sorted window (`scipy.ndimage.rank_filter`).
 *
 * @param input - N-D numeric array
 * @param rank - 0-based rank; a negative rank counts from the largest (`-1` is the maximum)
 * @param options - Window: `size` or `footprint`, plus `mode`, `cval`, `origin` and `axes`
 * @returns Filtered array (a window with a `NaN` gives `NaN`)
 */
export function rankFilter(input: NDImage, rank: number, options: NeighborhoodOptions): NDImage {
  if (typeof rank !== 'number') throw new TypeError('rankFilter: rank must be an integer');
  return orderStatistic('rankFilter', input, options, (count) => {
    const r = rank < 0 ? rank + count : rank;
    if (!Number.isInteger(r) || r < 0 || r >= count) {
      throw new RangeError(`rankFilter: rank must be an integer in [${-count}, ${count - 1}]`);
    }
    return r;
  });
}

/**
 * Selects a percentile of each window without interpolation
 * (`scipy.ndimage.percentile_filter`): the element of rank `floor(count * p / 100)`,
 * and the maximum for `p = 100`.
 *
 * @param input - N-D numeric array
 * @param percentile - Percentile in `[-100, 100]`; a negative value `p` means `100 + p`
 * @param options - Window: `size` or `footprint`, plus `mode`, `cval`, `origin` and `axes`
 * @returns Filtered array (a window with a `NaN` gives `NaN`)
 */
export function percentileFilter(
  input: NDImage,
  percentile: number,
  options: NeighborhoodOptions
): NDImage {
  const p0 = assertImageFiniteNumber('percentileFilter', 'percentile', percentile);
  const p = p0 < 0 ? p0 + 100 : p0;
  if (p < 0 || p > 100) {
    throw new RangeError('percentileFilter: percentile must be in [-100, 100]');
  }
  return orderStatistic('percentileFilter', input, options, (count) =>
    p === 100 ? count - 1 : Math.floor((count * p) / 100)
  );
}

/**
 * Quantile filter over a square window (PTC Mathcad `quantfilt`).
 *
 * The output pixel is the `q`-quantile of the `width x width` neighbourhood, linearly
 * interpolated between order statistics (`q = 0.5` is the median). The border uses the
 * `'nearest'` pixel.
 *
 * @param image - 2-D gray-scale image
 * @param width - Odd window width
 * @param q - Quantile in `[0, 1]`
 * @returns Filtered image
 */
export function quantfilt(image: Image2D, width: number, q: number): Image2D {
  const flat = flattenND('quantfilt', image);
  if (flat.shape.length !== 2) throw new TypeError('quantfilt: expected a 2-D numeric array');
  if (assertImagePositiveInt('quantfilt', 'width', width) % 2 === 0) {
    throw new RangeError('quantfilt: width must be odd');
  }
  const quant = assertImageFiniteNumber('quantfilt', 'q', q);
  if (quant < 0 || quant > 1) throw new RangeError('quantfilt: q must be in [0, 1]');
  const win = resolveNeighborhood('quantfilt', 2, { size: width, mode: 'nearest' });
  const out = new Float64Array(flat.data.length);
  const h = (win.count - 1) * quant;
  const lo = Math.floor(h);
  const hi = Math.min(lo + 1, win.count - 1);
  forEachNeighborhood(flat, win, (i, samples) => {
    samples.sort();
    const last = samples[samples.length - 1]!;
    const a = samples[lo]!;
    out[i] = Number.isNaN(last) ? NaN : h === lo ? a : a + (h - lo) * (samples[hi]! - a);
  });
  return unflattenND(out, flat.shape) as Image2D;
}
