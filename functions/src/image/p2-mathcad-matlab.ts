/**
 * Mathcad & MATLAB image processing parity functions (`#1672` / FN-IMG-1-p2):
 *
 * - MATLAB 3-D binary morphology: `bwpropfilt3`, `bwvolumefilt`
 * - Mathcad image filtering & edges: `canny`, `centsmooth`, `colgrad`,
 *   `compgrad`, `freichen`, `funconv`, `funcdeconv`
 * - Mathcad enhancement, geometry, noise, histograms & color: `blend`, `clip`,
 *   `cnvxhull`, `equalize`, `funmap`, `getnoise`, `hist2d`, `hls_to_rgb`,
 *   `hsv_to_rgb`
 *
 * @packageDocumentation
 */
import { boxMuller, mulberry32 } from '@danielsimonjr/mathts-core';
import {
  assemblePlanes,
  assertBoundaryMode,
  bufferTo2D,
  extractGray2D,
  extractPlanes,
  fromNdBuffer,
  gaussianKernel1d,
  isImageObject,
  isNumeric1D,
  padIndex,
  toNdBuffer,
  type BoundaryMode,
  type Image2DInput,
  type ImageObject,
  type NestedNumericArray,
} from './p2-nd-core.js';
import { correlate1dBuffer } from './p2-ndimage-filters.js';

/** 3-D binary volume property names supported by {@link bwpropfilt3}. */
export type BwProp3Name = 'Volume' | 'EquivDiameter' | 'Extent' | 'SurfaceArea';

/** Options for {@link bwpropfilt3} and {@link bwvolumefilt}. */
export interface BwPropFilt3Options {
  /** 3-D neighborhood connectivity: `6`, `18`, or `26` (default `26`). */
  connectivity?: 6 | 18 | 26;
  /** When selecting top-`n` components, keep `'largest'` (default) or `'smallest'`. */
  keep?: 'largest' | 'smallest';
}

/** Options for {@link funconv} and {@link centsmooth}. */
export interface SpatialConvOptions {
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
}

/** Options for {@link funcdeconv}. */
export interface DeconvOptions {
  /** Deconvolution algorithm: `'richardson-lucy'` (default) or `'wiener'`. */
  method?: 'richardson-lucy' | 'wiener';
  /** Number of Richardson–Lucy iterations (default `15`). */
  iterations?: number;
  /** Noise-to-signal variance ratio for Wiener deconvolution (default `0.01`). */
  nsr?: number;
  /** Boundary mode for convolution steps (default `'reflect'`). */
  mode?: BoundaryMode;
}

/** Options for {@link freichen}. */
export interface FreiChenOptions {
  /** Boundary mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** If `true`, returns normalized edge-subspace cosine `sqrt(E_edge / E_total)` in `[0, 1]`. */
  normalized?: boolean;
}

/** Options for {@link getnoise}. */
export interface GetNoiseOptions {
  /** Signal-to-noise ratio in dB (sets `sigma = sqrt(signalPower / 10^(snr/10))`). */
  snr?: number;
  /** Reference signal power used with `snr` (default `1.0`). */
  signalPower?: number;
  /** Explicit standard deviation (overrides `snr` when provided). */
  sigma?: number;
  /** Mean of the Gaussian noise (default `0`). */
  mean?: number;
  /** Integer seed for deterministic generation (default `1`). */
  seed?: number;
}

/** Options for {@link hist2d}. */
export interface Hist2DOptions {
  /** Explicit `[minX, maxX]` range (defaults to data min/max of `img1`). */
  xRange?: readonly [number, number];
  /** Explicit `[minY, maxY]` range (defaults to data min/max of `img2`). */
  yRange?: readonly [number, number];
}

/** Result of {@link hist2d}. */
export interface Hist2DResult {
  /** `binsX × binsY` joint count matrix. */
  counts: number[][];
  /** Length `binsX + 1` bin edges along the first image axis. */
  xEdges: number[];
  /** Length `binsY + 1` bin edges along the second image axis. */
  yEdges: number[];
}

// ===========================================================================
// Rows 9–10: bwpropfilt3, bwvolumefilt (MATLAB 3-D binary morphology)
// ===========================================================================

function parseBinary3D(
  name: string,
  bw: readonly (readonly (readonly number[])[])[]
): {
  depth: number;
  height: number;
  width: number;
  bits: Uint8Array;
} {
  if (!Array.isArray(bw) || bw.length === 0) {
    throw new RangeError(`${name}: bw must be a non-empty 3-D binary array`);
  }
  const depth = bw.length;
  const firstSlice = bw[0];
  if (!Array.isArray(firstSlice) || firstSlice.length === 0) {
    throw new RangeError(`${name}: bw slices must be non-empty 2-D arrays`);
  }
  const height = firstSlice.length;
  const firstRow = firstSlice[0];
  if (!Array.isArray(firstRow) || firstRow.length === 0) {
    throw new RangeError(`${name}: bw rows must be non-empty arrays`);
  }
  const width = firstRow.length;
  const bits = new Uint8Array(depth * height * width);
  let idx = 0;
  for (let z = 0; z < depth; z++) {
    const slice = bw[z];
    if (!Array.isArray(slice) || slice.length !== height) {
      throw new RangeError(`${name}: inconsistent 3-D volume shape`);
    }
    for (let y = 0; y < height; y++) {
      const row = slice[y];
      if (!Array.isArray(row) || row.length !== width) {
        throw new RangeError(`${name}: inconsistent 3-D volume shape`);
      }
      for (let x = 0; x < width; x++) {
        const v = row[x];
        if (typeof v !== 'number') throw new TypeError(`${name}: volume elements must be numbers`);
        bits[idx++] = v !== 0 && !Number.isNaN(v) ? 1 : 0;
      }
    }
  }
  return { depth, height, width, bits };
}

function offsets3D(conn: 6 | 18 | 26): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let dz = -1; dz <= 1; dz++) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const l1 = Math.abs(dz) + Math.abs(dy) + Math.abs(dx);
        if (l1 === 0) continue;
        if (conn === 6 && l1 > 1) continue;
        if (conn === 18 && l1 > 2) continue;
        out.push([dz, dy, dx]);
      }
    }
  }
  return out;
}

/**
 * Filter 3-D binary connected components by geometric property (`MATLAB: bwpropfilt3`).
 *
 * Labels 3-D connected components under 6-, 18-, or 26-connectivity (default `26`),
 * computes the chosen property (`'Volume'`, `'EquivDiameter'`, `'Extent'`, or
 * `'SurfaceArea'`), and retains components falling inside `[lo, hi]` or the top `n`
 * largest/smallest components.
 *
 * @param bw - 3-D binary array `[depth][height][width]` (nonzero = foreground).
 * @param prop - Component property name.
 * @param rangeOrN - Inclusive `[min, max]` interval or positive integer count `n`.
 * @param opts - Optional `{ connectivity, keep }`.
 */
export function bwpropfilt3(
  bw: readonly (readonly (readonly number[])[])[],
  prop: BwProp3Name,
  rangeOrN: readonly [number, number] | number,
  opts?: BwPropFilt3Options
): number[][][] {
  const { depth, height, width, bits } = parseBinary3D('bwpropfilt3', bw);
  if (
    prop !== 'Volume' &&
    prop !== 'EquivDiameter' &&
    prop !== 'Extent' &&
    prop !== 'SurfaceArea'
  ) {
    throw new RangeError(
      `bwpropfilt3: unsupported property "${String(prop)}"; expected Volume, EquivDiameter, Extent, or SurfaceArea`
    );
  }
  const conn = opts?.connectivity ?? 26;
  if (conn !== 6 && conn !== 18 && conn !== 26) {
    throw new RangeError('bwpropfilt3: connectivity must be 6, 18, or 26');
  }
  const keep = opts?.keep ?? 'largest';
  if (keep !== 'largest' && keep !== 'smallest') {
    throw new RangeError("bwpropfilt3: keep must be 'largest' or 'smallest'");
  }

  let isRange = false;
  let lo = -Infinity;
  let hi = Infinity;
  let topN = 0;
  if (Array.isArray(rangeOrN)) {
    if (
      rangeOrN.length !== 2 ||
      typeof rangeOrN[0] !== 'number' ||
      typeof rangeOrN[1] !== 'number'
    ) {
      throw new TypeError('bwpropfilt3: range must be a [min, max] numeric tuple');
    }
    if (Number.isNaN(rangeOrN[0]) || Number.isNaN(rangeOrN[1]) || rangeOrN[0] > rangeOrN[1]) {
      throw new RangeError('bwpropfilt3: range must satisfy min <= max');
    }
    isRange = true;
    lo = rangeOrN[0];
    hi = rangeOrN[1];
  } else if (typeof rangeOrN === 'number') {
    if (!Number.isInteger(rangeOrN) || rangeOrN < 0) {
      throw new RangeError('bwpropfilt3: count n must be a non-negative integer');
    }
    topN = rangeOrN;
  } else {
    throw new TypeError('bwpropfilt3: third argument must be [min, max] or a non-negative integer');
  }

  const total = depth * height * width;
  const labels = new Int32Array(total);
  const dirs = offsets3D(conn);
  const faceDirs: readonly [number, number, number][] = [
    [-1, 0, 0],
    [1, 0, 0],
    [0, -1, 0],
    [0, 1, 0],
    [0, 0, -1],
    [0, 0, 1],
  ];
  const planeStride = height * width;
  const queue = new Int32Array(total);
  const components: { label: number; score: number }[] = [];
  let nextLabel = 1;

  for (let idx = 0; idx < total; idx++) {
    if (bits[idx] === 0 || labels[idx] !== 0) continue;
    const lbl = nextLabel++;
    let head = 0;
    let tail = 0;
    labels[idx] = lbl;
    queue[tail++] = idx;

    let minZ = depth;
    let maxZ = -1;
    let minY = height;
    let maxY = -1;
    let minX = width;
    let maxX = -1;
    let surface = 0;

    while (head < tail) {
      const cur = queue[head++];
      const z = Math.floor(cur / planeStride);
      const rem = cur - z * planeStride;
      const y = Math.floor(rem / width);
      const x = rem - y * width;
      if (z < minZ) minZ = z;
      if (z > maxZ) maxZ = z;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;

      if (prop === 'SurfaceArea') {
        for (let f = 0; f < 6; f++) {
          const nz = z + faceDirs[f][0];
          const ny = y + faceDirs[f][1];
          const nx = x + faceDirs[f][2];
          if (
            nz < 0 ||
            nz >= depth ||
            ny < 0 ||
            ny >= height ||
            nx < 0 ||
            nx >= width ||
            bits[nz * planeStride + ny * width + nx] === 0
          ) {
            surface++;
          }
        }
      }

      for (let d = 0; d < dirs.length; d++) {
        const nz = z + dirs[d][0];
        const ny = y + dirs[d][1];
        const nx = x + dirs[d][2];
        if (nz < 0 || nz >= depth || ny < 0 || ny >= height || nx < 0 || nx >= width) continue;
        const nIdx = nz * planeStride + ny * width + nx;
        if (bits[nIdx] === 1 && labels[nIdx] === 0) {
          labels[nIdx] = lbl;
          queue[tail++] = nIdx;
        }
      }
    }

    const volume = tail;
    let score: number;
    if (prop === 'Volume') {
      score = volume;
    } else if (prop === 'EquivDiameter') {
      score = ((6 * volume) / Math.PI) ** (1 / 3);
    } else if (prop === 'Extent') {
      const bboxVol = (maxZ - minZ + 1) * (maxY - minY + 1) * (maxX - minX + 1);
      score = volume / bboxVol;
    } else {
      score = surface;
    }
    components.push({ label: lbl, score });
  }

  const kept = new Uint8Array(nextLabel);
  if (isRange) {
    for (let i = 0; i < components.length; i++) {
      const c = components[i];
      if (c.score >= lo && c.score <= hi) kept[c.label] = 1;
    }
  } else {
    const sorted = components
      .slice()
      .sort(
        (a, b) => (keep === 'largest' ? b.score - a.score : a.score - b.score) || a.label - b.label
      );
    const take = Math.min(topN, sorted.length);
    for (let i = 0; i < take; i++) kept[sorted[i].label] = 1;
  }

  const out: number[][][] = new Array(depth);
  let pos = 0;
  for (let z = 0; z < depth; z++) {
    const slice: number[][] = new Array(height);
    for (let y = 0; y < height; y++) {
      const row = new Array<number>(width);
      for (let x = 0; x < width; x++) {
        row[x] = kept[labels[pos++]] ? 1 : 0;
      }
      slice[y] = row;
    }
    out[z] = slice;
  }
  return out;
}

/**
 * Filter 3-D binary connected components by voxel volume (`MATLAB: bwvolumefilt`).
 *
 * Convenience wrapper around {@link bwpropfilt3} with property `'Volume'`.
 *
 * @param bw - 3-D binary volume `[depth][height][width]`.
 * @param rangeOrN - Inclusive `[minVol, maxVol]` interval or top-`n` component count.
 * @param opts - Optional `{ connectivity, keep }`.
 */
export function bwvolumefilt(
  bw: readonly (readonly (readonly number[])[])[],
  rangeOrN: readonly [number, number] | number,
  opts?: BwPropFilt3Options
): number[][][] {
  return bwpropfilt3(bw, 'Volume', rangeOrN, opts);
}

// ===========================================================================
// Row 4, 14, 37: blend, clip, funmap
// ===========================================================================

/**
 * Linear alpha blend of two equal-size images (`Mathcad: blend`).
 *
 * Computes `(1 − α) · img1 + α · img2` element-wise. `alpha` may be a scalar
 * (default `0.5`) or a same-shape 2-D pixel-weight matrix.
 *
 * @param img1 - First image.
 * @param img2 - Second image (same dimensions and channels as `img1`).
 * @param alpha - Scalar blend factor (default `0.5`) or 2-D weight map.
 */
export function blend(
  img1: Image2DInput,
  img2: Image2DInput,
  alpha: number | readonly (readonly number[])[] = 0.5
): number[][] | number[][][] | ImageObject {
  const p1 = extractPlanes('blend', img1);
  const p2 = extractPlanes('blend', img2);
  if (p1.height !== p2.height || p1.width !== p2.width || p1.channels !== p2.channels) {
    throw new RangeError('blend: images must have matching height, width, and channels');
  }
  let alphaMap: number[][] | null = null;
  let alphaScalar = 0.5;
  if (typeof alpha === 'number') {
    if (!Number.isFinite(alpha)) {
      throw new TypeError('blend: alpha must be a finite number or 2-D weight matrix');
    }
    alphaScalar = alpha;
  } else if (Array.isArray(alpha)) {
    alphaMap = extractGray2D('blend', alpha);
    if (alphaMap.length !== p1.height || alphaMap[0].length !== p1.width) {
      throw new RangeError('blend: alpha weight map shape must match image dimensions');
    }
  } else {
    throw new TypeError('blend: alpha must be a finite number or 2-D weight matrix');
  }
  const outPlanes: number[][][] = Array.from({ length: p1.channels }, (_, ch) =>
    Array.from({ length: p1.height }, (_, r) => {
      const row = new Array<number>(p1.width);
      for (let c = 0; c < p1.width; c++) {
        const a = alphaMap !== null ? alphaMap[r][c] : alphaScalar;
        row[c] = (1 - a) * p1.planes[ch][r][c] + a * p2.planes[ch][r][c];
      }
      return row;
    })
  );
  return assemblePlanes(outPlanes, p1.wasImage || p2.wasImage, p1.colorSpace);
}

/**
 * Clamp intensities in an N-D numeric array or `ImageObject` to `[minVal, maxVal]`
 * (`Mathcad: clip`).
 *
 * @param img - Input array or `ImageObject`.
 * @param minVal - Lower clamp bound.
 * @param maxVal - Upper clamp bound (`minVal <= maxVal`).
 */
export function clip(
  img: NestedNumericArray | ImageObject,
  minVal: number,
  maxVal: number
): NestedNumericArray | ImageObject {
  if (
    typeof minVal !== 'number' ||
    typeof maxVal !== 'number' ||
    Number.isNaN(minVal) ||
    Number.isNaN(maxVal)
  ) {
    throw new TypeError('clip: minVal and maxVal must be non-NaN numbers');
  }
  if (minVal > maxVal) {
    throw new RangeError(`clip: minVal (${minVal}) must be <= maxVal (${maxVal})`);
  }
  if (isImageObject(img)) {
    const p = extractPlanes('clip', img);
    const outPlanes = p.planes.map((plane) =>
      plane.map((row) => row.map((v) => (v < minVal ? minVal : v > maxVal ? maxVal : v)))
    );
    return assemblePlanes(outPlanes, true, p.colorSpace);
  }
  const buf = toNdBuffer('clip', img);
  const out = new Float64Array(buf.data.length);
  for (let i = 0; i < out.length; i++) {
    const v = buf.data[i];
    out[i] = Number.isNaN(v) ? NaN : v < minVal ? minVal : v > maxVal ? maxVal : v;
  }
  return fromNdBuffer(out, buf.shape);
}

/**
 * Apply a pointwise mapping function `fn(value, row, col)` across an image
 * (`Mathcad: funmap`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param fn - Pixel transfer function.
 */
export function funmap(
  img: Image2DInput,
  fn: (value: number, row: number, col: number, channel: number) => number
): number[][] | number[][][] | ImageObject {
  if (typeof fn !== 'function') {
    throw new TypeError('funmap: fn must be a function');
  }
  const p = extractPlanes('funmap', img);
  const outPlanes = p.planes.map((plane, ch) =>
    plane.map((row, r) => row.map((v, c) => fn(v, r, c, ch)))
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

// ===========================================================================
// Rows 11, 12, 17, 20, 34, 35, 36: funconv, centsmooth, colgrad, compgrad, freichen, canny, funcdeconv
// ===========================================================================

/** Internal 2-D spatial convolution on a plain `height × width` matrix. */
export function convolve2DPlain(
  plane: readonly (readonly number[])[],
  kernel: readonly (readonly number[])[],
  mode: BoundaryMode = 'reflect',
  cval = 0
): number[][] {
  const h = plane.length;
  const w = plane[0].length;
  const kh = kernel.length;
  const kw = kernel[0].length;
  const cr = Math.floor(kh / 2);
  const cc = Math.floor(kw / 2);
  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    for (let c = 0; c < w; c++) {
      let acc = 0;
      for (let kr = 0; kr < kh; kr++) {
        const sr = padIndex(r - kr + cr, h, mode);
        if (sr === -1) {
          for (let kc = 0; kc < kw; kc++) acc += kernel[kr][kc] * cval;
          continue;
        }
        const srcRow = plane[sr];
        for (let kc = 0; kc < kw; kc++) {
          const sc = padIndex(c - kc + cc, w, mode);
          acc += kernel[kr][kc] * (sc === -1 ? cval : srcRow[sc]);
        }
      }
      row[c] = acc;
    }
    out[r] = row;
  }
  return out;
}

/**
 * 2-D spatial convolution `img * kernel` (`Mathcad: funconv`).
 *
 * Applies the 2-D kernel to each channel of `img` under the requested boundary mode
 * (default `'reflect'`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param kernel - 2-D convolution kernel matrix.
 * @param opts - Optional `{ mode, cval }`.
 */
export function funconv(
  img: Image2DInput,
  kernel: readonly (readonly number[])[],
  opts?: SpatialConvOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('funconv', img);
  const k = extractGray2D('funconv', kernel);
  const mode = assertBoundaryMode('funconv', opts?.mode);
  const cval = opts?.cval ?? 0;
  const outPlanes = p.planes.map((plane) => convolve2DPlain(plane, k, mode, cval));
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Centered box-average spatial smoothing (`Mathcad: centsmooth`).
 *
 * Replaces each pixel by the arithmetic mean of its centered `width × width`
 * (or `width` for 1-D vectors) neighborhood.
 *
 * @param img - 1-D vector, 2-D/3-D image, or `ImageObject`.
 * @param width - Positive integer window width (default `3`).
 * @param opts - Optional `{ mode, cval }`.
 */
export function centsmooth(
  img: readonly number[] | Image2DInput,
  width = 3,
  opts?: SpatialConvOptions
): NestedNumericArray | ImageObject {
  if (typeof width !== 'number' || !Number.isInteger(width) || width < 1) {
    throw new RangeError('centsmooth: width must be a positive integer');
  }
  const mode = assertBoundaryMode('centsmooth', opts?.mode);
  const cval = opts?.cval ?? 0;

  if (isNumeric1D(img)) {
    const buf = toNdBuffer('centsmooth', img);
    const w = new Float64Array(width).fill(1 / width);
    const res = correlate1dBuffer(buf, w, 0, mode, cval, 0);
    return fromNdBuffer(res.data, res.shape);
  }
  const p = extractPlanes('centsmooth', img);
  const w1d = new Float64Array(width).fill(1 / width);
  const outPlanes = p.planes.map((plane) => {
    const buf = toNdBuffer('centsmooth', plane);
    const r1 = correlate1dBuffer(buf, w1d, 0, mode, cval, 0);
    const r2 = correlate1dBuffer(r1, w1d, 1, mode, cval, 0);
    return bufferTo2D(r2);
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Column (vertical) Sobel image gradient (`Mathcad: colgrad`).
 *
 * Computes the vertical directional derivative along image columns using the
 * 3×3 Sobel kernel `[[-1, -2, -1], [0, 0, 0], [1, 2, 1]]`.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ mode, cval }`.
 */
export function colgrad(img: Image2DInput, opts?: SpatialConvOptions): number[][] {
  const g = extractGray2D('colgrad', img);
  const mode = assertBoundaryMode('colgrad', opts?.mode);
  const cval = opts?.cval ?? 0;
  // Note: correlation with [[-1,-2,-1],[0,0,0],[1,2,1]] equals convolution with [[1,2,1],[0,0,0],[-1,-2,-1]]
  const sobelY: number[][] = [
    [1, 2, 1],
    [0, 0, 0],
    [-1, -2, -1],
  ];
  return convolve2DPlain(g, sobelY, mode, cval);
}

const KIRSCH_KERNELS: readonly number[][][] = [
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

/**
 * Kirsch 8-direction compass gradient operator (`Mathcad: compgrad`).
 *
 * Evaluates all eight 45°-rotated 3×3 Kirsch compass masks at each pixel and
 * returns the maximum directional edge response.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ mode, cval }`.
 */
export function compgrad(img: Image2DInput, opts?: SpatialConvOptions): number[][] {
  const g = extractGray2D('compgrad', img);
  const mode = assertBoundaryMode('compgrad', opts?.mode);
  const cval = opts?.cval ?? 0;
  const h = g.length;
  const w = g[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(-Infinity));
  for (let k = 0; k < KIRSCH_KERNELS.length; k++) {
    const resp = convolve2DPlain(g, KIRSCH_KERNELS[k], mode, cval);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (resp[r][c] > out[r][c]) out[r][c] = resp[r][c];
      }
    }
  }
  return out;
}

/**
 * Frei–Chen 3×3 orthogonal edge-subspace detector (`Mathcad: freichen`).
 *
 * Projects every 3×3 neighborhood onto the four Frei–Chen edge basis masks
 * (weighted by `√2`), returning the Euclidean edge-subspace magnitude by default
 * or the normalized projection cosine `sqrt(E_edge / E_total)` when
 * `{ normalized: true }`.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ mode, normalized }`.
 */
export function freichen(img: Image2DInput, opts?: FreiChenOptions): number[][] {
  const g = extractGray2D('freichen', img);
  const mode = assertBoundaryMode('freichen', opts?.mode);
  const normalized = opts?.normalized ?? false;
  const s2 = Math.SQRT2;
  const inv2s2 = 1 / (2 * s2);
  const g1 = [
    [1 * inv2s2, s2 * inv2s2, 1 * inv2s2],
    [0, 0, 0],
    [-1 * inv2s2, -s2 * inv2s2, -1 * inv2s2],
  ];
  const g2 = [
    [1 * inv2s2, 0, -1 * inv2s2],
    [s2 * inv2s2, 0, -s2 * inv2s2],
    [1 * inv2s2, 0, -1 * inv2s2],
  ];
  const g3 = [
    [0, -1 * inv2s2, s2 * inv2s2],
    [1 * inv2s2, 0, -1 * inv2s2],
    [-s2 * inv2s2, 1 * inv2s2, 0],
  ];
  const g4 = [
    [s2 * inv2s2, -1 * inv2s2, 0],
    [-1 * inv2s2, 0, 1 * inv2s2],
    [0, 1 * inv2s2, -s2 * inv2s2],
  ];
  const r1 = convolve2DPlain(g, g1, mode, 0);
  const r2 = convolve2DPlain(g, g2, mode, 0);
  const r3 = convolve2DPlain(g, g3, mode, 0);
  const r4 = convolve2DPlain(g, g4, mode, 0);
  const h = g.length;
  const w = g[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const eEdge =
        r1[r][c] * r1[r][c] + r2[r][c] * r2[r][c] + r3[r][c] * r3[r][c] + r4[r][c] * r4[r][c];
      if (!normalized) {
        out[r][c] = Math.sqrt(eEdge);
      } else {
        let eTot = 0;
        for (let dr = -1; dr <= 1; dr++) {
          const sr = padIndex(r + dr, h, mode);
          for (let dc = -1; dc <= 1; dc++) {
            const sc = padIndex(c + dc, w, mode);
            const v = sr < 0 || sc < 0 ? 0 : g[sr][sc];
            eTot += v * v;
          }
        }
        out[r][c] = eTot > 0 ? Math.min(1, Math.sqrt(eEdge / eTot)) : 0;
      }
    }
  }
  return out;
}

/**
 * Canny multi-stage edge detector (`Mathcad: canny`).
 *
 * Performs Gaussian smoothing (`sigma`), Sobel gradient magnitude/direction,
 * 4-direction non-maximum suppression, and double-threshold hysteresis linking
 * to produce a binary `0 | 1` edge map.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param sigma - Gaussian pre-smoothing standard deviation (default `1.0`).
 * @param lowThreshold - Lower hysteresis threshold (default `0.5 * highThreshold`).
 * @param highThreshold - Upper hysteresis threshold (default `0.2 * maxGradient`).
 */
export function canny(
  img: Image2DInput,
  sigma = 1.0,
  lowThreshold?: number,
  highThreshold?: number
): number[][] {
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || !(sigma > 0)) {
    throw new RangeError('canny: sigma must be a finite positive number');
  }
  const gray = extractGray2D('canny', img);
  const h = gray.length;
  const w = gray[0].length;

  // 1. Gaussian smooth
  const buf = toNdBuffer('canny', gray);
  const radius = Math.max(1, Math.floor(4 * sigma + 0.5));
  const gk = gaussianKernel1d(sigma, 0, radius);
  const s1 = correlate1dBuffer(buf, gk, 0, 'reflect', 0, 0);
  const s2 = correlate1dBuffer(s1, gk, 1, 'reflect', 0, 0);
  const smoothed = bufferTo2D(s2);

  // 2. Sobel gradients
  const sobelX = [
    [1, 0, -1],
    [2, 0, -2],
    [1, 0, -1],
  ];
  const sobelY = [
    [1, 2, 1],
    [0, 0, 0],
    [-1, -2, -1],
  ];
  const gx = convolve2DPlain(smoothed, sobelX, 'reflect', 0);
  const gy = convolve2DPlain(smoothed, sobelY, 'reflect', 0);

  const mag = new Float64Array(h * w);
  const ang = new Float64Array(h * w);
  let maxMag = 0;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const m = Math.hypot(gx[r][c], gy[r][c]);
      mag[r * w + c] = m;
      if (m > maxMag) maxMag = m;
      let deg = (Math.atan2(gy[r][c], gx[r][c]) * 180) / Math.PI;
      if (deg < 0) deg += 180;
      ang[r * w + c] = deg;
    }
  }

  // 3. Non-maximum suppression
  const nms = new Float64Array(h * w);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const idx = r * w + c;
      const m = mag[idx];
      const a = ang[idx];
      let n1 = 0;
      let n2 = 0;
      if (a < 22.5 || a >= 157.5) {
        n1 = c > 0 ? mag[r * w + (c - 1)] : 0;
        n2 = c + 1 < w ? mag[r * w + (c + 1)] : 0;
      } else if (a < 67.5) {
        n1 = r > 0 && c + 1 < w ? mag[(r - 1) * w + (c + 1)] : 0;
        n2 = r + 1 < h && c > 0 ? mag[(r + 1) * w + (c - 1)] : 0;
      } else if (a < 112.5) {
        n1 = r > 0 ? mag[(r - 1) * w + c] : 0;
        n2 = r + 1 < h ? mag[(r + 1) * w + c] : 0;
      } else {
        n1 = r > 0 && c > 0 ? mag[(r - 1) * w + (c - 1)] : 0;
        n2 = r + 1 < h && c + 1 < w ? mag[(r + 1) * w + (c + 1)] : 0;
      }
      nms[idx] = m >= n1 && m >= n2 ? m : 0;
    }
  }

  // 4. Double thresholding + BFS hysteresis
  const hi = highThreshold ?? 0.2 * maxMag;
  const lo = lowThreshold ?? 0.5 * hi;
  if (typeof lo !== 'number' || typeof hi !== 'number' || lo < 0 || hi < lo) {
    throw new RangeError('canny: thresholds must satisfy 0 <= lowThreshold <= highThreshold');
  }

  const edges = new Uint8Array(h * w);
  const weak = new Uint8Array(h * w);
  const queue = new Int32Array(h * w);
  let head = 0;
  let tail = 0;

  for (let i = 0; i < h * w; i++) {
    if (nms[i] >= hi && hi > 0) {
      edges[i] = 1;
      queue[tail++] = i;
    } else if (nms[i] >= lo && lo > 0) {
      weak[i] = 1;
    }
  }

  while (head < tail) {
    const cur = queue[head++];
    const r = Math.floor(cur / w);
    const c = cur - r * w;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const nr = r + dr;
        const nc = c + dc;
        if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
        const ni = nr * w + nc;
        if (weak[ni] && !edges[ni]) {
          edges[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }
  }

  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    for (let c = 0; c < w; c++) row[c] = edges[r * w + c];
    out[r] = row;
  }
  return out;
}

/** 1-D DFT/IDFT helper used by exact 2-D Wiener deconvolution. */
function dft1d(
  reIn: Float64Array,
  imIn: Float64Array,
  inverse: boolean
): [Float64Array, Float64Array] {
  const n = reIn.length;
  const reOut = new Float64Array(n);
  const imOut = new Float64Array(n);
  const sign = inverse ? 1 : -1;
  const scale = inverse ? 1 / n : 1;
  for (let k = 0; k < n; k++) {
    let sr = 0;
    let si = 0;
    const base = (sign * 2 * Math.PI * k) / n;
    for (let j = 0; j < n; j++) {
      const angle = base * j;
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      sr += reIn[j] * ca - imIn[j] * sa;
      si += reIn[j] * sa + imIn[j] * ca;
    }
    reOut[k] = sr * scale;
    imOut[k] = si * scale;
  }
  return [reOut, imOut];
}

function dft2d(
  re: Float64Array,
  im: Float64Array,
  h: number,
  w: number,
  inverse: boolean
): [Float64Array, Float64Array] {
  const tmpRe = new Float64Array(h * w);
  const tmpIm = new Float64Array(h * w);
  const rowRe = new Float64Array(w);
  const rowIm = new Float64Array(w);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      rowRe[c] = re[r * w + c];
      rowIm[c] = im[r * w + c];
    }
    const [or, oi] = dft1d(rowRe, rowIm, inverse);
    for (let c = 0; c < w; c++) {
      tmpRe[r * w + c] = or[c];
      tmpIm[r * w + c] = oi[c];
    }
  }
  const outRe = new Float64Array(h * w);
  const outIm = new Float64Array(h * w);
  const colRe = new Float64Array(h);
  const colIm = new Float64Array(h);
  for (let c = 0; c < w; c++) {
    for (let r = 0; r < h; r++) {
      colRe[r] = tmpRe[r * w + c];
      colIm[r] = tmpIm[r * w + c];
    }
    const [or, oi] = dft1d(colRe, colIm, inverse);
    for (let r = 0; r < h; r++) {
      outRe[r * w + c] = or[r];
      outIm[r * w + c] = oi[r];
    }
  }
  return [outRe, outIm];
}

function deconvolvePlane(plane: number[][], psf: number[][], opts: DeconvOptions): number[][] {
  const h = plane.length;
  const w = plane[0].length;
  const method = opts.method ?? 'richardson-lucy';
  const mode = assertBoundaryMode('funcdeconv', opts.mode);
  const kh = psf.length;
  const kw = psf[0].length;
  let psfSum = 0;
  for (let r = 0; r < kh; r++) {
    for (let c = 0; c < kw; c++) psfSum += psf[r][c];
  }
  if (Math.abs(psfSum) < 1e-15) {
    throw new RangeError('funcdeconv: PSF must have a non-zero sum');
  }

  if (method === 'wiener') {
    const nsr = opts.nsr ?? 0.01;
    if (typeof nsr !== 'number' || !Number.isFinite(nsr) || nsr < 0) {
      throw new RangeError('funcdeconv: nsr must be a finite non-negative number');
    }
    const imgRe = new Float64Array(h * w);
    const imgIm = new Float64Array(h * w);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) imgRe[r * w + c] = plane[r][c];
    }
    // Embed PSF centered at (0, 0) via periodic wrap for exact circular convolution inversion
    const psfRe = new Float64Array(h * w);
    const psfIm = new Float64Array(h * w);
    const cr = Math.floor(kh / 2);
    const cc = Math.floor(kw / 2);
    for (let r = 0; r < kh; r++) {
      const tr = (((r - cr) % h) + h) % h;
      for (let c = 0; c < kw; c++) {
        const tc = (((c - cc) % w) + w) % w;
        psfRe[tr * w + tc] += psf[r][c];
      }
    }
    const [YRe, YIm] = dft2d(imgRe, imgIm, h, w, false);
    const [HRe, HIm] = dft2d(psfRe, psfIm, h, w, false);
    const XRe = new Float64Array(h * w);
    const XIm = new Float64Array(h * w);
    for (let i = 0; i < h * w; i++) {
      const hr = HRe[i];
      const hi = HIm[i];
      const denom = hr * hr + hi * hi + nsr;
      if (denom > 0) {
        // conj(H) * Y / (|H|^2 + nsr)
        XRe[i] = (hr * YRe[i] + hi * YIm[i]) / denom;
        XIm[i] = (hr * YIm[i] - hi * YRe[i]) / denom;
      }
    }
    const [xRe] = dft2d(XRe, XIm, h, w, true);
    const out: number[][] = new Array(h);
    for (let r = 0; r < h; r++) {
      const row = new Array<number>(w);
      for (let c = 0; c < w; c++) row[c] = xRe[r * w + c];
      out[r] = row;
    }
    return out;
  }

  // Richardson–Lucy iterative deconvolution (handles non-negative signals cleanly)
  const iters = opts.iterations ?? 15;
  if (!Number.isInteger(iters) || iters < 1) {
    throw new RangeError('funcdeconv: iterations must be a positive integer');
  }
  const normPsf = psf.map((row) => row.map((v) => v / psfSum));
  const flippedPsf: number[][] = Array.from({ length: kh }, (_, r) =>
    Array.from({ length: kw }, (_, c) => normPsf[kh - 1 - r][kw - 1 - c])
  );
  let minVal = Infinity;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (plane[r][c] < minVal) minVal = plane[r][c];
    }
  }
  const shift = minVal < 0 ? -minVal + 1e-6 : 0;
  const observed = plane.map((row) => row.map((v) => v + shift));
  let est = observed.map((row) => row.map((v) => Math.max(1e-12, v)));

  for (let it = 0; it < iters; it++) {
    const conv = convolve2DPlain(est, normPsf, mode, 0);
    const ratio = observed.map((row, r) => row.map((v, c) => v / Math.max(1e-12, conv[r][c])));
    const corr = convolve2DPlain(ratio, flippedPsf, mode, 0);
    est = est.map((row, r) => row.map((v, c) => v * corr[r][c]));
  }
  return shift === 0 ? est : est.map((row) => row.map((v) => v - shift));
}

/**
 * 2-D image deconvolution with a point-spread function (`Mathcad: funcdeconv`).
 *
 * Supports Richardson–Lucy iterative deconvolution (default) and Wiener
 * frequency-domain regularized deconvolution (`{ method: 'wiener', nsr }`).
 *
 * @param img - Blurred 2-D/3-D image or `ImageObject`.
 * @param psf - 2-D point-spread function kernel.
 * @param opts - Optional {@link DeconvOptions}.
 */
export function funcdeconv(
  img: Image2DInput,
  psf: readonly (readonly number[])[],
  opts?: DeconvOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('funcdeconv', img);
  const k = extractGray2D('funcdeconv', psf);
  const cfg = opts ?? {};
  const outPlanes = p.planes.map((plane) => deconvolvePlane(plane, k, cfg));
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

// ===========================================================================
// Row 16: cnvxhull (2-D binary image region convex hull mask)
// ===========================================================================

function cross2D(o: [number, number], a: [number, number], b: [number, number]): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

/**
 * Binary image convex-hull region mask (`Mathcad: cnvxhull`).
 *
 * Computes the convex hull of all foreground (`> 0`) pixels in a 2-D binary
 * image and returns a same-shape `0 | 1` mask filled across the hull interior
 * and boundary.
 *
 * @param binaryImg - 2-D binary image or `ImageObject`.
 */
export function cnvxhull(binaryImg: Image2DInput): number[][] {
  const g = extractGray2D('cnvxhull', binaryImg);
  const h = g.length;
  const w = g[0].length;
  const pts: [number, number][] = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (g[r][c] > 0) pts.push([c, r]);
    }
  }
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  if (pts.length === 0) return out;
  if (pts.length === 1) {
    out[pts[0][1]][pts[0][0]] = 1;
    return out;
  }

  // Andrew's monotone chain (sorted by x=col then y=row)
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const lower: [number, number][] = [];
  for (let i = 0; i < pts.length; i++) {
    while (
      lower.length >= 2 &&
      cross2D(lower[lower.length - 2], lower[lower.length - 1], pts[i]) <= 0
    ) {
      lower.pop();
    }
    lower.push(pts[i]);
  }
  const upper: [number, number][] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    while (
      upper.length >= 2 &&
      cross2D(upper[upper.length - 2], upper[upper.length - 1], pts[i]) <= 0
    ) {
      upper.pop();
    }
    upper.push(pts[i]);
  }
  lower.pop();
  upper.pop();
  const hull = lower.concat(upper);

  if (hull.length <= 2) {
    // Collinear foreground pixels: rasterize segment between endpoints
    const p0 = pts[0];
    const p1 = pts[pts.length - 1];
    const minX = Math.min(p0[0], p1[0]);
    const maxX = Math.max(p0[0], p1[0]);
    const minY = Math.min(p0[1], p1[1]);
    const maxY = Math.max(p0[1], p1[1]);
    for (let r = minY; r <= maxY; r++) {
      for (let c = minX; c <= maxX; c++) {
        if (Math.abs(cross2D(p0, p1, [c, r])) <= 1e-9) out[r][c] = 1;
      }
    }
    return out;
  }

  // Rasterize CCW convex polygon via half-plane signs
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  for (let i = 0; i < hull.length; i++) {
    if (hull[i][0] < minX) minX = hull[i][0];
    if (hull[i][0] > maxX) maxX = hull[i][0];
    if (hull[i][1] < minY) minY = hull[i][1];
    if (hull[i][1] > maxY) maxY = hull[i][1];
  }
  const m = hull.length;
  for (let r = minY; r <= maxY; r++) {
    for (let c = minX; c <= maxX; c++) {
      let inside = true;
      for (let i = 0; i < m; i++) {
        const a = hull[i];
        const b = hull[(i + 1) % m];
        if (cross2D(a, b, [c, r]) < -1e-9) {
          inside = false;
          break;
        }
      }
      if (inside) out[r][c] = 1;
    }
  }
  return out;
}

// ===========================================================================
// Row 28, 45, 48: equalize, getnoise, hist2d
// ===========================================================================

function equalizePlane(plane: number[][], levels?: number): number[][] {
  const h = plane.length;
  const w = plane[0].length;
  const total = h * w;
  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      const v = plane[r][c];
      if (!Number.isFinite(v)) throw new RangeError('equalize: image must contain finite values');
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
  }
  if (maxV === minV) return plane.map((row) => row.slice());

  const nBins = levels ?? 256;
  if (!Number.isInteger(nBins) || nBins < 2) {
    throw new RangeError('equalize: levels must be an integer >= 2');
  }
  const unitScale = levels === undefined && minV >= 0 && maxV <= 1;
  const outMin = unitScale ? 0 : 0;
  const outMax = unitScale ? 1 : nBins - 1;

  const counts = new Int32Array(nBins);
  const scale = (nBins - 1) / (maxV - minV);
  const binIdx = new Int32Array(total);
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let b = Math.round((plane[r][c] - minV) * scale);
      if (b < 0) b = 0;
      else if (b >= nBins) b = nBins - 1;
      binIdx[r * w + c] = b;
      counts[b]++;
    }
  }

  const cdf = new Int32Array(nBins);
  let acc = 0;
  let cdfMin = 0;
  for (let i = 0; i < nBins; i++) {
    acc += counts[i];
    cdf[i] = acc;
    if (cdfMin === 0 && acc > 0) cdfMin = acc;
  }
  const denom = Math.max(1, total - cdfMin);
  const lut = new Float64Array(nBins);
  for (let i = 0; i < nBins; i++) {
    lut[i] = outMin + ((cdf[i] - cdfMin) / denom) * (outMax - outMin);
  }

  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    for (let c = 0; c < w; c++) row[c] = lut[binIdx[r * w + c]];
    out[r] = row;
  }
  return out;
}

/**
 * Histogram equalization for contrast enhancement (`Mathcad: equalize`).
 *
 * Maps pixel intensities through the empirical cumulative distribution function
 * to flatten the image histogram. Preserves `[0, 1]` range when `levels` is
 * omitted and intensities lie in `[0, 1]`, otherwise maps to `[0, levels - 1]`.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param levels - Optional integer number of quantization levels (default `256`).
 */
export function equalize(
  img: Image2DInput,
  levels?: number
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('equalize', img);
  const outPlanes = p.planes.map((plane) => equalizePlane(plane, levels));
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Deterministic seeded Gaussian noise generator with SNR or `sigma` control
 * (`Mathcad: getnoise`).
 *
 * When `cols` is omitted, returns a 1-D vector of length `rows`. When `cols` is
 * given, returns a `rows × cols` 2-D matrix.
 *
 * @param rows - Number of samples (1-D) or rows (2-D).
 * @param colsOrOpts - Optional column count (2-D) or {@link GetNoiseOptions} (1-D).
 * @param opts - Optional {@link GetNoiseOptions} when `cols` is provided.
 */
export function getnoise(rows: number, opts?: GetNoiseOptions): number[];
/**
 * Generate a 2-D `rows × cols` seeded Gaussian noise matrix (`Mathcad: getnoise`).
 */
export function getnoise(rows: number, cols: number, opts?: GetNoiseOptions): number[][];
/**
 * Deterministic seeded Gaussian noise generator (`Mathcad: getnoise`).
 */
export function getnoise(
  rows: number,
  colsOrOpts?: number | GetNoiseOptions,
  opts?: GetNoiseOptions
): number[] | number[][] {
  if (typeof rows !== 'number' || !Number.isInteger(rows) || rows < 1) {
    throw new RangeError('getnoise: rows must be a positive integer');
  }
  let cols: number | null = null;
  let cfg: GetNoiseOptions = {};
  if (typeof colsOrOpts === 'number') {
    if (!Number.isInteger(colsOrOpts) || colsOrOpts < 1) {
      throw new RangeError('getnoise: cols must be a positive integer');
    }
    cols = colsOrOpts;
    cfg = opts ?? {};
  } else if (colsOrOpts !== undefined) {
    if (colsOrOpts === null || typeof colsOrOpts !== 'object') {
      throw new TypeError('getnoise: second argument must be a column count or options object');
    }
    cfg = colsOrOpts;
  }

  const mean = cfg.mean ?? 0;
  const seed = cfg.seed ?? 1;
  let sigma: number;
  if (cfg.sigma !== undefined) {
    sigma = cfg.sigma;
  } else if (cfg.snr !== undefined) {
    const signalPower = cfg.signalPower ?? 1.0;
    if (typeof cfg.snr !== 'number' || !Number.isFinite(cfg.snr)) {
      throw new RangeError('getnoise: snr must be finite');
    }
    if (typeof signalPower !== 'number' || !Number.isFinite(signalPower) || !(signalPower > 0)) {
      throw new RangeError('getnoise: signalPower must be finite and > 0');
    }
    sigma = Math.sqrt(signalPower / 10 ** (cfg.snr / 10));
  } else {
    sigma = 1.0;
  }
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || sigma < 0) {
    throw new RangeError('getnoise: sigma must be finite and >= 0');
  }
  if (typeof mean !== 'number' || !Number.isFinite(mean)) {
    throw new RangeError('getnoise: mean must be finite');
  }

  const rng = mulberry32(seed);
  const nextNormal = (): number => {
    const [z0] = boxMuller(rng(), rng());
    return mean + sigma * z0;
  };

  if (cols === null) {
    const out = new Array<number>(rows);
    for (let i = 0; i < rows; i++) out[i] = nextNormal();
    return out;
  }
  const mat: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array<number>(cols);
    for (let c = 0; c < cols; c++) row[c] = nextNormal();
    mat[r] = row;
  }
  return mat;
}

/**
 * Joint 2-D intensity histogram of two equal-size arrays/images (`Mathcad: hist2d`).
 *
 * @param img1 - First array or image.
 * @param img2 - Second array or image (same total element count as `img1`).
 * @param bins - Integer bin count for both axes (default `16`) or `[binsX, binsY]`.
 * @param opts - Optional `{ xRange, yRange }`.
 */
export function hist2d(
  img1: NestedNumericArray | ImageObject,
  img2: NestedNumericArray | ImageObject,
  bins: number | readonly [number, number] = 16,
  opts?: Hist2DOptions
): Hist2DResult {
  const b1 = toNdBuffer('hist2d', img1);
  const b2 = toNdBuffer('hist2d', img2);
  if (b1.data.length !== b2.data.length) {
    throw new RangeError(
      `hist2d: inputs must have equal element count (${b1.data.length} vs ${b2.data.length})`
    );
  }
  if (b1.data.length === 0) {
    throw new RangeError('hist2d: inputs must not be empty');
  }
  let bx: number;
  let by: number;
  if (typeof bins === 'number') {
    if (!Number.isInteger(bins) || bins < 1)
      throw new RangeError('hist2d: bins must be a positive integer');
    bx = bins;
    by = bins;
  } else if (Array.isArray(bins) && bins.length === 2) {
    if (!Number.isInteger(bins[0]) || bins[0] < 1 || !Number.isInteger(bins[1]) || bins[1] < 1) {
      throw new RangeError('hist2d: bin counts must be positive integers');
    }
    bx = bins[0];
    by = bins[1];
  } else {
    throw new TypeError('hist2d: bins must be a positive integer or [binsX, binsY] tuple');
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < b1.data.length; i++) {
    const x = b1.data[i];
    const y = b2.data[i];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (opts?.xRange !== undefined) {
    minX = opts.xRange[0];
    maxX = opts.xRange[1];
  } else if (maxX === minX) {
    maxX = minX + 1;
  }
  if (opts?.yRange !== undefined) {
    minY = opts.yRange[0];
    maxY = opts.yRange[1];
  } else if (maxY === minY) {
    maxY = minY + 1;
  }
  if (!(maxX > minX) || !(maxY > minY)) {
    throw new RangeError('hist2d: range bounds must satisfy min < max');
  }

  const xEdges = Array.from({ length: bx + 1 }, (_, i) => minX + ((maxX - minX) * i) / bx);
  const yEdges = Array.from({ length: by + 1 }, (_, i) => minY + ((maxY - minY) * i) / by);
  const counts: number[][] = Array.from({ length: bx }, () => new Array<number>(by).fill(0));
  const sx = bx / (maxX - minX);
  const sy = by / (maxY - minY);

  for (let i = 0; i < b1.data.length; i++) {
    const x = b1.data[i];
    const y = b2.data[i];
    if (!(x >= minX && x <= maxX && y >= minY && y <= maxY)) continue;
    let ix = Math.floor((x - minX) * sx);
    let iy = Math.floor((y - minY) * sy);
    if (ix >= bx) ix = bx - 1;
    if (iy >= by) iy = by - 1;
    counts[ix][iy]++;
  }
  return { counts, xEdges, yEdges };
}

// ===========================================================================
// Rows 52–53: hls_to_rgb, hsv_to_rgb (exact Python colorsys formulas)
// ===========================================================================

function hlsHelper(m1: number, m2: number, hueIn: number): number {
  let hue = hueIn % 1.0;
  if (hue < 0) hue += 1.0;
  if (hue < 1 / 6) return m1 + (m2 - m1) * hue * 6;
  if (hue < 0.5) return m2;
  if (hue < 2 / 3) return m1 + (m2 - m1) * (2 / 3 - hue) * 6;
  return m1;
}

function hlsPixelToRgb(h: number, l: number, s: number): [number, number, number] {
  if (s === 0) return [l, l, l];
  const m2 = l <= 0.5 ? l * (1 + s) : l + s - l * s;
  const m1 = 2 * l - m2;
  return [hlsHelper(m1, m2, h + 1 / 3), hlsHelper(m1, m2, h), hlsHelper(m1, m2, h - 1 / 3)];
}

function hsvPixelToRgb(h: number, s: number, v: number): [number, number, number] {
  if (s === 0) return [v, v, v];
  const hue = ((h % 1.0) + 1.0) % 1.0;
  const i = Math.floor(hue * 6);
  const f = hue * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - s * f);
  const t = v * (1 - s * (1 - f));
  switch (i % 6) {
    case 0:
      return [v, t, p];
    case 1:
      return [q, v, p];
    case 2:
      return [p, v, t];
    case 3:
      return [p, q, v];
    case 4:
      return [t, p, v];
    default:
      return [v, p, q];
  }
}

/**
 * Convert HLS `(h, l, s)` in `[0, 1]` to RGB `[r, g, b]` (`Mathcad: hls_to_rgb`,
 * exact Python `colorsys.hls_to_rgb`).
 */
export function hls_to_rgb(h: number, l: number, s: number): [number, number, number];
/**
 * Convert a 3-channel HLS image `[H][W][3]` or `ImageObject` to RGB.
 */
export function hls_to_rgb(
  hlsImg: readonly (readonly (readonly number[])[])[] | ImageObject
): number[][][] | ImageObject;
/**
 * Convert HLS color coordinates or an HLS image to RGB (`Mathcad: hls_to_rgb`).
 */
export function hls_to_rgb(
  hOrImg: number | readonly (readonly (readonly number[])[])[] | ImageObject,
  l?: number,
  s?: number
): [number, number, number] | number[][][] | ImageObject {
  if (typeof hOrImg === 'number') {
    if (typeof l !== 'number' || typeof s !== 'number') {
      throw new TypeError('hls_to_rgb: scalar form requires three numbers (h, l, s)');
    }
    if (!Number.isFinite(hOrImg) || !Number.isFinite(l) || !Number.isFinite(s)) {
      throw new RangeError('hls_to_rgb: h, l, s must be finite numbers');
    }
    return hlsPixelToRgb(hOrImg, l, s);
  }
  const p = extractPlanes('hls_to_rgb', hOrImg);
  if (p.channels < 3) {
    throw new RangeError('hls_to_rgb: image must have at least 3 channels');
  }
  const color: number[][][] = new Array(p.height);
  for (let r = 0; r < p.height; r++) {
    const row: number[][] = new Array(p.width);
    for (let c = 0; c < p.width; c++) {
      const [rr, gg, bb] = hlsPixelToRgb(p.planes[0][r][c], p.planes[1][r][c], p.planes[2][r][c]);
      const px = [rr, gg, bb];
      for (let ch = 3; ch < p.channels; ch++) px.push(p.planes[ch][r][c]);
      row[c] = px;
    }
    color[r] = row;
  }
  if (!p.wasImage) return color;
  return {
    kind: 'Image',
    data: color,
    width: p.width,
    height: p.height,
    channels: p.channels,
    colorSpace: p.channels === 4 ? 'RGBA' : 'RGB',
  };
}

/**
 * Convert HSV `(h, s, v)` in `[0, 1]` to RGB `[r, g, b]` (`Mathcad: hsv_to_rgb`,
 * exact Python `colorsys.hsv_to_rgb`).
 */
export function hsv_to_rgb(h: number, s: number, v: number): [number, number, number];
/**
 * Convert a 3-channel HSV image `[H][W][3]` or `ImageObject` to RGB.
 */
export function hsv_to_rgb(
  hsvImg: readonly (readonly (readonly number[])[])[] | ImageObject
): number[][][] | ImageObject;
/**
 * Convert HSV color coordinates or an HSV image to RGB (`Mathcad: hsv_to_rgb`).
 */
export function hsv_to_rgb(
  hOrImg: number | readonly (readonly (readonly number[])[])[] | ImageObject,
  s?: number,
  v?: number
): [number, number, number] | number[][][] | ImageObject {
  if (typeof hOrImg === 'number') {
    if (typeof s !== 'number' || typeof v !== 'number') {
      throw new TypeError('hsv_to_rgb: scalar form requires three numbers (h, s, v)');
    }
    if (!Number.isFinite(hOrImg) || !Number.isFinite(s) || !Number.isFinite(v)) {
      throw new RangeError('hsv_to_rgb: h, s, v must be finite numbers');
    }
    return hsvPixelToRgb(hOrImg, s, v);
  }
  const p = extractPlanes('hsv_to_rgb', hOrImg);
  if (p.channels < 3) {
    throw new RangeError('hsv_to_rgb: image must have at least 3 channels');
  }
  const color: number[][][] = new Array(p.height);
  for (let r = 0; r < p.height; r++) {
    const row: number[][] = new Array(p.width);
    for (let c = 0; c < p.width; c++) {
      const [rr, gg, bb] = hsvPixelToRgb(p.planes[0][r][c], p.planes[1][r][c], p.planes[2][r][c]);
      const px = [rr, gg, bb];
      for (let ch = 3; ch < p.channels; ch++) px.push(p.planes[ch][r][c]);
      row[c] = px;
    }
    color[r] = row;
  }
  if (!p.wasImage) return color;
  return {
    kind: 'Image',
    data: color,
    width: p.width,
    height: p.height,
    channels: p.channels,
    colorSpace: p.channels === 4 ? 'RGBA' : 'RGB',
  };
}
