/**
 * Template and pixel-difference edge operators of the PTC Mathcad image functions:
 * `rowgrad`, `colgrad`, `roberts`, `freichen`, `compgrad`, `kirsch`, `robinson3`,
 * `robinson5` and `canny`.
 *
 * The masks are the classical ones of Pratt, *Digital Image Processing* (the PTC help pages
 * are not machine-readable here, so the masks are pinned to that reference). By default each
 * operator uses the integer masks, as `sobel` and `prewitt` do. `normalize: true` divides by
 * the sum of the positive mask entries, so a unit step gives a response of 1.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImgPositiveNumber,
  flatTo2D,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { ndCorrelateFlat } from '../img-spatial/nd-convolve.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import { sobel } from '../img-spatial/derivatives.js';
import { resolveImageCval } from '../img-ndimage/window-core.js';

/** Options shared by the template edge operators. */
export interface TemplateGradientOptions {
  /** Boundary extension mode (default `'nearest'`). */
  mode?: BoundaryMode;
  /** Fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Divide each mask by the sum of its positive entries (default `false`). */
  normalize?: boolean;
}

/** Options for {@link rowgrad} and {@link colgrad}. */
export interface PixelGradientOptions extends Omit<TemplateGradientOptions, 'normalize'> {
  /**
   * `'backward'` (default): `f(i) - f(i - 1)`; `'central'`: `(f(i + 1) - f(i - 1)) / 2`.
   */
  difference?: 'backward' | 'central';
}

/** Options for {@link canny}. */
export interface CannyOptions {
  /** Standard deviation of the Gaussian smoothing (default `1`). */
  sigma?: number;
  /** Hysteresis low threshold on the Sobel gradient magnitude (default `0.1`). */
  low?: number;
  /** Hysteresis high threshold (default `0.2`). */
  high?: number;
  /** Boundary extension of the smoothing (default `'nearest'`). */
  mode?: BoundaryMode;
}

interface GradientInput {
  rows: number;
  cols: number;
  data: Float64Array;
  mode: CanonicalBoundaryMode;
  cval: number;
  normalize: boolean;
}

function gradientInput(
  fn: string,
  image: Image2D,
  options: TemplateGradientOptions
): GradientInput {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${fn}: options must be an object`);
  }
  return {
    ...assert2DImage(fn, image, true),
    mode: normalizeBoundaryMode(fn, options.mode ?? 'nearest'),
    cval: resolveImageCval(fn, options.cval),
    normalize: options.normalize ?? false,
  };
}

/** 3x3 correlation with an optional division by the positive mask sum. */
function mask3(s: GradientInput, mask: readonly number[]): Float64Array {
  const scale = s.normalize ? mask.reduce((a, w) => a + Math.max(w, 0), 0) : 1;
  const w = Float64Array.from(mask, (v) => v / scale);
  return ndCorrelateFlat(s.data, [s.rows, s.cols], w, [3, 3], s.mode, s.cval, [0, 0]);
}

/** Rotates the eight outer entries of a 3x3 mask by one compass step (45 degrees). */
function rotateMask(m: readonly number[]): number[] {
  const ring = [0, 1, 2, 5, 8, 7, 6, 3];
  const out = [...m];
  ring.forEach((pos, k) => {
    out[pos] = m[ring[(k + 7) % 8]!]!;
  });
  return out;
}

/** Largest response over the eight compass rotations of a mask. */
function compassMax(
  fn: string,
  image: Image2D,
  mask: readonly number[],
  options: TemplateGradientOptions
): Image2D {
  const s = gradientInput(fn, image, options);
  const out = new Float64Array(s.data.length).fill(-Infinity);
  let m = [...mask];
  for (let k = 0; k < 8; k++) {
    const g = mask3(s, m);
    for (let i = 0; i < out.length; i++) out[i] = Math.max(out[i]!, g[i]!);
    m = rotateMask(m);
  }
  return flatTo2D(out, s.rows, s.cols);
}

function pixelGradient(
  fn: string,
  image: Image2D,
  alongRows: boolean,
  options: PixelGradientOptions
): Image2D {
  const s = gradientInput(fn, image, options);
  const diff = options.difference ?? 'backward';
  if (diff !== 'backward' && diff !== 'central') {
    throw new TypeError(`${fn}: difference must be 'backward' or 'central'`);
  }
  const { rows, cols, data } = s;
  const out = new Float64Array(data.length);
  const n = alongRows ? rows : cols;
  const at = (r: number, c: number, step: number): number => {
    const m = padIndex((alongRows ? r : c) + step, n, s.mode);
    if (m < 0) return s.cval;
    return alongRows ? data[m * cols + c]! : data[r * cols + m]!;
  };
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      out[r * cols + c] =
        diff === 'central' ? (at(r, c, 1) - at(r, c, -1)) / 2 : at(r, c, 0) - at(r, c, -1);
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Pixel difference along the row index, that is, the vertical intensity change
 * (Mathcad `rowgrad`): `f(r, c) - f(r - 1, c)`.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ difference = 'backward', mode = 'nearest', cval }`
 * @returns Signed gradient image
 */
export function rowgrad(image: Image2D, options: PixelGradientOptions = {}): Image2D {
  return pixelGradient('rowgrad', image, true, options);
}

/**
 * Pixel difference along the column index, that is, the horizontal intensity change
 * (Mathcad `colgrad`): `f(r, c) - f(r, c - 1)`.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ difference = 'backward', mode = 'nearest', cval }`
 * @returns Signed gradient image
 */
export function colgrad(image: Image2D, options: PixelGradientOptions = {}): Image2D {
  return pixelGradient('colgrad', image, false, options);
}

/**
 * Roberts cross gradient magnitude (Mathcad `roberts`):
 * `sqrt((f(r, c) - f(r+1, c+1))^2 + (f(r, c+1) - f(r+1, c))^2)`.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }`; `normalize` divides by
 *   `sqrt(2)`, so a unit step gives 1
 * @returns Gradient magnitude
 */
export function roberts(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  const s = gradientInput('roberts', image, options);
  const plain = { ...s, normalize: false };
  const a = mask3(plain, [0, 0, 0, 0, 1, 0, 0, 0, -1]);
  const b = mask3(plain, [0, 0, 0, 0, 0, 1, 0, -1, 0]);
  const k = s.normalize ? Math.SQRT1_2 : 1;
  return flatTo2D(
    a.map((v, i) => k * Math.hypot(v, b[i]!)),
    s.rows,
    s.cols
  );
}

/**
 * Frei-Chen isotropic gradient magnitude (Mathcad `freichen`), with the masks
 * `[[1, 0, -1], [sqrt2, 0, -sqrt2], [1, 0, -1]]` and its transpose.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }`; `normalize` divides by
 *   `2 + sqrt(2)`
 * @returns Gradient magnitude
 */
export function freichen(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  const s = gradientInput('freichen', image, options);
  const q = Math.SQRT2;
  const a = mask3(s, [1, 0, -1, q, 0, -q, 1, 0, -1]);
  const b = mask3(s, [1, q, 1, 0, 0, 0, -1, -q, -1]);
  return flatTo2D(
    a.map((v, i) => Math.hypot(v, b[i]!)),
    s.rows,
    s.cols
  );
}

/**
 * Prewitt compass gradient (Mathcad `compgrad`): the largest response of the mask
 * `[[1, 1, -1], [1, -2, -1], [1, 1, -1]]` over its eight compass rotations.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }` (`normalize` divides by 5)
 * @returns Compass gradient image
 */
export function compgrad(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  return compassMax('compgrad', image, [1, 1, -1, 1, -2, -1, 1, 1, -1], options);
}

/**
 * Kirsch compass gradient (Mathcad `kirsch`): the largest response of the mask
 * `[[5, -3, -3], [5, 0, -3], [5, -3, -3]]` over its eight compass rotations.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }` (`normalize` divides by 15)
 * @returns Compass gradient image
 */
export function kirsch(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  return compassMax('kirsch', image, [5, -3, -3, 5, 0, -3, 5, -3, -3], options);
}

/**
 * Robinson three-level compass gradient (Mathcad `robinson3`): the largest response of the
 * mask `[[1, 0, -1], [1, 0, -1], [1, 0, -1]]` over its eight compass rotations.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }` (`normalize` divides by 3)
 * @returns Compass gradient image
 */
export function robinson3(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  return compassMax('robinson3', image, [1, 0, -1, 1, 0, -1, 1, 0, -1], options);
}

/**
 * Robinson five-level compass gradient (Mathcad `robinson5`): the largest response of the
 * mask `[[1, 0, -1], [2, 0, -2], [1, 0, -1]]` over its eight compass rotations.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ mode = 'nearest', cval, normalize = false }` (`normalize` divides by 4)
 * @returns Compass gradient image
 */
export function robinson5(image: Image2D, options: TemplateGradientOptions = {}): Image2D {
  return compassMax('robinson5', image, [1, 0, -1, 2, 0, -2, 1, 0, -1], options);
}

/**
 * Canny edge detector with explicit thresholds (Mathcad `canny`).
 *
 * The steps are Gaussian smoothing, the Sobel gradient, non-maximum suppression with the
 * magnitude interpolated along the gradient direction, and hysteresis: a pixel at or above
 * `low` is an edge when its 8-connected chain holds a pixel at or above `high`. The one-pixel
 * image frame is never an edge. `edgeDetect` is the variant with automatic thresholds.
 *
 * @param image - 2-D gray-scale image
 * @param options - `{ sigma = 1, low = 0.1, high = 0.2, mode = 'nearest' }`
 * @returns Binary edge image (`0`/`1`)
 */
export function canny(image: Image2D, options: CannyOptions = {}): Image2D {
  if (options === null || typeof options !== 'object') {
    throw new TypeError('canny: options must be an object');
  }
  const { rows, cols, data } = assert2DImage('canny', image, true);
  const sigma = assertImgPositiveNumber('canny', 'sigma', options.sigma ?? 1);
  const low = assertImageFiniteNumber('canny', 'low', options.low ?? 0.1);
  const high = assertImageFiniteNumber('canny', 'high', options.high ?? 0.2);
  if (low < 0 || high < low) throw new RangeError('canny: thresholds need 0 <= low <= high');
  const out = new Float64Array(data.length);
  if (data.length === 0) return flatTo2D(out, rows, cols);
  if (data.some((v) => Number.isNaN(v))) throw new RangeError('canny: image must not contain NaN');

  const smooth = gaussianFilter(image, sigma, { mode: options.mode ?? 'nearest' });
  const gr = assert2DImage('canny', sobel(smooth, { axis: 0 })).data;
  const gc = assert2DImage('canny', sobel(smooth, { axis: 1 })).data;
  const mag = gr.map((v, i) => Math.sqrt(v * v + gc[i]! * gc[i]!));

  const thin = new Float64Array(data.length);
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const i = r * cols + c;
      const m = mag[i]!;
      if (m < low || m === 0) continue;
      const ar = Math.abs(gr[i]!);
      const ac = Math.abs(gc[i]!);
      // Same sign: the gradient runs along the main diagonal quadrant, else the other one.
      const same = gr[i]! * gc[i]! >= 0;
      const steep = same ? ar > ac : ar >= ac;
      const w = steep ? ac / ar : ar / ac;
      const axial = steep ? (same ? cols : -cols) : 1;
      const diagonal = same ? cols + 1 : -cols + 1;
      const ahead = mag[i + diagonal]! * w + mag[i + axial]! * (1 - w);
      const behind = mag[i - diagonal]! * w + mag[i - axial]! * (1 - w);
      if (ahead <= m && behind <= m) thin[i] = m;
    }
  }

  const stack: number[] = [];
  for (let i = 0; i < thin.length; i++) {
    if (thin[i]! > 0 && thin[i]! >= high) {
      out[i] = 1;
      stack.push(i);
    }
  }
  while (stack.length > 0) {
    const i = stack.pop()!;
    // thin is zero on the frame, so every neighbour index is valid.
    for (const step of [-cols - 1, -cols, -cols + 1, -1, 1, cols - 1, cols, cols + 1]) {
      const j = i + step;
      if (out[j] === 0 && thin[j]! > 0) {
        out[j] = 1;
        stack.push(j);
      }
    }
  }
  return flatTo2D(out, rows, cols);
}
