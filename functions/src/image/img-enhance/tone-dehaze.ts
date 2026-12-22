/**
 * Edge-aware local Laplacian filtering, local contrast manipulation, HDR tone mapping,
 * dark-channel haze removal, and low-light brightening:
 * MATLAB `locallapfilt`, `localcontrast`, `localtonemap`, `imreducehaze`, and
 * `imlocalbrighten` parity.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  clampScalar,
  extractChannel,
  flatTo2D,
  flattenND,
  is3DColorImage,
  stackChannels,
} from '../img-core/types.js';
import { padIndex } from '../img-core/boundary.js';
import { imguidedfilter } from '../img-rank/edge-preserving.js';
import { extremum1dFlat } from '../img-rank/minmax.js';

/** Options for {@link locallapfilt}. */
export interface LocallapfiltOptions {
  /** Number of intensity discretization levels for fast Aubry et al. pyramid evaluation (default `32`). */
  numIntensityLevels?: number;
}

/** Options for {@link localtonemap}. */
export interface LocaltonemapOptions {
  /** Compression strength of the HDR dynamic range in `[0, 1]` (default `0.5`). */
  rangeCompression?: number;
  /** Local contrast enhancement factor in `[-1, 1]` (default `0`). */
  enhanceContrast?: number;
}

/** Options for {@link imreducehaze}. */
export interface ImreducehazeOptions {
  /** Atmospheric light RGB triple or scalar (estimated automatically from brightest dark-channel pixels if omitted). */
  atmosphericLight?: number | readonly number[];
  /** Dark-channel patch window width (positive odd integer, default `15`). */
  patchSize?: number;
  /** Post-dehazing contrast enhancement: `'global'` (default) or `'none'`. */
  contrastEnhancement?: 'global' | 'none';
}

/** Options for {@link imlocalbrighten}. */
export interface ImlocalbrightenOptions {
  /** Whether to apply luminance-weighted alpha blending with the original image (default `false`). */
  alphaBlend?: boolean;
}

/** 5-tap Burt–Adelson Gaussian pyramid kernel `[1, 4, 6, 4, 1] / 16`. */
const PYR_KERNEL = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];

/** Downsamples a 2-D buffer by factor 2 using Burt–Adelson smoothing. */
function pyrDown2D(
  src: Float64Array,
  rows: number,
  cols: number
): { data: Float64Array; rows: number; cols: number } {
  const tmp = new Float64Array(rows * cols);
  // Horizontal pass
  for (let r = 0; r < rows; r++) {
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      let sum = 0;
      for (let k = -2; k <= 2; k++) {
        const mc = padIndex(c + k, cols, 'reflect');
        sum += src[base + mc]! * PYR_KERNEL[k + 2]!;
      }
      tmp[base + c] = sum;
    }
  }
  const outR = Math.max(1, Math.ceil(rows / 2));
  const outC = Math.max(1, Math.ceil(cols / 2));
  const out = new Float64Array(outR * outC);
  for (let r = 0; r < outR; r++) {
    const sr = Math.min(rows - 1, 2 * r);
    for (let c = 0; c < outC; c++) {
      const sc = Math.min(cols - 1, 2 * c);
      let sum = 0;
      for (let k = -2; k <= 2; k++) {
        const mr = padIndex(sr + k, rows, 'reflect');
        sum += tmp[mr * cols + sc]! * PYR_KERNEL[k + 2]!;
      }
      out[r * outC + c] = sum;
    }
  }
  return { data: out, rows: outR, cols: outC };
}

/** Upsamples a 2-D buffer to target `(tRows, tCols)` via bilinear interpolation. */
function pyrUp2D(
  src: Float64Array,
  sRows: number,
  sCols: number,
  tRows: number,
  tCols: number
): Float64Array {
  const out = new Float64Array(tRows * tCols);
  for (let r = 0; r < tRows; r++) {
    const fy = r * 0.5;
    const r0 = Math.min(sRows - 1, Math.floor(fy));
    const r1 = Math.min(sRows - 1, r0 + 1);
    const wy = fy - r0;
    const outBase = r * tCols;
    for (let c = 0; c < tCols; c++) {
      const fx = c * 0.5;
      const c0 = Math.min(sCols - 1, Math.floor(fx));
      const c1 = Math.min(sCols - 1, c0 + 1);
      const wx = fx - c0;
      const v00 = src[r0 * sCols + c0]!;
      const v01 = src[r0 * sCols + c1]!;
      const v10 = src[r1 * sCols + c0]!;
      const v11 = src[r1 * sCols + c1]!;
      out[outBase + c] = (v00 * (1 - wx) + v01 * wx) * (1 - wy) + (v10 * (1 - wx) + v11 * wx) * wy;
    }
  }
  return out;
}

/** Builds a Gaussian pyramid of `numLevels` levels. */
function buildGaussianPyramid(
  data: Float64Array,
  rows: number,
  cols: number,
  numLevels: number
): Array<{ data: Float64Array; rows: number; cols: number }> {
  const pyr: Array<{ data: Float64Array; rows: number; cols: number }> = [
    { data: new Float64Array(data), rows, cols },
  ];
  for (let lvl = 1; lvl < numLevels; lvl++) {
    const prev = pyr[lvl - 1]!;
    pyr.push(pyrDown2D(prev.data, prev.rows, prev.cols));
  }
  return pyr;
}

/** Builds a Laplacian pyramid from a Gaussian pyramid. */
function buildLaplacianPyramid(
  gPyr: ReadonlyArray<{ data: Float64Array; rows: number; cols: number }>
): Array<{ data: Float64Array; rows: number; cols: number }> {
  const numLevels = gPyr.length;
  const lPyr: Array<{ data: Float64Array; rows: number; cols: number }> = [];
  for (let lvl = 0; lvl < numLevels - 1; lvl++) {
    const curr = gPyr[lvl]!;
    const next = gPyr[lvl + 1]!;
    const up = pyrUp2D(next.data, next.rows, next.cols, curr.rows, curr.cols);
    const diff = new Float64Array(curr.data.length);
    for (let i = 0; i < diff.length; i++) {
      diff[i] = curr.data[i]! - up[i]!;
    }
    lPyr.push({ data: diff, rows: curr.rows, cols: curr.cols });
  }
  const coarsest = gPyr[numLevels - 1]!;
  lPyr.push({ data: new Float64Array(coarsest.data), rows: coarsest.rows, cols: coarsest.cols });
  return lPyr;
}

/** Collapses a Laplacian pyramid back to a full-resolution 2-D flat buffer. */
function collapseLaplacianPyramid(
  lPyr: ReadonlyArray<{ data: Float64Array; rows: number; cols: number }>
): Float64Array {
  let curr = new Float64Array(lPyr[lPyr.length - 1]!.data);
  let currR = lPyr[lPyr.length - 1]!.rows;
  let currC = lPyr[lPyr.length - 1]!.cols;
  for (let lvl = lPyr.length - 2; lvl >= 0; lvl--) {
    const target = lPyr[lvl]!;
    const up = pyrUp2D(curr, currR, currC, target.rows, target.cols);
    const next = new Float64Array(target.data.length);
    for (let i = 0; i < next.length; i++) {
      next[i] = up[i]! + target.data[i]!;
    }
    curr = next;
    currR = target.rows;
    currC = target.cols;
  }
  return curr;
}

/** Paris–Hasinoff–Kautz (2011) detail/edge remapping function around reference intensity `g`. */
function localLaplacianRemap(
  val: number,
  g: number,
  sigma: number,
  alpha: number,
  beta: number
): number {
  const diff = val - g;
  const absDiff = Math.abs(diff);
  const sign = diff >= 0 ? 1 : -1;
  if (absDiff <= sigma) {
    // Detail manipulation: fd(d) = d^alpha
    return g + sign * sigma * Math.pow(absDiff / sigma, alpha);
  }
  // Coarse edge manipulation: fe(a) = beta * a
  return g + sign * (beta * (absDiff - sigma) + sigma);
}

/** Core fast local Laplacian filter on a single `[0, 1]` 2-D grayscale buffer (Aubry et al. 2014). */
function locallapfiltGray(
  data: Float64Array,
  rows: number,
  cols: number,
  sigma: number,
  alpha: number,
  beta: number,
  numIntensityLevels: number
): Float64Array {
  // Fast identity check
  if (alpha === 1 && beta === 1) {
    return new Float64Array(data);
  }
  const minDim = Math.min(rows, cols);
  const numLevels = Math.max(1, Math.min(6, Math.floor(Math.log2(Math.max(1, minDim))) + 1));

  // Intensity range
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) {
      const nanOut = new Float64Array(data.length);
      nanOut.fill(NaN);
      return nanOut;
    }
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  if (hi <= lo) {
    return new Float64Array(data);
  }

  const gPyr = buildGaussianPyramid(data, rows, cols, numLevels);
  const outLap: Array<{ data: Float64Array; rows: number; cols: number }> = gPyr.map((lvl) => ({
    data: new Float64Array(lvl.data.length),
    rows: lvl.rows,
    cols: lvl.cols,
  }));
  // Coarsest residual comes directly from the input Gaussian pyramid
  outLap[numLevels - 1]!.data.set(gPyr[numLevels - 1]!.data);

  const K = Math.max(2, numIntensityLevels);
  const step = (hi - lo) / (K - 1);
  const remapped = new Float64Array(data.length);

  for (let k = 0; k < K; k++) {
    const gRef = lo + k * step;
    for (let i = 0; i < data.length; i++) {
      remapped[i] = localLaplacianRemap(data[i]!, gRef, sigma, alpha, beta);
    }
    const rGPyr = buildGaussianPyramid(remapped, rows, cols, numLevels);
    const rLPyr = buildLaplacianPyramid(rGPyr);

    // Piecewise linear interpolation weights across intensity levels
    for (let lvl = 0; lvl < numLevels - 1; lvl++) {
      const gLvl = gPyr[lvl]!.data;
      const rLvl = rLPyr[lvl]!.data;
      const oLvl = outLap[lvl]!.data;
      for (let i = 0; i < gLvl.length; i++) {
        const dist = Math.abs(gLvl[i]! - gRef);
        if (dist < step) {
          const w = 1 - dist / step;
          oLvl[i] = oLvl[i]! + w * rLvl[i]!;
        }
      }
    }
  }

  return collapseLaplacianPyramid(outLap);
}

/**
 * Applies fast edge-aware Local Laplacian Filtering (Paris, Hasinoff & Kautz 2011;
 * Aubry et al. 2014; MATLAB `locallapfilt` parity).
 *
 * - `sigma > 0` specifies the amplitude separating fine details from large edges.
 * - `alpha < 1` enhances local details; `alpha > 1` smooths details; `alpha = 1` leaves details unchanged.
 * - `beta < 1` compresses dynamic range; `beta > 1` expands dynamic range; `beta = 1` (default) preserves range.
 *
 * @param image - 2-D grayscale or `H x W x 3` RGB image
 * @param sigma - Positive edge amplitude threshold
 * @param alpha - Positive detail smoothing/enhancement factor
 * @param beta - Dynamic range modification factor (`>= 0`, default `1`)
 * @param options - Optional `{ numIntensityLevels }` (default `32`)
 * @returns Edge-aware filtered image
 */
export function locallapfilt(
  image: Image2D,
  sigma: number,
  alpha: number,
  beta?: number,
  options?: LocallapfiltOptions
): Image2D;
export function locallapfilt(
  image: Image3D,
  sigma: number,
  alpha: number,
  beta?: number,
  options?: LocallapfiltOptions
): Image3D;
export function locallapfilt(
  image: Image2D | Image3D,
  sigma: number,
  alpha: number,
  beta: number = 1,
  options: LocallapfiltOptions = {}
): Image2D | Image3D {
  const sig = assertImgPositiveNumber('locallapfilt', 'sigma', sigma);
  const alp = assertImgPositiveNumber('locallapfilt', 'alpha', alpha);
  const bet = assertImageFiniteNumber('locallapfilt', 'beta', beta);
  if (bet < 0) {
    throw new RangeError('locallapfilt: beta must be non-negative');
  }
  const levels = assertImagePositiveInt(
    'locallapfilt',
    'numIntensityLevels',
    options.numIntensityLevels ?? 32
  );

  if (is3DColorImage(image)) {
    const flat = flattenND('locallapfilt', image);
    const [rows, cols, numCh] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
    if (numCh === 3) {
      // Filter luminance and preserve chromaticity ratios (matching MATLAB RGB locallapfilt)
      const n = rows * cols;
      const lum = new Float64Array(n);
      for (let i = 0; i < n; i++) {
        const b = i * 3;
        lum[i] = 0.299 * flat.data[b]! + 0.587 * flat.data[b + 1]! + 0.114 * flat.data[b + 2]!;
      }
      const newLum = locallapfiltGray(lum, rows, cols, sig, alp, bet, levels);
      const channels: Image2D[] = [
        new Array<number[]>(rows),
        new Array<number[]>(rows),
        new Array<number[]>(rows),
      ];
      for (let r = 0; r < rows; r++) {
        for (let ch = 0; ch < 3; ch++) channels[ch]![r] = new Array<number>(cols);
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const b = i * 3;
          const oldL = lum[i]!;
          const targetL = newLum[i]!;
          const ratio = oldL > 1e-8 ? targetL / oldL : 1;
          for (let ch = 0; ch < 3; ch++) {
            const v =
              oldL > 1e-8 ? flat.data[b + ch]! * ratio : flat.data[b + ch]! + (targetL - oldL);
            channels[ch]![r]![c] = v;
          }
        }
      }
      return stackChannels(channels);
    }
    const chs: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      chs[ch] = locallapfilt(extractChannel(image, ch), sig, alp, bet, options);
    }
    return stackChannels(chs);
  }

  const { rows, cols, data } = assert2DImage('locallapfilt', image);
  const out = locallapfiltGray(data, rows, cols, sig, alp, bet, levels);
  return flatTo2D(out, rows, cols);
}

/**
 * Enhances or flattens edge-aware local contrast in a 2-D grayscale or RGB image
 * (MATLAB `localcontrast` parity).
 *
 * Maps `amount in [-1, 1]` to Local Laplacian detail factor `alpha = exp(-1.5 * amount)`
 * (positive `amount` enhances local contrast; negative `amount` smooths local details;
 * `amount = 0` is identity).
 *
 * @param image - 2-D grayscale or `H x W x 3` RGB image in `[0, 1]`
 * @param edgeThreshold - Edge amplitude threshold in `(0, 1]` (default `0.3`)
 * @param amount - Contrast enhancement amount in `[-1, 1]` (default `0.5`)
 * @returns Contrast-adjusted image
 */
export function localcontrast(image: Image2D, edgeThreshold?: number, amount?: number): Image2D;
export function localcontrast(image: Image3D, edgeThreshold?: number, amount?: number): Image3D;
export function localcontrast(
  image: Image2D | Image3D,
  edgeThreshold: number = 0.3,
  amount: number = 0.5
): Image2D | Image3D {
  const sigma = assertImgPositiveNumber('localcontrast', 'edgeThreshold', edgeThreshold);
  const amt = assertImageFiniteNumber('localcontrast', 'amount', amount);
  if (amt < -1 || amt > 1) {
    throw new RangeError('localcontrast: amount must be in [-1, 1]');
  }
  // Positive amount => alpha < 1 (detail enhancement); negative => alpha > 1 (smoothing)
  const alpha = amt === 0 ? 1 : Math.exp(-1.5 * amt);
  if (is3DColorImage(image)) {
    return locallapfilt(image, sigma, alpha, 1);
  }
  return locallapfilt(image, sigma, alpha, 1);
}

/**
 * Renders a high-dynamic-range (HDR) grayscale or RGB image into a displayable `[0, 1]`
 * low-dynamic-range (LDR) image via log-luminance edge-aware compression
 * (MATLAB `localtonemap` parity).
 *
 * Decomposes log-luminance with {@link locallapfilt}, compresses the dynamic range
 * according to `rangeCompression`, optionally boosts local detail (`enhanceContrast`),
 * and preserves color ratios.
 *
 * @param hdr - Positive-valued 2-D grayscale or `H x W x 3` RGB HDR image
 * @param options - Optional `rangeCompression` (`[0, 1]`, default `0.5`) and `enhanceContrast` (`[-1, 1]`, default `0`)
 * @returns Tone-mapped LDR image in `[0, 1]`
 */
export function localtonemap(hdr: Image2D, options?: LocaltonemapOptions): Image2D;
export function localtonemap(hdr: Image3D, options?: LocaltonemapOptions): Image3D;
export function localtonemap(
  hdr: Image2D | Image3D,
  options: LocaltonemapOptions = {}
): Image2D | Image3D {
  const rc = assertImageFiniteNumber(
    'localtonemap',
    'rangeCompression',
    options.rangeCompression ?? 0.5
  );
  if (rc < 0 || rc > 1) {
    throw new RangeError('localtonemap: rangeCompression must be in [0, 1]');
  }
  const ec = assertImageFiniteNumber(
    'localtonemap',
    'enhanceContrast',
    options.enhanceContrast ?? 0
  );
  if (ec < -1 || ec > 1) {
    throw new RangeError('localtonemap: enhanceContrast must be in [-1, 1]');
  }

  const beta = 1 - 0.85 * rc;
  const alpha = Math.exp(-ec);
  const eps = 1e-6;

  const toneMapLum = (lum: Float64Array, rows: number, cols: number): Float64Array => {
    const n = rows * cols;
    const logL = new Float64Array(n);
    let minL = Infinity;
    let maxL = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = lum[i]!;
      if (Number.isNaN(v)) {
        const nanOut = new Float64Array(n);
        nanOut.fill(NaN);
        return nanOut;
      }
      const lv = Math.log(Math.max(v, 0) + eps);
      logL[i] = lv;
      if (lv < minL) minL = lv;
      if (lv > maxL) maxL = lv;
    }
    const span = maxL - minL;
    if (span <= 1e-12) {
      const out = new Float64Array(n);
      out.fill(0.5);
      return out;
    }
    const normLog = new Float64Array(n);
    for (let i = 0; i < n; i++) normLog[i] = (logL[i]! - minL) / span;

    const filtered = locallapfiltGray(normLog, rows, cols, 0.25, alpha, beta, 24);
    let fMin = Infinity;
    let fMax = -Infinity;
    for (let i = 0; i < n; i++) {
      if (filtered[i]! < fMin) fMin = filtered[i]!;
      if (filtered[i]! > fMax) fMax = filtered[i]!;
    }
    const fSpan = fMax - fMin;
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const t = fSpan > 1e-12 ? (filtered[i]! - fMin) / fSpan : 0.5;
      // Gamma-encoded display output in [0, 1]
      out[i] = clampScalar(Math.pow(clampScalar(t, 0, 1), 1 / 2.2), 0, 1);
    }
    return out;
  };

  if (is3DColorImage(hdr)) {
    const flat = flattenND('localtonemap', hdr);
    const [rows, cols, numCh] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
    if (numCh !== 3) {
      throw new RangeError('localtonemap: 3-D HDR image must have 3 color channels (H x W x 3)');
    }
    const n = rows * cols;
    const lum = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const b = i * 3;
      lum[i] =
        0.2126 * Math.max(0, flat.data[b]!) +
        0.7152 * Math.max(0, flat.data[b + 1]!) +
        0.0722 * Math.max(0, flat.data[b + 2]!);
    }
    const ldrLum = toneMapLum(lum, rows, cols);
    const channels: Image2D[] = [
      new Array<number[]>(rows),
      new Array<number[]>(rows),
      new Array<number[]>(rows),
    ];
    for (let r = 0; r < rows; r++) {
      for (let ch = 0; ch < 3; ch++) channels[ch]![r] = new Array<number>(cols);
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const b = i * 3;
        const oldL = lum[i]!;
        const newL = ldrLum[i]!;
        for (let ch = 0; ch < 3; ch++) {
          const ratio = oldL > eps ? Math.max(0, flat.data[b + ch]!) / oldL : 1;
          // Desaturation exponent s = 0.6 prevents oversaturated highlights
          channels[ch]![r]![c] = clampScalar(Math.pow(ratio, 0.6) * newL, 0, 1);
        }
      }
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('localtonemap', hdr);
  const out = toneMapLum(data, rows, cols);
  return flatTo2D(out, rows, cols);
}

/**
 * Reduces atmospheric haze in a 2-D grayscale or `H x W x 3` RGB image using the
 * Dark Channel Prior with guided-filter transmission refinement
 * (He, Sun & Tang 2009; MATLAB `imreducehaze` parity).
 *
 * @param image - 2-D grayscale or `H x W x 3` RGB hazy image in `[0, 1]`
 * @param amount - Haze removal strength in `[0, 1]` (default `1`)
 * @param options - Optional `atmosphericLight`, `patchSize` (default `15`), `contrastEnhancement`
 * @returns Dehazed image in `[0, 1]`
 */
export function imreducehaze(
  image: Image2D,
  amount?: number,
  options?: ImreducehazeOptions
): Image2D;
export function imreducehaze(
  image: Image3D,
  amount?: number,
  options?: ImreducehazeOptions
): Image3D;
export function imreducehaze(
  image: Image2D | Image3D,
  amount: number = 1,
  options: ImreducehazeOptions = {}
): Image2D | Image3D {
  const amt = assertImageFiniteNumber('imreducehaze', 'amount', amount);
  if (amt < 0 || amt > 1) {
    throw new RangeError('imreducehaze: amount must be in [0, 1]');
  }
  const patchSize = options.patchSize ?? 15;
  if (!Number.isInteger(patchSize) || patchSize < 1 || patchSize % 2 === 0) {
    throw new RangeError('imreducehaze: patchSize must be a positive odd integer');
  }
  const contrastMode = options.contrastEnhancement ?? 'global';
  if (contrastMode !== 'global' && contrastMode !== 'none') {
    throw new TypeError(`imreducehaze: contrastEnhancement must be 'global' or 'none'`);
  }

  const isColor = is3DColorImage(image);
  let rows: number;
  let cols: number;
  let numCh: number;
  let chData: Float64Array[];

  if (isColor) {
    const flat = flattenND('imreducehaze', image);
    rows = flat.shape[0]!;
    cols = flat.shape[1]!;
    numCh = flat.shape[2]!;
    if (rows === 0 || cols === 0 || numCh === 0) {
      throw new RangeError('imreducehaze: image must not be empty');
    }
    chData = Array.from({ length: numCh }, (_, ch) => {
      const buf = new Float64Array(rows * cols);
      for (let i = 0; i < rows * cols; i++) buf[i] = flat.data[i * numCh + ch]!;
      return buf;
    });
  } else {
    const g = assert2DImage('imreducehaze', image);
    rows = g.rows;
    cols = g.cols;
    numCh = 1;
    chData = [g.data];
  }

  const n = rows * cols;
  if (amt === 0) {
    return isColor
      ? stackChannels(chData.map((b) => flatTo2D(b, rows, cols)))
      : flatTo2D(chData[0]!, rows, cols);
  }

  // 1. Compute per-pixel minimum across channels, then local minimum patch (dark channel)
  const minAcrossCh = new Float64Array(n);
  const grayGuide = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let mn = chData[0]![i]!;
    let sum = mn;
    for (let ch = 1; ch < numCh; ch++) {
      const v = chData[ch]![i]!;
      if (v < mn) mn = v;
      sum += v;
    }
    minAcrossCh[i] = mn;
    grayGuide[i] = sum / numCh;
  }
  const effPatch = Math.min(patchSize, Math.max(1, Math.min(rows, cols) | 1));
  const dark1 = extremum1dFlat(minAcrossCh, [rows, cols], 0, effPatch, 'nearest', 0, 0, false);
  const dark = extremum1dFlat(dark1, [rows, cols], 1, effPatch, 'nearest', 0, 0, false);

  // 2. Estimate atmospheric light A from top 0.1% brightest dark-channel pixels
  const A = new Float64Array(numCh);
  if (options.atmosphericLight !== undefined) {
    if (typeof options.atmosphericLight === 'number') {
      A.fill(assertImgPositiveNumber('imreducehaze', 'atmosphericLight', options.atmosphericLight));
    } else if (
      Array.isArray(options.atmosphericLight) &&
      options.atmosphericLight.length === numCh
    ) {
      for (let ch = 0; ch < numCh; ch++) {
        A[ch] = assertImgPositiveNumber(
          'imreducehaze',
          `atmosphericLight[${ch}]`,
          options.atmosphericLight[ch]
        );
      }
    } else {
      throw new RangeError(`imreducehaze: atmosphericLight must be scalar or length ${numCh}`);
    }
  } else {
    const indices = Array.from({ length: n }, (_, i) => i);
    indices.sort((a, b) => dark[b]! - dark[a]!);
    const topK = Math.max(1, Math.floor(0.001 * n));
    for (let ch = 0; ch < numCh; ch++) {
      let best = 0;
      for (let k = 0; k < topK; k++) {
        const v = chData[ch]![indices[k]!]!;
        if (v > best) best = v;
      }
      A[ch] = Math.max(0.1, best);
    }
  }

  // 3. Estimate raw transmission map t(x) = 1 - omega * dark(I / A)
  const normMin = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    let mn = chData[0]![i]! / A[0]!;
    for (let ch = 1; ch < numCh; ch++) {
      const v = chData[ch]![i]! / A[ch]!;
      if (v < mn) mn = v;
    }
    normMin[i] = mn;
  }
  const darkNorm1 = extremum1dFlat(normMin, [rows, cols], 0, effPatch, 'nearest', 0, 0, false);
  const darkNorm = extremum1dFlat(darkNorm1, [rows, cols], 1, effPatch, 'nearest', 0, 0, false);

  const omega = 0.95 * amt;
  const rawT = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    rawT[i] = clampScalar(1 - omega * darkNorm[i]!, 0.1, 1);
  }

  // 4. Refine transmission map using guided filter with image luminance as guidance
  const guideRad = Math.max(3, Math.min(2 * effPatch + 1, Math.min(rows, cols)));
  const refinedT = assert2DImage(
    'imreducehaze',
    imguidedfilter(flatTo2D(rawT, rows, cols), flatTo2D(grayGuide, rows, cols), {
      neighborhoodSize: [guideRad, guideRad],
      degreeOfSmoothing: 1e-3,
    })
  ).data;

  // 5. Recover scene radiance J(x) = (I(x) - A) / max(t(x), t0) + A
  const t0 = 0.1;
  const outChannels = chData.map((buf, ch) => {
    const out = new Float64Array(n);
    const ac = A[ch]!;
    for (let i = 0; i < n; i++) {
      const t = Math.max(t0, refinedT[i]!);
      out[i] = clampScalar((buf[i]! - ac) / t + ac, 0, 1);
    }
    return out;
  });

  if (isColor) {
    return stackChannels(outChannels.map((b) => flatTo2D(b, rows, cols)));
  }
  return flatTo2D(outChannels[0]!, rows, cols);
}

/**
 * Brightens low-light regions of a 2-D grayscale or `H x W x 3` RGB image
 * using the inverted-image dehazing algorithm (Dong et al. 2011;
 * MATLAB `imlocalbrighten` parity).
 *
 * Inverts the input (`1 - I`), applies {@link imreducehaze}, inverts back,
 * and optionally blends smoothly with the original image in well-lit regions.
 *
 * @param image - 2-D grayscale or `H x W x 3` RGB image in `[0, 1]`
 * @param amount - Brightening strength in `[0, 1]` (default `1`)
 * @param options - Optional `{ alphaBlend }` (default `false`)
 * @returns Locally brightened image in `[0, 1]`
 */
export function imlocalbrighten(
  image: Image2D,
  amount?: number,
  options?: ImlocalbrightenOptions
): Image2D;
export function imlocalbrighten(
  image: Image3D,
  amount?: number,
  options?: ImlocalbrightenOptions
): Image3D;
export function imlocalbrighten(
  image: Image2D | Image3D,
  amount: number = 1,
  options: ImlocalbrightenOptions = {}
): Image2D | Image3D {
  const amt = assertImageFiniteNumber('imlocalbrighten', 'amount', amount);
  if (amt < 0 || amt > 1) {
    throw new RangeError('imlocalbrighten: amount must be in [0, 1]');
  }
  const alphaBlend = options.alphaBlend ?? false;

  if (is3DColorImage(image)) {
    const flat = flattenND('imlocalbrighten', image);
    const [rows, cols, numCh] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
    const inv = flat.data.map((v) => clampScalar(1 - v, 0, 1));
    const inv3D = stackChannels(
      Array.from({ length: numCh }, (_, ch) => {
        const buf = new Float64Array(rows * cols);
        for (let i = 0; i < rows * cols; i++) buf[i] = inv[i * numCh + ch]!;
        return flatTo2D(buf, rows, cols);
      })
    );
    const dehazed = flattenND('imlocalbrighten', imreducehaze(inv3D, amt)).data;
    const out = new Float64Array(flat.data.length);
    for (let i = 0; i < out.length; i++) {
      const bright = clampScalar(1 - dehazed[i]!, 0, 1);
      if (alphaBlend) {
        const w = clampScalar(flat.data[i]!, 0, 1);
        out[i] = w * flat.data[i]! + (1 - w) * bright;
      } else {
        out[i] = bright;
      }
    }
    return stackChannels(
      Array.from({ length: numCh }, (_, ch) => {
        const buf = new Float64Array(rows * cols);
        for (let i = 0; i < rows * cols; i++) buf[i] = out[i * numCh + ch]!;
        return flatTo2D(buf, rows, cols);
      })
    );
  }

  const { rows, cols, data } = assert2DImage('imlocalbrighten', image);
  const inv = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) inv[i] = clampScalar(1 - data[i]!, 0, 1);
  const dehazed = assert2DImage(
    'imlocalbrighten',
    imreducehaze(flatTo2D(inv, rows, cols), amt)
  ).data;
  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const bright = clampScalar(1 - dehazed[i]!, 0, 1);
    if (alphaBlend) {
      const w = clampScalar(data[i]!, 0, 1);
      out[i] = w * data[i]! + (1 - w) * bright;
    } else {
      out[i] = bright;
    }
  }
  return flatTo2D(out, rows, cols);
}
