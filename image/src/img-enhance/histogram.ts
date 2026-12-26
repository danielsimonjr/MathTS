/**
 * Histogram equalization, Contrast-Limited Adaptive Histogram Equalization (CLAHE),
 * and 2-D / N-D histogram matching:
 * MATLAB `histeq`, `adapthisteq`, `imhistmatch`, and `imhistmatchn` parity.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  type NDImage,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  clampScalar,
  extractChannel,
  flatTo2D,
  flattenND,
  is3DColorImage,
  normalizeAxisParam,
  stackChannels,
  unflattenND,
} from '../img-core/types.js';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';

/** Desired tile histogram shape for {@link adapthisteq}. */
export type ClaheDistribution = 'uniform' | 'rayleigh' | 'exponential';

/** Options for {@link adapthisteq} (CLAHE). */
export interface AdapthisteqOptions {
  /** Number of rectangular contextual tiles `[rows, cols]` (default `[8, 8]`). */
  numTiles?: number | readonly [number, number];
  /** Normalized contrast clip limit in `[0, 1]` (default `0.01`). */
  clipLimit?: number;
  /** Number of histogram bins (default `256`). */
  nBins?: number;
  /** Output dynamic range: `'full'` (`[0, 1]`, default) or `'original'` (`[min, max]`). */
  range?: 'full' | 'original';
  /** Target histogram distribution: `'uniform'` (default), `'rayleigh'`, or `'exponential'`. */
  distribution?: ClaheDistribution;
  /** Distribution shape parameter `alpha > 0` for `'rayleigh'` and `'exponential'` (default `0.4`). */
  alpha?: number;
}

/**
 * Computes MATLAB's exact discrete histogram-specification transfer LUT mapping
 * `srcBins` input bins to `dstBins` output levels in `[0, 1]`.
 */
function buildHistMatchLut(srcHist: Float64Array, targetHist: Float64Array): Float64Array {
  const nSrc = srcHist.length;
  const nDst = targetHist.length;

  let srcTotal = 0;
  for (let i = 0; i < nSrc; i++) srcTotal += srcHist[i]!;
  let dstTotal = 0;
  for (let j = 0; j < nDst; j++) dstTotal += targetHist[j]!;

  const lut = new Float64Array(nSrc);
  if (srcTotal <= 0 || dstTotal <= 0) {
    for (let i = 0; i < nSrc; i++) lut[i] = i / Math.max(1, nSrc - 1);
    return lut;
  }

  // MATLAB `histeq` CDF matching:
  // cumSrc[i] = sum_{k<=i} h_src[k] - 0.5 * h_src[i] (normalized)
  // cumDst[j] = sum_{k<=j} h_dst[k] (normalized)
  // For each input bin i, pick output bin j minimizing |cumDst[j] - cumSrc[i]|
  const cumDst = new Float64Array(nDst);
  let accDst = 0;
  for (let j = 0; j < nDst; j++) {
    accDst += targetHist[j]!;
    cumDst[j] = accDst / dstTotal;
  }

  let accSrc = 0;
  const denomDst = Math.max(1, nDst - 1);
  for (let i = 0; i < nSrc; i++) {
    const h = srcHist[i]!;
    accSrc += h;
    const cSrc = (accSrc - 0.5 * h) / srcTotal;
    let bestJ = 0;
    let bestErr = Math.abs(cumDst[0]! - cSrc);
    for (let j = 1; j < nDst; j++) {
      const err = Math.abs(cumDst[j]! - cSrc);
      if (err < bestErr) {
        bestErr = err;
        bestJ = j;
      }
    }
    lut[i] = bestJ / denomDst;
  }
  return lut;
}

/**
 * Enhances contrast of a 2-D grayscale image using histogram equalization or
 * histogram specification (MATLAB `histeq` parity).
 *
 * - When `nOrHgram` is a positive integer `n` (default `64`, matching MATLAB),
 *   equalizes the image into `n` uniform output levels in `[0, 1]`.
 * - When `nOrHgram` is a 1-D non-negative target histogram vector `hgram`, transforms
 *   the image so its histogram matches `hgram`.
 *
 * @param image - 2-D grayscale image with intensities in `[0, 1]`
 * @param nOrHgram - Number of discrete output levels (default `64`) or target histogram array
 * @returns Histogram-equalized 2-D image in `[0, 1]`
 */
export function histeq(image: Image2D, nOrHgram: number | readonly number[] = 64): Image2D {
  const { rows, cols, data } = assert2DImage('histeq', image);
  let targetHist: Float64Array;
  if (typeof nOrHgram === 'number') {
    const nLevels = assertImagePositiveInt('histeq', 'n', nOrHgram);
    assertAllocSize('histeq', [nLevels]);
    targetHist = new Float64Array(nLevels);
    targetHist.fill(1);
  } else if (Array.isArray(nOrHgram) && nOrHgram.length > 0) {
    assertAllocSize('histeq', [nOrHgram.length]);
    targetHist = new Float64Array(nOrHgram.length);
    for (let i = 0; i < nOrHgram.length; i++) {
      const v = assertImageFiniteNumber('histeq', `hgram[${i}]`, nOrHgram[i]);
      if (v < 0) throw new RangeError('histeq: target histogram entries must be non-negative');
      targetHist[i] = v;
    }
  } else {
    throw new TypeError(
      'histeq: second argument must be a positive integer or non-empty histogram array'
    );
  }

  const nBins = 256;
  const srcHist = new Float64Array(nBins);
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) continue;
    const bin = Math.round(clampScalar(v, 0, 1) * (nBins - 1));
    srcHist[bin] = srcHist[bin]! + 1;
  }

  const lut = buildHistMatchLut(srcHist, targetHist);
  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) {
      out[i] = NaN;
    } else {
      const bin = Math.round(clampScalar(v, 0, 1) * (nBins - 1));
      out[i] = lut[bin]!;
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Enhances local contrast using Contrast-Limited Adaptive Histogram Equalization
 * (CLAHE, Zuiderveld 1994; MATLAB `adapthisteq` parity).
 *
 * Divides the image into contextual tiles, clips and redistributes each tile's
 * histogram at `clipLimit`, builds per-tile monotonic intensity transfer functions
 * for the chosen target distribution (`'uniform'`, `'rayleigh'`, or `'exponential'`),
 * and bilinearly interpolates between neighboring tile mappings.
 *
 * @param image - 2-D grayscale image with intensities in `[0, 1]`
 * @param options - Optional `numTiles`, `clipLimit`, `nBins`, `range`, `distribution`, `alpha`
 * @returns Locally contrast-enhanced 2-D image
 */
export function adapthisteq(image: Image2D, options: AdapthisteqOptions = {}): Image2D {
  const { rows, cols, data } = assert2DImage('adapthisteq', image);
  const tileDims = normalizeAxisParam('adapthisteq', 'numTiles', options.numTiles ?? [8, 8], 2);
  const tilesY = assertImagePositiveInt('adapthisteq', 'numTiles[0]', tileDims[0]);
  const tilesX = assertImagePositiveInt('adapthisteq', 'numTiles[1]', tileDims[1]);
  const clipLimit = assertImageFiniteNumber('adapthisteq', 'clipLimit', options.clipLimit ?? 0.01);
  if (clipLimit < 0 || clipLimit > 1) {
    throw new RangeError('adapthisteq: clipLimit must be in [0, 1]');
  }
  const nBins = assertImagePositiveInt('adapthisteq', 'nBins', options.nBins ?? 256);
  const range = options.range ?? 'full';
  if (range !== 'full' && range !== 'original') {
    throw new TypeError(`adapthisteq: range must be 'full' or 'original'`);
  }
  const dist = options.distribution ?? 'uniform';
  if (dist !== 'uniform' && dist !== 'rayleigh' && dist !== 'exponential') {
    throw new TypeError(
      `adapthisteq: distribution must be 'uniform', 'rayleigh', or 'exponential'`
    );
  }
  const alpha = assertImgPositiveNumber('adapthisteq', 'alpha', options.alpha ?? 0.4);

  let minVal = Infinity;
  let maxVal = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) continue;
    if (v < minVal) minVal = v;
    if (v > maxVal) maxVal = v;
  }
  const outMin = range === 'original' && Number.isFinite(minVal) ? minVal : 0;
  const outMax = range === 'original' && Number.isFinite(maxVal) ? maxVal : 1;

  // Clamp effective tile grid so each tile has at least 1 pixel
  const ty = Math.min(tilesY, rows);
  const tx = Math.min(tilesX, cols);
  const tileH = rows / ty;
  const tileW = cols / tx;

  // Compute transfer function LUT for each tile (ty * tx tiles, each of length nBins)
  const tileLuts: Float64Array[] = new Array<Float64Array>(ty * tx);
  const hist = new Float64Array(nBins);

  for (let tr = 0; tr < ty; tr++) {
    const rStart = Math.floor(tr * tileH);
    const rEnd = tr === ty - 1 ? rows : Math.floor((tr + 1) * tileH);
    for (let tc = 0; tc < tx; tc++) {
      const cStart = Math.floor(tc * tileW);
      const cEnd = tc === tx - 1 ? cols : Math.floor((tc + 1) * tileW);
      hist.fill(0);
      let count = 0;
      for (let r = rStart; r < rEnd; r++) {
        const base = r * cols;
        for (let c = cStart; c < cEnd; c++) {
          const v = data[base + c]!;
          if (Number.isNaN(v)) continue;
          const b = Math.round(clampScalar(v, 0, 1) * (nBins - 1));
          hist[b] = hist[b]! + 1;
          count++;
        }
      }

      // Clip histogram and redistribute excess uniformly (Zuiderveld 1994)
      const realClip =
        clipLimit > 0
          ? Math.max(1, Math.ceil(count / nBins + clipLimit * (count - count / nBins)))
          : count;
      let excess = 0;
      for (let b = 0; b < nBins; b++) {
        if (hist[b]! > realClip) {
          excess += hist[b]! - realClip;
          hist[b] = realClip;
        }
      }
      if (excess > 0) {
        const addPerBin = excess / nBins;
        for (let b = 0; b < nBins; b++) {
          hist[b] = hist[b]! + addPerBin;
        }
      }

      // Build CDF and map via chosen distribution inverse CDF
      const lut = new Float64Array(nBins);
      let cum = 0;
      const invCount = count > 0 ? 1 / count : 0;
      const outSpan = outMax - outMin;
      for (let b = 0; b < nBins; b++) {
        cum += hist[b]!;
        const cdf = Math.min(1, cum * invCount);
        let mapped: number;
        if (dist === 'uniform') {
          mapped = outMin + outSpan * cdf;
        } else if (dist === 'rayleigh') {
          const safe = Math.min(1 - 1e-12, cdf);
          mapped = outMin + Math.sqrt(-2 * alpha * alpha * Math.log(1 - safe));
        } else {
          const safe = Math.min(1 - 1e-12, cdf);
          mapped = outMin - (1 / alpha) * Math.log(1 - safe);
        }
        lut[b] = clampScalar(mapped, outMin, outMax);
      }
      tileLuts[tr * tx + tc] = lut;
    }
  }

  // Bilinearly interpolate mapped intensity across the 4 nearest tile centers
  const out = new Float64Array(rows * cols);
  for (let r = 0; r < rows; r++) {
    const gy = (r + 0.5) / tileH - 0.5;
    const tr0 = Math.max(0, Math.min(ty - 1, Math.floor(gy)));
    const tr1 = Math.max(0, Math.min(ty - 1, tr0 + 1));
    const fy = tr0 === tr1 ? 0 : clampScalar(gy - tr0, 0, 1);

    const rowBase = r * cols;
    for (let c = 0; c < cols; c++) {
      const v = data[rowBase + c]!;
      if (Number.isNaN(v)) {
        out[rowBase + c] = NaN;
        continue;
      }
      const gx = (c + 0.5) / tileW - 0.5;
      const tc0 = Math.max(0, Math.min(tx - 1, Math.floor(gx)));
      const tc1 = Math.max(0, Math.min(tx - 1, tc0 + 1));
      const fx = tc0 === tc1 ? 0 : clampScalar(gx - tc0, 0, 1);

      const b = Math.round(clampScalar(v, 0, 1) * (nBins - 1));
      const v00 = tileLuts[tr0 * tx + tc0]![b]!;
      const v01 = tileLuts[tr0 * tx + tc1]![b]!;
      const v10 = tileLuts[tr1 * tx + tc0]![b]!;
      const v11 = tileLuts[tr1 * tx + tc1]![b]!;

      const top = v00 * (1 - fx) + v01 * fx;
      const bot = v10 * (1 - fx) + v11 * fx;
      out[rowBase + c] = top * (1 - fy) + bot * fy;
    }
  }

  return flatTo2D(out, rows, cols);
}

/** Matches a flat `[0, 1]` intensity buffer to the histogram of a reference buffer. */
function matchHistogramFlat(
  srcData: Float64Array,
  refData: Float64Array,
  nBins: number
): Float64Array {
  const srcHistBins = 256;
  const srcHist = new Float64Array(srcHistBins);
  for (let i = 0; i < srcData.length; i++) {
    const v = srcData[i]!;
    if (Number.isNaN(v)) continue;
    const b = Math.round(clampScalar(v, 0, 1) * (srcHistBins - 1));
    srcHist[b] = srcHist[b]! + 1;
  }

  const refHist = new Float64Array(nBins);
  for (let i = 0; i < refData.length; i++) {
    const v = refData[i]!;
    if (Number.isNaN(v)) continue;
    const b = Math.round(clampScalar(v, 0, 1) * (nBins - 1));
    refHist[b] = refHist[b]! + 1;
  }

  const lut = buildHistMatchLut(srcHist, refHist);
  const out = new Float64Array(srcData.length);
  for (let i = 0; i < srcData.length; i++) {
    const v = srcData[i]!;
    if (Number.isNaN(v)) {
      out[i] = NaN;
    } else {
      const b = Math.round(clampScalar(v, 0, 1) * (srcHistBins - 1));
      out[i] = lut[b]!;
    }
  }
  return out;
}

/**
 * Adjusts the histogram of a 2-D grayscale or `H x W x C` RGB image `image` to match
 * the histogram of a reference image `ref` (MATLAB `imhistmatch` parity).
 *
 * @param image - Input 2-D grayscale or `H x W x C` color image in `[0, 1]`
 * @param ref - Reference 2-D grayscale or `H x W x C` color image in `[0, 1]`
 * @param nBins - Number of histogram bins for matching (default `64`, matching MATLAB)
 * @returns Histogram-matched image with the same shape as `image`
 */
export function imhistmatch(image: Image2D, ref: Image2D, nBins?: number): Image2D;
export function imhistmatch(image: Image3D, ref: Image2D | Image3D, nBins?: number): Image3D;
export function imhistmatch(
  image: Image2D | Image3D,
  ref: Image2D | Image3D,
  nBins: number = 64
): Image2D | Image3D {
  const bins = assertImagePositiveInt('imhistmatch', 'nBins', nBins);
  if (is3DColorImage(image)) {
    const flat = flattenND('imhistmatch', image);
    const numCh = flat.shape[2]!;
    const refIs3D = is3DColorImage(ref);
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      const srcCh = extractChannel(image, ch);
      const refCh = refIs3D ? extractChannel(ref as Image3D, ch) : (ref as Image2D);
      channels[ch] = imhistmatch(srcCh, refCh, bins);
    }
    return stackChannels(channels);
  }

  const src = assert2DImage('imhistmatch', image);
  const r = assert2DImage('imhistmatch', ref as Image2D);
  const out = matchHistogramFlat(src.data, r.data, bins);
  return flatTo2D(out, src.rows, src.cols);
}

/**
 * Adjusts the histogram of an N-D image or volume to match a reference N-D image
 * (MATLAB `imhistmatchn` parity).
 *
 * @param volume - Input N-D numeric array in `[0, 1]`
 * @param ref - Reference N-D numeric array in `[0, 1]`
 * @param nBins - Number of histogram bins (default `64`)
 * @returns Histogram-matched N-D array with the same shape as `volume`
 */
export function imhistmatchn(volume: NDImage, ref: NDImage, nBins: number = 64): NDImage {
  const bins = assertImagePositiveInt('imhistmatchn', 'nBins', nBins);
  const src = flattenND('imhistmatchn', volume);
  const r = flattenND('imhistmatchn', ref);
  if (src.data.length === 0 || r.data.length === 0) {
    throw new RangeError('imhistmatchn: input and reference arrays must not be empty');
  }
  const out = matchHistogramFlat(src.data, r.data, bins);
  return unflattenND(out, src.shape);
}
