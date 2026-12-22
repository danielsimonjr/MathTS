/**
 * Mathcad-compatible image histograms, intensity transforms, compass/cross
 * edge operators, 2-D convolution/deconvolution, local quantile & Wiener
 * filters, and colour-space conversions (`#1673`).
 */

import {
  imgP3ApplyPerChannel,
  imgP3AssertBoundaryMode,
  imgP3AssertFiniteNumber,
  imgP3AssertImage2D,
  imgP3AssertImage3D,
  imgP3AssertPositiveInt,
  imgP3Correlate2D,
  imgP3Fft2DRadix2,
  imgP3IsImage3D,
  imgP3NextPow2,
  imgP3Sample2D,
  type ImgP3BoundaryMode,
  type ImgP3ColorRange,
  type ImgP3Hist2Result,
  type ImgP3HistResult,
  type ImgP3Image,
  type ImgP3Image2D,
  type ImgP3Image3D,
  type ImgP3MutImage,
  type ImgP3MutImage2D,
  type ImgP3MutImage3D,
} from './p3-core.js';

/** Options for Mathcad edge operators (`kirsch`, `roberts`, `robinson3`, `robinson5`, `rowgrad`). */
export interface ImgP3EdgeOptions {
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
}

/** Options for `matconv`. */
export interface ImgP3MatconvOptions {
  /** Output size mode: `'full'`, `'same'` (default), or `'valid'`. */
  readonly mode?: 'full' | 'same' | 'valid';
}

/** Options for `matdeconv`. */
export interface ImgP3MatdeconvOptions {
  /** Tikhonov/Wiener regularization parameter `lambda >= 0` (default `1e-4`). */
  readonly reg?: number;
}

/** Options for `quantfilt`. */
export interface ImgP3QuantfiltOptions {
  /** Square window width/height (default `3`). */
  readonly size?: number;
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
}

/** Options for `rgbToYcbcr` and `ycbcrToRgb`. */
export interface ImgP3YcbcrOptions {
  /** Value range convention: `'unit'` for `[0, 1]` (default) or `'8bit'` for ITU-R BT.601 studio `[16..235]`. */
  readonly range?: ImgP3ColorRange;
  /** Clamp output RGB channels into valid bounds (default `false` for exact invertibility). */
  readonly clamp?: boolean;
}

/** Options for `yiqToRgb`. */
export interface ImgP3YiqToRgbOptions {
  /** Clamp output RGB channels to `[0, 1]` matching Python `colorsys.yiq_to_rgb` (default `true`). */
  readonly clamp?: boolean;
}

/** Type guard distinguishing a single 3-element colour triplet from a 3-D image. */
function imgP3IsColorTriplet(input: unknown): input is readonly [number, number, number] {
  return (
    Array.isArray(input) &&
    input.length === 3 &&
    typeof input[0] === 'number' &&
    typeof input[1] === 'number' &&
    typeof input[2] === 'number'
  );
}

/** Apply a per-pixel 3-channel colour transform to either a `[c0, c1, c2]` triplet or `H x W x 3` image. */
function imgP3MapColor3(
  input: readonly [number, number, number] | ImgP3Image3D,
  fn: (a: number, b: number, c: number) => [number, number, number],
  name: string
): [number, number, number] | ImgP3MutImage3D {
  if (imgP3IsColorTriplet(input)) {
    const a = imgP3AssertFiniteNumber(input[0], `${name}[0]`);
    const b = imgP3AssertFiniteNumber(input[1], `${name}[1]`);
    const c = imgP3AssertFiniteNumber(input[2], `${name}[2]`);
    return fn(a, b, c);
  }
  const { rows, cols, channels, grid } = imgP3AssertImage3D(input, name);
  if (channels !== 3) {
    throw new RangeError(`${name} must have exactly 3 channels, received ${String(channels)}`);
  }
  const out = new Array<number[][]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const rowOut = new Array<number[]>(cols);
    for (let c = 0; c < cols; c += 1) {
      const pix = grid[r]?.[c] ?? [0, 0, 0];
      rowOut[c] = fn(pix[0] ?? 0, pix[1] ?? 0, pix[2] ?? 0);
    }
    out[r] = rowOut;
  }
  return out;
}

/**
 * Compute the 1-D intensity histogram of a 2-D grayscale image, matching
 * Mathcad `imhist` and `numpy.histogram`.
 *
 * @param image - Input 2-D grayscale image.
 * @param bins - Number of histogram bins (default `256`).
 * @param range - Optional `[min, max]` histogram range (defaults to image min/max).
 * @returns An object with `counts` (length `bins`) and `edges` (length `bins + 1`).
 * @throws TypeError if `image` or `bins` have invalid types.
 * @throws RangeError if `image` is empty, `bins < 1`, or `range` is invalid.
 *
 * @example
 * ```ts
 * imhist([[0, 1], [1, 2]], 2, [0, 2]); // { counts: [1, 3], edges: [0, 1, 2] }
 * ```
 */
export function imhist(
  image: ImgP3Image2D,
  bins = 256,
  range?: readonly [number, number]
): ImgP3HistResult {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const numBins = imgP3AssertPositiveInt(bins, 'bins');
  let lo = Infinity;
  let hi = -Infinity;
  if (range !== undefined) {
    if (!Array.isArray(range) || range.length !== 2) {
      throw new TypeError('range must be a [min, max] pair');
    }
    lo = imgP3AssertFiniteNumber(range[0], 'range[0]');
    hi = imgP3AssertFiniteNumber(range[1], 'range[1]');
    if (hi < lo) {
      throw new RangeError('range[1] must be >= range[0]');
    }
  } else {
    for (let r = 0; r < rows; r += 1) {
      const row = grid[r] ?? [];
      for (let c = 0; c < cols; c += 1) {
        const v = row[c] ?? 0;
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
  }
  if (hi === lo) {
    lo -= 0.5;
    hi += 0.5;
  }
  const edges = new Array<number>(numBins + 1);
  const step = (hi - lo) / numBins;
  for (let i = 0; i <= numBins; i += 1) {
    edges[i] = i === numBins ? hi : lo + i * step;
  }
  const counts = new Array<number>(numBins).fill(0);
  const invSpan = numBins / (hi - lo);
  for (let r = 0; r < rows; r += 1) {
    const row = grid[r] ?? [];
    for (let c = 0; c < cols; c += 1) {
      const v = row[c] ?? 0;
      if (v < lo || v > hi) continue;
      const idx = v === hi ? numBins - 1 : Math.min(numBins - 1, Math.floor((v - lo) * invSpan));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
  }
  return { counts, edges };
}

/**
 * Compute the 2-D joint intensity histogram of two equal-sized grayscale
 * images, matching Mathcad `imhist2` and `numpy.histogram2d`.
 *
 * @param image1 - First 2-D grayscale image.
 * @param image2 - Second 2-D grayscale image of identical shape.
 * @param bins - Number of bins (scalar or `[xBins, yBins]`, default `16`).
 * @param range - Optional `[[xMin, xMax], [yMin, yMax]]` range bounds.
 * @returns An object with 2-D `counts`, `xEdges`, and `yEdges`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if image shapes mismatch or bin counts/ranges are invalid.
 *
 * @example
 * ```ts
 * imhist2([[0, 1], [1, 0]], [[0, 0], [1, 1]], 2, [[0, 1], [0, 1]]);
 * ```
 */
export function imhist2(
  image1: ImgP3Image2D,
  image2: ImgP3Image2D,
  bins: number | readonly [number, number] = 16,
  range?: readonly [readonly [number, number], readonly [number, number]]
): ImgP3Hist2Result {
  const g1 = imgP3AssertImage2D(image1, 'image1');
  const g2 = imgP3AssertImage2D(image2, 'image2');
  if (g1.rows !== g2.rows || g1.cols !== g2.cols) {
    throw new RangeError('image1 and image2 must have identical dimensions');
  }
  let xBins: number;
  let yBins: number;
  if (typeof bins === 'number') {
    xBins = imgP3AssertPositiveInt(bins, 'bins');
    yBins = xBins;
  } else if (Array.isArray(bins) && bins.length === 2) {
    xBins = imgP3AssertPositiveInt(bins[0], 'bins[0]');
    yBins = imgP3AssertPositiveInt(bins[1], 'bins[1]');
  } else {
    throw new TypeError('bins must be a positive integer or [xBins, yBins] pair');
  }

  let xLo = Infinity;
  let xHi = -Infinity;
  let yLo = Infinity;
  let yHi = -Infinity;
  if (range !== undefined) {
    xLo = imgP3AssertFiniteNumber(range[0][0], 'range[0][0]');
    xHi = imgP3AssertFiniteNumber(range[0][1], 'range[0][1]');
    yLo = imgP3AssertFiniteNumber(range[1][0], 'range[1][0]');
    yHi = imgP3AssertFiniteNumber(range[1][1], 'range[1][1]');
    if (xHi < xLo || yHi < yLo) {
      throw new RangeError('Invalid histogram range');
    }
  } else {
    for (let r = 0; r < g1.rows; r += 1) {
      for (let c = 0; c < g1.cols; c += 1) {
        const vx = g1.grid[r]?.[c] ?? 0;
        const vy = g2.grid[r]?.[c] ?? 0;
        if (vx < xLo) xLo = vx;
        if (vx > xHi) xHi = vx;
        if (vy < yLo) yLo = vy;
        if (vy > yHi) yHi = vy;
      }
    }
  }
  if (xHi === xLo) {
    xLo -= 0.5;
    xHi += 0.5;
  }
  if (yHi === yLo) {
    yLo -= 0.5;
    yHi += 0.5;
  }

  const xEdges = Array.from({ length: xBins + 1 }, (_, i) =>
    i === xBins ? xHi : xLo + (i * (xHi - xLo)) / xBins
  );
  const yEdges = Array.from({ length: yBins + 1 }, (_, i) =>
    i === yBins ? yHi : yLo + (i * (yHi - yLo)) / yBins
  );
  const counts: number[][] = Array.from({ length: xBins }, () => new Array<number>(yBins).fill(0));
  const invX = xBins / (xHi - xLo);
  const invY = yBins / (yHi - yLo);

  for (let r = 0; r < g1.rows; r += 1) {
    for (let c = 0; c < g1.cols; c += 1) {
      const vx = g1.grid[r]?.[c] ?? 0;
      const vy = g2.grid[r]?.[c] ?? 0;
      if (vx < xLo || vx > xHi || vy < yLo || vy > yHi) continue;
      const ix = vx === xHi ? xBins - 1 : Math.min(xBins - 1, Math.floor((vx - xLo) * invX));
      const iy = vy === yHi ? yBins - 1 : Math.min(yBins - 1, Math.floor((vy - yLo) * invY));
      const row = counts[ix];
      if (row) {
        row[iy] = (row[iy] ?? 0) + 1;
      }
    }
  }
  return { counts, xEdges, yEdges };
}

/**
 * Invert pixel intensities (`maxVal - pixel`), matching Mathcad `invertimage`.
 *
 * When `maxVal` is omitted, defaults to `255` if any pixel exceeds `1`, or `1`
 * for unit-range images.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param maxVal - Optional maximum intensity level.
 * @returns The inverted image with the same shape as `image`.
 * @throws TypeError if `image` or `maxVal` have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * invertimage([[0, 0.25], [0.75, 1]]); // [[1, 0.75], [0.25, 0]]
 * ```
 */
export function invertimage(image: ImgP3Image2D, maxVal?: number): ImgP3MutImage2D;
/**
 * Invert pixel intensities of a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param maxVal - Optional maximum intensity level.
 * @returns The inverted 3-D image.
 */
export function invertimage(image: ImgP3Image3D, maxVal?: number): ImgP3MutImage3D;
export function invertimage(image: ImgP3Image, maxVal?: number): ImgP3MutImage {
  const explicitMax = maxVal !== undefined ? imgP3AssertFiniteNumber(maxVal, 'maxVal') : undefined;
  const detectMax = (plane: ImgP3MutImage2D): number => {
    if (explicitMax !== undefined) return explicitMax;
    for (let r = 0; r < plane.length; r += 1) {
      const row = plane[r] ?? [];
      for (let c = 0; c < row.length; c += 1) {
        if ((row[c] ?? 0) > 1) return 255;
      }
    }
    return 1;
  };
  if (imgP3IsImage3D(image)) {
    const parsed = imgP3AssertImage3D(image, 'image');
    let m = explicitMax;
    if (m === undefined) {
      m = 1;
      for (let r = 0; r < parsed.rows && m === 1; r += 1) {
        for (let c = 0; c < parsed.cols && m === 1; c += 1) {
          const pix = parsed.grid[r]?.[c] ?? [];
          for (let ch = 0; ch < parsed.channels; ch += 1) {
            if ((pix[ch] ?? 0) > 1) {
              m = 255;
              break;
            }
          }
        }
      }
    }
    const maxLevel = m;
    return imgP3ApplyPerChannel(
      parsed.grid,
      (plane) => plane.map((row) => row.map((v) => maxLevel - v)),
      'image'
    );
  }
  const parsed = imgP3AssertImage2D(image, 'image');
  const maxLevel = detectMax(parsed.grid);
  return parsed.grid.map((row) => row.map((v) => maxLevel - v));
}

/**
 * Remap image intensity levels through a 1-D lookup table (`lut`), matching
 * Mathcad `levelmap`.
 *
 * Each rounded pixel intensity is clamped into `[0, lut.length - 1]` and
 * replaced by `lut[index]`.
 *
 * @param image - Input 2-D grayscale image.
 * @param lut - Non-empty lookup table array of output intensities.
 * @returns The lookup-mapped 2-D image.
 * @throws TypeError if `image` or `lut` have invalid types.
 * @throws RangeError if `image` or `lut` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * levelmap([[0, 1], [2, 3]], [10, 20, 30, 40]); // [[10, 20], [30, 40]]
 * ```
 */
export function levelmap(image: ImgP3Image2D, lut: readonly number[]): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  if (!Array.isArray(lut) || lut.length === 0) {
    throw new RangeError('lut must be a non-empty array of finite numbers');
  }
  const table = lut.map((v, i) => imgP3AssertFiniteNumber(v, `lut[${String(i)}]`));
  const maxIdx = table.length - 1;
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const srcRow = grid[r] ?? [];
    const dstRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const idx = Math.max(0, Math.min(maxIdx, Math.round(srcRow[c] ?? 0)));
      dstRow[c] = table[idx] ?? 0;
    }
    out[r] = dstRow;
  }
  return out;
}

/**
 * Apply a 2-D mask matrix to an image, keeping pixels where `maskMatrix` is
 * non-zero and setting masked-out pixels to `fillValue`, matching Mathcad `mask`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param maskMatrix - 2-D binary/numeric mask with identical height and width.
 * @param fillValue - Replacement value for masked-out pixels (default `0`).
 * @returns The masked image with the same shape as `image`.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if dimensions mismatch or inputs are empty/non-finite.
 *
 * @example
 * ```ts
 * mask([[10, 20], [30, 40]], [[1, 0], [0, 1]]); // [[10, 0], [0, 40]]
 * ```
 */
export function mask(
  image: ImgP3Image2D,
  maskMatrix: ImgP3Image2D,
  fillValue?: number
): ImgP3MutImage2D;
/**
 * Apply a 2-D mask matrix to a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param maskMatrix - 2-D binary/numeric mask with identical height and width.
 * @param fillValue - Replacement value for masked-out pixels (default `0`).
 * @returns The masked 3-D image.
 */
export function mask(
  image: ImgP3Image3D,
  maskMatrix: ImgP3Image2D,
  fillValue?: number
): ImgP3MutImage3D;
export function mask(image: ImgP3Image, maskMatrix: ImgP3Image2D, fillValue = 0): ImgP3MutImage {
  const fill = imgP3AssertFiniteNumber(fillValue, 'fillValue');
  const m = imgP3AssertImage2D(maskMatrix, 'maskMatrix');
  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      if (plane.length !== m.rows || (plane[0]?.length ?? 0) !== m.cols) {
        throw new RangeError('maskMatrix dimensions must match image dimensions');
      }
      return plane.map((row, r) => row.map((v, c) => ((m.grid[r]?.[c] ?? 0) !== 0 ? v : fill)));
    },
    'image'
  );
}

/**
 * Replace every pixel matching `oldVal` (within optional `tolerance`) with
 * `newVal`, matching Mathcad `replace`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param oldVal - Target intensity value to replace.
 * @param newVal - Replacement intensity value.
 * @param tolerance - Non-negative absolute tolerance for matching (default `0`).
 * @returns A new image with matching pixel values replaced.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `tolerance < 0` or inputs are empty/non-finite.
 *
 * @example
 * ```ts
 * replace([[1, 2], [2, 3]], 2, 9); // [[1, 9], [9, 3]]
 * ```
 */
export function replace(
  image: ImgP3Image2D,
  oldVal: number,
  newVal: number,
  tolerance?: number
): ImgP3MutImage2D;
/**
 * Replace matching values across all channels of a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param oldVal - Target intensity value to replace.
 * @param newVal - Replacement intensity value.
 * @param tolerance - Non-negative absolute tolerance (default `0`).
 * @returns A new 3-D image with matching pixel values replaced.
 */
export function replace(
  image: ImgP3Image3D,
  oldVal: number,
  newVal: number,
  tolerance?: number
): ImgP3MutImage3D;
export function replace(
  image: ImgP3Image,
  oldVal: number,
  newVal: number,
  tolerance = 0
): ImgP3MutImage {
  const target = imgP3AssertFiniteNumber(oldVal, 'oldVal');
  const replacement = imgP3AssertFiniteNumber(newVal, 'newVal');
  const tol = imgP3AssertFiniteNumber(tolerance, 'tolerance');
  if (tol < 0) {
    throw new RangeError('tolerance must be non-negative');
  }
  return imgP3ApplyPerChannel(
    image,
    (plane) => plane.map((row) => row.map((v) => (Math.abs(v - target) <= tol ? replacement : v))),
    'image'
  );
}

/**
 * Replace all pixel intensities falling in the closed interval
 * `[minVal, maxVal]` with `newVal`, matching Mathcad `subcolor`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param minVal - Lower inclusive intensity bound.
 * @param maxVal - Upper inclusive intensity bound (`>= minVal`).
 * @param newVal - Replacement intensity value.
 * @returns A new image with pixels in `[minVal, maxVal]` substituted.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `maxVal < minVal` or inputs are empty/non-finite.
 *
 * @example
 * ```ts
 * subcolor([[10, 50], [100, 200]], 40, 120, 0); // [[10, 0], [0, 200]]
 * ```
 */
export function subcolor(
  image: ImgP3Image2D,
  minVal: number,
  maxVal: number,
  newVal: number
): ImgP3MutImage2D;
/**
 * Substitute values in `[minVal, maxVal]` across all channels of a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param minVal - Lower inclusive bound.
 * @param maxVal - Upper inclusive bound.
 * @param newVal - Replacement value.
 * @returns A new 3-D image with substituted intensities.
 */
export function subcolor(
  image: ImgP3Image3D,
  minVal: number,
  maxVal: number,
  newVal: number
): ImgP3MutImage3D;
export function subcolor(
  image: ImgP3Image,
  minVal: number,
  maxVal: number,
  newVal: number
): ImgP3MutImage {
  const lo = imgP3AssertFiniteNumber(minVal, 'minVal');
  const hi = imgP3AssertFiniteNumber(maxVal, 'maxVal');
  const rep = imgP3AssertFiniteNumber(newVal, 'newVal');
  if (hi < lo) {
    throw new RangeError('maxVal must be >= minVal');
  }
  return imgP3ApplyPerChannel(
    image,
    (plane) => plane.map((row) => row.map((v) => (v >= lo && v <= hi ? rep : v))),
    'image'
  );
}

const IMG_P3_KIRSCH_MASKS: readonly (readonly (readonly number[])[])[] = [
  [
    [5, 5, 5],
    [-3, 0, -3],
    [-3, -3, -3],
  ],
  [
    [5, 5, -3],
    [5, 0, -3],
    [-3, -3, -3],
  ],
  [
    [5, -3, -3],
    [5, 0, -3],
    [5, -3, -3],
  ],
  [
    [-3, -3, -3],
    [5, 0, -3],
    [5, 5, -3],
  ],
  [
    [-3, -3, -3],
    [-3, 0, -3],
    [5, 5, 5],
  ],
  [
    [-3, -3, -3],
    [-3, 0, 5],
    [-3, 5, 5],
  ],
  [
    [-3, -3, 5],
    [-3, 0, 5],
    [-3, -3, 5],
  ],
  [
    [-3, 5, 5],
    [-3, 0, 5],
    [-3, -3, -3],
  ],
];

const IMG_P3_ROBINSON3_MASKS: readonly (readonly (readonly number[])[])[] = [
  [
    [1, 1, 1],
    [0, 0, 0],
    [-1, -1, -1],
  ],
  [
    [1, 1, 0],
    [1, 0, -1],
    [0, -1, -1],
  ],
  [
    [1, 0, -1],
    [1, 0, -1],
    [1, 0, -1],
  ],
  [
    [0, -1, -1],
    [1, 0, -1],
    [1, 1, 0],
  ],
];

const IMG_P3_ROBINSON5_MASKS: readonly (readonly (readonly number[])[])[] = [
  [
    [1, 2, 1],
    [0, 0, 0],
    [-1, -2, -1],
  ],
  [
    [2, 1, 0],
    [1, 0, -1],
    [0, -1, -2],
  ],
  [
    [1, 0, -1],
    [2, 0, -2],
    [1, 0, -1],
  ],
  [
    [0, -1, -2],
    [1, 0, -1],
    [2, 1, 0],
  ],
];

function imgP3CompassEdge(
  image: ImgP3Image2D,
  masks: readonly (readonly (readonly number[])[])[],
  takeAbs: boolean,
  options: ImgP3EdgeOptions
): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const responses = masks.map((k) => imgP3Correlate2D(grid, k, mode, cval));
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let best = -Infinity;
      for (let m = 0; m < responses.length; m += 1) {
        const raw = responses[m]?.[r]?.[c] ?? 0;
        const val = takeAbs ? Math.abs(raw) : raw;
        if (val > best) best = val;
      }
      outRow[c] = best;
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Apply the 8-direction Kirsch compass edge detector, matching Mathcad `kirsch`.
 *
 * Returns at each pixel the maximum response across all 8 directional 3x3
 * Kirsch templates.
 *
 * @param image - Input 2-D grayscale image.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The 2-D Kirsch edge response image.
 * @throws TypeError if `image` or options have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * kirsch([[0, 0, 1], [0, 0, 1], [0, 0, 1]]);
 * ```
 */
export function kirsch(image: ImgP3Image2D, options: ImgP3EdgeOptions = {}): ImgP3MutImage2D {
  return imgP3CompassEdge(image, IMG_P3_KIRSCH_MASKS, false, options);
}

/**
 * Apply the 2x2 Roberts cross edge detector, matching Mathcad `roberts`.
 *
 * Computes `sqrt((I[r, c] - I[r+1, c+1])^2 + (I[r, c+1] - I[r+1, c])^2)` at
 * every pixel using the selected boundary extension mode.
 *
 * @param image - Input 2-D grayscale image.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The 2-D Roberts cross edge magnitude image.
 * @throws TypeError if `image` or options have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * roberts([[0, 0, 1], [0, 1, 1], [1, 1, 1]]);
 * ```
 */
export function roberts(image: ImgP3Image2D, options: ImgP3EdgeOptions = {}): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const p00 = imgP3Sample2D(grid, r, c, mode, cval);
      const p01 = imgP3Sample2D(grid, r, c + 1, mode, cval);
      const p10 = imgP3Sample2D(grid, r + 1, c, mode, cval);
      const p11 = imgP3Sample2D(grid, r + 1, c + 1, mode, cval);
      outRow[c] = Math.hypot(p00 - p11, p01 - p10);
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Apply the 3-level Robinson compass edge detector, matching Mathcad `robinson3`.
 *
 * Computes the maximum absolute response over all 8 rotations of the 3-level
 * Robinson template `[[1, 1, 1], [0, 0, 0], [-1, -1, -1]]`.
 *
 * @param image - Input 2-D grayscale image.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The 2-D Robinson 3-level edge response image.
 * @throws TypeError if `image` or options have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * robinson3([[0, 0, 1], [0, 0, 1], [0, 0, 1]]);
 * ```
 */
export function robinson3(image: ImgP3Image2D, options: ImgP3EdgeOptions = {}): ImgP3MutImage2D {
  return imgP3CompassEdge(image, IMG_P3_ROBINSON3_MASKS, true, options);
}

/**
 * Apply the 5-level Robinson compass edge detector, matching Mathcad `robinson5`.
 *
 * Computes the maximum absolute response over all 8 rotations of the 5-level
 * Robinson template `[[1, 2, 1], [0, 0, 0], [-1, -2, -1]]`.
 *
 * @param image - Input 2-D grayscale image.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The 2-D Robinson 5-level edge response image.
 * @throws TypeError if `image` or options have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * robinson5([[0, 0, 1], [0, 0, 1], [0, 0, 1]]);
 * ```
 */
export function robinson5(image: ImgP3Image2D, options: ImgP3EdgeOptions = {}): ImgP3MutImage2D {
  return imgP3CompassEdge(image, IMG_P3_ROBINSON5_MASKS, true, options);
}

/**
 * Compute the horizontal (row-direction) central difference gradient
 * `I[r, c + 1] - I[r, c - 1]` along each row, matching Mathcad `rowgrad`.
 *
 * @param image - Input 2-D grayscale image.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The 2-D horizontal gradient image.
 * @throws TypeError if `image` or options have invalid types.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * rowgrad([[1, 3, 6], [2, 2, 2]]);
 * ```
 */
export function rowgrad(image: ImgP3Image2D, options: ImgP3EdgeOptions = {}): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      outRow[c] =
        imgP3Sample2D(grid, r, c + 1, mode, cval) - imgP3Sample2D(grid, r, c - 1, mode, cval);
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Compute the 2-D discrete convolution of `image` with `kernel`, matching
 * Mathcad `matconv` and `scipy.signal.convolve2d`.
 *
 * @param image - Input 2-D numeric matrix.
 * @param kernel - 2-D convolution kernel (flipped along both axes as in mathematical convolution).
 * @param options - Optional output size mode (`'full'`, `'same'` [default], or `'valid'`).
 * @returns The 2-D convolved matrix.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `image` or `kernel` is empty, `mode` is invalid, or `'valid'` kernel exceeds `image`.
 *
 * @example
 * ```ts
 * matconv([[1, 2], [3, 4]], [[1, 0], [0, -1]], { mode: 'full' });
 * ```
 */
export function matconv(
  image: ImgP3Image2D,
  kernel: ImgP3Image2D,
  options: ImgP3MatconvOptions = {}
): ImgP3MutImage2D {
  const img = imgP3AssertImage2D(image, 'image');
  const ker = imgP3AssertImage2D(kernel, 'kernel');
  const mode = options.mode ?? 'same';
  if (mode !== 'full' && mode !== 'same' && mode !== 'valid') {
    throw new RangeError("mode must be 'full', 'same', or 'valid'");
  }
  const fullR = img.rows + ker.rows - 1;
  const fullC = img.cols + ker.cols - 1;
  const full: number[][] = Array.from({ length: fullR }, () => new Array<number>(fullC).fill(0));
  for (let r = 0; r < img.rows; r += 1) {
    const imgRow = img.grid[r] ?? [];
    for (let c = 0; c < img.cols; c += 1) {
      const iv = imgRow[c] ?? 0;
      if (iv === 0) continue;
      for (let kr = 0; kr < ker.rows; kr += 1) {
        const kRow = ker.grid[kr] ?? [];
        const dstRow = full[r + kr];
        if (!dstRow) continue;
        for (let kc = 0; kc < ker.cols; kc += 1) {
          dstRow[c + kc] = (dstRow[c + kc] ?? 0) + iv * (kRow[kc] ?? 0);
        }
      }
    }
  }
  if (mode === 'full') {
    return full;
  }
  if (mode === 'same') {
    const startR = Math.floor((ker.rows - 1) / 2);
    const startC = Math.floor((ker.cols - 1) / 2);
    return Array.from({ length: img.rows }, (_, r) =>
      Array.from({ length: img.cols }, (_, c) => full[startR + r]?.[startC + c] ?? 0)
    );
  }
  const outR = img.rows - ker.rows + 1;
  const outC = img.cols - ker.cols + 1;
  if (outR < 1 || outC < 1) {
    throw new RangeError("kernel dimensions cannot exceed image dimensions in 'valid' mode");
  }
  const startR = ker.rows - 1;
  const startC = ker.cols - 1;
  return Array.from({ length: outR }, (_, r) =>
    Array.from({ length: outC }, (_, c) => full[startR + r]?.[startC + c] ?? 0)
  );
}

/**
 * Perform 2-D frequency-domain regularized (Wiener) deconvolution of `image`
 * by point-spread function `kernel`, matching Mathcad `matdeconv`.
 *
 * Solves `F_hat = conj(H) / (|H|^2 + reg) * G` in the 2-D Fourier domain using
 * power-of-two zero-padded FFTs with zero-phase kernel centering.
 *
 * @param image - Observed 2-D blurred image.
 * @param kernel - 2-D point-spread function (PSF).
 * @param options - Optional regularization `reg >= 0` (default `1e-4`).
 * @returns The deconvolved 2-D image with the same dimensions as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `reg < 0` or `image`/`kernel` are empty or non-finite.
 *
 * @example
 * ```ts
 * const psf = [[0, 0.25, 0], [0.25, 0.5, 0.25], [0, 0.25, 0]];
 * const restored = matdeconv(blurred, psf, { reg: 1e-4 });
 * ```
 */
export function matdeconv(
  image: ImgP3Image2D,
  kernel: ImgP3Image2D,
  options: ImgP3MatdeconvOptions = {}
): ImgP3MutImage2D {
  const img = imgP3AssertImage2D(image, 'image');
  const ker = imgP3AssertImage2D(kernel, 'kernel');
  const reg = imgP3AssertFiniteNumber(options.reg ?? 1e-4, 'reg');
  if (reg < 0) {
    throw new RangeError('reg must be non-negative');
  }

  const fftR = imgP3NextPow2(img.rows + ker.rows - 1);
  const fftC = imgP3NextPow2(img.cols + ker.cols - 1);
  const size = fftR * fftC;

  const gRe = new Float64Array(size);
  const gIm = new Float64Array(size);
  for (let r = 0; r < img.rows; r += 1) {
    const row = img.grid[r] ?? [];
    for (let c = 0; c < img.cols; c += 1) {
      gRe[r * fftC + c] = row[c] ?? 0;
    }
  }

  // Wrap PSF center to (0, 0) for zero-phase 'same' alignment.
  const hRe = new Float64Array(size);
  const hIm = new Float64Array(size);
  const cr = Math.floor((ker.rows - 1) / 2);
  const cc = Math.floor((ker.cols - 1) / 2);
  for (let kr = 0; kr < ker.rows; kr += 1) {
    const kRow = ker.grid[kr] ?? [];
    const wr = (((kr - cr) % fftR) + fftR) % fftR;
    for (let kc = 0; kc < ker.cols; kc += 1) {
      const wc = (((kc - cc) % fftC) + fftC) % fftC;
      hRe[wr * fftC + wc] = (hRe[wr * fftC + wc] ?? 0) + (kRow[kc] ?? 0);
    }
  }

  imgP3Fft2DRadix2(gRe, gIm, fftR, fftC, false);
  imgP3Fft2DRadix2(hRe, hIm, fftR, fftC, false);

  const fRe = new Float64Array(size);
  const fIm = new Float64Array(size);
  for (let i = 0; i < size; i += 1) {
    const hr = hRe[i] ?? 0;
    const hi = hIm[i] ?? 0;
    const gr = gRe[i] ?? 0;
    const gi = gIm[i] ?? 0;
    const denom = hr * hr + hi * hi + reg;
    if (denom > 0) {
      // conj(H) * G = (hr - i*hi) * (gr + i*gi)
      fRe[i] = (hr * gr + hi * gi) / denom;
      fIm[i] = (hr * gi - hi * gr) / denom;
    }
  }

  imgP3Fft2DRadix2(fRe, fIm, fftR, fftC, true);
  const out = new Array<number[]>(img.rows);
  for (let r = 0; r < img.rows; r += 1) {
    const outRow = new Array<number>(img.cols);
    for (let c = 0; c < img.cols; c += 1) {
      outRow[c] = fRe[r * fftC + c] ?? 0;
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Compute a local 2-D quantile filter over a square neighborhood, matching
 * Mathcad `quantfilt`.
 *
 * Uses linear interpolation between adjacent order statistics (`p * (n - 1)`),
 * matching `numpy.quantile`.
 *
 * @param image - Input 2-D grayscale image.
 * @param quantile - Quantile level in `[0, 1]`.
 * @param options - Optional window `size` (`3`), boundary `mode` (`'reflect'`), and `cval` (`0`).
 * @returns The 2-D quantile-filtered image.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `quantile` is outside `[0, 1]` or `size < 1`.
 *
 * @example
 * ```ts
 * quantfilt([[1, 2, 3], [4, 5, 6], [7, 8, 9]], 0.5, { size: 3 });
 * ```
 */
export function quantfilt(
  image: ImgP3Image2D,
  quantile: number,
  options: ImgP3QuantfiltOptions = {}
): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const q = imgP3AssertFiniteNumber(quantile, 'quantile');
  if (q < 0 || q > 1) {
    throw new RangeError('quantile must be in [0, 1]');
  }
  const win = imgP3AssertPositiveInt(options.size ?? 3, 'size');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  const center = Math.floor(win / 2);
  const n = win * win;
  const buf = new Float64Array(n);
  const pos = q * (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;

  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      let k = 0;
      for (let i = 0; i < win; i += 1) {
        for (let j = 0; j < win; j += 1) {
          buf[k] = imgP3Sample2D(grid, r + i - center, c + j - center, mode, cval);
          k += 1;
        }
      }
      buf.sort();
      const vLo = buf[lo] ?? 0;
      const vHi = buf[hi] ?? 0;
      outRow[c] = vLo + frac * (vHi - vLo);
    }
    out[r] = outRow;
  }
  return out;
}

/**
 * Apply the Lim–Lee local adaptive 2-D Wiener filter, matching Mathcad
 * `wiener2d` and `scipy.signal.wiener`.
 *
 * Uses zero-padded local `size x size` mean and variance estimates; if
 * `noiseVariance` is omitted, it is estimated as the average of all local
 * variances across the image.
 *
 * @param image - Input 2-D grayscale image.
 * @param size - Square window size or `[rows, cols]` window pair (default `3`).
 * @param noiseVariance - Optional noise variance estimate (`>= 0`).
 * @returns The Wiener-filtered 2-D image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `size < 1`, `noiseVariance < 0`, or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * wiener2d([[1, 2, 1], [2, 5, 2], [1, 2, 1]], 3);
 * ```
 */
export function wiener2d(
  image: ImgP3Image2D,
  size: number | readonly [number, number] = 3,
  noiseVariance?: number
): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  let wr: number;
  let wc: number;
  if (typeof size === 'number') {
    wr = imgP3AssertPositiveInt(size, 'size');
    wc = wr;
  } else if (Array.isArray(size) && size.length === 2) {
    wr = imgP3AssertPositiveInt(size[0], 'size[0]');
    wc = imgP3AssertPositiveInt(size[1], 'size[1]');
  } else {
    throw new TypeError('size must be a positive integer or [rows, cols] pair');
  }
  const explicitNoise =
    noiseVariance !== undefined
      ? imgP3AssertFiniteNumber(noiseVariance, 'noiseVariance')
      : undefined;
  if (explicitNoise !== undefined && explicitNoise < 0) {
    throw new RangeError('noiseVariance must be non-negative');
  }

  // Exact match to scipy.signal.correlate(im, ones((wr, wc)), 'same') (zero-padded).
  const cr = Math.floor(wr / 2);
  const cc = Math.floor(wc / 2);
  const area = wr * wc;
  const lMean = new Float64Array(rows * cols);
  const lVar = new Float64Array(rows * cols);
  let varSum = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      let s1 = 0;
      let s2 = 0;
      for (let i = 0; i < wr; i += 1) {
        const rr = r + i - cr;
        if (rr < 0 || rr >= rows) continue;
        const srcRow = grid[rr] ?? [];
        for (let j = 0; j < wc; j += 1) {
          const ccIdx = c + j - cc;
          if (ccIdx < 0 || ccIdx >= cols) continue;
          const v = srcRow[ccIdx] ?? 0;
          s1 += v;
          s2 += v * v;
        }
      }
      const mu = s1 / area;
      const v = s2 / area - mu * mu;
      const idx = r * cols + c;
      lMean[idx] = mu;
      lVar[idx] = v;
      varSum += v;
    }
  }

  const noise = explicitNoise !== undefined ? explicitNoise : varSum / (rows * cols);
  const out = new Array<number[]>(rows);
  for (let r = 0; r < rows; r += 1) {
    const outRow = new Array<number>(cols);
    for (let c = 0; c < cols; c += 1) {
      const idx = r * cols + c;
      const mu = lMean[idx] ?? 0;
      const v = lVar[idx] ?? 0;
      const x = grid[r]?.[c] ?? 0;
      if (v < noise || v <= 0) {
        outRow[c] = mu;
      } else {
        outRow[c] = mu + (x - mu) * (1 - noise / v);
      }
    }
    out[r] = outRow;
  }
  return out;
}

function imgP3RgbToHlsPixel(r: number, g: number, b: number): [number, number, number] {
  const maxc = Math.max(r, g, b);
  const minc = Math.min(r, g, b);
  const sumc = maxc + minc;
  const rangec = maxc - minc;
  const l = sumc / 2;
  if (minc === maxc) {
    return [0, l, 0];
  }
  const s = l <= 0.5 ? rangec / sumc : rangec / (2 - maxc - minc);
  const rc = (maxc - r) / rangec;
  const gc = (maxc - g) / rangec;
  const bc = (maxc - b) / rangec;
  let h: number;
  if (r === maxc) {
    h = bc - gc;
  } else if (g === maxc) {
    h = 2 + rc - bc;
  } else {
    h = 4 + gc - rc;
  }
  h = (((h / 6) % 1) + 1) % 1;
  return [h, l, s];
}

/**
 * Convert normalized RGB `[0, 1]` to HLS (Hue, Lightness, Saturation),
 * matching Mathcad `rgb_to_hls` and Python `colorsys.rgb_to_hls`.
 *
 * @param input - A single `[r, g, b]` triplet in `[0, 1]`.
 * @returns The converted `[h, l, s]` triplet in `[0, 1]`.
 * @throws TypeError if `input` is not a numeric triplet or 3-channel image.
 * @throws RangeError if values are non-finite or channel count is not 3.
 *
 * @example
 * ```ts
 * rgbToHls([0.2, 0.5, 0.8]); // [0.5833333333333334, 0.5, 0.6]
 * ```
 */
export function rgbToHls(input: readonly [number, number, number]): [number, number, number];
/**
 * Convert a 3-channel RGB image (`rows x cols x 3`) to HLS.
 *
 * @param input - Input 3-channel RGB image.
 * @returns The converted 3-channel HLS image.
 */
export function rgbToHls(input: ImgP3Image3D): ImgP3MutImage3D;
export function rgbToHls(
  input: readonly [number, number, number] | ImgP3Image3D
): [number, number, number] | ImgP3MutImage3D {
  return imgP3MapColor3(input, imgP3RgbToHlsPixel, 'input');
}

function imgP3RgbToHsvPixel(r: number, g: number, b: number): [number, number, number] {
  const maxc = Math.max(r, g, b);
  const minc = Math.min(r, g, b);
  const rangec = maxc - minc;
  const v = maxc;
  if (minc === maxc) {
    return [0, 0, v];
  }
  const s = rangec / maxc;
  const rc = (maxc - r) / rangec;
  const gc = (maxc - g) / rangec;
  const bc = (maxc - b) / rangec;
  let h: number;
  if (r === maxc) {
    h = bc - gc;
  } else if (g === maxc) {
    h = 2 + rc - bc;
  } else {
    h = 4 + gc - rc;
  }
  h = (((h / 6) % 1) + 1) % 1;
  return [h, s, v];
}

/**
 * Convert normalized RGB `[0, 1]` to HSV (Hue, Saturation, Value),
 * matching Mathcad `rgb_to_hsv` and Python `colorsys.rgb_to_hsv`.
 *
 * @param input - A single `[r, g, b]` triplet in `[0, 1]`.
 * @returns The converted `[h, s, v]` triplet in `[0, 1]`.
 * @throws TypeError if `input` is not a numeric triplet or 3-channel image.
 * @throws RangeError if values are non-finite or channel count is not 3.
 *
 * @example
 * ```ts
 * rgbToHsv([0.2, 0.5, 0.8]); // [0.5833333333333334, 0.75, 0.8]
 * ```
 */
export function rgbToHsv(input: readonly [number, number, number]): [number, number, number];
/**
 * Convert a 3-channel RGB image (`rows x cols x 3`) to HSV.
 *
 * @param input - Input 3-channel RGB image.
 * @returns The converted 3-channel HSV image.
 */
export function rgbToHsv(input: ImgP3Image3D): ImgP3MutImage3D;
export function rgbToHsv(
  input: readonly [number, number, number] | ImgP3Image3D
): [number, number, number] | ImgP3MutImage3D {
  return imgP3MapColor3(input, imgP3RgbToHsvPixel, 'input');
}

// ITU-R BT.601 luma weights: Kr = 0.299, Kg = 0.587, Kb = 0.114.
const BT601_KR = 0.299;
const BT601_KG = 0.587;
const BT601_KB = 0.114;

/**
 * Convert RGB to ITU-R BT.601 YCbCr (`Kr = 0.299`, `Kg = 0.587`, `Kb = 0.114`),
 * matching Mathcad `rgb_to_ycbcr`.
 *
 * In default `'unit'` range, RGB and YCbCr lie in `[0, 1]` with `Cb`/`Cr`
 * centered at `0.5`. Set `options.range = '8bit'` for studio-swing 8-bit
 * ITU-R BT.601 (`Y in [16, 235]`, `Cb/Cr in [16, 240]`, RGB in `[0, 255]`).
 *
 * @param input - A single `[r, g, b]` triplet.
 * @param options - Optional `{ range: 'unit' | '8bit' }`.
 * @returns The converted `[y, cb, cr]` triplet.
 * @throws TypeError if `input` has an invalid type.
 * @throws RangeError if `range` is invalid or channel count is not 3.
 *
 * @example
 * ```ts
 * rgbToYcbcr([0.2, 0.5, 0.8]);
 * ```
 */
export function rgbToYcbcr(
  input: readonly [number, number, number],
  options?: ImgP3YcbcrOptions
): [number, number, number];
/**
 * Convert a 3-channel RGB image (`rows x cols x 3`) to ITU-R BT.601 YCbCr.
 *
 * @param input - Input 3-channel RGB image.
 * @param options - Optional `{ range: 'unit' | '8bit' }`.
 * @returns The converted 3-channel YCbCr image.
 */
export function rgbToYcbcr(input: ImgP3Image3D, options?: ImgP3YcbcrOptions): ImgP3MutImage3D;
export function rgbToYcbcr(
  input: readonly [number, number, number] | ImgP3Image3D,
  options: ImgP3YcbcrOptions = {}
): [number, number, number] | ImgP3MutImage3D {
  const range = options.range ?? 'unit';
  if (range !== 'unit' && range !== '8bit') {
    throw new RangeError("range must be 'unit' or '8bit'");
  }
  const convert =
    range === 'unit'
      ? (r: number, g: number, b: number): [number, number, number] => {
          const y = BT601_KR * r + BT601_KG * g + BT601_KB * b;
          const cb = (b - y) / (2 * (1 - BT601_KB)) + 0.5;
          const cr = (r - y) / (2 * (1 - BT601_KR)) + 0.5;
          return [y, cb, cr];
        }
      : (r: number, g: number, b: number): [number, number, number] => {
          const rn = r / 255;
          const gn = g / 255;
          const bn = b / 255;
          const y0 = BT601_KR * rn + BT601_KG * gn + BT601_KB * bn;
          const cb0 = (bn - y0) / (2 * (1 - BT601_KB));
          const cr0 = (rn - y0) / (2 * (1 - BT601_KR));
          return [16 + 219 * y0, 128 + 224 * cb0, 128 + 224 * cr0];
        };
  return imgP3MapColor3(input, convert, 'input');
}

/**
 * Convert ITU-R BT.601 YCbCr (`Kr = 0.299`, `Kg = 0.587`, `Kb = 0.114`) back
 * to RGB, matching Mathcad `ycbcr_to_rgb`.
 *
 * Exact algebraic inverse of {@link rgbToYcbcr} in both `'unit'` and `'8bit'`
 * modes.
 *
 * @param input - A single `[y, cb, cr]` triplet.
 * @param options - Optional `{ range: 'unit' | '8bit', clamp?: boolean }`.
 * @returns The converted `[r, g, b]` triplet.
 * @throws TypeError if `input` has an invalid type.
 * @throws RangeError if `range` is invalid or channel count is not 3.
 *
 * @example
 * ```ts
 * ycbcrToRgb(rgbToYcbcr([0.2, 0.5, 0.8])); // [0.2, 0.5, 0.8]
 * ```
 */
export function ycbcrToRgb(
  input: readonly [number, number, number],
  options?: ImgP3YcbcrOptions
): [number, number, number];
/**
 * Convert a 3-channel ITU-R BT.601 YCbCr image (`rows x cols x 3`) back to RGB.
 *
 * @param input - Input 3-channel YCbCr image.
 * @param options - Optional `{ range: 'unit' | '8bit', clamp?: boolean }`.
 * @returns The converted 3-channel RGB image.
 */
export function ycbcrToRgb(input: ImgP3Image3D, options?: ImgP3YcbcrOptions): ImgP3MutImage3D;
export function ycbcrToRgb(
  input: readonly [number, number, number] | ImgP3Image3D,
  options: ImgP3YcbcrOptions = {}
): [number, number, number] | ImgP3MutImage3D {
  const range = options.range ?? 'unit';
  if (range !== 'unit' && range !== '8bit') {
    throw new RangeError("range must be 'unit' or '8bit'");
  }
  const doClamp = options.clamp ?? false;
  const maxBound = range === 'unit' ? 1 : 255;
  const clampVal = (v: number): number => (doClamp ? Math.max(0, Math.min(maxBound, v)) : v);

  const convert =
    range === 'unit'
      ? (y: number, cb: number, cr: number): [number, number, number] => {
          const cbd = cb - 0.5;
          const crd = cr - 0.5;
          const r = y + 2 * (1 - BT601_KR) * crd;
          const b = y + 2 * (1 - BT601_KB) * cbd;
          const g = (y - BT601_KR * r - BT601_KB * b) / BT601_KG;
          return [clampVal(r), clampVal(g), clampVal(b)];
        }
      : (y: number, cb: number, cr: number): [number, number, number] => {
          const y0 = (y - 16) / 219;
          const cbd = (cb - 128) / 224;
          const crd = (cr - 128) / 224;
          const rn = y0 + 2 * (1 - BT601_KR) * crd;
          const bn = y0 + 2 * (1 - BT601_KB) * cbd;
          const gn = (y0 - BT601_KR * rn - BT601_KB * bn) / BT601_KG;
          return [clampVal(rn * 255), clampVal(gn * 255), clampVal(bn * 255)];
        };
  return imgP3MapColor3(input, convert, 'input');
}

function imgP3RgbToYiqPixel(r: number, g: number, b: number): [number, number, number] {
  const y = 0.3 * r + 0.59 * g + 0.11 * b;
  const i = 0.74 * (r - y) - 0.27 * (b - y);
  const q = 0.48 * (r - y) + 0.41 * (b - y);
  return [y, i, q];
}

/**
 * Convert normalized RGB `[0, 1]` to NTSC YIQ, matching Mathcad `rgb_to_yiq`
 * and Python `colorsys.rgb_to_yiq`.
 *
 * Uses exact `colorsys` constants:
 * `Y = 0.30 R + 0.59 G + 0.11 B`,
 * `I = 0.74 (R - Y) - 0.27 (B - Y)`,
 * `Q = 0.48 (R - Y) + 0.41 (B - Y)`.
 *
 * @param input - A single `[r, g, b]` triplet in `[0, 1]`.
 * @returns The converted `[y, i, q]` triplet.
 * @throws TypeError if `input` has an invalid type.
 * @throws RangeError if values are non-finite or channel count is not 3.
 *
 * @example
 * ```ts
 * rgbToYiq([0.2, 0.5, 0.8]); // [0.443, -0.27621, 0.02973]
 * ```
 */
export function rgbToYiq(input: readonly [number, number, number]): [number, number, number];
/**
 * Convert a 3-channel RGB image (`rows x cols x 3`) to NTSC YIQ.
 *
 * @param input - Input 3-channel RGB image.
 * @returns The converted 3-channel YIQ image.
 */
export function rgbToYiq(input: ImgP3Image3D): ImgP3MutImage3D;
export function rgbToYiq(
  input: readonly [number, number, number] | ImgP3Image3D
): [number, number, number] | ImgP3MutImage3D {
  return imgP3MapColor3(input, imgP3RgbToYiqPixel, 'input');
}

/**
 * Convert NTSC YIQ back to normalized RGB `[0, 1]`, matching Mathcad
 * `yiq_to_rgb` and Python `colorsys.yiq_to_rgb`.
 *
 * @param input - A single `[y, i, q]` triplet.
 * @param options - Optional `{ clamp?: boolean }` (defaults to `true`, clamping to `[0, 1]`).
 * @returns The converted `[r, g, b]` triplet.
 * @throws TypeError if `input` has an invalid type.
 * @throws RangeError if values are non-finite or channel count is not 3.
 *
 * @example
 * ```ts
 * yiqToRgb(rgbToYiq([0.2, 0.5, 0.8])); // [0.2, 0.5, 0.8]
 * ```
 */
export function yiqToRgb(
  input: readonly [number, number, number],
  options?: ImgP3YiqToRgbOptions
): [number, number, number];
/**
 * Convert a 3-channel NTSC YIQ image (`rows x cols x 3`) back to RGB.
 *
 * @param input - Input 3-channel YIQ image.
 * @param options - Optional `{ clamp?: boolean }` (default `true`).
 * @returns The converted 3-channel RGB image.
 */
export function yiqToRgb(input: ImgP3Image3D, options?: ImgP3YiqToRgbOptions): ImgP3MutImage3D;
export function yiqToRgb(
  input: readonly [number, number, number] | ImgP3Image3D,
  options: ImgP3YiqToRgbOptions = {}
): [number, number, number] | ImgP3MutImage3D {
  const doClamp = options.clamp ?? true;
  const clamp01 = (v: number): number => (doClamp ? Math.max(0, Math.min(1, v)) : v);
  const convert = (y: number, i: number, q: number): [number, number, number] => {
    const r = y + 0.9468822170900693 * i + 0.6235565819861433 * q;
    const g = y - 0.27478764629897834 * i - 0.6356910791873801 * q;
    const b = y - 1.1085450346420322 * i + 1.7090069284064666 * q;
    return [clamp01(r), clamp01(g), clamp01(b)];
  };
  return imgP3MapColor3(input, convert, 'input');
}
