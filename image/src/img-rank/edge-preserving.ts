/**
 * Edge-preserving nonlinear smoothing filters:
 * MATLAB `imbilatfilt` (bilateral filter), `imguidedfilter` (He–Sun–Tang guided filter),
 * and `imnlmfilt` (Buades–Coll–Morel non-local means denoising).
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type Image2D,
  type Image3D,
  assert2DImage,
  assertImgPositiveNumber,
  extractChannel,
  flatTo2D,
  flattenND,
  is3DColorImage,
  normalizeAxisParam,
  stackChannels,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';
import { uniform1dFlat } from '../img-spatial/box-uniform.js';

/** Options for {@link imbilatfilt}. */
export interface ImbilatfiltOptions {
  /** Positive odd neighborhood width (default `2 * ceil(2 * spatialSigma) + 1`). */
  neighborhoodSize?: number;
  /** Padding mode or constant number (default `'replicate'`). */
  padding?: number | BoundaryMode;
}

/** Options for {@link imguidedfilter}. */
export interface ImguidedfilterOptions {
  /** Window size (positive odd integer or `[h, w]`, default `[5, 5]`). */
  neighborhoodSize?: number | readonly [number, number];
  /** Regularization parameter `eps` (`> 0`, default `0.01 * diff(range)^2`). */
  degreeOfSmoothing?: number;
}

/** Options for {@link imnlmfilt}. */
export interface ImnlmfiltOptions {
  /** Smoothing strength `h` (`> 0`; auto-estimated from image noise if omitted). */
  degreeOfSmoothing?: number;
  /** Positive odd search window width (default `21`). */
  searchWindowSize?: number;
  /** Positive odd comparison patch width (default `5`). */
  comparisonWindowSize?: number;
}

/** Estimates dynamic range `max - min` (with floor `1` if constant) of a flat buffer. */
function dynamicRange(data: Float64Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isFinite(v)) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  const diff = hi - lo;
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

/**
 * Applies an edge-preserving bilateral filter to a 2-D grayscale or `H x W x C`
 * color image (MATLAB `imbilatfilt` parity).
 *
 * Weights each neighbor by `exp(-dist^2 / (2 * spatialSigma^2)) * exp(-diff^2 / (2 * degreeOfSmoothing))`.
 * Note that `degreeOfSmoothing` is the **variance** of the range Gaussian kernel (matching MATLAB).
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param degreeOfSmoothing - Positive range kernel variance (default `0.01 * dynamicRange^2`)
 * @param spatialSigma - Positive spatial Gaussian standard deviation (default `1`)
 * @param options - Optional `neighborhoodSize` and `padding`
 * @returns Bilaterally filtered image
 */
export function imbilatfilt(
  image: Image2D,
  degreeOfSmoothing?: number,
  spatialSigma?: number,
  options?: ImbilatfiltOptions
): Image2D;
export function imbilatfilt(
  image: Image3D,
  degreeOfSmoothing?: number,
  spatialSigma?: number,
  options?: ImbilatfiltOptions
): Image3D;
export function imbilatfilt(
  image: Image2D | Image3D,
  degreeOfSmoothing?: number,
  spatialSigma: number = 1,
  options: ImbilatfiltOptions = {}
): Image2D | Image3D {
  const sSigma = assertImgPositiveNumber('imbilatfilt', 'spatialSigma', spatialSigma);
  const nhoodSize = options.neighborhoodSize ?? 2 * Math.ceil(2 * sSigma) + 1;
  if (!Number.isInteger(nhoodSize) || nhoodSize < 1 || nhoodSize % 2 === 0) {
    throw new RangeError('imbilatfilt: neighborhoodSize must be a positive odd integer');
  }
  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imbilatfilt', padOpt);
  }

  const rad = Math.floor(nhoodSize / 2);
  const twoSpatial2 = 2 * sSigma * sSigma;
  const spatialWeights = new Float64Array(nhoodSize * nhoodSize);
  for (let dr = -rad; dr <= rad; dr++) {
    for (let dc = -rad; dc <= rad; dc++) {
      spatialWeights[(dr + rad) * nhoodSize + (dc + rad)] = Math.exp(
        -(dr * dr + dc * dc) / twoSpatial2
      );
    }
  }

  if (is3DColorImage(image)) {
    const flat = flattenND('imbilatfilt', image);
    const [rows, cols, ch] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
    if (rows === 0 || cols === 0 || ch === 0) {
      throw new RangeError('imbilatfilt: image must not be empty');
    }
    const rangeVar =
      degreeOfSmoothing !== undefined
        ? assertImgPositiveNumber('imbilatfilt', 'degreeOfSmoothing', degreeOfSmoothing)
        : 0.01 * Math.pow(dynamicRange(flat.data), 2);
    const twoRangeVar = 2 * rangeVar;
    const out = new Float64Array(flat.data.length);
    const acc = new Float64Array(ch);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const centerBase = (r * cols + c) * ch;
        let wSum = 0;
        acc.fill(0);
        let hasNaN = false;
        for (let k = 0; k < ch; k++) {
          if (Number.isNaN(flat.data[centerBase + k]!)) hasNaN = true;
        }
        if (hasNaN) {
          for (let k = 0; k < ch; k++) out[centerBase + k] = NaN;
          continue;
        }

        for (let dr = -rad; dr <= rad; dr++) {
          const mr = padIndex(r + dr, rows, mode);
          for (let dc = -rad; dc <= rad; dc++) {
            const mc = padIndex(c + dc, cols, mode);
            const sw = spatialWeights[(dr + rad) * nhoodSize + (dc + rad)]!;
            let dist2 = 0;
            const oob = mr < 0 || mc < 0;
            const nBase = oob ? -1 : (mr * cols + mc) * ch;
            for (let k = 0; k < ch; k++) {
              const nv = oob ? cval : flat.data[nBase + k]!;
              const d = nv - flat.data[centerBase + k]!;
              dist2 += d * d;
            }
            const w = sw * Math.exp(-dist2 / twoRangeVar);
            wSum += w;
            for (let k = 0; k < ch; k++) {
              const nv = oob ? cval : flat.data[nBase + k]!;
              acc[k] = acc[k]! + w * nv;
            }
          }
        }
        for (let k = 0; k < ch; k++) {
          out[centerBase + k] = acc[k]! / wSum;
        }
      }
    }

    const channels: Image2D[] = new Array<Image2D>(ch);
    for (let k = 0; k < ch; k++) {
      const chBuf = new Float64Array(rows * cols);
      for (let i = 0; i < rows * cols; i++) chBuf[i] = out[i * ch + k]!;
      channels[k] = flatTo2D(chBuf, rows, cols);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imbilatfilt', image);
  const rangeVar =
    degreeOfSmoothing !== undefined
      ? assertImgPositiveNumber('imbilatfilt', 'degreeOfSmoothing', degreeOfSmoothing)
      : 0.01 * Math.pow(dynamicRange(data), 2);
  const twoRangeVar = 2 * rangeVar;
  const out = new Float64Array(rows * cols);

  for (let r = 0; r < rows; r++) {
    const rowBase = r * cols;
    for (let c = 0; c < cols; c++) {
      const center = data[rowBase + c]!;
      if (Number.isNaN(center)) {
        out[rowBase + c] = NaN;
        continue;
      }
      let wSum = 0;
      let valSum = 0;
      for (let dr = -rad; dr <= rad; dr++) {
        const mr = padIndex(r + dr, rows, mode);
        for (let dc = -rad; dc <= rad; dc++) {
          const mc = padIndex(c + dc, cols, mode);
          const nv = mr < 0 || mc < 0 ? cval : data[mr * cols + mc]!;
          const sw = spatialWeights[(dr + rad) * nhoodSize + (dc + rad)]!;
          const d = nv - center;
          const w = sw * Math.exp(-(d * d) / twoRangeVar);
          wSum += w;
          valSum += w * nv;
        }
      }
      out[rowBase + c] = valSum / wSum;
    }
  }
  return flatTo2D(out, rows, cols);
}

/** Separable 2-D box mean helper for guided filter using replicate boundary padding. */
function boxMean2D(
  data: Float64Array,
  rows: number,
  cols: number,
  fh: number,
  fw: number
): Float64Array {
  const tmp = uniform1dFlat(data, [rows, cols], 0, fh, 'nearest', 0, 0, true);
  return uniform1dFlat(tmp, [rows, cols], 1, fw, 'nearest', 0, 0, true);
}

/**
 * Applies an edge-preserving guided image filter (He, Sun & Tang 2013;
 * MATLAB `imguidedfilter` parity).
 *
 * Runs in O(N) time independent of window size via separable box means.
 * When `guidance` is omitted, performs self-guided filtering (`guidance = image`).
 *
 * @param image - 2-D grayscale or `H x W x C` color input image
 * @param guidance - Optional guidance image of matching spatial dimensions (defaults to `image`)
 * @param options - Optional `neighborhoodSize` (default `[5, 5]`) and `degreeOfSmoothing` (`eps`)
 * @returns Guided-filtered image
 */
export function imguidedfilter(
  image: Image2D,
  guidance?: Image2D,
  options?: ImguidedfilterOptions
): Image2D;
export function imguidedfilter(
  image: Image3D,
  guidance?: Image2D | Image3D,
  options?: ImguidedfilterOptions
): Image3D;
export function imguidedfilter(
  image: Image2D | Image3D,
  guidance?: Image2D | Image3D,
  options: ImguidedfilterOptions = {}
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imguidedfilter', image);
    const numCh = flat.shape[2]!;
    const gIs3D = guidance !== undefined && is3DColorImage(guidance);
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      const pCh = extractChannel(image, ch);
      const gCh =
        guidance === undefined
          ? pCh
          : gIs3D
            ? extractChannel(guidance as Image3D, ch)
            : (guidance as Image2D);
      channels[ch] = imguidedfilter(pCh, gCh, options);
    }
    return stackChannels(channels);
  }

  const p = assert2DImage('imguidedfilter', image);
  const g = guidance === undefined ? p : assert2DImage('imguidedfilter', guidance as Image2D);
  if (g.rows !== p.rows || g.cols !== p.cols) {
    throw new RangeError('imguidedfilter: guidance image must match input dimensions');
  }
  const sizes = normalizeAxisParam(
    'imguidedfilter',
    'neighborhoodSize',
    options.neighborhoodSize ?? [5, 5],
    2
  );
  const fh = sizes[0]!;
  const fw = sizes[1]!;
  if (!Number.isInteger(fh) || !Number.isInteger(fw) || fh < 1 || fw < 1) {
    throw new RangeError('imguidedfilter: neighborhoodSize entries must be positive integers');
  }
  const eps =
    options.degreeOfSmoothing !== undefined
      ? assertImgPositiveNumber('imguidedfilter', 'degreeOfSmoothing', options.degreeOfSmoothing)
      : 0.01 * Math.pow(dynamicRange(g.data), 2);

  const { rows, cols } = p;
  const n = rows * cols;
  const meanI = boxMean2D(g.data, rows, cols, fh, fw);
  const meanP = guidance === undefined ? meanI : boxMean2D(p.data, rows, cols, fh, fw);

  const ii = new Float64Array(n);
  const ip = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const gi = g.data[i]!;
    ii[i] = gi * gi;
    ip[i] = gi * p.data[i]!;
  }
  const meanII = boxMean2D(ii, rows, cols, fh, fw);
  const meanIP = guidance === undefined ? meanII : boxMean2D(ip, rows, cols, fh, fw);

  const a = new Float64Array(n);
  const b = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const varI = meanII[i]! - meanI[i]! * meanI[i]!;
    const covIP = meanIP[i]! - meanI[i]! * meanP[i]!;
    const ai = covIP / (varI + eps);
    a[i] = ai;
    b[i] = meanP[i]! - ai * meanI[i]!;
  }

  const meanA = boxMean2D(a, rows, cols, fh, fw);
  const meanB = boxMean2D(b, rows, cols, fh, fw);
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = meanA[i]! * g.data[i]! + meanB[i]!;
  }
  return flatTo2D(out, rows, cols);
}

/** Estimates additive white Gaussian noise sigma via Immerkaer's fast 3x3 Laplacian operator. */
export function estimateNoiseSigma(data: Float64Array, rows: number, cols: number): number {
  if (rows < 3 || cols < 3) {
    return 0.05 * dynamicRange(data);
  }
  let sumAbs = 0;
  let count = 0;
  for (let r = 1; r < rows - 1; r++) {
    const prev = (r - 1) * cols;
    const curr = r * cols;
    const next = (r + 1) * cols;
    for (let c = 1; c < cols - 1; c++) {
      const lap =
        data[prev + c - 1]! -
        2 * data[prev + c]! +
        data[prev + c + 1]! -
        2 * data[curr + c - 1]! +
        4 * data[curr + c]! -
        2 * data[curr + c + 1]! +
        data[next + c - 1]! -
        2 * data[next + c]! +
        data[next + c + 1]!;
      if (Number.isFinite(lap)) {
        sumAbs += Math.abs(lap);
        count++;
      }
    }
  }
  if (count === 0) return 0.05;
  const sigma = (Math.sqrt(Math.PI / 2) / (6 * count)) * sumAbs;
  return sigma > 1e-8 ? sigma : 0.01 * dynamicRange(data);
}

/**
 * Applies Non-Local Means (NLM) denoising (Buades, Coll & Morel 2005;
 * MATLAB `imnlmfilt` parity).
 *
 * Uses O(S^2 * N) integral/box-summed squared-difference shifts so comparison
 * patch evaluation is independent of `comparisonWindowSize`.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param options - Optional `degreeOfSmoothing`, `searchWindowSize` (default `21`), `comparisonWindowSize` (default `5`)
 * @returns Non-local means denoised image
 */
export function imnlmfilt(image: Image2D, options?: ImnlmfiltOptions): Image2D;
export function imnlmfilt(image: Image3D, options?: ImnlmfiltOptions): Image3D;
export function imnlmfilt(
  image: Image2D | Image3D,
  options: ImnlmfiltOptions = {}
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imnlmfilt', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      channels[ch] = imnlmfilt(extractChannel(image, ch), options);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imnlmfilt', image);
  const searchSize = options.searchWindowSize ?? 21;
  const compSize = options.comparisonWindowSize ?? 5;
  if (!Number.isInteger(searchSize) || searchSize < 1 || searchSize % 2 === 0) {
    throw new RangeError('imnlmfilt: searchWindowSize must be a positive odd integer');
  }
  if (!Number.isInteger(compSize) || compSize < 1 || compSize % 2 === 0) {
    throw new RangeError('imnlmfilt: comparisonWindowSize must be a positive odd integer');
  }
  const h =
    options.degreeOfSmoothing !== undefined
      ? assertImgPositiveNumber('imnlmfilt', 'degreeOfSmoothing', options.degreeOfSmoothing)
      : Math.max(1e-6, estimateNoiseSigma(data, rows, cols));

  const searchRad = Math.floor(searchSize / 2);
  const invH2 = 1 / (h * h);
  const n = rows * cols;
  const accVal = new Float64Array(n);
  const accW = new Float64Array(n);
  const maxW = new Float64Array(n);
  const sqDiff = new Float64Array(n);

  // Iterate over shift vectors (dr, dc) in the search window using fast box-mean patch distances
  for (let dr = -searchRad; dr <= searchRad; dr++) {
    for (let dc = -searchRad; dc <= searchRad; dc++) {
      if (dr === 0 && dc === 0) continue;
      for (let r = 0; r < rows; r++) {
        const mr = padIndex(r + dr, rows, 'reflect');
        const rBase = r * cols;
        const mBase = mr * cols;
        for (let c = 0; c < cols; c++) {
          const mc = padIndex(c + dc, cols, 'reflect');
          const d = data[rBase + c]! - data[mBase + mc]!;
          sqDiff[rBase + c] = d * d;
        }
      }
      // Patch mean squared difference via separable box mean
      const patchDist = boxMean2D(sqDiff, rows, cols, compSize, compSize);
      for (let r = 0; r < rows; r++) {
        const mr = padIndex(r + dr, rows, 'reflect');
        const rBase = r * cols;
        const mBase = mr * cols;
        for (let c = 0; c < cols; c++) {
          const mc = padIndex(c + dc, cols, 'reflect');
          const idx = rBase + c;
          const w = Math.exp(-patchDist[idx]! * invH2);
          accW[idx] = accW[idx]! + w;
          accVal[idx] = accVal[idx]! + w * data[mBase + mc]!;
          if (w > maxW[idx]!) maxW[idx] = w;
        }
      }
    }
  }

  // Add self-weight equal to max neighbor weight (or 1 when searchRad === 0)
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const sw = maxW[i]! > 0 ? maxW[i]! : 1;
    out[i] = (accVal[i]! + sw * data[i]!) / (accW[i]! + sw);
  }
  return flatTo2D(out, rows, cols);
}
