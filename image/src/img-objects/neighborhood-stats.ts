/**
 * Wolfram Language neighbourhood statistics: `CommonestFilter`, `HarmonicMeanFilter`,
 * `RangeFilter`, `StandardDeviationFilter` and the general `ImageFilter`.
 *
 * The window is the box of radius `r`. At the borders the statistics use the part of the
 * window that is inside the data, as the Wolfram list filters do.
 *
 * @packageDocumentation
 */

import { type Image2D, flattenND, unflattenND } from '../img-core/types.js';
import { type BoundaryMode } from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import {
  type RasterImage,
  assertPixelRadius,
  planesToRaster,
  rasterPlane,
  readRaster,
  writeRasterAs,
} from './raster.js';

/** A list, a gray image or a colour image (channels on the last axis). */
export type FilterableData = number[] | RasterImage;

/** Options for {@link imageFilter}. */
export interface ImageFilterOptions {
  /** Boundary extension of the neighbourhoods (default `'nearest'`). */
  padding?: BoundaryMode;
}

/**
 * Visits the in-range part of the box of radius `(radiusR, radiusC)` around every pixel of a
 * plane. The sample array is reused, so `visit` must not keep it.
 */
export function forEachTruncatedBox(
  plane: Float64Array,
  rows: number,
  cols: number,
  radiusR: number,
  radiusC: number,
  visit: (index: number, samples: number[]) => void
): void {
  const samples: number[] = [];
  for (let r = 0; r < rows; r++) {
    const r0 = Math.max(0, r - radiusR);
    const r1 = Math.min(rows - 1, r + radiusR);
    for (let c = 0; c < cols; c++) {
      const c0 = Math.max(0, c - radiusC);
      const c1 = Math.min(cols - 1, c + radiusC);
      samples.length = 0;
      for (let rr = r0; rr <= r1; rr++) {
        for (let cc = c0; cc <= c1; cc++) samples.push(plane[rr * cols + cc]!);
      }
      visit(r * cols + c, samples);
    }
  }
}

/** Runs a window statistic over a list or over every channel of an image. */
export function statisticFilter<T extends FilterableData>(
  fn: string,
  data: T,
  radius: number,
  statistic: (samples: number[]) => number
): T {
  const rad = assertPixelRadius(fn, radius);
  const flat = flattenND(fn, data);
  if (flat.data.length === 0) return unflattenND(flat.data, flat.shape) as T;
  if (flat.shape.length === 1) {
    const out = new Float64Array(flat.data.length);
    forEachTruncatedBox(flat.data, 1, out.length, 0, rad, (i, s) => {
      out[i] = statistic(s);
    });
    return unflattenND(out, flat.shape) as T;
  }
  const r = readRaster(fn, data);
  const planes = Array.from({ length: r.channels }, (_, k) => {
    const out = new Float64Array(r.rows * r.cols);
    forEachTruncatedBox(rasterPlane(r, k), r.rows, r.cols, rad, rad, (i, s) => {
      out[i] = statistic(s);
    });
    return out;
  });
  return unflattenND(planesToRaster(planes, r.rows, r.cols, r.color).data, flat.shape) as T;
}

/** Sample standard deviation (divisor `n - 1`); 0 for a single sample. */
export function sampleDeviation(samples: readonly number[]): number {
  const n = samples.length;
  if (n < 2) return Number.isFinite(samples[0] ?? NaN) ? 0 : NaN;
  let mean = 0;
  for (const v of samples) mean += v / n;
  let s = 0;
  for (const v of samples) s += (v - mean) * (v - mean);
  return Math.sqrt(s / (n - 1));
}

/**
 * Most frequent value in each window (Wolfram `CommonestFilter`). When several values are
 * the most frequent, the result is the one of them nearest to the centre value, and the
 * smaller one on a further tie.
 *
 * @param data - List or image
 * @param radius - Window radius (default 1)
 * @returns Filtered data
 * @example
 * commonestFilter([1, 1, 5, 1, 1], 1); // [1, 1, 1, 1, 1]
 */
export function commonestFilter<T extends FilterableData>(data: T, radius: number = 1): T {
  const fn = 'commonestFilter';
  const flat = flattenND(fn, data);
  if (flat.data.length === 0) return unflattenND(flat.data, flat.shape) as T;
  const rad = assertPixelRadius(fn, radius);
  const r =
    flat.shape.length === 1
      ? { rows: 1, cols: flat.data.length, channels: 1, color: false, data: flat.data }
      : readRaster(fn, data);
  const planes = Array.from({ length: r.channels }, (_, k) => {
    const plane = rasterPlane(r, k);
    const out = new Float64Array(plane.length);
    forEachTruncatedBox(plane, r.rows, r.cols, flat.shape.length === 1 ? 0 : rad, rad, (i, s) => {
      if (s.some((v) => Number.isNaN(v))) {
        out[i] = NaN;
        return;
      }
      s.sort((a, b) => a - b);
      const center = plane[i]!;
      let best = s[0]!;
      let bestCount = 0;
      for (let a = 0; a < s.length;) {
        let b = a;
        while (b < s.length && s[b] === s[a]) b++;
        const nearer = Math.abs(s[a]! - center) < Math.abs(best - center);
        if (b - a > bestCount || (b - a === bestCount && nearer)) {
          best = s[a]!;
          bestCount = b - a;
        }
        a = b;
      }
      out[i] = best;
    });
    return out;
  });
  return unflattenND(planesToRaster(planes, r.rows, r.cols, r.color).data, flat.shape) as T;
}

/**
 * Harmonic mean `n / sum(1 / x)` of each window (Wolfram `HarmonicMeanFilter`). A window with
 * a zero gives 0. Negative values are an error.
 *
 * @param data - List or image with non-negative values
 * @param radius - Window radius (default 1)
 * @returns Filtered data
 */
export function harmonicMeanFilter<T extends FilterableData>(data: T, radius: number = 1): T {
  return statisticFilter('harmonicMeanFilter', data, radius, (s) => {
    let inv = 0;
    for (const v of s) {
      if (v < 0) throw new RangeError('harmonicMeanFilter: values must be non-negative');
      inv += 1 / v;
    }
    return s.length / inv;
  });
}

/**
 * Maximum minus minimum of each window (Wolfram `RangeFilter`).
 *
 * @param data - List or image
 * @param radius - Window radius (default 1)
 * @returns Filtered data
 */
export function rangeFilter<T extends FilterableData>(data: T, radius: number = 1): T {
  return statisticFilter('rangeFilter', data, radius, (s) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of s) {
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    return hi - lo;
  });
}

/**
 * Sample standard deviation (divisor `n - 1`) of each window (Wolfram
 * `StandardDeviationFilter`).
 *
 * @param data - List or image
 * @param radius - Window radius (default 1)
 * @returns Filtered data
 */
export function standardDeviationFilter<T extends FilterableData>(data: T, radius: number = 1): T {
  return statisticFilter('standardDeviationFilter', data, radius, sampleDeviation);
}

/**
 * Applies a function to the full neighbourhood matrix of every pixel, channel by channel
 * (Wolfram `ImageFilter[f, image, r]`).
 *
 * @param fn - Function of the `(2 r + 1) x (2 r + 1)` neighbourhood that returns the new value
 * @param image - Gray or colour image
 * @param radius - Neighbourhood radius
 * @param options - `{ padding = 'nearest' }`
 * @returns Filtered image
 * @example
 * imageFilter((m) => Math.max(...m.flat()), image, 1); // 3x3 maximum
 */
export function imageFilter<T extends RasterImage>(
  fn: (neighborhood: Image2D) => number,
  image: T,
  radius: number,
  options: ImageFilterOptions = {}
): T {
  if (typeof fn !== 'function') throw new TypeError('imageFilter: fn must be a function');
  const rad = assertPixelRadius('imageFilter', radius);
  const mode = normalizeBoundaryMode('imageFilter', options.padding ?? 'nearest');
  const r = readRaster('imageFilter', image, true);
  const out = new Float64Array(r.data.length);
  const n = 2 * rad + 1;
  for (let i = 0; i < out.length; i++) {
    const p = Math.floor(i / r.channels);
    const k = i - p * r.channels;
    const row = Math.floor(p / r.cols);
    const col = p - row * r.cols;
    const m = Array.from({ length: n }, (_, a) => {
      const rr = padIndex(row + a - rad, r.rows, mode);
      return Array.from({ length: n }, (__, b) => {
        const cc = padIndex(col + b - rad, r.cols, mode);
        return rr < 0 || cc < 0 ? 0 : r.data[(rr * r.cols + cc) * r.channels + k]!;
      });
    });
    const v: unknown = fn(m);
    if (typeof v !== 'number') throw new TypeError('imageFilter: fn must return a number');
    out[i] = v;
  }
  return writeRasterAs(image, { ...r, data: out });
}
