/**
 * Wolfram Language / Mathematica image-processing equivalents mapped onto plain
 * MathTS numeric image arrays:
 * `binarize` (`Binarize`), `threshold` (`Threshold`), `edgeDetect` (`EdgeDetect`),
 * `imageAdjust` (`ImageAdjust`), `imageRotate` (`ImageRotate`),
 * `imagePeriodogram` (`ImagePeriodogram`), and `alphaChannel` (`AlphaChannel`).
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
import { fft2Flat, fftshift2Flat } from '../img-core/fft-nd.js';
import { gaussianFilter } from '../img-spatial/gaussian.js';
import { sobel } from '../img-spatial/derivatives.js';

/** Named automatic thresholding methods for {@link binarize}. */
export type BinarizeMethod = 'otsu' | 'mean' | 'median' | 'kapur';

/** Thresholding method names for {@link threshold} (Wolfram `Threshold`). */
export type ThresholdMethod =
  'hard' | 'soft' | 'firm' | 'hyperbolic' | 'piecewiseGarrote' | 'largest' | 'median';

/** Specification object for {@link threshold}. */
export interface ThresholdOptions {
  /** Thresholding rule (default `'hard'`). */
  method?: ThresholdMethod;
  /** Scalar threshold value (default `1e-10` for `'hard'`/`'soft'`, or count `k` for `'largest'`). */
  value?: number;
  /** Upper threshold `t2` for `'firm'` thresholding (`t2 > value`). */
  upperValue?: number;
}

/** Edge detector methods for {@link edgeDetect}. */
export type EdgeDetectMethod = 'canny' | 'sobel' | 'prewitt' | 'roberts' | 'marrHildreth';

/** Options for {@link edgeDetect}. */
export interface EdgeDetectOptions {
  /** Edge detection algorithm: `'canny'` (default), `'sobel'`, `'prewitt'`, `'roberts'`, or `'marrHildreth'`. */
  method?: EdgeDetectMethod;
}

/** Interpolation methods for {@link imageRotate}. */
export type RotateResampling = 'nearest' | 'bilinear' | 'bicubic';

/** Options for {@link imageRotate}. */
export interface ImageRotateOptions {
  /** Interpolation method: `'bilinear'` (default), `'nearest'`, or `'bicubic'`. */
  resampling?: RotateResampling;
  /** Canvas sizing: `'fit'` (expand to contain entire rotated image, default) or `'crop'` (keep original size). */
  size?: 'fit' | 'crop';
  /** Background fill value for pixels outside the rotated source (default `0`). */
  background?: number;
}

/** Options for {@link imagePeriodogram}. */
export interface ImagePeriodogramOptions {
  /** Apply `log(1 + |F|^2)` compression and normalize to `[0, 1]` (default `true`, matching Wolfram display). */
  logScale?: boolean;
  /** Subtract image mean (DC component) before computing spectrum (default `false`). */
  removeMean?: boolean;
}

/** Computes Otsu's optimal global threshold over finite values in a flat buffer. */
export function computeOtsuThreshold(data: Float64Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  let count = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isFinite(v)) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      count++;
    }
  }
  if (count === 0 || hi <= lo) return Number.isFinite(lo) ? lo : 0;

  const nBins = 256;
  const hist = new Float64Array(nBins);
  const scale = (nBins - 1) / (hi - lo);
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (!Number.isFinite(v)) continue;
    const b = Math.min(nBins - 1, Math.max(0, Math.round((v - lo) * scale)));
    hist[b] = hist[b]! + 1;
  }

  let totalMean = 0;
  for (let b = 0; b < nBins; b++) totalMean += b * hist[b]!;

  let wB = 0;
  let sumB = 0;
  let bestVar = -1;
  let bestBin = 0;
  for (let b = 0; b < nBins - 1; b++) {
    wB += hist[b]!;
    if (wB === 0) continue;
    const wF = count - wB;
    if (wF === 0) break;
    sumB += b * hist[b]!;
    const mB = sumB / wB;
    const mF = (totalMean - sumB) / wF;
    const betweenVar = wB * wF * (mB - mF) * (mB - mF);
    if (betweenVar > bestVar) {
      bestVar = betweenVar;
      bestBin = b;
    }
  }
  return lo + (bestBin + 0.5) / scale;
}

/** Computes Kapur's maximum-entropy threshold over finite values in a flat buffer. */
export function computeKapurThreshold(data: Float64Array): number {
  let lo = Infinity;
  let hi = -Infinity;
  let count = 0;
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (Number.isFinite(v)) {
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      count++;
    }
  }
  if (count === 0 || hi <= lo) return Number.isFinite(lo) ? lo : 0;

  const nBins = 256;
  const prob = new Float64Array(nBins);
  const scale = (nBins - 1) / (hi - lo);
  for (let i = 0; i < data.length; i++) {
    const v = data[i]!;
    if (!Number.isFinite(v)) continue;
    const b = Math.min(nBins - 1, Math.max(0, Math.round((v - lo) * scale)));
    prob[b] = prob[b]! + 1 / count;
  }

  let bestH = -Infinity;
  let bestBin = 0;
  for (let t = 0; t < nBins - 1; t++) {
    let p0 = 0;
    for (let b = 0; b <= t; b++) p0 += prob[b]!;
    const p1 = 1 - p0;
    if (p0 <= 1e-12 || p1 <= 1e-12) continue;
    let h0 = 0;
    for (let b = 0; b <= t; b++) {
      if (prob[b]! > 0) {
        const q = prob[b]! / p0;
        h0 -= q * Math.log(q);
      }
    }
    let h1 = 0;
    for (let b = t + 1; b < nBins; b++) {
      if (prob[b]! > 0) {
        const q = prob[b]! / p1;
        h1 -= q * Math.log(q);
      }
    }
    if (h0 + h1 > bestH) {
      bestH = h0 + h1;
      bestBin = t;
    }
  }
  return lo + (bestBin + 0.5) / scale;
}

/**
 * Converts an image or N-D numeric array to a binary `0`/`1` array
 * (Wolfram Language `Binarize` parity).
 *
 * - Default (omitted threshold): automatic Otsu optimal threshold (`x > t ? 1 : 0`).
 * - Scalar threshold `t`: `x > t ? 1 : 0`.
 * - Range `[t1, t2]`: `x >= t1 && x <= t2 ? 1 : 0`.
 * - Predicate `(v: number) => boolean`: `predicate(x) ? 1 : 0`.
 * - Named method `'otsu' | 'mean' | 'median' | 'kapur'`.
 *
 * @param image - Input N-D numeric array
 * @param spec - Optional threshold number, `[low, high]` interval, predicate, or method name (default `'otsu'`)
 * @returns Binary N-D array (`0` and `1`, propagating `NaN`)
 */
export function binarize(
  image: NDImage,
  spec: number | readonly [number, number] | BinarizeMethod | ((v: number) => boolean) = 'otsu'
): NDImage {
  const flat = flattenND('binarize', image);
  const n = flat.data.length;
  const out = new Float64Array(n);
  if (n === 0) return unflattenND(out, flat.shape);

  if (typeof spec === 'function') {
    for (let i = 0; i < n; i++) {
      const v = flat.data[i]!;
      out[i] = Number.isNaN(v) ? NaN : spec(v) ? 1 : 0;
    }
    return unflattenND(out, flat.shape);
  }

  if (Array.isArray(spec)) {
    if (spec.length !== 2) {
      throw new RangeError('binarize: threshold interval must have length 2 ([low, high])');
    }
    const lo = assertImageFiniteNumber('binarize', 'threshold[0]', spec[0]);
    const hi = assertImageFiniteNumber('binarize', 'threshold[1]', spec[1]);
    if (lo > hi) throw new RangeError('binarize: threshold interval must satisfy low <= high');
    for (let i = 0; i < n; i++) {
      const v = flat.data[i]!;
      out[i] = Number.isNaN(v) ? NaN : v >= lo && v <= hi ? 1 : 0;
    }
    return unflattenND(out, flat.shape);
  }

  let thresh: number;
  if (typeof spec === 'number') {
    thresh = assertImageFiniteNumber('binarize', 'threshold', spec);
  } else if (spec === 'otsu') {
    thresh = computeOtsuThreshold(flat.data);
  } else if (spec === 'kapur') {
    thresh = computeKapurThreshold(flat.data);
  } else if (spec === 'mean') {
    let sum = 0;
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(flat.data[i]!)) {
        sum += flat.data[i]!;
        cnt++;
      }
    }
    thresh = cnt > 0 ? sum / cnt : 0;
  } else if (spec === 'median') {
    const finite: number[] = [];
    for (let i = 0; i < n; i++) {
      if (Number.isFinite(flat.data[i]!)) finite.push(flat.data[i]!);
    }
    finite.sort((a, b) => a - b);
    const m = finite.length;
    thresh =
      m === 0
        ? 0
        : m % 2 === 1
          ? finite[(m - 1) / 2]!
          : 0.5 * (finite[m / 2 - 1]! + finite[m / 2]!);
  } else {
    throw new TypeError(`binarize: unsupported threshold specification "${String(spec)}"`);
  }

  for (let i = 0; i < n; i++) {
    const v = flat.data[i]!;
    out[i] = Number.isNaN(v) ? NaN : v > thresh ? 1 : 0;
  }
  return unflattenND(out, flat.shape);
}

/**
 * Thresholds small-magnitude entries of an N-D numeric array to zero
 * (Wolfram Language `Threshold` parity).
 *
 * Supports `'hard'` (default, `t = 1e-10`), `'soft'`, `'firm'`, `'hyperbolic'`,
 * `'piecewiseGarrote'`, `'largest'` (retain top-`k` magnitudes), and `'median'`
 * (universal wavelet threshold `sigma * sqrt(2 * ln(n))` from MAD).
 *
 * @param data - Input N-D numeric array
 * @param spec - Scalar hard threshold or {@link ThresholdOptions} object
 * @returns Thresholded N-D array with the same shape as `data`
 */
export function threshold(data: NDImage, spec: number | ThresholdOptions = {}): NDImage {
  const flat = flattenND('threshold', data);
  const n = flat.data.length;
  const out = new Float64Array(n);
  if (n === 0) return unflattenND(out, flat.shape);

  const opts: ThresholdOptions = typeof spec === 'number' ? { method: 'hard', value: spec } : spec;
  if (opts === null || typeof opts !== 'object') {
    throw new TypeError('threshold: spec must be a number or ThresholdOptions object');
  }
  const method = opts.method ?? 'hard';

  if (method === 'largest') {
    const kRaw = opts.value ?? Math.ceil(n / 2);
    const k = assertImageFiniteNumber('threshold', 'value', kRaw);
    if (!Number.isInteger(k) || k < 0) {
      throw new RangeError('threshold: largest count must be a non-negative integer');
    }
    if (k === 0) return unflattenND(out, flat.shape);
    const indices = Array.from({ length: n }, (_, i) => i);
    indices.sort((a, b) => Math.abs(flat.data[b]!) - Math.abs(flat.data[a]!));
    const keep = Math.min(k, n);
    for (let i = 0; i < keep; i++) {
      const idx = indices[i]!;
      out[idx] = flat.data[idx]!;
    }
    return unflattenND(out, flat.shape);
  }

  let t: number;
  if (method === 'median') {
    // Universal Donoho–Johnstone threshold using MAD/0.6745
    const mags = Array.from(flat.data, (v) => Math.abs(v))
      .filter(Number.isFinite)
      .sort((a, b) => a - b);
    const m = mags.length;
    const med =
      m === 0 ? 0 : m % 2 === 1 ? mags[(m - 1) / 2]! : 0.5 * (mags[m / 2 - 1]! + mags[m / 2]!);
    const sigma = med / 0.6744897501960817;
    t = sigma * Math.sqrt(2 * Math.log(Math.max(1, n)));
  } else {
    t = assertImageFiniteNumber('threshold', 'value', opts.value ?? 1e-10);
    if (t < 0) throw new RangeError('threshold: threshold value must be non-negative');
  }

  if (method === 'hard' || method === 'median') {
    for (let i = 0; i < n; i++) {
      const x = flat.data[i]!;
      out[i] = Number.isNaN(x) ? NaN : Math.abs(x) <= t ? 0 : x;
    }
    return unflattenND(out, flat.shape);
  }
  if (method === 'soft') {
    for (let i = 0; i < n; i++) {
      const x = flat.data[i]!;
      if (Number.isNaN(x)) out[i] = NaN;
      else if (Math.abs(x) <= t) out[i] = 0;
      else out[i] = (x > 0 ? 1 : -1) * (Math.abs(x) - t);
    }
    return unflattenND(out, flat.shape);
  }
  if (method === 'firm') {
    const t2 = assertImageFiniteNumber('threshold', 'upperValue', opts.upperValue ?? 2 * t);
    if (t2 <= t) throw new RangeError('threshold: firm upperValue must exceed value');
    const span = t2 - t;
    for (let i = 0; i < n; i++) {
      const x = flat.data[i]!;
      const ax = Math.abs(x);
      if (Number.isNaN(x)) out[i] = NaN;
      else if (ax <= t) out[i] = 0;
      else if (ax >= t2) out[i] = x;
      else out[i] = (x > 0 ? 1 : -1) * ((t2 * (ax - t)) / span);
    }
    return unflattenND(out, flat.shape);
  }
  if (method === 'hyperbolic') {
    const t2 = t * t;
    for (let i = 0; i < n; i++) {
      const x = flat.data[i]!;
      const ax = Math.abs(x);
      if (Number.isNaN(x)) out[i] = NaN;
      else if (ax <= t) out[i] = 0;
      else out[i] = (x > 0 ? 1 : -1) * Math.sqrt(Math.max(0, x * x - t2));
    }
    return unflattenND(out, flat.shape);
  }
  if (method === 'piecewiseGarrote') {
    const t2 = t * t;
    for (let i = 0; i < n; i++) {
      const x = flat.data[i]!;
      if (Number.isNaN(x)) out[i] = NaN;
      else if (Math.abs(x) <= t) out[i] = 0;
      else out[i] = x - t2 / x;
    }
    return unflattenND(out, flat.shape);
  }

  throw new TypeError(`threshold: unsupported method "${String(method)}"`);
}

/**
 * Detects edges in a 2-D grayscale image, returning a binary `0`/`1` edge map
 * (Wolfram Language `EdgeDetect` parity).
 *
 * Defaults to the Canny edge detector (`method = 'canny'`, `radius = 1`) with
 * Gaussian smoothing, Sobel gradients, directional non-maximum suppression, and
 * double-threshold hysteresis tracking. Also supports `'sobel'`, `'prewitt'`,
 * `'roberts'`, and `'marrHildreth'` (zero-crossings of LoG).
 *
 * @param image - 2-D grayscale image
 * @param radius - Gaussian smoothing scale `sigma` (`> 0`, default `1`)
 * @param edgeThreshold - Optional high edge threshold (auto-selected via Otsu on gradient magnitude if omitted)
 * @param options - Optional `{ method }`
 * @returns Binary 2-D edge image (`0` and `1`)
 */
export function edgeDetect(
  image: Image2D,
  radius: number = 1,
  edgeThreshold?: number,
  options: EdgeDetectOptions = {}
): Image2D {
  const { rows, cols, data } = assert2DImage('edgeDetect', image);
  const sigma = assertImgPositiveNumber('edgeDetect', 'radius', radius);
  if (edgeThreshold !== undefined) {
    const t = assertImageFiniteNumber('edgeDetect', 'threshold', edgeThreshold);
    if (t < 0) throw new RangeError('edgeDetect: threshold must be non-negative');
  }
  const method = options.method ?? 'canny';

  // Propagate NaN cleanly
  for (let i = 0; i < data.length; i++) {
    if (Number.isNaN(data[i]!)) {
      const nanBuf = new Float64Array(rows * cols);
      nanBuf.fill(NaN);
      return flatTo2D(nanBuf, rows, cols);
    }
  }

  if (method === 'marrHildreth') {
    const dyy = assert2DImage('edgeDetect', gaussianFilter(image, sigma, { order: [2, 0] })).data;
    const dxx = assert2DImage('edgeDetect', gaussianFilter(image, sigma, { order: [0, 2] })).data;
    const logBuf = new Float64Array(rows * cols);
    let maxAbs = 0;
    for (let i = 0; i < logBuf.length; i++) {
      const v = dyy[i]! + dxx[i]!;
      logBuf[i] = v;
      if (Math.abs(v) > maxAbs) maxAbs = Math.abs(v);
    }
    const zThresh = edgeThreshold ?? 0.05 * maxAbs;
    const out = new Float64Array(rows * cols);
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        const left = logBuf[r * cols + (c - 1)]!;
        const right = logBuf[r * cols + (c + 1)]!;
        const up = logBuf[(r - 1) * cols + c]!;
        const down = logBuf[(r + 1) * cols + c]!;
        const crossH = left * right < 0 && Math.abs(left - right) >= zThresh;
        const crossV = up * down < 0 && Math.abs(up - down) >= zThresh;
        out[r * cols + c] = crossH || crossV ? 1 : 0;
      }
    }
    return flatTo2D(out, rows, cols);
  }

  // Smooth first for Canny; raw or lightly smoothed for gradient methods
  const srcImg = method === 'canny' ? (gaussianFilter(image, sigma) as Image2D) : image;
  const src = assert2DImage('edgeDetect', srcImg);

  let gx: Float64Array;
  let gy: Float64Array;
  if (method === 'canny' || method === 'sobel') {
    gy = assert2DImage('edgeDetect', sobel(srcImg, { axis: 0 })).data;
    gx = assert2DImage('edgeDetect', sobel(srcImg, { axis: 1 })).data;
  } else if (method === 'prewitt') {
    gx = new Float64Array(rows * cols);
    gy = new Float64Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const r0 = Math.max(0, r - 1);
      const r2 = Math.min(rows - 1, r + 1);
      for (let c = 0; c < cols; c++) {
        const c0 = Math.max(0, c - 1);
        const c2 = Math.min(cols - 1, c + 1);
        const idx = r * cols + c;
        gx[idx] =
          src.data[r0 * cols + c2]! +
          src.data[r * cols + c2]! +
          src.data[r2 * cols + c2]! -
          (src.data[r0 * cols + c0]! + src.data[r * cols + c0]! + src.data[r2 * cols + c0]!);
        gy[idx] =
          src.data[r2 * cols + c0]! +
          src.data[r2 * cols + c]! +
          src.data[r2 * cols + c2]! -
          (src.data[r0 * cols + c0]! + src.data[r0 * cols + c]! + src.data[r0 * cols + c2]!);
      }
    }
  } else if (method === 'roberts') {
    gx = new Float64Array(rows * cols);
    gy = new Float64Array(rows * cols);
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const idx = r * cols + c;
        gx[idx] = src.data[(r + 1) * cols + (c + 1)]! - src.data[idx]!;
        gy[idx] = src.data[(r + 1) * cols + c]! - src.data[r * cols + (c + 1)]!;
      }
    }
  } else {
    throw new TypeError(`edgeDetect: unsupported method "${String(method)}"`);
  }

  const n = rows * cols;
  const mag = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    mag[i] = Math.hypot(gx[i]!, gy[i]!);
  }

  if (method !== 'canny') {
    const t = edgeThreshold ?? computeOtsuThreshold(mag);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = mag[i]! > t ? 1 : 0;
    return flatTo2D(out, rows, cols);
  }

  // Canny non-maximum suppression along quantized gradient direction
  const nms = new Float64Array(n);
  for (let r = 1; r < rows - 1; r++) {
    for (let c = 1; c < cols - 1; c++) {
      const idx = r * cols + c;
      const m = mag[idx]!;
      if (m === 0) continue;
      let angle = (Math.atan2(gy[idx]!, gx[idx]!) * 180) / Math.PI;
      if (angle < 0) angle += 180;
      let m1: number;
      let m2: number;
      if (angle < 22.5 || angle >= 157.5) {
        m1 = mag[r * cols + (c - 1)]!;
        m2 = mag[r * cols + (c + 1)]!;
      } else if (angle < 67.5) {
        m1 = mag[(r - 1) * cols + (c - 1)]!;
        m2 = mag[(r + 1) * cols + (c + 1)]!;
      } else if (angle < 112.5) {
        m1 = mag[(r - 1) * cols + c]!;
        m2 = mag[(r + 1) * cols + c]!;
      } else {
        m1 = mag[(r - 1) * cols + (c + 1)]!;
        m2 = mag[(r + 1) * cols + (c - 1)]!;
      }
      if (m >= m1 && m >= m2) {
        nms[idx] = m;
      }
    }
  }

  // Double-threshold hysteresis BFS
  const tHigh = edgeThreshold ?? Math.max(1e-12, computeOtsuThreshold(nms));
  const tLow = 0.4 * tHigh;
  const out = new Float64Array(n);
  const queue = new Int32Array(n);
  let head = 0;
  let tail = 0;

  for (let i = 0; i < n; i++) {
    if (nms[i]! >= tHigh) {
      out[i] = 1;
      queue[tail++] = i;
    }
  }
  while (head < tail) {
    const cur = queue[head++]!;
    const r = Math.floor(cur / cols);
    const c = cur - r * cols;
    for (let dr = -1; dr <= 1; dr++) {
      const nr = r + dr;
      if (nr < 0 || nr >= rows) continue;
      for (let dc = -1; dc <= 1; dc++) {
        const nc = c + dc;
        if (nc < 0 || nc >= cols) continue;
        const ni = nr * cols + nc;
        if (out[ni] === 0 && nms[ni]! >= tLow) {
          out[ni] = 1;
          queue[tail++] = ni;
        }
      }
    }
  }
  return flatTo2D(out, rows, cols);
}

/**
 * Rescales and adjusts contrast, brightness, and gamma of an image
 * (Wolfram Language `ImageAdjust` parity).
 *
 * - With no arguments: linearly rescales `[min(image), max(image)]` to `[0, 1]`.
 * - With `adjustment`: scalar contrast `c`, `[c, b]` (contrast, brightness), or `[c, b, g]` (contrast, brightness, gamma).
 * - Optional `inRange = [imin, imax]` and `outRange = [omin, omax]`.
 *
 * @param image - Input N-D numeric image
 * @param adjustment - Optional contrast `c`, `[c, b]`, or `[c, b, gamma]` (default `[0, 0, 1]`)
 * @param inRange - Optional input intensity range `[imin, imax]` (default `[min, max]` of image)
 * @param outRange - Optional output intensity range `[omin, omax]` (default `[0, 1]`)
 * @returns Adjusted N-D image
 */
export function imageAdjust(
  image: NDImage,
  adjustment?: number | readonly [number, number] | readonly [number, number, number],
  inRange?: readonly [number, number],
  outRange: readonly [number, number] = [0, 1]
): NDImage {
  const flat = flattenND('imageAdjust', image);
  const n = flat.data.length;
  if (n === 0) return unflattenND(flat.data, flat.shape);

  let contrast = 0;
  let brightness = 0;
  let gamma = 1;
  if (adjustment !== undefined) {
    if (typeof adjustment === 'number') {
      contrast = assertImageFiniteNumber('imageAdjust', 'contrast', adjustment);
    } else if (Array.isArray(adjustment) && adjustment.length >= 1 && adjustment.length <= 3) {
      contrast = assertImageFiniteNumber('imageAdjust', 'contrast', adjustment[0]);
      if (adjustment.length >= 2) {
        brightness = assertImageFiniteNumber('imageAdjust', 'brightness', adjustment[1]);
      }
      if (adjustment.length === 3) {
        gamma = assertImgPositiveNumber('imageAdjust', 'gamma', adjustment[2]);
      }
    } else {
      throw new TypeError('imageAdjust: adjustment must be a number or [c, b?, g?] tuple');
    }
  }

  let imin: number;
  let imax: number;
  if (inRange !== undefined) {
    if (!Array.isArray(inRange) || inRange.length !== 2) {
      throw new TypeError('imageAdjust: inRange must be a [min, max] pair');
    }
    imin = assertImageFiniteNumber('imageAdjust', 'inRange[0]', inRange[0]);
    imax = assertImageFiniteNumber('imageAdjust', 'inRange[1]', inRange[1]);
  } else {
    imin = Infinity;
    imax = -Infinity;
    for (let i = 0; i < n; i++) {
      const v = flat.data[i]!;
      if (Number.isFinite(v)) {
        if (v < imin) imin = v;
        if (v > imax) imax = v;
      }
    }
    if (!Number.isFinite(imin)) {
      imin = 0;
      imax = 1;
    }
  }

  if (!Array.isArray(outRange) || outRange.length !== 2) {
    throw new TypeError('imageAdjust: outRange must be a [min, max] pair');
  }
  const omin = assertImageFiniteNumber('imageAdjust', 'outRange[0]', outRange[0]);
  const omax = assertImageFiniteNumber('imageAdjust', 'outRange[1]', outRange[1]);

  const inSpan = imax - imin;
  const outSpan = omax - omin;
  const cFactor = 1 + contrast;
  const out = new Float64Array(n);

  for (let i = 0; i < n; i++) {
    const v = flat.data[i]!;
    if (Number.isNaN(v)) {
      out[i] = NaN;
      continue;
    }
    let norm = inSpan !== 0 ? (v - imin) / inSpan : 0;
    norm = clampScalar(norm, 0, 1);
    let adj = (norm - 0.5) * cFactor + 0.5 + brightness;
    adj = clampScalar(adj, 0, 1);
    if (gamma !== 1) adj = Math.pow(adj, gamma);
    out[i] = omin + outSpan * adj;
  }
  return unflattenND(out, flat.shape);
}

/** Catmull–Rom cubic interpolation weight (`a = -0.5`). */
function cubicWeight(t: number): number {
  const a = Math.abs(t);
  if (a <= 1) return 1.5 * a * a * a - 2.5 * a * a + 1;
  if (a < 2) return -0.5 * a * a * a + 2.5 * a * a - 4 * a + 2;
  return 0;
}

/** Rotates a single 2-D grayscale image counter-clockwise by `theta` radians. */
function rotate2D(
  data: Float64Array,
  rows: number,
  cols: number,
  theta: number,
  resampling: RotateResampling,
  sizeMode: 'fit' | 'crop',
  bg: number
): Image2D {
  // Normalize angle to [0, 2*pi) and check exact multiples of pi/2 for lossless fast path
  const twoPi = 2 * Math.PI;
  const normAngle = ((theta % twoPi) + twoPi) % twoPi;
  const quarter = Math.round(normAngle / (Math.PI / 2));
  if (Math.abs(normAngle - quarter * (Math.PI / 2)) < 1e-12) {
    const q = quarter % 4;
    if (q === 0) return flatTo2D(new Float64Array(data), rows, cols);
    if (q === 1) {
      // 90 deg CCW: out(r, c) = in(c, cols - 1 - r) => shape (cols x rows)
      const out = new Float64Array(cols * rows);
      for (let r = 0; r < cols; r++) {
        for (let c = 0; c < rows; c++) {
          out[r * rows + c] = data[c * cols + (cols - 1 - r)]!;
        }
      }
      return flatTo2D(out, cols, rows);
    }
    if (q === 2) {
      // 180 deg: out(r, c) = in(rows - 1 - r, cols - 1 - c)
      const out = new Float64Array(rows * cols);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          out[r * cols + c] = data[(rows - 1 - r) * cols + (cols - 1 - c)]!;
        }
      }
      return flatTo2D(out, rows, cols);
    }
    // 270 deg CCW (90 deg CW): out(r, c) = in(rows - 1 - c, r) => shape (cols x rows)
    const out = new Float64Array(cols * rows);
    for (let r = 0; r < cols; r++) {
      for (let c = 0; c < rows; c++) {
        out[r * rows + c] = data[(rows - 1 - c) * cols + r]!;
      }
    }
    return flatTo2D(out, cols, rows);
  }

  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);
  const outRows =
    sizeMode === 'fit'
      ? Math.max(1, Math.round(rows * Math.abs(cosT) + cols * Math.abs(sinT)))
      : rows;
  const outCols =
    sizeMode === 'fit'
      ? Math.max(1, Math.round(cols * Math.abs(cosT) + rows * Math.abs(sinT)))
      : cols;

  const inCy = (rows - 1) / 2;
  const inCx = (cols - 1) / 2;
  const outCy = (outRows - 1) / 2;
  const outCx = (outCols - 1) / 2;
  const out = new Float64Array(outRows * outCols);

  // Inverse mapping for CCW rotation in image coords (+x right, +y down):
  // Forward CCW maps (x, y) -> (x*cos + y*sin, -x*sin + y*cos)
  // Inverse maps (x', y') -> (x'*cos - y'*sin, x'*sin + y'*cos)
  for (let r = 0; r < outRows; r++) {
    const dy = r - outCy;
    const outBase = r * outCols;
    for (let c = 0; c < outCols; c++) {
      const dx = c - outCx;
      const sx = dx * cosT - dy * sinT + inCx;
      const sy = dx * sinT + dy * cosT + inCy;

      if (resampling === 'nearest') {
        const nr = Math.round(sy);
        const nc = Math.round(sx);
        out[outBase + c] =
          nr >= 0 && nr < rows && nc >= 0 && nc < cols ? data[nr * cols + nc]! : bg;
      } else if (resampling === 'bilinear') {
        if (sy < -0.5 || sy > rows - 0.5 || sx < -0.5 || sx > cols - 0.5) {
          out[outBase + c] = bg;
          continue;
        }
        const r0 = Math.floor(sy);
        const c0 = Math.floor(sx);
        const fy = sy - r0;
        const fx = sx - c0;
        const sample = (rr: number, cc: number): number =>
          rr >= 0 && rr < rows && cc >= 0 && cc < cols ? data[rr * cols + cc]! : bg;
        const v00 = sample(r0, c0);
        const v01 = sample(r0, c0 + 1);
        const v10 = sample(r0 + 1, c0);
        const v11 = sample(r0 + 1, c0 + 1);
        out[outBase + c] =
          (v00 * (1 - fx) + v01 * fx) * (1 - fy) + (v10 * (1 - fx) + v11 * fx) * fy;
      } else {
        if (sy < -0.5 || sy > rows - 0.5 || sx < -0.5 || sx > cols - 0.5) {
          out[outBase + c] = bg;
          continue;
        }
        const r0 = Math.floor(sy);
        const c0 = Math.floor(sx);
        let acc = 0;
        let wSum = 0;
        for (let m = -1; m <= 2; m++) {
          const wy = cubicWeight(sy - (r0 + m));
          const rr = Math.max(0, Math.min(rows - 1, r0 + m));
          for (let n = -1; n <= 2; n++) {
            const wx = cubicWeight(sx - (c0 + n));
            const cc = Math.max(0, Math.min(cols - 1, c0 + n));
            const w = wx * wy;
            acc += w * data[rr * cols + cc]!;
            wSum += w;
          }
        }
        out[outBase + c] = wSum !== 0 ? acc / wSum : bg;
      }
    }
  }
  return flatTo2D(out, outRows, outCols);
}

/**
 * Rotates a 2-D grayscale or `H x W x C` color image counter-clockwise by `theta` radians
 * (Wolfram Language `ImageRotate` parity).
 *
 * Defaults to `theta = Math.PI / 2` (90 degrees counter-clockwise) and `size = 'fit'`.
 * Multiples of `pi / 2` use an exact lossless transpose/flip path.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param theta - Counter-clockwise rotation angle in radians (default `Math.PI / 2`)
 * @param options - Optional `{ resampling, size, background }`
 * @returns Rotated image
 */
export function imageRotate(image: Image2D, theta?: number, options?: ImageRotateOptions): Image2D;
export function imageRotate(image: Image3D, theta?: number, options?: ImageRotateOptions): Image3D;
export function imageRotate(
  image: Image2D | Image3D,
  theta: number = Math.PI / 2,
  options: ImageRotateOptions = {}
): Image2D | Image3D {
  const angle = assertImageFiniteNumber('imageRotate', 'theta', theta);
  const resampling = options.resampling ?? 'bilinear';
  if (resampling !== 'nearest' && resampling !== 'bilinear' && resampling !== 'bicubic') {
    throw new TypeError(`imageRotate: resampling must be 'nearest', 'bilinear', or 'bicubic'`);
  }
  const sizeMode = options.size ?? 'fit';
  if (sizeMode !== 'fit' && sizeMode !== 'crop') {
    throw new TypeError(`imageRotate: size must be 'fit' or 'crop'`);
  }
  const bg = assertImageFiniteNumber('imageRotate', 'background', options.background ?? 0);

  if (is3DColorImage(image)) {
    const flat = flattenND('imageRotate', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      const chImg = assert2DImage('imageRotate', extractChannel(image, ch));
      channels[ch] = rotate2D(chImg.data, chImg.rows, chImg.cols, angle, resampling, sizeMode, bg);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imageRotate', image);
  return rotate2D(data, rows, cols, angle, resampling, sizeMode, bg);
}

/**
 * Computes the centered 2-D squared-magnitude Fourier power spectrum (periodogram)
 * of a 2-D grayscale image (Wolfram Language `ImagePeriodogram` parity).
 *
 * By default (`logScale = true`), applies `log(1 + |F|^2)` compression normalized to `[0, 1]`.
 * Pass `{ logScale: false }` to retrieve the raw centered power spectrum `|F|^2 / (M * N)`.
 *
 * @param image - 2-D grayscale image
 * @param options - Optional `{ logScale, removeMean }`
 * @returns Centered 2-D periodogram image
 */
export function imagePeriodogram(image: Image2D, options: ImagePeriodogramOptions = {}): Image2D {
  const { rows, cols, data } = assert2DImage('imagePeriodogram', image);
  const logScale = options.logScale ?? true;
  const removeMean = options.removeMean ?? false;
  const n = rows * cols;

  const work = new Float64Array(data);
  if (removeMean) {
    let mean = 0;
    for (let i = 0; i < n; i++) mean += work[i]!;
    mean /= n;
    for (let i = 0; i < n; i++) work[i] = work[i]! - mean;
  }

  const spec = fft2Flat(work, undefined, rows, cols, false);
  const power = new Float64Array(n);
  const invN = 1 / n;
  for (let i = 0; i < n; i++) {
    power[i] = (spec.real[i]! * spec.real[i]! + spec.imag[i]! * spec.imag[i]!) * invN;
  }

  const centered = fftshift2Flat(power, rows, cols);
  if (!logScale) {
    return flatTo2D(centered, rows, cols);
  }

  let maxLog = 0;
  for (let i = 0; i < n; i++) {
    const v = Math.log1p(centered[i]!);
    centered[i] = v;
    if (v > maxLog) maxLog = v;
  }
  if (maxLog > 0) {
    for (let i = 0; i < n; i++) centered[i] = centered[i]! / maxLog;
  }
  return flatTo2D(centered, rows, cols);
}

/**
 * Extracts the alpha transparency channel from an image (Wolfram Language `AlphaChannel` parity).
 *
 * - For `H x W x 4` (RGBA) images: returns channel 3 (`H x W`).
 * - For `H x W x 2` (Grayscale+Alpha) images: returns channel 1 (`H x W`).
 * - For `H x W` (Grayscale) or `H x W x 3` (RGB) images without an alpha channel:
 *   returns a fully opaque all-ones `H x W` image.
 *
 * @param image - 2-D grayscale or 3-D multi-channel (`H x W x C`) image
 * @returns 2-D alpha channel array (`H x W`)
 */
export function alphaChannel(image: Image2D | Image3D): Image2D {
  if (is3DColorImage(image)) {
    const flat = flattenND('alphaChannel', image);
    const [rows, cols, numCh] = [flat.shape[0]!, flat.shape[1]!, flat.shape[2]!];
    if (numCh === 4) return extractChannel(image, 3);
    if (numCh === 2) return extractChannel(image, 1);
    if (numCh === 3 || numCh === 1) {
      return Array.from({ length: rows }, () => new Array<number>(cols).fill(1));
    }
    // General multi-channel: last channel as alpha
    return extractChannel(image, numCh - 1);
  }
  const { rows, cols } = assert2DImage('alphaChannel', image);
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(1));
}
