/**
 * Multidimensional filters in the Fourier domain (`scipy.ndimage.fourier_*`). The input is the
 * Fourier transform of an array and the result is the transform of the filtered array.
 *
 * @packageDocumentation
 */

import { besselJ1Scalar } from '@danielsimonjr/mathts-core/special';
import {
  type ComplexNDImage,
  type NDImage,
  assertImageFiniteNumber,
  flattenND,
  normalizeAxisParam,
  unflattenND,
} from '../img-core/types.js';

/** Options of the `fourier*` filters. */
export interface FourierFilterOptions {
  /**
   * Length of the real axis before a real transform (`rfft`). Default `-1`: the input is the
   * result of a complex transform.
   */
  n?: number;
  /** Axis of the real transform. Default `-1`, the last one. */
  axis?: number;
}

interface Spectrum {
  real: Float64Array;
  imag: Float64Array | null;
  shape: number[];
  strides: number[];
  /** Transform length of each axis. */
  lengths: number[];
  /** Signed frequency number of each index, per axis. */
  frequency: Int32Array[];
}

function readSpectrum(
  fn: string,
  input: NDImage | ComplexNDImage,
  options: FourierFilterOptions
): Spectrum {
  let real: ReturnType<typeof flattenND>;
  let imag: Float64Array | null = null;
  if (input !== null && typeof input === 'object' && 'real' in input && 'imag' in input) {
    real = flattenND(fn, input.real);
    const im = flattenND(fn, input.imag);
    if (im.shape.join() !== real.shape.join()) {
      throw new RangeError(`${fn}: real and imag must have equal shapes`);
    }
    imag = im.data;
  } else {
    real = flattenND(fn, input);
  }
  const { shape } = real;
  const n = options.n ?? -1;
  if (!Number.isInteger(n) || n === 0) {
    throw new RangeError(`${fn}: n must be a positive integer, or -1`);
  }
  const axis = options.axis ?? -1;
  if (!Number.isInteger(axis) || axis < -shape.length || axis >= shape.length) {
    throw new RangeError(`${fn}: axis ${axis} is out of range for a ${shape.length}-D array`);
  }
  const realAxis = n < 0 ? -1 : axis < 0 ? axis + shape.length : axis;
  return {
    real: real.data,
    imag,
    shape,
    strides: real.strides,
    lengths: shape.map((s, d) => (d === realAxis ? n : s)),
    frequency: shape.map((s, d) =>
      Int32Array.from({ length: s }, (_, i) => (d === realAxis || i < Math.ceil(s / 2) ? i : i - s))
    ),
  };
}

/** Multiplies the spectrum by a real transfer function of the signed frequencies. */
function applyTransfer(
  s: Spectrum,
  transfer: (frequency: (axis: number) => number) => number
): NDImage | ComplexNDImage {
  const gain = s.real.map((_, i) =>
    transfer((d) => s.frequency[d][Math.floor(i / s.strides[d]) % s.shape[d]])
  );
  const scaled = (part: Float64Array): NDImage =>
    unflattenND(
      part.map((v, i) => v * gain[i]),
      s.shape
    );
  return s.imag ? { real: scaled(s.real), imag: scaled(s.imag) } : scaled(s.real);
}

function readSizes(fn: string, name: string, v: number | readonly number[], n: number): number[] {
  return normalizeAxisParam(fn, name, v, n).map((x, d) => {
    const size = assertImageFiniteNumber(fn, `${name}[${d}]`, x);
    if (size < 0) throw new RangeError(`${fn}: ${name} must be non-negative`);
    return size;
  });
}

const sinc = (x: number): number => (x === 0 ? 1 : Math.sin(x) / x);

/**
 * Gaussian filter in the Fourier domain (`scipy.ndimage.fourier_gaussian`): multiplies by
 * `exp(-2 (pi sigma k / N)^2)` along every axis.
 *
 * @param input - Transform of the image: a real array or `{ real, imag }`
 * @param sigma - Standard deviation in samples, a scalar or one value per axis
 * @param options - Length and axis of a real transform
 * @returns Filtered transform, of the same kind as `input`
 */
export function fourierGaussian(
  input: NDImage,
  sigma: number | readonly number[],
  options?: FourierFilterOptions
): NDImage;
export function fourierGaussian(
  input: ComplexNDImage,
  sigma: number | readonly number[],
  options?: FourierFilterOptions
): ComplexNDImage;
export function fourierGaussian(
  input: NDImage | ComplexNDImage,
  sigma: number | readonly number[],
  options: FourierFilterOptions = {}
): NDImage | ComplexNDImage {
  const fn = 'fourierGaussian';
  const s = readSpectrum(fn, input, options);
  const width = readSizes(fn, 'sigma', sigma, s.shape.length);
  return applyTransfer(s, (k) =>
    s.shape.reduce((gain, _, d) => {
      const x = (Math.PI * width[d] * k(d)) / s.lengths[d];
      const e = 2 * x * x;
      return gain * (e > 50 ? 0 : Math.exp(-e));
    }, 1)
  );
}

/**
 * Uniform (box) filter in the Fourier domain (`scipy.ndimage.fourier_uniform`): multiplies by
 * `sin(x) / x` with `x = pi size k / N` along every axis. A size of 0 leaves the axis unchanged,
 * the limit of the formula; SciPy keeps only the frequency 0 there.
 *
 * @param input - Transform of the image: a real array or `{ real, imag }`
 * @param size - Width of the box in samples, a scalar or one value per axis
 * @param options - Length and axis of a real transform
 * @returns Filtered transform, of the same kind as `input`
 */
export function fourierUniform(
  input: NDImage,
  size: number | readonly number[],
  options?: FourierFilterOptions
): NDImage;
export function fourierUniform(
  input: ComplexNDImage,
  size: number | readonly number[],
  options?: FourierFilterOptions
): ComplexNDImage;
export function fourierUniform(
  input: NDImage | ComplexNDImage,
  size: number | readonly number[],
  options: FourierFilterOptions = {}
): NDImage | ComplexNDImage {
  const fn = 'fourierUniform';
  const s = readSpectrum(fn, input, options);
  const width = readSizes(fn, 'size', size, s.shape.length);
  return applyTransfer(s, (k) =>
    s.shape.reduce((gain, _, d) => gain * sinc((Math.PI * width[d] * k(d)) / s.lengths[d]), 1)
  );
}

/**
 * Ellipsoid filter in the Fourier domain (`scipy.ndimage.fourier_ellipsoid`): the transform of a
 * uniform interval, ellipse or ellipsoid. With `r` the norm of `pi size k / N` the factor is
 * `sin(r) / r` in 1-D, `2 J1(r) / r` in 2-D and `3 (sin r - r cos r) / r^3` in 3-D.
 *
 * @param input - Transform of the image with 1 to 3 axes: a real array or `{ real, imag }`
 * @param size - Diameters in samples, a scalar or one value per axis
 * @param options - Length and axis of a real transform
 * @returns Filtered transform, of the same kind as `input`
 */
export function fourierEllipsoid(
  input: NDImage,
  size: number | readonly number[],
  options?: FourierFilterOptions
): NDImage;
export function fourierEllipsoid(
  input: ComplexNDImage,
  size: number | readonly number[],
  options?: FourierFilterOptions
): ComplexNDImage;
export function fourierEllipsoid(
  input: NDImage | ComplexNDImage,
  size: number | readonly number[],
  options: FourierFilterOptions = {}
): NDImage | ComplexNDImage {
  const fn = 'fourierEllipsoid';
  const s = readSpectrum(fn, input, options);
  const ndim = s.shape.length;
  if (ndim > 3) throw new RangeError(`${fn}: only 1-D, 2-D and 3-D input is supported`);
  const width = readSizes(fn, 'size', size, ndim);
  return applyTransfer(s, (k) => {
    let sum = 0;
    for (let d = 0; d < ndim; d++) sum += ((Math.PI * width[d] * k(d)) / s.lengths[d]) ** 2;
    const r = Math.sqrt(sum);
    if (r === 0) return 1;
    if (ndim === 1) return Math.sin(r) / r;
    if (ndim === 2) return (2 * besselJ1Scalar(r)) / r;
    return (3 * (Math.sin(r) - r * Math.cos(r))) / (r * r * r);
  });
}

/**
 * Shift in the Fourier domain (`scipy.ndimage.fourier_shift`): multiplies by
 * `exp(-2 pi i shift k / N)` along every axis.
 *
 * @param input - Transform of the image: a real array or `{ real, imag }`
 * @param shift - Shift in samples, a scalar or one value per axis
 * @param options - Length and axis of a real transform
 * @returns Complex transform of the shifted image
 */
export function fourierShift(
  input: NDImage | ComplexNDImage,
  shift: number | readonly number[],
  options: FourierFilterOptions = {}
): ComplexNDImage {
  const fn = 'fourierShift';
  const s = readSpectrum(fn, input, options);
  const by = normalizeAxisParam(fn, 'shift', shift, s.shape.length);
  by.forEach((v, d) => assertImageFiniteNumber(fn, `shift[${d}]`, v));
  const real = new Float64Array(s.real.length);
  const imag = new Float64Array(s.real.length);
  for (let i = 0; i < real.length; i++) {
    let phase = 0;
    for (let d = 0; d < s.shape.length; d++) {
      const k = s.frequency[d][Math.floor(i / s.strides[d]) % s.shape[d]];
      phase += ((-2 * Math.PI * by[d]) / s.lengths[d]) * k;
    }
    const [c, sn] = [Math.cos(phase), Math.sin(phase)];
    const [re, im] = [s.real[i], s.imag ? s.imag[i] : 0];
    real[i] = re * c - im * sn;
    imag[i] = re * sn + im * c;
  }
  return { real: unflattenND(real, s.shape), imag: unflattenND(imag, s.shape) };
}
