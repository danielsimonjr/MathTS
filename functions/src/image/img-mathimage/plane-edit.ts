/**
 * Pixel and geometry functions of the Mathcad image-processing library: `imageBinarize`,
 * `imageThreshold`, `imageScale`, `imageTranslate`, `putregion`, `horzflip`, `vertflip`,
 * `extractColorPlane`, `grayToRgb`, `rgbToGray`.
 *
 * Mathcad stores a colour image as one matrix with the red, green and blue planes side by side
 * (`rows x 3 cols`); the functions here accept that packed form and the `rows x cols x 3` form.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
  flatTo3D,
  flattenND,
  is3DColorImage,
} from '../img-core/types.js';
import { binarize } from '../img-wolfram/wolfram-image.js';
import { fliplr, flipud } from '../../typed/array-manipulation/rearranging.js';

/** A colour image: `rows x cols x 3`, or the packed `rows x 3 cols` matrix of Mathcad. */
export type ColorPlanes = Image2D | Image3D;

/**
 * Converts a greyscale image to a binary image (Mathcad `binarize`).
 *
 * - without thresholds: an automatic threshold (Otsu) between the two groups of grey levels;
 *   pixels above it are 1;
 * - with `low`: pixels above `low` are 1;
 * - with `low` and `high`: pixels between the thresholds, both ends included, are `inValue` and
 *   the others `outValue`.
 *
 * @param M - Greyscale image
 * @param low - Threshold, or the lower one of two
 * @param high - Upper threshold
 * @param inValue - Value between the thresholds (default 1)
 * @param outValue - Value outside the thresholds (default 0)
 * @returns Image with two values
 *
 * @example
 * imageBinarize([[0, 5, 9]], 3, 7, 255, 10) // [[10, 255, 10]]
 */
export function imageBinarize(
  M: Image2D,
  low?: number,
  high?: number,
  inValue: number = 1,
  outValue: number = 0
): number[][] {
  const fn = 'imageBinarize';
  const { rows, cols, data } = assert2DImage(fn, M);
  if (data.some(Number.isNaN)) throw new RangeError(`${fn}: the image must not hold NaN`);
  if (low === undefined) {
    if (high !== undefined) throw new TypeError(`${fn}: the upper threshold needs a lower one`);
    return binarize(M) as number[][];
  }
  const lo = assertImageFiniteNumber(fn, 'low', low);
  if (high === undefined)
    return flatTo2D(
      data.map((v) => (v > lo ? 1 : 0)),
      rows,
      cols
    );
  const hi = assertImageFiniteNumber(fn, 'high', high);
  if (hi < lo) throw new RangeError(`${fn}: high must be at least low`);
  assertImageFiniteNumber(fn, 'inValue', inValue);
  assertImageFiniteNumber(fn, 'outValue', outValue);
  return flatTo2D(
    data.map((v) => (v >= lo && v <= hi ? inValue : outValue)),
    rows,
    cols
  );
}

/** Options for {@link imageThreshold}. */
export interface ImageThresholdOptions {
  /** Value of the replaced pixels. Default: the threshold itself. */
  replacement?: number;
}

/**
 * Limits an image at a threshold (Mathcad `threshold`): pixels below `t` become `t`. A negative
 * `t` limits from above: pixels above `-t` become `-t`.
 *
 * @param M - Greyscale image; `NaN` stays
 * @param t - Threshold
 * @param options - `{ replacement }`, for instance 0 to blank the pixels below the threshold
 * @returns Image of the same size
 *
 * @example
 * imageThreshold([[1, 5, 9]], 4) // [[4, 5, 9]]
 * imageThreshold([[1, 5, 9]], -4) // [[1, 4, 4]]
 */
export function imageThreshold(
  M: Image2D,
  t: number,
  options: ImageThresholdOptions = {}
): number[][] {
  const fn = 'imageThreshold';
  const { rows, cols, data } = assert2DImage(fn, M);
  const level = assertImageFiniteNumber(fn, 't', t);
  const limit = Math.abs(level);
  const value = assertImageFiniteNumber(fn, 'replacement', options.replacement ?? limit);
  return flatTo2D(
    data.map((v) => (level < 0 ? (v > limit ? value : v) : v < limit ? value : v)),
    rows,
    cols
  );
}

/**
 * Rescales the grey levels linearly (Mathcad `scale`): the smallest pixel becomes `min` and the
 * largest `max`. A constant image becomes `min`.
 *
 * @param M - Finite greyscale image
 * @param min - New minimum (default 0)
 * @param max - New maximum (default 255)
 * @returns Image of the same size
 *
 * @example
 * imageScale([[1, 2, 3]]) // [[0, 127.5, 255]]
 */
export function imageScale(M: Image2D, min: number = 0, max: number = 255): number[][] {
  const fn = 'imageScale';
  const { rows, cols, data } = assert2DImage(fn, M);
  assertImageFiniteNumber(fn, 'min', min);
  assertImageFiniteNumber(fn, 'max', max);
  if (!data.every(Number.isFinite)) throw new RangeError(`${fn}: the image must be finite`);
  const lo = data.reduce((a, b) => Math.min(a, b), Infinity);
  const hi = data.reduce((a, b) => Math.max(a, b), -Infinity);
  return flatTo2D(
    data.map((v) => (hi > lo ? min + ((v - lo) / (hi - lo)) * (max - min) : min)),
    rows,
    cols
  );
}

/**
 * Moves an image by whole pixels (Mathcad `translate`). The size does not change and the free
 * pixels take the value `pad`.
 *
 * @param M - Image
 * @param rows - Rows to move down (negative: up)
 * @param cols - Columns to move right (negative: left)
 * @param pad - Value of the free pixels (default 0)
 * @returns Image of the same size
 *
 * @example
 * imageTranslate([[1, 2], [3, 4]], 1, 0, 9) // [[9, 9], [1, 2]]
 */
export function imageTranslate(
  M: Image2D,
  rows: number,
  cols: number,
  pad: number = 0
): number[][] {
  const fn = 'imageTranslate';
  const img = assert2DImage(fn, M);
  for (const [name, v] of Object.entries({ rows, cols })) {
    if (!Number.isInteger(assertImageFiniteNumber(fn, name, v))) {
      throw new RangeError(`${fn}: ${name} must be an integer`);
    }
  }
  assertImageFiniteNumber(fn, 'pad', pad);
  return Array.from({ length: img.rows }, (_, r) =>
    Array.from({ length: img.cols }, (__, c) => {
      const [y, x] = [r - rows, c - cols];
      return y < 0 || y >= img.rows || x < 0 || x >= img.cols ? pad : img.data[y * img.cols + x];
    })
  );
}

/**
 * Puts one image into another (Mathcad `putregion`): a copy of `M` in which `N` covers the
 * pixels from `[row][col]` on.
 *
 * @param M - Image
 * @param N - Image to insert; it must fit
 * @param row - Row of the upper-left pixel of `N`, 0-based
 * @param col - Column of the upper-left pixel of `N`, 0-based
 * @returns Copy of `M` with `N` inserted
 *
 * @example
 * putregion([[1, 2], [3, 4]], [[9]], 1, 0) // [[1, 2], [9, 4]]
 */
export function putregion(M: Image2D, N: Image2D, row: number, col: number): number[][] {
  const fn = 'putregion';
  const m = assert2DImage(fn, M);
  const n = assert2DImage(fn, N);
  for (const [name, v, limit] of [
    ['row', row, m.rows - n.rows],
    ['col', col, m.cols - n.cols],
  ] as const) {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${name} must be an integer`);
    if (!Number.isInteger(v) || v < 0 || v > limit) {
      throw new RangeError(`${fn}: the inserted image must lie inside the image (${name} ${v})`);
    }
  }
  const out = flatTo2D(m.data, m.rows, m.cols);
  for (let r = 0; r < n.rows; r++) {
    for (let c = 0; c < n.cols; c++) out[row + r][col + c] = n.data[r * n.cols + c];
  }
  return out;
}

/**
 * Mirrors an image left to right (Mathcad `horzflip`); the same operation as `fliplr`.
 *
 * @param M - Image
 * @returns Mirrored copy
 *
 * @example
 * horzflip([[1, 2], [3, 4]]) // [[2, 1], [4, 3]]
 */
export function horzflip(M: Image2D): number[][] {
  assert2DImage('horzflip', M);
  return fliplr(M) as number[][];
}

/**
 * Mirrors an image top to bottom (Mathcad `vertflip`); the same operation as `flipud`.
 *
 * @param M - Image
 * @returns Mirrored copy
 *
 * @example
 * vertflip([[1, 2], [3, 4]]) // [[3, 4], [1, 2]]
 */
export function vertflip(M: Image2D): number[][] {
  assert2DImage('vertflip', M);
  return flipud(M) as number[][];
}

/** The three planes of a colour image, interleaved per pixel. */
function readColor(fn: string, M: ColorPlanes): { rows: number; cols: number; data: Float64Array } {
  if (is3DColorImage(M)) {
    const { shape, data } = flattenND(fn, M);
    if (shape.length !== 3 || shape[2] !== 3) {
      throw new RangeError(`${fn}: a colour image needs three channels`);
    }
    return { rows: shape[0], cols: shape[1], data };
  }
  const p = assert2DImage(fn, M);
  if (p.cols % 3 !== 0) {
    throw new RangeError(`${fn}: a packed colour image needs a multiple of 3 columns`);
  }
  const cols = p.cols / 3;
  const data = p.data.map((_, i) => {
    const pixel = Math.floor(i / 3);
    const r = Math.floor(pixel / cols);
    return p.data[r * p.cols + (i % 3) * cols + (pixel % cols)];
  });
  return { rows: p.rows, cols, data };
}

/**
 * Extracts one colour plane (Mathcad `extract`).
 *
 * @param M - Colour image, `rows x cols x 3` or packed `rows x 3 cols`
 * @param n - 1 (red), 2 (green) or 3 (blue)
 * @returns The plane as a greyscale image
 *
 * @example
 * extractColorPlane([[1, 2, 3, 4, 5, 6]], 2) // [[3, 4]]
 */
export function extractColorPlane(M: ColorPlanes, n: 1 | 2 | 3): number[][] {
  const fn = 'extractColorPlane';
  const { rows, cols, data } = readColor(fn, M);
  if (n !== 1 && n !== 2 && n !== 3) throw new RangeError(`${fn}: n must be 1, 2 or 3`);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => data[3 * (r * cols + c) + n - 1])
  );
}

/**
 * Converts a colour image to greyscale (Mathcad `rgb_to_gray`): the luma
 * `0.299 R + 0.587 G + 0.114 B` of ITU-R BT.601.
 *
 * @param M - Colour image, `rows x cols x 3` or packed `rows x 3 cols`
 * @returns Greyscale image
 *
 * @example
 * rgbToGray([[[255, 255, 255], [0, 100, 0]]]) // [[255, 58.7]]
 */
export function rgbToGray(M: ColorPlanes): number[][] {
  const { rows, cols, data } = readColor('rgbToGray', M);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (__, c) => {
      const i = 3 * (r * cols + c);
      return (299 * data[i] + 587 * data[i + 1] + 114 * data[i + 2]) / 1000;
    })
  );
}

/** Options for {@link grayToRgb}. */
export interface GrayToRgbOptions {
  /** Return the packed `rows x 3 cols` matrix of Mathcad. Default `false`. */
  packed?: boolean;
}

/**
 * Colours a greyscale image with a colour map (Mathcad `gray_to_rgb`). Each row of the map is
 * `[level, red, green, blue]`; the colours between two levels are interpolated linearly, and
 * levels outside the map take its first or last colour.
 *
 * @param M - Greyscale image
 * @param colormap - Rows `[level, red, green, blue]` with increasing levels
 * @param options - `{ packed }`
 * @returns `rows x cols x 3` image, or the packed matrix
 *
 * @example
 * grayToRgb([[0, 128, 255]], [[0, 0, 0, 0], [255, 255, 0, 0]]) // a black-to-red ramp
 */
export function grayToRgb(
  M: Image2D,
  colormap: Image2D,
  options?: GrayToRgbOptions & { packed?: false }
): Image3D;
export function grayToRgb(
  M: Image2D,
  colormap: Image2D,
  options: GrayToRgbOptions & { packed: true }
): Image2D;
export function grayToRgb(
  M: Image2D,
  colormap: Image2D,
  options: GrayToRgbOptions = {}
): ColorPlanes {
  const fn = 'grayToRgb';
  const { rows, cols, data } = assert2DImage(fn, M);
  const map = assert2DImage(fn, colormap);
  if (map.cols !== 4) throw new RangeError(`${fn}: the colour map must have 4 columns`);
  const level = (k: number): number => map.data[4 * k];
  for (let k = 0; k < map.rows; k++) {
    if (!Number.isFinite(level(k)) || (k > 0 && level(k) <= level(k - 1))) {
      throw new RangeError(`${fn}: the levels of the colour map must increase`);
    }
  }
  const color = (v: number, channel: number): number => {
    if (Number.isNaN(v)) return NaN;
    let k = 0;
    while (k < map.rows && level(k) < v) k++;
    if (k === 0) return map.data[channel];
    if (k === map.rows) return map.data[4 * (k - 1) + channel];
    const t = (v - level(k - 1)) / (level(k) - level(k - 1));
    return map.data[4 * (k - 1) + channel] * (1 - t) + map.data[4 * k + channel] * t;
  };
  const packed = options.packed === true;
  const out = new Float64Array(3 * data.length);
  data.forEach((v, i) => {
    const r = Math.floor(i / cols);
    for (let ch = 0; ch < 3; ch++) {
      out[packed ? (3 * r + ch) * cols + (i % cols) : 3 * i + ch] = color(v, ch + 1);
    }
  });
  return packed ? flatTo2D(out, rows, 3 * cols) : flatTo3D(out, rows, cols, 3);
}
