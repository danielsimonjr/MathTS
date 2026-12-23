/**
 * Resizing of images and volumes: `imresize`, `imresize3`, `impyramid` (MATLAB).
 *
 * @packageDocumentation
 */

import { padIndex } from '../img-core/boundary.js';
import {
  type FlatND,
  type Image2D,
  type Image3D,
  type NDImage,
  computeImgStrides,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { keysCubic } from './grid-sample.js';

/** Interpolation methods of {@link imresize} and {@link imresize3}. */
export type ResizeMethod =
  | 'nearest'
  | 'bilinear'
  | 'bicubic'
  | 'box'
  | 'triangle'
  | 'linear'
  | 'cubic'
  | 'lanczos2'
  | 'lanczos3';

/** Options for {@link imresize} and {@link imresize3}. */
export interface ResizeOptions {
  /** Interpolation method. Default `'bicubic'`. */
  method?: ResizeMethod;
  /** Widen the kernel when the image shrinks. Default: `true`, except for `'nearest'`. */
  antialiasing?: boolean;
}

interface ResizeKernel {
  width: number;
  weight: (x: number) => number;
}

const lanczos =
  (a: number) =>
  (x: number): number => {
    if (Math.abs(x) >= a) return 0;
    if (x === 0) return 1;
    const p = Math.PI * x;
    return (a * Math.sin(p) * Math.sin(p / a)) / (p * p);
  };

const BOX: ResizeKernel = { width: 1, weight: (x) => (x >= -0.5 && x < 0.5 ? 1 : 0) };
const TRIANGLE: ResizeKernel = { width: 2, weight: (x) => Math.max(0, 1 - Math.abs(x)) };
const CUBIC: ResizeKernel = { width: 4, weight: keysCubic };

const KERNELS: Record<ResizeMethod, ResizeKernel> = {
  nearest: BOX,
  box: BOX,
  bilinear: TRIANGLE,
  linear: TRIANGLE,
  triangle: TRIANGLE,
  bicubic: CUBIC,
  cubic: CUBIC,
  lanczos2: { width: 4, weight: lanczos(2) },
  lanczos3: { width: 6, weight: lanczos(3) },
};

/** Applies `mix(output line, input line)` along one axis, for an output of `n` elements. */
export function mapAxis(
  img: FlatND,
  axis: number,
  n: number,
  mix: (line: Float64Array, out: Float64Array) => void
): FlatND {
  const shape = img.shape.slice();
  shape[axis] = n;
  const strides = computeImgStrides(shape);
  const data = new Float64Array(shape.reduce((a, b) => a * b, 1));
  const line = new Float64Array(img.shape[axis]);
  const out = new Float64Array(n);
  const inner = strides[axis];
  const blocks = inner === 0 || n === 0 ? 0 : data.length / (inner * n);
  for (let b = 0; b < blocks; b++) {
    for (let k = 0; k < inner; k++) {
      const src = b * inner * line.length + k;
      const dst = b * inner * n + k;
      for (let i = 0; i < line.length; i++) line[i] = img.data[src + i * inner];
      mix(line, out);
      for (let i = 0; i < n; i++) data[dst + i * inner] = out[i];
    }
  }
  return { data, shape, strides };
}

function resizeAxis(
  img: FlatND,
  axis: number,
  n: number,
  scale: number,
  kernel: ResizeKernel,
  antialiasing: boolean
): FlatND {
  const size = img.shape[axis];
  const shrink = antialiasing && scale < 1 ? scale : 1;
  const width = kernel.width / shrink;
  const count = Math.ceil(width) + 2;
  const rows = Array.from({ length: n }, (_, i) => {
    // Centre of output element i on the input grid (0-based), when the outer edges coincide.
    const u = (i + 0.5) / scale - 0.5;
    const left = Math.floor(u + 1 - width / 2) - 1;
    const weights = Float64Array.from({ length: count }, (__, k) =>
      kernel.weight(shrink * (u - (left + k)))
    );
    const total = weights.reduce((a, b) => a + b, 0);
    return {
      at: Int32Array.from(weights, (__, k) => padIndex(left + k, size, 'reflect')),
      weights: weights.map((w) => w / total),
    };
  });
  return mapAxis(img, axis, n, (line, out) => {
    rows.forEach(({ at, weights }, i) => {
      let sum = 0;
      for (let k = 0; k < count; k++) if (weights[k] !== 0) sum += weights[k] * line[at[k]];
      out[i] = sum;
    });
  });
}

/** Resizes the first `rank` axes; the others (colour channels) keep their size. */
function resizeND(
  fn: string,
  image: NDImage,
  rank: number,
  size: number | readonly number[],
  options: ResizeOptions
): NDImage {
  const img = flattenND(fn, image);
  if (img.data.length === 0) throw new RangeError(`${fn}: image must not be empty`);
  const method = options.method ?? 'bicubic';
  if (!Object.hasOwn(KERNELS, method)) {
    throw new TypeError(`${fn}: unknown method "${String(method)}"`);
  }
  const antialiasing = options.antialiasing ?? method !== 'nearest';
  const sides = img.shape.slice(0, rank);
  let scales: number[];
  let out: number[];
  if (typeof size === 'number') {
    if (!Number.isFinite(size) || size <= 0) {
      throw new RangeError(`${fn}: the scale must be positive and finite`);
    }
    scales = sides.map(() => size);
    out = sides.map((s) => Math.ceil(s * size));
  } else {
    if (!Array.isArray(size) || size.some((v) => typeof v !== 'number')) {
      throw new TypeError(`${fn}: size must be a scale or an array of ${rank} lengths`);
    }
    if (size.length !== rank) throw new RangeError(`${fn}: size must hold ${rank} lengths`);
    const known = size.findIndex((v) => !Number.isNaN(v));
    if (known < 0) throw new RangeError(`${fn}: at least one length must be given`);
    const ratio = size[known] / sides[known];
    const exact = size.map((v, d) => (Number.isNaN(v) ? sides[d] * ratio : v));
    if (exact.some((v) => !Number.isFinite(v) || v <= 0)) {
      throw new RangeError(`${fn}: the lengths must be positive and finite`);
    }
    scales = exact.map((v, d) => v / sides[d]);
    out = exact.map((v) => Math.ceil(v));
  }
  let cur = img;
  for (let d = 0; d < rank; d++) {
    if (scales[d] === 1 && out[d] === sides[d]) continue;
    cur = resizeAxis(cur, d, out[d], scales[d], KERNELS[method], antialiasing);
  }
  return unflattenND(cur.data, cur.shape);
}

/**
 * Resizes an image (MATLAB `imresize`). The outer edges of the first and last pixels stay in
 * place, samples beyond the border are mirrored, and the kernel widens when the image shrinks.
 *
 * @param image - `rows x cols` image or `rows x cols x channels` colour image
 * @param size - Scale factor, or `[rows, cols]`; one length may be `NaN` to keep the aspect ratio
 * @param options - Method (default `'bicubic'`) and antialiasing
 * @returns Resized image
 *
 * @example
 * imresize([[1, 2], [3, 4]], 2, { method: 'nearest' }) // each pixel becomes a 2 x 2 block
 */
export function imresize(
  image: Image2D,
  size: number | readonly [number, number],
  options?: ResizeOptions
): Image2D;
export function imresize(
  image: Image3D,
  size: number | readonly [number, number],
  options?: ResizeOptions
): Image3D;
export function imresize(
  image: Image2D | Image3D,
  size: number | readonly [number, number],
  options: ResizeOptions = {}
): NDImage {
  const fn = 'imresize';
  const rank = flattenND(fn, image).shape.length;
  if (rank !== 2 && rank !== 3) throw new TypeError(`${fn}: expected a 2-D or colour image`);
  return resizeND(fn, image, 2, size, options);
}

/**
 * Resizes a volume (MATLAB `imresize3`), with the rules of {@link imresize} on three axes.
 *
 * @param volume - 3-D array
 * @param size - Scale factor, or the three output lengths (`NaN` keeps the aspect ratio)
 * @param options - Method (default `'cubic'`) and antialiasing
 * @returns Resized volume
 */
export function imresize3(
  volume: Image3D,
  size: number | readonly [number, number, number],
  options: ResizeOptions = {}
): Image3D {
  const fn = 'imresize3';
  if (flattenND(fn, volume).shape.length !== 3) throw new TypeError(`${fn}: expected a 3-D volume`);
  return resizeND(fn, volume, 3, size, options) as Image3D;
}

/** The generating kernel of Burt and Adelson with `a = 0.375`. */
const PYRAMID = [0.0625, 0.25, 0.375, 0.25, 0.0625];

/**
 * One level of a Gaussian pyramid (MATLAB `impyramid`), with the 5-tap kernel of Burt and
 * Adelson (`a = 0.375`).
 *
 * - `'reduce'` smooths and keeps every second pixel: `ceil(m / 2)` by `ceil(n / 2)`.
 * - `'expand'` interpolates between the pixels: `2 m - 1` by `2 n - 1`.
 *
 * Pixels beyond the border repeat the edge, so a constant image stays constant in both
 * directions.
 *
 * @param image - `rows x cols` image or `rows x cols x channels` colour image
 * @param direction - `'reduce'` or `'expand'`
 * @returns The next pyramid level
 */
export function impyramid(image: Image2D, direction: 'reduce' | 'expand'): Image2D;
export function impyramid(image: Image3D, direction: 'reduce' | 'expand'): Image3D;
export function impyramid(image: Image2D | Image3D, direction: 'reduce' | 'expand'): NDImage {
  const fn = 'impyramid';
  let img = flattenND(fn, image);
  if (img.shape.length !== 2 && img.shape.length !== 3) {
    throw new TypeError(`${fn}: expected a 2-D or colour image`);
  }
  if (img.data.length === 0) throw new RangeError(`${fn}: image must not be empty`);
  if (direction !== 'reduce' && direction !== 'expand') {
    throw new TypeError(`${fn}: direction must be 'reduce' or 'expand'`);
  }
  for (const axis of [0, 1]) {
    const size = img.shape[axis];
    const at = (line: Float64Array, i: number): number => line[Math.min(size - 1, Math.max(0, i))];
    img =
      direction === 'reduce'
        ? mapAxis(img, axis, Math.ceil(size / 2), (line, out) => {
            for (let i = 0; i < out.length; i++) {
              out[i] = PYRAMID.reduce((s, w, k) => s + w * at(line, 2 * i + k - 2), 0);
            }
          })
        : mapAxis(img, axis, 2 * size - 1, (line, out) => {
            for (let i = 0; i < out.length; i++) {
              const j = Math.floor(i / 2);
              out[i] =
                i % 2 === 1
                  ? 0.5 * (at(line, j) + at(line, j + 1))
                  : 0.125 * (at(line, j - 1) + at(line, j + 1)) + 0.75 * at(line, j);
            }
          });
  }
  return unflattenND(img.data, img.shape);
}
