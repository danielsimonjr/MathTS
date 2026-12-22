/**
 * Wolfram Language image filtering, morphology, segmentation, and option
 * descriptors (`#1672` / FN-IMG-1-p2 — 24 non-`Image*` rows):
 *
 * `ArrayComponents`, `BarcodeRecognize`, `Blur`, `BorderDimensions`,
 * `BottomHatTransform`, `BrightnessEqualize`, `ChanVeseBinarize`, `Closing`,
 * `ColorRules`, `CommonestFilter`, `CornerNeighbors`, `CurrentImage`,
 * `CurvatureFlowFilter`, `Darker`, `Dilation`, `Erosion`, `FillingTransform`,
 * `FindThreshold`, `FourierDCTFilter`, `GaborFilter`,
 * `GradientOrientationFilter`, `HarmonicMeanFilter`, `HistogramTransform`,
 * `HitMissTransform`.
 *
 * @packageDocumentation
 */
import {
  assemblePlanes,
  bufferTo2D,
  extractGray2D,
  extractPlanes,
  gaussianKernel1d,
  isNumeric1D,
  toNdBuffer,
  type Image2DInput,
  type ImageObject,
} from './p2-nd-core.js';
import { correlate1dBuffer } from './p2-ndimage-filters.js';
import { convolve2DPlain, equalize } from './p2-mathcad-matlab.js';

/** Options for {@link ArrayComponents}. */
export interface ArrayComponentsOptions {
  /** Background value excluded from labeling (default `0`). */
  background?: number;
  /** Include diagonal 8-neighbors in 2-D (default `true`). */
  cornerNeighbors?: boolean;
}

/** Options for {@link BarcodeRecognize}. */
export interface BarcodeRecognizeOptions {
  /** Intensity threshold separating dark bars from light spaces (auto-Otsu if omitted). */
  threshold?: number;
}

/** Options for {@link BrightnessEqualize}. */
export interface BrightnessEqualizeOptions {
  /** Gaussian background estimation radius `sigma` (default `max(3, min(h, w) / 4)`). */
  sigma?: number;
}

/** Options for {@link ChanVeseBinarize}. */
export interface ChanVeseOptions {
  /** Curvature/length regularization weight `μ` (default `0.1`). */
  mu?: number;
  /** Inside-region variance weight `λ₁` (default `1.0`). */
  lambda1?: number;
  /** Outside-region variance weight `λ₂` (default `1.0`). */
  lambda2?: number;
  /** Maximum level-set iterations (default `50`). */
  maxIterations?: number;
  /** Convergence tolerance on level-set RMS change (default `1e-4`). */
  tol?: number;
}

/** Descriptor returned by {@link ColorRules}. */
export interface ColorRulesSpec {
  /** Discriminator tag. */
  readonly kind: 'ColorRules';
  /** Mapping from integer label to RGB `[r, g, b]` triple. */
  readonly rules: ReadonlyMap<number, readonly [number, number, number]>;
  /** Colorize a 2-D label matrix into an `[H][W][3]` RGB array. */
  apply: (
    labels: readonly (readonly number[])[],
    defaultColor?: readonly [number, number, number]
  ) => number[][][];
}

/** Descriptor returned by {@link CornerNeighbors}. */
export interface CornerNeighborsSpec {
  /** Discriminator tag. */
  readonly kind: 'CornerNeighbors';
  /** Whether corner/diagonal neighbors are included. */
  readonly enabled: boolean;
  /** Induced 2-D connectivity (`8` when enabled, `4` when disabled). */
  readonly connectivity2D: 4 | 8;
  /** Induced 3-D connectivity (`26` when enabled, `6` when disabled). */
  readonly connectivity3D: 6 | 26;
}

/** Options for {@link CurvatureFlowFilter}. */
export interface CurvatureFlowOptions {
  /** Explicit time step `dt` (default `0.125`, clamped to `<= 0.2` for stability). */
  stepSize?: number;
}

/** Supported automatic threshold selection methods for {@link FindThreshold}. */
export type ThresholdMethod = 'Otsu' | 'Entropy' | 'Cluster' | 'Mean' | 'Median' | 'MinimumError';

/** Options for {@link FindThreshold}. */
export interface FindThresholdOptions {
  /** Thresholding algorithm (default `'Otsu'`). */
  method?: ThresholdMethod;
  /** Histogram bin count for histogram-based methods (default `256`). */
  bins?: number;
}

/** Options for {@link FourierDCTFilter}. */
export interface DCTFilterOptions {
  /** Thresholding mode: `'hard'` (default) or `'soft'`. */
  mode?: 'hard' | 'soft';
}

/** Options for {@link GaborFilter}. */
export interface GaborFilterOptions {
  /** Gaussian envelope standard deviation `σ` (default `radius / 2`). */
  sigma?: number;
  /** Phase offset `φ` in radians (default `0`). */
  phase?: number;
  /** Output type: `'real'` (default), `'imaginary'`, or `'magnitude'`. */
  response?: 'real' | 'imaginary' | 'magnitude';
}

// ===========================================================================
// Row 1: ArrayComponents
// ===========================================================================

/**
 * Connected-component labeling of equal non-background entries in a 2-D array
 * (`Wolfram: ArrayComponents`).
 *
 * Background cells (`=== background`, default `0`) receive label `0`. Distinct
 * connected components of equal foreground values receive labels `1, 2, ..., K`
 * in row-major discovery order.
 *
 * @param arr - 2-D numeric array or `ImageObject`.
 * @param opts - Optional `{ background, cornerNeighbors }`.
 */
export function ArrayComponents(arr: Image2DInput, opts?: ArrayComponentsOptions): number[][] {
  const g = extractGray2D('ArrayComponents', arr);
  const bg = opts?.background ?? 0;
  const corner = opts?.cornerNeighbors ?? true;
  if (typeof corner !== 'boolean') {
    throw new TypeError('ArrayComponents: cornerNeighbors must be a boolean');
  }
  const h = g.length;
  const w = g[0].length;
  const labels = new Int32Array(h * w);
  const dr = corner ? [-1, -1, -1, 0, 0, 1, 1, 1] : [-1, 0, 0, 1];
  const dc = corner ? [-1, 0, 1, -1, 1, -1, 0, 1] : [0, -1, 1, 0];
  const queue = new Int32Array(h * w);
  let nextLabel = 1;

  for (let r0 = 0; r0 < h; r0++) {
    for (let c0 = 0; c0 < w; c0++) {
      const start = r0 * w + c0;
      const val = g[r0][c0];
      if (labels[start] !== 0 || val === bg || Number.isNaN(val)) continue;
      const lbl = nextLabel++;
      let head = 0;
      let tail = 0;
      labels[start] = lbl;
      queue[tail++] = start;
      while (head < tail) {
        const cur = queue[head++];
        const r = Math.floor(cur / w);
        const c = cur - r * w;
        for (let d = 0; d < dr.length; d++) {
          const nr = r + dr[d];
          const nc = c + dc[d];
          if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
          const nIdx = nr * w + nc;
          if (labels[nIdx] === 0 && g[nr][nc] === val) {
            labels[nIdx] = lbl;
            queue[tail++] = nIdx;
          }
        }
      }
    }
  }

  const out: number[][] = new Array(h);
  for (let r = 0; r < h; r++) {
    const row = new Array<number>(w);
    for (let c = 0; c < w; c++) row[c] = labels[r * w + c];
    out[r] = row;
  }
  return out;
}

// ===========================================================================
// Row 2: BarcodeRecognize (Code 39 algorithmic 1-D barcode decoder)
// ===========================================================================

const CODE39_TABLE: Readonly<Record<string, string>> = {
  nnnwwnwnn: '0',
  wnnwnnnnw: '1',
  nnwwnnnnw: '2',
  wnwwnnnnn: '3',
  nnnwwnnnw: '4',
  wnnwwnnnn: '5',
  nnwwwnnnn: '6',
  nnnwnnwnw: '7',
  wnnwnnwnn: '8',
  nnwwnnwnn: '9',
  wnnnnwnnw: 'A',
  nnwnnwnnw: 'B',
  wnwnnwnnn: 'C',
  nnnnwwnnw: 'D',
  wnnnwwnnn: 'E',
  nnwnwwnnn: 'F',
  nnnnnwwnw: 'G',
  wnnnnwwnn: 'H',
  nnwnnwwnn: 'I',
  nnnnwwwnn: 'J',
  wnnnnnnww: 'K',
  nnwnnnnww: 'L',
  wnwnnnnwn: 'M',
  nnnnwnnww: 'N',
  wnnnwnnwn: 'O',
  nnwnwnnwn: 'P',
  nnnnnnwww: 'Q',
  wnnnnnwwn: 'R',
  nnwnnnwwn: 'S',
  nnnnwnwwn: 'T',
  wwnnnnnnw: 'U',
  nwwnnnnnw: 'V',
  wwwnnnnnn: 'W',
  nwnnwnnnw: 'X',
  wwnnwnnnn: 'Y',
  nwwnwnnnn: 'Z',
  nwnnnnwnw: '-',
  wwnnnnwnn: '.',
  nwwnnnwnn: ' ',
  nwnwnwnnn: '$',
  nwnwnnnwn: '/',
  nwnnnwnwn: '+',
  nnnwnwnwn: '%',
  nwnnwnwnn: '*',
};

function decodeCode39Scanline(row: readonly number[], thresh: number): string | null {
  // Extract alternating dark (bar) / light (space) run lengths starting at first dark bar.
  const runs: number[] = [];
  let i = 0;
  while (i < row.length && row[i] >= thresh) i++;
  if (i >= row.length) return null;
  let isDark = true;
  while (i < row.length) {
    let len = 0;
    while (i < row.length && row[i] < thresh === isDark) {
      len++;
      i++;
    }
    runs.push(len);
    isDark = !isDark;
  }
  // Drop trailing quiet zone (light space at end)
  if (runs.length % 2 === 0) runs.pop();
  // Code 39 has 9 elements per character separated by 1 narrow space: 9*k + (k-1) = 10*k - 1
  if (runs.length < 29 || (runs.length + 1) % 10 !== 0) return null;
  const numChars = (runs.length + 1) / 10;

  const tryDirection = (seq: readonly number[]): string | null => {
    const chars: string[] = [];
    for (let ch = 0; ch < numChars; ch++) {
      const start = ch * 10;
      const seg = seq.slice(start, start + 9);
      const sorted = seg.slice().sort((a, b) => a - b);
      // Every Code 39 character has exactly 6 narrow and 3 wide elements
      const split = 0.5 * (sorted[5] + sorted[6]);
      let pattern = '';
      for (let k = 0; k < 9; k++) pattern += seg[k] > split ? 'w' : 'n';
      const sym = CODE39_TABLE[pattern];
      if (!sym) return null;
      chars.push(sym);
    }
    if (chars[0] === '*' && chars[chars.length - 1] === '*') {
      return chars.slice(1, -1).join('');
    }
    return null;
  };

  return tryDirection(runs) ?? tryDirection(runs.slice().reverse());
}

/**
 * Decode a 1-D Code 39 barcode from a grayscale image (`Wolfram: BarcodeRecognize`).
 *
 * Scans horizontal scanlines (middle row first, then evenly spaced fallback rows),
 * segments dark bars and light spaces via Otsu or user threshold, and decodes the
 * Code 39 symbol sequence (stripping `*` start/stop guards). Returns `null` if no
 * valid Code 39 barcode is present.
 *
 * @param img - 2-D grayscale or color image (dark bars on light background).
 * @param opts - Optional `{ threshold }`.
 */
export function BarcodeRecognize(img: Image2DInput, opts?: BarcodeRecognizeOptions): string | null {
  const g = extractGray2D('BarcodeRecognize', img);
  const h = g.length;
  const thresh = opts?.threshold ?? FindThreshold(g, { method: 'Otsu' });
  const candidateRows = [Math.floor(h / 2), Math.floor(h / 4), Math.floor((3 * h) / 4), 0, h - 1];
  for (let i = 0; i < candidateRows.length; i++) {
    const r = candidateRows[i];
    if (r < 0 || r >= h) continue;
    const decoded = decodeCode39Scanline(g[r], thresh);
    if (decoded !== null) return decoded;
  }
  return null;
}

// ===========================================================================
// Rows 5, 6: Blur, BorderDimensions
// ===========================================================================

/**
 * Spatial box-smoothing blur of radius `r` (`Wolfram: Blur`).
 *
 * Applies a separable uniform filter of window size `2r + 1` per axis (default `r = 1`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param r - Non-negative integer blur radius (default `1`).
 */
export function Blur(img: Image2DInput, r = 1): number[][] | number[][][] | ImageObject {
  if (typeof r !== 'number' || !Number.isFinite(r) || r < 0) {
    throw new RangeError('Blur: radius r must be a finite non-negative number');
  }
  const p = extractPlanes('Blur', img);
  if (r === 0) return assemblePlanes(p.planes, p.wasImage, p.colorSpace);
  const radius = Math.max(1, Math.round(r));
  const width = 2 * radius + 1;
  const w1d = new Float64Array(width).fill(1 / width);
  const outPlanes = p.planes.map((plane) => {
    const buf = toNdBuffer('Blur', plane);
    const s1 = correlate1dBuffer(buf, w1d, 0, 'reflect', 0, 0);
    const s2 = correlate1dBuffer(s1, w1d, 1, 'reflect', 0, 0);
    return bufferTo2D(s2);
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Detect uniform-intensity border thicknesses of an image (`Wolfram: BorderDimensions`).
 *
 * Returns `[[left, right], [bottom, top]]` following Wolfram's coordinate convention
 * (row `0` is top, row `height - 1` is bottom), counting rows/columns whose pixels
 * stay within `tol` (default `0`) of the outer edge reference pixel.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param tol - Maximum per-channel absolute tolerance (default `0`).
 */
export function BorderDimensions(img: Image2DInput, tol = 0): [[number, number], [number, number]] {
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('BorderDimensions: tol must be a finite non-negative number');
  }
  const p = extractPlanes('BorderDimensions', img);
  const { planes, height, width, channels } = p;

  const pixelMatches = (r: number, c: number, refR: number, refC: number): boolean => {
    for (let ch = 0; ch < channels; ch++) {
      if (Math.abs(planes[ch][r][c] - planes[ch][refR][refC]) > tol) return false;
    }
    return true;
  };

  let top = 0;
  while (top < height) {
    let uniform = true;
    for (let c = 0; c < width; c++) {
      if (!pixelMatches(top, c, 0, 0)) {
        uniform = false;
        break;
      }
    }
    if (!uniform) break;
    top++;
  }
  if (top === height) {
    // Completely uniform image
    return [
      [width, 0],
      [0, height],
    ];
  }

  let bottom = 0;
  while (bottom < height - top) {
    const r = height - 1 - bottom;
    let uniform = true;
    for (let c = 0; c < width; c++) {
      if (!pixelMatches(r, c, height - 1, 0)) {
        uniform = false;
        break;
      }
    }
    if (!uniform) break;
    bottom++;
  }

  let left = 0;
  while (left < width) {
    let uniform = true;
    for (let r = top; r < height - bottom; r++) {
      if (!pixelMatches(r, left, top, 0)) {
        uniform = false;
        break;
      }
    }
    if (!uniform) break;
    left++;
  }

  let right = 0;
  while (right < width - left) {
    const c = width - 1 - right;
    let uniform = true;
    for (let r = top; r < height - bottom; r++) {
      if (!pixelMatches(r, c, top, width - 1)) {
        uniform = false;
        break;
      }
    }
    if (!uniform) break;
    right++;
  }

  return [
    [left, right],
    [bottom, top],
  ];
}

// ===========================================================================
// Rows 7, 15, 27, 29, 31, 51: Dilation, Erosion, Closing, BottomHatTransform, FillingTransform, HitMissTransform
// ===========================================================================

function buildStructuringOffsets(
  name: string,
  radiusOrKernel: number | readonly (readonly number[])[] | undefined
): [number, number][] {
  if (radiusOrKernel === undefined) {
    const out: [number, number][] = [];
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) out.push([dr, dc]);
    }
    return out;
  }
  if (typeof radiusOrKernel === 'number') {
    if (!Number.isInteger(radiusOrKernel) || radiusOrKernel < 0) {
      throw new RangeError(`${name}: radius must be a non-negative integer`);
    }
    const out: [number, number][] = [];
    for (let dr = -radiusOrKernel; dr <= radiusOrKernel; dr++) {
      for (let dc = -radiusOrKernel; dc <= radiusOrKernel; dc++) out.push([dr, dc]);
    }
    return out;
  }
  const k = extractGray2D(name, radiusOrKernel);
  const kh = k.length;
  const kw = k[0].length;
  const cr = Math.floor(kh / 2);
  const cc = Math.floor(kw / 2);
  const out: [number, number][] = [];
  for (let r = 0; r < kh; r++) {
    for (let c = 0; c < kw; c++) {
      if (k[r][c] !== 0) out.push([r - cr, c - cc]);
    }
  }
  if (out.length === 0) {
    throw new RangeError(`${name}: structuring element must contain at least one non-zero entry`);
  }
  return out;
}

function morph2DPlane(
  plane: readonly (readonly number[])[],
  offsets: readonly [number, number][],
  isDilation: boolean
): number[][] {
  const h = plane.length;
  const w = plane[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let best = isDilation ? -Infinity : Infinity;
      for (let i = 0; i < offsets.length; i++) {
        const nr = r + offsets[i][0];
        const nc = c + offsets[i][1];
        if (nr < 0 || nr >= h || nc < 0 || nc >= w) continue;
        const v = plane[nr][nc];
        if (isDilation ? v > best : v < best) best = v;
      }
      out[r][c] = best;
    }
  }
  return out;
}

/**
 * Grayscale or binary morphological dilation (`Wolfram: Dilation`).
 *
 * Replaces each pixel by the maximum value over the structuring element
 * (square of radius `r`, default `1`, or explicit binary kernel matrix).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param radiusOrKernel - Integer radius (default `1`) or 2-D binary structuring kernel.
 */
export function Dilation(
  img: Image2DInput,
  radiusOrKernel?: number | readonly (readonly number[])[]
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('Dilation', img);
  const offsets = buildStructuringOffsets('Dilation', radiusOrKernel);
  const outPlanes = p.planes.map((plane) => morph2DPlane(plane, offsets, true));
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Grayscale or binary morphological erosion (`Wolfram: Erosion`).
 *
 * Replaces each pixel by the minimum value over the structuring element
 * (square of radius `r`, default `1`, or explicit binary kernel matrix).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param radiusOrKernel - Integer radius (default `1`) or 2-D binary structuring kernel.
 */
export function Erosion(
  img: Image2DInput,
  radiusOrKernel?: number | readonly (readonly number[])[]
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('Erosion', img);
  const offsets = buildStructuringOffsets('Erosion', radiusOrKernel);
  const outPlanes = p.planes.map((plane) => morph2DPlane(plane, offsets, false));
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Grayscale or binary morphological closing: erosion of dilation (`Wolfram: Closing`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param radiusOrKernel - Integer radius (default `1`) or 2-D binary structuring kernel.
 */
export function Closing(
  img: Image2DInput,
  radiusOrKernel?: number | readonly (readonly number[])[]
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('Closing', img);
  const offsets = buildStructuringOffsets('Closing', radiusOrKernel);
  const outPlanes = p.planes.map((plane) =>
    morph2DPlane(morph2DPlane(plane, offsets, true), offsets, false)
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Morphological bottom-hat transform: `Closing(img) − img`
 * (`Wolfram: BottomHatTransform`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param radiusOrKernel - Integer radius (default `1`) or 2-D binary structuring kernel.
 */
export function BottomHatTransform(
  img: Image2DInput,
  radiusOrKernel?: number | readonly (readonly number[])[]
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('BottomHatTransform', img);
  const offsets = buildStructuringOffsets('BottomHatTransform', radiusOrKernel);
  const outPlanes = p.planes.map((plane) => {
    const closed = morph2DPlane(morph2DPlane(plane, offsets, true), offsets, false);
    return closed.map((row, r) => row.map((v, c) => v - plane[r][c]));
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Morphological hole-filling transform via geodesic reconstruction by erosion
 * (`Wolfram: FillingTransform`).
 *
 * Fills dark regional basins/holes not connected to the image border while
 * preserving exterior intensities. Works on both binary and grayscale images.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param markers - Optional binary marker mask specifying which holes to fill.
 */
export function FillingTransform(
  img: Image2DInput,
  markers?: readonly (readonly number[])[]
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('FillingTransform', img);
  const mMask = markers !== undefined ? extractGray2D('FillingTransform', markers) : null;
  if (mMask !== null && (mMask.length !== p.height || mMask[0].length !== p.width)) {
    throw new RangeError('FillingTransform: markers shape must match image dimensions');
  }
  const nbrs: readonly [number, number][] = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  const fillPlane = (plane: number[][]): number[][] => {
    const h = plane.length;
    const w = plane[0].length;
    let maxVal = -Infinity;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (plane[r][c] > maxVal) maxVal = plane[r][c];
      }
    }
    let cur: number[][] = Array.from({ length: h }, (_, r) =>
      Array.from({ length: w }, (_, c) => {
        const isBorder = r === 0 || r === h - 1 || c === 0 || c === w - 1;
        if (mMask !== null) {
          return mMask[r][c] > 0 ? maxVal : plane[r][c];
        }
        return isBorder ? plane[r][c] : maxVal;
      })
    );
    const maxIter = h * w + 4;
    for (let iter = 0; iter < maxIter; iter++) {
      let changed = false;
      const next: number[][] = Array.from({ length: h }, () => new Array<number>(w));
      for (let r = 0; r < h; r++) {
        for (let c = 0; c < w; c++) {
          let m = cur[r][c];
          for (let d = 0; d < 4; d++) {
            const nr = r + nbrs[d][0];
            const nc = c + nbrs[d][1];
            if (nr >= 0 && nr < h && nc >= 0 && nc < w && cur[nr][nc] < m) {
              m = cur[nr][nc];
            }
          }
          const clamped = m > plane[r][c] ? m : plane[r][c];
          next[r][c] = clamped;
          if (clamped !== cur[r][c]) changed = true;
        }
      }
      cur = next;
      if (!changed) break;
    }
    return cur;
  };

  const outPlanes = p.planes.map(fillPlane);
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Binary hit-or-miss morphological transform (`Wolfram: HitMissTransform`).
 *
 * Accepts either a single ternary structuring matrix (`+1` = hit foreground,
 * `-1` = miss background, `0` = don't care) or an explicit pair
 * `(hitKernel, missKernel)` of binary masks (`1` = required, `0` = don't care).
 *
 * @param img - 2-D binary image or `ImageObject`.
 * @param kernel1 - Ternary hit/miss kernel or binary hit kernel.
 * @param kernel2 - Optional binary miss kernel (when `kernel1` is binary).
 */
export function HitMissTransform(
  img: Image2DInput,
  kernel1: readonly (readonly number[])[],
  kernel2?: readonly (readonly number[])[]
): number[][] {
  const g = extractGray2D('HitMissTransform', img);
  const k1 = extractGray2D('HitMissTransform', kernel1);
  const kh = k1.length;
  const kw = k1[0].length;
  const k2 = kernel2 !== undefined ? extractGray2D('HitMissTransform', kernel2) : null;
  if (k2 !== null && (k2.length !== kh || k2[0].length !== kw)) {
    throw new RangeError('HitMissTransform: kernel1 and kernel2 must have identical shape');
  }
  const cr = Math.floor(kh / 2);
  const cc = Math.floor(kw / 2);
  const hits: [number, number][] = [];
  const misses: [number, number][] = [];
  for (let r = 0; r < kh; r++) {
    for (let c = 0; c < kw; c++) {
      if (k2 !== null) {
        if (k1[r][c] > 0) hits.push([r - cr, c - cc]);
        if (k2[r][c] > 0) misses.push([r - cr, c - cc]);
      } else {
        if (k1[r][c] > 0) hits.push([r - cr, c - cc]);
        else if (k1[r][c] < 0) misses.push([r - cr, c - cc]);
      }
    }
  }
  const h = g.length;
  const w = g[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      let ok = true;
      for (let i = 0; i < hits.length; i++) {
        const nr = r + hits[i][0];
        const nc = c + hits[i][1];
        if (nr < 0 || nr >= h || nc < 0 || nc >= w || !(g[nr][nc] > 0)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      for (let i = 0; i < misses.length; i++) {
        const nr = r + misses[i][0];
        const nc = c + misses[i][1];
        if (nr >= 0 && nr < h && nc >= 0 && nc < w && g[nr][nc] > 0) {
          ok = false;
          break;
        }
      }
      if (ok) out[r][c] = 1;
    }
  }
  return out;
}

// ===========================================================================
// Rows 8, 13, 18, 19, 22, 24, 25, 26: BrightnessEqualize, ChanVeseBinarize, ColorRules, CommonestFilter, CornerNeighbors, CurrentImage, CurvatureFlowFilter, Darker
// ===========================================================================

/**
 * Flat-field illumination brightness equalization (`Wolfram: BrightnessEqualize`).
 *
 * Estimates the low-frequency illumination background with a wide Gaussian filter
 * and normalizes each pixel to flatten non-uniform lighting while preserving the
 * global mean intensity.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param opts - Optional `{ sigma }`.
 */
export function BrightnessEqualize(
  img: Image2DInput,
  opts?: BrightnessEqualizeOptions
): number[][] | number[][][] | ImageObject {
  const p = extractPlanes('BrightnessEqualize', img);
  const sigma = opts?.sigma ?? Math.max(3, Math.min(p.height, p.width) / 4);
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || !(sigma > 0)) {
    throw new RangeError('BrightnessEqualize: sigma must be a finite positive number');
  }
  const radius = Math.max(1, Math.min(32, Math.floor(3 * sigma + 0.5)));
  const gk = gaussianKernel1d(sigma, 0, radius);

  const outPlanes = p.planes.map((plane) => {
    const buf = toNdBuffer('BrightnessEqualize', plane);
    const b1 = correlate1dBuffer(buf, gk, 0, 'reflect', 0, 0);
    const b2 = correlate1dBuffer(b1, gk, 1, 'reflect', 0, 0);
    const bg = bufferTo2D(b2);
    let sumBg = 0;
    for (let i = 0; i < b2.data.length; i++) sumBg += b2.data[i];
    const meanBg = sumBg / Math.max(1, b2.data.length);
    return plane.map((row, r) =>
      row.map((v, c) => {
        const denom = Math.abs(bg[r][c]) > 1e-12 ? bg[r][c] : 1;
        return (v * meanBg) / denom;
      })
    );
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Chan–Vese active-contour level-set binarization (`Wolfram: ChanVeseBinarize`).
 *
 * Minimizes the two-phase piecewise-constant Mumford–Shah energy
 * `μ·Length + λ₁∫_{φ>=0}(I − c₁)² + λ₂∫_{φ<0}(I − c₂)²` and returns a `0 | 1`
 * foreground mask.
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ mu, lambda1, lambda2, maxIterations, tol }`.
 */
export function ChanVeseBinarize(img: Image2DInput, opts?: ChanVeseOptions): number[][] {
  const g = extractGray2D('ChanVeseBinarize', img);
  const h = g.length;
  const w = g[0].length;
  const mu = opts?.mu ?? 0.1;
  const l1 = opts?.lambda1 ?? 1.0;
  const l2 = opts?.lambda2 ?? 1.0;
  const maxIter = opts?.maxIterations ?? 50;
  const tol = opts?.tol ?? 1e-4;
  if (mu < 0 || l1 <= 0 || l2 <= 0 || !Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('ChanVeseBinarize: invalid optimization parameters');
  }

  // Normalize intensity into [0, 1] for scale-independent energy weights
  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (g[r][c] < minV) minV = g[r][c];
      if (g[r][c] > maxV) maxV = g[r][c];
    }
  }
  const span = maxV > minV ? maxV - minV : 1;
  const norm = g.map((row) => row.map((v) => (v - minV) / span));

  // Initialize level set phi from Otsu threshold (gives fast, consistent phase polarity)
  const t0 = (FindThreshold(g, { method: 'Otsu' }) - minV) / span;
  let phi: number[][] = Array.from({ length: h }, (_, r) =>
    Array.from({ length: w }, (_, c) => (norm[r][c] >= t0 ? 1.0 : -1.0))
  );
  const dt = 0.5;
  const eps = 1.0;

  for (let iter = 0; iter < maxIter; iter++) {
    let sumIn = 0;
    let cntIn = 0;
    let sumOut = 0;
    let cntOut = 0;
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        if (phi[r][c] >= 0) {
          sumIn += norm[r][c];
          cntIn++;
        } else {
          sumOut += norm[r][c];
          cntOut++;
        }
      }
    }
    const c1 = cntIn > 0 ? sumIn / cntIn : 1;
    const c2 = cntOut > 0 ? sumOut / cntOut : 0;

    let diffSq = 0;
    const next: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let r = 0; r < h; r++) {
      const rm = Math.max(0, r - 1);
      const rp = Math.min(h - 1, r + 1);
      for (let c = 0; c < w; c++) {
        const cm = Math.max(0, c - 1);
        const cp = Math.min(w - 1, c + 1);
        const p = phi[r][c];
        const px = 0.5 * (phi[r][cp] - phi[r][cm]);
        const py = 0.5 * (phi[rp][c] - phi[rm][c]);
        const pxx = phi[r][cp] - 2 * p + phi[r][cm];
        const pyy = phi[rp][c] - 2 * p + phi[rm][c];
        const pxy = 0.25 * (phi[rp][cp] - phi[rp][cm] - phi[rm][cp] + phi[rm][cm]);
        const grad2 = px * px + py * py;
        const curv =
          grad2 > 1e-12 ? (pxx * py * py - 2 * px * py * pxy + pyy * px * px) / grad2 ** 1.5 : 0;
        const dirac = eps / (Math.PI * (eps * eps + p * p));
        const dIn = norm[r][c] - c1;
        const dOut = norm[r][c] - c2;
        const upd = p + dt * dirac * (mu * curv - l1 * dIn * dIn + l2 * dOut * dOut);
        next[r][c] = Math.max(-5, Math.min(5, upd));
        const d = next[r][c] - p;
        diffSq += d * d;
      }
    }
    phi = next;
    if (Math.sqrt(diffSq / (h * w)) < tol) break;
  }

  return phi.map((row) => row.map((v) => (v >= 0 ? 1 : 0)));
}

/**
 * Create a label-to-RGB colorization rules descriptor (`Wolfram: ColorRules`).
 *
 * Accepts either a record `{ [label]: [r, g, b] }` or array of `[label, [r, g, b]]`
 * pairs and returns a {@link ColorRulesSpec} with an `.apply(labels)` method.
 *
 * @param rules - Label-to-RGB mapping entries.
 */
export function ColorRules(
  rules:
    | Readonly<Record<string, readonly [number, number, number]>>
    | readonly (readonly [number, readonly [number, number, number]])[]
): ColorRulesSpec {
  const map = new Map<number, readonly [number, number, number]>();
  const addEntry = (lbl: number, rgb: readonly [number, number, number]): void => {
    if (!Number.isFinite(lbl)) throw new RangeError('ColorRules: label must be finite');
    if (
      !Array.isArray(rgb) ||
      rgb.length !== 3 ||
      rgb.some((c) => typeof c !== 'number' || !Number.isFinite(c))
    ) {
      throw new TypeError('ColorRules: each color must be a finite [r, g, b] triple');
    }
    map.set(lbl, [rgb[0], rgb[1], rgb[2]]);
  };
  if (Array.isArray(rules)) {
    for (let i = 0; i < rules.length; i++) {
      addEntry(rules[i][0], rules[i][1]);
    }
  } else if (typeof rules === 'object' && rules !== null) {
    for (const [k, v] of Object.entries(rules)) {
      addEntry(Number(k), v);
    }
  } else {
    throw new TypeError('ColorRules: rules must be an object or array of [label, [r,g,b]] pairs');
  }

  return {
    kind: 'ColorRules',
    rules: map,
    apply: (
      labels: readonly (readonly number[])[],
      defaultColor: readonly [number, number, number] = [0, 0, 0]
    ): number[][][] => {
      const g = extractGray2D('ColorRules.apply', labels);
      return g.map((row) =>
        row.map((lbl) => {
          const hit = map.get(lbl);
          return hit
            ? [hit[0], hit[1], hit[2]]
            : [defaultColor[0], defaultColor[1], defaultColor[2]];
        })
      );
    },
  };
}

/**
 * Mode (most frequent value) neighborhood filter (`Wolfram: CommonestFilter`).
 *
 * Replaces each pixel with the mode of its `(2r + 1) × (2r + 1)` neighborhood
 * (ties broken deterministically by smallest value).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 */
export function CommonestFilter(img: Image2DInput, r = 1): number[][] | number[][][] | ImageObject {
  if (!Number.isInteger(r) || r < 0) {
    throw new RangeError('CommonestFilter: radius r must be a non-negative integer');
  }
  const p = extractPlanes('CommonestFilter', img);
  const filterPlane = (plane: number[][]): number[][] => {
    const h = plane.length;
    const w = plane[0].length;
    const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        const counts = new Map<number, number>();
        let bestVal = plane[row][col];
        let bestCount = 0;
        for (let dr = -r; dr <= r; dr++) {
          const nr = row + dr;
          if (nr < 0 || nr >= h) continue;
          for (let dc = -r; dc <= r; dc++) {
            const nc = col + dc;
            if (nc < 0 || nc >= w) continue;
            const v = plane[nr][nc];
            const cnt = (counts.get(v) ?? 0) + 1;
            counts.set(v, cnt);
            if (cnt > bestCount || (cnt === bestCount && v < bestVal)) {
              bestCount = cnt;
              bestVal = v;
            }
          }
        }
        out[row][col] = bestVal;
      }
    }
    return out;
  };
  const outPlanes = p.planes.map(filterPlane);
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Construct a connectivity descriptor specifying whether diagonal corner
 * neighbors are included (`Wolfram: CornerNeighbors`).
 *
 * @param enabled - `true` (default: 8-connected 2-D / 26-connected 3-D) or `false` (4 / 6).
 */
export function CornerNeighbors(enabled = true): CornerNeighborsSpec {
  if (typeof enabled !== 'boolean') {
    throw new TypeError('CornerNeighbors: enabled must be a boolean');
  }
  return {
    kind: 'CornerNeighbors',
    enabled,
    connectivity2D: enabled ? 8 : 4,
    connectivity3D: enabled ? 26 : 6,
  };
}

/**
 * Capture or wrap the current image frame (`Wolfram: CurrentImage`).
 *
 * In headless JavaScript/Node environments without a hardware camera device,
 * pass a 2-D/3-D pixel buffer or `ImageObject` as `source` to wrap it as an
 * `ImageObject`; calling with no source throws a descriptive `Error`.
 *
 * @param source - Optional 2-D/3-D pixel frame buffer or `ImageObject`.
 */
export function CurrentImage(source?: Image2DInput): ImageObject {
  if (source === undefined) {
    throw new Error(
      'CurrentImage: no camera capture device is attached in this environment; pass a pixel array or ImageObject'
    );
  }
  const p = extractPlanes('CurrentImage', source);
  return assemblePlanes(p.planes, true, p.colorSpace);
}

/**
 * Mean-curvature flow edge-preserving smoothing PDE (`Wolfram: CurvatureFlowFilter`).
 *
 * Integrates `∂I/∂t = |∇I| div(∇I / |∇I|)` up to total pseudo-time `t` (default `1.0`).
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param t - Total diffusion time `>= 0` (default `1.0`).
 * @param opts - Optional `{ stepSize }`.
 */
export function CurvatureFlowFilter(
  img: Image2DInput,
  t = 1.0,
  opts?: CurvatureFlowOptions
): number[][] | number[][][] | ImageObject {
  if (typeof t !== 'number' || !Number.isFinite(t) || t < 0) {
    throw new RangeError('CurvatureFlowFilter: t must be a finite non-negative number');
  }
  const p = extractPlanes('CurvatureFlowFilter', img);
  if (t === 0) return assemblePlanes(p.planes, p.wasImage, p.colorSpace);
  const dtMax = Math.min(0.2, opts?.stepSize ?? 0.125);
  if (!(dtMax > 0)) throw new RangeError('CurvatureFlowFilter: stepSize must be > 0');
  const steps = Math.max(1, Math.ceil(t / dtMax));
  const dt = t / steps;

  const evolvePlane = (plane: number[][]): number[][] => {
    const h = plane.length;
    const w = plane[0].length;
    let cur = plane.map((row) => row.slice());
    for (let s = 0; s < steps; s++) {
      const next: number[][] = Array.from({ length: h }, () => new Array<number>(w));
      for (let r = 0; r < h; r++) {
        const rm = Math.max(0, r - 1);
        const rp = Math.min(h - 1, r + 1);
        for (let c = 0; c < w; c++) {
          const cm = Math.max(0, c - 1);
          const cp = Math.min(w - 1, c + 1);
          const u = cur[r][c];
          const ux = 0.5 * (cur[r][cp] - cur[r][cm]);
          const uy = 0.5 * (cur[rp][c] - cur[rm][c]);
          const uxx = cur[r][cp] - 2 * u + cur[r][cm];
          const uyy = cur[rp][c] - 2 * u + cur[rm][c];
          const uxy = 0.25 * (cur[rp][cp] - cur[rp][cm] - cur[rm][cp] + cur[rm][cm]);
          const g2 = ux * ux + uy * uy;
          const delta = g2 > 1e-12 ? (uxx * uy * uy - 2 * ux * uy * uxy + uyy * ux * ux) / g2 : 0;
          next[r][c] = u + dt * delta;
        }
      }
      cur = next;
    }
    return cur;
  };

  const outPlanes = p.planes.map(evolvePlane);
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Darken an RGB/RGBA color triple or image toward black by fraction `amount`
 * (`Wolfram: Darker`, default `amount = 1/3`).
 *
 * Multiplies color channels by `1 − amount` while leaving any alpha channel untouched.
 *
 * @param colorOrImg - `[r, g, b]`, `[r, g, b, a]`, 2-D/3-D image, or `ImageObject`.
 * @param amount - Darkening fraction in `[0, 1]` (default `1 / 3`).
 */
export function Darker(
  colorOrImg: readonly number[] | Image2DInput,
  amount = 1 / 3
): number[] | number[][] | number[][][] | ImageObject {
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0 || amount > 1) {
    throw new RangeError('Darker: amount must be finite and in [0, 1]');
  }
  const scale = 1 - amount;
  if (isNumeric1D(colorOrImg)) {
    return colorOrImg.map((v, idx) => {
      if (typeof v !== 'number') throw new TypeError('Darker: color components must be numbers');
      return idx === 3 && colorOrImg.length === 4 ? v : v * scale;
    });
  }
  const p = extractPlanes('Darker', colorOrImg);
  const outPlanes = p.planes.map((plane, ch) =>
    ch === 3 && p.channels === 4
      ? plane.map((row) => row.slice())
      : plane.map((row) => row.map((v) => v * scale))
  );
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

// ===========================================================================
// Rows 32, 33, 38, 46, 47, 50: FindThreshold, FourierDCTFilter, GaborFilter, GradientOrientationFilter, HarmonicMeanFilter, HistogramTransform
// ===========================================================================

/**
 * Automatic intensity threshold estimation (`Wolfram: FindThreshold`).
 *
 * Supports `'Otsu'` (default), `'Entropy'` (Kapur), `'Cluster'` (Ridler–Calvard),
 * `'Mean'`, `'Median'`, and `'MinimumError'` (Kittler–Illingworth).
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param opts - Optional `{ method, bins }`.
 */
export function FindThreshold(img: Image2DInput, opts?: FindThresholdOptions): number {
  const g = extractGray2D('FindThreshold', img);
  const method = opts?.method ?? 'Otsu';
  const bins = opts?.bins ?? 256;
  if (!Number.isInteger(bins) || bins < 2) {
    throw new RangeError('FindThreshold: bins must be an integer >= 2');
  }
  const flat: number[] = [];
  let minV = Infinity;
  let maxV = -Infinity;
  for (let r = 0; r < g.length; r++) {
    for (let c = 0; c < g[0].length; c++) {
      const v = g[r][c];
      if (!Number.isFinite(v))
        throw new RangeError('FindThreshold: image must contain finite values');
      flat.push(v);
      if (v < minV) minV = v;
      if (v > maxV) maxV = v;
    }
  }
  if (minV === maxV) return minV;

  if (method === 'Mean') {
    let s = 0;
    for (let i = 0; i < flat.length; i++) s += flat[i];
    return s / flat.length;
  }
  if (method === 'Median') {
    const sorted = flat.slice().sort((a, b) => a - b);
    const m = sorted.length >> 1;
    return sorted.length % 2 === 1 ? sorted[m] : 0.5 * (sorted[m - 1] + sorted[m]);
  }
  if (method === 'Cluster') {
    let t = 0.5 * (minV + maxV);
    for (let iter = 0; iter < 100; iter++) {
      let s0 = 0;
      let c0 = 0;
      let s1 = 0;
      let c1 = 0;
      for (let i = 0; i < flat.length; i++) {
        if (flat[i] <= t) {
          s0 += flat[i];
          c0++;
        } else {
          s1 += flat[i];
          c1++;
        }
      }
      if (c0 === 0 || c1 === 0) break;
      const next = 0.5 * (s0 / c0 + s1 / c1);
      if (Math.abs(next - t) <= 1e-12 * Math.max(1, maxV - minV)) return next;
      t = next;
    }
    return t;
  }

  // Build normalized histogram with bin centers
  const counts = new Float64Array(bins);
  const scale = bins / (maxV - minV);
  for (let i = 0; i < flat.length; i++) {
    let b = Math.floor((flat[i] - minV) * scale);
    if (b >= bins) b = bins - 1;
    counts[b]++;
  }
  const n = flat.length;
  const prob = new Float64Array(bins);
  const centers = new Float64Array(bins);
  const bw = (maxV - minV) / bins;
  for (let i = 0; i < bins; i++) {
    prob[i] = counts[i] / n;
    centers[i] = minV + (i + 0.5) * bw;
  }

  if (method === 'Otsu') {
    let totalMean = 0;
    for (let i = 0; i < bins; i++) totalMean += prob[i] * centers[i];
    let w0 = 0;
    let m0Acc = 0;
    let bestVar = -1;
    let bestIdx = 0;
    for (let i = 0; i < bins - 1; i++) {
      w0 += prob[i];
      m0Acc += prob[i] * centers[i];
      const w1 = 1 - w0;
      if (w0 <= 0 || w1 <= 0) continue;
      const m0 = m0Acc / w0;
      const m1 = (totalMean - m0Acc) / w1;
      const between = w0 * w1 * (m0 - m1) * (m0 - m1);
      if (between > bestVar) {
        bestVar = between;
        bestIdx = i;
      }
    }
    return centers[bestIdx];
  }

  if (method === 'Entropy') {
    let bestH = -Infinity;
    let bestIdx = 0;
    for (let t = 0; t < bins - 1; t++) {
      let w0 = 0;
      for (let i = 0; i <= t; i++) w0 += prob[i];
      const w1 = 1 - w0;
      if (w0 <= 0 || w1 <= 0) continue;
      let h0 = 0;
      for (let i = 0; i <= t; i++) {
        if (prob[i] > 0) {
          const p0 = prob[i] / w0;
          h0 -= p0 * Math.log(p0);
        }
      }
      let h1 = 0;
      for (let i = t + 1; i < bins; i++) {
        if (prob[i] > 0) {
          const p1 = prob[i] / w1;
          h1 -= p1 * Math.log(p1);
        }
      }
      if (h0 + h1 > bestH) {
        bestH = h0 + h1;
        bestIdx = t;
      }
    }
    return centers[bestIdx];
  }

  if (method === 'MinimumError') {
    let bestJ = Infinity;
    let bestIdx = 0;
    for (let t = 0; t < bins - 1; t++) {
      let w0 = 0;
      let m0 = 0;
      for (let i = 0; i <= t; i++) {
        w0 += prob[i];
        m0 += prob[i] * centers[i];
      }
      const w1 = 1 - w0;
      if (w0 <= 0 || w1 <= 0) continue;
      m0 /= w0;
      let m1 = 0;
      for (let i = t + 1; i < bins; i++) m1 += prob[i] * centers[i];
      m1 /= w1;
      let v0 = 0;
      for (let i = 0; i <= t; i++) v0 += prob[i] * (centers[i] - m0) ** 2;
      v0 /= w0;
      let v1 = 0;
      for (let i = t + 1; i < bins; i++) v1 += prob[i] * (centers[i] - m1) ** 2;
      v1 /= w1;
      if (v0 <= 1e-15 || v1 <= 1e-15) continue;
      const j =
        1 +
        2 * (w0 * Math.log(Math.sqrt(v0)) + w1 * Math.log(Math.sqrt(v1))) -
        2 * (w0 * Math.log(w0) + w1 * Math.log(w1));
      if (j < bestJ) {
        bestJ = j;
        bestIdx = t;
      }
    }
    return centers[bestIdx];
  }

  throw new RangeError(`FindThreshold: unknown method "${String(method)}"`);
}

function dct1dOrtho(x: Float64Array): Float64Array {
  const n = x.length;
  const out = new Float64Array(n);
  const s0 = Math.sqrt(1 / n);
  const sK = Math.sqrt(2 / n);
  for (let k = 0; k < n; k++) {
    let sum = 0;
    const factor = (Math.PI * k) / n;
    for (let i = 0; i < n; i++) {
      sum += x[i] * Math.cos(factor * (i + 0.5));
    }
    out[k] = (k === 0 ? s0 : sK) * sum;
  }
  return out;
}

function idct1dOrtho(c: Float64Array): Float64Array {
  const n = c.length;
  const out = new Float64Array(n);
  const s0 = Math.sqrt(1 / n);
  const sK = Math.sqrt(2 / n);
  for (let i = 0; i < n; i++) {
    let sum = s0 * c[0];
    const base = (Math.PI * (i + 0.5)) / n;
    for (let k = 1; k < n; k++) {
      sum += sK * c[k] * Math.cos(base * k);
    }
    out[i] = sum;
  }
  return out;
}

function dct2dPlane(plane: number[][], inverse: boolean): number[][] {
  const h = plane.length;
  const w = plane[0].length;
  const fn = inverse ? idct1dOrtho : dct1dOrtho;
  const tmp: number[][] = Array.from({ length: h }, (_, r) => {
    const row = new Float64Array(plane[r]);
    return Array.from(fn(row));
  });
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  const col = new Float64Array(h);
  for (let c = 0; c < w; c++) {
    for (let r = 0; r < h; r++) col[r] = tmp[r][c];
    const res = fn(col);
    for (let r = 0; r < h; r++) out[r][c] = res[r];
  }
  return out;
}

/**
 * 2-D discrete cosine transform shrinkage filter (`Wolfram: FourierDCTFilter`).
 *
 * Computes the orthonormal 2-D Type-II DCT, zeroes (hard) or shrinks (soft)
 * coefficients whose magnitude is below `thresh` (`>= 0`, default `0.05`), and
 * inverts back to the spatial domain.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param thresh - Non-negative threshold magnitude (default `0.05`).
 * @param opts - Optional `{ mode: 'hard' | 'soft' }`.
 */
export function FourierDCTFilter(
  img: Image2DInput,
  thresh = 0.05,
  opts?: DCTFilterOptions
): number[][] | number[][][] | ImageObject {
  if (typeof thresh !== 'number' || !Number.isFinite(thresh) || thresh < 0) {
    throw new RangeError('FourierDCTFilter: thresh must be a finite non-negative number');
  }
  const mode = opts?.mode ?? 'hard';
  if (mode !== 'hard' && mode !== 'soft') {
    throw new RangeError("FourierDCTFilter: mode must be 'hard' or 'soft'");
  }
  const p = extractPlanes('FourierDCTFilter', img);
  const outPlanes = p.planes.map((plane) => {
    const coeffs = dct2dPlane(plane, false);
    const filtered = coeffs.map((row) =>
      row.map((v) => {
        const av = Math.abs(v);
        if (av < thresh) return 0;
        return mode === 'soft' ? Math.sign(v) * (av - thresh) : v;
      })
    );
    return dct2dPlane(filtered, true);
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * 2-D Gabor wave-packet convolution filter (`Wolfram: GaborFilter`).
 *
 * Convolves `img` with a 2-D Gaussian-windowed sinusoidal Gabor kernel of radius
 * `radius` and wave vector `[kx, ky]`.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param radius - Positive integer kernel half-width (default `3`).
 * @param waveVector - 2-D spatial frequency `[kx, ky]` in rad/pixel (default `[0.5, 0]`).
 * @param opts - Optional `{ sigma, phase, response }`.
 */
export function GaborFilter(
  img: Image2DInput,
  radius = 3,
  waveVector: readonly [number, number] = [0.5, 0],
  opts?: GaborFilterOptions
): number[][] | number[][][] | ImageObject {
  if (!Number.isInteger(radius) || radius < 1) {
    throw new RangeError('GaborFilter: radius must be a positive integer');
  }
  if (!Array.isArray(waveVector) || waveVector.length !== 2) {
    throw new TypeError('GaborFilter: waveVector must be a [kx, ky] pair');
  }
  const [kx, ky] = waveVector;
  if (!Number.isFinite(kx) || !Number.isFinite(ky)) {
    throw new RangeError('GaborFilter: waveVector elements must be finite');
  }
  const sigma = opts?.sigma ?? radius / 2;
  if (typeof sigma !== 'number' || !Number.isFinite(sigma) || !(sigma > 0)) {
    throw new RangeError('GaborFilter: sigma must be finite and > 0');
  }
  const phase = opts?.phase ?? 0;
  const response = opts?.response ?? 'real';
  const size = 2 * radius + 1;
  const kReal: number[][] = Array.from({ length: size }, () => new Array<number>(size));
  const kImag: number[][] = Array.from({ length: size }, () => new Array<number>(size));
  const twoSig2 = 2 * sigma * sigma;
  let envSum = 0;
  for (let r = 0; r < size; r++) {
    const dy = r - radius;
    for (let c = 0; c < size; c++) {
      const dx = c - radius;
      const env = Math.exp(-(dx * dx + dy * dy) / twoSig2);
      envSum += env;
      const arg = kx * dx + ky * dy + phase;
      kReal[r][c] = env * Math.cos(arg);
      kImag[r][c] = env * Math.sin(arg);
    }
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      kReal[r][c] /= envSum;
      kImag[r][c] /= envSum;
    }
  }

  const p = extractPlanes('GaborFilter', img);
  const outPlanes = p.planes.map((plane) => {
    if (response === 'real') return convolve2DPlain(plane, kReal, 'reflect', 0);
    if (response === 'imaginary') return convolve2DPlain(plane, kImag, 'reflect', 0);
    const re = convolve2DPlain(plane, kReal, 'reflect', 0);
    const im = convolve2DPlain(plane, kImag, 'reflect', 0);
    return re.map((row, r) => row.map((v, c) => Math.hypot(v, im[r][c])));
  });
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Local gradient orientation angle `atan2(Gy, Gx) ∈ (−π, π]` via Gaussian
 * first derivatives (`Wolfram: GradientOrientationFilter`).
 *
 * @param img - Input 2-D image or `ImageObject`.
 * @param r - Positive Gaussian derivative scale `σ` (default `1.0`).
 */
export function GradientOrientationFilter(img: Image2DInput, r = 1.0): number[][] {
  if (typeof r !== 'number' || !Number.isFinite(r) || !(r > 0)) {
    throw new RangeError('GradientOrientationFilter: scale r must be finite and > 0');
  }
  const g = extractGray2D('GradientOrientationFilter', img);
  const buf = toNdBuffer('GradientOrientationFilter', g);
  const rad = Math.max(1, Math.floor(4 * r + 0.5));
  const k0 = gaussianKernel1d(r, 0, rad);
  const k1 = gaussianKernel1d(r, 1, rad);
  const gxBuf = correlate1dBuffer(
    correlate1dBuffer(buf, k0, 0, 'reflect', 0, 0),
    k1,
    1,
    'reflect',
    0,
    0
  );
  const gyBuf = correlate1dBuffer(
    correlate1dBuffer(buf, k1, 0, 'reflect', 0, 0),
    k0,
    1,
    'reflect',
    0,
    0
  );
  const h = g.length;
  const w = g[0].length;
  const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const idx = row * w + col;
      out[row][col] = Math.atan2(gyBuf.data[idx], gxBuf.data[idx]);
    }
  }
  return out;
}

/**
 * Harmonic-mean spatial filter (`Wolfram: HarmonicMeanFilter`).
 *
 * Replaces each pixel by `N / Σ(1 / I_j)` over its `(2r + 1) × (2r + 1)` window.
 * If any pixel in the neighborhood is `0`, outputs `0`.
 *
 * @param img - Input 2-D/3-D image or `ImageObject`.
 * @param r - Non-negative integer neighborhood radius (default `1`).
 */
export function HarmonicMeanFilter(
  img: Image2DInput,
  r = 1
): number[][] | number[][][] | ImageObject {
  if (!Number.isInteger(r) || r < 0) {
    throw new RangeError('HarmonicMeanFilter: radius r must be a non-negative integer');
  }
  const p = extractPlanes('HarmonicMeanFilter', img);
  const filterPlane = (plane: number[][]): number[][] => {
    const h = plane.length;
    const w = plane[0].length;
    const out: number[][] = Array.from({ length: h }, () => new Array<number>(w));
    for (let row = 0; row < h; row++) {
      for (let col = 0; col < w; col++) {
        let invSum = 0;
        let count = 0;
        let hasZero = false;
        for (let dr = -r; dr <= r; dr++) {
          const nr = row + dr;
          if (nr < 0 || nr >= h) continue;
          for (let dc = -r; dc <= r; dc++) {
            const nc = col + dc;
            if (nc < 0 || nc >= w) continue;
            const v = plane[nr][nc];
            if (v === 0) {
              hasZero = true;
              break;
            }
            invSum += 1 / v;
            count++;
          }
          if (hasZero) break;
        }
        out[row][col] = hasZero ? 0 : count / invSum;
      }
    }
    return out;
  };
  const outPlanes = p.planes.map(filterPlane);
  return assemblePlanes(outPlanes, p.wasImage, p.colorSpace);
}

/**
 * Histogram equalization or histogram matching (`Wolfram: HistogramTransform`).
 *
 * When `target` is omitted, equalizes the image histogram onto a uniform
 * distribution. When a reference image `target` is provided, matches the empirical
 * CDF of `img` to that of `target`.
 *
 * @param img - Source 2-D/3-D image or `ImageObject`.
 * @param target - Optional reference image for histogram specification.
 */
export function HistogramTransform(
  img: Image2DInput,
  target?: Image2DInput
): number[][] | number[][][] | ImageObject {
  if (target === undefined) {
    return equalize(img);
  }
  const src = extractPlanes('HistogramTransform', img);
  const ref = extractPlanes('HistogramTransform', target);
  const matchPlane = (sPlane: number[][], rPlane: number[][]): number[][] => {
    const sFlat = sPlane.flat();
    const rFlat = rPlane.flat();
    const sSortedIdx = sFlat.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
    const rSorted = rFlat.slice().sort((a, b) => a - b);
    const nS = sFlat.length;
    const nR = rSorted.length;
    const mapped = new Float64Array(nS);
    for (let k = 0; k < nS; k++) {
      const q = nS > 1 ? k / (nS - 1) : 0.5;
      const pos = q * (nR - 1);
      const lo = Math.floor(pos);
      const hi = Math.min(nR - 1, lo + 1);
      const frac = pos - lo;
      mapped[sSortedIdx[k].i] = rSorted[lo] * (1 - frac) + rSorted[hi] * frac;
    }
    const h = sPlane.length;
    const w = sPlane[0].length;
    const out: number[][] = new Array(h);
    for (let r = 0; r < h; r++) {
      const row = new Array<number>(w);
      for (let c = 0; c < w; c++) row[c] = mapped[r * w + c];
      out[r] = row;
    }
    return out;
  };
  const outPlanes = src.planes.map((plane, ch) =>
    matchPlane(plane, ref.planes[Math.min(ch, ref.channels - 1)])
  );
  return assemblePlanes(outPlanes, src.wasImage, src.colorSpace);
}
