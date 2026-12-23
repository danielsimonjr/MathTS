/**
 * Two-dimensional wavelet transform of images: `wave2d`, `iwave2d`, `wavescale` (Mathcad image
 * processing).
 *
 * @packageDocumentation
 */

import { getWaveletFilters } from '../../signal/wavelets/wavelet-filters.js';
import {
  type FlatND,
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  computeImgStrides,
  flatTo2D,
} from '../img-core/types.js';
import { mapAxis } from '../img-geom/resize.js';

/** Options for {@link wave2d}, {@link iwave2d} and {@link wavescale}. */
export interface Wave2dOptions {
  /**
   * `'burt-adelson'` (default) or an orthogonal family of `dwt`: `'haar'`, `'db1'` to `'db4'`,
   * `'sym2'` to `'sym4'`, `'coif1'`, `'coif2'`.
   */
  wavelet?: string;
}

/** A filter as coefficients with the index of the first one relative to the output position. */
interface Tap {
  first: number;
  h: readonly number[];
}

/** Analysis (`lo`, `hi`) and synthesis (`rlo`, `rhi`) filters; `hi` reads around `2 n + 1`. */
interface Bank {
  lo: Tap;
  hi: Tap;
  rlo: Tap;
  rhi: Tap;
}

/**
 * Biorthogonal bank of Cohen, Daubechies and Feauveau that belongs to the Burt-Adelson pyramid
 * kernel `[-1, 5, 12, 5, -1] / 20`: symmetric low-pass filters of length 5 and 7, scaled by
 * `sqrt(2)`; the high-pass filters are their modulated duals.
 */
function burtAdelsonBank(): Bank {
  const five = [-0.05, 0.25, 0.6, 0.25, -0.05].map((v) => v * Math.SQRT2);
  const seven = [-3, -15, 73, 170, 73, -15, -3].map((v) => (v / 280) * Math.SQRT2);
  const modulate = (h: readonly number[]): number[] => {
    const middle = (h.length - 1) / 2;
    return h.map((v, i) => ((i - middle) % 2 === 0 ? v : -v));
  };
  return {
    lo: { first: -2, h: five },
    hi: { first: -3, h: modulate(seven) },
    rlo: { first: -3, h: seven },
    rhi: { first: -2, h: modulate(five) },
  };
}

function orthogonalBank(wavelet: string): Bank {
  const { decLo, decHi } = getWaveletFilters(wavelet);
  const length = decLo.length;
  const reach = length / 2;
  // cA[n] = sum decLo[k] x[2 n - k + L / 2], written with increasing sample indices.
  const lo: Tap = { first: reach - length + 1, h: decLo.slice().reverse() };
  const hiAtEven: Tap = { first: reach - length + 1, h: decHi.slice().reverse() };
  const hi: Tap = { first: hiAtEven.first - 1, h: hiAtEven.h };
  return { lo, hi, rlo: lo, rhi: hi };
}

function readBank(fn: string, wavelet: unknown): Bank {
  if (wavelet === undefined || wavelet === 'burt-adelson') return burtAdelsonBank();
  if (typeof wavelet !== 'string') throw new TypeError(`${fn}: wavelet must be a string`);
  try {
    return orthogonalBank(wavelet);
  } catch (error) {
    throw new RangeError(`${fn}: ${(error as Error).message}`, { cause: error });
  }
}

/** One periodic analysis step: low-pass half first, then the high-pass half. */
function analyse(line: Float64Array, out: Float64Array, bank: Bank): void {
  const n = line.length;
  const half = n / 2;
  const wrap = (i: number): number => ((i % n) + n) % n;
  for (let j = 0; j < half; j++) {
    out[j] = bank.lo.h.reduce((s, v, k) => s + v * line[wrap(2 * j + bank.lo.first + k)], 0);
    out[half + j] = bank.hi.h.reduce(
      (s, v, k) => s + v * line[wrap(2 * j + 1 + bank.hi.first + k)],
      0
    );
  }
}

/** The inverse of {@link analyse}. */
function synthesise(line: Float64Array, out: Float64Array, bank: Bank): void {
  const n = line.length;
  const half = n / 2;
  const wrap = (i: number): number => ((i % n) + n) % n;
  out.fill(0);
  for (let j = 0; j < half; j++) {
    bank.rlo.h.forEach((v, k) => (out[wrap(2 * j + bank.rlo.first + k)] += v * line[j]));
    bank.rhi.h.forEach((v, k) => (out[wrap(2 * j + 1 + bank.rhi.first + k)] += v * line[half + j]));
  }
}

function readLevels(fn: string, image: Image2D, n: number): { img: FlatND; levels: number } {
  const { rows, cols, data } = assert2DImage(fn, image);
  const levels = assertImagePositiveInt(fn, 'n', n);
  const block = 2 ** levels;
  if (rows % block !== 0 || cols % block !== 0) {
    throw new RangeError(`${fn}: the image sides must be multiples of 2^n = ${block}`);
  }
  return { img: { data, shape: [rows, cols], strides: computeImgStrides([rows, cols]) }, levels };
}

/** Transforms the leading `rows x cols` block of the image in place. */
function transformBlock(
  img: FlatND,
  rows: number,
  cols: number,
  axes: readonly number[],
  step: (line: Float64Array, out: Float64Array) => void
): void {
  const width = img.shape[1];
  const shape = [rows, cols];
  let block: FlatND = {
    data: Float64Array.from(
      { length: rows * cols },
      (_, i) => img.data[Math.floor(i / cols) * width + (i % cols)]
    ),
    shape,
    strides: computeImgStrides(shape),
  };
  for (const axis of axes) block = mapAxis(block, axis, shape[axis], step);
  block.data.forEach((v, i) => (img.data[Math.floor(i / cols) * width + (i % cols)] = v));
}

function forward(fn: string, image: Image2D, n: number, options: Wave2dOptions): FlatND {
  const { img, levels } = readLevels(fn, image, n);
  const bank = readBank(fn, options.wavelet);
  const [rows, cols] = img.shape;
  for (let level = 0; level < levels; level++) {
    transformBlock(img, rows >> level, cols >> level, [1, 0], (a, b) => analyse(a, b, bank));
  }
  return img;
}

/**
 * Two-dimensional wavelet transform of an image (Mathcad `wave2d`).
 *
 * Each level splits the current image into four quarters: the smoothed image at the upper left,
 * the horizontal detail at the upper right, the vertical detail at the lower left and the
 * diagonal detail at the lower right. The next level works on the upper left quarter. The
 * borders are periodic. The default is the symmetric biorthogonal wavelet of the Burt-Adelson
 * pyramid, normalized so that a constant image gains a factor 2 per level.
 *
 * @param image - Image whose sides are multiples of `2^n`
 * @param n - Number of levels
 * @param options - `{ wavelet }`
 * @returns Coefficients with the shape of the image
 *
 * @example
 * wave2d([[1, 1], [1, 1]], 1, { wavelet: 'haar' }) // [[2, 0], [0, 0]] up to rounding
 */
export function wave2d(image: Image2D, n: number, options: Wave2dOptions = {}): number[][] {
  const { data, shape } = forward('wave2d', image, n, options);
  return flatTo2D(data, shape[0], shape[1]);
}

/**
 * Inverse of {@link wave2d} (Mathcad `iwave2d`).
 *
 * @param coefficients - Result of `wave2d` with the same `n` and wavelet
 * @param n - Number of levels
 * @param options - `{ wavelet }`
 * @returns Image
 */
export function iwave2d(coefficients: Image2D, n: number, options: Wave2dOptions = {}): number[][] {
  const fn = 'iwave2d';
  const { img, levels } = readLevels(fn, coefficients, n);
  const bank = readBank(fn, options.wavelet);
  const [rows, cols] = img.shape;
  for (let level = levels - 1; level >= 0; level--) {
    transformBlock(img, rows >> level, cols >> level, [0, 1], (a, b) => synthesise(a, b, bank));
  }
  return flatTo2D(img.data, rows, cols);
}

/**
 * Wavelet transform for display (Mathcad `wavescale`): {@link wave2d}, with every sub-image
 * scaled linearly to `[min, max]` on its own. A constant sub-image becomes `min`.
 *
 * @param image - Image whose sides are multiples of `2^n`
 * @param n - Number of levels
 * @param min - Smallest value of each scaled sub-image
 * @param max - Largest value of each scaled sub-image
 * @param options - `{ wavelet }`
 * @returns Scaled coefficients
 */
export function wavescale(
  image: Image2D,
  n: number,
  min: number,
  max: number,
  options: Wave2dOptions = {}
): number[][] {
  const fn = 'wavescale';
  assertImageFiniteNumber(fn, 'min', min);
  assertImageFiniteNumber(fn, 'max', max);
  if (max < min) throw new RangeError(`${fn}: max must be at least min`);
  const { data, shape } = forward(fn, image, n, options);
  const [rows, cols] = shape;
  const scaleBlock = (r0: number, c0: number, h: number, w: number): void => {
    let lo = Infinity;
    let hi = -Infinity;
    const each = (f: (at: number) => void): void => {
      for (let r = r0; r < r0 + h; r++) for (let c = c0; c < c0 + w; c++) f(r * cols + c);
    };
    each((at) => {
      lo = Math.min(lo, data[at]);
      hi = Math.max(hi, data[at]);
    });
    each((at) => (data[at] = hi > lo ? min + ((data[at] - lo) / (hi - lo)) * (max - min) : min));
  };
  for (let level = 1; level <= n; level++) {
    const [h, w] = [rows >> level, cols >> level];
    scaleBlock(0, w, h, w);
    scaleBlock(h, 0, h, w);
    scaleBlock(h, w, h, w);
    if (level === n) scaleBlock(0, 0, h, w);
  }
  return flatTo2D(data, rows, cols);
}
