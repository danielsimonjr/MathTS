/**
 * Separable O(1)-per-element running-sum box / uniform filters:
 * SciPy `uniform_filter` and MATLAB `imboxfilt` / `imboxfilt3`.
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type CanonicalBoundaryMode,
  type Image2D,
  type Image3D,
  type NDImage,
  assert2DImage,
  assert3DImage,
  assertImageFiniteNumber,
  computeImgStrides,
  extractChannel,
  flatTo2D,
  flatTo3D,
  flattenND,
  is3DColorImage,
  normalizeAxisParam,
  stackChannels,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode, padIndex } from '../img-core/boundary.js';

/** Options for {@link uniformFilter}. */
export interface UniformFilterOptions {
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Filter center offset (scalar or per-axis integer array, default `0`). */
  origin?: number | readonly number[];
  /** Subset of axes along which to apply the filter (default all axes). */
  axes?: readonly number[];
}

/** Options for MATLAB-compatible {@link imboxfilt} and {@link imboxfilt3}. */
export interface ImboxfiltOptions {
  /** Padding value (number) or boundary mode (default `'replicate'`, matching MATLAB). */
  padding?: number | BoundaryMode;
  /** Scalar normalization factor (default `1 / prod(filterSize)`). */
  normalizationFactor?: number;
}

/**
 * Applies a 1-D uniform sliding mean along `axis` in O(N) total operations using
 * a prefix-sum buffer (handles non-finite values cleanly by falling back on window sum
 * when any non-finite sample is present in the line).
 */
export function uniform1dFlat(
  src: Float64Array,
  shape: readonly number[],
  axis: number,
  size: number,
  mode: CanonicalBoundaryMode,
  cval: number,
  origin: number = 0,
  divideBySize: boolean = true
): Float64Array {
  if (!Number.isInteger(size) || size < 1) {
    throw new RangeError('uniformFilter: size must be a positive integer');
  }
  const minOrigin = -Math.floor(size / 2);
  const maxOrigin = Math.floor((size - 1) / 2);
  if (!Number.isInteger(origin) || origin < minOrigin || origin > maxOrigin) {
    throw new RangeError(
      `uniformFilter: origin (${origin}) must be an integer in [${minOrigin}, ${maxOrigin}]`
    );
  }

  const total = src.length;
  const out = new Float64Array(total);
  if (total === 0) return out;
  if (size === 1) {
    out.set(src);
    return out;
  }

  const n = shape[axis]!;
  const strides = computeImgStrides(shape);
  const stride = strides[axis]!;
  const outerStride = stride * n;
  const center = Math.floor(size / 2) + origin;
  const leftPad = center;
  const rightPad = size - 1 - center;
  const bufLen = n + leftPad + rightPad;
  const idxMap = new Int32Array(bufLen);
  for (let i = 0; i < bufLen; i++) {
    idxMap[i] = padIndex(i - leftPad, n, mode);
  }
  const line = new Float64Array(bufLen);
  const prefix = new Float64Array(bufLen + 1);
  const scale = divideBySize ? 1 / size : 1;

  for (let outer = 0; outer < total; outer += outerStride) {
    for (let inner = 0; inner < stride; inner++) {
      const base = outer + inner;
      let hasNonFinite = false;
      for (let i = 0; i < bufLen; i++) {
        const mapped = idxMap[i]!;
        const v = mapped < 0 ? cval : src[base + mapped * stride]!;
        line[i] = v;
        if (!Number.isFinite(v)) hasNonFinite = true;
      }

      if (!hasNonFinite) {
        prefix[0] = 0;
        for (let i = 0; i < bufLen; i++) {
          prefix[i + 1] = prefix[i]! + line[i]!;
        }
        for (let i = 0; i < n; i++) {
          out[base + i * stride] = (prefix[i + size]! - prefix[i]!) * scale;
        }
      } else {
        // Direct window sum preserves exact NaN / Inf isolation per pixel
        for (let i = 0; i < n; i++) {
          let sum = 0;
          for (let k = 0; k < size; k++) sum += line[i + k]!;
          out[base + i * stride] = sum * scale;
        }
      }
    }
  }
  return out;
}

/**
 * Applies a multidimensional uniform (moving-average) filter using fast separable
 * O(1)-per-element running sums (`scipy.ndimage.uniform_filter` parity).
 *
 * @param input - Input N-D numeric array
 * @param size - Window size (positive integer or per-axis array, default `3`)
 * @param options - Optional `mode`, `cval`, `origin`, and `axes`
 * @returns Uniformly filtered N-D array with the same shape as `input`
 */
export function uniformFilter(
  input: NDImage,
  size: number | readonly number[] = 3,
  options: UniformFilterOptions = {}
): NDImage {
  const flat = flattenND('uniformFilter', input);
  const ndim = flat.shape.length;
  const mode = normalizeBoundaryMode('uniformFilter', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('uniformFilter: cval must be a number');
  }

  let axes: number[];
  if (options.axes !== undefined) {
    axes = options.axes.map((ax) => {
      if (!Number.isInteger(ax)) {
        throw new TypeError('uniformFilter: axes entries must be integers');
      }
      const norm = ax < 0 ? ax + ndim : ax;
      if (norm < 0 || norm >= ndim) {
        throw new RangeError(`uniformFilter: axis ${ax} out of bounds for ${ndim}-D array`);
      }
      return norm;
    });
  } else {
    axes = Array.from({ length: ndim }, (_, d) => d);
  }

  const numAxes = axes.length;
  const sizes = normalizeAxisParam('uniformFilter', 'size', size, numAxes);
  const origins = normalizeAxisParam('uniformFilter', 'origin', options.origin ?? 0, numAxes);

  let buf: Float64Array = new Float64Array(flat.data);
  if (buf.length === 0) {
    return unflattenND(buf, flat.shape);
  }
  for (let i = 0; i < numAxes; i++) {
    buf = uniform1dFlat(buf, flat.shape, axes[i]!, sizes[i]!, mode, cval, origins[i]!, true);
  }
  return unflattenND(buf, flat.shape);
}

/**
 * Applies a fast 2-D box filter using separable O(1)-per-pixel running sums
 * (MATLAB `imboxfilt` parity).
 *
 * Defaults match MATLAB: `filterSize = 3`, `padding = 'replicate'`, and
 * `normalizationFactor = 1 / (fh * fw)`. Supports 2-D grayscale and `H x W x C` color images.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param filterSize - Positive odd integer or `[height, width]` pair (default `3`)
 * @param options - Optional `padding` and `normalizationFactor`
 * @returns Box-filtered image
 */
export function imboxfilt(
  image: Image2D,
  filterSize?: number | readonly [number, number],
  options?: ImboxfiltOptions
): Image2D;
export function imboxfilt(
  image: Image3D,
  filterSize?: number | readonly [number, number],
  options?: ImboxfiltOptions
): Image3D;
export function imboxfilt(
  image: Image2D | Image3D,
  filterSize: number | readonly [number, number] = 3,
  options: ImboxfiltOptions = {}
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imboxfilt', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      channels[ch] = imboxfilt(extractChannel(image, ch), filterSize, options);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imboxfilt', image);
  const sizes = normalizeAxisParam('imboxfilt', 'filterSize', filterSize, 2);
  const fh = sizes[0]!;
  const fw = sizes[1]!;
  if (
    !Number.isInteger(fh) ||
    !Number.isInteger(fw) ||
    fh < 1 ||
    fw < 1 ||
    fh % 2 === 0 ||
    fw % 2 === 0
  ) {
    throw new RangeError('imboxfilt: filterSize entries must be positive odd integers');
  }

  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imboxfilt', padOpt);
  }

  const norm =
    options.normalizationFactor === undefined
      ? 1 / (fh * fw)
      : assertImageFiniteNumber('imboxfilt', 'normalizationFactor', options.normalizationFactor);

  // Compute unnormalized separable box sum, then apply norm
  let buf = uniform1dFlat(data, [rows, cols], 0, fh, mode, cval, 0, false);
  buf = uniform1dFlat(buf, [rows, cols], 1, fw, mode, cval, 0, false);
  for (let i = 0; i < buf.length; i++) {
    buf[i] = buf[i]! * norm;
  }
  return flatTo2D(buf, rows, cols);
}

/**
 * Applies a fast 3-D box filter using separable O(1)-per-voxel running sums
 * (MATLAB `imboxfilt3` parity).
 *
 * Defaults match MATLAB: `filterSize = 3`, `padding = 'replicate'`, and
 * `normalizationFactor = 1 / (fd * fh * fw)`.
 *
 * @param volume - 3-D numeric volume (`D x H x W`)
 * @param filterSize - Positive odd integer or `[depth, height, width]` triple (default `3`)
 * @param options - Optional `padding` and `normalizationFactor`
 * @returns Box-filtered 3-D volume
 */
export function imboxfilt3(
  volume: Image3D,
  filterSize: number | readonly [number, number, number] = 3,
  options: ImboxfiltOptions = {}
): Image3D {
  const { depth, rows, cols, data } = assert3DImage('imboxfilt3', volume);
  const sizes = normalizeAxisParam('imboxfilt3', 'filterSize', filterSize, 3);
  const fd = sizes[0]!;
  const fh = sizes[1]!;
  const fw = sizes[2]!;
  if (
    !Number.isInteger(fd) ||
    !Number.isInteger(fh) ||
    !Number.isInteger(fw) ||
    fd < 1 ||
    fh < 1 ||
    fw < 1 ||
    fd % 2 === 0 ||
    fh % 2 === 0 ||
    fw % 2 === 0
  ) {
    throw new RangeError('imboxfilt3: filterSize entries must be positive odd integers');
  }

  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imboxfilt3', padOpt);
  }

  const norm =
    options.normalizationFactor === undefined
      ? 1 / (fd * fh * fw)
      : assertImageFiniteNumber('imboxfilt3', 'normalizationFactor', options.normalizationFactor);

  const shape = [depth, rows, cols];
  let buf = uniform1dFlat(data, shape, 0, fd, mode, cval, 0, false);
  buf = uniform1dFlat(buf, shape, 1, fh, mode, cval, 0, false);
  buf = uniform1dFlat(buf, shape, 2, fw, mode, cval, 0, false);
  for (let i = 0; i < buf.length; i++) {
    buf[i] = buf[i]! * norm;
  }
  return flatTo3D(buf, depth, rows, cols);
}
