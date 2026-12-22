/**
 * Wolfram-compatible mathematical morphology, hysteresis binarization,
 * connected-component labeling & selection, Euler number, perimeter, branch
 * points, cellular morphological transforms, Zhang–Suen thinning, skeleton
 * transform, and branch pruning (`#1673`).
 */

import {
  imgP3ApplyPerChannel,
  imgP3AssertBoundaryMode,
  imgP3AssertFiniteNumber,
  imgP3AssertImage2D,
  imgP3AssertNonNegativeInt,
  imgP3AssertPositiveInt,
  imgP3EuclideanDistance2D,
  imgP3GrayMorph2D,
  imgP3Label2D,
  imgP3OtsuThreshold,
  imgP3Sample2D,
  imgP3ToGray2D,
  type ImgP3BoundaryMode,
  type ImgP3ComponentInfo,
  type ImgP3Image,
  type ImgP3Image2D,
  type ImgP3Image3D,
  type ImgP3MutImage,
  type ImgP3MutImage2D,
  type ImgP3MutImage3D,
} from './p3-core.js';

/** Options for `opening` and `topHatTransform`. */
export interface ImgP3MorphOptions {
  /** Boundary extension mode (default `'reflect'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
}

/** Options for `morphologicalBinarize`. */
export interface ImgP3MorphBinarizeOptions {
  /** Neighbor connectivity for hysteresis growth: `8` (default) or `4`. */
  readonly connectivity?: 4 | 8;
}

/** Options for `morphologicalComponents`. */
export interface ImgP3MorphComponentsOptions {
  /** Neighbor connectivity: `8` (default) or `4`. */
  readonly connectivity?: 4 | 8;
  /** Optional binarization threshold (values `> threshold` are foreground). */
  readonly threshold?: number;
  /** Grouping mode: `'binary'` (default, non-zero foreground) or `'equal'` (group equal non-zero intensities). */
  readonly method?: 'binary' | 'equal';
}

/** Declarative selection filter for `selectComponents`. */
export interface ImgP3SelectComponentsSpec {
  /** Property to evaluate (default `'area'`). */
  readonly property?: 'area' | 'perimeter' | 'meanIntensity';
  /** Minimum inclusive property value. */
  readonly min?: number;
  /** Maximum inclusive property value. */
  readonly max?: number;
  /** Keep only the top `largest` components ordered by `property` descending. */
  readonly largest?: number;
  /** Keep only the bottom `smallest` components ordered by `property` ascending. */
  readonly smallest?: number;
}

/** Options for `selectComponents`. */
export interface ImgP3SelectComponentsOptions {
  /** Optional intensity image used to compute `meanIntensity`. */
  readonly intensityImage?: ImgP3Image2D;
  /** Connectivity if input needs connected-component labeling (default `8`). */
  readonly connectivity?: 4 | 8;
  /** If `true`, treat input as binary mask and run `morphologicalComponents` first (default `false`). */
  readonly relabel?: boolean;
}

/** Options for `morphologicalEulerNumber` and `morphologicalPerimeter`. */
export interface ImgP3TopologyOptions {
  /** Pixel connectivity: `8` (default for Euler) or `4` (default for internal perimeter). */
  readonly connectivity?: 4 | 8;
}

/** Options for `morphologicalTransform`. */
export interface ImgP3MorphTransformOptions {
  /** Boundary extension mode for 3x3 neighborhood lookup (default `'constant'`). */
  readonly mode?: ImgP3BoundaryMode;
  /** Fill value when `mode === 'constant'` (default `0`). */
  readonly cval?: number;
  /** Safety cap when `iterations === Infinity` (default `1000`). */
  readonly maxIterations?: number;
}

/** Options for `skeletonTransform`. */
export interface ImgP3SkeletonOptions {
  /** Skeleton extraction mode: `'thinning'` (default, 1-px topology-preserving) or `'medialAxis'`. */
  readonly method?: 'thinning' | 'medialAxis';
  /** If `true` (default), weight skeleton pixels by their Euclidean distance transform; if `false`, return binary `0/1`. */
  readonly weighted?: boolean;
}

/** Resolve integer radius or explicit 2-D matrix into a flat structuring element. */
function imgP3ResolveKernel(kernel: number | ImgP3Image2D | undefined): ImgP3MutImage2D {
  if (kernel === undefined) {
    return [
      [1, 1, 1],
      [1, 1, 1],
      [1, 1, 1],
    ];
  }
  if (typeof kernel === 'number') {
    const rad = imgP3AssertNonNegativeInt(kernel, 'kernel');
    const sz = 2 * rad + 1;
    return Array.from({ length: sz }, () => new Array<number>(sz).fill(1));
  }
  return imgP3AssertImage2D(kernel, 'kernel').grid;
}

/** Convert a 2-D image into a binary `0/1` matrix. */
function imgP3ToBinary2D(image: ImgP3Image, name = 'image'): ImgP3MutImage2D {
  const plane = imgP3ToGray2D(image, name);
  return plane.map((row) => row.map((v) => (v !== 0 ? 1 : 0)));
}

/**
 * Compute the morphological opening (`dilate(erode(image, kernel), kernel)`)
 * of a binary, grayscale, or multi-channel image, matching Wolfram `Opening`.
 *
 * @param image - Input 2-D grayscale/binary or 3-D multi-channel image.
 * @param kernel - Integer box radius `r` (giving `(2r + 1) x (2r + 1)` box, default `1`) or explicit 2-D structuring matrix.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The morphologically opened image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `kernel` is invalid or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * opening([[0, 0, 0], [0, 1, 0], [0, 0, 0]], 1); // all zeros
 * ```
 */
export function opening(
  image: ImgP3Image2D,
  kernel?: number | ImgP3Image2D,
  options?: ImgP3MorphOptions
): ImgP3MutImage2D;
/**
 * Apply morphological opening channel-wise to a 3-D multi-channel image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param kernel - Integer box radius or explicit 2-D structuring matrix.
 * @param options - Optional boundary `mode` and `cval`.
 * @returns The morphologically opened 3-D image.
 */
export function opening(
  image: ImgP3Image3D,
  kernel?: number | ImgP3Image2D,
  options?: ImgP3MorphOptions
): ImgP3MutImage3D;
export function opening(
  image: ImgP3Image,
  kernel?: number | ImgP3Image2D,
  options: ImgP3MorphOptions = {}
): ImgP3MutImage {
  const se = imgP3ResolveKernel(kernel);
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const eroded = imgP3GrayMorph2D(plane, se, true, mode, cval);
      return imgP3GrayMorph2D(eroded, se, false, mode, cval);
    },
    'image'
  );
}

/**
 * Compute the morphological white top-hat transform
 * (`image - opening(image, kernel)`), matching Wolfram `TopHatTransform`.
 *
 * @param image - Input 2-D grayscale/binary or 3-D multi-channel image.
 * @param kernel - Integer box radius `r` (default `1`) or explicit 2-D structuring matrix.
 * @param options - Optional boundary `mode` (`'reflect'`) and `cval` (`0`).
 * @returns The top-hat transformed image with the same shape as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `kernel` is invalid or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * topHatTransform([[2, 3, 2], [3, 9, 3], [2, 3, 2]], 1);
 * ```
 */
export function topHatTransform(
  image: ImgP3Image2D,
  kernel?: number | ImgP3Image2D,
  options?: ImgP3MorphOptions
): ImgP3MutImage2D;
/**
 * Compute the morphological white top-hat transform channel-wise on a 3-D image.
 *
 * @param image - Input 3-D multi-channel image.
 * @param kernel - Integer box radius or explicit 2-D structuring matrix.
 * @param options - Optional boundary `mode` and `cval`.
 * @returns The top-hat transformed 3-D image.
 */
export function topHatTransform(
  image: ImgP3Image3D,
  kernel?: number | ImgP3Image2D,
  options?: ImgP3MorphOptions
): ImgP3MutImage3D;
export function topHatTransform(
  image: ImgP3Image,
  kernel?: number | ImgP3Image2D,
  options: ImgP3MorphOptions = {}
): ImgP3MutImage {
  const se = imgP3ResolveKernel(kernel);
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'reflect');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');
  return imgP3ApplyPerChannel(
    image,
    (plane) => {
      const eroded = imgP3GrayMorph2D(plane, se, true, mode, cval);
      const opened = imgP3GrayMorph2D(eroded, se, false, mode, cval);
      return plane.map((row, r) => row.map((v, c) => v - (opened[r]?.[c] ?? 0)));
    },
    'image'
  );
}

/**
 * Binarize an image via morphological hysteresis thresholding, matching
 * Wolfram `MorphologicalBinarize`.
 *
 * Pixels with intensity `>= t2` are strong foreground seeds; pixels with
 * intensity `>= t1` connected to any strong seed are retained as foreground.
 *
 * @param image - Input 2-D grayscale or 3-D image (converted to luminance).
 * @param thresholds - Optional `[t1, t2]` pair (`t1 <= t2`) or single upper threshold `t2` (with `t1 = 0.5 * t2`). Defaults to Otsu auto-threshold.
 * @param options - Optional `{ connectivity: 4 | 8 }` (default `8`).
 * @returns A 2-D binary (`0` or `1`) image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `t1 > t2` or `connectivity` is not `4` or `8`.
 *
 * @example
 * ```ts
 * morphologicalBinarize([[0.1, 0.5, 0.9], [0.1, 0.4, 0.1]], [0.35, 0.8]);
 * ```
 */
export function morphologicalBinarize(
  image: ImgP3Image,
  thresholds?: number | readonly [number, number],
  options: ImgP3MorphBinarizeOptions = {}
): ImgP3MutImage2D {
  const plane = imgP3ToGray2D(image, 'image');
  const connectivity = options.connectivity ?? 8;
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError('connectivity must be 4 or 8');
  }
  let t1: number;
  let t2: number;
  if (thresholds === undefined) {
    t2 = imgP3OtsuThreshold(plane);
    let minV = Infinity;
    for (let r = 0; r < plane.length; r += 1) {
      const row = plane[r] ?? [];
      for (let c = 0; c < row.length; c += 1) {
        const v = row[c] ?? 0;
        if (v < minV) minV = v;
      }
    }
    t1 = minV + 0.5 * (t2 - minV);
  } else if (typeof thresholds === 'number') {
    t2 = imgP3AssertFiniteNumber(thresholds, 'thresholds');
    t1 = 0.5 * t2;
  } else if (Array.isArray(thresholds) && thresholds.length === 2) {
    t1 = imgP3AssertFiniteNumber(thresholds[0], 'thresholds[0]');
    t2 = imgP3AssertFiniteNumber(thresholds[1], 'thresholds[1]');
  } else {
    throw new TypeError('thresholds must be a number or [t1, t2] pair');
  }
  if (t1 > t2) {
    throw new RangeError('lower threshold t1 must be <= upper threshold t2');
  }

  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  const queueR = new Int32Array(rows * cols);
  const queueC = new Int32Array(rows * cols);
  let head = 0;
  let tail = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((plane[r]?.[c] ?? 0) >= t2) {
        const outRow = out[r];
        if (outRow) outRow[c] = 1;
        queueR[tail] = r;
        queueC[tail] = c;
        tail += 1;
      }
    }
  }

  const dr = connectivity === 4 ? [-1, 1, 0, 0] : [-1, -1, -1, 0, 0, 1, 1, 1];
  const dc = connectivity === 4 ? [0, 0, -1, 1] : [-1, 0, 1, -1, 1, -1, 0, 1];
  while (head < tail) {
    const cr = queueR[head] ?? 0;
    const cc = queueC[head] ?? 0;
    head += 1;
    for (let k = 0; k < dr.length; k += 1) {
      const nr = cr + (dr[k] ?? 0);
      const nc = cc + (dc[k] ?? 0);
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      if ((out[nr]?.[nc] ?? 0) !== 0) continue;
      if ((plane[nr]?.[nc] ?? 0) >= t1) {
        const nRow = out[nr];
        if (nRow) nRow[nc] = 1;
        queueR[tail] = nr;
        queueC[tail] = nc;
        tail += 1;
      }
    }
  }
  return out;
}

/**
 * Label connected foreground components with contiguous positive integers
 * `1, 2, ..., K` in row-major order (`0` = background), matching Wolfram
 * `MorphologicalComponents` and `scipy.ndimage.label`.
 *
 * @param image - Input 2-D grayscale/binary or 3-D image (converted to luminance).
 * @param options - Optional `{ connectivity = 8, threshold, method = 'binary' }`.
 * @returns A 2-D integer label matrix with the same height and width as `image`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `connectivity` or `method` is invalid.
 *
 * @example
 * ```ts
 * morphologicalComponents([[1, 0, 1], [0, 0, 1], [1, 1, 0]]);
 * ```
 */
export function morphologicalComponents(
  image: ImgP3Image,
  options: ImgP3MorphComponentsOptions = {}
): ImgP3MutImage2D {
  const plane = imgP3ToGray2D(image, 'image');
  const connectivity = options.connectivity ?? 8;
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError('connectivity must be 4 or 8');
  }
  const method = options.method ?? 'binary';
  if (method !== 'binary' && method !== 'equal') {
    throw new RangeError("method must be 'binary' or 'equal'");
  }
  if (method === 'binary') {
    const thresh =
      options.threshold !== undefined
        ? imgP3AssertFiniteNumber(options.threshold, 'threshold')
        : undefined;
    const bin =
      thresh !== undefined
        ? plane.map((row) => row.map((v) => (v > thresh ? 1 : 0)))
        : plane.map((row) => row.map((v) => (v !== 0 ? 1 : 0)));
    return imgP3Label2D(bin, connectivity).labels;
  }

  // 'equal' mode: group connected non-zero pixels with identical intensity.
  const rows = plane.length;
  const cols = plane[0]?.length ?? 0;
  const labels: ImgP3MutImage2D = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0)
  );
  const dr = connectivity === 4 ? [-1, 1, 0, 0] : [-1, -1, -1, 0, 0, 1, 1, 1];
  const dc = connectivity === 4 ? [0, 0, -1, 1] : [-1, 0, 1, -1, 1, -1, 0, 1];
  const queueR = new Int32Array(rows * cols);
  const queueC = new Int32Array(rows * cols);
  let nextLabel = 0;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const val = plane[r]?.[c] ?? 0;
      if (val === 0 || (labels[r]?.[c] ?? 0) !== 0) continue;
      nextLabel += 1;
      let head = 0;
      let tail = 0;
      const startRow = labels[r];
      if (startRow) startRow[c] = nextLabel;
      queueR[tail] = r;
      queueC[tail] = c;
      tail += 1;
      while (head < tail) {
        const cr = queueR[head] ?? 0;
        const cc = queueC[head] ?? 0;
        head += 1;
        for (let k = 0; k < dr.length; k += 1) {
          const nr = cr + (dr[k] ?? 0);
          const nc = cc + (dc[k] ?? 0);
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          if ((labels[nr]?.[nc] ?? 0) === 0 && (plane[nr]?.[nc] ?? 0) === val) {
            const nRow = labels[nr];
            if (nRow) nRow[nc] = nextLabel;
            queueR[tail] = nr;
            queueC[tail] = nc;
            tail += 1;
          }
        }
      }
    }
  }
  return labels;
}

/**
 * Filter labeled connected components by predicate or property criteria
 * (`area`, `perimeter`, `meanIntensity`, `largest`, `smallest`), matching
 * Wolfram `SelectComponents`.
 *
 * @param labelsOrImage - 2-D label matrix (or binary mask when `options.relabel = true`).
 * @param selector - Predicate `(info: ImgP3ComponentInfo) => boolean` or declarative {@link ImgP3SelectComponentsSpec}.
 * @param options - Optional `{ intensityImage, connectivity = 8, relabel = false }`.
 * @returns A 2-D label matrix retaining only the selected components (non-selected pixels set to `0`).
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if dimensions mismatch or selector bounds are invalid.
 *
 * @example
 * ```ts
 * const labels = morphologicalComponents([[1, 1, 0], [1, 1, 0], [0, 0, 1]]);
 * selectComponents(labels, { property: 'area', min: 2 });
 * ```
 */
export function selectComponents(
  labelsOrImage: ImgP3Image2D,
  selector: ((info: ImgP3ComponentInfo) => boolean) | ImgP3SelectComponentsSpec,
  options: ImgP3SelectComponentsOptions = {}
): ImgP3MutImage2D {
  const { rows, cols, grid } = imgP3AssertImage2D(labelsOrImage, 'labelsOrImage');
  const connectivity = options.connectivity ?? 8;
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError('connectivity must be 4 or 8');
  }
  const labelGrid = options.relabel === true ? imgP3Label2D(grid, connectivity).labels : grid;
  const intensity =
    options.intensityImage !== undefined
      ? imgP3AssertImage2D(options.intensityImage, 'intensityImage')
      : null;
  if (intensity !== null && (intensity.rows !== rows || intensity.cols !== cols)) {
    throw new RangeError('intensityImage dimensions must match labels dimensions');
  }

  // Gather per-label statistics.
  interface Accum {
    area: number;
    sumR: number;
    sumC: number;
    minR: number;
    minC: number;
    maxR: number;
    maxC: number;
    perimeter: number;
    sumIntensity: number;
  }
  const stats = new Map<number, Accum>();
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const lbl = labelGrid[r]?.[c] ?? 0;
      if (lbl === 0) continue;
      let acc = stats.get(lbl);
      if (!acc) {
        acc = {
          area: 0,
          sumR: 0,
          sumC: 0,
          minR: r,
          minC: c,
          maxR: r,
          maxC: c,
          perimeter: 0,
          sumIntensity: 0,
        };
        stats.set(lbl, acc);
      }
      acc.area += 1;
      acc.sumR += r;
      acc.sumC += c;
      if (r < acc.minR) acc.minR = r;
      if (r > acc.maxR) acc.maxR = r;
      if (c < acc.minC) acc.minC = c;
      if (c > acc.maxC) acc.maxC = c;
      acc.sumIntensity += intensity !== null ? (intensity.grid[r]?.[c] ?? 0) : 1;
      const isEdge =
        r === 0 ||
        r === rows - 1 ||
        c === 0 ||
        c === cols - 1 ||
        (labelGrid[r - 1]?.[c] ?? 0) !== lbl ||
        (labelGrid[r + 1]?.[c] ?? 0) !== lbl ||
        (labelGrid[r]?.[c - 1] ?? 0) !== lbl ||
        (labelGrid[r]?.[c + 1] ?? 0) !== lbl;
      if (isEdge) acc.perimeter += 1;
    }
  }

  const infos: ImgP3ComponentInfo[] = [];
  for (const [label, acc] of stats.entries()) {
    infos.push({
      label,
      area: acc.area,
      centroid: [acc.sumR / acc.area, acc.sumC / acc.area],
      boundingBox: [acc.minR, acc.minC, acc.maxR, acc.maxC],
      perimeter: acc.perimeter,
      meanIntensity: acc.sumIntensity / acc.area,
    });
  }

  let keptLabels: Set<number>;
  if (typeof selector === 'function') {
    keptLabels = new Set(infos.filter((info) => selector(info)).map((info) => info.label));
  } else if (selector !== null && typeof selector === 'object') {
    const prop = selector.property ?? 'area';
    if (prop !== 'area' && prop !== 'perimeter' && prop !== 'meanIntensity') {
      throw new RangeError("property must be 'area', 'perimeter', or 'meanIntensity'");
    }
    const getVal = (info: ImgP3ComponentInfo): number => {
      if (prop === 'area') return info.area;
      if (prop === 'perimeter') return info.perimeter;
      return info.meanIntensity;
    };
    let filtered = infos.filter((info) => {
      const v = getVal(info);
      if (selector.min !== undefined && v < imgP3AssertFiniteNumber(selector.min, 'min')) {
        return false;
      }
      if (selector.max !== undefined && v > imgP3AssertFiniteNumber(selector.max, 'max')) {
        return false;
      }
      return true;
    });
    if (selector.largest !== undefined) {
      const k = imgP3AssertNonNegativeInt(selector.largest, 'largest');
      filtered = [...filtered]
        .sort((a, b) => getVal(b) - getVal(a) || a.label - b.label)
        .slice(0, k);
    } else if (selector.smallest !== undefined) {
      const k = imgP3AssertNonNegativeInt(selector.smallest, 'smallest');
      filtered = [...filtered]
        .sort((a, b) => getVal(a) - getVal(b) || a.label - b.label)
        .slice(0, k);
    }
    keptLabels = new Set(filtered.map((info) => info.label));
  } else {
    throw new TypeError('selector must be a predicate function or selection specification object');
  }

  return labelGrid.map((row) => row.map((lbl) => (keptLabels.has(lbl) ? lbl : 0)));
}

/**
 * Compute the topological Euler number (number of connected objects minus
 * number of holes) of a 2-D binary image using Gray's exact 2x2 bit-quad
 * formula, matching Wolfram `MorphologicalEulerNumber` and MATLAB `bweuler`.
 *
 * @param image - Input 2-D binary/grayscale or 3-D image (non-zero = foreground).
 * @param options - Optional `{ connectivity: 8 | 4 }` (default `8`).
 * @returns The integer Euler characteristic `objects - holes`.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `connectivity` is not `4` or `8`.
 *
 * @example
 * ```ts
 * // Ring with 1 component and 1 hole -> Euler number 0
 * morphologicalEulerNumber([[1, 1, 1], [1, 0, 1], [1, 1, 1]]); // 0
 * ```
 */
export function morphologicalEulerNumber(
  image: ImgP3Image,
  options: ImgP3TopologyOptions = {}
): number {
  const bin = imgP3ToBinary2D(image, 'image');
  const connectivity = options.connectivity ?? 8;
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError('connectivity must be 4 or 8');
  }
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;
  const get = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? (bin[r]?.[c] ?? 0) : 0;

  let q1 = 0;
  let q3 = 0;
  let qd = 0;
  for (let r = -1; r < rows; r += 1) {
    for (let c = -1; c < cols; c += 1) {
      const a = get(r, c);
      const b = get(r, c + 1);
      const d = get(r + 1, c);
      const e = get(r + 1, c + 1);
      const sum = a + b + d + e;
      if (sum === 1) {
        q1 += 1;
      } else if (sum === 3) {
        q3 += 1;
      } else if (sum === 2 && ((a === 1 && e === 1) || (b === 1 && d === 1))) {
        qd += 1;
      }
    }
  }
  const euler = connectivity === 8 ? (q1 - q3 - 2 * qd) / 4 : (q1 - q3 + 2 * qd) / 4;
  return Math.round(euler);
}

/**
 * Extract the internal morphological perimeter (boundary foreground pixels
 * adjacent to at least one background pixel), matching Wolfram
 * `MorphologicalPerimeter`.
 *
 * @param image - Input 2-D binary/grayscale or 3-D image (non-zero = foreground).
 * @param options - Optional `{ connectivity: 4 | 8 }` for background adjacency check (default `4`).
 * @returns A 2-D binary (`0` or `1`) boundary image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `connectivity` is not `4` or `8`.
 *
 * @example
 * ```ts
 * morphologicalPerimeter([[1, 1, 1], [1, 1, 1], [1, 1, 1]]);
 * ```
 */
export function morphologicalPerimeter(
  image: ImgP3Image,
  options: ImgP3TopologyOptions = {}
): ImgP3MutImage2D {
  const bin = imgP3ToBinary2D(image, 'image');
  const connectivity = options.connectivity ?? 4;
  if (connectivity !== 4 && connectivity !== 8) {
    throw new RangeError('connectivity must be 4 or 8');
  }
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;
  const dr = connectivity === 4 ? [-1, 1, 0, 0] : [-1, -1, -1, 0, 0, 1, 1, 1];
  const dc = connectivity === 4 ? [0, 0, -1, 1] : [-1, 0, 1, -1, 1, -1, 0, 1];
  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if ((bin[r]?.[c] ?? 0) === 0) continue;
      let touchesBg = false;
      for (let k = 0; k < dr.length; k += 1) {
        const nr = r + (dr[k] ?? 0);
        const nc = c + (dc[k] ?? 0);
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols || (bin[nr]?.[nc] ?? 0) === 0) {
          touchesBg = true;
          break;
        }
      }
      if (touchesBg) {
        const outRow = out[r];
        if (outRow) outRow[c] = 1;
      }
    }
  }
  return out;
}

/**
 * Detect branch/junction pixels of a 2-D binary skeleton where three or more
 * skeleton branches meet (Rutovitz crossing number `>= 3`), matching Wolfram
 * `MorphologicalBranchPoints`.
 *
 * @param image - Input 2-D binary skeleton image (non-zero = foreground).
 * @returns A 2-D binary (`0` or `1`) image marking branch point locations.
 * @throws TypeError if `image` is not a valid image array.
 * @throws RangeError if `image` is empty or contains non-finite values.
 *
 * @example
 * ```ts
 * // Cross '+' skeleton has a single branch point at the center (1, 1)
 * morphologicalBranchPoints([[0, 1, 0], [1, 1, 1], [0, 1, 0]]);
 * ```
 */
export function morphologicalBranchPoints(image: ImgP3Image): ImgP3MutImage2D {
  const bin = imgP3ToBinary2D(image, 'image');
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;
  const get = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? (bin[r]?.[c] ?? 0) : 0;
  // Clockwise 8-ring offsets starting at North.
  const ringR = [-1, -1, 0, 1, 1, 1, 0, -1];
  const ringC = [0, 1, 1, 1, 0, -1, -1, -1];
  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      if (get(r, c) === 0) continue;
      let transitions = 0;
      for (let k = 0; k < 8; k += 1) {
        const cur = get(r + (ringR[k] ?? 0), c + (ringC[k] ?? 0));
        const nxt = get(r + (ringR[(k + 1) % 8] ?? 0), c + (ringC[(k + 1) % 8] ?? 0));
        if (cur !== nxt) {
          transitions += 1;
        }
      }
      const crossingNumber = transitions / 2;
      if (crossingNumber >= 3) {
        const outRow = out[r];
        if (outRow) outRow[c] = 1;
      }
    }
  }
  return out;
}

/**
 * Apply a synchronous 3x3 local cellular-automaton / morphological rule
 * repeatedly for `iterations` steps (or until a fixed point when
 * `iterations === Infinity`), matching Wolfram `MorphologicalTransform`.
 *
 * @param image - Input 2-D grayscale or binary image.
 * @param rule - Local update function receiving a 3x3 pixel window and returning the new center value.
 * @param iterations - Number of synchronous iterations (`>= 0`, or `Infinity` for fixed point; default `1`).
 * @param options - Optional `{ mode = 'constant', cval = 0, maxIterations = 1000 }`.
 * @returns The transformed 2-D image.
 * @throws TypeError if `rule` is not a function or arguments have invalid types.
 * @throws RangeError if `iterations < 0` or `maxIterations < 1`.
 *
 * @example
 * ```ts
 * // Binary dilation via 3x3 max rule
 * morphologicalTransform([[0, 0, 0], [0, 1, 0], [0, 0, 0]], (w) => Math.max(...w.flat()), 1);
 * ```
 */
export function morphologicalTransform(
  image: ImgP3Image2D,
  rule: (window3x3: number[][]) => number,
  iterations = 1,
  options: ImgP3MorphTransformOptions = {}
): ImgP3MutImage2D {
  if (typeof rule !== 'function') {
    throw new TypeError('rule must be a function');
  }
  const { rows, cols, grid } = imgP3AssertImage2D(image, 'image');
  const isFixedPoint = iterations === Infinity;
  const maxIter = imgP3AssertPositiveInt(options.maxIterations ?? 1000, 'maxIterations');
  const limit = isFixedPoint ? maxIter : imgP3AssertNonNegativeInt(iterations, 'iterations');
  const mode = imgP3AssertBoundaryMode(options.mode ?? 'constant');
  const cval = imgP3AssertFiniteNumber(options.cval ?? 0, 'cval');

  let cur = grid.map((row) => [...row]);
  for (let step = 0; step < limit; step += 1) {
    let changed = false;
    const next = new Array<number[]>(rows);
    for (let r = 0; r < rows; r += 1) {
      const nextRow = new Array<number>(cols);
      for (let c = 0; c < cols; c += 1) {
        const win: number[][] = [
          [
            imgP3Sample2D(cur, r - 1, c - 1, mode, cval),
            imgP3Sample2D(cur, r - 1, c, mode, cval),
            imgP3Sample2D(cur, r - 1, c + 1, mode, cval),
          ],
          [
            imgP3Sample2D(cur, r, c - 1, mode, cval),
            imgP3Sample2D(cur, r, c, mode, cval),
            imgP3Sample2D(cur, r, c + 1, mode, cval),
          ],
          [
            imgP3Sample2D(cur, r + 1, c - 1, mode, cval),
            imgP3Sample2D(cur, r + 1, c, mode, cval),
            imgP3Sample2D(cur, r + 1, c + 1, mode, cval),
          ],
        ];
        const val = rule(win);
        if (typeof val !== 'number' || !Number.isFinite(val)) {
          throw new TypeError('morphologicalTransform rule must return a finite number');
        }
        nextRow[c] = val;
        if (val !== (cur[r]?.[c] ?? 0)) {
          changed = true;
        }
      }
      next[r] = nextRow;
    }
    cur = next;
    if (!changed) {
      break;
    }
  }
  return cur;
}

/**
 * Perform Zhang–Suen (1984) topology-preserving binary thinning on a 2-D
 * binary image, matching Wolfram `Thinning`.
 *
 * Iterates two parallel sub-iterations per pass until convergence (default
 * `iterations = Infinity`) or up to `iterations` passes.
 *
 * @param image - Input 2-D binary/grayscale or 3-D image (non-zero = foreground).
 * @param iterations - Maximum number of thinning passes (`>= 0`, default `Infinity` until convergence).
 * @returns The thinned 2-D binary (`0` or `1`) skeleton image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `iterations < 0` or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * thinning([[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]);
 * ```
 */
export function thinning(image: ImgP3Image, iterations = Infinity): ImgP3MutImage2D {
  const bin = imgP3ToBinary2D(image, 'image');
  const maxPasses =
    iterations === Infinity
      ? Math.max(1, bin.length + (bin[0]?.length ?? 0))
      : imgP3AssertNonNegativeInt(iterations, 'iterations');
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;
  const cur = bin.map((row) => [...row]);
  const get = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? (cur[r]?.[c] ?? 0) : 0;

  for (let pass = 0; pass < maxPasses; pass += 1) {
    let anyDeleted = false;
    for (let sub = 0; sub < 2; sub += 1) {
      const toDelete: [number, number][] = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          if (get(r, c) === 0) continue;
          const p2 = get(r - 1, c);
          const p3 = get(r - 1, c + 1);
          const p4 = get(r, c + 1);
          const p5 = get(r + 1, c + 1);
          const p6 = get(r + 1, c);
          const p7 = get(r + 1, c - 1);
          const p8 = get(r, c - 1);
          const p9 = get(r - 1, c - 1);
          const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (b < 2 || b > 6) continue;
          const ring = [p2, p3, p4, p5, p6, p7, p8, p9];
          let a = 0;
          for (let k = 0; k < 8; k += 1) {
            if ((ring[k] ?? 0) === 0 && (ring[(k + 1) % 8] ?? 0) === 1) {
              a += 1;
            }
          }
          if (a !== 1) continue;
          const cond1 = sub === 0 ? p2 * p4 * p6 === 0 : p2 * p4 * p8 === 0;
          const cond2 = sub === 0 ? p4 * p6 * p8 === 0 : p2 * p6 * p8 === 0;
          if (cond1 && cond2) {
            toDelete.push([r, c]);
          }
        }
      }
      if (toDelete.length > 0) {
        anyDeleted = true;
        for (let i = 0; i < toDelete.length; i += 1) {
          const pair = toDelete[i];
          if (!pair) continue;
          const row = cur[pair[0]];
          if (row) row[pair[1]] = 0;
        }
      }
    }
    if (!anyDeleted) {
      break;
    }
  }
  return cur;
}

/**
 * Compute the morphological skeleton transform of a 2-D binary image,
 * weighting skeleton pixels by their exact Euclidean distance transform radius,
 * matching Wolfram `SkeletonTransform`.
 *
 * - `method: 'thinning'` (default): 1-pixel topology-preserving Zhang–Suen skeleton
 *   weighted by the exact Euclidean distance transform.
 * - `method: 'medialAxis'`: local maximal-disk medial axis (reconstructible via
 *   {@link inverseDistanceTransform}).
 *
 * @param image - Input 2-D binary/grayscale or 3-D image (non-zero = foreground).
 * @param options - Optional `{ method = 'thinning', weighted = true }`.
 * @returns The 2-D distance-weighted (or binary if `weighted: false`) skeleton transform.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `method` is invalid or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * skeletonTransform([[0, 0, 0, 0, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 1, 1, 1, 0], [0, 0, 0, 0, 0]]);
 * ```
 */
export function skeletonTransform(
  image: ImgP3Image,
  options: ImgP3SkeletonOptions = {}
): ImgP3MutImage2D {
  const bin = imgP3ToBinary2D(image, 'image');
  const method = options.method ?? 'thinning';
  if (method !== 'thinning' && method !== 'medialAxis') {
    throw new RangeError("method must be 'thinning' or 'medialAxis'");
  }
  const weighted = options.weighted ?? true;
  const edt = imgP3EuclideanDistance2D(bin);
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;

  if (method === 'thinning') {
    const skel = thinning(bin);
    return skel.map((row, r) =>
      row.map((v, c) => (v !== 0 ? (weighted ? (edt[r]?.[c] ?? 1) : 1) : 0))
    );
  }

  // Medial axis: retain foreground pixels whose EDT value is >= all 4-neighbors
  // (maximal Euclidean disks sufficient for inverseDistanceTransform).
  const out: ImgP3MutImage2D = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const d = edt[r]?.[c] ?? 0;
      if (d <= 0) continue;
      const n = r > 0 ? (edt[r - 1]?.[c] ?? 0) : 0;
      const s = r + 1 < rows ? (edt[r + 1]?.[c] ?? 0) : 0;
      const w = c > 0 ? (edt[r]?.[c - 1] ?? 0) : 0;
      const e = c + 1 < cols ? (edt[r]?.[c + 1] ?? 0) : 0;
      if (d >= n && d >= s && d >= w && d >= e) {
        const outRow = out[r];
        if (outRow) outRow[c] = weighted ? d : 1;
      }
    }
  }
  return out;
}

/**
 * Prune open-ended skeleton branches by iteratively removing foreground
 * endpoint pixels (pixels with exactly one 8-connected foreground neighbor),
 * matching Wolfram `Pruning`.
 *
 * Closed loops are preserved intact; open spur branches shrink by one pixel
 * per iteration (or are removed completely when `iterations = Infinity`).
 *
 * @param image - Input 2-D binary skeleton image (non-zero = foreground).
 * @param iterations - Number of pruning passes (`>= 0`, default `Infinity` until no endpoints remain).
 * @returns The pruned 2-D binary (`0` or `1`) image.
 * @throws TypeError if inputs have invalid types.
 * @throws RangeError if `iterations < 0` or `image` is empty/non-finite.
 *
 * @example
 * ```ts
 * pruning([[0, 1, 0, 0], [1, 0, 1, 0], [0, 1, 0, 1]], 1);
 * ```
 */
export function pruning(image: ImgP3Image, iterations = Infinity): ImgP3MutImage2D {
  const bin = imgP3ToBinary2D(image, 'image');
  const rows = bin.length;
  const cols = bin[0]?.length ?? 0;
  const maxPasses =
    iterations === Infinity
      ? Math.max(1, rows * cols)
      : imgP3AssertNonNegativeInt(iterations, 'iterations');
  const cur = bin.map((row) => [...row]);
  const get = (r: number, c: number): number =>
    r >= 0 && r < rows && c >= 0 && c < cols ? (cur[r]?.[c] ?? 0) : 0;

  for (let pass = 0; pass < maxPasses; pass += 1) {
    const endpoints: [number, number][] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (get(r, c) === 0) continue;
        // Clockwise 8-neighbors: p2=N, p3=NE, p4=E, p5=SE, p6=S, p7=SW, p8=W, p9=NW
        const p2 = get(r - 1, c);
        const p3 = get(r - 1, c + 1);
        const p4 = get(r, c + 1);
        const p5 = get(r + 1, c + 1);
        const p6 = get(r + 1, c);
        const p7 = get(r + 1, c - 1);
        const p8 = get(r, c - 1);
        const p9 = get(r - 1, c - 1);
        const n4 = p2 + p4 + p6 + p8;
        const b = n4 + p3 + p5 + p7 + p9;
        const isDiagEnd = n4 === 0 && b === 1;
        const isCardinalSpur =
          n4 === 1 &&
          ((p2 === 1 && p5 === 0 && p7 === 0) ||
            (p4 === 1 && p7 === 0 && p9 === 0) ||
            (p6 === 1 && p3 === 0 && p9 === 0) ||
            (p8 === 1 && p3 === 0 && p5 === 0));
        if (isDiagEnd || isCardinalSpur) {
          endpoints.push([r, c]);
        }
      }
    }
    if (endpoints.length === 0) {
      break;
    }
    for (let i = 0; i < endpoints.length; i += 1) {
      const pair = endpoints[i];
      if (!pair) continue;
      const row = cur[pair[0]];
      if (row) row[pair[1]] = 0;
    }
  }
  return cur;
}
