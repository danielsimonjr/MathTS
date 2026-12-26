/**
 * Threshold selection and region-based binarization with the Wolfram Language conventions:
 * `FindThreshold`, `LocalAdaptiveBinarize`, `MorphologicalBinarize`, `RegionBinarize` and
 * `ChanVeseBinarize`. The global `Binarize` is `binarize`.
 *
 * Colour images are reduced to the channel mean first; {@link regionBinarize} measures colour
 * distances instead.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  flatTo2D,
} from '../img-core/types.js';
import { computeKapurThreshold, computeOtsuThreshold } from '../img-wolfram/wolfram-image.js';
import { forEachTruncatedBox, sampleDeviation } from '../img-objects/neighborhood-stats.js';
import {
  type RasterImage,
  assertInInterval,
  assertPixelRadius,
  rasterIntensity,
  readRaster,
} from '../img-objects/raster.js';
import { isForeground, labelRegions } from './region-core.js';
import { type CornerNeighborsOptions } from './wolfram-morphology.js';

/** Threshold selection method of {@link findThreshold}. */
export type FindThresholdMethod =
  'cluster' | 'entropy' | 'minimumError' | 'mean' | 'median' | { blackFraction: number };

/** Options for {@link chanVeseBinarize}. */
export interface ChanVeseOptions {
  /**
   * Initial foreground: a binary marker image (default: a checkerboard level set of 5-pixel
   * squares, which finds regions everywhere in the image).
   */
  marker?: Image2D;
  /** Weight of the contour length (default `0.25`). */
  mu?: number;
  /** Weight of the foreground area; a positive value shrinks the foreground (default `0`). */
  nu?: number;
  /** Weight of the variance inside the foreground (default `1`). */
  lambda1?: number;
  /** Weight of the variance outside the foreground (default `1`). */
  lambda2?: number;
  /** Largest number of steps (default `500`). */
  maxIterations?: number;
  /** Stop when the root-mean-square change of the level set is at most this (default `1e-3`). */
  tolerance?: number;
  /** Time step (default `0.5`). */
  timeStep?: number;
}

/** Kittler-Illingworth minimum-error threshold over 256 bins. */
function minimumErrorThreshold(v: Float64Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (const x of v) {
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  if (lo === hi) return lo;
  const bins = 256;
  const scale = (bins - 1) / (hi - lo);
  const p = new Float64Array(bins);
  for (const x of v) {
    const b = Math.round((x - lo) * scale);
    p[b] = p[b]! + 1 / v.length;
  }
  const side = (from: number, to: number): { weight: number; sd: number } => {
    let w = 0;
    let m = 0;
    for (let b = from; b < to; b++) {
      w += p[b]!;
      m += b * p[b]!;
    }
    m /= w;
    let s = 0;
    for (let b = from; b < to; b++) s += (b - m) * (b - m) * p[b]!;
    return { weight: w, sd: Math.sqrt(s / w) };
  };
  let best = Infinity;
  let at = -1;
  for (let t = 0; t < bins - 1; t++) {
    const a = side(0, t + 1);
    const b = side(t + 1, bins);
    if (!(a.weight > 0 && b.weight > 0 && a.sd > 0 && b.sd > 0)) continue;
    const j = a.weight * Math.log(a.sd / a.weight) + b.weight * Math.log(b.sd / b.weight);
    if (j < best) {
      best = j;
      at = t;
    }
  }
  // Two single-level classes have no spread: every split between them is perfect.
  return at < 0 ? (lo + hi) / 2 : lo + (at + 0.5) / scale;
}

/**
 * Finds a global threshold that separates dark from bright pixels (Wolfram `FindThreshold`).
 *
 * Methods: `'cluster'` (Otsu: largest between-class variance), `'entropy'` (Kapur: largest sum
 * of class entropies), `'minimumError'` (Kittler-Illingworth), `'mean'`, `'median'`, and
 * `{ blackFraction: b }`, the value with a fraction `b` of the pixels at or below it. The
 * histogram methods use 256 levels over the value range.
 *
 * @param image - Gray or colour image
 * @param method - Selection method (default `'cluster'`)
 * @returns Threshold `t`; `binarize(image, t)` sets the pixels above `t`
 */
export function findThreshold(image: RasterImage, method: FindThresholdMethod = 'cluster'): number {
  const fn = 'findThreshold';
  const v = rasterIntensity(readRaster(fn, image));
  if (v.some((x) => !Number.isFinite(x))) throw new RangeError(`${fn}: image must be finite`);
  if (typeof method === 'object' && method !== null) {
    const b = assertInInterval(fn, 'blackFraction', method.blackFraction, 0, 1);
    return v.sort()[Math.max(0, Math.ceil(b * v.length) - 1)]!;
  }
  switch (method) {
    case 'cluster':
      return computeOtsuThreshold(v);
    case 'entropy':
      return computeKapurThreshold(v);
    case 'minimumError':
      return minimumErrorThreshold(v);
    case 'mean':
      return v.reduce((a, x) => a + x, 0) / v.length;
    case 'median': {
      const s = v.sort();
      return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2;
    }
    default:
      throw new TypeError(`${fn}: unsupported method "${String(method)}"`);
  }
}

/**
 * Binarizes with a local threshold (Wolfram `LocalAdaptiveBinarize`): a pixel is foreground
 * when its value is above `alpha * mean + beta * deviation + gamma`, where the mean and the
 * sample standard deviation are over the box of radius `radius` (cut at the image border).
 *
 * @param image - Gray or colour image
 * @param radius - Window radius
 * @param coefficients - `[alpha, beta, gamma]` (default `[1, 0, 0]`)
 * @returns Binary image (`0`/`1`)
 */
export function localAdaptiveBinarize(
  image: RasterImage,
  radius: number,
  coefficients: readonly [number, number, number] = [1, 0, 0]
): Image2D {
  const fn = 'localAdaptiveBinarize';
  const r = readRaster(fn, image);
  const rad = assertPixelRadius(fn, radius);
  if (!Array.isArray(coefficients) || coefficients.length !== 3) {
    throw new TypeError(`${fn}: coefficients must be [alpha, beta, gamma]`);
  }
  const [alpha, beta, gamma] = coefficients.map((x, k) =>
    assertImageFiniteNumber(fn, `coefficients[${k}]`, x)
  ) as [number, number, number];
  const v = rasterIntensity(r);
  const out = new Float64Array(v.length);
  forEachTruncatedBox(v, r.rows, r.cols, rad, rad, (i, s) => {
    let mean = 0;
    for (const x of s) mean += x;
    mean /= s.length;
    const spread = beta === 0 ? 0 : beta * sampleDeviation(s);
    out[i] = v[i]! > alpha * mean + spread + gamma ? 1 : 0;
  });
  return flatTo2D(out, r.rows, r.cols);
}

/**
 * Binarizes with two thresholds and hysteresis (Wolfram `MorphologicalBinarize`): the
 * foreground is every pixel above `high` and every pixel above `low` that is connected to one
 * of them through pixels above `low`.
 *
 * @param image - Gray or colour image
 * @param thresholds - `[low, high]`, or one number `high` with `low = high / 2`. The default
 *   is Otsu's threshold as `high`.
 * @param options - `{ cornerNeighbors = true }`
 * @returns Binary image (`0`/`1`)
 */
export function morphologicalBinarize(
  image: RasterImage,
  thresholds?: number | readonly [number, number],
  options: CornerNeighborsOptions = {}
): Image2D {
  const fn = 'morphologicalBinarize';
  const r = readRaster(fn, image);
  const v = rasterIntensity(r);
  let low: number;
  let high: number;
  if (Array.isArray(thresholds)) {
    if (thresholds.length !== 2) throw new RangeError(`${fn}: thresholds must be [low, high]`);
    low = assertImageFiniteNumber(fn, 'low', thresholds[0]);
    high = assertImageFiniteNumber(fn, 'high', thresholds[1]);
  } else {
    high =
      thresholds === undefined
        ? computeOtsuThreshold(v)
        : assertImageFiniteNumber(fn, 'threshold', thresholds);
    low = high / 2;
  }
  if (low > high) throw new RangeError(`${fn}: low must not exceed high`);
  const weak = Uint8Array.from(v, (x) => (x > low ? 1 : 0));
  const reach = (options.cornerNeighbors ?? true) ? 2 : 1;
  const out = new Float64Array(v.length);
  for (const region of labelRegions(weak, [r.rows, r.cols], reach).regions) {
    if (region.some((i) => v[i]! > high)) for (const i of region) out[i] = 1;
  }
  return flatTo2D(out, r.rows, r.cols);
}

/**
 * Region growing from a marker (Wolfram `RegionBinarize`): the foreground is the marker and
 * every pixel connected to it whose value is within `d` of the mean marker value (Euclidean
 * distance for a colour image).
 *
 * @param image - Gray or colour image
 * @param marker - Binary image of the same height and width; it needs a foreground pixel
 * @param d - Largest distance from the mean marker value
 * @param options - `{ cornerNeighbors = true }`
 * @returns Binary image (`0`/`1`)
 */
export function regionBinarize(
  image: RasterImage,
  marker: Image2D,
  d: number,
  options: CornerNeighborsOptions = {}
): Image2D {
  const fn = 'regionBinarize';
  const r = readRaster(fn, image);
  const m = assert2DImage(fn, marker);
  if (m.rows !== r.rows || m.cols !== r.cols) {
    throw new RangeError(`${fn}: marker must have the image height and width`);
  }
  const reachValue = assertImageFiniteNumber(fn, 'd', d);
  if (reachValue < 0) throw new RangeError(`${fn}: d must be non-negative`);
  const mean = new Array<number>(r.channels).fill(0);
  let seeds = 0;
  m.data.forEach((v, i) => {
    if (!isForeground(v)) return;
    seeds++;
    for (let k = 0; k < r.channels; k++) mean[k] = mean[k]! + r.data[i * r.channels + k]!;
  });
  if (seeds === 0) throw new RangeError(`${fn}: marker needs a nonzero pixel`);
  const similar = Uint8Array.from(m.data, (v, i) => {
    if (isForeground(v)) return 1;
    let s = 0;
    for (let k = 0; k < r.channels; k++) {
      s += (r.data[i * r.channels + k]! - mean[k]! / seeds) ** 2;
    }
    return Math.sqrt(s) <= reachValue ? 1 : 0;
  });
  const reach = (options.cornerNeighbors ?? true) ? 2 : 1;
  const out = new Float64Array(m.data.length);
  for (const region of labelRegions(similar, [r.rows, r.cols], reach).regions) {
    if (region.some((i) => isForeground(m.data[i]!))) for (const i of region) out[i] = 1;
  }
  return flatTo2D(out, r.rows, r.cols);
}

/**
 * Two-phase segmentation with the Chan-Vese active contour model (Wolfram
 * `ChanVeseBinarize`).
 *
 * It evolves a level set that lowers `mu * length + nu * area + lambda1 * inside variance +
 * lambda2 * outside variance` with the semi-implicit scheme of Getreuer (*Image Processing On
 * Line*, 2012), as `skimage.segmentation.chan_vese` does. The image is rescaled to `[0, 1]`
 * first. Which phase is the foreground depends on the initial contour.
 *
 * @param image - Gray or colour image
 * @param options - Marker, weights and stop criteria
 * @returns Binary image (`0`/`1`)
 */
export function chanVeseBinarize(image: RasterImage, options: ChanVeseOptions = {}): Image2D {
  const fn = 'chanVeseBinarize';
  const raster = readRaster(fn, image);
  const { rows, cols } = raster;
  const mu = assertImageFiniteNumber(fn, 'mu', options.mu ?? 0.25);
  const nu = assertImageFiniteNumber(fn, 'nu', options.nu ?? 0);
  const l1 = assertImageFiniteNumber(fn, 'lambda1', options.lambda1 ?? 1);
  const l2 = assertImageFiniteNumber(fn, 'lambda2', options.lambda2 ?? 1);
  if (mu < 0) throw new RangeError(`${fn}: mu must be non-negative`);
  const maxIt = assertImagePositiveInt(fn, 'maxIterations', options.maxIterations ?? 500);
  const tol = assertImgPositiveNumber(fn, 'tolerance', options.tolerance ?? 1e-3);
  const dt = assertImgPositiveNumber(fn, 'timeStep', options.timeStep ?? 0.5);

  const img = rasterIntensity(raster);
  if (img.some((v) => !Number.isFinite(v))) throw new RangeError(`${fn}: image must be finite`);
  const n = img.length;
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of img) {
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const span = hi > lo ? hi - lo : 1;
  for (let i = 0; i < n; i++) img[i] = (img[i]! - lo) / span;

  let phi: Float64Array;
  if (options.marker !== undefined) {
    const m = assert2DImage(fn, options.marker);
    if (m.rows !== rows || m.cols !== cols) {
      throw new RangeError(`${fn}: marker must have the image height and width`);
    }
    phi = m.data.map((v) => (isForeground(v) ? 1 : -1));
  } else {
    phi = Float64Array.from({ length: n }, (_, i) => {
      const s = Math.PI / 5;
      return Math.sin(s * Math.floor(i / cols)) * Math.sin(s * (i % cols));
    });
  }

  const eta = 1e-16;
  for (let it = 0; it < maxIt; it++) {
    let inSum = 0;
    let inCount = 0;
    let total = 0;
    for (let i = 0; i < n; i++) {
      total += img[i]!;
      if (phi[i]! > 0) {
        inSum += img[i]!;
        inCount++;
      }
    }
    const c1 = inCount > 0 ? inSum / inCount : 0;
    const c2 = inCount < n ? (total - inSum) / (n - inCount) : 0;
    const next = new Float64Array(n);
    let change = 0;
    for (let r = 0; r < rows; r++) {
      const up = r > 0 ? -cols : 0;
      const down = r < rows - 1 ? cols : 0;
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const p = phi[i]!;
        const e = phi[i + (c < cols - 1 ? 1 : 0)]!;
        const w = phi[i - (c > 0 ? 1 : 0)]!;
        const s = phi[i + down]!;
        const u = phi[i + up]!;
        const dx = (e - w) / 2;
        const dy = (s - u) / 2;
        const k1 = 1 / Math.sqrt(eta + (e - p) ** 2 + dy * dy);
        const k2 = 1 / Math.sqrt(eta + (p - w) ** 2 + dy * dy);
        const k3 = 1 / Math.sqrt(eta + dx * dx + (s - p) ** 2);
        const k4 = 1 / Math.sqrt(eta + dx * dx + (p - u) ** 2);
        const delta = dt / (1 + p * p);
        const v = img[i]!;
        const force = -nu - l1 * (v - c1) ** 2 + l2 * (v - c2) ** 2;
        next[i] =
          (p + delta * (mu * (e * k1 + w * k2 + s * k3 + u * k4) + force)) /
          (1 + mu * delta * (k1 + k2 + k3 + k4));
        change += (next[i]! - p) ** 2;
      }
    }
    phi = next;
    if (Math.sqrt(change / n) <= tol) break;
  }
  return flatTo2D(
    phi.map((v) => (v > 0 ? 1 : 0)),
    rows,
    cols
  );
}
