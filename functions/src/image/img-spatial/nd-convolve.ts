/**
 * N-D convolution and correlation (`scipy.ndimage.convolve`, `scipy.ndimage.correlate`)
 * and MATLAB-compatible `imfilter` with full boundary mode support.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type Image2D,
  type Image3D,
  type NDImage,
  computeImgStrides,
  extractChannel,
  flattenND,
  is3DColorImage,
  normalizeAxisParam,
  stackChannels,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';

/** Options for {@link ndCorrelate}, {@link ndConvolve}, {@link correlateND}, and {@link convolveND}. */
export interface NDFilterOptions {
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Constant fill value used when `mode` is `'constant'` or `'grid-constant'` (default `0`). */
  cval?: number;
  /** Filter center offset (scalar or per-axis integer array, default `0`). */
  origin?: number | readonly number[];
}

/** Options for MATLAB-compatible {@link imfilter}. */
export interface ImfilterOptions {
  /**
   * Boundary padding: numeric fill value (default `0`) or mode
   * (`'symmetric'`, `'replicate'`, `'circular'`, `'reflect'`, `'nearest'`, `'wrap'`, `'mirror'`).
   */
  padding?: number | BoundaryMode;
  /** Output size: `'same'` (default) or `'full'`. */
  outputSize?: 'same' | 'full';
  /** Filtering operation: `'corr'` (default, matching MATLAB `imfilter`) or `'conv'`. */
  method?: 'corr' | 'conv';
}

/**
 * Applies a 1-D correlation with `weights` along a single `axis` of a flat N-D buffer.
 * Matches `scipy.ndimage.correlate1d` exactly.
 */
export function correlate1dFlat(
  src: Float64Array,
  shape: readonly number[],
  axis: number,
  weights: Float64Array | readonly number[],
  mode: CanonicalBoundaryMode,
  cval: number,
  origin: number = 0
): Float64Array {
  const kLen = weights.length;
  if (kLen === 0) {
    throw new RangeError('correlate1d: kernel must not be empty');
  }
  const minOrigin = -Math.floor(kLen / 2);
  const maxOrigin = Math.floor((kLen - 1) / 2);
  if (!Number.isInteger(origin) || origin < minOrigin || origin > maxOrigin) {
    throw new RangeError(
      `correlate1d: origin (${origin}) must be an integer in [${minOrigin}, ${maxOrigin}]`
    );
  }

  const total = src.length;
  const out = new Float64Array(total);
  if (total === 0) return out;

  const n = shape[axis]!;
  const strides = computeImgStrides(shape);
  const stride = strides[axis]!;
  const outerStride = stride * n;
  const center = Math.floor(kLen / 2) + origin;

  // Precompute extended 1-D index LUT for positions [-center .. n - 1 + kLen - 1 - center]
  const leftPad = center;
  const rightPad = kLen - 1 - center;
  const bufLen = n + leftPad + rightPad;
  const idxMap = new Int32Array(bufLen);
  for (let i = 0; i < bufLen; i++) {
    idxMap[i] = padIndex(i - leftPad, n, mode);
  }
  const line = new Float64Array(bufLen);

  for (let outer = 0; outer < total; outer += outerStride) {
    for (let inner = 0; inner < stride; inner++) {
      const base = outer + inner;
      for (let i = 0; i < bufLen; i++) {
        const mapped = idxMap[i]!;
        line[i] = mapped < 0 ? cval : src[base + mapped * stride]!;
      }
      for (let i = 0; i < n; i++) {
        let acc = 0;
        for (let k = 0; k < kLen; k++) {
          acc += line[i + k]! * weights[k]!;
        }
        out[base + i * stride] = acc;
      }
    }
  }
  return out;
}

/**
 * Core flat N-D correlation engine matching `scipy.ndimage.correlate`.
 */
export function ndCorrelateFlat(
  data: Float64Array,
  shape: readonly number[],
  wData: Float64Array,
  wShape: readonly number[],
  mode: CanonicalBoundaryMode,
  cval: number,
  origins: readonly number[]
): Float64Array {
  const ndim = shape.length;
  const total = data.length;
  const out = new Float64Array(total);
  if (total === 0) return out;

  const strides = computeImgStrides(shape);
  const wStrides = computeImgStrides(wShape);
  const wTotal = wData.length;

  // Validate origin bounds and compute center offset per axis
  const centers = new Int32Array(ndim);
  for (let d = 0; d < ndim; d++) {
    const k = wShape[d]!;
    const orig = origins[d]!;
    const minO = -Math.floor(k / 2);
    const maxO = Math.floor((k - 1) / 2);
    if (!Number.isInteger(orig) || orig < minO || orig > maxO) {
      throw new RangeError(
        `ndCorrelate: origin[${d}] (${orig}) must be an integer in [${minO}, ${maxO}]`
      );
    }
    centers[d] = Math.floor(k / 2) + orig;
  }

  // Fast specialized 2-D path
  if (ndim === 2) {
    const rows = shape[0]!;
    const cols = shape[1]!;
    const kr = wShape[0]!;
    const kc = wShape[1]!;
    const cr = centers[0]!;
    const cc = centers[1]!;

    const rowMap = new Int32Array(rows + kr - 1);
    for (let i = 0; i < rowMap.length; i++) {
      rowMap[i] = padIndex(i - cr, rows, mode);
    }
    const colMap = new Int32Array(cols + kc - 1);
    for (let j = 0; j < colMap.length; j++) {
      colMap[j] = padIndex(j - cc, cols, mode);
    }

    for (let r = 0; r < rows; r++) {
      const outRow = r * cols;
      for (let c = 0; c < cols; c++) {
        let sum = 0;
        for (let dr = 0; dr < kr; dr++) {
          const mr = rowMap[r + dr]!;
          const wRow = dr * kc;
          if (mr < 0) {
            if (cval !== 0) {
              for (let dc = 0; dc < kc; dc++) sum += cval * wData[wRow + dc]!;
            } else {
              // Propagate NaN weights even when cval === 0
              for (let dc = 0; dc < kc; dc++) {
                const wv = wData[wRow + dc]!;
                if (Number.isNaN(wv)) sum = NaN;
              }
            }
            continue;
          }
          const inRow = mr * cols;
          for (let dc = 0; dc < kc; dc++) {
            const mc = colMap[c + dc]!;
            const val = mc < 0 ? cval : data[inRow + mc]!;
            sum += val * wData[wRow + dc]!;
          }
        }
        out[outRow + c] = sum;
      }
    }
    return out;
  }

  // General N-D path: precompute non-zero kernel offsets & coordinates
  const kCoords = new Int32Array(wTotal * ndim);
  for (let wi = 0; wi < wTotal; wi++) {
    let rem = wi;
    for (let d = 0; d < ndim; d++) {
      const st = wStrides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      kCoords[wi * ndim + d] = c - centers[d]!;
    }
  }

  const coords = new Int32Array(ndim);
  for (let i = 0; i < total; i++) {
    let rem = i;
    for (let d = 0; d < ndim; d++) {
      const st = strides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      coords[d] = c;
    }

    let sum = 0;
    for (let wi = 0; wi < wTotal; wi++) {
      let inIdx = 0;
      let oob = false;
      const base = wi * ndim;
      for (let d = 0; d < ndim; d++) {
        const m = padIndex(coords[d]! + kCoords[base + d]!, shape[d]!, mode);
        if (m < 0) {
          oob = true;
          break;
        }
        inIdx += m * strides[d]!;
      }
      const val = oob ? cval : data[inIdx]!;
      sum += val * wData[wi]!;
    }
    out[i] = sum;
  }
  return out;
}

/**
 * Computes the multidimensional correlation of `input` with `weights`
 * (`scipy.ndimage.correlate` parity).
 *
 * @param input - Input N-D numeric array
 * @param weights - Filter kernel with the same number of dimensions as `input`
 * @param options - Boundary `mode` (default `'reflect'`), `cval` (default `0`), and `origin` (default `0`)
 * @returns Correlated N-D array with the same shape as `input`
 */
export function ndCorrelate(
  input: NDImage,
  weights: NDImage,
  options: NDFilterOptions = {}
): NDImage {
  const flatIn = flattenND('ndCorrelate', input);
  const flatW = flattenND('ndCorrelate', weights);
  if (flatIn.shape.length !== flatW.shape.length) {
    throw new RangeError(
      `ndCorrelate: input (${flatIn.shape.length}-D) and weights (${flatW.shape.length}-D) must have the same rank`
    );
  }
  if (flatW.data.length === 0) {
    throw new RangeError('ndCorrelate: weights must not be empty');
  }
  const mode = normalizeBoundaryMode('ndCorrelate', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('ndCorrelate: cval must be a number');
  }
  const origins = normalizeAxisParam(
    'ndCorrelate',
    'origin',
    options.origin ?? 0,
    flatIn.shape.length
  );
  const out = ndCorrelateFlat(
    flatIn.data,
    flatIn.shape,
    flatW.data,
    flatW.shape,
    mode,
    cval,
    origins
  );
  return unflattenND(out, flatIn.shape);
}

/**
 * Computes the multidimensional convolution of `input` with `weights`
 * (`scipy.ndimage.convolve` parity).
 *
 * Reverses `weights` along every axis and adjusts `origin` according to SciPy's exact
 * convention (`origin_corr = -origin` for odd kernel size, `-origin - 1` for even size).
 *
 * @param input - Input N-D numeric array
 * @param weights - Filter kernel with the same number of dimensions as `input`
 * @param options - Boundary `mode` (default `'reflect'`), `cval` (default `0`), and `origin` (default `0`)
 * @returns Convolved N-D array with the same shape as `input`
 */
export function ndConvolve(
  input: NDImage,
  weights: NDImage,
  options: NDFilterOptions = {}
): NDImage {
  const flatIn = flattenND('ndConvolve', input);
  const flatW = flattenND('ndConvolve', weights);
  if (flatIn.shape.length !== flatW.shape.length) {
    throw new RangeError(
      `ndConvolve: input (${flatIn.shape.length}-D) and weights (${flatW.shape.length}-D) must have the same rank`
    );
  }
  if (flatW.data.length === 0) {
    throw new RangeError('ndConvolve: weights must not be empty');
  }
  const mode = normalizeBoundaryMode('ndConvolve', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('ndConvolve: cval must be a number');
  }
  const ndim = flatIn.shape.length;
  const origIn = normalizeAxisParam('ndConvolve', 'origin', options.origin ?? 0, ndim);

  // Reverse weights along every axis (equivalent to reversing the flat buffer in row-major order!)
  const wLen = flatW.data.length;
  const revW = new Float64Array(wLen);
  for (let i = 0; i < wLen; i++) {
    revW[i] = flatW.data[wLen - 1 - i]!;
  }

  // SciPy origin rule for convolve: flip origin and shift by -1 for even-length kernel axes
  const corrOrigins = new Array<number>(ndim);
  for (let d = 0; d < ndim; d++) {
    const k = flatW.shape[d]!;
    const o = origIn[d]!;
    if (!Number.isInteger(o) || o < -Math.floor(k / 2) || o > Math.floor((k - 1) / 2)) {
      throw new RangeError(
        `ndConvolve: origin[${d}] (${o}) out of range for kernel size ${k} (valid [${-Math.floor(k / 2)}, ${Math.floor((k - 1) / 2)}])`
      );
    }
    corrOrigins[d] = k % 2 === 0 ? -o - 1 : -o;
  }

  const out = ndCorrelateFlat(
    flatIn.data,
    flatIn.shape,
    revW,
    flatW.shape,
    mode,
    cval,
    corrOrigins
  );
  return unflattenND(out, flatIn.shape);
}

/** Alias of {@link ndConvolve} for N-D convolution (`scipy.ndimage.convolve` parity). */
export const convolveND = ndConvolve;

/** Alias of {@link ndCorrelate} for N-D correlation (`scipy.ndimage.correlate` parity). */
export const correlateND = ndCorrelate;

/**
 * N-D image filtering with MATLAB `imfilter` semantics.
 *
 * Defaults match MATLAB: zero padding (`padding = 0`), `'same'` output size,
 * and correlation (`method = 'corr'`). Supports `'symmetric'`, `'replicate'`,
 * `'circular'`, and numeric constant padding, `'same'` or `'full'` output size,
 * `'corr'` or `'conv'` modes, and 2-D kernel application across multi-channel
 * `H x W x C` images.
 *
 * @param image - Input 2-D, 3-D, or N-D numeric image
 * @param kernel - Filter kernel array
 * @param options - Optional padding, output size, and correlation/convolution mode
 * @returns Filtered image
 */
export function imfilter(image: NDImage, kernel: NDImage, options: ImfilterOptions = {}): NDImage {
  const flatK = flattenND('imfilter', kernel);
  if (flatK.data.length === 0) {
    throw new RangeError('imfilter: kernel must not be empty');
  }
  const outputSize = options.outputSize ?? 'same';
  if (outputSize !== 'same' && outputSize !== 'full') {
    throw new TypeError(`imfilter: outputSize must be 'same' or 'full'`);
  }
  const method = options.method ?? 'corr';
  if (method !== 'corr' && method !== 'conv') {
    throw new TypeError(`imfilter: method must be 'corr' or 'conv'`);
  }

  const padOpt = options.padding ?? 0;
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imfilter', padOpt);
  }

  // Special MATLAB convenience: 2-D kernel applied to H x W x C color image filters each channel
  if (flatK.shape.length === 2 && is3DColorImage(image)) {
    const flatImg = flattenND('imfilter', image);
    const numCh = flatImg.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      const chImg = extractChannel(image as Image3D, ch);
      channels[ch] = imfilter(chImg, kernel, options) as Image2D;
    }
    return stackChannels(channels);
  }

  const flatIn = flattenND('imfilter', image);
  if (flatIn.shape.length !== flatK.shape.length) {
    throw new RangeError(
      `imfilter: image (${flatIn.shape.length}-D) and kernel (${flatK.shape.length}-D) must have matching rank (or 2-D kernel on HxWxC color image)`
    );
  }
  const ndim = flatIn.shape.length;
  if (flatIn.data.length === 0) {
    return unflattenND(new Float64Array(0), flatIn.shape);
  }

  // Prepare correlation kernel (reverse if 'conv')
  const kLen = flatK.data.length;
  const wData = new Float64Array(kLen);
  if (method === 'conv') {
    for (let i = 0; i < kLen; i++) wData[i] = flatK.data[kLen - 1 - i]!;
  } else {
    wData.set(flatK.data);
  }

  if (outputSize === 'same') {
    // MATLAB imfilter center conventions:
    // - 'corr': center at floor((k - 1) / 2) => SciPy correlate origin = (k % 2 === 0 ? -1 : 0)
    // - 'conv': on reversed kernel, center at floor((k - 1) / 2) => SciPy convolve origin = 0 => corr origin = (k % 2 === 0 ? -1 : 0)
    // Wait: both use center = floor((k - 1) / 2) in correlation form!
    const origins = flatK.shape.map((k) => (k % 2 === 0 ? -1 : 0));
    const out = ndCorrelateFlat(flatIn.data, flatIn.shape, wData, flatK.shape, mode, cval, origins);
    return unflattenND(out, flatIn.shape);
  }

  // 'full' output size: shape[d] + kShape[d] - 1
  const outShape = new Array<number>(ndim);
  let outTotal = 1;
  for (let d = 0; d < ndim; d++) {
    outShape[d] = flatIn.shape[d]! + flatK.shape[d]! - 1;
    outTotal *= outShape[d]!;
  }
  const out = new Float64Array(outTotal);
  const inStrides = flatIn.strides;
  const outStrides = computeImgStrides(outShape);
  const kStrides = flatK.strides;
  const outCoords = new Int32Array(ndim);
  const kCoords = new Int32Array(kLen * ndim);
  for (let wi = 0; wi < kLen; wi++) {
    let rem = wi;
    for (let d = 0; d < ndim; d++) {
      const st = kStrides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      kCoords[wi * ndim + d] = c;
    }
  }

  // For full correlation with wData (already flipped if conv):
  // out[p] = sum_{q in kernel} input_ext[p - (k - 1) + q] * wData[q]
  for (let oi = 0; oi < outTotal; oi++) {
    let rem = oi;
    for (let d = 0; d < ndim; d++) {
      const st = outStrides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      outCoords[d] = c;
    }
    let sum = 0;
    for (let wi = 0; wi < kLen; wi++) {
      const base = wi * ndim;
      let inIdx = 0;
      let oob = false;
      for (let d = 0; d < ndim; d++) {
        const srcCoord = outCoords[d]! - (flatK.shape[d]! - 1) + kCoords[base + d]!;
        const mapped = padIndex(srcCoord, flatIn.shape[d]!, mode);
        if (mapped < 0) {
          oob = true;
          break;
        }
        inIdx += mapped * inStrides[d]!;
      }
      sum += (oob ? cval : flatIn.data[inIdx]!) * wData[wi]!;
    }
    out[oi] = sum;
  }
  return unflattenND(out, outShape);
}
