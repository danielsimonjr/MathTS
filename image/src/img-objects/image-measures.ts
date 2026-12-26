/**
 * Image statistics and comparison: Wolfram `ImageMeasurements` and `ImageDistance`.
 *
 * @packageDocumentation
 */

import {
  type Raster,
  type RasterImage,
  rasterIntensity,
  rasterPlane,
  readRaster,
} from './raster.js';

/** Statistics of an image, as returned by {@link imageMeasurements}. */
export interface ImageMeasurements {
  /** Number of columns. */
  width: number;
  /** Number of rows. */
  height: number;
  /** Values per pixel. */
  channels: number;
  /** `width / height`. */
  aspectRatio: number;
  /** Sum of the values, per channel for a colour image. */
  total: number | number[];
  /** Mean value, per channel for a colour image. */
  mean: number | number[];
  /** Median value, per channel for a colour image. */
  median: number | number[];
  /** Smallest value, per channel for a colour image. */
  min: number | number[];
  /** Largest value, per channel for a colour image. */
  max: number | number[];
  /** Sample standard deviation (divisor `n - 1`), per channel for a colour image. */
  standardDeviation: number | number[];
  /** Third standardized moment, per channel for a colour image. */
  skewness: number | number[];
  /** Fourth standardized moment (3 for a normal distribution), per channel. */
  kurtosis: number | number[];
  /** Shannon entropy in bits of the distinct values, per channel for a colour image. */
  entropy: number | number[];
  /** Sum of the squared values, per channel for a colour image. */
  energy: number | number[];
  /** `[row, column]` centroid of the channel mean; `NaN` when its total is 0. */
  intensityCentroid: [number, number];
}

/** Distance functions of {@link imageDistance}. */
export type ImageDistanceFunction =
  | 'euclidean'
  | 'squaredEuclidean'
  | 'normalizedSquaredEuclidean'
  | 'manhattan'
  | 'cosine'
  | 'correlation'
  | 'meanEuclidean'
  | 'meanSquaredEuclidean'
  | 'rootMeanSquare'
  | 'mutualInformationVariation'
  | 'normalizedMutualInformationVariation'
  | 'earthMover';

function entropyBits(counts: Iterable<number>, n: number): number {
  let h = 0;
  for (const c of counts) h -= (c / n) * Math.log2(c / n);
  return h + 0;
}

function countValues<K>(keys: Iterable<K>): Map<K, number> {
  const m = new Map<K, number>();
  for (const k of keys) m.set(k, (m.get(k) ?? 0) + 1);
  return m;
}

function sampleMean(v: Float64Array): number {
  return v.reduce((a, x) => a + x, 0) / v.length;
}

/**
 * Measures an image (Wolfram `ImageMeasurements`).
 *
 * @param image - Gray or colour image
 * @returns Every measurement; destructure the ones you need
 * @example
 * const { mean, width } = imageMeasurements([[0, 1], [1, 0]]); // 0.5, 2
 */
export function imageMeasurements(image: RasterImage): ImageMeasurements {
  const r = readRaster('imageMeasurements', image);
  const planes = Array.from({ length: r.channels }, (_, k) => rasterPlane(r, k));
  const n = r.rows * r.cols;
  const each = (f: (v: Float64Array) => number): number | number[] =>
    r.color ? planes.map(f) : f(planes[0]!);
  const moment = (v: Float64Array, p: number): number => {
    const m = sampleMean(v);
    return v.reduce((a, x) => a + (x - m) ** p, 0) / n;
  };
  const intensity = rasterIntensity(r);
  let total = 0;
  let sy = 0;
  let sx = 0;
  intensity.forEach((v, i) => {
    total += v;
    sy += v * Math.floor(i / r.cols);
    sx += v * (i % r.cols);
  });
  return {
    width: r.cols,
    height: r.rows,
    channels: r.channels,
    aspectRatio: r.cols / r.rows,
    total: each((v) => v.reduce((a, x) => a + x, 0)),
    mean: each(sampleMean),
    median: each((v) => {
      if (v.some((x) => Number.isNaN(x))) return NaN;
      const s = Float64Array.from(v).sort();
      return (s[(n - 1) >> 1]! + s[n >> 1]!) / 2;
    }),
    min: each((v) => v.reduce((a, x) => Math.min(a, x), Infinity)),
    max: each((v) => v.reduce((a, x) => Math.max(a, x), -Infinity)),
    standardDeviation: each((v) => (n > 1 ? Math.sqrt((moment(v, 2) * n) / (n - 1)) : 0)),
    skewness: each((v) => moment(v, 3) / moment(v, 2) ** 1.5),
    kurtosis: each((v) => moment(v, 4) / moment(v, 2) ** 2),
    entropy: each((v) => entropyBits(countValues(v).values(), n)),
    energy: each((v) => v.reduce((a, x) => a + x * x, 0)),
    intensityCentroid: [sy / total, sx / total],
  };
}

/** Joint and marginal entropies in bits after rounding to 256 levels on `[0, 1]`. */
function mutualEntropies(a: Raster, b: Raster): { ha: number; hb: number; hab: number } {
  const level = (v: number): number => Math.min(255, Math.max(0, Math.round(255 * v)));
  const x = Array.from(a.data, level);
  const y = Array.from(b.data, level);
  const n = x.length;
  return {
    ha: entropyBits(countValues(x).values(), n),
    hb: entropyBits(countValues(y).values(), n),
    hab: entropyBits(countValues(x.map((v, i) => 256 * v + y[i]!)).values(), n),
  };
}

/**
 * Distance between two images of the same size (Wolfram `ImageDistance`).
 *
 * - `'euclidean'` (default), `'squaredEuclidean'`, `'manhattan'`, `'cosine'` and
 *   `'correlation'` treat an image as one vector.
 * - `'normalizedSquaredEuclidean'`: `var(a - b) / (2 (var(a) + var(b)))`.
 * - `'meanEuclidean'`: mean over the pixels of the colour distance;
 *   `'meanSquaredEuclidean'`: mean of its square; `'rootMeanSquare'`: root of that.
 * - `'mutualInformationVariation'`: `H(a, b) - I(a; b)` in bits, with values on 256 levels of
 *   `[0, 1]`; the normalized form divides by `H(a, b)`.
 * - `'earthMover'`: Wasserstein-1 distance of the value distributions.
 *
 * @param a - First image
 * @param b - Second image with the same height, width and channels
 * @param method - Distance function
 * @returns Distance
 */
export function imageDistance(
  a: RasterImage,
  b: RasterImage,
  method: ImageDistanceFunction = 'euclidean'
): number {
  const fn = 'imageDistance';
  const p = readRaster(fn, a);
  const q = readRaster(fn, b);
  if (p.rows !== q.rows || p.cols !== q.cols || p.channels !== q.channels) {
    throw new RangeError(`${fn}: images must have the same size and channels`);
  }
  const u = p.data;
  const v = q.data;
  const pixels = p.rows * p.cols;
  const diff = u.map((x, i) => x - v[i]!);
  const dot = (x: Float64Array, y: Float64Array): number => x.reduce((s, t, i) => s + t * y[i]!, 0);
  const center = (x: Float64Array): Float64Array => {
    const m = sampleMean(x);
    return x.map((t) => t - m);
  };
  const cosine = (x: Float64Array, y: Float64Array): number =>
    1 - dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y));
  switch (method) {
    case 'euclidean':
      return Math.sqrt(dot(diff, diff));
    case 'squaredEuclidean':
      return dot(diff, diff);
    case 'normalizedSquaredEuclidean': {
      const [cu, cv, cd] = [center(u), center(v), center(diff)];
      return dot(cd, cd) / (2 * (dot(cu, cu) + dot(cv, cv)));
    }
    case 'manhattan':
      return diff.reduce((s, t) => s + Math.abs(t), 0);
    case 'cosine':
      return cosine(u, v);
    case 'correlation':
      return cosine(center(u), center(v));
    case 'meanEuclidean': {
      let s = 0;
      for (let i = 0; i < pixels; i++) {
        s += Math.hypot(...diff.subarray(i * p.channels, (i + 1) * p.channels));
      }
      return s / pixels;
    }
    case 'meanSquaredEuclidean':
      return dot(diff, diff) / pixels;
    case 'rootMeanSquare':
      return Math.sqrt(dot(diff, diff) / pixels);
    case 'mutualInformationVariation':
    case 'normalizedMutualInformationVariation': {
      if (u.some((x) => Number.isNaN(x)) || v.some((x) => Number.isNaN(x))) return NaN;
      const { ha, hb, hab } = mutualEntropies(p, q);
      const variation = 2 * hab - ha - hb;
      if (method === 'mutualInformationVariation') return variation;
      return hab === 0 ? 0 : variation / hab;
    }
    case 'earthMover': {
      const x = Float64Array.from(u).sort();
      const y = Float64Array.from(v).sort();
      return x.reduce((s, t, i) => s + Math.abs(t - y[i]!), 0) / x.length;
    }
    default:
      throw new TypeError(`${fn}: unsupported distance "${String(method)}"`);
  }
}
