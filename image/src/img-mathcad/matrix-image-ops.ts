/**
 * Point operations, histograms, noise and small filters of the PTC Mathcad image functions:
 * `blend`, `mask`, `invertimage`, `funmap`, `levelmap`, `replace`, `subcolor`, `equalize`,
 * `imhist`, `imhist2`, `hist2d`, `getnoise`, `centsmooth`, `cnvxhull`, `matconv`, `matdeconv`,
 * `funconv` and `funcdeconv`.
 *
 * Mathcad stores gray images as matrices with levels `0..255`, so the functions that need a
 * full scale have a `maxValue` option with the default `255`.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type Image2D,
  type Image3D,
  type NDImage,
  assert2DImage,
  assert3DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  createImageRng,
  drawGaussian,
  flatTo2D,
  flatTo3D,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { ndConvolve } from '../img-spatial/nd-convolve.js';
import { deconvwnr } from '../img-deconv/wiener-reg.js';
import { hullPixels, isForeground } from '../img-regions/region-core.js';

/** Options for {@link blend}. */
export interface BlendOptions {
  /** Weight of the second image in `[0, 1]` (default `0.5`). Only used by `'normal'`. */
  alpha?: number;
  /**
   * `'normal'` (default): `(1 - alpha) a + alpha b`; `'screen'`: `a + b - a b / maxValue`;
   * `'multiply'`: `a b / maxValue`.
   */
  mode?: 'normal' | 'screen' | 'multiply';
  /** Full-scale value of the images (default `255`). */
  maxValue?: number;
}

/** Options for {@link getnoise}. */
export interface GetnoiseOptions {
  /** Seed of the generator; without it the noise differs on each call. */
  seed?: number;
  /** `'gaussian'` (default) or `'uniform'` zero-mean noise. */
  distribution?: 'gaussian' | 'uniform';
  /** Unit of the signal-to-noise ratio: `'power'` ratio (default) or `'dB'`. */
  unit?: 'power' | 'dB';
}

/** Joint histogram returned by {@link hist2d}. */
export interface Hist2dResult {
  /** `counts[i][j]`: number of pairs in bin `i` of the first and bin `j` of the second image. */
  counts: number[][];
  /** Bin edges of the first image. */
  xEdges: number[];
  /** Bin edges of the second image. */
  yEdges: number[];
}

/** Options for {@link matconv} and {@link funconv}. */
export interface MatconvOptions {
  /** Boundary extension mode (default `'constant'`, zero padding). */
  mode?: BoundaryMode;
  /** Fill value of `'constant'` mode (default `0`). */
  cval?: number;
}

/** Kernel function of {@link funconv}: weight at the offset `(dr, dc)` from the centre. */
export type ImageKernelFunction = (dr: number, dc: number) => number;

function mapPixels(fn: string, image: NDImage, f: (v: number) => number): NDImage {
  const flat = flattenND(fn, image);
  return unflattenND(flat.data.map(f), flat.shape);
}

function zipPixels(
  fn: string,
  a: NDImage,
  b: NDImage,
  f: (x: number, y: number) => number
): NDImage {
  const fa = flattenND(fn, a);
  const fb = flattenND(fn, b);
  if (fa.shape.join() !== fb.shape.join()) {
    throw new RangeError(`${fn}: images must have the same shape`);
  }
  return unflattenND(
    fa.data.map((x, i) => f(x, fb.data[i]!)),
    fa.shape
  );
}

/**
 * Blends two images of the same shape (Mathcad `blend`).
 *
 * @param a - First image
 * @param b - Second image
 * @param options - `{ alpha = 0.5, mode = 'normal', maxValue = 255 }`
 * @returns Blended image
 * @example
 * blend([[0, 100]], [[100, 200]]); // [[50, 150]]
 */
export function blend(a: NDImage, b: NDImage, options: BlendOptions = {}): NDImage {
  const alpha = assertImageFiniteNumber('blend', 'alpha', options.alpha ?? 0.5);
  if (alpha < 0 || alpha > 1) throw new RangeError('blend: alpha must be in [0, 1]');
  const top = assertImgPositiveNumber('blend', 'maxValue', options.maxValue ?? 255);
  switch (options.mode ?? 'normal') {
    case 'normal':
      return zipPixels('blend', a, b, (x, y) => (1 - alpha) * x + alpha * y);
    case 'screen':
      return zipPixels('blend', a, b, (x, y) => x + y - (x * y) / top);
    case 'multiply':
      return zipPixels('blend', a, b, (x, y) => (x * y) / top);
    default:
      throw new TypeError(`blend: unsupported mode "${String(options.mode)}"`);
  }
}

/**
 * Keeps the pixels where the mask is nonzero and sets the others to 0 (Mathcad `mask`).
 *
 * @param image - Image
 * @param maskImage - Mask of the same shape
 * @returns Masked image
 */
export function mask(image: NDImage, maskImage: NDImage): NDImage {
  return zipPixels('mask', image, maskImage, (x, m) => (isForeground(m) ? x : 0));
}

/**
 * Photographic negative `maxValue - v` (Mathcad `invertimage`).
 *
 * @param image - Image
 * @param maxValue - Full-scale value (default `255`)
 * @returns Inverted image
 */
export function invertimage(image: NDImage, maxValue: number = 255): NDImage {
  const top = assertImageFiniteNumber('invertimage', 'maxValue', maxValue);
  return mapPixels('invertimage', image, (v) => top - v);
}

/**
 * Applies a function to every pixel value (Mathcad `funmap`).
 *
 * @param image - Image
 * @param fn - Function of one pixel value
 * @returns Mapped image
 */
export function funmap(image: NDImage, fn: (value: number) => number): NDImage {
  if (typeof fn !== 'function') throw new TypeError('funmap: fn must be a function');
  return mapPixels('funmap', image, (v) => {
    const y: unknown = fn(v);
    if (typeof y !== 'number') throw new TypeError('funmap: fn must return a number');
    return y;
  });
}

/**
 * Remaps the gray levels through a lookup vector (Mathcad `levelmap`): level `g` becomes
 * `levels[g]`.
 *
 * @param image - Image with integer levels `0..levels.length - 1`
 * @param levels - Lookup vector, usually of length 256
 * @returns Remapped image
 */
export function levelmap(image: NDImage, levels: readonly number[]): NDImage {
  const table = flattenND('levelmap', levels);
  if (table.shape.length !== 1) throw new TypeError('levelmap: levels must be a vector');
  return mapPixels('levelmap', image, (v) => {
    if (!Number.isInteger(v) || v < 0 || v >= table.data.length) {
      throw new RangeError(
        `levelmap: level ${v} is not an integer in [0, ${table.data.length - 1}]`
      );
    }
    return table.data[v]!;
  });
}

/**
 * Replaces every pixel value in `[low, high]` (Mathcad `replace`; the plain name `replace` is
 * reserved for text and lists).
 *
 * @param image - Image
 * @param low - Smallest replaced value
 * @param high - Largest replaced value
 * @param value - New value
 * @returns Image with the replaced values
 * @example
 * replaceGray([[0, 5, 9]], 4, 9, 1); // [[0, 1, 1]]
 */
export function replaceGray(image: NDImage, low: number, high: number, value: number): NDImage {
  if (typeof low !== 'number' || typeof high !== 'number' || typeof value !== 'number') {
    throw new TypeError('replaceGray: low, high and value must be numbers');
  }
  if (!(low <= high)) throw new RangeError('replaceGray: low must not exceed high');
  return mapPixels('replaceGray', image, (v) => (v >= low && v <= high ? value : v));
}

/**
 * Substitutes one colour component of an image (Mathcad `subcolor`).
 *
 * @param image - `H x W x C` image
 * @param component - `H x W` replacement plane, or one number for the whole plane
 * @param channel - 0-based channel index
 * @returns Image with the replaced channel
 */
export function subcolor(image: Image3D, component: Image2D | number, channel: number): Image3D {
  const { depth: h, rows: w, cols: ch, data } = assert3DImage('subcolor', image);
  if (typeof channel !== 'number' || !Number.isInteger(channel) || channel < 0 || channel >= ch) {
    throw new RangeError(`subcolor: channel must be an integer in [0, ${ch - 1}]`);
  }
  let at: (i: number) => number;
  if (typeof component === 'number') {
    at = () => component;
  } else {
    const p = assert2DImage('subcolor', component);
    if (p.rows !== h || p.cols !== w) {
      throw new RangeError('subcolor: component must match the image height and width');
    }
    at = (i) => p.data[i]!;
  }
  const out = Float64Array.from(data);
  for (let i = 0; i < h * w; i++) out[i * ch + channel] = at(i);
  return flatTo3D(out, h, w, ch);
}

function levelCounts(fn: string, data: Float64Array, levels: number): number[] {
  const counts = new Array<number>(levels).fill(0);
  for (const v of data) {
    if (!Number.isInteger(v) || v < 0 || v >= levels) {
      throw new RangeError(`${fn}: pixel values must be integers in [0, ${levels - 1}]`);
    }
    counts[v] = counts[v]! + 1;
  }
  return counts;
}

/**
 * Counts of the integer gray levels `0..levels - 1` (Mathcad `imhist`).
 *
 * @param image - Image with integer levels
 * @param levels - Number of levels (default `256`)
 * @returns Count vector of length `levels`
 */
export function imhist(image: NDImage, levels: number = 256): number[] {
  const n = assertImagePositiveInt('imhist', 'levels', levels);
  return levelCounts('imhist', flattenND('imhist', image).data, n);
}

/**
 * Histogram with a chosen number of equal bins over the gray range (Mathcad `imhist2`).
 *
 * @param image - Image
 * @param bins - Number of bins
 * @param range - Gray range `[low, high]` (default `[0, 256]`); the last bin includes `high`
 * @returns Count vector of length `bins`; values outside the range are not counted
 */
export function imhist2(
  image: NDImage,
  bins: number,
  range: readonly [number, number] = [0, 256]
): number[] {
  const { data } = flattenND('imhist2', image);
  const n = assertImagePositiveInt('imhist2', 'bins', bins);
  const edges = uniformEdges('imhist2', range, n);
  const counts = new Array<number>(n).fill(0);
  for (const v of data) {
    const k = binOf(v, edges);
    if (k >= 0) counts[k] = counts[k]! + 1;
  }
  return counts;
}

function uniformEdges(fn: string, range: readonly [number, number], bins: number): number[] {
  if (!Array.isArray(range) || range.length !== 2) {
    throw new TypeError(`${fn}: range must be a [low, high] pair`);
  }
  const lo = assertImageFiniteNumber(fn, 'range[0]', range[0]);
  const hi = assertImageFiniteNumber(fn, 'range[1]', range[1]);
  if (hi <= lo) throw new RangeError(`${fn}: range must be increasing`);
  const step = (hi - lo) / bins;
  return Array.from({ length: bins + 1 }, (_, k) => (k === bins ? hi : lo + k * step));
}

/** Bin index by bisection over the edges; `-1` outside. The last bin is closed. */
function binOf(v: number, edges: readonly number[]): number {
  const n = edges.length - 1;
  if (!(v >= edges[0]! && v <= edges[n]!)) return -1;
  let a = 0;
  let b = n;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (v >= edges[m]!) a = m;
    else b = m;
  }
  return a;
}

/**
 * Joint histogram of the pixel values of two images (Mathcad `hist2d`).
 *
 * @param x - First image
 * @param y - Second image of the same shape
 * @param bins - Bin count, or one per image (default `10`)
 * @param ranges - Value range of each image (default: its minimum and maximum; a constant
 *   image `v` uses `[v - 0.5, v + 0.5]`)
 * @returns `{ counts, xEdges, yEdges }`
 */
export function hist2d(
  x: NDImage,
  y: NDImage,
  bins: number | readonly [number, number] = 10,
  ranges?: readonly [readonly [number, number], readonly [number, number]]
): Hist2dResult {
  const fx = flattenND('hist2d', x);
  const fy = flattenND('hist2d', y);
  if (fx.shape.join() !== fy.shape.join()) {
    throw new RangeError('hist2d: images must have the same shape');
  }
  const [nx, ny] = typeof bins === 'number' ? [bins, bins] : bins;
  assertImagePositiveInt('hist2d', 'bins', nx);
  assertImagePositiveInt('hist2d', 'bins', ny);
  const spanOf = (data: Float64Array): [number, number] => {
    if (data.length === 0) return [0, 1];
    let lo = Infinity;
    let hi = -Infinity;
    for (const v of data) {
      if (!Number.isFinite(v)) throw new RangeError('hist2d: automatic range needs finite values');
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    return lo === hi ? [lo - 0.5, hi + 0.5] : [lo, hi];
  };
  const xEdges = uniformEdges('hist2d', ranges?.[0] ?? spanOf(fx.data), nx);
  const yEdges = uniformEdges('hist2d', ranges?.[1] ?? spanOf(fy.data), ny);
  const counts = Array.from({ length: nx }, () => new Array<number>(ny).fill(0));
  for (let i = 0; i < fx.data.length; i++) {
    const a = binOf(fx.data[i]!, xEdges);
    const b = binOf(fy.data[i]!, yEdges);
    if (a >= 0 && b >= 0) counts[a]![b] = counts[a]![b]! + 1;
  }
  return { counts, xEdges, yEdges };
}

/**
 * Histogram equalization of an integer gray image (Mathcad `equalize`): level `g` becomes
 * `round((levels - 1) * cdf(g))`, where `cdf(g)` is the fraction of pixels at or below `g`.
 *
 * @param image - Image with integer levels `0..levels - 1`
 * @param levels - Number of levels (default `256`)
 * @returns Equalized image with integer levels
 */
export function equalize(image: NDImage, levels: number = 256): NDImage {
  const n = assertImagePositiveInt('equalize', 'levels', levels);
  const flat = flattenND('equalize', image);
  const counts = levelCounts('equalize', flat.data, n);
  let below = 0;
  const table = counts.map((c) => {
    below += c;
    return Math.round(((n - 1) * below) / flat.data.length);
  });
  return unflattenND(
    flat.data.map((v) => table[v]!),
    flat.shape
  );
}

/**
 * Zero-mean noise matrix with a given signal-to-noise ratio against an image
 * (Mathcad `getnoise`): the noise variance is `variance(image) / snr`.
 *
 * @param image - Image that sets the shape and the signal power
 * @param snr - Signal-to-noise ratio (`> 0` as a power ratio, any finite number in dB)
 * @param options - `{ seed, distribution = 'gaussian', unit = 'power' }`
 * @returns Noise array with the shape of `image`; add it to the image to get a noisy one
 */
export function getnoise(image: NDImage, snr: number, options: GetnoiseOptions = {}): NDImage {
  const flat = flattenND('getnoise', image);
  const unit = options.unit ?? 'power';
  if (unit !== 'power' && unit !== 'dB') {
    throw new TypeError("getnoise: unit must be 'power' or 'dB'");
  }
  const dist = options.distribution ?? 'gaussian';
  if (dist !== 'gaussian' && dist !== 'uniform') {
    throw new TypeError("getnoise: distribution must be 'gaussian' or 'uniform'");
  }
  const ratio =
    unit === 'dB'
      ? 10 ** (assertImageFiniteNumber('getnoise', 'snr', snr) / 10)
      : assertImgPositiveNumber('getnoise', 'snr', snr);
  if (options.seed !== undefined) assertImageFiniteNumber('getnoise', 'seed', options.seed);
  const n = flat.data.length;
  if (n === 0) return unflattenND(flat.data, flat.shape);
  const mean = flat.data.reduce((a, v) => a + v, 0) / n;
  const variance = flat.data.reduce((a, v) => a + (v - mean) * (v - mean), 0) / n;
  if (!Number.isFinite(variance)) throw new RangeError('getnoise: image must be finite');
  const sd = Math.sqrt(variance / ratio);
  const rng = createImageRng(options.seed);
  // A uniform variable on [-a, a] has standard deviation a / sqrt(3).
  const draw =
    dist === 'gaussian' ? () => sd * drawGaussian(rng) : () => sd * Math.sqrt(3) * (2 * rng() - 1);
  return unflattenND(Float64Array.from({ length: n }, draw), flat.shape);
}

function planeConvolve(
  fn: string,
  image: Image2D,
  kernel: Image2D,
  options: MatconvOptions
): Image2D {
  assert2DImage(fn, image);
  assert2DImage(fn, kernel);
  return ndConvolve(image, kernel, {
    mode: options.mode ?? 'constant',
    cval: options.cval ?? 0,
  }) as Image2D;
}

/**
 * Centre-weighted 3x3 smoothing (Mathcad `centsmooth`) with the kernel
 * `[[1, 1, 1], [1, 2, 1], [1, 1, 1]] / 10`.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval }`
 * @returns Smoothed image
 */
export function centsmooth(image: Image2D, options: MatconvOptions = {}): Image2D {
  const kernel = [
    [0.1, 0.1, 0.1],
    [0.1, 0.2, 0.1],
    [0.1, 0.1, 0.1],
  ];
  return planeConvolve('centsmooth', image, kernel, { mode: 'nearest', ...options });
}

/**
 * Convolves an image with a kernel matrix; the output has the image size (Mathcad `matconv`).
 *
 * @param image - 2-D gray-scale image
 * @param kernel - 2-D kernel; its centre is at `floor(size / 2)`
 * @param options - `{ mode = 'constant', cval = 0 }`
 * @returns Convolved image
 */
export function matconv(image: Image2D, kernel: Image2D, options: MatconvOptions = {}): Image2D {
  return planeConvolve('matconv', image, kernel, options);
}

/**
 * Deconvolves an image by a kernel matrix with a Wiener filter (Mathcad `matdeconv`).
 * The model of the blur is a circular convolution (`matconv` with `mode: 'wrap'`).
 *
 * @param image - 2-D blurred image
 * @param kernel - 2-D blur kernel with odd side lengths
 * @param noise - Noise-to-signal power ratio (default `0`, the plain inverse filter)
 * @returns Restored image
 */
export function matdeconv(image: Image2D, kernel: Image2D, noise: number = 0): Image2D {
  assert2DImage('matdeconv', image);
  assert2DImage('matdeconv', kernel);
  const ratio = assertImageFiniteNumber('matdeconv', 'noise', noise);
  if (ratio < 0) throw new RangeError('matdeconv: noise must be non-negative');
  return deconvwnr(image, kernel, ratio);
}

/** Samples a kernel function on the offsets `-radius..radius` and scales the sum to 1. */
function sampleKernel(fn: string, kernel: ImageKernelFunction, radius: number): Image2D {
  if (typeof kernel !== 'function') throw new TypeError(`${fn}: kernel must be a function`);
  assertImageFiniteNumber(fn, 'radius', radius);
  if (!Number.isInteger(radius) || radius < 0) {
    throw new RangeError(`${fn}: radius must be a non-negative integer`);
  }
  const n = 2 * radius + 1;
  const rows = Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (__, c) =>
      assertImageFiniteNumber(fn, 'kernel value', kernel(r - radius, c - radius))
    )
  );
  const sum = rows.flat().reduce((a, v) => a + v, 0);
  if (sum === 0) throw new RangeError(`${fn}: the sampled kernel must not sum to 0`);
  return rows.map((row) => row.map((v) => v / sum));
}

/**
 * Convolves an image with a kernel given as a function of the pixel offset
 * (Mathcad `funconv`). The kernel is sampled on `-radius..radius` and scaled to sum 1.
 *
 * @param image - 2-D gray-scale image
 * @param kernel - Weight function `(dr, dc) => number`
 * @param radius - Half width of the kernel support
 * @param options - `{ mode = 'constant', cval = 0 }`
 * @returns Convolved image
 * @example
 * // Gaussian blur with standard deviation 1
 * funconv(image, (r, c) => Math.exp(-(r * r + c * c) / 2), 3);
 */
export function funconv(
  image: Image2D,
  kernel: ImageKernelFunction,
  radius: number,
  options: MatconvOptions = {}
): Image2D {
  return planeConvolve('funconv', image, sampleKernel('funconv', kernel, radius), options);
}

/**
 * Deconvolves an image by a kernel function with a Wiener filter (Mathcad `funcdeconv`), the
 * counterpart of {@link funconv} with `mode: 'wrap'`.
 *
 * @param image - 2-D blurred image
 * @param kernel - Weight function `(dr, dc) => number`
 * @param radius - Half width of the kernel support
 * @param noise - Noise-to-signal power ratio (default `0`)
 * @returns Restored image
 */
export function funcdeconv(
  image: Image2D,
  kernel: ImageKernelFunction,
  radius: number,
  noise: number = 0
): Image2D {
  assert2DImage('funcdeconv', image);
  return matdeconv(image, sampleKernel('funcdeconv', kernel, radius), noise);
}

/**
 * Filled convex hull of the foreground of a binary image (Mathcad `cnvxhull`).
 *
 * A pixel belongs to the result when its centre is inside or on the convex hull of the
 * foreground pixel centres. `convexHull` and `convexHull2D` give the hull of a point list.
 *
 * @param image - 2-D binary image (nonzero is foreground)
 * @returns Binary image (`0`/`1`)
 */
export function cnvxhull(image: Image2D): Image2D {
  const { rows, cols, data } = assert2DImage('cnvxhull', image, true);
  const fg: number[] = [];
  data.forEach((v, i) => {
    if (isForeground(v)) fg.push(i);
  });
  const out = new Float64Array(data.length);
  for (const i of hullPixels(fg, cols)) out[i] = 1;
  return flatTo2D(out, rows, cols);
}
