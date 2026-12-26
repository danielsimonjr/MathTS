/**
 * Wolfram Language image objects, pixel functions and pixel access on plain arrays:
 * `Image`, `ImageType`, `ImageAdd`, `ImageSubtract`, `ImageMultiply`, `ImageApply`,
 * `ImageApplyIndexed`, `ImageScan`, `ImageClip`, `Lighter`, `Darker`, `ArrayComponents`,
 * `ColorRules`, `PixelValue`, `ImageValue`, `PixelValuePositions`, `ImageValuePositions`,
 * `ReplacePixelValue`, `ReplaceImageValue` and `RandomImage`.
 *
 * Images are nested arrays: `H x W` for gray and `H x W x C` for colour, with values usually
 * in `[0, 1]`. Positions are 0-based `[row, column]` pairs from the top left, not the Wolfram
 * `{x, y}` pairs from the bottom left.
 *
 * @packageDocumentation
 */

import {
  type NDImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  createImageRng,
  drawGaussian,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import {
  type Raster,
  type RasterImage,
  assertInInterval,
  readRaster,
  writeRaster,
  writeRasterAs,
} from './raster.js';

/** Storage type of an {@link ImageObject} (Wolfram `ImageType`). */
export type ImageStorageType = 'bit' | 'byte' | 'bit16' | 'real32' | 'real';

/** An image with a storage type, made by {@link image}. */
export interface ImageObject {
  /** Storage type. */
  readonly type: ImageStorageType;
  /** Number of columns. */
  readonly width: number;
  /** Number of rows. */
  readonly height: number;
  /** Values per pixel. */
  readonly channels: number;
  /** Stored values, in the range of the type. */
  readonly data: RasterImage;
  /** Values scaled to `[0, 1]`, the form that the image functions take. */
  readonly values: RasterImage;
}

/** A pixel: one number for a gray image, a vector for a colour image. */
export type PixelData = number | number[];

/** A 0-based `[row, column]` position; fractions are allowed where stated. */
export type PixelPosition = readonly [number, number];

/** Options for {@link imageValue}. */
export interface ImageValueOptions {
  /** `'nearest'` (default) or `'bilinear'` interpolation between pixel centres. */
  resampling?: 'nearest' | 'bilinear';
}

/** Options for {@link randomImage}. */
export interface RandomImageOptions {
  /** Number of channels (default 1, a gray image). */
  channels?: number;
  /** Seed of the generator; without it every call gives another image. */
  seed?: number;
}

/** Distribution of {@link randomImage}. */
export type RandomImageDistribution =
  | number
  | readonly [number, number]
  | { mean: number; standardDeviation: number }
  | { bernoulli: number };

/** One rule of {@link colorRules}: a value, a `[low, high]` range or a predicate, and a colour. */
export type ColorRule = readonly [
  number | readonly [number, number] | ((value: number) => boolean),
  readonly number[],
];

/** An element of the nested arrays taken by {@link arrayComponents}. */
export type ArrayElement = number | string | boolean | null | readonly ArrayElement[];

/** Nested array of component labels. */
export type ComponentArray = number | ComponentArray[];

const TYPE_MAX: Record<ImageStorageType, number> = {
  bit: 1,
  byte: 255,
  bit16: 65535,
  real32: 1,
  real: 1,
};

/**
 * Makes an image object with a storage type from an array of pixel values (Wolfram `Image`).
 *
 * `'bit'`, `'byte'` and `'bit16'` round the values and clip them to `0..1`, `0..255` and
 * `0..65535`; `'real32'` rounds to single precision; `'real'` keeps the values. The image
 * functions take plain arrays, so pass `img.values` to them.
 *
 * @param data - `H x W` or `H x W x C` array in the range of `type`
 * @param type - Storage type (default `'real'`)
 * @returns Image object
 * @example
 * image([[0, 128, 300]], 'byte').data; // [[0, 128, 255]]
 */
export function image(data: RasterImage, type: ImageStorageType = 'real'): ImageObject {
  const r = readRaster('image', data);
  const top = Object.hasOwn(TYPE_MAX, type) ? TYPE_MAX[type] : undefined;
  if (top === undefined) throw new TypeError(`image: unsupported type "${String(type)}"`);
  const real = type === 'real' || type === 'real32';
  const stored = r.data.map((v) => {
    if (real) return type === 'real32' ? Math.fround(v) : v;
    if (Number.isNaN(v)) throw new RangeError(`image: type "${type}" cannot store NaN`);
    return Math.min(top, Math.max(0, Math.round(v)));
  });
  return {
    type,
    width: r.cols,
    height: r.rows,
    channels: r.channels,
    data: writeRaster({ ...r, data: stored }),
    values: writeRaster({ ...r, data: stored.map((v) => v / top) }),
  };
}

/**
 * Storage type of an image (Wolfram `ImageType`). For a plain array it is the smallest type
 * that holds all values exactly.
 *
 * @param img - Image object of {@link image}, or a pixel array
 * @returns Storage type
 */
export function imageType(img: ImageObject | RasterImage): ImageStorageType {
  if (!Array.isArray(img)) {
    if (img === null || typeof img !== 'object' || !Object.hasOwn(TYPE_MAX, img.type)) {
      throw new TypeError('imageType: expected an image object or a numeric array');
    }
    return img.type;
  }
  const { data } = readRaster('imageType', img);
  for (const type of ['bit', 'byte', 'bit16'] as const) {
    if (data.every((v) => Number.isInteger(v) && v >= 0 && v <= TYPE_MAX[type])) return type;
  }
  return data.every((v) => Object.is(Math.fround(v), v)) ? 'real32' : 'real';
}

/** Combines an image with numbers, pixel vectors and images of the same height and width. */
function combineImages(
  fn: string,
  first: RasterImage,
  others: readonly (number | readonly number[] | RasterImage)[],
  op: (a: number, b: number) => number
): RasterImage {
  let acc: Raster = readRaster(fn, first);
  for (const other of others) {
    let b: Raster;
    const constant =
      typeof other === 'number' || (Array.isArray(other) && !Array.isArray(other[0]));
    if (typeof other === 'number') {
      b = { rows: 1, cols: 1, channels: 1, color: false, data: Float64Array.of(other) };
    } else if (constant) {
      const v = flattenND(fn, other).data;
      b = { rows: 1, cols: 1, channels: v.length, color: true, data: v };
    } else {
      b = readRaster(fn, other);
      if (b.rows !== acc.rows || b.cols !== acc.cols) {
        throw new RangeError(`${fn}: images must have the same height and width`);
      }
    }
    if (b.channels !== acc.channels && b.channels !== 1 && acc.channels !== 1) {
      throw new RangeError(`${fn}: images must have the same number of channels, or one`);
    }
    const a = acc;
    const channels = Math.max(a.channels, b.channels);
    const data = new Float64Array(a.rows * a.cols * channels);
    for (let i = 0; i < data.length; i++) {
      const p = Math.floor(i / channels);
      const k = i - p * channels;
      const x = a.data[p * a.channels + (a.channels === 1 ? 0 : k)]!;
      const y = b.data[(constant ? 0 : p) * b.channels + (b.channels === 1 ? 0 : k)]!;
      data[i] = op(x, y);
    }
    acc = { rows: a.rows, cols: a.cols, channels, color: a.color || b.color, data };
  }
  return writeRaster(acc);
}

/**
 * Adds numbers, pixel vectors or images to an image (Wolfram `ImageAdd`). A gray operand is
 * added to every channel of a colour image. The result is not clipped; see `imageClip`.
 *
 * @param img - Image
 * @param others - Numbers, channel vectors or images of the same height and width
 * @returns Sum image
 */
export function imageAdd(
  img: RasterImage,
  ...others: readonly (number | readonly number[] | RasterImage)[]
): RasterImage {
  return combineImages('imageAdd', img, others, (a, b) => a + b);
}

/**
 * Subtracts numbers, pixel vectors or images from an image (Wolfram `ImageSubtract`). The
 * result is not clipped.
 *
 * @param img - Image
 * @param others - Numbers, channel vectors or images of the same height and width
 * @returns Difference image
 */
export function imageSubtract(
  img: RasterImage,
  ...others: readonly (number | readonly number[] | RasterImage)[]
): RasterImage {
  return combineImages('imageSubtract', img, others, (a, b) => a - b);
}

/**
 * Multiplies an image by numbers, pixel vectors or images (Wolfram `ImageMultiply`). The
 * result is not clipped.
 *
 * @param img - Image
 * @param others - Numbers, channel vectors or images of the same height and width
 * @returns Product image
 */
export function imageMultiply(
  img: RasterImage,
  ...others: readonly (number | readonly number[] | RasterImage)[]
): RasterImage {
  return combineImages('imageMultiply', img, others, (a, b) => a * b);
}

function pixelAt(r: Raster, p: number): PixelData {
  if (!r.color) return r.data[p]!;
  return Array.from(r.data.subarray(p * r.channels, (p + 1) * r.channels));
}

/** Collects pixels returned by a callback; the first one fixes the channel count. */
function collectPixels(
  fn: string,
  rows: number,
  cols: number,
  pixel: (p: number) => PixelData
): RasterImage {
  let channels = -1;
  let color = false;
  let data = new Float64Array(0);
  for (let p = 0; p < rows * cols; p++) {
    const v = pixel(p);
    const vec = Array.isArray(v) ? v : [v];
    if (channels < 0) {
      channels = vec.length;
      color = Array.isArray(v);
      data = new Float64Array(rows * cols * channels);
    }
    if (vec.length !== channels || channels === 0) {
      throw new RangeError(`${fn}: the function must return pixels of one length`);
    }
    vec.forEach((x: unknown, k) => {
      if (typeof x !== 'number') throw new TypeError(`${fn}: the function must return numbers`);
      data[p * channels + k] = x;
    });
  }
  return writeRaster({ rows, cols, channels, color, data });
}

/**
 * Applies a function to the pixels of one or more images (Wolfram `ImageApply`).
 *
 * @param fn - Function of one pixel per image (a number, or a channel vector); it returns a
 *   number or a vector
 * @param images - Images of the same height and width
 * @returns Image of the returned pixels
 * @example
 * imageApply((v) => 1 - (v as number), [[0, 0.25]]); // [[1, 0.75]]
 */
export function imageApply(
  fn: (...pixels: PixelData[]) => PixelData,
  ...images: readonly RasterImage[]
): RasterImage {
  if (typeof fn !== 'function') throw new TypeError('imageApply: fn must be a function');
  if (images.length === 0) throw new RangeError('imageApply: at least one image is needed');
  const rs = images.map((im) => readRaster('imageApply', im));
  const { rows, cols } = rs[0]!;
  if (rs.some((r) => r.rows !== rows || r.cols !== cols)) {
    throw new RangeError('imageApply: images must have the same height and width');
  }
  return collectPixels('imageApply', rows, cols, (p) => fn(...rs.map((r) => pixelAt(r, p))));
}

/**
 * Applies a function of the pixel and its position (Wolfram `ImageApplyIndexed`).
 *
 * @param fn - Function `(pixel, [row, column]) => pixel`
 * @param img - Image
 * @returns Image of the returned pixels
 */
export function imageApplyIndexed(
  fn: (pixel: PixelData, position: [number, number]) => PixelData,
  img: RasterImage
): RasterImage {
  if (typeof fn !== 'function') throw new TypeError('imageApplyIndexed: fn must be a function');
  const r = readRaster('imageApplyIndexed', img);
  return collectPixels('imageApplyIndexed', r.rows, r.cols, (p) =>
    fn(pixelAt(r, p), [Math.floor(p / r.cols), p % r.cols])
  );
}

/**
 * Calls a function for every pixel in raster order and drops the results (Wolfram
 * `ImageScan`).
 *
 * @param fn - Function `(pixel, [row, column]) => void`
 * @param img - Image
 */
export function imageScan(
  fn: (pixel: PixelData, position: [number, number]) => void,
  img: RasterImage
): void {
  if (typeof fn !== 'function') throw new TypeError('imageScan: fn must be a function');
  const r = readRaster('imageScan', img);
  for (let p = 0; p < r.rows * r.cols; p++) {
    fn(pixelAt(r, p), [Math.floor(p / r.cols), p % r.cols]);
  }
}

/**
 * Clips the channel values (Wolfram `ImageClip`): values below `low` become `belowValue` and
 * values above `high` become `aboveValue`.
 *
 * @param img - Image
 * @param range - `[low, high]` (default `[0, 1]`)
 * @param replacement - `[belowValue, aboveValue]` (default `range`)
 * @returns Clipped image; `NaN` stays `NaN`
 */
export function imageClip<T extends RasterImage>(
  img: T,
  range: readonly [number, number] = [0, 1],
  replacement: readonly [number, number] = range
): T {
  const r = readRaster('imageClip', img, true);
  for (const pair of [range, replacement]) {
    if (!Array.isArray(pair) || pair.length !== 2 || pair.some((v) => typeof v !== 'number')) {
      throw new TypeError('imageClip: range and replacement must be pairs of numbers');
    }
  }
  const [lo, hi] = range;
  if (!(lo <= hi)) throw new RangeError('imageClip: range must satisfy low <= high');
  const data = r.data.map((v) => (v < lo ? replacement[0] : v > hi ? replacement[1] : v));
  return writeRasterAs(img, { ...r, data });
}

/**
 * Mixes a colour or an image with white (Wolfram `Lighter`): `v + f (1 - v)`.
 *
 * @param color - Channel vector or image with values in `[0, 1]`
 * @param f - Fraction of white in `[0, 1]` (default `1/3`)
 * @returns Lighter colour or image
 */
export function lighter(color: NDImage, f: number = 1 / 3): NDImage {
  const flat = flattenND('lighter', color);
  const w = assertInInterval('lighter', 'f', f, 0, 1);
  return unflattenND(
    flat.data.map((v) => v + w * (1 - v)),
    flat.shape
  );
}

/**
 * Mixes a colour or an image with black (Wolfram `Darker`): `v (1 - f)`.
 *
 * @param color - Channel vector or image with values in `[0, 1]`
 * @param f - Fraction of black in `[0, 1]` (default `1/3`)
 * @returns Darker colour or image
 */
export function darker(color: NDImage, f: number = 1 / 3): NDImage {
  const flat = flattenND('darker', color);
  const w = assertInInterval('darker', 'f', f, 0, 1);
  return unflattenND(
    flat.data.map((v) => v * (1 - w)),
    flat.shape
  );
}

/**
 * Colours an array by rules (Wolfram option `ColorRules` of `ArrayPlot` and `Colorize`): each
 * value gets the colour of the first rule that matches it.
 *
 * @param data - 2-D array of values or labels
 * @param rules - `[value | [low, high] | predicate, color]` pairs
 * @param defaultColor - Colour of a value without a rule (default all zeros, black)
 * @returns `H x W x C` image
 * @example
 * colorRules([[0, 1]], [[1, [1, 0, 0]]]); // [[[0, 0, 0], [1, 0, 0]]]
 */
export function colorRules(
  data: number[][],
  rules: readonly ColorRule[],
  defaultColor?: readonly number[]
): RasterImage {
  const r = readRaster('colorRules', data);
  if (r.color) throw new TypeError('colorRules: data must be a 2-D array');
  if (!Array.isArray(rules)) throw new TypeError('colorRules: rules must be an array');
  const channels = defaultColor?.length ?? rules[0]?.[1]?.length ?? 3;
  const checked = [...rules.map((rule) => rule[1]), defaultColor ?? new Array(channels).fill(0)];
  for (const c of checked) {
    if (!Array.isArray(c) || c.length !== channels || c.some((v) => typeof v !== 'number')) {
      throw new TypeError('colorRules: colours must be numeric vectors of one length');
    }
  }
  return collectPixels('colorRules', r.rows, r.cols, (p) => {
    const v = r.data[p]!;
    const hit = rules.find(([test]) => {
      if (typeof test === 'function') return test(v);
      if (typeof test === 'number') return Object.is(test, v) || test === v;
      return v >= test[0] && v <= test[1];
    });
    return [...(hit?.[1] ?? checked[checked.length - 1]!)];
  });
}

/**
 * Replaces the distinct elements of an array by the integers `1, 2, ...` in order of first
 * appearance (Wolfram `ArrayComponents`).
 *
 * @param array - Nested array of numbers, strings, booleans or `null`
 * @param level - Depth of the elements; at a smaller depth whole subarrays are the elements
 *   (default: the innermost level)
 * @param rules - `[element, label]` pairs with fixed labels, for example `[[0, 0]]` to keep 0
 *   as background. The other elements get the positive integers that no rule uses.
 * @returns Array of integer labels
 * @example
 * arrayComponents([['a', 'b'], ['b', 'c']]); // [[1, 2], [2, 3]]
 * arrayComponents([[1, 2], [1, 2], [3, 3]], 1); // [1, 1, 2]
 */
export function arrayComponents(
  array: readonly ArrayElement[],
  level: number = Infinity,
  rules: readonly (readonly [ArrayElement, number])[] = []
): ComponentArray {
  const fn = 'arrayComponents';
  if (!Array.isArray(array)) throw new TypeError(`${fn}: expected an array`);
  if (level !== Infinity) assertImagePositiveInt(fn, 'level', level);
  const keyOf = (e: ArrayElement): string => {
    if (Array.isArray(e)) return `[${e.map(keyOf).join()}]`;
    if (typeof e === 'string') return JSON.stringify(e);
    if (typeof e === 'number') return String(e);
    if (typeof e === 'boolean' || e === null) return String(e);
    throw new TypeError(`${fn}: elements must be numbers, strings, booleans or null`);
  };
  const labels = new Map<string, number>();
  for (const [element, label] of rules) {
    if (!Number.isInteger(label)) throw new RangeError(`${fn}: rule labels must be integers`);
    labels.set(keyOf(element), label);
  }
  const used = new Set(labels.values());
  let next = 1;
  const visit = (e: ArrayElement, depth: number): ComponentArray => {
    if (Array.isArray(e) && depth < level) return e.map((x) => visit(x, depth + 1));
    const key = keyOf(e);
    let label = labels.get(key);
    if (label === undefined) {
      while (used.has(next)) next++;
      label = next++;
      labels.set(key, label);
    }
    return label;
  };
  return array.map((e: ArrayElement) => visit(e, 1));
}

function readPositions(fn: string, positions: unknown): { list: [number, number][]; one: boolean } {
  if (!Array.isArray(positions)) throw new TypeError(`${fn}: positions must be an array`);
  const one = typeof positions[0] === 'number';
  const list = (one ? [positions] : positions).map((p: unknown): [number, number] => {
    if (!Array.isArray(p) || p.length !== 2) {
      throw new TypeError(`${fn}: a position must be a [row, column] pair`);
    }
    return [assertImageFiniteNumber(fn, 'row', p[0]), assertImageFiniteNumber(fn, 'column', p[1])];
  });
  return { list, one };
}

function pixelIndex(fn: string, r: Raster, [row, col]: PixelPosition): number {
  if (!Number.isInteger(row) || !Number.isInteger(col)) {
    throw new RangeError(`${fn}: pixel positions must be integers`);
  }
  if (row < 0 || row >= r.rows || col < 0 || col >= r.cols) {
    throw new RangeError(
      `${fn}: position [${row}, ${col}] is outside the ${r.rows} x ${r.cols} image`
    );
  }
  return row * r.cols + col;
}

/**
 * Pixel values at integer positions (Wolfram `PixelValue`).
 *
 * @param img - Image
 * @param positions - One 0-based `[row, column]` pair, or a list of pairs
 * @returns One pixel, or a list of pixels
 */
export function pixelValue(img: RasterImage, positions: PixelPosition): PixelData;
export function pixelValue(img: RasterImage, positions: readonly PixelPosition[]): PixelData[];
export function pixelValue(
  img: RasterImage,
  positions: PixelPosition | readonly PixelPosition[]
): PixelData | PixelData[] {
  const r = readRaster('pixelValue', img);
  const { list, one } = readPositions('pixelValue', positions);
  const out = list.map((p) => pixelAt(r, pixelIndex('pixelValue', r, p)));
  return one ? out[0]! : out;
}

/**
 * Interpolated image values at fractional positions (Wolfram `ImageValue`).
 *
 * Pixel `[r, c]` has its centre at the position `[r, c]`, so the image covers
 * `[-0.5, rows - 0.5] x [-0.5, cols - 0.5]`. A position outside it is an error. Between the
 * outer pixel centres and the border the border pixel is used.
 *
 * @param img - Image
 * @param positions - One `[row, column]` pair, or a list of pairs
 * @param options - `{ resampling = 'nearest' }`
 * @returns One pixel, or a list of pixels
 */
export function imageValue(
  img: RasterImage,
  positions: PixelPosition,
  options?: ImageValueOptions
): PixelData;
export function imageValue(
  img: RasterImage,
  positions: readonly PixelPosition[],
  options?: ImageValueOptions
): PixelData[];
export function imageValue(
  img: RasterImage,
  positions: PixelPosition | readonly PixelPosition[],
  options: ImageValueOptions = {}
): PixelData | PixelData[] {
  const fn = 'imageValue';
  const r = readRaster(fn, img);
  const method = options.resampling ?? 'nearest';
  if (method !== 'nearest' && method !== 'bilinear') {
    throw new TypeError(`${fn}: resampling must be 'nearest' or 'bilinear'`);
  }
  const { list, one } = readPositions(fn, positions);
  const out = list.map(([row, col]): PixelData => {
    if (row < -0.5 || row > r.rows - 0.5 || col < -0.5 || col > r.cols - 0.5) {
      throw new RangeError(`${fn}: position [${row}, ${col}] is outside the image`);
    }
    const y = Math.min(r.rows - 1, Math.max(0, row));
    const x = Math.min(r.cols - 1, Math.max(0, col));
    if (method === 'nearest') return pixelAt(r, Math.round(y) * r.cols + Math.round(x));
    const r0 = Math.min(Math.floor(y), Math.max(0, r.rows - 2));
    const c0 = Math.min(Math.floor(x), Math.max(0, r.cols - 2));
    const r1 = Math.min(r0 + 1, r.rows - 1);
    const c1 = Math.min(c0 + 1, r.cols - 1);
    const fy = y - r0;
    const fx = x - c0;
    const px = Array.from({ length: r.channels }, (_, k) => {
      const v = (a: number, b: number): number => r.data[(a * r.cols + b) * r.channels + k]!;
      return (
        (1 - fy) * ((1 - fx) * v(r0, c0) + fx * v(r0, c1)) +
        fy * ((1 - fx) * v(r1, c0) + fx * v(r1, c1))
      );
    });
    return r.color ? px : px[0]!;
  });
  return one ? out[0]! : out;
}

function valuePositions(
  fn: string,
  img: RasterImage,
  value: PixelData | 'min' | 'max',
  distance: number
): [number, number][] {
  const r = readRaster(fn, img);
  const d = assertImageFiniteNumber(fn, 'distance', distance);
  if (d < 0) throw new RangeError(`${fn}: distance must be non-negative`);
  const n = r.rows * r.cols;
  let target: number[];
  let measure = r.data;
  let channels = r.channels;
  if (value === 'min' || value === 'max') {
    measure = new Float64Array(n);
    for (let i = 0; i < n * channels; i++) {
      const p = Math.floor(i / channels);
      measure[p] = measure[p]! + r.data[i]! / channels;
    }
    channels = 1;
    const [start, pick] = value === 'min' ? [Infinity, Math.min] : [-Infinity, Math.max];
    target = [measure.reduce((a, v) => (Number.isNaN(v) ? a : pick(a, v)), start)];
  } else {
    target = typeof value === 'number' ? [value] : value;
    if (!Array.isArray(target) || target.some((v) => typeof v !== 'number')) {
      throw new TypeError(`${fn}: value must be a number, a pixel vector, 'min' or 'max'`);
    }
    if (target.length !== channels) {
      throw new RangeError(`${fn}: value must have ${channels} channel(s)`);
    }
  }
  const out: [number, number][] = [];
  for (let p = 0; p < n; p++) {
    let s = 0;
    for (let k = 0; k < channels; k++) s += (measure[p * channels + k]! - target[k]!) ** 2;
    if (Math.sqrt(s) <= d) out.push([Math.floor(p / r.cols), p % r.cols]);
  }
  return out;
}

/**
 * Positions of the pixels with a given value (Wolfram `PixelValuePositions`).
 *
 * @param img - Image
 * @param value - Pixel value (a vector for a colour image)
 * @param distance - Largest Euclidean distance from `value` (default 0)
 * @returns 0-based `[row, column]` pairs in raster order
 */
export function pixelValuePositions(
  img: RasterImage,
  value: PixelData,
  distance: number = 0
): [number, number][] {
  return valuePositions('pixelValuePositions', img, value, distance);
}

/**
 * Positions of the pixel centres with a given value, or with the smallest or the largest
 * channel mean (Wolfram `ImageValuePositions`).
 *
 * @param img - Image
 * @param value - Pixel value, `'min'` or `'max'`
 * @param distance - Largest Euclidean distance from the value (default 0)
 * @returns `[row, column]` pairs in raster order
 */
export function imageValuePositions(
  img: RasterImage,
  value: PixelData | 'min' | 'max',
  distance: number = 0
): [number, number][] {
  return valuePositions('imageValuePositions', img, value, distance);
}

function replaceAt<T extends RasterImage>(
  fn: string,
  img: T,
  positions: PixelPosition | readonly PixelPosition[],
  value: PixelData,
  round: boolean
): T {
  const r = readRaster(fn, img);
  const vec = typeof value === 'number' ? new Array<number>(r.channels).fill(value) : value;
  if (!Array.isArray(vec) || vec.length !== r.channels || vec.some((v) => typeof v !== 'number')) {
    throw new TypeError(`${fn}: value must be a number or a vector of ${r.channels} number(s)`);
  }
  const data = Float64Array.from(r.data);
  for (const [row, col] of readPositions(fn, positions).list) {
    const at: PixelPosition = round ? [Math.round(row), Math.round(col)] : [row, col];
    data.set(vec, pixelIndex(fn, r, at) * r.channels);
  }
  return writeRasterAs(img, { ...r, data });
}

/**
 * Sets the pixels at integer positions (Wolfram `ReplacePixelValue`).
 *
 * @param img - Image (not changed)
 * @param positions - One 0-based `[row, column]` pair, or a list of pairs
 * @param value - New value: a number for every channel, or a channel vector
 * @returns New image
 */
export function replacePixelValue<T extends RasterImage>(
  img: T,
  positions: PixelPosition | readonly PixelPosition[],
  value: PixelData
): T {
  return replaceAt('replacePixelValue', img, positions, value, false);
}

/**
 * Sets the pixels that contain the given fractional positions (Wolfram `ReplaceImageValue`).
 *
 * @param img - Image (not changed)
 * @param positions - One `[row, column]` pair, or a list of pairs; the nearest pixel is set
 * @param value - New value: a number for every channel, or a channel vector
 * @returns New image
 */
export function replaceImageValue<T extends RasterImage>(
  img: T,
  positions: PixelPosition | readonly PixelPosition[],
  value: PixelData
): T {
  return replaceAt('replaceImageValue', img, positions, value, true);
}

/**
 * Image of independent random pixel values (Wolfram `RandomImage`).
 *
 * The distribution is a number `max` (uniform on `[0, max]`), a pair `[low, high]` (uniform),
 * `{ mean, standardDeviation }` (normal, not clipped) or `{ bernoulli: p }` (0 or 1).
 *
 * @param distribution - Value distribution (default `1`)
 * @param size - `width`, or `[width, height]` (default `[150, 150]`)
 * @param options - `{ channels = 1, seed }`
 * @returns `height x width` gray image, or `height x width x channels` for `channels > 1`
 */
export function randomImage(
  distribution: RandomImageDistribution = 1,
  size: number | readonly [number, number] = [150, 150],
  options: RandomImageOptions = {}
): RasterImage {
  const fn = 'randomImage';
  const [cols, rows] = typeof size === 'number' ? [size, size] : size;
  assertImagePositiveInt(fn, 'width', cols);
  assertImagePositiveInt(fn, 'height', rows);
  const channels = assertImagePositiveInt(fn, 'channels', options.channels ?? 1);
  if (options.seed !== undefined) assertImageFiniteNumber(fn, 'seed', options.seed);
  const rng = createImageRng(options.seed);
  let draw: () => number;
  if (typeof distribution === 'number' || Array.isArray(distribution)) {
    const [lo, hi] = (
      typeof distribution === 'number' ? [0, distribution] : distribution
    ) as readonly [number, number];
    assertImageFiniteNumber(fn, 'low', lo);
    assertImageFiniteNumber(fn, 'high', hi);
    draw = () => lo + (hi - lo) * rng();
  } else if (distribution !== null && typeof distribution === 'object') {
    const d = distribution as { mean?: number; standardDeviation?: number; bernoulli?: number };
    if (d.bernoulli !== undefined) {
      const p = assertInInterval(fn, 'bernoulli', d.bernoulli, 0, 1);
      draw = () => (rng() < p ? 1 : 0);
    } else {
      const mean = assertImageFiniteNumber(fn, 'mean', d.mean);
      const sd = assertImageFiniteNumber(fn, 'standardDeviation', d.standardDeviation);
      if (sd < 0) throw new RangeError(`${fn}: standardDeviation must be non-negative`);
      draw = () => mean + sd * drawGaussian(rng);
    }
  } else {
    throw new TypeError(`${fn}: unsupported distribution`);
  }
  const data = Float64Array.from({ length: rows * cols * channels }, draw);
  return writeRaster({ rows, cols, channels, color: channels > 1, data });
}
