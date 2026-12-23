/**
 * Wolfram Language image warps: `ImageTransformation`, `ImageForwardTransformation` and
 * `ImagePerspectiveTransformation`.
 *
 * Positions are `[row, column]`; the centre of the first pixel is `[0, 0]`.
 *
 * @packageDocumentation
 */

import { assertImagePositiveInt } from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { solveDenseLinear } from '../../numeric/splines-and-interpolation/helpers.js';
import { type ImagePadding } from './image-frames.js';
import { type Raster, type RasterImage, readRaster, writeRasterAs } from './raster.js';

/** A map between `[row, column]` positions. */
export type PositionMap = (position: [number, number]) => readonly [number, number];

/** Options for {@link imageForwardTransformation}. */
export interface ForwardTransformationOptions {
  /** Size `[width, height]` of the result (default: the image size). */
  size?: readonly [number, number];
  /** Value of the pixels that no part of the image reaches (default 0). */
  background?: number;
}

/** Options for {@link imageTransformation} and {@link imagePerspectiveTransformation}. */
export interface ImageTransformationOptions {
  /** Size `[width, height]` of the result (default: the image size). */
  size?: readonly [number, number];
  /** Interpolation (default `'bilinear'`; `'bicubic'` is the Catmull-Rom cubic). */
  resampling?: 'nearest' | 'bilinear' | 'bicubic';
  /** Values outside the image: a constant (default 0) or a boundary mode. */
  padding?: ImagePadding;
}

function targetSize(
  fn: string,
  r: Raster,
  size: readonly [number, number] | undefined
): [rows: number, cols: number] {
  if (size === undefined) return [r.rows, r.cols];
  return [
    assertImagePositiveInt(fn, 'height', size[1]),
    assertImagePositiveInt(fn, 'width', size[0]),
  ];
}

function callMap(
  fn: string,
  map: PositionMap,
  row: number,
  col: number
): readonly [number, number] {
  const q = map([row, col]);
  if (!Array.isArray(q) || q.length !== 2 || q.some((v) => typeof v !== 'number')) {
    throw new TypeError(`${fn}: the map must return a [row, column] pair of numbers`);
  }
  return q;
}

/** Interpolation weights around a coordinate: `[first index, weights]`. */
function stencil(x: number, method: 'nearest' | 'bilinear' | 'bicubic'): [number, number[]] {
  if (method === 'nearest') return [Math.floor(x + 0.5), [1]];
  const i = Math.floor(x);
  const t = x - i;
  if (method === 'bilinear') return t === 0 ? [i, [1]] : [i, [1 - t, t]];
  return [
    i - 1,
    [
      ((-0.5 * t + 1) * t - 0.5) * t,
      (1.5 * t - 2.5) * t * t + 1,
      ((-1.5 * t + 2) * t + 0.5) * t,
      (0.5 * t - 0.5) * t * t,
    ],
  ];
}

function warp<T extends RasterImage>(
  fn: string,
  image: T,
  map: PositionMap,
  options: ImageTransformationOptions
): T {
  const r = readRaster(fn, image);
  const [rows, cols] = targetSize(fn, r, options.size);
  const method = options.resampling ?? 'bilinear';
  if (method !== 'nearest' && method !== 'bilinear' && method !== 'bicubic') {
    throw new TypeError(`${fn}: unsupported resampling "${String(method)}"`);
  }
  const padding = options.padding ?? 0;
  const constant = typeof padding === 'number';
  const mode = constant ? 'constant' : normalizeBoundaryMode(fn, padding);
  const outside = constant ? padding : 0;
  const { channels } = r;
  const data = new Float64Array(rows * cols * channels).fill(outside);
  for (let i = 0; i < rows * cols; i++) {
    const [y, x] = callMap(fn, map, Math.floor(i / cols), i % cols);
    if (!Number.isFinite(y) || !Number.isFinite(x)) continue;
    // A constant fill applies outside the hull of the pixel centres, as in scipy.ndimage.
    if (constant && (y < 0 || x < 0 || y > r.rows - 1 || x > r.cols - 1)) continue;
    const [r0, wy] = stencil(y, method);
    const [c0, wx] = stencil(x, method);
    // Inside the image the cubic stencil can reach one line out: repeat the edge there.
    const reach = constant ? 'nearest' : mode;
    for (let k = 0; k < channels; k++) {
      let s = 0;
      for (let a = 0; a < wy.length; a++) {
        const rr = padIndex(r0 + a, r.rows, reach);
        for (let b = 0; b < wx.length; b++) {
          const cc = padIndex(c0 + b, r.cols, reach);
          s += wy[a]! * wx[b]! * r.data[(rr * r.cols + cc) * channels + k]!;
        }
      }
      data[i * channels + k] = s;
    }
  }
  return writeRasterAs(image, { ...r, rows, cols, data });
}

/**
 * Warps an image by a map from new to old positions (Wolfram `ImageTransformation`): the
 * result at `p` is the image at `map(p)`.
 *
 * @param image - Gray or colour image
 * @param map - Map from a position in the result to a position in the image
 * @param options - `{ size, resampling = 'bilinear', padding = 0 }`
 * @returns Warped image
 * @example
 * imageTransformation([[1, 2, 3]], ([r, c]) => [r, 2 - c]); // [[3, 2, 1]]
 */
export function imageTransformation<T extends RasterImage>(
  image: T,
  map: PositionMap,
  options: ImageTransformationOptions = {}
): T {
  const fn = 'imageTransformation';
  if (typeof map !== 'function') throw new TypeError(`${fn}: map must be a function`);
  return warp(fn, image, map, options);
}

/**
 * Warps an image by a map from old to new positions (Wolfram `ImageForwardTransformation`):
 * the image value at `p` moves to `map(p)`.
 *
 * The pixel centres form a triangle mesh. Each mapped triangle is filled with the linear
 * interpolation of its three corner values, so a continuous map leaves no holes. Where parts
 * of the image land on each other, the later part in raster order wins.
 *
 * @param image - Gray or colour image
 * @param map - Map from a position in the image to a position in the result
 * @param options - `{ size, background = 0 }`
 * @returns Warped image
 */
export function imageForwardTransformation<T extends RasterImage>(
  image: T,
  map: PositionMap,
  options: ForwardTransformationOptions = {}
): T {
  const fn = 'imageForwardTransformation';
  if (typeof map !== 'function') throw new TypeError(`${fn}: map must be a function`);
  const r = readRaster(fn, image);
  const [rows, cols] = targetSize(fn, r, options.size);
  const { channels } = r;
  const data = new Float64Array(rows * cols * channels).fill(options.background ?? 0);
  const at = Array.from({ length: r.rows * r.cols }, (_, i) =>
    callMap(fn, map, Math.floor(i / r.cols), i % r.cols)
  );
  const put = (y: number, x: number, corners: readonly number[], w: readonly number[]): void => {
    for (let k = 0; k < channels; k++) {
      let s = 0;
      corners.forEach((p, j) => (s += w[j]! * r.data[p * channels + k]!));
      data[(y * cols + x) * channels + k] = s;
    }
  };
  const slack = 1e-9;
  const fill = (corners: readonly [number, number, number]): void => {
    const [a, b, c] = corners.map((p) => at[p]!) as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    const ys = [a[0], b[0], c[0]];
    const xs = [a[1], b[1], c[1]];
    if (![...ys, ...xs].every(Number.isFinite)) return;
    const det = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(det) < 1e-14) return;
    const y1 = Math.min(rows - 1, Math.floor(Math.max(...ys) + slack));
    const x1 = Math.min(cols - 1, Math.floor(Math.max(...xs) + slack));
    for (let y = Math.max(0, Math.ceil(Math.min(...ys) - slack)); y <= y1; y++) {
      for (let x = Math.max(0, Math.ceil(Math.min(...xs) - slack)); x <= x1; x++) {
        const wb = ((y - a[0]) * (c[1] - a[1]) - (x - a[1]) * (c[0] - a[0])) / det;
        const wc = ((b[0] - a[0]) * (x - a[1]) - (b[1] - a[1]) * (y - a[0])) / det;
        const wa = 1 - wb - wc;
        if (Math.min(wa, wb, wc) >= -slack) put(y, x, corners, [wa, wb, wc]);
      }
    }
  };
  for (let y = 0; y + 1 < r.rows; y++) {
    for (let x = 0; x + 1 < r.cols; x++) {
      const p = y * r.cols + x;
      fill([p, p + 1, p + r.cols]);
      fill([p + r.cols + 1, p + r.cols, p + 1]);
    }
  }
  // An image with one row or one column has no triangles: move its pixels.
  if (r.rows === 1 || r.cols === 1) {
    at.forEach(([y, x], p) => {
      const yy = Math.round(y);
      const xx = Math.round(x);
      if (yy >= 0 && yy < rows && xx >= 0 && xx < cols) put(yy, xx, [p], [1]);
    });
  }
  return writeRasterAs(image, { ...r, rows, cols, data });
}

/** Extends a 2x2 or 2x3 matrix to a 3x3 homogeneous one. */
export function homogeneousMatrix(
  fn: string,
  matrix: readonly (readonly number[])[]
): [number[], number[], number[]] {
  const ok =
    Array.isArray(matrix) &&
    (matrix.length === 2 || matrix.length === 3) &&
    matrix.every(
      (row: unknown) =>
        Array.isArray(row) &&
        row.length === (matrix[0] as unknown[]).length &&
        row.every((v) => typeof v === 'number' && Number.isFinite(v))
    ) &&
    (matrix[0]!.length === 3 || (matrix[0]!.length === 2 && matrix.length === 2));
  if (!ok) throw new TypeError(`${fn}: matrix must be a finite 2x2, 2x3 or 3x3 matrix`);
  const [a, b, c] = matrix;
  return [[a![0]!, a![1]!, a![2] ?? 0], [b![0]!, b![1]!, b![2] ?? 0], c ? [...c] : [0, 0, 1]];
}

/** Applies a 3x3 homogeneous matrix to a position. */
export function applyHomography(
  m: readonly (readonly number[])[],
  y: number,
  x: number
): [number, number] {
  const w = m[2]![0]! * y + m[2]![1]! * x + m[2]![2]!;
  return [
    (m[0]![0]! * y + m[0]![1]! * x + m[0]![2]!) / w,
    (m[1]![0]! * y + m[1]![1]! * x + m[1]![2]!) / w,
  ];
}

/** Inverse of a 3x3 matrix. */
export function invert3(
  fn: string,
  m: readonly (readonly number[])[]
): [number[], number[], number[]] {
  const col = [0, 1, 2].map((j) =>
    solveDenseLinear(
      m.map((row) => [...row]),
      [0, 1, 2].map((i) => (i === j ? 1 : 0)),
      fn
    )
  );
  const row = (i: number): number[] => col.map((c) => c[i]!);
  return [row(0), row(1), row(2)];
}

/**
 * Applies a linear fractional transformation to an image (Wolfram
 * `ImagePerspectiveTransformation`).
 *
 * The matrix acts on homogeneous positions: `[row', column', w] = M [row, column, 1]`, and the
 * content at `[row, column]` moves to `[row' / w, column' / w]`. A 2x2 matrix is a linear map
 * and a 2x3 matrix an affine map.
 *
 * @param image - Gray or colour image
 * @param matrix - Invertible 2x2, 2x3 or 3x3 matrix
 * @param options - `{ size, resampling = 'bilinear', padding = 0 }`
 * @returns Warped image
 */
export function imagePerspectiveTransformation<T extends RasterImage>(
  image: T,
  matrix: readonly (readonly number[])[],
  options: ImageTransformationOptions = {}
): T {
  const fn = 'imagePerspectiveTransformation';
  const inverse = invert3(fn, homogeneousMatrix(fn, matrix));
  return warp(fn, image, ([y, x]) => applyHomography(inverse, y, x), options);
}
