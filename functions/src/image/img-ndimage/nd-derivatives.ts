/**
 * Laplacian and gradient-magnitude filters on N-D arrays (`scipy.ndimage` parity):
 * `laplace` (exported as {@link ndLaplace}; `laplace` is the Laplace transform),
 * `gaussian_laplace`, `gaussian_gradient_magnitude`, `generic_laplace`,
 * `generic_gradient_magnitude` and `prewitt`.
 *
 * @packageDocumentation
 */

import { type BoundaryMode, type NDImage, flattenND, unflattenND } from '../img-core/types.js';
import { normalizeBoundaryMode } from '../img-core/boundary.js';
import { correlate1dFlat } from '../img-spatial/nd-convolve.js';
import { type GaussianFilterOptions, gaussianFilter } from '../img-spatial/gaussian.js';
import { normalizeImageAxes, normalizeImageAxis, resolveImageCval } from './window-core.js';

/** Options shared by the N-D derivative filters. */
export interface NdDerivativeOptions {
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Fill value for `'constant'` mode (default `0`). */
  cval?: number;
  /** Axes whose derivatives are combined (default all axes). */
  axes?: readonly number[];
}

/** Options for {@link gaussianLaplace} and {@link gaussianGradientMagnitude}. */
export type GaussianDerivativeOptions = NdDerivativeOptions &
  Pick<GaussianFilterOptions, 'truncate' | 'radius'>;

/** Options for {@link prewitt}. */
export interface PrewittOptions {
  /** Derivative axis (default `-1`), or `'magnitude'` for the gradient magnitude (Mathcad). */
  axis?: number | 'magnitude';
  /** Boundary extension mode (default `'reflect'`). */
  mode?: BoundaryMode;
  /** Fill value for `'constant'` mode (default `0`). */
  cval?: number;
}

/** Derivative callback of the generic filters: the derivative of `input` along `axis`. */
export type AxisDerivative = (
  input: NDImage,
  axis: number,
  options: { mode: BoundaryMode; cval: number }
) => NDImage;

/** Sums `term(partial)` over the axes, where `partial` is the derivative along each axis. */
function combineAxes(
  fn: string,
  input: NDImage,
  options: NdDerivativeOptions,
  derivative: AxisDerivative,
  magnitude: boolean
): NDImage {
  if (options === null || typeof options !== 'object') {
    throw new TypeError(`${fn}: options must be an object`);
  }
  const flat = flattenND(fn, input);
  const mode = options.mode ?? 'reflect';
  normalizeBoundaryMode(fn, mode);
  const cval = resolveImageCval(fn, options.cval);
  const axes = normalizeImageAxes(fn, options.axes, flat.shape.length);
  // Without an axis there is no derivative to combine: SciPy returns the input unchanged.
  if (axes.length === 0) return unflattenND(flat.data, flat.shape);
  const out = new Float64Array(flat.data.length);
  for (const axis of axes) {
    const part = flattenND(fn, derivative(input, axis, { mode, cval }));
    if (
      part.shape.length !== flat.shape.length ||
      part.shape.some((s, d) => s !== flat.shape[d]!)
    ) {
      throw new RangeError(`${fn}: the derivative must keep the shape of the input`);
    }
    for (let i = 0; i < out.length; i++) {
      const v = part.data[i]!;
      out[i] = out[i]! + (magnitude ? v * v : v);
    }
  }
  if (magnitude) for (let i = 0; i < out.length; i++) out[i] = Math.sqrt(out[i]!);
  return unflattenND(out, flat.shape);
}

/**
 * N-D Laplacian from a caller-supplied second derivative (`scipy.ndimage.generic_laplace`):
 * the sum of `derivative2(input, axis)` over the axes.
 *
 * @param input - N-D numeric array
 * @param derivative2 - Second derivative along one axis
 * @param options - `{ mode, cval, axes }`, passed on to the callback
 * @returns Laplacian with the shape of `input`
 */
export function genericLaplace(
  input: NDImage,
  derivative2: AxisDerivative,
  options: NdDerivativeOptions = {}
): NDImage {
  if (typeof derivative2 !== 'function') {
    throw new TypeError('genericLaplace: derivative2 must be a function');
  }
  return combineAxes('genericLaplace', input, options, derivative2, false);
}

/**
 * Gradient magnitude from a caller-supplied derivative
 * (`scipy.ndimage.generic_gradient_magnitude`): `sqrt(sum(derivative(input, axis)^2))`.
 *
 * @param input - N-D numeric array
 * @param derivative - First derivative along one axis, for example
 *   `(im, axis, o) => sobel(im, { axis, ...o })`
 * @param options - `{ mode, cval, axes }`, passed on to the callback
 * @returns Gradient magnitude with the shape of `input`
 */
export function genericGradientMagnitude(
  input: NDImage,
  derivative: AxisDerivative,
  options: NdDerivativeOptions = {}
): NDImage {
  if (typeof derivative !== 'function') {
    throw new TypeError('genericGradientMagnitude: derivative must be a function');
  }
  return combineAxes('genericGradientMagnitude', input, options, derivative, true);
}

/** Correlates along one axis with a fixed odd kernel. */
function lineCorrelate(
  fn: string,
  input: NDImage,
  axis: number,
  weights: readonly number[],
  o: { mode: BoundaryMode; cval: number }
): NDImage {
  const flat = flattenND(fn, input);
  const mode = normalizeBoundaryMode(fn, o.mode);
  return unflattenND(
    correlate1dFlat(flat.data, flat.shape, axis, weights, mode, o.cval),
    flat.shape
  );
}

/**
 * N-D Laplacian from the second difference `[1, -2, 1]` (`scipy.ndimage.laplace`).
 *
 * The name `laplace` belongs to the symbolic Laplace transform, so the image filter is
 * `ndLaplace`.
 *
 * @param input - N-D numeric array
 * @param options - `{ mode = 'reflect', cval = 0, axes }`
 * @returns Laplacian with the shape of `input`
 * @example
 * ndLaplace([1, 4, 9, 16]); // [3, 2, 2, -7]
 */
export function ndLaplace(input: NDImage, options: NdDerivativeOptions = {}): NDImage {
  return combineAxes(
    'ndLaplace',
    input,
    options,
    (im, axis, o) => lineCorrelate('ndLaplace', im, axis, [1, -2, 1], o),
    false
  );
}

/** Gaussian derivative of the given order along one axis and order 0 along the others. */
function gaussianDerivative(
  sigma: number | readonly number[],
  order: number,
  options: GaussianDerivativeOptions
): AxisDerivative {
  return (im, axis, o) => {
    const ndim = flattenND('gaussianFilter', im).shape.length;
    const axes = normalizeImageAxes('gaussianFilter', options.axes, ndim);
    const extra: GaussianFilterOptions = {};
    if (options.truncate !== undefined) extra.truncate = options.truncate;
    if (options.radius !== undefined) extra.radius = options.radius;
    return gaussianFilter(im, sigma, {
      ...extra,
      ...o,
      axes,
      order: axes.map((a) => (a === axis ? order : 0)),
    });
  };
}

/**
 * Laplacian of Gaussian (`scipy.ndimage.gaussian_laplace`): the sum of the second Gaussian
 * derivatives.
 *
 * @param input - N-D numeric array
 * @param sigma - Standard deviation, or one per filtered axis
 * @param options - `{ mode = 'reflect', cval = 0, axes, truncate, radius }`
 * @returns Filtered array with the shape of `input`
 */
export function gaussianLaplace(
  input: NDImage,
  sigma: number | readonly number[],
  options: GaussianDerivativeOptions = {}
): NDImage {
  return combineAxes(
    'gaussianLaplace',
    input,
    options,
    gaussianDerivative(sigma, 2, options),
    false
  );
}

/**
 * Gradient magnitude from first Gaussian derivatives
 * (`scipy.ndimage.gaussian_gradient_magnitude`).
 *
 * As in SciPy, `axes` selects the derivative axes only: the Gaussian smooths every axis.
 *
 * @param input - N-D numeric array
 * @param sigma - Standard deviation, or one per axis of `input`
 * @param options - `{ mode = 'reflect', cval = 0, axes, truncate, radius }`
 * @returns Filtered array with the shape of `input`
 */
export function gaussianGradientMagnitude(
  input: NDImage,
  sigma: number | readonly number[],
  options: GaussianDerivativeOptions = {}
): NDImage {
  const smoothing = { ...options };
  delete smoothing.axes;
  return combineAxes(
    'gaussianGradientMagnitude',
    input,
    options,
    gaussianDerivative(sigma, 1, smoothing),
    true
  );
}

/**
 * Prewitt filter (`scipy.ndimage.prewitt`; Mathcad `prewitt` with `axis: 'magnitude'`).
 *
 * The derivative is the difference `[-1, 0, 1]` along `axis` and the sum `[1, 1, 1]` along
 * every other axis. `'magnitude'` gives the root of the sum of squares over all axes.
 *
 * @param input - N-D numeric array
 * @param options - `{ axis = -1, mode = 'reflect', cval = 0 }`
 * @returns Filtered array with the shape of `input`
 */
export function prewitt(input: NDImage, options: PrewittOptions = {}): NDImage {
  if (options === null || typeof options !== 'object') {
    throw new TypeError('prewitt: options must be an object');
  }
  const ndim = flattenND('prewitt', input).shape.length;
  const o = {
    mode: options.mode ?? 'reflect',
    cval: resolveImageCval('prewitt', options.cval),
  } as const;
  const along = (im: NDImage, axis: number): NDImage => {
    let out = lineCorrelate('prewitt', im, axis, [-1, 0, 1], o);
    for (let d = 0; d < ndim; d++) {
      if (d !== axis) out = lineCorrelate('prewitt', out, d, [1, 1, 1], o);
    }
    return out;
  };
  if (options.axis === 'magnitude') return combineAxes('prewitt', input, o, along, true);
  return along(input, normalizeImageAxis('prewitt', options.axis ?? -1, ndim));
}
