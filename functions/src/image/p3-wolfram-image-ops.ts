/**
 * Wolfram-compatible procedural image synthesis, seeded random image
 * generation, slicing, border trimming, geometric warping, storage-type
 * inspection, pixel/image value queries and replacements, masking, and
 * aspect-preserving thumbnail resizing (`#1673`).
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import {
  imgP3ApplyPerChannel,
  imgP3AssertBoundaryMode,
  imgP3AssertFiniteNumber,
  imgP3AssertImage2D,
  imgP3AssertImage3D,
  imgP3AssertPositiveInt,
  imgP3IsImage3D,
  imgP3Sample2D,
  imgP3SampleBilinear2D,
  type ImgP3BoundaryMode,
  type ImgP3Image,
  type ImgP3Image2D,
  type ImgP3Image3D,
  type ImgP3ImageTypeName,
  type ImgP3MutImage,
  type ImgP3MutImage2D,
  type ImgP3MutImage3D,
  type ImgP3RandomDist,
  type ImgP3SynthesizeKind,
} from './p3-core.js';

/** Options for `imageSynthesize`. */
export interface ImgP3SynthesizeOptions {
  /** Deterministic seed for `'noise'` and `'voronoi'` patterns (default `42`). */
  readonly seed?: number | string;
  /** Cell size in pixels for `'checkerboard'` or stripe period for `'stripes'` (default `8`). */
  readonly cellSize?: number;
  /** Frequency in cycles across image width for `'sine'` (default `2`). */
  readonly frequency?: number;
  /** Orientation angle in radians for `'gradient'`, `'stripes'`, or `'sine'` (default `0`). */
  readonly angle?: number;
  /** Standard deviation in pixels for `'gaussian'` (default `Math.min(rows, cols) / 6`). */
  readonly sigma?: number;
  /** Number of Voronoi seed sites for `'voronoi'` (default `12`). */
  readonly sites?: number;
  /** Number of output channels: `1` returns 2-D grayscale (default), `> 1` returns 3-D image. */
  readonly channels?: number;
}

/** Options for `randomImage`. */
export interface ImgP3RandomImageOptions {
  /** Deterministic PRNG seed (default `0`). */
  readonly seed?: number | string;
  /** Lower bound for `'uniform'` (default `0`). */
  readonly min?: number;
  /** Upper bound for `'uniform'` (default `1`). */
  readonly max?: number;
  /** Mean for `'normal'` (default `0`). */
  readonly mean?: number;
  /** Standard deviation for `'normal'` (default `1`). */
  readonly std?: number;
  /** Success probability for `'bernoulli'` in `[0, 1]` (default `0.5`). */
  readonly p?: number;
  /** Rate parameter `lambda > 0` for `'poisson'` (default `1`). */
  readonly lambda?: number;
  /** Rate parameter `rate > 0` for `'exponential'` (default `1`). */
  readonly rate?: number;
}

/** Slice specification for `imageTake`. */
export type ImgP3SliceSpec = number | readonly [number, number] | readonly [number, number, number];

/** Options for `imageTrim`. */
export interface ImgP3ImageTrimOptions {
  /** Explicit crop row range `[startRow, endRow]` (inclusive, 0-based). */
  readonly rows?: readonly [number, number];
  /** Explicit crop column range `[startCol, endCol]` (inclusive, 0-based). */
  readonly cols?: readonly [number, number];
  /** Tolerance for auto-trimming uniform borders (default `0`). */
  readonly tolerance?: number;
  /** Explicit border value/vector to trim (defaults to top-left corner pixel). */
  readonly background?: number | readonly number[];
}

/** Options for `imageTransformation`. */
export interface ImgP3ImageTransformOptions {
  /** Output dimensions `[outRows, outCols]` (defaults to input dimensions). */
  readonly outputSize?: readonly [number, number];
  /** Resampling interpolation: `'bilinear'` (default) or `'nearest'`. */
  readonly interpolation?: 'bilinear' | 'nearest';
  /** Boundary extension mode for out-of-bounds source coordinates (default `'constant'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
}

/** Options for `imageValue`. */
export interface ImgP3ImageValueOptions {
  /** Interpolation method: `'bilinear'` (default) or `'nearest'`. */
  readonly interpolation?: 'bilinear' | 'nearest';
  /** Boundary extension mode (default `'nearest'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
}

/** Position-value replacement rule for `replaceImageValue` and `replacePixelValue`. */
export interface ImgP3PixelReplacement {
  /** `[row, col]` coordinate to replace. */
  readonly position: readonly [number, number];
  /** New scalar intensity (2-D) or channel vector (3-D). */
  readonly value: number | readonly number[];
}

/** Options for `masking`. */
export interface ImgP3MaskingOptions {
  /** Background value or channel vector for masked-out pixels (default `0`). */
  readonly background?: number | readonly number[];
  /** If `true`, return a 3-D image with the mask attached as an alpha channel (default `false`). */
  readonly asAlpha?: boolean;
}

/** Options for `thumbnail`. */
export interface ImgP3ThumbnailOptions {
  /** Preserve original aspect ratio when fitting inside `maxSize` (default `true`). */
  readonly preserveAspectRatio?: boolean;
  /** Interpolation mode: `'bilinear'` (default) or `'nearest'`. */
  readonly interpolation?: 'bilinear' | 'nearest';
}

/**
 * Generate a deterministic procedural synthetic image (`'checkerboard'`,
 * `'stripes'`, `'gradient'`, `'radial'`, `'gaussian'`, `'sine'`, `'noise'`,
 * `'voronoi'`), matching Wolfram `ImageSynthesize`.
 *
 * @param kind - Pattern kind to synthesize.
 * @param rows - Output height in pixels (`>= 1`).
 * @param cols - Output width in pixels (`>= 1`).
 * @param options - Optional pattern parameters and deterministic `seed`.
 * @returns The synthesized 2-D grayscale image (or 3-D image when `options.channels > 1`).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `kind` is unsupported or dimensions/parameters are out of range.
 *
 * @example
 * ```ts
 * imageSynthesize('checkerboard', 4, 4, { cellSize: 2 });
 * ```
 */
export function imageSynthesize(
  kind: ImgP3SynthesizeKind,
  rows: number,
  cols: number,
  options: ImgP3SynthesizeOptions = {}
): ImgP3MutImage {
  const h = imgP3AssertPositiveInt(rows, 'rows');
  const w = imgP3AssertPositiveInt(cols, 'cols');
  const channels = imgP3AssertPositiveInt(options.channels ?? 1, 'channels');
  const cellSize = imgP3AssertPositiveInt(options.cellSize ?? 8, 'cellSize');
  const freq = imgP3AssertFiniteNumber(options.frequency ?? 2, 'frequency');
  const angle = imgP3AssertFiniteNumber(options.angle ?? 0, 'angle');
  const sigma = imgP3AssertFiniteNumber(options.sigma ?? Math.max(1, Math.min(h, w) / 6), 'sigma');
  if (sigma <= 0) {
    throw new RangeError('sigma must be positive');
  }
  const numSites = imgP3AssertPositiveInt(options.sites ?? 12, 'sites');
  const seed = options.seed ?? 42;

  const validKinds = new Set<string>([
    'checkerboard',
    'stripes',
    'gradient',
    'radial',
    'gaussian',
    'sine',
    'noise',
    'voronoi',
  ]);
  if (!validKinds.has(kind)) {
    throw new RangeError(`Unsupported synthesize kind: ${String(kind)}`);
  }

  const makePlane = (chIndex: number): ImgP3MutImage2D => {
    const rng = createSeededRng(
      typeof seed === 'string' ? `${seed}:${String(chIndex)}` : seed + chIndex * 7919
    );
    const sites: { r: number; c: number; val: number }[] = [];
    if (kind === 'voronoi') {
      for (let i = 0; i < numSites; i += 1) {
        sites.push({
          r: rng.next() * h,
          c: rng.next() * w,
          val: (i + 0.5) / numSites,
        });
      }
    }
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    const cr = (h - 1) / 2;
    const cc = (w - 1) / 2;
    const maxDist = Math.max(1, Math.hypot(cr, cc));

    const out = new Array<number[]>(h);
    for (let r = 0; r < h; r += 1) {
      const row = new Array<number>(w);
      for (let c = 0; c < w; c += 1) {
        switch (kind) {
          case 'checkerboard': {
            const br = Math.floor(r / cellSize);
            const bc = Math.floor(c / cellSize);
            row[c] = (br + bc) % 2 === 0 ? 1 : 0;
            break;
          }
          case 'stripes': {
            const proj = c * cosA + r * sinA;
            const phase = Math.floor(proj / cellSize);
            row[c] = ((phase % 2) + 2) % 2 === 0 ? 1 : 0;
            break;
          }
          case 'gradient': {
            const u = w > 1 ? c / (w - 1) : 0;
            const v = h > 1 ? r / (h - 1) : 0;
            const proj = (u - 0.5) * cosA + (v - 0.5) * sinA + 0.5;
            row[c] = Math.max(0, Math.min(1, proj));
            break;
          }
          case 'radial': {
            row[c] = Math.min(1, Math.hypot(r - cr, c - cc) / maxDist);
            break;
          }
          case 'gaussian': {
            const dr = r - cr;
            const dc = c - cc;
            row[c] = Math.exp((-0.5 * (dr * dr + dc * dc)) / (sigma * sigma));
            break;
          }
          case 'sine': {
            const u = w > 1 ? c / w : 0;
            const v = h > 1 ? r / h : 0;
            const phase = 2 * Math.PI * freq * (u * cosA + v * sinA);
            row[c] = 0.5 * (1 + Math.sin(phase));
            break;
          }
          case 'noise': {
            row[c] = rng.next();
            break;
          }
          case 'voronoi': {
            let bestD2 = Infinity;
            let bestV = 0;
            for (let i = 0; i < sites.length; i += 1) {
              const site = sites[i];
              if (!site) continue;
              const dr = r + 0.5 - site.r;
              const dc = c + 0.5 - site.c;
              const d2 = dr * dr + dc * dc;
              if (d2 < bestD2) {
                bestD2 = d2;
                bestV = site.val;
              }
            }
            row[c] = bestV;
            break;
          }
        }
      }
      out[r] = row;
    }
    return out;
  };

  if (channels === 1) {
    return makePlane(0);
  }
  const planes = Array.from({ length: channels }, (_, ch) => makePlane(ch));
  return Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) =>
      Array.from({ length: channels }, (_, ch) => planes[ch]?.[r]?.[c] ?? 0)
    )
  );
}

/**
 * Generate a seeded random 2-D grayscale or 3-D multi-channel image drawn from
 * `'uniform'`, `'normal'`, `'bernoulli'`, `'poisson'`, or `'exponential'`
 * distributions using Mulberry32 (`createSeededRng`), matching Wolfram
 * `RandomImage`.
 *
 * @param distribution - Distribution family name.
 * @param size - Square size `n`, `[rows, cols]` (2-D), or `[rows, cols, channels]` (3-D).
 * @param options - Optional distribution parameters and deterministic `seed` (default `0`).
 * @returns The generated 2-D or 3-D random image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `size` or distribution parameters are invalid.
 *
 * @example
 * ```ts
 * randomImage('uniform', [4, 4], { seed: 42 });
 * ```
 */
export function randomImage(
  distribution: ImgP3RandomDist,
  size: number | readonly [number, number] | readonly [number, number, number],
  options: ImgP3RandomImageOptions = {}
): ImgP3MutImage {
  let rows: number;
  let cols: number;
  let channels = 0;
  if (typeof size === 'number') {
    rows = imgP3AssertPositiveInt(size, 'size');
    cols = rows;
  } else if (Array.isArray(size) && size.length === 2) {
    rows = imgP3AssertPositiveInt(size[0], 'size[0]');
    cols = imgP3AssertPositiveInt(size[1], 'size[1]');
  } else if (Array.isArray(size) && size.length === 3) {
    rows = imgP3AssertPositiveInt(size[0], 'size[0]');
    cols = imgP3AssertPositiveInt(size[1], 'size[1]');
    channels = imgP3AssertPositiveInt(size[2], 'size[2]');
  } else {
    throw new TypeError('size must be a positive integer, [rows, cols], or [rows, cols, channels]');
  }

  const rng = createSeededRng(options.seed ?? 0);
  const drawSample = (): number => {
    switch (distribution) {
      case 'uniform': {
        const lo = imgP3AssertFiniteNumber(options.min ?? 0, 'min');
        const hi = imgP3AssertFiniteNumber(options.max ?? 1, 'max');
        if (hi < lo) throw new RangeError('max must be >= min');
        return lo + (hi - lo) * rng.next();
      }
      case 'normal': {
        const mu = imgP3AssertFiniteNumber(options.mean ?? 0, 'mean');
        const sd = imgP3AssertFiniteNumber(options.std ?? 1, 'std');
        if (sd < 0) throw new RangeError('std must be non-negative');
        return mu + sd * rng.normal();
      }
      case 'bernoulli': {
        const p = imgP3AssertFiniteNumber(options.p ?? 0.5, 'p');
        if (p < 0 || p > 1) throw new RangeError('p must be in [0, 1]');
        return rng.next() < p ? 1 : 0;
      }
      case 'poisson': {
        const lam = imgP3AssertFiniteNumber(options.lambda ?? 1, 'lambda');
        if (lam <= 0) throw new RangeError('lambda must be positive');
        if (lam <= 30) {
          const limit = Math.exp(-lam);
          let k = 0;
          let prod = 1;
          do {
            k += 1;
            prod *= rng.next();
          } while (prod > limit);
          return k - 1;
        }
        return Math.max(0, Math.round(lam + Math.sqrt(lam) * rng.normal()));
      }
      case 'exponential': {
        const rate = imgP3AssertFiniteNumber(options.rate ?? 1, 'rate');
        if (rate <= 0) throw new RangeError('rate must be positive');
        const u = Math.max(Number.EPSILON, 1 - rng.next());
        return -Math.log(u) / rate;
      }
      default:
        throw new RangeError(`Unsupported distribution: ${String(distribution)}`);
    }
  };

  // Validate distribution parameters upfront even for 1x1 images.
  if (channels === 0) {
    return Array.from({ length: rows }, () => Array.from({ length: cols }, () => drawSample()));
  }
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => Array.from({ length: channels }, () => drawSample()))
  );
}

/** Resolve a 0-based slice specification into index array. */
function imgP3ResolveSlice(spec: ImgP3SliceSpec, length: number, name: string): number[] {
  if (typeof spec === 'number') {
    if (!Number.isInteger(spec)) {
      throw new TypeError(`${name} must be an integer or slice tuple`);
    }
    if (spec === 0) {
      throw new RangeError(`${name} cannot be 0`);
    }
    if (spec > 0) {
      const count = Math.min(length, spec);
      return Array.from({ length: count }, (_, i) => i);
    }
    const count = Math.min(length, -spec);
    const start = length - count;
    return Array.from({ length: count }, (_, i) => start + i);
  }
  if (!Array.isArray(spec) || (spec.length !== 2 && spec.length !== 3)) {
    throw new TypeError(`${name} must be an integer, [start, end], or [start, end, step]`);
  }
  const rawStart = spec[0];
  const rawEnd = spec[1];
  const step = spec.length === 3 ? spec[2] : 1;
  if (!Number.isInteger(rawStart) || !Number.isInteger(rawEnd) || !Number.isInteger(step)) {
    throw new TypeError(`${name} tuple entries must be integers`);
  }
  if (step === 0) {
    throw new RangeError(`${name} step cannot be 0`);
  }
  const start = rawStart < 0 ? rawStart + length : rawStart;
  const end = rawEnd < 0 ? rawEnd + length : rawEnd;
  if (start < 0 || start >= length || end < 0 || end >= length) {
    throw new RangeError(
      `${name} bounds [${String(rawStart)}, ${String(rawEnd)}] are out of range for length ${String(length)}`
    );
  }
  const indices: number[] = [];
  if (step > 0) {
    for (let i = start; i <= end; i += step) {
      indices.push(i);
    }
  } else {
    for (let i = start; i >= end; i += step) {
      indices.push(i);
    }
  }
  if (indices.length === 0) {
    throw new RangeError(`${name} produced an empty slice`);
  }
  return indices;
}

/**
 * Extract a sub-image by row and optional column slice specifications (0-based),
 * matching Wolfram `ImageTake`.
 *
 * A positive integer `n` takes the first `n` rows/columns, a negative integer
 * `-n` takes the last `n`, and `[start, end]` or `[start, end, step]` takes an
 * inclusive slice (negative indices count from the end).
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param rowSpec - Row slice specification.
 * @param colSpec - Optional column slice specification (defaults to all columns).
 * @returns The extracted sub-image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if slice bounds are out of range or produce an empty result.
 *
 * @example
 * ```ts
 * imageTake([[1, 2, 3], [4, 5, 6], [7, 8, 9]], [0, 1], [1, 2]); // [[2, 3], [5, 6]]
 * ```
 */
export function imageTake(
  image: ImgP3Image2D,
  rowSpec: ImgP3SliceSpec,
  colSpec?: ImgP3SliceSpec
): ImgP3MutImage2D;
/**
 * Extract a sub-image from a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param rowSpec - Row slice specification.
 * @param colSpec - Optional column slice specification.
 * @returns The extracted 3-D sub-image.
 */
export function imageTake(
  image: ImgP3Image3D,
  rowSpec: ImgP3SliceSpec,
  colSpec?: ImgP3SliceSpec
): ImgP3MutImage3D;
export function imageTake(
  image: ImgP3Image,
  rowSpec: ImgP3SliceSpec,
  colSpec?: ImgP3SliceSpec
): ImgP3MutImage {
  if (imgP3IsImage3D(image)) {
    const { rows, cols, grid } = imgP3AssertImage3D(image, 'image');
    const rIdx = imgP3ResolveSlice(rowSpec, rows, 'rowSpec');
    const cIdx =
      colSpec !== undefined
        ? imgP3ResolveSlice(colSpec, cols, 'colSpec')
        : Array.from({ length: cols }, (_, i) => i);
    return rIdx.map((r) => cIdx.map((c) => [...(grid[r]?.[c] ?? [])]));
  }
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const rIdx = imgP3ResolveSlice(rowSpec, rows, 'rowSpec');
  const cIdx =
    colSpec !== undefined
      ? imgP3ResolveSlice(colSpec, cols, 'colSpec')
      : Array.from({ length: cols }, (_, i) => i);
  return rIdx.map((r) => cIdx.map((c) => grid[r]?.[c] ?? 0));
}

/**
 * Crop an image to an explicit bounding box or automatically trim uniform
 * border padding matching `background` within `tolerance`, matching Wolfram
 * `ImageTrim`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param options - Optional `{ rows, cols, tolerance = 0, background }`.
 * @returns The trimmed image (returns a deep copy if all pixels match border).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if explicit bounds or `tolerance` are invalid.
 *
 * @example
 * ```ts
 * imageTrim([[0, 0, 0], [0, 5, 0], [0, 0, 0]]); // [[5]]
 * ```
 */
export function imageTrim(image: ImgP3Image2D, options?: ImgP3ImageTrimOptions): ImgP3MutImage2D;
/**
 * Crop or auto-trim uniform borders of a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param options - Optional crop box or auto-trim tolerance/background.
 * @returns The trimmed 3-D image.
 */
export function imageTrim(image: ImgP3Image3D, options?: ImgP3ImageTrimOptions): ImgP3MutImage3D;
export function imageTrim(image: ImgP3Image, options: ImgP3ImageTrimOptions = {}): ImgP3MutImage {
  const tol = imgP3AssertFiniteNumber(options.tolerance ?? 0, 'tolerance');
  if (tol < 0) {
    throw new RangeError('tolerance must be non-negative');
  }

  if (options.rows !== undefined || options.cols !== undefined) {
    const is3d = imgP3IsImage3D(image);
    const dims = is3d ? imgP3AssertImage3D(image, 'image') : imgP3AssertImage2D(image, 'image');
    const rSpec: [number, number] = options.rows
      ? [options.rows[0], options.rows[1]]
      : [0, dims.rows - 1];
    const cSpec: [number, number] = options.cols
      ? [options.cols[0], options.cols[1]]
      : [0, dims.cols - 1];
    return is3d ? imageTake(image, rSpec, cSpec) : imageTake(image, rSpec, cSpec);
  }

  if (imgP3IsImage3D(image)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
    let bg: number[];
    if (options.background !== undefined) {
      if (typeof options.background === 'number') {
        bg = new Array<number>(channels).fill(
          imgP3AssertFiniteNumber(options.background, 'background')
        );
      } else if (Array.isArray(options.background) && options.background.length === channels) {
        bg = options.background.map((v, i) =>
          imgP3AssertFiniteNumber(v, `background[${String(i)}]`)
        );
      } else {
        throw new RangeError('background length must match image channels');
      }
    } else {
      bg = [...(grid[0]?.[0] ?? new Array<number>(channels).fill(0))];
    }
    const isBg = (r: number, c: number): boolean => {
      const pix = grid[r]?.[c] ?? [];
      for (let ch = 0; ch < channels; ch += 1) {
        if (Math.abs((pix[ch] ?? 0) - (bg[ch] ?? 0)) > tol) return false;
      }
      return true;
    };
    let rMin = rows;
    let rMax = -1;
    let cMin = cols;
    let cMax = -1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (!isBg(r, c)) {
          if (r < rMin) rMin = r;
          if (r > rMax) rMax = r;
          if (c < cMin) cMin = c;
          if (c > cMax) cMax = c;
        }
      }
    }
    if (rMax < rMin) {
      return grid;
    }
    return imageTake(grid, [rMin, rMax], [cMin, cMax]);
  }

  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  let bg: number;
  if (options.background !== undefined) {
    if (typeof options.background !== 'number') {
      throw new TypeError('background must be a number for a 2-D grayscale image');
    }
    bg = imgP3AssertFiniteNumber(options.background, 'background');
  } else {
    bg = grid[0]?.[0] ?? 0;
  }
  let rMin = rows;
  let rMax = -1;
  let cMin = cols;
  let cMax = -1;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (Math.abs((grid[r]?.[c] ?? 0) - bg) > tol) {
        if (r < rMin) rMin = r;
        if (r > rMax) rMax = r;
        if (c < cMin) cMin = c;
        if (c > cMax) cMax = c;
      }
    }
  }
  if (rMax < rMin) {
    return grid;
  }
  return imageTake(grid, [rMin, rMax], [cMin, cMax]);
}

/**
 * Geometrically warp an image using an inverse coordinate mapping
 * `transform([outRow, outCol]) -> [srcRow, srcCol]`, matching Wolfram
 * `ImageTransformation`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param transform - Coordinate map returning `[srcRow, srcCol]` for each output pixel `[r, c]`.
 * @param options - Optional `{ outputSize, interpolation = 'bilinear', mode = 'constant', cval = 0 }`.
 * @returns The geometrically transformed image.
 * @throws TypeError if `transform` is not a function or returns invalid coordinates.
 * @throws RangeError if `outputSize` or options are invalid.
 *
 * @example
 * ```ts
 * // Shift image down by 1 pixel
 * imageTransformation([[1, 2], [3, 4]], ([r, c]) => [r - 1, c]);
 * ```
 */
export function imageTransformation(
  image: ImgP3Image2D,
  transform: (coord: readonly [number, number]) => readonly [number, number],
  options?: ImgP3ImageTransformOptions
): ImgP3MutImage2D;
/**
 * Geometrically warp a 3-D multi-channel image channel-wise.
 *
 * @param image - Input 3-D multi-channel image.
 * @param transform - Inverse coordinate mapping `[outRow, outCol] -> [srcRow, srcCol]`.
 * @param options - Optional output dimensions, interpolation, and boundary mode.
 * @returns The transformed 3-D image.
 */
export function imageTransformation(
  image: ImgP3Image3D,
  transform: (coord: readonly [number, number]) => readonly [number, number],
  options?: ImgP3ImageTransformOptions
): ImgP3MutImage3D;
export function imageTransformation(
  image: ImgP3Image,
  transform: (coord: readonly [number, number]) => readonly [number, number],
  options: ImgP3ImageTransformOptions = {}
): ImgP3MutImage {
  if (typeof transform !== 'function') {
    throw new TypeError('transform must be a function');
  }
  const interp = options.interpolation ?? 'bilinear';
  if (interp !== 'bilinear' && interp !== 'nearest') {
    throw new RangeError("interpolation must be 'bilinear' or 'nearest'");
  }
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'constant');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const inR = plane.length;
      const inC = plane[0]?.length ?? 0;
      const outR =
        options.outputSize !== undefined
          ? imgP3AssertPositiveInt(options.outputSize[0], 'outputSize[0]')
          : inR;
      const outC =
        options.outputSize !== undefined
          ? imgP3AssertPositiveInt(options.outputSize[1], 'outputSize[1]')
          : inC;
      const out = new Array<number[]>(outR);
      for (let r = 0; r < outR; r += 1) {
        const outRow = new Array<number>(outC);
        for (let c = 0; c < outC; c += 1) {
          const mapped = transform([r, c]);
          if (!Array.isArray(mapped) || mapped.length !== 2) {
            throw new TypeError('transform must return a [srcRow, srcCol] coordinate pair');
          }
          const sr = imgP3AssertFiniteNumber(mapped[0], 'srcRow');
          const sc = imgP3AssertFiniteNumber(mapped[1], 'srcCol');
          outRow[c] =
            interp === 'nearest'
              ? imgP3Sample2D(plane, Math.round(sr), Math.round(sc), mode, cval)
              : imgP3SampleBilinear2D(plane, sr, sc, mode, cval);
        }
        out[r] = outRow;
      }
      return out;
    },
    'image'
  );
}

/**
 * Infer the canonical Wolfram storage type name (`'Bit'`, `'Byte'`, `'Bit16'`,
 * or `'Real'`) from an image's pixel values, matching Wolfram `ImageType`.
 *
 * - `'Bit'`: all pixels are integers in `{0, 1}`
 * - `'Byte'`: all pixels are integers in `[0, 255]`
 * - `'Bit16'`: all pixels are integers in `[0, 65535]`
 * - `'Real'`: floating-point values or integers outside `[0, 65535]`
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @returns The canonical type string (`'Bit'`, `'Byte'`, `'Bit16'`, or `'Real'`).
 * @throws TypeError if `image` is not a valid image array.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * imageType([[0, 1], [1, 0]]); // 'Bit'
 * imageType([[0, 128], [255, 64]]); // 'Byte'
 * imageType([[0.25, 0.75]]); // 'Real'
 * ```
 */
export function imageType(image: ImgP3Image): ImgP3ImageTypeName {
  let allBit = true;
  let allByte = true;
  let allBit16 = true;
  const inspect = (v: number): void => {
    if (!Number.isInteger(v) || v < 0) {
      allBit = false;
      allByte = false;
      allBit16 = false;
      return;
    }
    if (v > 1) allBit = false;
    if (v > 255) allByte = false;
    if (v > 65535) allBit16 = false;
  };

  if (imgP3IsImage3D(image)) {
    const { grid } = imgP3AssertImage3D(image, 'image');
    for (let r = 0; r < grid.length; r += 1) {
      const row = grid[r] ?? [];
      for (let c = 0; c < row.length; c += 1) {
        const pix = row[c] ?? [];
        for (let ch = 0; ch < pix.length; ch += 1) {
          inspect(pix[ch] ?? 0);
        }
      }
    }
  } else {
    const { grid } = imgP3AssertImage2D(image, 'image');
    for (let r = 0; r < grid.length; r += 1) {
      const row = grid[r] ?? [];
      for (let c = 0; c < row.length; c += 1) {
        inspect(row[c] ?? 0);
      }
    }
  }

  if (allBit) return 'Bit';
  if (allByte) return 'Byte';
  if (allBit16) return 'Bit16';
  return 'Real';
}

/**
 * Query the interpolated pixel value at continuous `[row, col]` coordinates,
 * matching Wolfram `ImageValue`.
 *
 * @param image - Input 2-D grayscale image.
 * @param pos - Continuous `[row, col]` position.
 * @param options - Optional `{ interpolation = 'bilinear', mode = 'nearest', cval = 0 }`.
 * @returns The interpolated scalar intensity at `pos`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `pos` is non-finite or options are invalid.
 *
 * @example
 * ```ts
 * imageValue([[0, 2], [4, 6]], [0.5, 0.5]); // 3
 * ```
 */
export function imageValue(
  image: ImgP3Image2D,
  pos: readonly [number, number],
  options?: ImgP3ImageValueOptions
): number;
/**
 * Query the interpolated channel vector of a 3-D multi-channel image at
 * continuous `[row, col]` coordinates.
 *
 * @param image - Input 3-D multi-channel image.
 * @param pos - Continuous `[row, col]` position.
 * @param options - Optional interpolation and boundary mode.
 * @returns The interpolated channel vector at `pos`.
 */
export function imageValue(
  image: ImgP3Image3D,
  pos: readonly [number, number],
  options?: ImgP3ImageValueOptions
): number[];
export function imageValue(
  image: ImgP3Image,
  pos: readonly [number, number],
  options: ImgP3ImageValueOptions = {}
): number | number[] {
  if (!Array.isArray(pos) || pos.length !== 2) {
    throw new TypeError('pos must be a [row, col] coordinate pair');
  }
  const r = imgP3AssertFiniteNumber(pos[0], 'pos[0]');
  const c = imgP3AssertFiniteNumber(pos[1], 'pos[1]');
  const interp = options.interpolation ?? 'bilinear';
  if (interp !== 'bilinear' && interp !== 'nearest') {
    throw new RangeError("interpolation must be 'bilinear' or 'nearest'");
  }
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'nearest');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');

  if (imgP3IsImage3D(image)) {
    const { channels, grid } = imgP3AssertImage3D(image, 'image');
    const out = new Array<number>(channels);
    for (let ch = 0; ch < channels; ch += 1) {
      const plane = grid.map((row) => row.map((pix) => pix[ch] ?? 0));
      out[ch] =
        interp === 'nearest'
          ? imgP3Sample2D(plane, Math.round(r), Math.round(c), mode, cval)
          : imgP3SampleBilinear2D(plane, r, c, mode, cval);
    }
    return out;
  }
  const { grid } = imgP3AssertImage2D(image, 'image');
  return interp === 'nearest'
    ? imgP3Sample2D(grid, Math.round(r), Math.round(c), mode, cval)
    : imgP3SampleBilinear2D(grid, r, c, mode, cval);
}

/**
 * Retrieve the exact pixel value at integer `[row, col]` coordinates (0-based,
 * supporting negative indices from the end), matching Wolfram `PixelValue`.
 *
 * @param image - Input 2-D grayscale image.
 * @param row - Integer row index.
 * @param col - Integer column index.
 * @returns The scalar pixel intensity at `[row, col]`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `[row, col]` is out of bounds.
 *
 * @example
 * ```ts
 * pixelValue([[10, 20], [30, 40]], 1, 0); // 30
 * ```
 */
export function pixelValue(image: ImgP3Image2D, row: number, col: number): number;
/**
 * Retrieve the exact channel vector at integer `[row, col]` in a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param row - Integer row index.
 * @param col - Integer column index.
 * @returns A copy of the channel vector at `[row, col]`.
 */
export function pixelValue(image: ImgP3Image3D, row: number, col: number): number[];
export function pixelValue(image: ImgP3Image, row: number, col: number): number | number[] {
  if (typeof row !== 'number' || !Number.isInteger(row)) {
    throw new TypeError('row must be an integer');
  }
  if (typeof col !== 'number' || !Number.isInteger(col)) {
    throw new TypeError('col must be an integer');
  }
  if (imgP3IsImage3D(image)) {
    const { rows, cols, grid } = imgP3AssertImage3D(image, 'image');
    const rr = row < 0 ? row + rows : row;
    const cc = col < 0 ? col + cols : col;
    if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
      throw new RangeError(`Pixel coordinate [${String(row)}, ${String(col)}] out of bounds`);
    }
    return [...(grid[rr]?.[cc] ?? [])];
  }
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const rr = row < 0 ? row + rows : row;
  const cc = col < 0 ? col + cols : col;
  if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
    throw new RangeError(`Pixel coordinate [${String(row)}, ${String(col)}] out of bounds`);
  }
  return grid[rr]?.[cc] ?? 0;
}

function imgP3FindPositions(
  image: ImgP3Image,
  target: number | readonly number[] | ((value: number | number[]) => boolean),
  tolerance: number
): [number, number][] {
  const tol = imgP3AssertFiniteNumber(tolerance, 'tolerance');
  if (tol < 0) {
    throw new RangeError('tolerance must be non-negative');
  }
  const positions: [number, number][] = [];

  if (imgP3IsImage3D(image)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
    const targetVec =
      typeof target === 'function'
        ? null
        : typeof target === 'number'
          ? new Array<number>(channels).fill(imgP3AssertFiniteNumber(target, 'target'))
          : Array.isArray(target) && target.length === channels
            ? target.map((v, i) => imgP3AssertFiniteNumber(v, `target[${String(i)}]`))
            : null;
    if (typeof target !== 'function' && targetVec === null) {
      throw new RangeError('target length must match image channel count');
    }
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const pix = grid[r]?.[c] ?? [];
        if (typeof target === 'function') {
          if (target([...pix])) positions.push([r, c]);
        } else if (targetVec !== null) {
          let dist2 = 0;
          for (let ch = 0; ch < channels; ch += 1) {
            const d = (pix[ch] ?? 0) - (targetVec[ch] ?? 0);
            dist2 += d * d;
          }
          if (Math.sqrt(dist2) <= tol) positions.push([r, c]);
        }
      }
    }
    return positions;
  }

  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const targetNum = typeof target === 'function' ? 0 : imgP3AssertFiniteNumber(target, 'target');
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v = grid[r]?.[c] ?? 0;
      if (typeof target === 'function') {
        if (target(v)) positions.push([r, c]);
      } else if (Math.abs(v - targetNum) <= tol) {
        positions.push([r, c]);
      }
    }
  }
  return positions;
}

/**
 * Find all `[row, col]` coordinates in an image whose pixel value matches
 * `target` within Euclidean `tolerance` (or satisfies a predicate), matching
 * Wolfram `ImageValuePositions`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param target - Target intensity, channel vector, or predicate function.
 * @param tolerance - Non-negative Euclidean matching tolerance (default `0`).
 * @returns An array of matching `[row, col]` coordinates in row-major order.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `tolerance < 0` or channel count mismatches.
 *
 * @example
 * ```ts
 * imageValuePositions([[0, 1], [1, 0]], 1); // [[0, 1], [1, 0]]
 * ```
 */
export function imageValuePositions(
  image: ImgP3Image,
  target: number | readonly number[] | ((value: number | number[]) => boolean),
  tolerance = 0
): [number, number][] {
  return imgP3FindPositions(image, target, tolerance);
}

/**
 * Find all integer `[row, col]` pixel coordinates whose value matches `target`
 * within `tolerance` (or satisfies a predicate), matching Wolfram
 * `PixelValuePositions`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param target - Target intensity, channel vector, or predicate function.
 * @param tolerance - Non-negative matching tolerance (default `0`).
 * @returns An array of matching integer `[row, col]` coordinates in row-major order.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `tolerance < 0` or channel count mismatches.
 *
 * @example
 * ```ts
 * pixelValuePositions([[5, 2], [2, 5]], 5); // [[0, 0], [1, 1]]
 * ```
 */
export function pixelValuePositions(
  image: ImgP3Image,
  target: number | readonly number[] | ((value: number | number[]) => boolean),
  tolerance = 0
): [number, number][] {
  return imgP3FindPositions(image, target, tolerance);
}

function imgP3ApplyReplacements(
  image: ImgP3Image,
  rules: readonly ImgP3PixelReplacement[],
  roundCoords: boolean
): ImgP3MutImage {
  if (imgP3IsImage3D(image)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (!rule || !Array.isArray(rule.position) || rule.position.length !== 2) {
        throw new TypeError('Each replacement rule must have a [row, col] position');
      }
      const rawR = imgP3AssertFiniteNumber(rule.position[0], 'position[0]');
      const rawC = imgP3AssertFiniteNumber(rule.position[1], 'position[1]');
      if (!roundCoords && (!Number.isInteger(rawR) || !Number.isInteger(rawC))) {
        throw new TypeError('Pixel replacement coordinates must be integers');
      }
      const r0 = roundCoords ? Math.round(rawR) : rawR;
      const c0 = roundCoords ? Math.round(rawC) : rawC;
      const rr = r0 < 0 ? r0 + rows : r0;
      const cc = c0 < 0 ? c0 + cols : c0;
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
        throw new RangeError(
          `Replacement coordinate [${String(rawR)}, ${String(rawC)}] out of bounds`
        );
      }
      let nextPix: number[];
      if (typeof rule.value === 'number') {
        nextPix = new Array<number>(channels).fill(imgP3AssertFiniteNumber(rule.value, 'value'));
      } else if (Array.isArray(rule.value) && rule.value.length === channels) {
        nextPix = rule.value.map((v, k) => imgP3AssertFiniteNumber(v, `value[${String(k)}]`));
      } else {
        throw new RangeError('Replacement channel vector length must match image channels');
      }
      const row = grid[rr];
      if (row) row[cc] = nextPix;
    }
    return grid;
  }

  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  for (let i = 0; i < rules.length; i += 1) {
    const rule = rules[i];
    if (!rule || !Array.isArray(rule.position) || rule.position.length !== 2) {
      throw new TypeError('Each replacement rule must have a [row, col] position');
    }
    const rawR = imgP3AssertFiniteNumber(rule.position[0], 'position[0]');
    const rawC = imgP3AssertFiniteNumber(rule.position[1], 'position[1]');
    if (!roundCoords && (!Number.isInteger(rawR) || !Number.isInteger(rawC))) {
      throw new TypeError('Pixel replacement coordinates must be integers');
    }
    const r0 = roundCoords ? Math.round(rawR) : rawR;
    const c0 = roundCoords ? Math.round(rawC) : rawC;
    const rr = r0 < 0 ? r0 + rows : r0;
    const cc = c0 < 0 ? c0 + cols : c0;
    if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) {
      throw new RangeError(
        `Replacement coordinate [${String(rawR)}, ${String(rawC)}] out of bounds`
      );
    }
    const val = imgP3AssertFiniteNumber(rule.value, 'value');
    const row = grid[rr];
    if (row) row[cc] = val;
  }
  return grid;
}

/**
 * Return a copy of `image` with pixel values replaced at specified
 * `[row, col]` coordinates (rounded to nearest pixel), matching Wolfram
 * `ReplaceImageValue`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param rules - Array of `{ position: [row, col], value }` replacement rules.
 * @returns A new image with the specified values replaced.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if any coordinate is out of bounds or channel count mismatches.
 *
 * @example
 * ```ts
 * replaceImageValue([[1, 2], [3, 4]], [{ position: [0, 1], value: 9 }]); // [[1, 9], [3, 4]]
 * ```
 */
export function replaceImageValue(
  image: ImgP3Image2D,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage2D;
/**
 * Return a copy of a 3-D image with values replaced at specified positions.
 *
 * @param image - Input 3-D multi-channel image.
 * @param rules - Array of `{ position: [row, col], value }` replacement rules.
 * @returns A new 3-D image with replaced values.
 */
export function replaceImageValue(
  image: ImgP3Image3D,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage3D;
export function replaceImageValue(
  image: ImgP3Image,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage {
  if (!Array.isArray(rules)) {
    throw new TypeError('rules must be an array of replacement rules');
  }
  return imgP3ApplyReplacements(image, rules, true);
}

/**
 * Return a copy of `image` with pixels replaced at exact integer `[row, col]`
 * coordinates, matching Wolfram `ReplacePixelValue`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param rules - Array of `{ position: [row, col], value }` integer-coordinate replacement rules.
 * @returns A new image with the specified pixels replaced.
 * @throws TypeError if coordinates are non-integers or inputs have invalid types.
 * @throws RangeError if any coordinate is out of bounds or channel count mismatches.
 *
 * @example
 * ```ts
 * replacePixelValue([[1, 2], [3, 4]], [{ position: [1, 0], value: 7 }]); // [[1, 2], [7, 4]]
 * ```
 */
export function replacePixelValue(
  image: ImgP3Image2D,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage2D;
/**
 * Return a copy of a 3-D image with pixels replaced at exact integer coordinates.
 *
 * @param image - Input 3-D multi-channel image.
 * @param rules - Array of `{ position: [row, col], value }` integer-coordinate replacement rules.
 * @returns A new 3-D image with replaced pixels.
 */
export function replacePixelValue(
  image: ImgP3Image3D,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage3D;
export function replacePixelValue(
  image: ImgP3Image,
  rules: readonly ImgP3PixelReplacement[]
): ImgP3MutImage {
  if (!Array.isArray(rules)) {
    throw new TypeError('rules must be an array of replacement rules');
  }
  return imgP3ApplyReplacements(image, rules, false);
}

/**
 * Apply a binary or soft `[0, 1]` mask to an image (compositing masked-out
 * areas over `background`, or attaching the mask as an alpha channel when
 * `options.asAlpha = true`), matching Wolfram `Masking`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param maskMatrix - 2-D mask with identical height and width (`0` = masked out, `1` = kept; fractional values blend).
 * @param options - Optional `{ background = 0, asAlpha = false }`.
 * @returns The masked image (or 3-D image with alpha when `asAlpha: true`).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `maskMatrix` dimensions mismatch `image`.
 *
 * @example
 * ```ts
 * masking([[10, 20], [30, 40]], [[1, 0], [0.5, 1]], { background: 0 });
 * ```
 */
export function masking(
  image: ImgP3Image,
  maskMatrix: ImgP3Image2D,
  options: ImgP3MaskingOptions = {}
): ImgP3MutImage {
  const m = imgP3AssertImage2D(maskMatrix, 'maskMatrix');
  const asAlpha = options.asAlpha ?? false;

  if (imgP3IsImage3D(image)) {
    const { rows, cols, channels, grid } = imgP3AssertImage3D(image, 'image');
    if (rows !== m.rows || cols !== m.cols) {
      throw new RangeError('maskMatrix dimensions must match image dimensions');
    }
    if (asAlpha) {
      return Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => {
          const pix = grid[r]?.[c] ?? [];
          const a = Math.max(0, Math.min(1, m.grid[r]?.[c] ?? 0));
          return [...pix, a];
        })
      );
    }
    let bgVec: number[];
    const bgOpt = options.background ?? 0;
    if (typeof bgOpt === 'number') {
      bgVec = new Array<number>(channels).fill(imgP3AssertFiniteNumber(bgOpt, 'background'));
    } else if (Array.isArray(bgOpt) && bgOpt.length === channels) {
      bgVec = bgOpt.map((v, i) => imgP3AssertFiniteNumber(v, `background[${String(i)}]`));
    } else {
      throw new RangeError('background length must match image channel count');
    }
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => {
        const pix = grid[r]?.[c] ?? [];
        const w = Math.max(0, Math.min(1, m.grid[r]?.[c] ?? 0));
        return pix.map((v, ch) => w * v + (1 - w) * (bgVec[ch] ?? 0));
      })
    );
  }

  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  if (rows !== m.rows || cols !== m.cols) {
    throw new RangeError('maskMatrix dimensions must match image dimensions');
  }
  if (asAlpha) {
    return Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => [
        grid[r]?.[c] ?? 0,
        Math.max(0, Math.min(1, m.grid[r]?.[c] ?? 0)),
      ])
    );
  }
  const bgOpt = options.background ?? 0;
  if (typeof bgOpt !== 'number') {
    throw new TypeError('background must be a number for a 2-D grayscale image');
  }
  const bg = imgP3AssertFiniteNumber(bgOpt, 'background');
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      const w = Math.max(0, Math.min(1, m.grid[r]?.[c] ?? 0));
      return w * (grid[r]?.[c] ?? 0) + (1 - w) * bg;
    })
  );
}

/**
 * Generate a resized thumbnail fitting within `maxSize` (default `128`),
 * preserving aspect ratio by default with bilinear resampling, matching
 * Wolfram `Thumbnail`.
 *
 * @param image - Input 2-D grayscale or 3-D multi-channel image.
 * @param maxSize - Maximum dimension scalar or `[maxRows, maxCols]` pair (default `128`).
 * @param options - Optional `{ preserveAspectRatio = true, interpolation = 'bilinear' }`.
 * @returns The resized thumbnail image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `maxSize < 1` or `interpolation` is invalid.
 *
 * @example
 * ```ts
 * thumbnail([[0, 1, 2, 3], [4, 5, 6, 7], [8, 9, 10, 11], [12, 13, 14, 15]], 2);
 * ```
 */
export function thumbnail(
  image: ImgP3Image2D,
  maxSize?: number | readonly [number, number],
  options?: ImgP3ThumbnailOptions
): ImgP3MutImage2D;
/**
 * Generate a resized thumbnail of a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param maxSize - Maximum dimension scalar or `[maxRows, maxCols]` pair (default `128`).
 * @param options - Optional aspect ratio and interpolation controls.
 * @returns The resized 3-D thumbnail image.
 */
export function thumbnail(
  image: ImgP3Image3D,
  maxSize?: number | readonly [number, number],
  options?: ImgP3ThumbnailOptions
): ImgP3MutImage3D;
export function thumbnail(
  image: ImgP3Image,
  maxSize: number | readonly [number, number] = 128,
  options: ImgP3ThumbnailOptions = {}
): ImgP3MutImage {
  let maxR: number;
  let maxC: number;
  if (typeof maxSize === 'number') {
    maxR = imgP3AssertPositiveInt(maxSize, 'maxSize');
    maxC = maxR;
  } else if (Array.isArray(maxSize) && maxSize.length === 2) {
    maxR = imgP3AssertPositiveInt(maxSize[0], 'maxSize[0]');
    maxC = imgP3AssertPositiveInt(maxSize[1], 'maxSize[1]');
  } else {
    throw new TypeError('maxSize must be a positive integer or [maxRows, maxCols] pair');
  }
  const preserveAspect = options.preserveAspectRatio ?? true;
  const interp = options.interpolation ?? 'bilinear';
  if (interp !== 'bilinear' && interp !== 'nearest') {
    throw new RangeError("interpolation must be 'bilinear' or 'nearest'");
  }

  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const inR = plane.length;
      const inC = plane[0]?.length ?? 0;
      let outR: number;
      let outC: number;
      if (preserveAspect) {
        const scale = Math.min(maxR / inR, maxC / inC);
        outR = Math.max(1, Math.round(inR * scale));
        outC = Math.max(1, Math.round(inC * scale));
      } else {
        outR = maxR;
        outC = maxC;
      }

      const out = new Array<number[]>(outR);
      const scaleR = inR / outR;
      const scaleC = inC / outC;
      for (let r = 0; r < outR; r += 1) {
        const outRow = new Array<number>(outC);
        // Pixel-center mapping: (r + 0.5) * (inR / outR) - 0.5
        const sr = (r + 0.5) * scaleR - 0.5;
        for (let c = 0; c < outC; c += 1) {
          const sc = (c + 0.5) * scaleC - 0.5;
          outRow[c] =
            interp === 'nearest'
              ? imgP3Sample2D(plane, Math.round(sr), Math.round(sc), 'nearest', 0)
              : imgP3SampleBilinear2D(plane, sr, sc, 'nearest', 0);
        }
        out[r] = outRow;
      }
      return out;
    },
    'image'
  );
}
