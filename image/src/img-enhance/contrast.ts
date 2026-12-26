/**
 * Contrast stretching, intensity adjustment, decorrelation stretch,
 * flat-field illumination correction, and unsharp-mask sharpening:
 * MATLAB `stretchlim`, `imadjust`, `imadjustn`, `decorrstretch`,
 * `imflatfield`, and `imsharpen` parity.
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  type Image3D,
  type NDImage,
  assert2DImage,
  assertImageFiniteNumber,
  assertImgPositiveNumber,
  clampScalar,
  extractChannel,
  flatTo2D,
  flattenND,
  is3DColorImage,
  stackChannels,
  unflattenND,
} from '../img-core/types.js';
import { imgaussfilt } from '../img-spatial/gaussian.js';

/** Options for {@link decorrstretch}. */
export interface DecorrstretchOptions {
  /** Stretching mode: `'correlation'` or `'covariance'` (default `'covariance'`, matching MATLAB). */
  mode?: 'covariance' | 'correlation';
  /** Optional target channel means (scalar or length-`C` vector). */
  targetMean?: number | readonly number[];
  /** Optional target channel standard deviations (scalar or length-`C` vector). */
  targetSigma?: number | readonly number[];
  /** Optional linear saturation tolerance `[low, high]` in `[0, 1]` applied after stretching. */
  tol?: readonly [number, number];
}

/** Options for {@link imsharpen}. */
export interface ImsharpenOptions {
  /** Standard deviation of the Gaussian lowpass filter (`> 0`, default `1`). */
  radius?: number;
  /** Strength of sharpening effect (`>= 0`, default `0.8`). */
  amount?: number;
  /** Minimum contrast threshold for edge sharpening (`in [0, 1]`, default `0`). */
  threshold?: number;
}

/** Options for {@link imflatfield}. */
export interface ImflatfieldOptions {
  /** Optional explicit Gaussian filter size (positive odd integer or `[h, w]`). */
  filterSize?: number | readonly [number, number];
}

/**
 * Computes `[low, high]` quantile contrast-stretch limits on a 256-bin histogram
 * matching MATLAB `stretchlim` on `[0, 1]` normalized data.
 */
function stretchlimFlat(data: Float64Array, tolLow: number, tolHigh: number): [number, number] {
  const nBins = 256;
  const hist = new Uint32Array(nBins);
  let validCount = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) return [NaN, NaN];
    const clamped = v < 0 ? 0 : v > 1 ? 1 : v;
    const bin = Math.round(clamped * (nBins - 1));
    hist[bin] = hist[bin]! + 1;
    validCount++;
  }
  if (validCount === 0) return [0, 1];

  let cum = 0;
  let iLow = 0;
  let iHigh = nBins - 1;
  let foundLow = false;
  let foundHigh = false;
  for (let b = 0; b < nBins; b++) {
    cum += hist[b]!;
    const cdf = cum / validCount;
    if (!foundLow && cdf > tolLow) {
      iLow = b;
      foundLow = true;
    }
    if (!foundHigh && cdf >= tolHigh) {
      iHigh = b;
      foundHigh = true;
    }
  }
  if (iLow >= iHigh) {
    return [0, 1];
  }
  return [iLow / (nBins - 1), iHigh / (nBins - 1)];
}

/**
 * Finds lower and upper intensity limits to contrast-stretch an image
 * (MATLAB `stretchlim` parity).
 *
 * Defaults to saturating the bottom 1% and top 1% of pixels (`tol = [0.01, 0.99]`).
 * Returns `[low, high]` for 2-D grayscale or N-D images, and
 * `[[lowR, lowG, lowB], [highR, highG, highB]]` for 3-D `H x W x 3` RGB images.
 *
 * @param image - Grayscale (`Image2D`), RGB (`H x W x 3`), or N-D image with intensities in `[0, 1]`
 * @param tol - Saturation fraction scalar `p` (interpreted as `[p, 1 - p]`) or `[lowFrac, highFrac]` (default `[0.01, 0.99]`)
 * @returns `[low, high]` pair or `[[lows...], [highs...]]` for RGB images
 */
export function stretchlim(
  image: Image2D,
  tol?: number | readonly [number, number]
): [number, number];
export function stretchlim(
  image: Image3D,
  tol?: number | readonly [number, number]
): [number[], number[]];
export function stretchlim(
  image: NDImage,
  tol: number | readonly [number, number] = [0.01, 0.99]
): [number, number] | [number[], number[]] {
  let tolLow: number;
  let tolHigh: number;
  if (typeof tol === 'number') {
    const t = assertImageFiniteNumber('stretchlim', 'tol', tol);
    if (t < 0 || t >= 0.5) {
      throw new RangeError('stretchlim: scalar tol must be in [0, 0.5)');
    }
    tolLow = t;
    tolHigh = 1 - t;
  } else if (Array.isArray(tol) && tol.length === 2) {
    tolLow = assertImageFiniteNumber('stretchlim', 'tol[0]', tol[0]);
    tolHigh = assertImageFiniteNumber('stretchlim', 'tol[1]', tol[1]);
    if (tolLow < 0 || tolHigh > 1 || tolLow >= tolHigh) {
      throw new RangeError('stretchlim: tol must satisfy 0 <= tol[0] < tol[1] <= 1');
    }
  } else {
    throw new TypeError('stretchlim: tol must be a scalar or [low, high] pair');
  }

  const flat = flattenND('stretchlim', image);
  if (flat.data.length === 0) {
    throw new RangeError('stretchlim: image must not be empty');
  }

  // RGB H x W x 3 image -> per-channel limits [[low_0..], [high_0..]]
  if (flat.shape.length === 3 && flat.shape[2] === 3) {
    const img3 = image as Image3D;
    const lows: number[] = [];
    const highs: number[] = [];
    for (let ch = 0; ch < 3; ch++) {
      const chFlat = assert2DImage('stretchlim', extractChannel(img3, ch));
      const [lo, hi] = stretchlimFlat(chFlat.data, tolLow, tolHigh);
      lows.push(lo);
      highs.push(hi);
    }
    return [lows, highs];
  }

  return stretchlimFlat(flat.data, tolLow, tolHigh);
}

/** Applies piecewise power-law intensity remapping to a flat buffer. */
function remapIntensityFlat(
  data: Float64Array,
  lowIn: number,
  highIn: number,
  lowOut: number,
  highOut: number,
  gamma: number
): Float64Array {
  const out = new Float64Array(data.length);
  const inSpan = highIn - lowIn;
  const outSpan = highOut - lowOut;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isNaN(v)) {
      out[i] = NaN;
      continue;
    }
    const norm = inSpan === 0 ? (v >= highIn ? 1 : 0) : clampScalar((v - lowIn) / inSpan, 0, 1);
    out[i] = lowOut + outSpan * Math.pow(norm, gamma);
  }
  return out;
}

/**
 * Adjusts image intensity values with linear remapping and gamma correction
 * (MATLAB `imadjust` parity).
 *
 * Maps intensities in `[lowIn, highIn]` (defaulting to `stretchlim(image)`) to
 * `[lowOut, highOut]` (default `[0, 1]`) with curve exponent `gamma` (default `1`).
 * Supports 2-D grayscale and 3-D `H x W x 3` RGB images (including per-channel limits/gamma).
 *
 * @param image - 2-D grayscale or `H x W x 3` RGB image in `[0, 1]`
 * @param lowHighIn - Input range `[low, high]` or per-channel `[[lows], [highs]]` (default `stretchlim(image)`)
 * @param lowHighOut - Output range `[low, high]` or per-channel `[[lows], [highs]]` (default `[0, 1]`)
 * @param gamma - Positive gamma exponent scalar or 3-element RGB array (default `1`)
 * @returns Contrast-adjusted image
 */
export function imadjust(
  image: Image2D,
  lowHighIn?: readonly [number, number],
  lowHighOut?: readonly [number, number],
  gamma?: number
): Image2D;
export function imadjust(
  image: Image3D,
  lowHighIn?: readonly [number, number] | readonly [readonly number[], readonly number[]],
  lowHighOut?: readonly [number, number] | readonly [readonly number[], readonly number[]],
  gamma?: number | readonly number[]
): Image3D;
export function imadjust(
  image: Image2D | Image3D,
  lowHighIn?: readonly [number, number] | readonly [readonly number[], readonly number[]],
  lowHighOut: readonly [number, number] | readonly [readonly number[], readonly number[]] = [0, 1],
  gamma: number | readonly number[] = 1
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imadjust', image);
    const numCh = flat.shape[2]!;
    const defaultIn =
      lowHighIn === undefined ? (stretchlim(image) as [number[], number[]]) : lowHighIn;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      const inPair: [number, number] = Array.isArray(defaultIn[0])
        ? [(defaultIn[0] as readonly number[])[ch]!, (defaultIn[1] as readonly number[])[ch]!]
        : [defaultIn[0] as number, defaultIn[1] as number];
      const outPair: [number, number] = Array.isArray(lowHighOut[0])
        ? [(lowHighOut[0] as readonly number[])[ch]!, (lowHighOut[1] as readonly number[])[ch]!]
        : [lowHighOut[0] as number, lowHighOut[1] as number];
      const g = Array.isArray(gamma) ? gamma[ch]! : gamma;
      channels[ch] = imadjust(extractChannel(image, ch), inPair, outPair, g);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imadjust', image);
  const inRange =
    lowHighIn === undefined
      ? stretchlim(image)
      : ([
          assertImageFiniteNumber(
            'imadjust',
            'lowHighIn[0]',
            (lowHighIn as readonly [number, number])[0]
          ),
          assertImageFiniteNumber(
            'imadjust',
            'lowHighIn[1]',
            (lowHighIn as readonly [number, number])[1]
          ),
        ] as [number, number]);
  const outRange: [number, number] = [
    assertImageFiniteNumber(
      'imadjust',
      'lowHighOut[0]',
      (lowHighOut as readonly [number, number])[0]
    ),
    assertImageFiniteNumber(
      'imadjust',
      'lowHighOut[1]',
      (lowHighOut as readonly [number, number])[1]
    ),
  ];
  const g = assertImgPositiveNumber(
    'imadjust',
    'gamma',
    typeof gamma === 'number' ? gamma : gamma[0]
  );
  if (inRange[0] >= inRange[1]) {
    throw new RangeError('imadjust: lowHighIn must satisfy low < high');
  }
  const out = remapIntensityFlat(data, inRange[0], inRange[1], outRange[0], outRange[1], g);
  return flatTo2D(out, rows, cols);
}

/**
 * Adjusts intensity values of an N-D (e.g. 3-D volumetric) grayscale image
 * (MATLAB `imadjustn` parity).
 *
 * @param volume - Input N-D numeric array with values in `[0, 1]`
 * @param lowHighIn - Input `[low, high]` limits (default `stretchlim(volume)`)
 * @param lowHighOut - Output `[low, high]` limits (default `[0, 1]`)
 * @param gamma - Positive gamma exponent (default `1`)
 * @returns Contrast-adjusted N-D array
 */
export function imadjustn(
  volume: NDImage,
  lowHighIn?: readonly [number, number],
  lowHighOut: readonly [number, number] = [0, 1],
  gamma: number = 1
): NDImage {
  const flat = flattenND('imadjustn', volume);
  if (flat.data.length === 0) {
    throw new RangeError('imadjustn: volume must not be empty');
  }
  const inRange: [number, number] =
    lowHighIn === undefined
      ? stretchlimFlat(flat.data, 0.01, 0.99)
      : [
          assertImageFiniteNumber('imadjustn', 'lowHighIn[0]', lowHighIn[0]),
          assertImageFiniteNumber('imadjustn', 'lowHighIn[1]', lowHighIn[1]),
        ];
  const outRange: [number, number] = [
    assertImageFiniteNumber('imadjustn', 'lowHighOut[0]', lowHighOut[0]),
    assertImageFiniteNumber('imadjustn', 'lowHighOut[1]', lowHighOut[1]),
  ];
  const g = assertImgPositiveNumber('imadjustn', 'gamma', gamma);
  if (inRange[0] >= inRange[1]) {
    throw new RangeError('imadjustn: lowHighIn must satisfy low < high');
  }
  const out = remapIntensityFlat(flat.data, inRange[0], inRange[1], outRange[0], outRange[1], g);
  return unflattenND(out, flat.shape);
}

/**
 * Pure TypeScript cyclic Jacobi eigensolver for small symmetric positive semi-definite
 * `c x c` covariance/correlation matrices (e.g. `c = 3` for RGB, or arbitrary `c`).
 */
function jacobiSymmetricEigen(
  mat: Float64Array,
  n: number
): { values: Float64Array; vectors: Float64Array } {
  const A = new Float64Array(mat);
  const V = new Float64Array(n * n);
  for (let i = 0; i < n; i++) V[i * n + i] = 1;

  const maxSweeps = 60;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q]!;
        if (Math.abs(apq) > maxOff) maxOff = Math.abs(apq);
        if (Math.abs(apq) <= 1e-15) continue;
        const app = A[p * n + p]!;
        const aqq = A[q * n + q]!;
        const tau = (aqq - app) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        A[p * n + p] = app - t * apq;
        A[q * n + q] = aqq + t * apq;
        A[p * n + q] = 0;
        A[q * n + p] = 0;

        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = A[r * n + p]!;
          const arq = A[r * n + q]!;
          A[r * n + p] = c * arp - s * arq;
          A[p * n + r] = A[r * n + p]!;
          A[r * n + q] = s * arp + c * arq;
          A[q * n + r] = A[r * n + q]!;
        }
        for (let r = 0; r < n; r++) {
          const vrp = V[r * n + p]!;
          const vrq = V[r * n + q]!;
          V[r * n + p] = c * vrp - s * vrq;
          V[r * n + q] = s * vrp + c * vrq;
        }
      }
    }
    if (maxOff <= 1e-15) break;
  }

  const values = new Float64Array(n);
  for (let i = 0; i < n; i++) values[i] = A[i * n + i]!;
  return { values, vectors: V };
}

/**
 * Applies a decorrelation stretch to a multi-channel `H x W x C` image to enhance
 * color separation across correlated bands (MATLAB `decorrstretch` parity).
 *
 * Computes band means and covariance (or correlation), eigendecomposes `Sigma = V D V^T`,
 * applies the whitening-and-recoloring transform `T = diag(targetSigma) * V * D^{-1/2} * V^T`,
 * and optionally applies linear contrast saturation (`tol`).
 *
 * @param image - Multi-channel `H x W x C` image
 * @param options - Optional `mode`, `targetMean`, `targetSigma`, and `tol`
 * @returns Decorrelation-stretched `H x W x C` image
 */
export function decorrstretch(image: Image3D, options: DecorrstretchOptions = {}): Image3D {
  const flat = flattenND('decorrstretch', image);
  if (flat.shape.length !== 3) {
    throw new TypeError('decorrstretch: expected a 3-D multi-channel image (H x W x C)');
  }
  const [rows, cols, nb] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
  const nPx = rows * cols;
  if (nPx === 0 || nb === 0) {
    throw new RangeError('decorrstretch: image must not be empty');
  }
  const mode = options.mode ?? 'covariance';
  if (mode !== 'covariance' && mode !== 'correlation') {
    throw new TypeError(`decorrstretch: mode must be 'covariance' or 'correlation'`);
  }

  // Band means
  const mean = new Float64Array(nb);
  for (let i = 0; i < nPx; i++) {
    const base = i * nb;
    for (let b = 0; b < nb; b++) {
      mean[b] = mean[b]! + flat.data[base + b]!;
    }
  }
  for (let b = 0; b < nb; b++) mean[b] = mean[b]! / nPx;

  // Covariance matrix
  const cov = new Float64Array(nb * nb);
  const denom = nPx > 1 ? nPx - 1 : 1;
  for (let i = 0; i < nPx; i++) {
    const base = i * nb;
    for (let a = 0; a < nb; a++) {
      const da = flat.data[base + a]! - mean[a]!;
      for (let b = a; b < nb; b++) {
        const db = flat.data[base + b]! - mean[b]!;
        cov[a * nb + b] = cov[a * nb + b]! + da * db;
      }
    }
  }
  for (let a = 0; a < nb; a++) {
    for (let b = a; b < nb; b++) {
      const v = cov[a * nb + b]! / denom;
      cov[a * nb + b] = v;
      cov[b * nb + a] = v;
    }
  }

  const origSigma = new Float64Array(nb);
  for (let b = 0; b < nb; b++) {
    origSigma[b] = Math.sqrt(Math.max(0, cov[b * nb + b]!));
  }

  const targetMean = new Float64Array(nb);
  if (options.targetMean === undefined) {
    targetMean.set(mean);
  } else if (typeof options.targetMean === 'number') {
    targetMean.fill(assertImageFiniteNumber('decorrstretch', 'targetMean', options.targetMean));
  } else if (Array.isArray(options.targetMean) && options.targetMean.length === nb) {
    for (let b = 0; b < nb; b++) {
      targetMean[b] = assertImageFiniteNumber(
        'decorrstretch',
        `targetMean[${b}]`,
        options.targetMean[b]
      );
    }
  } else {
    throw new RangeError(`decorrstretch: targetMean must be scalar or length ${nb}`);
  }

  const targetSigma = new Float64Array(nb);
  if (options.targetSigma === undefined) {
    targetSigma.set(origSigma);
  } else if (typeof options.targetSigma === 'number') {
    targetSigma.fill(assertImgPositiveNumber('decorrstretch', 'targetSigma', options.targetSigma));
  } else if (Array.isArray(options.targetSigma) && options.targetSigma.length === nb) {
    for (let b = 0; b < nb; b++) {
      targetSigma[b] = assertImgPositiveNumber(
        'decorrstretch',
        `targetSigma[${b}]`,
        options.targetSigma[b]
      );
    }
  } else {
    throw new RangeError(`decorrstretch: targetSigma must be scalar or length ${nb}`);
  }

  // Build matrix to eigendecompose (correlation if requested, else covariance)
  const eigInput = new Float64Array(nb * nb);
  if (mode === 'correlation') {
    for (let a = 0; a < nb; a++) {
      for (let b = 0; b < nb; b++) {
        const sa = origSigma[a]!;
        const sb = origSigma[b]!;
        eigInput[a * nb + b] = sa > 0 && sb > 0 ? cov[a * nb + b]! / (sa * sb) : a === b ? 1 : 0;
      }
    }
  } else {
    eigInput.set(cov);
  }

  const { values, vectors: V } = jacobiSymmetricEigen(eigInput, nb);

  // Build linear transform T = diag(targetSigma) * V * diag(invSqrtLambda) * V^T (* diag(1/origSigma) if correlation)
  let maxEig = 0;
  for (let b = 0; b < nb; b++) {
    if (values[b]! > maxEig) maxEig = values[b]!;
  }
  const eigFloor = Math.max(1e-12, maxEig * 1e-12);

  const T = new Float64Array(nb * nb);
  for (let r = 0; r < nb; r++) {
    for (let c = 0; c < nb; c++) {
      let acc = 0;
      for (let k = 0; k < nb; k++) {
        const lam = values[k]! > eigFloor ? values[k]! : eigFloor;
        acc += (V[r * nb + k]! * V[c * nb + k]!) / Math.sqrt(lam);
      }
      const preScale = mode === 'correlation' && origSigma[c]! > 0 ? 1 / origSigma[c]! : 1;
      T[r * nb + c] = targetSigma[r]! * acc * preScale;
    }
  }

  const out = new Float64Array(flat.data.length);
  for (let i = 0; i < nPx; i++) {
    const base = i * nb;
    for (let r = 0; r < nb; r++) {
      let acc = targetMean[r]!;
      const tBase = r * nb;
      for (let c = 0; c < nb; c++) {
        acc += T[tBase + c]! * (flat.data[base + c]! - mean[c]!);
      }
      out[base + r] = acc;
    }
  }

  // Optional linear contrast saturation across bands
  if (options.tol !== undefined) {
    const [tLo, tHi] = options.tol;
    const low = assertImageFiniteNumber('decorrstretch', 'tol[0]', tLo);
    const high = assertImageFiniteNumber('decorrstretch', 'tol[1]', tHi);
    if (low < 0 || high > 1 || low >= high) {
      throw new RangeError('decorrstretch: tol must satisfy 0 <= tol[0] < tol[1] <= 1');
    }
    const chBuf = new Float64Array(nPx);
    for (let b = 0; b < nb; b++) {
      for (let i = 0; i < nPx; i++) chBuf[i] = out[i * nb + b]!;
      const sorted = new Float64Array(chBuf).sort();
      const vLo = sorted[Math.floor(low * (nPx - 1))]!;
      const vHi = sorted[Math.floor(high * (nPx - 1))]!;
      const span = vHi - vLo;
      if (span > 0) {
        for (let i = 0; i < nPx; i++) {
          out[i * nb + b] = clampScalar((out[i * nb + b]! - vLo) / span, 0, 1);
        }
      }
    }
  }

  return unflattenND(out, [rows, cols, nb]) as Image3D;
}

/**
 * Performs 2-D shading / flat-field illumination correction (MATLAB `imflatfield` parity).
 *
 * Estimates the slowly varying illumination field via a Gaussian filter with standard
 * deviation `sigma` (optionally weighted by a binary `mask`), divides the image by the
 * illumination estimate, and rescales by the mean intensity.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param sigma - Positive Gaussian smoothing standard deviation (scalar or `[sigmaY, sigmaX]`)
 * @param mask - Optional 2-D binary foreground mask (`1` = include in background fit, `0` = exclude)
 * @param options - Optional `{ filterSize }`
 * @returns Flat-field corrected image
 */
export function imflatfield(
  image: Image2D,
  sigma: number | readonly [number, number],
  mask?: Image2D,
  options?: ImflatfieldOptions
): Image2D;
export function imflatfield(
  image: Image3D,
  sigma: number | readonly [number, number],
  mask?: Image2D,
  options?: ImflatfieldOptions
): Image3D;
export function imflatfield(
  image: Image2D | Image3D,
  sigma: number | readonly [number, number],
  mask?: Image2D,
  options: ImflatfieldOptions = {}
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imflatfield', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      channels[ch] = imflatfield(extractChannel(image, ch), sigma, mask, options);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imflatfield', image);
  const gOpts = options.filterSize !== undefined ? { filterSize: options.filterSize } : {};

  let illumData: Float64Array;
  if (mask !== undefined) {
    const m = assert2DImage('imflatfield', mask);
    if (m.rows !== rows || m.cols !== cols) {
      throw new RangeError('imflatfield: mask must have the same dimensions as image');
    }
    // Normalized convolution: smooth(I * M) / smooth(M)
    const maskedBuf = new Float64Array(rows * cols);
    const maskBinary = new Float64Array(rows * cols);
    for (let i = 0; i < maskedBuf.length; i++) {
      const w = m.data[i]! !== 0 ? 1 : 0;
      maskBinary[i] = w;
      maskedBuf[i] = data[i]! * w;
    }
    const num = assert2DImage(
      'imflatfield',
      imgaussfilt(flatTo2D(maskedBuf, rows, cols), sigma, gOpts)
    );
    const den = assert2DImage(
      'imflatfield',
      imgaussfilt(flatTo2D(maskBinary, rows, cols), sigma, gOpts)
    );
    illumData = new Float64Array(rows * cols);
    for (let i = 0; i < illumData.length; i++) {
      illumData[i] = den.data[i]! > 1e-12 ? num.data[i]! / den.data[i]! : data[i]!;
    }
  } else {
    illumData = assert2DImage('imflatfield', imgaussfilt(image, sigma, gOpts)).data;
  }

  let meanVal = 0;
  for (let i = 0; i < data.length; i++) meanVal += data[i]!;
  meanVal /= data.length;

  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const ill = illumData[i]!;
    out[i] = ill > 1e-12 ? (data[i]! / ill) * meanVal : data[i]!;
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Sharpens a 2-D grayscale or `H x W x C` color image using unsharp masking
 * (MATLAB `imsharpen` parity).
 *
 * Computes `detail = image - imgaussfilt(image, radius)` and adds `amount * detail`
 * wherever `|detail| >= threshold`.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param options - Optional `radius` (default `1`), `amount` (default `0.8`), `threshold` (default `0`)
 * @returns Sharpened image
 */
export function imsharpen(image: Image2D, options?: ImsharpenOptions): Image2D;
export function imsharpen(image: Image3D, options?: ImsharpenOptions): Image3D;
export function imsharpen(
  image: Image2D | Image3D,
  options: ImsharpenOptions = {}
): Image2D | Image3D {
  const radius = assertImgPositiveNumber('imsharpen', 'radius', options.radius ?? 1);
  const amount = assertImageFiniteNumber('imsharpen', 'amount', options.amount ?? 0.8);
  if (amount < 0) {
    throw new RangeError('imsharpen: amount must be non-negative');
  }
  const thresh = assertImageFiniteNumber('imsharpen', 'threshold', options.threshold ?? 0);
  if (thresh < 0 || thresh > 1) {
    throw new RangeError('imsharpen: threshold must be in [0, 1]');
  }

  if (is3DColorImage(image)) {
    const flat = flattenND('imsharpen', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      channels[ch] = imsharpen(extractChannel(image, ch), options);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imsharpen', image);
  const blurred = assert2DImage('imsharpen', imgaussfilt(image, radius)).data;

  // Dynamic range scaling for threshold comparison
  let lo = Infinity;
  let hi = -Infinity;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isFinite(v)) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
    }
  }
  const span = Number.isFinite(hi - lo) && hi > lo ? hi - lo : 1;
  const effThresh = thresh * span;

  const out = new Float64Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const orig = data[i]!;
    const detail = orig - blurred[i]!;
    if (Math.abs(detail) >= effThresh) {
      out[i] = orig + amount * detail;
    } else {
      out[i] = orig;
    }
  }
  return flatTo2D(out, rows, cols);
}
