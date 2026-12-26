/**
 * Separable Gaussian filtering and Gaussian derivative filtering:
 * SciPy `gaussian_filter1d` / `gaussian_filter` and MATLAB `imgaussfilt` / `imgaussfilt3`.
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
  assertImgPositiveNumber,
  extractChannel,
  flatTo2D,
  flatTo3D,
  flattenND,
  is3DColorImage,
  normalizeAxisParam,
  stackChannels,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode } from '../img-core/boundary.js';
import { correlate1dFlat } from './nd-convolve.js';

/** Options for {@link gaussianFilter1d}. */
export interface GaussianFilter1dOptions {
  /** Axis along which to filter (default `-1`, the last axis). */
  axis?: number;
  /** Derivative order `0, 1, 2, ...` (default `0`). */
  order?: number;
  /** Boundary extension mode (default `'reflect'`, matching `scipy.ndimage`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Truncate the kernel at this many standard deviations (default `4.0`). */
  truncate?: number;
  /** Explicit integer kernel radius (`kernelLength = 2 * radius + 1`), overriding `truncate`. */
  radius?: number;
}

/** Options for {@link gaussianFilter}. */
export interface GaussianFilterOptions {
  /** Derivative order (scalar or per-axis integer array, default `0`). */
  order?: number | readonly number[];
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Truncate the kernel at this many standard deviations (default `4.0`). */
  truncate?: number;
  /** Explicit kernel radius (scalar or per-axis integer array), overriding `truncate`. */
  radius?: number | readonly number[];
  /** Subset of axes along which to apply the filter (default all axes). */
  axes?: readonly number[];
}

/** Options for MATLAB-compatible {@link imgaussfilt} and {@link imgaussfilt3}. */
export interface ImgaussfiltOptions {
  /** Filter size (positive odd integer or per-axis array; default `2 * ceil(2 * sigma) + 1`). */
  filterSize?: number | readonly number[];
  /** Padding value (number) or boundary mode (default `'replicate'`, matching MATLAB). */
  padding?: number | BoundaryMode;
}

/**
 * Computes the exact 1-D Gaussian or Gaussian-derivative correlation kernel
 * matching `scipy.ndimage._filters._gaussian_kernel1d` reversed for `correlate1d`.
 *
 * Notice that `scipy.ndimage.gaussian_filter1d` computes `weights = _gaussian_kernel1d(sigma, order, radius)[::-1]`
 * and passes `weights` to `correlate1d`.
 */
export function buildGaussianKernel1d(sigma: number, order: number, radius: number): Float64Array {
  const sigma2 = sigma * sigma;
  const len = 2 * radius + 1;
  const phi = new Float64Array(len);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const x = i - radius;
    const val = Math.exp((-0.5 * (x * x)) / sigma2);
    phi[i] = val;
    sum += val;
  }
  for (let i = 0; i < len; i++) {
    phi[i] = phi[i]! / sum;
  }

  if (order === 0) {
    return phi;
  }

  // Build derivative polynomial q(x) such that (d/dx)^order G(x) = q(x) * G(x)
  // Using q_{m+1}(x) = q_m'(x) - (x / sigma^2) * q_m(x)
  let poly = new Float64Array([1]);
  for (let m = 0; m < order; m++) {
    const next = new Float64Array(poly.length + 1);
    // Derivative term: q_m'(x)
    for (let k = 1; k < poly.length; k++) {
      next[k - 1] = next[k - 1]! + k * poly[k]!;
    }
    // Multiplication by -x / sigma^2
    for (let k = 0; k < poly.length; k++) {
      next[k + 1] = next[k + 1]! - poly[k]! / sigma2;
    }
    poly = next;
  }

  // Evaluate q(x) * phi(x) for x = -radius..radius, then reverse for correlate1d
  // Because correlate1d(f, k_rev)[i] = sum_j f[i + j - r] * k_rev[j]
  //                                  = sum_u f[i - u] * k(u) = (f * k)[i]
  const weights = new Float64Array(len);
  for (let i = 0; i < len; i++) {
    const x = i - radius;
    // Evaluate polynomial using Horner's method
    let pVal = 0;
    for (let k = poly.length - 1; k >= 0; k--) {
      pVal = pVal * x + poly[k]!;
    }
    // Store reversed so correlate1d implements convolution with (d/dx)^order G(x)
    weights[len - 1 - i] = pVal * phi[i]!;
  }
  return weights;
}

/**
 * Applies a 1-D Gaussian filter or Gaussian derivative filter along `axis`
 * (`scipy.ndimage.gaussian_filter1d` parity).
 *
 * @param input - Input N-D numeric array
 * @param sigma - Standard deviation of the Gaussian kernel (`>= 0`)
 * @param options - Optional `axis`, `order`, `mode`, `cval`, `truncate`, `radius`
 * @returns Filtered N-D array with the same shape as `input`
 */
export function gaussianFilter1d(
  input: NDImage,
  sigma: number,
  options: GaussianFilter1dOptions = {}
): NDImage {
  const flat = flattenND('gaussianFilter1d', input);
  const ndim = flat.shape.length;
  const sig = assertImageFiniteNumber('gaussianFilter1d', 'sigma', sigma);
  if (sig < 0) {
    throw new RangeError('gaussianFilter1d: sigma must be non-negative');
  }

  const order = options.order ?? 0;
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 0) {
    throw new RangeError('gaussianFilter1d: order must be a non-negative integer');
  }
  const mode = normalizeBoundaryMode('gaussianFilter1d', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('gaussianFilter1d: cval must be a number');
  }
  const truncate = assertImgPositiveNumber('gaussianFilter1d', 'truncate', options.truncate ?? 4.0);

  let axis = options.axis ?? -1;
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError('gaussianFilter1d: axis must be an integer');
  }
  if (axis < 0) axis += ndim;
  if (axis < 0 || axis >= ndim) {
    throw new RangeError(
      `gaussianFilter1d: axis ${options.axis} out of bounds for ${ndim}-D array`
    );
  }

  if (flat.data.length === 0) {
    return unflattenND(flat.data, flat.shape);
  }
  if (sig === 0) {
    if (order > 0) {
      throw new RangeError('gaussianFilter1d: sigma must be positive when order > 0');
    }
    return unflattenND(new Float64Array(flat.data), flat.shape);
  }

  let radius: number;
  if (options.radius !== undefined) {
    if (
      typeof options.radius !== 'number' ||
      !Number.isInteger(options.radius) ||
      options.radius < 0
    ) {
      throw new RangeError('gaussianFilter1d: radius must be a non-negative integer');
    }
    radius = options.radius;
  } else {
    radius = Math.floor(truncate * sig + 0.5);
  }

  const weights = buildGaussianKernel1d(sig, order, radius);
  const out = correlate1dFlat(flat.data, flat.shape, axis, weights, mode, cval, 0);
  return unflattenND(out, flat.shape);
}

/**
 * Applies a multidimensional separable Gaussian filter or Gaussian derivative filter
 * (`scipy.ndimage.gaussian_filter` / Mathematica `GaussianFilter` parity).
 *
 * @param input - Input N-D numeric array
 * @param sigma - Scalar or per-axis standard deviation(s) (`>= 0`)
 * @param options - Optional `order`, `mode`, `cval`, `truncate`, `radius`, `axes`
 * @returns Filtered N-D array with the same shape as `input`
 */
export function gaussianFilter(
  input: NDImage,
  sigma: number | readonly number[],
  options: GaussianFilterOptions = {}
): NDImage {
  const flat = flattenND('gaussianFilter', input);
  const ndim = flat.shape.length;
  const mode = normalizeBoundaryMode('gaussianFilter', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('gaussianFilter: cval must be a number');
  }
  const truncate = assertImgPositiveNumber('gaussianFilter', 'truncate', options.truncate ?? 4.0);

  let axes: number[];
  if (options.axes !== undefined) {
    axes = options.axes.map((ax) => {
      if (!Number.isInteger(ax)) {
        throw new TypeError('gaussianFilter: axes entries must be integers');
      }
      const norm = ax < 0 ? ax + ndim : ax;
      if (norm < 0 || norm >= ndim) {
        throw new RangeError(`gaussianFilter: axis ${ax} out of bounds for ${ndim}-D array`);
      }
      return norm;
    });
  } else {
    axes = Array.from({ length: ndim }, (_, d) => d);
  }

  const numAxes = axes.length;
  const sigmas = normalizeAxisParam('gaussianFilter', 'sigma', sigma, numAxes);
  const orders = normalizeAxisParam('gaussianFilter', 'order', options.order ?? 0, numAxes);
  const radii =
    options.radius !== undefined
      ? normalizeAxisParam('gaussianFilter', 'radius', options.radius, numAxes)
      : undefined;

  let buf: Float64Array = new Float64Array(flat.data);
  if (buf.length === 0) {
    return unflattenND(buf, flat.shape);
  }

  for (let i = 0; i < numAxes; i++) {
    const axis = axes[i]!;
    const sig = assertImageFiniteNumber('gaussianFilter', `sigma[${i}]`, sigmas[i]);
    if (sig < 0) {
      throw new RangeError('gaussianFilter: sigma must be non-negative');
    }
    const ord = orders[i]!;
    if (!Number.isInteger(ord) || ord < 0) {
      throw new RangeError('gaussianFilter: order must be a non-negative integer');
    }
    if (sig === 0) {
      if (ord > 0) {
        throw new RangeError('gaussianFilter: sigma must be positive when order > 0');
      }
      continue;
    }
    let rad: number;
    if (radii !== undefined) {
      const r = radii[i]!;
      if (!Number.isInteger(r) || r < 0) {
        throw new RangeError('gaussianFilter: radius must be a non-negative integer');
      }
      rad = r;
    } else {
      rad = Math.floor(truncate * sig + 0.5);
    }
    const weights = buildGaussianKernel1d(sig, ord, rad);
    buf = correlate1dFlat(buf, flat.shape, axis, weights, mode, cval, 0);
  }
  return unflattenND(buf, flat.shape);
}

/**
 * Applies a 2-D Gaussian smoothing filter with MATLAB `imgaussfilt` defaults:
 * `sigma = 0.5`, `filterSize = 2 * ceil(2 * sigma) + 1`, and `'replicate'` padding.
 * Supports both 2-D grayscale and 3-D `H x W x C` multi-channel images.
 *
 * @param image - 2-D grayscale or `H x W x C` color image
 * @param sigma - Positive standard deviation scalar or `[sigmaY, sigmaX]` pair (default `0.5`)
 * @param options - Optional `filterSize` and `padding`
 * @returns Smoothed image with the same shape as `image`
 */
export function imgaussfilt(
  image: Image2D,
  sigma?: number | readonly [number, number],
  options?: ImgaussfiltOptions
): Image2D;
export function imgaussfilt(
  image: Image3D,
  sigma?: number | readonly [number, number],
  options?: ImgaussfiltOptions
): Image3D;
export function imgaussfilt(
  image: Image2D | Image3D,
  sigma: number | readonly [number, number] = 0.5,
  options: ImgaussfiltOptions = {}
): Image2D | Image3D {
  if (is3DColorImage(image)) {
    const flat = flattenND('imgaussfilt', image);
    const numCh = flat.shape[2]!;
    const channels: Image2D[] = new Array<Image2D>(numCh);
    for (let ch = 0; ch < numCh; ch++) {
      channels[ch] = imgaussfilt(extractChannel(image, ch), sigma, options);
    }
    return stackChannels(channels);
  }

  const { rows, cols, data } = assert2DImage('imgaussfilt', image);
  const sigs = normalizeAxisParam('imgaussfilt', 'sigma', sigma, 2);
  const sy = assertImgPositiveNumber('imgaussfilt', 'sigma[0]', sigs[0]);
  const sx = assertImgPositiveNumber('imgaussfilt', 'sigma[1]', sigs[1]);

  let fSizes: number[];
  if (options.filterSize !== undefined) {
    fSizes = normalizeAxisParam('imgaussfilt', 'filterSize', options.filterSize, 2);
  } else {
    fSizes = [2 * Math.ceil(2 * sy) + 1, 2 * Math.ceil(2 * sx) + 1];
  }
  for (let d = 0; d < 2; d++) {
    const fs = fSizes[d]!;
    if (!Number.isInteger(fs) || fs < 1 || fs % 2 === 0) {
      throw new RangeError('imgaussfilt: filterSize entries must be positive odd integers');
    }
  }

  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imgaussfilt', padOpt);
  }

  const ky = buildGaussianKernel1d(sy, 0, Math.floor(fSizes[0]! / 2));
  const kx = buildGaussianKernel1d(sx, 0, Math.floor(fSizes[1]! / 2));
  const tmp = correlate1dFlat(data, [rows, cols], 0, ky, mode, cval, 0);
  const out = correlate1dFlat(tmp, [rows, cols], 1, kx, mode, cval, 0);
  return flatTo2D(out, rows, cols);
}

/**
 * Applies a 3-D Gaussian smoothing filter with MATLAB `imgaussfilt3` defaults:
 * `sigma = 0.5`, `filterSize = 2 * ceil(2 * sigma) + 1`, and `'replicate'` padding.
 *
 * @param volume - 3-D numeric volume (`D x H x W`)
 * @param sigma - Positive standard deviation scalar or `[sz, sy, sx]` triple (default `0.5`)
 * @param options - Optional `filterSize` and `padding`
 * @returns Smoothed 3-D volume
 */
export function imgaussfilt3(
  volume: Image3D,
  sigma: number | readonly [number, number, number] = 0.5,
  options: ImgaussfiltOptions = {}
): Image3D {
  const { depth, rows, cols, data } = assert3DImage('imgaussfilt3', volume);
  const sigs = normalizeAxisParam('imgaussfilt3', 'sigma', sigma, 3);
  const s0 = assertImgPositiveNumber('imgaussfilt3', 'sigma[0]', sigs[0]);
  const s1 = assertImgPositiveNumber('imgaussfilt3', 'sigma[1]', sigs[1]);
  const s2 = assertImgPositiveNumber('imgaussfilt3', 'sigma[2]', sigs[2]);

  let fSizes: number[];
  if (options.filterSize !== undefined) {
    fSizes = normalizeAxisParam('imgaussfilt3', 'filterSize', options.filterSize, 3);
  } else {
    fSizes = [2 * Math.ceil(2 * s0) + 1, 2 * Math.ceil(2 * s1) + 1, 2 * Math.ceil(2 * s2) + 1];
  }
  for (let d = 0; d < 3; d++) {
    const fs = fSizes[d]!;
    if (!Number.isInteger(fs) || fs < 1 || fs % 2 === 0) {
      throw new RangeError('imgaussfilt3: filterSize entries must be positive odd integers');
    }
  }

  const padOpt = options.padding ?? 'replicate';
  let mode: CanonicalBoundaryMode;
  let cval = 0;
  if (typeof padOpt === 'number') {
    mode = 'constant';
    cval = padOpt;
  } else {
    mode = normalizeBoundaryMode('imgaussfilt3', padOpt);
  }

  const shape = [depth, rows, cols];
  const k0 = buildGaussianKernel1d(s0, 0, Math.floor(fSizes[0]! / 2));
  const k1 = buildGaussianKernel1d(s1, 0, Math.floor(fSizes[1]! / 2));
  const k2 = buildGaussianKernel1d(s2, 0, Math.floor(fSizes[2]! / 2));
  let buf = correlate1dFlat(data, shape, 0, k0, mode, cval, 0);
  buf = correlate1dFlat(buf, shape, 1, k1, mode, cval, 0);
  buf = correlate1dFlat(buf, shape, 2, k2, mode, cval, 0);
  return flatTo3D(buf, depth, rows, cols);
}
