/**
 * Wolfram Language image layout functions on plain arrays: `ImageAssemble`, `ImageCompose`,
 * `ImageCrop`, `BorderDimensions`, `ImagePad`, `ImagePartition`, `ImageTake`, `ImageTrim`,
 * `ImageReflect`, `ImageResize`, `Thumbnail`, `SetAlphaChannel`, `RemoveAlphaChannel` and
 * `RemoveBackground`.
 *
 * Positions and ranges are 0-based and `[row, column]`. Sizes are `[width, height]`, as in
 * the Wolfram functions.
 *
 * @packageDocumentation
 */

import { type BoundaryMode, type Image2D, assert2DImage } from '../img-core/types.js';
import { assertImageFiniteNumber, assertImagePositiveInt } from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { labelRegions } from '../img-regions/region-core.js';
import {
  type Raster,
  type RasterImage,
  assertInInterval,
  readRaster,
  writeRaster,
  writeRasterAs,
} from './raster.js';

/** A fill for new pixels: a constant or a boundary extension mode. */
export type ImagePadding = number | BoundaryMode;

/** Widths of the uniform border: rows at the top and bottom, columns at the left and right. */
export type BorderWidths = [[top: number, bottom: number], [left: number, right: number]];

/** Interpolation kernel of {@link imageResize}. */
export type ImageResizeMethod = 'nearest' | 'box' | 'bilinear' | 'bicubic' | 'lanczos';

/** Options for {@link imageResize}. */
export interface ImageResizeOptions {
  /** Interpolation kernel (default `'bicubic'`, the Catmull-Rom cubic with `a = -1/2`). */
  resampling?: ImageResizeMethod;
  /** Widen the kernel when the image shrinks, so that no detail aliases (default `true`). */
  antialias?: boolean;
}

/** Options for {@link imageCompose}. */
export interface ImageComposeOptions {
  /** Image position of the overlay centre (default: the image centre). */
  position?: readonly [number, number];
  /** Opacity of the overlay in `[0, 1]`, or an opacity per overlay pixel (default `1`). */
  opacity?: number | Image2D;
}

/** Options for {@link imageAssemble}. */
export interface ImageAssembleOptions {
  /**
   * `'exact'` (default): every row of the grid needs one height and every column one width.
   * `'pad'`: smaller images are centred in their cell.
   */
  fit?: 'exact' | 'pad';
  /** Fill value of `'pad'` (default `0`). */
  background?: number;
}

/** Options for {@link removeBackground}. */
export interface RemoveBackgroundOptions {
  /** Background colour (default: the per-channel median of the border pixels). */
  background?: number | readonly number[];
  /** Largest Euclidean colour distance from the background (default `0.1`). */
  tolerance?: number;
}

/** A range of {@link imageTake}: first `n`, last `-n`, or `[from, to]` (inclusive). */
export type TakeRange = number | readonly [number, number];

/** Copies a window that starts at `(top, left)`; pixels outside the image use the padding. */
function windowRaster(
  fn: string,
  r: Raster,
  top: number,
  left: number,
  rows: number,
  cols: number,
  padding: ImagePadding
): Raster {
  const constant = typeof padding === 'number';
  const mode = constant ? 'constant' : normalizeBoundaryMode(fn, padding);
  const data = new Float64Array(rows * cols * r.channels).fill(constant ? padding : 0);
  for (let a = 0; a < rows; a++) {
    const rr = padIndex(top + a, r.rows, mode);
    if (rr < 0) continue;
    for (let b = 0; b < cols; b++) {
      const cc = padIndex(left + b, r.cols, mode);
      if (cc < 0) continue;
      const from = (rr * r.cols + cc) * r.channels;
      const to = (a * cols + b) * r.channels;
      for (let k = 0; k < r.channels; k++) data[to + k] = r.data[from + k]!;
    }
  }
  return { rows, cols, channels: r.channels, color: r.color, data };
}

function readSize(fn: string, size: number | readonly [number, number]): [number, number] {
  const [w, h] = typeof size === 'number' ? [size, size] : size;
  return [assertImagePositiveInt(fn, 'width', w), assertImagePositiveInt(fn, 'height', h)];
}

/**
 * Joins a grid of images to one image (Wolfram `ImageAssemble`).
 *
 * @param grid - Rows of images, from the top; every row has the same number of images
 * @param options - `{ fit = 'exact', background = 0 }`
 * @returns Joined image
 * @example
 * imageAssemble([[[[1]], [[2]]]]); // [[1, 2]]
 */
export function imageAssemble(
  grid: readonly (readonly RasterImage[])[],
  options: ImageAssembleOptions = {}
): RasterImage {
  const fn = 'imageAssemble';
  if (!Array.isArray(grid) || grid.length === 0 || grid.some((row) => !Array.isArray(row))) {
    throw new TypeError(`${fn}: expected a non-empty grid of images`);
  }
  const cells: Raster[][] = grid.map((row: readonly RasterImage[]) =>
    row.map((im) => readRaster(fn, im))
  );
  const across = cells[0]!.length;
  if (across === 0 || cells.some((row) => row.length !== across)) {
    throw new RangeError(`${fn}: every grid row must have the same number of images`);
  }
  const first = cells[0]![0]!;
  if (cells.some((row) => row.some((c) => c.channels !== first.channels))) {
    throw new RangeError(`${fn}: images must have the same number of channels`);
  }
  const fit = options.fit ?? 'exact';
  if (fit !== 'exact' && fit !== 'pad') throw new TypeError(`${fn}: fit must be 'exact' or 'pad'`);
  const background = assertImageFiniteNumber(fn, 'background', options.background ?? 0);
  const heights = cells.map((row) => Math.max(...row.map((c) => c.rows)));
  const widths = cells[0]!.map((_, b) => Math.max(...cells.map((row) => row[b]!.cols)));
  if (
    fit === 'exact' &&
    cells.some((row, a) => row.some((c, b) => c.rows !== heights[a] || c.cols !== widths[b]))
  ) {
    throw new RangeError(`${fn}: image sizes do not match; use fit: 'pad'`);
  }
  const rows = heights.reduce((a, b) => a + b, 0);
  const cols = widths.reduce((a, b) => a + b, 0);
  const { channels } = first;
  const data = new Float64Array(rows * cols * channels).fill(background);
  let top = 0;
  cells.forEach((row, a) => {
    let left = 0;
    row.forEach((c, b) => {
      const dr = top + Math.floor((heights[a]! - c.rows) / 2);
      const dc = left + Math.floor((widths[b]! - c.cols) / 2);
      for (let y = 0; y < c.rows; y++) {
        const line = c.data.subarray(y * c.cols * channels, (y + 1) * c.cols * channels);
        data.set(line, ((dr + y) * cols + dc) * channels);
      }
      left += widths[b]!;
    });
    top += heights[a]!;
  });
  return writeRaster({ rows, cols, channels, color: first.color, data });
}

/**
 * Lays an image over another one (Wolfram `ImageCompose`):
 * `(1 - opacity) * image + opacity * overlay` where they overlap.
 *
 * @param image - Lower image; the result has its size
 * @param overlay - Upper image with the same number of channels
 * @param options - `{ position, opacity = 1 }`
 * @returns Composed image
 */
export function imageCompose<T extends RasterImage>(
  image: T,
  overlay: RasterImage,
  options: ImageComposeOptions = {}
): T {
  const fn = 'imageCompose';
  const a = readRaster(fn, image);
  const b = readRaster(fn, overlay);
  if (a.channels !== b.channels) {
    throw new RangeError(`${fn}: images must have the same number of channels`);
  }
  const position = options.position ?? [(a.rows - 1) / 2, (a.cols - 1) / 2];
  if (!Array.isArray(position) || position.length !== 2) {
    throw new TypeError(`${fn}: position must be a [row, column] pair`);
  }
  const top = Math.round(assertImageFiniteNumber(fn, 'row', position[0]) - (b.rows - 1) / 2);
  const left = Math.round(assertImageFiniteNumber(fn, 'column', position[1]) - (b.cols - 1) / 2);
  const opacity = options.opacity ?? 1;
  let alpha: Float64Array;
  if (typeof opacity === 'number') {
    alpha = new Float64Array(b.rows * b.cols).fill(assertInInterval(fn, 'opacity', opacity, 0, 1));
  } else {
    const m = assert2DImage(fn, opacity);
    if (m.rows !== b.rows || m.cols !== b.cols) {
      throw new RangeError(`${fn}: opacity must have the overlay height and width`);
    }
    for (const v of m.data) assertInInterval(fn, 'opacity', v, 0, 1);
    alpha = m.data;
  }
  const data = Float64Array.from(a.data);
  for (let y = Math.max(0, -top); y < b.rows && y + top < a.rows; y++) {
    for (let x = Math.max(0, -left); x < b.cols && x + left < a.cols; x++) {
      const w = alpha[y * b.cols + x]!;
      const to = ((y + top) * a.cols + x + left) * a.channels;
      const from = (y * b.cols + x) * b.channels;
      for (let k = 0; k < a.channels; k++) {
        data[to + k] = (1 - w) * data[to + k]! + w * b.data[from + k]!;
      }
    }
  }
  return writeRasterAs(image, { ...a, data });
}

/**
 * Widths of the uniform border of an image (Wolfram `BorderDimensions`). A side grows from
 * the outermost line inward while every channel value is within `tolerance` of the corner
 * pixel where that side starts.
 *
 * @param image - Gray or colour image
 * @param tolerance - Largest difference from the corner pixel (default 0)
 * @returns `[[top, bottom], [left, right]]`; a uniform image gives `[[rows, 0], [cols, 0]]`
 */
export function borderDimensions(image: RasterImage, tolerance: number = 0): BorderWidths {
  const fn = 'borderDimensions';
  const r = readRaster(fn, image);
  const tol = assertImageFiniteNumber(fn, 'tolerance', tolerance);
  if (tol < 0) throw new RangeError(`${fn}: tolerance must be non-negative`);
  const matches = (row: number, col: number, ref: number): boolean => {
    const at = (row * r.cols + col) * r.channels;
    for (let k = 0; k < r.channels; k++) {
      if (!(Math.abs(r.data[at + k]! - r.data[ref * r.channels + k]!) <= tol)) return false;
    }
    return true;
  };
  const grow = (lines: number, length: number, at: (l: number, i: number) => boolean): number => {
    for (let l = 0; l < lines; l++) for (let i = 0; i < length; i++) if (!at(l, i)) return l;
    return lines;
  };
  const last = r.rows * r.cols - 1;
  const top = grow(r.rows, r.cols, (l, i) => matches(l, i, 0));
  if (top === r.rows) {
    return [
      [r.rows, 0],
      [r.cols, 0],
    ];
  }
  return [
    [top, grow(r.rows, r.cols, (l, i) => matches(r.rows - 1 - l, i, last))],
    [
      grow(r.cols, r.rows, (l, i) => matches(i, l, 0)),
      grow(r.cols, r.rows, (l, i) => matches(i, r.cols - 1 - l, last)),
    ],
  ];
}

/**
 * Crops or extends an image (Wolfram `ImageCrop`).
 *
 * Without a size it removes the uniform border ({@link borderDimensions}). With a size it
 * keeps the central part, and fills with `padding` where the size exceeds the image.
 *
 * @param image - Gray or colour image
 * @param size - `width` (square) or `[width, height]`
 * @param padding - Constant or boundary mode of new pixels (default 0)
 * @returns Cropped image; a uniform image without a size is returned unchanged
 */
export function imageCrop<T extends RasterImage>(
  image: T,
  size?: number | readonly [number, number],
  padding: ImagePadding = 0
): T {
  const fn = 'imageCrop';
  const r = readRaster(fn, image);
  if (size === undefined) {
    const [[top, bottom], [left, right]] = borderDimensions(image);
    if (top === r.rows) return writeRasterAs(image, r);
    const h = r.rows - top - bottom;
    const w = r.cols - left - right;
    return writeRasterAs(image, windowRaster(fn, r, top, left, h, w, 0));
  }
  const [w, h] = readSize(fn, size);
  const top = Math.floor((r.rows - h) / 2);
  const left = Math.floor((r.cols - w) / 2);
  return writeRasterAs(image, windowRaster(fn, r, top, left, h, w, padding));
}

/**
 * Adds or removes border lines (Wolfram `ImagePad`).
 *
 * @param image - Gray or colour image
 * @param widths - One width for all sides, or `[[top, bottom], [left, right]]`; a negative
 *   width removes lines
 * @param padding - Constant or boundary mode (default 0, black)
 * @returns Padded image
 * @example
 * imagePad([[1, 2]], [[0, 1], [1, 0]]); // [[0, 1, 2], [0, 0, 0]]
 */
export function imagePad<T extends RasterImage>(
  image: T,
  widths: number | readonly [readonly [number, number], readonly [number, number]],
  padding: ImagePadding = 0
): T {
  const fn = 'imagePad';
  const r = readRaster(fn, image);
  const w =
    typeof widths === 'number'
      ? [widths, widths, widths, widths]
      : Array.isArray(widths)
        ? widths.flat()
        : [];
  if (w.length !== 4 || w.some((v) => !Number.isInteger(v))) {
    throw new TypeError(`${fn}: widths must be an integer or [[top, bottom], [left, right]]`);
  }
  const [top, bottom, left, right] = w as [number, number, number, number];
  const rows = r.rows + top + bottom;
  const cols = r.cols + left + right;
  if (rows < 1 || cols < 1) throw new RangeError(`${fn}: the widths remove the whole image`);
  return writeRasterAs(image, windowRaster(fn, r, -top, -left, rows, cols, padding));
}

/**
 * Cuts an image into tiles (Wolfram `ImagePartition`). Tiles that do not fit completely are
 * dropped.
 *
 * @param image - Gray or colour image
 * @param size - Tile `width` (square) or `[width, height]`
 * @param offset - Step between tiles, `[horizontal, vertical]` or one number (default `size`)
 * @returns Grid of tiles, rows from the top; `imageAssemble` joins it again
 */
export function imagePartition<T extends RasterImage>(
  image: T,
  size: number | readonly [number, number],
  offset: number | readonly [number, number] = size
): T[][] {
  const fn = 'imagePartition';
  const r = readRaster(fn, image);
  const [w, h] = readSize(fn, size);
  const [dx, dy] = readSize(fn, offset);
  const out: T[][] = [];
  for (let top = 0; top + h <= r.rows; top += dy) {
    const line: T[] = [];
    for (let left = 0; left + w <= r.cols; left += dx) {
      line.push(writeRasterAs(image, windowRaster(fn, r, top, left, h, w, 0)));
    }
    out.push(line);
  }
  return out;
}

function resolveTake(fn: string, range: TakeRange, n: number): [number, number] {
  let from: number;
  let to: number;
  if (typeof range === 'number') {
    [from, to] = range >= 0 ? [0, range - 1] : [n + range, n - 1];
  } else {
    if (!Array.isArray(range) || range.length !== 2) {
      throw new TypeError(`${fn}: a range must be a number or [from, to]`);
    }
    [from, to] = range.map((v) => (v < 0 ? n + v : v)) as [number, number];
  }
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to >= n || from > to) {
    throw new RangeError(`${fn}: the range must select lines 0 to ${n - 1}`);
  }
  return [from, to];
}

/**
 * Takes rows and columns of an image (Wolfram `ImageTake`).
 *
 * @param image - Gray or colour image
 * @param rows - `n` first rows, `-n` last rows, or `[from, to]`, 0-based and inclusive; a
 *   negative bound counts from the end (`-1` is the last row)
 * @param columns - The same for the columns (default: all)
 * @returns Part of the image
 */
export function imageTake<T extends RasterImage>(
  image: T,
  rows: TakeRange,
  columns: TakeRange = [0, -1]
): T {
  const fn = 'imageTake';
  const r = readRaster(fn, image);
  const [r0, r1] = resolveTake(fn, rows, r.rows);
  const [c0, c1] = resolveTake(fn, columns, r.cols);
  return writeRasterAs(image, windowRaster(fn, r, r0, c0, r1 - r0 + 1, c1 - c0 + 1, 0));
}

/**
 * Smallest part of an image that contains the given positions (Wolfram `ImageTrim`).
 *
 * @param image - Gray or colour image
 * @param positions - `[row, column]` positions
 * @param margin - Pixels added on every side (default 0)
 * @param padding - Fill for the margin outside the image; without it the part is cut at the
 *   image border
 * @returns Trimmed image
 */
export function imageTrim<T extends RasterImage>(
  image: T,
  positions: readonly (readonly [number, number])[],
  margin: number = 0,
  padding?: ImagePadding
): T {
  const fn = 'imageTrim';
  const r = readRaster(fn, image);
  if (!Array.isArray(positions) || positions.length === 0) {
    throw new TypeError(`${fn}: positions must be a non-empty array of [row, column] pairs`);
  }
  const m = assertImageFiniteNumber(fn, 'margin', margin);
  if (m < 0) throw new RangeError(`${fn}: margin must be non-negative`);
  const ys = positions.map((p) => assertImageFiniteNumber(fn, 'row', p[0]));
  const xs = positions.map((p) => assertImageFiniteNumber(fn, 'column', p[1]));
  let r0 = Math.round(Math.min(...ys) - m);
  let r1 = Math.round(Math.max(...ys) + m);
  let c0 = Math.round(Math.min(...xs) - m);
  let c1 = Math.round(Math.max(...xs) + m);
  if (padding === undefined) {
    r0 = Math.max(0, r0);
    c0 = Math.max(0, c0);
    r1 = Math.min(r.rows - 1, r1);
    c1 = Math.min(r.cols - 1, c1);
    if (r0 > r1 || c0 > c1) throw new RangeError(`${fn}: the positions are outside the image`);
  }
  return writeRasterAs(image, windowRaster(fn, r, r0, c0, r1 - r0 + 1, c1 - c0 + 1, padding ?? 0));
}

/**
 * Mirrors an image (Wolfram `ImageReflect`).
 *
 * @param image - Gray or colour image
 * @param reflection - `'topBottom'` (default) exchanges top and bottom, `'leftRight'` left and
 *   right, `'topLeft'` transposes the image and `'topRight'` mirrors it at the other diagonal
 * @returns Mirrored image
 */
export function imageReflect<T extends RasterImage>(
  image: T,
  reflection: 'topBottom' | 'leftRight' | 'topLeft' | 'topRight' = 'topBottom'
): T {
  const fn = 'imageReflect';
  const r = readRaster(fn, image);
  const swap = reflection === 'topLeft' || reflection === 'topRight';
  const [rows, cols] = swap ? [r.cols, r.rows] : [r.rows, r.cols];
  let source: (a: number, b: number) => number;
  if (reflection === 'topBottom') source = (a, b) => (r.rows - 1 - a) * r.cols + b;
  else if (reflection === 'leftRight') source = (a, b) => a * r.cols + r.cols - 1 - b;
  else if (reflection === 'topLeft') source = (a, b) => b * r.cols + a;
  else if (reflection === 'topRight') {
    source = (a, b) => (r.rows - 1 - b) * r.cols + r.cols - 1 - a;
  } else throw new TypeError(`${fn}: unsupported reflection "${String(reflection)}"`);
  const data = new Float64Array(r.data.length);
  for (let a = 0; a < rows; a++) {
    for (let b = 0; b < cols; b++) {
      const from = source(a, b) * r.channels;
      data.set(r.data.subarray(from, from + r.channels), (a * cols + b) * r.channels);
    }
  }
  return writeRasterAs(image, { ...r, rows, cols, data });
}

const sinc = (x: number): number => (x === 0 ? 1 : Math.sin(Math.PI * x) / (Math.PI * x));

const RESAMPLERS: Record<ImageResizeMethod, { support: number; weight: (x: number) => number }> = {
  nearest: { support: 0, weight: () => 1 },
  box: { support: 0.5, weight: (x) => (x > -0.5 && x <= 0.5 ? 1 : 0) },
  bilinear: { support: 1, weight: (x) => Math.max(0, 1 - Math.abs(x)) },
  bicubic: {
    support: 2,
    weight: (x) => {
      const t = Math.abs(x);
      if (t < 1) return (1.5 * t - 2.5) * t * t + 1;
      return t < 2 ? ((-0.5 * t + 2.5) * t - 4) * t + 2 : 0;
    },
  },
  lanczos: { support: 3, weight: (x) => (Math.abs(x) < 3 ? sinc(x) * sinc(x / 3) : 0) },
};

/** Source index and weights of every output sample along one axis. */
function resampleWeights(
  from: number,
  to: number,
  method: ImageResizeMethod,
  antialias: boolean
): { start: number; weights: number[] }[] {
  const scale = from / to;
  const { support, weight } = RESAMPLERS[method];
  const stretch = antialias ? Math.max(1, scale) : 1;
  return Array.from({ length: to }, (_, i) => {
    const center = (i + 0.5) * scale;
    if (method === 'nearest') {
      return { start: Math.min(from - 1, Math.floor(center)), weights: [1] };
    }
    const start = Math.max(0, Math.floor(center - support * stretch + 0.5));
    const end = Math.min(from, Math.floor(center + support * stretch + 0.5));
    const weights: number[] = [];
    let total = 0;
    for (let j = start; j < end; j++) {
      const w = weight((j + 0.5 - center) / stretch);
      weights.push(w);
      total += w;
    }
    // Without antialiasing a narrow box can fall between two samples.
    if (weights.length === 0 || total === 0) {
      return { start: Math.min(from - 1, Math.floor(center)), weights: [1] };
    }
    return { start, weights: weights.map((w) => w / total) };
  });
}

/**
 * Resamples an image to a new size (Wolfram `ImageResize`).
 *
 * The outer edges of the first and the last pixel stay in place, and the resampling is
 * separable. Weights that would fall outside the image are dropped and the rest normalised.
 * It is not `resize`, which pads or cuts an array without interpolation.
 *
 * @param image - Gray or colour image
 * @param size - `width` (the height keeps the aspect ratio) or `[width, height]`
 * @param options - `{ resampling = 'bicubic', antialias = true }`
 * @returns Resampled image
 * @example
 * imageResize([[0, 1]], [4, 1], { resampling: 'bilinear' }); // [[0, 0.25, 0.75, 1]]
 */
export function imageResize<T extends RasterImage>(
  image: T,
  size: number | readonly [number, number],
  options: ImageResizeOptions = {}
): T {
  const fn = 'imageResize';
  const r = readRaster(fn, image);
  const method = options.resampling ?? 'bicubic';
  if (!Object.hasOwn(RESAMPLERS, method)) {
    throw new TypeError(`${fn}: unsupported resampling "${String(method)}"`);
  }
  const [w, h] = readSize(
    fn,
    typeof size === 'number' ? [size, Math.max(1, Math.round((size * r.rows) / r.cols))] : size
  );
  const antialias = options.antialias ?? true;
  const { channels } = r;
  const wide = new Float64Array(r.rows * w * channels);
  resampleWeights(r.cols, w, method, antialias).forEach(({ start, weights }, x) => {
    for (let y = 0; y < r.rows; y++) {
      for (let k = 0; k < channels; k++) {
        let s = 0;
        weights.forEach((v, j) => (s += v * r.data[(y * r.cols + start + j) * channels + k]!));
        wide[(y * w + x) * channels + k] = s;
      }
    }
  });
  const data = new Float64Array(h * w * channels);
  const line = w * channels;
  resampleWeights(r.rows, h, method, antialias).forEach(({ start, weights }, y) => {
    for (let i = 0; i < line; i++) {
      let s = 0;
      weights.forEach((v, j) => (s += v * wide[(start + j) * line + i]!));
      data[y * line + i] = s;
    }
  });
  return writeRasterAs(image, { ...r, rows: h, cols: w, data });
}

/**
 * Shrinks an image so that its longer side has at most `size` pixels (Wolfram `Thumbnail`).
 * A smaller image is returned unchanged.
 *
 * @param image - Gray or colour image
 * @param size - Largest side length (default 128)
 * @param options - Options of {@link imageResize}
 * @returns Thumbnail with the aspect ratio of the image
 */
export function thumbnail<T extends RasterImage>(
  image: T,
  size: number = 128,
  options: ImageResizeOptions = {}
): T {
  const r = readRaster('thumbnail', image);
  const top = assertImagePositiveInt('thumbnail', 'size', size);
  const f = top / Math.max(r.rows, r.cols);
  if (f >= 1) return writeRasterAs(image, r);
  const side = (n: number): number => Math.max(1, Math.round(n * f));
  return imageResize(image, [side(r.cols), side(r.rows)], options);
}

/** Number of colour channels without alpha: 2 and 4 channels carry an alpha channel. */
function colorChannels(r: Raster): number {
  return r.channels === 2 || r.channels === 4 ? r.channels - 1 : r.channels;
}

/**
 * Sets the opacity of an image (Wolfram `SetAlphaChannel`). As for `alphaChannel`, an image
 * with 2 or 4 channels already has one, and it is replaced.
 *
 * @param image - Gray, RGB, gray-alpha or RGBA image
 * @param alpha - Opacity in `[0, 1]`, or an opacity per pixel (default 1)
 * @returns `H x W x (C + 1)` image
 */
export function setAlphaChannel(image: RasterImage, alpha: number | Image2D = 1): RasterImage {
  const fn = 'setAlphaChannel';
  const r = readRaster(fn, image);
  let a: Float64Array;
  if (typeof alpha === 'number') a = new Float64Array(r.rows * r.cols).fill(alpha);
  else {
    const m = assert2DImage(fn, alpha);
    if (m.rows !== r.rows || m.cols !== r.cols) {
      throw new RangeError(`${fn}: alpha must have the image height and width`);
    }
    a = m.data;
  }
  for (const v of a) assertInInterval(fn, 'alpha', v, 0, 1);
  const c = colorChannels(r);
  const data = new Float64Array(r.rows * r.cols * (c + 1));
  for (let p = 0; p < a.length; p++) {
    for (let k = 0; k < c; k++) data[p * (c + 1) + k] = r.data[p * r.channels + k]!;
    data[p * (c + 1) + c] = a[p]!;
  }
  return writeRaster({ rows: r.rows, cols: r.cols, channels: c + 1, color: true, data });
}

/**
 * Removes the opacity channel of an image (Wolfram `RemoveAlphaChannel`).
 *
 * @param image - Gray-alpha or RGBA image; other images are returned unchanged
 * @param background - Blend the image over this colour first: `alpha v + (1 - alpha) b`
 *   (default: keep the colour values as they are)
 * @returns Image without the alpha channel (gray-alpha becomes an `H x W` image)
 */
export function removeAlphaChannel(
  image: RasterImage,
  background?: number | readonly number[]
): RasterImage {
  const fn = 'removeAlphaChannel';
  const r = readRaster(fn, image);
  const c = colorChannels(r);
  if (c === r.channels) return writeRaster(r);
  const bg = background === undefined ? undefined : colorVector(fn, background, c);
  const data = new Float64Array(r.rows * r.cols * c);
  for (let p = 0; p < r.rows * r.cols; p++) {
    const a = r.data[p * r.channels + c]!;
    for (let k = 0; k < c; k++) {
      const v = r.data[p * r.channels + k]!;
      data[p * c + k] = bg ? a * v + (1 - a) * bg[k]! : v;
    }
  }
  return writeRaster({ rows: r.rows, cols: r.cols, channels: c, color: c > 1, data });
}

function colorVector(fn: string, color: number | readonly number[], channels: number): number[] {
  const v = typeof color === 'number' ? new Array<number>(channels).fill(color) : [...color];
  if (v.length !== channels) throw new RangeError(`${fn}: colour must have ${channels} channel(s)`);
  return v.map((x) => assertImageFiniteNumber(fn, 'background', x));
}

/**
 * Makes the background of an image transparent (Wolfram `RemoveBackground` with a uniform
 * background).
 *
 * The background is every pixel within `tolerance` of the background colour that is connected
 * to the image border through such pixels. It does not use the machine-learning model of the
 * default Wolfram method.
 *
 * @param image - Gray or RGB image
 * @param options - `{ background, tolerance = 0.1 }`
 * @returns Image with an added alpha channel: 0 on the background and 1 elsewhere
 */
export function removeBackground(
  image: RasterImage,
  options: RemoveBackgroundOptions = {}
): RasterImage {
  const fn = 'removeBackground';
  const r = readRaster(fn, image);
  const c = colorChannels(r);
  const tol = assertImageFiniteNumber(fn, 'tolerance', options.tolerance ?? 0.1);
  if (tol < 0) throw new RangeError(`${fn}: tolerance must be non-negative`);
  const onBorder = (p: number): boolean => {
    const y = Math.floor(p / r.cols);
    const x = p - y * r.cols;
    return y === 0 || x === 0 || y === r.rows - 1 || x === r.cols - 1;
  };
  let bg: number[];
  if (options.background === undefined) {
    bg = Array.from({ length: c }, (_, k) => {
      const v: number[] = [];
      for (let p = 0; p < r.rows * r.cols; p++) {
        if (onBorder(p)) v.push(r.data[p * r.channels + k]!);
      }
      v.sort((a, b) => a - b);
      return (v[(v.length - 1) >> 1]! + v[v.length >> 1]!) / 2;
    });
  } else bg = colorVector(fn, options.background, c);
  const near = Uint8Array.from({ length: r.rows * r.cols }, (_, p) => {
    let s = 0;
    for (let k = 0; k < c; k++) s += (r.data[p * r.channels + k]! - bg[k]!) ** 2;
    return Math.sqrt(s) <= tol ? 1 : 0;
  });
  const alpha = Array.from({ length: r.rows }, () => new Array<number>(r.cols).fill(1));
  for (const region of labelRegions(near, [r.rows, r.cols], 1).regions) {
    if (!region.some(onBorder)) continue;
    for (const p of region) alpha[Math.floor(p / r.cols)]![p % r.cols] = 0;
  }
  return setAlphaChannel(image, alpha);
}
