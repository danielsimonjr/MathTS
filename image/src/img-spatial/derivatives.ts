/**
 * Sobel derivative filter (`scipy.ndimage.sobel` / Mathcad `sobel` parity),
 * maximum Hessian Frobenius norm (MATLAB `maxhessiannorm`), and multi-scale
 * Frangi tubular vesselness filter (MATLAB `fibermetric`).
 *
 * @packageDocumentation
 */

import {
  type BoundaryMode,
  type Image2D,
  type NDImage,
  assert2DImage,
  assertImgPositiveNumber,
  flatTo2D,
  flattenND,
  unflattenND,
} from '../img-core/types.js';
import { normalizeBoundaryMode } from '../img-core/boundary.js';
import { correlate1dFlat } from './nd-convolve.js';
import { buildGaussianKernel1d } from './gaussian.js';

/** Options for {@link sobel}. */
export interface SobelOptions {
  /**
   * Axis along which to compute the derivative (default `-1`, matching `scipy.ndimage.sobel`),
   * or `'magnitude'` to compute the Euclidean gradient magnitude across all axes (Mathcad convention).
   */
  axis?: number | 'magnitude';
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Constant fill value for `'constant'` mode (default `0`). */
  cval?: number;
}

/** Options for {@link maxhessiannorm}. */
export interface MaxHessianNormOptions {
  /** Gaussian smoothing standard deviation used before computing second derivatives (default `1`). */
  sigma?: number;
}

/** Options for {@link fibermetric}. */
export interface FibermetricOptions {
  /** Polarity of tubular structures relative to background: `'bright'` (default) or `'dark'`. */
  objectPolarity?: 'bright' | 'dark';
  /**
   * Hessian Frobenius-norm scale threshold controlling background suppression
   * (defaults to `0.01 * maxhessiannorm(image)`).
   */
  structureSensitivity?: number;
}

const SOBEL_DIFF = new Float64Array([-1, 0, 1]);
const SOBEL_SMOOTH = new Float64Array([1, 2, 1]);

/**
 * Computes a Sobel derivative filter along `axis` (`scipy.ndimage.sobel` parity),
 * or the Euclidean Sobel gradient magnitude when `options.axis === 'magnitude'` (Mathcad parity).
 *
 * Correlates with `[-1, 0, 1]` along the differentiation axis and `[1, 2, 1]` along all
 * orthogonal axes.
 *
 * @param input - Input N-D numeric array
 * @param options - Optional `axis` (default `-1`), `mode` (default `'reflect'`), and `cval` (default `0`)
 * @returns Filtered N-D numeric array with the same shape as `input`
 */
export function sobel(input: NDImage, options: SobelOptions = {}): NDImage {
  const flat = flattenND('sobel', input);
  const ndim = flat.shape.length;
  const mode = normalizeBoundaryMode('sobel', options.mode ?? 'reflect');
  const cval = options.cval ?? 0;
  if (typeof cval !== 'number') {
    throw new TypeError('sobel: cval must be a number');
  }
  if (flat.data.length === 0) {
    return unflattenND(flat.data, flat.shape);
  }

  const runAxis = (ax: number): Float64Array => {
    let buf = correlate1dFlat(flat.data, flat.shape, ax, SOBEL_DIFF, mode, cval, 0);
    for (let d = 0; d < ndim; d++) {
      if (d !== ax) {
        buf = correlate1dFlat(buf, flat.shape, d, SOBEL_SMOOTH, mode, cval, 0);
      }
    }
    return buf;
  };

  if (options.axis === 'magnitude') {
    const sumSq = new Float64Array(flat.data.length);
    for (let d = 0; d < ndim; d++) {
      const comp = runAxis(d);
      for (let i = 0; i < comp.length; i++) {
        const v = comp[i]!;
        sumSq[i] = sumSq[i]! + v * v;
      }
    }
    for (let i = 0; i < sumSq.length; i++) {
      sumSq[i] = Math.sqrt(sumSq[i]!);
    }
    return unflattenND(sumSq, flat.shape);
  }

  let axis = options.axis ?? -1;
  if (typeof axis !== 'number' || !Number.isInteger(axis)) {
    throw new TypeError("sobel: axis must be an integer or 'magnitude'");
  }
  if (axis < 0) axis += ndim;
  if (axis < 0 || axis >= ndim) {
    throw new RangeError(`sobel: axis ${options.axis} out of bounds for ${ndim}-D array`);
  }

  return unflattenND(runAxis(axis), flat.shape);
}

/** Computes Gaussian second-order derivatives `(Dyy, Dxy, Dxx)` for a 2-D flat buffer at scale `sigma`. */
function hessian2D(
  data: Float64Array,
  rows: number,
  cols: number,
  sigma: number
): { dyy: Float64Array; dxy: Float64Array; dxx: Float64Array } {
  const shape = [rows, cols];
  const rad = Math.max(1, Math.ceil(3 * sigma));
  const g0 = buildGaussianKernel1d(sigma, 0, rad);
  const g1 = buildGaussianKernel1d(sigma, 1, rad);
  const g2 = buildGaussianKernel1d(sigma, 2, rad);

  // Scale-normalized Hessian (sigma^2 * D_ij) for multi-scale vesselness
  const s2 = sigma * sigma;
  const dyy = correlate1dFlat(
    correlate1dFlat(data, shape, 0, g2, 'nearest', 0, 0),
    shape,
    1,
    g0,
    'nearest',
    0,
    0
  );
  const dxx = correlate1dFlat(
    correlate1dFlat(data, shape, 0, g0, 'nearest', 0, 0),
    shape,
    1,
    g2,
    'nearest',
    0,
    0
  );
  const dxy = correlate1dFlat(
    correlate1dFlat(data, shape, 0, g1, 'nearest', 0, 0),
    shape,
    1,
    g1,
    'nearest',
    0,
    0
  );
  for (let i = 0; i < data.length; i++) {
    dyy[i] = dyy[i]! * s2;
    dxx[i] = dxx[i]! * s2;
    dxy[i] = dxy[i]! * s2;
  }
  return { dyy, dxy, dxx };
}

/**
 * Computes the maximum Frobenius norm of the 2-D image Hessian matrix
 * (MATLAB `maxhessiannorm` parity).
 *
 * Used to determine the structure sensitivity threshold for {@link fibermetric}.
 *
 * @param image - 2-D grayscale image
 * @param options - Optional Gaussian derivative scale `sigma` (default `1`)
 * @returns Maximum Frobenius norm `max sqrt(Dyy^2 + 2*Dxy^2 + Dxx^2)` across all pixels
 */
export function maxhessiannorm(image: Image2D, options: MaxHessianNormOptions = {}): number {
  const { rows, cols, data } = assert2DImage('maxhessiannorm', image);
  const sigma = assertImgPositiveNumber('maxhessiannorm', 'sigma', options.sigma ?? 1);
  const { dyy, dxy, dxx } = hessian2D(data, rows, cols, sigma);
  let maxNorm = 0;
  for (let i = 0; i < data.length; i++) {
    const yy = dyy[i]!;
    const xy = dxy[i]!;
    const xx = dxx[i]!;
    const norm = Math.sqrt(yy * yy + 2 * xy * xy + xx * xx);
    if (Number.isNaN(norm)) return NaN;
    if (norm > maxNorm) maxNorm = norm;
  }
  return maxNorm;
}

/**
 * Enhances elongated or tubular structures in a 2-D image using the multi-scale
 * Frangi Hessian vesselness filter (MATLAB `fibermetric` parity).
 *
 * Evaluates the scale-normalized Hessian eigenvalues at each scale `sigma = thickness / 4`,
 * computes the Frangi blobness/structureness response, takes the maximum response across
 * scales, and normalizes the result to `[0, 1]`.
 *
 * @param image - 2-D grayscale image
 * @param thickness - Expected fiber width(s) in pixels (scalar or array; default `[4, 6, 8, 10, 12, 14]`)
 * @param options - Optional `objectPolarity` (`'bright'` | `'dark'`) and `structureSensitivity`
 * @returns 2-D vesselness map in `[0, 1]`
 */
export function fibermetric(
  image: Image2D,
  thickness: number | readonly number[] = [4, 6, 8, 10, 12, 14],
  options: FibermetricOptions = {}
): Image2D {
  const { rows, cols, data } = assert2DImage('fibermetric', image);
  const polarity = options.objectPolarity ?? 'bright';
  if (polarity !== 'bright' && polarity !== 'dark') {
    throw new TypeError(`fibermetric: objectPolarity must be 'bright' or 'dark'`);
  }

  let widths: number[];
  if (typeof thickness === 'number') {
    widths = [assertImgPositiveNumber('fibermetric', 'thickness', thickness)];
  } else if (Array.isArray(thickness) && thickness.length > 0) {
    widths = thickness.map((t, i) => assertImgPositiveNumber('fibermetric', `thickness[${i}]`, t));
  } else {
    throw new TypeError('fibermetric: thickness must be a positive number or non-empty array');
  }

  const sensitivity =
    options.structureSensitivity !== undefined
      ? assertImgPositiveNumber('fibermetric', 'structureSensitivity', options.structureSensitivity)
      : Math.max(1e-12, 0.01 * maxhessiannorm(image));

  const beta = 0.5;
  const twoBeta2 = 2 * beta * beta;
  const twoC2 = 2 * sensitivity * sensitivity;
  const n = data.length;
  const response = new Float64Array(n);

  for (const w of widths) {
    const sigma = Math.max(0.5, w / 4);
    const { dyy, dxy, dxx } = hessian2D(data, rows, cols, sigma);

    for (let i = 0; i < n; i++) {
      const a = dyy[i]!;
      const b = dxy[i]!;
      const d = dxx[i]!;
      if (Number.isNaN(a) || Number.isNaN(b) || Number.isNaN(d)) {
        response[i] = NaN;
        continue;
      }
      // Analytical eigenvalues of 2x2 symmetric matrix [[a, b], [b, d]]
      const trace = a + d;
      const diff = a - d;
      const disc = Math.sqrt(diff * diff + 4 * b * b);
      let l1 = 0.5 * (trace + disc);
      let l2 = 0.5 * (trace - disc);
      // Sort so |l1| <= |l2|
      if (Math.abs(l1) > Math.abs(l2)) {
        const tmp = l1;
        l1 = l2;
        l2 = tmp;
      }
      // Bright tubes have negative principal curvature (l2 < 0); dark tubes have l2 > 0
      const validSign = polarity === 'bright' ? l2 < 0 : l2 > 0;
      if (!validSign || l2 === 0) continue;

      const rb = l1 / l2;
      const s2 = l1 * l1 + l2 * l2;
      const v = Math.exp(-(rb * rb) / twoBeta2) * (1 - Math.exp(-s2 / twoC2));
      if (v > response[i]!) {
        response[i] = v;
      }
    }
  }

  return flatTo2D(response, rows, cols);
}
