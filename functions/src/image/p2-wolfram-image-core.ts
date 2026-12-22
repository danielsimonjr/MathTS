/**
 * Core Wolfram `Image*` object, arithmetic, resampling, geometric, padding,
 * compositing, and measurement operations (`#1672` / FN-IMG-1-p2 — 22 rows):
 *
 * `Image`, `ImageAdd`, `ImageApply`, `ImageApplyIndexed`, `ImageAssemble`,
 * `ImageClip`, `ImageCompose`, `ImageCrop`, `ImageDeconvolve`, `ImageDistance`,
 * `ImageEffect`, `ImageFilter`, `ImageForwardTransformation`,
 * `ImageMeasurements`, `ImageMultiply`, `ImagePad`, `ImagePartition`,
 * `ImagePerspectiveTransformation`, `ImageReflect`, `ImageResize`, `ImageScan`,
 * `ImageSubtract`.
 *
 * @packageDocumentation
 */
import {
  assemblePlanes,
  extractGray2D,
  extractPlanes,
  padIndex,
  type BoundaryMode,
  type Image2DInput,
  type ImageColorSpace,
  type ImageObject,
} from './p2-nd-core.js';
import { convolve2DPlain, funcdeconv, type DeconvOptions } from './p2-mathcad-matlab.js';
import { BorderDimensions } from './p2-wolfram-filters.js';

/** Options for {@link Image}. */
export interface ImageOptions {
  /** Explicit color space tag (inferred from channel count if omitted). */
  colorSpace?: ImageColorSpace;
}

/** Options for {@link ImageCrop}. */
export interface ImageCropOptions {
  /** Uniform-border tolerance for auto-crop when `size` is omitted (default `0`). */
  tol?: number;
  /** Explicit `[top, left]` crop origin when `size` is provided (defaults to centered). */
  offset?: readonly [number, number];
}

/** Distance metric names supported by {@link ImageDistance}. */
export type ImageDistanceMetric =
  'Euclidean' | 'Manhattan' | 'RMSE' | 'MSE' | 'Cosine' | 'Correlation' | 'Chessboard';

/** Options for {@link ImageDistance}. */
export interface ImageDistanceOptions {
  /** Distance function (default `'Euclidean'`). */
  metric?: ImageDistanceMetric;
}

/** Supported photographic effects for {@link ImageEffect}. */
export type ImageEffectName =
  | 'Grayscale'
  | 'Invert'
  | 'Sepia'
  | 'Emboss'
  | 'Sharpen'
  | 'EdgeDetect'
  | 'Solarization'
  | 'Posterization';

/** Options for {@link ImageEffect}. */
export interface ImageEffectOptions {
  /** Number of quantization levels for `'Posterization'` (default `4`). */
  levels?: number;
  /** Threshold for `'Solarization'` (default `0.5`). */
  threshold?: number;
}

/** Interpolation method for {@link ImageResize}, {@link ImagePerspectiveTransformation}, and {@link ImageForwardTransformation}. */
export type ImageResamplingMethod = 'Nearest' | 'Bilinear' | 'Bicubic';

/** Options for {@link ImageResize}. */
export interface ImageResizeOptions {
  /** Resampling kernel (default `'Bilinear'`). */
  resampling?: ImageResamplingMethod;
}

/** Options for {@link ImagePerspectiveTransformation} and {@link ImageForwardTransformation}. */
export interface ImageWarpOptions {
  /** Output `[width, height]` (defaults to input dimensions). */
  outputSize?: readonly [number, number];
  /** Resampling kernel (default `'Bilinear'`). */
  resampling?: ImageResamplingMethod;
  /** Fill value outside the transformed domain (default `0`). */
  background?: number;
}

/** Padding specification for {@link ImagePad}. */
export type ImagePadMode = number | 'Fixed' | 'Reflected' | 'Periodic';

/** Flip axis for {@link ImageReflect}. */
export type ImageReflectSide = 'Top' | 'Bottom' | 'Left' | 'Right';

/** Measurement property names for {@link ImageMeasurements}. */
export type ImageMeasurementProp =
  | 'Mean'
  | 'StandardDeviation'
  | 'Min'
  | 'Max'
  | 'Median'
  | 'Total'
  | 'Entropy'
  | 'Dimensions'
  | 'IntensityCentroid'
  | 'AspectRatio'
  | 'Energy';

/** Full measurement bundle returned when {@link ImageMeasurements} is called without `prop`. */
export interface ImageMeasurementsResult {
  /** Mean pixel intensity. */
  Mean: number;
  /** Population standard deviation of pixel intensities. */
  StandardDeviation: number;
  /** Minimum pixel intensity. */
  Min: number;
  /** Maximum pixel intensity. */
  Max: number;
  /** Median pixel intensity. */
  Median: number;
  /** Sum of all pixel intensities. */
  Total: number;
  /** Shannon entropy (base 2) of the intensity histogram. */
  Entropy: number;
  /** `[width, height]` pixel dimensions. */
  Dimensions: [number, number];
  /** Intensity-weighted centroid `[x, y] = [col, row]`. */
  IntensityCentroid: [number, number];
  /** Height-to-width aspect ratio `height / width`. */
  AspectRatio: number;
  /** Mean squared intensity `Σ I² / N`. */
  Energy: number;
}

// ===========================================================================
// Sampling & interpolation helpers
// ===========================================================================

function cubicWeight(t: number): number {
  const a = -0.5;
  const x = Math.abs(t);
  if (x <= 1) return (a + 2) * x * x * x - (a + 3) * x * x + 1;
  if (x < 2) return a * x * x * x - 5 * a * x * x + 8 * a * x - 4 * a;
  return 0;
}

/** Sample a 2-D plane at floating-point `(row, col)` using Nearest, Bilinear, or Bicubic interpolation. */
export function samplePlane2D(
  plane: readonly (readonly number[])[],
  row: number,
  col: number,
  method: ImageResamplingMethod,
  oobFill: number | null
): number {
  const h = plane.length;
  const w = plane[0].length;
  if (oobFill !== null && (row < -0.5 || row > h - 0.5 || col < -0.5 || col > w - 0.5)) {
    return oobFill;
  }
  const clampR = (r: number): number => (r < 0 ? 0 : r >= h ? h - 1 : r);
  const clampC = (c: number): number => (c < 0 ? 0 : c >= w ? w - 1 : c);

  if (method === 'Nearest') {
    return plane[clampR(Math.round(row))][clampC(Math.round(col))];
  }
  if (method === 'Bilinear') {
    const r0 = Math.floor(row);
    const c0 = Math.floor(col);
    const dr = row - r0;
    const dc = col - c0;
    const rr0 = clampR(r0);
    const rr1 = clampR(r0 + 1);
    const cc0 = clampC(c0);
    const cc1 = clampC(c0 + 1);
    const top = plane[rr0][cc0] * (1 - dc) + plane[rr0][cc1] * dc;
    const bot = plane[rr1][cc0] * (1 - dc) + plane[rr1][cc1] * dc;
    return top * (1 - dr) + bot * dr;
  }
  // Bicubic (Catmull–Rom)
  const r0 = Math.floor(row);
  const c0 = Math.floor(col);
  let sum = 0;
  let wSum = 0;
  for (let i = -1; i <= 2; i++) {
    const wr = cubicWeight(row - (r0 + i));
    const rr = clampR(r0 + i);
    for (let j = -1; j <= 2; j++) {
      const wc = cubicWeight(col - (c0 + j));
      const wt = wr * wc;
      sum += wt * plane[rr][clampC(c0 + j)];
      wSum += wt;
    }
  }
  return wSum !== 0 ? sum / wSum : plane[clampR(r0)][clampC(c0)];
}

// ===========================================================================
// Row 54: Image
// ===========================================================================

/**
 * Construct an immutable {@link ImageObject} from a 2-D grayscale or 3-D color
 * pixel matrix (`Wolfram: Image`).
 *
 * @param data - 2-D `[H][W]` grayscale array, 3-D `[H][W][C]` color array, or `ImageObject`.
 * @param opts - Optional `{ colorSpace }`.
 */
export function Image(data: Image2DInput, opts?: ImageOptions): ImageObject {
  const p = extractPlanes('Image', data);
  const cs = opts?.colorSpace ?? p.colorSpace;
  return assemblePlanes(p.planes, true, cs);
}

// ===========================================================================
// Rows 55, 80, 90: ImageAdd, ImageMultiply, ImageSubtract
// ===========================================================================

function imageBinaryOp(
  name: string,
  img1: Image2DInput,
  img2: Image2DInput | number,
  op: (a: number, b: number) => number
): number[][] | number[][][] | ImageObject {
  const p1 = extractPlanes(name, img1);
  if (typeof img2 === 'number') {
    if (!Number.isFinite(img2) && !Number.isNaN(img2)) {
      throw new RangeError(`${name}: scalar operand must be finite`);
    }
    const outPlanes = p1.planes.map((plane) => plane.map((row) => row.map((v) => op(v, img2))));
    return assemblePlanes(outPlanes, p1.wasImage, p1.colorSpace);
  }
  const p2 = extractPlanes(name, img2);
  if (p1.height !== p2.height || p1.width !== p2.width) {
    throw new RangeError(
      `${name}: images must have matching dimensions (${p1.height}x${p1.width} vs ${p2.height}x${p2.width})`
    );
  }
  const channels = Math.max(p1.channels, p2.channels);
  if (p1.channels !== p2.channels && p1.channels !== 1 && p2.channels !== 1) {
    throw new RangeError(`${name}: incompatible channel counts (${p1.channels} vs ${p2.channels})`);
  }
  const outPlanes: number[][][] = Array.from({ length: channels }, (_, ch) => {
    const pl1 = p1.planes[Math.min(ch, p1.channels - 1)];
    const pl2 = p2.planes[Math.min(ch, p2.channels - 1)];
    return pl1.map((row, r) => row.map((v, c) => op(v, pl2[r][c])));
  });
  const cs: ImageColorSpace = channels === 1 ? 'Grayscale' : channels === 4 ? 'RGBA' : 'RGB';
  return assemblePlanes(outPlanes, p1.wasImage || p2.wasImage, cs);
}

/**
 * Pixel-wise image addition (`Wolfram: ImageAdd`).
 *
 * @param img1 - Base image.
 * @param img2 - Second image (same dimensions) or scalar constant.
 */
export function ImageAdd(
  img1: Image2DInput,
  img2: Image2DInput | number
): number[][] | number[][][] | ImageObject {
  return imageBinaryOp('ImageAdd', img1, img2, (a, b) => a + b);
}

/**
 * Pixel-wise image subtraction `img1 − img2` (`Wolfram: ImageSubtract`).
 *
 * @param img1 - Base image.
 * @param img2 - Subtrahend image or scalar constant.
 */
export function ImageSubtract(
  img1: Image2DInput,
  img2: Image2DInput | number
): number[][] | number[][][] | ImageObject {
  return imageBinaryOp('ImageSubtract', img1, img2, (a, b) => a - b);
}

/**
 * Pixel-wise image multiplication `img1 · img2` (`Wolfram: ImageMultiply`).
 *
 * @param img1 - Base image.
 * @param img2 - Multiplier image or scalar constant.
 */
export function ImageMultiply(
  img1: Image2DInput,
  img2: Image2DInput | number
): number[][] | number[][][] | ImageObject {
  return imageBinaryOp('ImageMultiply', img1, img2, (a, b) => a * b);
}

// ===========================================================================
// Rows 57, 58, 86: ImageApply, ImageApplyIndexed, ImageScan
// ===========================================================================

/**
 * Apply a function to every pixel value (or channel vector) in an image
 * (`Wolfram: ImageApply`).
 *
 * @param fn - Pixel mapping callback `(pixel) => mappedPixel`.
 * @param img - Input 2-D/3-D image or `ImageObject`.
 */
export function ImageApply(
  fn: (pixel: number | number[]) => number | number[],
  img: Image2DInput
): number[][] | number[][][] | ImageObject {
  if (typeof fn !== 'function') {
    throw new TypeError('ImageApply: fn must be a function');
  }
  const p = extractPlanes('ImageApply', img);
  const { planes, height, width, channels, wasImage, colorSpace } = p;
  if (channels === 1) {
    const out: number[][] = Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_, c) => {
        const res = fn(planes[0][r][c]);
        if (typeof res !== 'number') {
          throw new TypeError('ImageApply: callback on grayscale image must return a number');
        }
        return res;
      })
    );
    return wasImage ? Image(out, { colorSpace }) : out;
  }
  const out: number[][][] = Array.from({ length: height }, (_, r) =>
    Array.from({ length: width }, (_, c) => {
      const px = new Array<number>(channels);
      for (let ch = 0; ch < channels; ch++) px[ch] = planes[ch][r][c];
      const res = fn(px);
      if (typeof res === 'number') return [res];
      if (!Array.isArray(res))
        throw new TypeError('ImageApply: callback must return a number or array');
      return res;
    })
  );
  if (out[0][0].length === 1) {
    const gray = out.map((row) => row.map((px) => px[0]));
    return wasImage ? Image(gray, { colorSpace: 'Grayscale' }) : gray;
  }
  return wasImage ? Image(out, { colorSpace }) : out;
}

/**
 * Apply a function `fn(pixel, [row, col])` to every pixel with its coordinates
 * (`Wolfram: ImageApplyIndexed`).
 *
 * @param fn - Callback receiving `(pixel, [row, col])`.
 * @param img - Input 2-D/3-D image or `ImageObject`.
 */
export function ImageApplyIndexed(
  fn: (pixel: number | number[], pos: [number, number]) => number | number[],
  img: Image2DInput
): number[][] | number[][][] | ImageObject {
  if (typeof fn !== 'function') {
    throw new TypeError('ImageApplyIndexed: fn must be a function');
  }
  const p = extractPlanes('ImageApplyIndexed', img);
  const { planes, height, width, channels, wasImage, colorSpace } = p;
  if (channels === 1) {
    const out: number[][] = Array.from({ length: height }, (_, r) =>
      Array.from({ length: width }, (_, c) => {
        const res = fn(planes[0][r][c], [r, c]);
        if (typeof res !== 'number') {
          throw new TypeError(
            'ImageApplyIndexed: callback on grayscale image must return a number'
          );
        }
        return res;
      })
    );
    return wasImage ? Image(out, { colorSpace }) : out;
  }
  const out: number[][][] = Array.from({ length: height }, (_, r) =>
    Array.from({ length: width }, (_, c) => {
      const px = new Array<number>(channels);
      for (let ch = 0; ch < channels; ch++) px[ch] = planes[ch][r][c];
      const res = fn(px, [r, c]);
      if (typeof res === 'number') return [res];
      if (!Array.isArray(res)) {
        throw new TypeError('ImageApplyIndexed: callback must return a number or array');
      }
      return res;
    })
  );
  return wasImage ? Image(out, { colorSpace }) : out;
}

/**
 * Visit every pixel of an image in row-major order without allocating a new
 * image (`Wolfram: ImageScan`).
 *
 * @param fn - Visitor callback `(pixel, [row, col]) => void`.
 * @param img - Input 2-D/3-D image or `ImageObject`.
 */
export function ImageScan(
  fn: (pixel: number | number[], pos: [number, number]) => void,
  img: Image2DInput
): void {
  if (typeof fn !== 'function') {
    throw new TypeError('ImageScan: fn must be a function');
  }
  const p = extractPlanes('ImageScan', img);
  const { planes, height, width, channels } = p;
  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      if (channels === 1) {
        fn(planes[0][r][c], [r, c]);
      } else {
        const px = new Array<number>(channels);
        for (let ch = 0; ch < channels; ch++) px[ch] = planes[ch][r][c];
        fn(px, [r, c]);
      }
    }
  }
}

// ===========================================================================
// Rows 59, 61, 62, 66, 81, 82, 84: ImageAssemble, ImageClip, ImageCompose, ImageCrop, ImagePad, ImagePartition, ImageReflect
// ===========================================================================

/**
 * Assemble a 2-D grid of image tiles into one composite image
 * (`Wolfram: ImageAssemble`).
 *
 * @param grid - 2-D array `[gridRows][gridCols]` of tile images.
 * @param background - Fill value for mismatched tile sizes (default `0`).
 */
export function ImageAssemble(
  grid: readonly (readonly Image2DInput[])[],
  background = 0
): number[][] | number[][][] | ImageObject {
  if (
    !Array.isArray(grid) ||
    grid.length === 0 ||
    !Array.isArray(grid[0]) ||
    grid[0].length === 0
  ) {
    throw new RangeError('ImageAssemble: grid must be a non-empty 2-D array of images');
  }
  const gRows = grid.length;
  const gCols = grid[0].length;
  let wasImage = false;
  let maxChannels = 1;
  const tiles = grid.map((row) => {
    if (!Array.isArray(row) || row.length !== gCols) {
      throw new RangeError('ImageAssemble: grid rows must all have equal length');
    }
    return row.map((tile) => {
      const p = extractPlanes('ImageAssemble', tile);
      if (p.wasImage) wasImage = true;
      if (p.channels > maxChannels) maxChannels = p.channels;
      return p;
    });
  });

  const rowHeights = tiles.map((row) => Math.max(...row.map((t) => t.height)));
  const colWidths = Array.from({ length: gCols }, (_, gc) =>
    Math.max(...tiles.map((row) => row[gc].width))
  );
  const totalH = rowHeights.reduce((a, b) => a + b, 0);
  const totalW = colWidths.reduce((a, b) => a + b, 0);

  const outPlanes: number[][][] = Array.from({ length: maxChannels }, () =>
    Array.from({ length: totalH }, () => new Array<number>(totalW).fill(background))
  );

  let rOff = 0;
  for (let gr = 0; gr < gRows; gr++) {
    let cOff = 0;
    for (let gc = 0; gc < gCols; gc++) {
      const tile = tiles[gr][gc];
      for (let ch = 0; ch < maxChannels; ch++) {
        const src = tile.planes[Math.min(ch, tile.channels - 1)];
        for (let r = 0; r < tile.height; r++) {
          for (let c = 0; c < tile.width; c++) {
            outPlanes[ch][rOff + r][cOff + c] = src[r][c];
          }
        }
      }
      cOff += colWidths[gc];
    }
    rOff += rowHeights[gr];
  }
  const cs: ImageColorSpace = maxChannels === 1 ? 'Grayscale' : maxChannels === 4 ? 'RGBA' : 'RGB';
  return assemblePlanes(outPlanes, wasImage, cs);
}

/**
 * Clamp pixel values to `[min, max]` with optional custom out-of-range
 * replacement values (`Wolfram: ImageClip`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param bounds - `[min, max]` interval (default `[0, 1]`).
 * @param replace - Optional `[belowReplacement, aboveReplacement]` values.
 */
export function ImageClip(
  img: Image2DInput,
  bounds: readonly [number, number] = [0, 1],
  replace?: readonly [number, number]
): number[][] | number[][][] | ImageObject {
  if (!Array.isArray(bounds) || bounds.length !== 2 || !(bounds[0] <= bounds[1])) {
    throw new RangeError('ImageClip: bounds must be a [min, max] tuple with min <= max');
  }
  const [lo, hi] = bounds;
  const repLo = replace !== undefined ? replace[0] : lo;
  const repHi = replace !== undefined ? replace[1] : hi;
  const p = extractPlanes('ImageClip', img);
  const outPlanes = p.planes.map((plane) =>
    plane.map((row) => row.map((v) => (v < lo ? repLo : v > hi ? repHi : v)))
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Alpha-composite a foreground image onto a background image
 * (`Wolfram: ImageCompose`).
 *
 * Places `fg` at `[topRow, leftCol]` (centered on `bg` when `pos` is omitted)
 * using scalar `alpha` (default `1`) multiplied by any 4th RGBA alpha channel.
 *
 * @param bg - Background image.
 * @param fg - Foreground overlay image.
 * @param pos - Optional `[rowOffset, colOffset]` top-left placement.
 * @param alpha - Optional global opacity in `[0, 1]` (default `1`).
 */
export function ImageCompose(
  bg: Image2DInput,
  fg: Image2DInput,
  pos?: readonly [number, number],
  alpha = 1
): number[][] | number[][][] | ImageObject {
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha < 0 || alpha > 1) {
    throw new RangeError('ImageCompose: alpha must be finite and in [0, 1]');
  }
  const b = extractPlanes('ImageCompose', bg);
  const f = extractPlanes('ImageCompose', fg);
  const r0 = pos !== undefined ? Math.round(pos[0]) : Math.floor((b.height - f.height) / 2);
  const c0 = pos !== undefined ? Math.round(pos[1]) : Math.floor((b.width - f.width) / 2);
  const outCh = Math.max(b.channels === 4 ? 3 : b.channels, f.channels === 4 ? 3 : f.channels);
  const outPlanes: number[][][] = Array.from({ length: outCh }, (_, ch) =>
    b.planes[Math.min(ch, b.channels - 1)].map((row) => row.slice())
  );
  const hasFgAlpha = f.channels === 4;
  for (let r = 0; r < f.height; r++) {
    const tr = r0 + r;
    if (tr < 0 || tr >= b.height) continue;
    for (let c = 0; c < f.width; c++) {
      const tc = c0 + c;
      if (tc < 0 || tc >= b.width) continue;
      const a = hasFgAlpha ? alpha * Math.max(0, Math.min(1, f.planes[3][r][c])) : alpha;
      for (let ch = 0; ch < outCh; ch++) {
        const fgVal = f.planes[Math.min(ch, f.channels - 1)][r][c];
        outPlanes[ch][tr][tc] = (1 - a) * outPlanes[ch][tr][tc] + a * fgVal;
      }
    }
  }
  const cs: ImageColorSpace = outCh === 1 ? 'Grayscale' : 'RGB';
  return assemblePlanes(outPlanes, b.wasImage || f.wasImage, cs);
}

/**
 * Crop an image to `[width, height]` or automatically trim uniform borders
 * (`Wolfram: ImageCrop`).
 *
 * When `size` is omitted, uses {@link BorderDimensions} to trim uniform edges.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param size - Optional `[targetWidth, targetHeight]` crop dimensions.
 * @param opts - Optional `{ tol, offset }`.
 */
export function ImageCrop(
  img: Image2DInput,
  size?: readonly [number, number] | null,
  opts?: ImageCropOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('ImageCrop', img);
  let rStart: number;
  let rEnd: number;
  let cStart: number;
  let cEnd: number;
  if (size === undefined || size === null) {
    const [[left, right], [bottom, top]] = BorderDimensions(img, opts?.tol ?? 0);
    rStart = top;
    rEnd = p.height - bottom;
    cStart = left;
    cEnd = p.width - right;
    if (rStart >= rEnd || cStart >= cEnd) {
      return assemblePlanes(p.planes, p.wasImage, p.colorSpace);
    }
  } else {
    if (!Array.isArray(size) || size.length !== 2) {
      throw new TypeError('ImageCrop: size must be [targetWidth, targetHeight]');
    }
    const [tw, th] = size;
    if (!Number.isInteger(tw) || tw < 1 || !Number.isInteger(th) || th < 1) {
      throw new RangeError('ImageCrop: target width and height must be positive integers');
    }
    const clampedW = Math.min(tw, p.width);
    const clampedH = Math.min(th, p.height);
    if (opts?.offset !== undefined) {
      rStart = Math.max(0, Math.min(p.height - clampedH, opts.offset[0]));
      cStart = Math.max(0, Math.min(p.width - clampedW, opts.offset[1]));
    } else {
      rStart = Math.floor((p.height - clampedH) / 2);
      cStart = Math.floor((p.width - clampedW) / 2);
    }
    rEnd = rStart + clampedH;
    cEnd = cStart + clampedW;
  }
  const outPlanes = p.planes.map((plane) =>
    plane.slice(rStart, rEnd).map((row) => row.slice(cStart, cEnd))
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Pad an image border by `pad` pixels on all sides or `[[left, right], [bottom, top]]`
 * (`Wolfram: ImagePad`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param pad - Non-negative integer width or `[[left, right], [bottom, top]]`.
 * @param padding - Constant fill number (default `0`), `'Fixed'`, `'Reflected'`, or `'Periodic'`.
 */
export function ImagePad(
  img: Image2DInput,
  pad: number | readonly [readonly [number, number], readonly [number, number]],
  padding: ImagePadMode = 0
): number[][] | number[][][] | ImageObject {
  let left: number;
  let right: number;
  let bottom: number;
  let top: number;
  if (typeof pad === 'number') {
    if (!Number.isInteger(pad) || pad < 0) {
      throw new RangeError('ImagePad: pad must be a non-negative integer');
    }
    left = right = bottom = top = pad;
  } else if (Array.isArray(pad) && pad.length === 2) {
    [[left, right], [bottom, top]] = pad;
    if ([left, right, bottom, top].some((v) => !Number.isInteger(v) || v < 0)) {
      throw new RangeError('ImagePad: padding widths must be non-negative integers');
    }
  } else {
    throw new TypeError('ImagePad: pad must be a non-negative integer or [[l, r], [b, t]]');
  }

  let mode: BoundaryMode;
  let fill = 0;
  if (typeof padding === 'number') {
    mode = 'constant';
    fill = padding;
  } else if (padding === 'Fixed') {
    mode = 'nearest';
  } else if (padding === 'Reflected') {
    mode = 'reflect';
  } else if (padding === 'Periodic') {
    mode = 'wrap';
  } else {
    throw new RangeError(`ImagePad: unsupported padding mode "${String(padding)}"`);
  }

  const p = extractPlanes('ImagePad', img);
  const newH = p.height + top + bottom;
  const newW = p.width + left + right;
  const outPlanes = p.planes.map((plane) => {
    const out: number[][] = Array.from({ length: newH }, () => new Array<number>(newW));
    for (let r = 0; r < newH; r++) {
      const sr = padIndex(r - top, p.height, mode);
      for (let c = 0; c < newW; c++) {
        const sc = padIndex(c - left, p.width, mode);
        out[r][c] = sr === -1 || sc === -1 ? fill : plane[sr][sc];
      }
    }
    return out;
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Partition an image into a 2-D grid of sub-image tiles (`Wolfram: ImagePartition`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param size - Tile square size `s` or `[tileWidth, tileHeight]`.
 * @param offset - Optional stride `[stepWidth, stepHeight]` (defaults to `size`).
 */
export function ImagePartition(
  img: Image2DInput,
  size: number | readonly [number, number],
  offset?: number | readonly [number, number]
): (number[][] | number[][][] | ImageObject)[][] {
  const tw = typeof size === 'number' ? size : size[0];
  const th = typeof size === 'number' ? size : size[1];
  if (!Number.isInteger(tw) || tw < 1 || !Number.isInteger(th) || th < 1) {
    throw new RangeError('ImagePartition: tile size must be positive integer(s)');
  }
  const dw = offset === undefined ? tw : typeof offset === 'number' ? offset : offset[0];
  const dh = offset === undefined ? th : typeof offset === 'number' ? offset : offset[1];
  if (!Number.isInteger(dw) || dw < 1 || !Number.isInteger(dh) || dh < 1) {
    throw new RangeError('ImagePartition: offset must be positive integer(s)');
  }
  const p = extractPlanes('ImagePartition', img);
  const grid: (number[][] | number[][][] | ImageObject)[][] = [];
  for (let r = 0; r + th <= p.height; r += dh) {
    const rowTiles: (number[][] | number[][][] | ImageObject)[] = [];
    for (let c = 0; c + tw <= p.width; c += dw) {
      const subPlanes = p.planes.map((plane) =>
        plane.slice(r, r + th).map((ln) => ln.slice(c, c + tw))
      );
      rowTiles.push(assemblePlanes(subPlanes, p.wasImage, p.colorSpace));
    }
    if (rowTiles.length > 0) grid.push(rowTiles);
  }
  return grid;
}

/**
 * Reflect (flip) an image horizontally or vertically (`Wolfram: ImageReflect`).
 *
 * `'Top'` and `'Bottom'` mirror vertically (reverse rows); `'Left'` and `'Right'`
 * mirror horizontally (reverse columns).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param side - Reflection axis (default `'Top'`).
 */
export function ImageReflect(
  img: Image2DInput,
  side: ImageReflectSide = 'Top'
): number[][] | number[][][] | ImageObject {
  if (side !== 'Top' && side !== 'Bottom' && side !== 'Left' && side !== 'Right') {
    throw new RangeError(`ImageReflect: side must be 'Top', 'Bottom', 'Left', or 'Right'`);
  }
  const p = extractPlanes('ImageReflect', img);
  const vertical = side === 'Top' || side === 'Bottom';
  const outPlanes = p.planes.map((plane) =>
    vertical
      ? plane
          .slice()
          .reverse()
          .map((row) => row.slice())
      : plane.map((row) => row.slice().reverse())
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

// ===========================================================================
// Rows 67, 69, 70, 72, 78: ImageDeconvolve, ImageDistance, ImageEffect, ImageFilter, ImageMeasurements
// ===========================================================================

/**
 * Deconvolve an image with a point-spread function (`Wolfram: ImageDeconvolve`).
 *
 * Delegates to {@link funcdeconv} (Richardson–Lucy iterative or Wiener frequency-domain).
 *
 * @param img - Blurred 2-D/3-D image or `ImageObject`.
 * @param psf - 2-D point-spread function kernel.
 * @param opts - Optional {@link DeconvOptions}.
 */
export function ImageDeconvolve(
  img: Image2DInput,
  psf: readonly (readonly number[])[],
  opts?: DeconvOptions
): number[][] | number[][][] | ImageObject {
  return funcdeconv(img, psf, opts);
}

/**
 * Distance or dissimilarity between two equal-size images (`Wolfram: ImageDistance`).
 *
 * Supports `'Euclidean'` (default), `'Manhattan'`, `'RMSE'`, `'MSE'`, `'Cosine'`,
 * `'Correlation'`, and `'Chessboard'`.
 *
 * @param img1 - First image.
 * @param img2 - Second image (same dimensions and channels).
 * @param metricOrOpts - Distance metric name or `{ metric }` options bag.
 */
export function ImageDistance(
  img1: Image2DInput,
  img2: Image2DInput,
  metricOrOpts?: ImageDistanceMetric | ImageDistanceOptions
): number {
  const p1 = extractPlanes('ImageDistance', img1);
  const p2 = extractPlanes('ImageDistance', img2);
  if (p1.height !== p2.height || p1.width !== p2.width || p1.channels !== p2.channels) {
    throw new RangeError('ImageDistance: images must have identical dimensions and channel counts');
  }
  const metric =
    typeof metricOrOpts === 'string' ? metricOrOpts : (metricOrOpts?.metric ?? 'Euclidean');
  const n = p1.height * p1.width * p1.channels;
  let sumSq = 0;
  let sumAbs = 0;
  let maxAbs = 0;
  let dot = 0;
  let n1Sq = 0;
  let n2Sq = 0;
  let m1 = 0;
  let m2 = 0;
  for (let ch = 0; ch < p1.channels; ch++) {
    for (let r = 0; r < p1.height; r++) {
      for (let c = 0; c < p1.width; c++) {
        const a = p1.planes[ch][r][c];
        const b = p2.planes[ch][r][c];
        const d = a - b;
        const ad = Math.abs(d);
        sumSq += d * d;
        sumAbs += ad;
        if (ad > maxAbs) maxAbs = ad;
        dot += a * b;
        n1Sq += a * a;
        n2Sq += b * b;
        m1 += a;
        m2 += b;
      }
    }
  }
  switch (metric) {
    case 'Euclidean':
      return Math.sqrt(sumSq);
    case 'Manhattan':
      return sumAbs;
    case 'MSE':
      return sumSq / n;
    case 'RMSE':
      return Math.sqrt(sumSq / n);
    case 'Chessboard':
      return maxAbs;
    case 'Cosine': {
      const denom = Math.sqrt(n1Sq * n2Sq);
      return denom === 0 ? 0 : Math.max(0, 1 - dot / denom);
    }
    case 'Correlation': {
      m1 /= n;
      m2 /= n;
      let cov = 0;
      let v1 = 0;
      let v2 = 0;
      for (let ch = 0; ch < p1.channels; ch++) {
        for (let r = 0; r < p1.height; r++) {
          for (let c = 0; c < p1.width; c++) {
            const da = p1.planes[ch][r][c] - m1;
            const db = p2.planes[ch][r][c] - m2;
            cov += da * db;
            v1 += da * da;
            v2 += db * db;
          }
        }
      }
      const denom = Math.sqrt(v1 * v2);
      return denom === 0 ? 0 : Math.max(0, 1 - cov / denom);
    }
    default:
      throw new RangeError(`ImageDistance: unknown metric "${String(metric)}"`);
  }
}

/**
 * Apply a built-in photographic effect to an image (`Wolfram: ImageEffect`).
 *
 * Supports `'Grayscale'`, `'Invert'`, `'Sepia'`, `'Emboss'`, `'Sharpen'`,
 * `'EdgeDetect'`, `'Solarization'`, and `'Posterization'`.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param effect - Effect name (default `'Emboss'`).
 * @param opts - Optional `{ levels, threshold }`.
 */
export function ImageEffect(
  img: Image2DInput,
  effect: ImageEffectName = 'Emboss',
  opts?: ImageEffectOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('ImageEffect', img);
  switch (effect) {
    case 'Grayscale': {
      const g = extractGray2D('ImageEffect', img);
      return p.wasImage ? Image(g, { colorSpace: 'Grayscale' }) : g;
    }
    case 'Invert': {
      let maxV = 1;
      for (let ch = 0; ch < p.channels; ch++) {
        for (let r = 0; r < p.height; r++) {
          for (let c = 0; c < p.width; c++) {
            if (p.planes[ch][r][c] > maxV) maxV = p.planes[ch][r][c];
          }
        }
      }
      const top = maxV <= 1 ? 1 : 255;
      const out = p.planes.map((pl) => pl.map((row) => row.map((v) => top - v)));
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    case 'Sepia': {
      const rPl = p.planes[0];
      const gPl = p.planes[Math.min(1, p.channels - 1)];
      const bPl = p.planes[Math.min(2, p.channels - 1)];
      const clamp1 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
      const outR = rPl.map((row, r) =>
        row.map((_, c) => clamp1(0.393 * rPl[r][c] + 0.769 * gPl[r][c] + 0.189 * bPl[r][c]))
      );
      const outG = rPl.map((row, r) =>
        row.map((_, c) => clamp1(0.349 * rPl[r][c] + 0.686 * gPl[r][c] + 0.168 * bPl[r][c]))
      );
      const outB = rPl.map((row, r) =>
        row.map((_, c) => clamp1(0.272 * rPl[r][c] + 0.534 * gPl[r][c] + 0.131 * bPl[r][c]))
      );
      return assemblePlanes([outR, outG, outB], p.wasImage, 'RGB');
    }
    case 'Emboss': {
      const k = [
        [-2, -1, 0],
        [-1, 1, 1],
        [0, 1, 2],
      ];
      const out = p.planes.map((pl) => convolve2DPlain(pl, k, 'reflect', 0));
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    case 'Sharpen': {
      const k = [
        [0, -1, 0],
        [-1, 5, -1],
        [0, -1, 0],
      ];
      const out = p.planes.map((pl) => convolve2DPlain(pl, k, 'reflect', 0));
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    case 'EdgeDetect': {
      const k = [
        [-1, -1, -1],
        [-1, 8, -1],
        [-1, -1, -1],
      ];
      const out = p.planes.map((pl) => convolve2DPlain(pl, k, 'reflect', 0));
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    case 'Solarization': {
      const thresh = opts?.threshold ?? 0.5;
      const out = p.planes.map((pl) => pl.map((row) => row.map((v) => (v > thresh ? 1 - v : v))));
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    case 'Posterization': {
      const levels = opts?.levels ?? 4;
      if (!Number.isInteger(levels) || levels < 2) {
        throw new RangeError('ImageEffect: Posterization levels must be an integer >= 2');
      }
      const out = p.planes.map((pl) =>
        pl.map((row) => row.map((v) => Math.round(v * (levels - 1)) / (levels - 1)))
      );
      return assemblePlanes(out, p.wasImage, p.colorSpace);
    }
    default:
      throw new RangeError(`ImageEffect: unknown effect "${String(effect)}"`);
  }
}

/**
 * Apply a custom neighborhood filter `fn(patch)` to every `(2r + 1) × (2r + 1)`
 * window in an image (`Wolfram: ImageFilter`).
 *
 * @param fn - Callback receiving a `(2r + 1) × (2r + 1)` numeric patch and returning a number.
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 * @param mode - Boundary extension mode (default `'reflect'`).
 */
export function ImageFilter(
  fn: (patch: number[][]) => number,
  img: Image2DInput,
  r = 1,
  mode: BoundaryMode = 'reflect'
): number[][] | number[][][] | ImageObject {
  if (typeof fn !== 'function') {
    throw new TypeError('ImageFilter: fn must be a function');
  }
  if (!Number.isInteger(r) || r < 0) {
    throw new RangeError('ImageFilter: radius r must be a non-negative integer');
  }
  const p = extractPlanes('ImageFilter', img);
  const size = 2 * r + 1;
  const outPlanes = p.planes.map((plane) => {
    const out: number[][] = Array.from({ length: p.height }, () => new Array<number>(p.width));
    for (let row = 0; row < p.height; row++) {
      for (let col = 0; col < p.width; col++) {
        const patch: number[][] = Array.from({ length: size }, (_, dr) => {
          const sr = padIndex(row + dr - r, p.height, mode);
          return Array.from({ length: size }, (_, dc) => {
            const sc = padIndex(col + dc - r, p.width, mode);
            return sr === -1 || sc === -1 ? 0 : plane[sr][sc];
          });
        });
        out[row][col] = fn(patch);
      }
    }
    return out;
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Compute summary statistical and geometric measurements of an image
 * (`Wolfram: ImageMeasurements`).
 *
 * When `prop` is specified, returns that single property value; when omitted,
 * returns the full {@link ImageMeasurementsResult} object.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param prop - Optional property name.
 */
export function ImageMeasurements(img: Image2DInput): ImageMeasurementsResult;
/**
 * Compute a single named image measurement (`Wolfram: ImageMeasurements`).
 */
export function ImageMeasurements<K extends ImageMeasurementProp>(
  img: Image2DInput,
  prop: K
): ImageMeasurementsResult[K];
/**
 * Compute image measurements (`Wolfram: ImageMeasurements`).
 */
export function ImageMeasurements(
  img: Image2DInput,
  prop?: ImageMeasurementProp
): ImageMeasurementsResult | ImageMeasurementsResult[ImageMeasurementProp] {
  const g = extractGray2D('ImageMeasurements', img);
  const h = g.length;
  const w = g[0].length;
  const n = h * w;
  const flat = new Array<number>(n);
  let sum = 0;
  let sumSq = 0;
  let minV = Infinity;
  let maxV = -Infinity;
  let cxNum = 0;
  let cyNum = 0;
  let wTotal = 0;
  let idx = 0;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const v = g[r][c];
      flat[idx++] = v;
      sum += v;
      sumSq += v * v;
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
      const wt = Math.max(0, v);
      cxNum += c * wt;
      cyNum += r * wt;
      wTotal += wt;
    }
  }
  const mean = sum / n;
  let varAcc = 0;
  for (let i = 0; i < n; i++) {
    const d = flat[i] - mean;
    varAcc += d * d;
  }
  const std = Math.sqrt(varAcc / n);
  const sorted = flat.slice().sort((a, b) => a - b);
  const mid = n >> 1;
  const median = n % 2 === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);

  // Shannon entropy (base 2) over 256 bins (or exact distinct counts for small integer ranges)
  let entropy = 0;
  if (maxV > minV) {
    const bins = 256;
    const counts = new Int32Array(bins);
    const scale = (bins - 1) / (maxV - minV);
    for (let i = 0; i < n; i++) {
      let b = Math.round((flat[i] - minV) * scale);
      if (b < 0) b = 0;
      else if (b >= bins) b = bins - 1;
      counts[b]++;
    }
    for (let i = 0; i < bins; i++) {
      if (counts[i] > 0) {
        const p = counts[i] / n;
        entropy -= p * Math.log2(p);
      }
    }
  }

  const all: ImageMeasurementsResult = {
    Mean: mean,
    StandardDeviation: std,
    Min: minV,
    Max: maxV,
    Median: median,
    Total: sum,
    Entropy: entropy,
    Dimensions: [w, h],
    IntensityCentroid: wTotal > 0 ? [cxNum / wTotal, cyNum / wTotal] : [(w - 1) / 2, (h - 1) / 2],
    AspectRatio: h / w,
    Energy: sumSq / n,
  };
  if (prop === undefined) return all;
  if (!(prop in all)) {
    throw new RangeError(`ImageMeasurements: unknown property "${String(prop)}"`);
  }
  return all[prop];
}

// ===========================================================================
// Rows 74, 83, 85: ImageResize, ImagePerspectiveTransformation, ImageForwardTransformation
// ===========================================================================

/**
 * Resample an image to new `[width, height]` pixel dimensions using `'Nearest'`,
 * `'Bilinear'` (default), or `'Bicubic'` interpolation (`Wolfram: ImageResize`).
 *
 * Unlike MathTS's zero-padding matrix `resize`, `ImageResize` performs true
 * spatial image resampling across pixel centers.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param size - Target width (preserving aspect ratio) or `[newWidth, newHeight]`.
 * @param opts - Optional `{ resampling: 'Nearest' | 'Bilinear' | 'Bicubic' }`.
 */
export function ImageResize(
  img: Image2DInput,
  size: number | readonly [number, number],
  opts?: ImageResizeOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('ImageResize', img);
  const method = opts?.resampling ?? 'Bilinear';
  if (method !== 'Nearest' && method !== 'Bilinear' && method !== 'Bicubic') {
    throw new RangeError(`ImageResize: unknown resampling method "${String(method)}"`);
  }
  let newW: number;
  let newH: number;
  if (typeof size === 'number') {
    if (!Number.isInteger(size) || size < 1) {
      throw new RangeError('ImageResize: target width must be a positive integer');
    }
    newW = size;
    newH = Math.max(1, Math.round((size * p.height) / p.width));
  } else if (Array.isArray(size) && size.length === 2) {
    [newW, newH] = size;
    if (!Number.isInteger(newW) || newW < 1 || !Number.isInteger(newH) || newH < 1) {
      throw new RangeError('ImageResize: target [width, height] must be positive integers');
    }
  } else {
    throw new TypeError('ImageResize: size must be a positive integer or [width, height] tuple');
  }

  const outPlanes = p.planes.map((plane) => {
    const out: number[][] = Array.from({ length: newH }, () => new Array<number>(newW));
    const scaleR = p.height / newH;
    const scaleC = p.width / newW;
    for (let r = 0; r < newH; r++) {
      const srcR = (r + 0.5) * scaleR - 0.5;
      for (let c = 0; c < newW; c++) {
        const srcC = (c + 0.5) * scaleC - 0.5;
        out[r][c] = samplePlane2D(plane, srcR, srcC, method, null);
      }
    }
    return out;
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

function invert3x3(H: readonly (readonly number[])[]): number[][] {
  if (!Array.isArray(H) || H.length !== 3 || H.some((r) => !Array.isArray(r) || r.length !== 3)) {
    throw new RangeError('ImagePerspectiveTransformation: homography matrix H must be 3x3');
  }
  const [[a, b, c], [d, e, f], [g, h, i]] = H;
  const A = e * i - f * h;
  const B = -(d * i - f * g);
  const C = d * h - e * g;
  const D = -(b * i - c * h);
  const E = a * i - c * g;
  const F = -(a * h - b * g);
  const G = b * f - c * e;
  const Hc = -(a * f - c * d);
  const I = a * e - b * d;
  const det = a * A + b * B + c * C;
  if (!Number.isFinite(det) || Math.abs(det) < 1e-14) {
    throw new RangeError('ImagePerspectiveTransformation: homography matrix H is singular');
  }
  const inv = 1 / det;
  return [
    [A * inv, D * inv, G * inv],
    [B * inv, E * inv, Hc * inv],
    [C * inv, F * inv, I * inv],
  ];
}

/**
 * Apply a 3×3 projective homography warp to an image
 * (`Wolfram: ImagePerspectiveTransformation`).
 *
 * Maps input coordinates `[x, y, 1]ᵀ -> H · [x, y, 1]ᵀ` using inverse mapping
 * (`H⁻¹`) and bilinear/nearest/bicubic resampling for hole-free output.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param H - Invertible 3×3 projective transformation matrix (operating on `[col, row, 1]`).
 * @param opts - Optional `{ outputSize, resampling, background }`.
 */
export function ImagePerspectiveTransformation(
  img: Image2DInput,
  H: readonly (readonly number[])[],
  opts?: ImageWarpOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('ImagePerspectiveTransformation', img);
  const invH = invert3x3(H);
  const outW = opts?.outputSize !== undefined ? opts.outputSize[0] : p.width;
  const outH = opts?.outputSize !== undefined ? opts.outputSize[1] : p.height;
  if (!Number.isInteger(outW) || outW < 1 || !Number.isInteger(outH) || outH < 1) {
    throw new RangeError('ImagePerspectiveTransformation: outputSize must be positive integers');
  }
  const method = opts?.resampling ?? 'Bilinear';
  const bg = opts?.background ?? 0;

  const outPlanes = p.planes.map((plane) => {
    const out: number[][] = Array.from({ length: outH }, () => new Array<number>(outW));
    for (let r = 0; r < outH; r++) {
      for (let c = 0; c < outW; c++) {
        const wDen = invH[2][0] * c + invH[2][1] * r + invH[2][2];
        if (Math.abs(wDen) < 1e-12) {
          out[r][c] = bg;
          continue;
        }
        const srcC = (invH[0][0] * c + invH[0][1] * r + invH[0][2]) / wDen;
        const srcR = (invH[1][0] * c + invH[1][1] * r + invH[1][2]) / wDen;
        out[r][c] = samplePlane2D(plane, srcR, srcC, method, bg);
      }
    }
    return out;
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Apply a forward spatial coordinate transformation `[x, y] -> fn([x, y])` to
 * an image (`Wolfram: ImageForwardTransformation`).
 *
 * Uses bilinear forward splatting with weight normalization so continuous
 * coordinate warps produce smooth, artifact-free results.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param fn - Forward coordinate mapping `([x, y]) => [xNew, yNew]` (column `x`, row `y`).
 * @param opts - Optional `{ outputSize, background }`.
 */
export function ImageForwardTransformation(
  img: Image2DInput,
  fn: (xy: [number, number]) => readonly [number, number],
  opts?: ImageWarpOptions
): number[][] | number[][][] | ImageObject {
  if (typeof fn !== 'function') {
    throw new TypeError('ImageForwardTransformation: fn must be a function');
  }
  const p = extractPlanes('ImageForwardTransformation', img);
  const outW = opts?.outputSize !== undefined ? opts.outputSize[0] : p.width;
  const outH = opts?.outputSize !== undefined ? opts.outputSize[1] : p.height;
  if (!Number.isInteger(outW) || outW < 1 || !Number.isInteger(outH) || outH < 1) {
    throw new RangeError('ImageForwardTransformation: outputSize must be positive integers');
  }
  const bg = opts?.background ?? 0;

  const outPlanes = p.planes.map((plane) => {
    const accum = new Float64Array(outH * outW);
    const weights = new Float64Array(outH * outW);
    for (let r = 0; r < p.height; r++) {
      for (let c = 0; c < p.width; c++) {
        const [nx, ny] = fn([c, r]);
        if (!Number.isFinite(nx) || !Number.isFinite(ny)) continue;
        const c0 = Math.floor(nx);
        const r0 = Math.floor(ny);
        const dc = nx - c0;
        const dr = ny - r0;
        const val = plane[r][c];
        const splat = (rr: number, cc: number, wt: number): void => {
          if (rr < 0 || rr >= outH || cc < 0 || cc >= outW || wt <= 0) return;
          const idx = rr * outW + cc;
          accum[idx] += wt * val;
          weights[idx] += wt;
        };
        splat(r0, c0, (1 - dr) * (1 - dc));
        splat(r0, c0 + 1, (1 - dr) * dc);
        splat(r0 + 1, c0, dr * (1 - dc));
        splat(r0 + 1, c0 + 1, dr * dc);
      }
    }
    const out: number[][] = Array.from({ length: outH }, (_, r) =>
      Array.from({ length: outW }, (_, c) => {
        const wt = weights[r * outW + c];
        return wt > 0 ? accum[r * outW + c] / wt : bg;
      })
    );
    return out;
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}
