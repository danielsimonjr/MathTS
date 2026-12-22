/**
 * Exact arbitrary-size 2-D and N-D complex FFT/IFFT helpers built on
 * `fftExactFloat64`, circular shifts, and MATLAB-compatible `psf2otf` / `otf2psf`.
 *
 * @packageDocumentation
 */

import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import {
  type ComplexImage2D,
  type ComplexNDImage,
  type Image2D,
  type NDImage,
  assert2DImage,
  computeImgStrides,
  flatTo2D,
  flattenND,
  unflattenND,
} from './types.js';

/** Flat complex N-D buffer. */
export interface FlatComplexND {
  /** Real component buffer. */
  readonly real: Float64Array;
  /** Imaginary component buffer. */
  readonly imag: Float64Array;
  /** Dimension sizes along each axis. */
  readonly shape: number[];
}

/**
 * Computes an arbitrary-size N-D complex FFT (or IFFT when `inverse = true`)
 * on flat row-major Float64Arrays using exact radix-2 / Bluestein 1-D transforms.
 */
export function fftNDFlat(
  realIn: Float64Array,
  imagIn: Float64Array | undefined,
  shape: readonly number[],
  inverse: boolean = false
): FlatComplexND {
  const total = realIn.length;
  const real = new Float64Array(realIn);
  const imag = imagIn ? new Float64Array(imagIn) : new Float64Array(total);
  if (total === 0) {
    return { real, imag, shape: [...shape] };
  }

  const ndim = shape.length;
  const strides = computeImgStrides(shape);

  for (let axis = 0; axis < ndim; axis++) {
    const n = shape[axis]!;
    if (n <= 1) continue;
    const stride = strides[axis]!;
    const outerStride = stride * n;
    const lineRe = new Float64Array(n);
    const lineIm = new Float64Array(n);

    for (let outer = 0; outer < total; outer += outerStride) {
      for (let inner = 0; inner < stride; inner++) {
        const base = outer + inner;
        for (let k = 0; k < n; k++) {
          const idx = base + k * stride;
          lineRe[k] = real[idx]!;
          lineIm[k] = imag[idx]!;
        }
        const transformed = fftExactFloat64(lineRe, lineIm, inverse);
        for (let k = 0; k < n; k++) {
          const idx = base + k * stride;
          real[idx] = transformed.real[k]!;
          imag[idx] = transformed.imag[k]!;
        }
      }
    }
  }
  return { real, imag, shape: [...shape] };
}

/** Computes a 2-D complex FFT on flat `rows x cols` buffers. */
export function fft2Flat(
  realIn: Float64Array,
  imagIn: Float64Array | undefined,
  rows: number,
  cols: number,
  inverse: boolean = false
): { real: Float64Array; imag: Float64Array } {
  const res = fftNDFlat(realIn, imagIn, [rows, cols], inverse);
  return { real: res.real, imag: res.imag };
}

/** Circularly shifts a flat N-D array by `shifts[d]` along each axis `d`. */
export function circShiftFlat(
  src: Float64Array,
  shape: readonly number[],
  shifts: readonly number[]
): Float64Array {
  const total = src.length;
  const out = new Float64Array(total);
  if (total === 0) return out;
  const ndim = shape.length;
  const strides = computeImgStrides(shape);

  const normShifts = new Int32Array(ndim);
  for (let d = 0; d < ndim; d++) {
    const dim = shape[d]!;
    const s = shifts[d] ?? 0;
    normShifts[d] = dim > 0 ? ((s % dim) + dim) % dim : 0;
  }

  const coords = new Int32Array(ndim);
  for (let idx = 0; idx < total; idx++) {
    let rem = idx;
    let dstIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const stride = strides[d]!;
      const dim = shape[d]!;
      const c = Math.floor(rem / stride);
      rem -= c * stride;
      coords[d] = c;
      let nc = c + normShifts[d]!;
      if (nc >= dim) nc -= dim;
      dstIdx += nc * stride;
    }
    out[dstIdx] = src[idx]!;
  }
  return out;
}

/** Applies 2-D `fftshift` to a flat `rows x cols` buffer. */
export function fftshift2Flat(src: Float64Array, rows: number, cols: number): Float64Array {
  return circShiftFlat(src, [rows, cols], [Math.floor(rows / 2), Math.floor(cols / 2)]);
}

/** Applies 2-D `ifftshift` to a flat `rows x cols` buffer. */
export function ifftshift2Flat(src: Float64Array, rows: number, cols: number): Float64Array {
  return circShiftFlat(src, [rows, cols], [-Math.floor(rows / 2), -Math.floor(cols / 2)]);
}

/**
 * Converts a point-spread function (PSF) into an optical transfer function (OTF)
 * of size `outSize` (MATLAB `psf2otf` parity).
 *
 * Zero-pads the PSF to `outSize` (defaulting to the PSF shape), circularly shifts
 * the PSF center `floor(psfSize / 2)` to index `(0, 0, ...)`, and computes the N-D DFT.
 * Imaginary roundoff below `10 * Number.EPSILON * max(|OTF|)` is zeroed when the
 * PSF is symmetric.
 *
 * @param psf - 2-D or N-D point-spread function array
 * @param outSize - Optional target OTF shape (each dimension `>= psf` size)
 * @returns Complex OTF `{ real, imag }` with shape `outSize`
 */
export function psf2otf(psf: Image2D, outSize?: readonly number[]): ComplexImage2D;
export function psf2otf(psf: NDImage, outSize?: readonly number[]): ComplexNDImage;
export function psf2otf(psf: NDImage, outSize?: readonly number[]): ComplexNDImage {
  const flat = flattenND('psf2otf', psf);
  const psfShape = flat.shape;
  const ndim = psfShape.length;
  if (flat.data.length === 0) {
    throw new RangeError('psf2otf: PSF must not be empty');
  }

  let targetShape: number[];
  if (outSize === undefined) {
    targetShape = [...psfShape];
  } else {
    if (!Array.isArray(outSize) || outSize.length < ndim) {
      throw new RangeError(`psf2otf: outSize must have at least ${ndim} dimensions`);
    }
    targetShape = new Array<number>(outSize.length);
    for (let d = 0; d < outSize.length; d++) {
      const s = outSize[d];
      const minDim = d < ndim ? psfShape[d]! : 1;
      if (typeof s !== 'number' || !Number.isInteger(s) || s < minDim) {
        throw new RangeError(`psf2otf: outSize[${d}] must be an integer >= ${minDim}`);
      }
      targetShape[d] = s;
    }
  }

  // Pad PSF shape with trailing 1s if targetShape has higher rank
  const paddedPsfShape = new Array<number>(targetShape.length).fill(1);
  for (let d = 0; d < ndim; d++) paddedPsfShape[d] = psfShape[d]!;

  let total = 1;
  for (const s of targetShape) total *= s;
  const padded = new Float64Array(total);
  const psfStrides = computeImgStrides(paddedPsfShape);
  const outStrides = computeImgStrides(targetShape);

  // Copy PSF into top-left corner of padded buffer
  for (let i = 0; i < flat.data.length; i++) {
    let rem = i;
    let dst = 0;
    for (let d = 0; d < targetShape.length; d++) {
      const st = psfStrides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      dst += c * outStrides[d]!;
    }
    padded[dst] = flat.data[i]!;
  }

  // Circularly shift PSF center to origin: -floor(psfSize / 2) along each axis
  const shifts = paddedPsfShape.map((s) => -Math.floor(s / 2));
  const shifted = circShiftFlat(padded, targetShape, shifts);

  const otf = fftNDFlat(shifted, undefined, targetShape, false);

  // Suppress negligible imaginary rounding noise if PSF is effectively real-symmetric
  let maxRe = 0;
  let maxIm = 0;
  for (let i = 0; i < otf.real.length; i++) {
    const ar = Math.abs(otf.real[i]!);
    const ai = Math.abs(otf.imag[i]!);
    if (ar > maxRe) maxRe = ar;
    if (ai > maxIm) maxIm = ai;
  }
  const nOps = Math.log2(Math.max(2, total));
  if (maxIm <= maxRe * nOps * 10 * Number.EPSILON) {
    otf.imag.fill(0);
  }

  return {
    real: unflattenND(otf.real, targetShape),
    imag: unflattenND(otf.imag, targetShape),
  };
}

/**
 * Converts an optical transfer function (OTF) back to a spatial point-spread function (PSF)
 * (MATLAB `otf2psf` parity).
 *
 * Accepts either a `{ real, imag }` complex OTF object or a purely real nested array,
 * computes the N-D inverse DFT, circularly shifts origin `(0, 0, ...)` back to center
 * `floor(outSize / 2)`, and crops to `outSize`.
 *
 * @param otf - Complex OTF `{ real, imag }` or real nested numeric array
 * @param outSize - Optional cropped PSF shape (each dimension `<= otf` size)
 * @returns Real-valued PSF array of shape `outSize`
 */
export function otf2psf(otf: ComplexImage2D | Image2D, outSize?: readonly number[]): Image2D;
export function otf2psf(otf: ComplexNDImage | NDImage, outSize?: readonly number[]): NDImage;
export function otf2psf(otf: ComplexNDImage | NDImage, outSize?: readonly number[]): NDImage {
  let realFlat: { data: Float64Array; shape: number[] };
  let imagData: Float64Array | undefined;

  if (Array.isArray(otf)) {
    const f = flattenND('otf2psf', otf);
    realFlat = { data: f.data, shape: f.shape };
  } else if (otf !== null && typeof otf === 'object' && 'real' in otf && 'imag' in otf) {
    const fr = flattenND('otf2psf', otf.real);
    const fi = flattenND('otf2psf', otf.imag);
    if (fr.shape.length !== fi.shape.length || fr.shape.some((s, idx) => s !== fi.shape[idx])) {
      throw new RangeError('otf2psf: real and imag shapes must match');
    }
    realFlat = { data: fr.data, shape: fr.shape };
    imagData = fi.data;
  } else {
    throw new TypeError('otf2psf: expected a { real, imag } OTF object or numeric array');
  }

  const otfShape = realFlat.shape;
  const ndim = otfShape.length;
  if (realFlat.data.length === 0) {
    throw new RangeError('otf2psf: OTF must not be empty');
  }

  let targetShape: number[];
  if (outSize === undefined) {
    targetShape = [...otfShape];
  } else {
    if (!Array.isArray(outSize) || outSize.length !== ndim) {
      throw new RangeError(`otf2psf: outSize must have length ${ndim}`);
    }
    targetShape = new Array<number>(ndim);
    for (let d = 0; d < ndim; d++) {
      const s = outSize[d];
      const maxDim = otfShape[d]!;
      if (typeof s !== 'number' || !Number.isInteger(s) || s < 1 || s > maxDim) {
        throw new RangeError(`otf2psf: outSize[${d}] must be an integer in [1, ${maxDim}]`);
      }
      targetShape[d] = s;
    }
  }

  const spatial = fftNDFlat(realFlat.data, imagData, otfShape, true);
  const shifts = targetShape.map((s) => Math.floor(s / 2));
  const shifted = circShiftFlat(spatial.real, otfShape, shifts);

  // Crop top-left region of shape targetShape
  let outTotal = 1;
  for (const s of targetShape) outTotal *= s;
  const cropped = new Float64Array(outTotal);
  const inStrides = computeImgStrides(otfShape);
  const outStrides = computeImgStrides(targetShape);

  for (let i = 0; i < outTotal; i++) {
    let rem = i;
    let srcIdx = 0;
    for (let d = 0; d < ndim; d++) {
      const st = outStrides[d]!;
      const c = Math.floor(rem / st);
      rem -= c * st;
      srcIdx += c * inStrides[d]!;
    }
    cropped[i] = shifted[srcIdx]!;
  }

  return unflattenND(cropped, targetShape);
}

/**
 * Helper to compute flat 2-D OTF of a 2-D PSF padded to `rows x cols`.
 */
export function psf2otf2DFlat(
  psf: Image2D,
  rows: number,
  cols: number
): { real: Float64Array; imag: Float64Array } {
  const p = assert2DImage('psf2otf', psf);
  if (p.rows > rows || p.cols > cols) {
    throw new RangeError('psf2otf: PSF cannot be larger than target output size');
  }
  const padded = new Float64Array(rows * cols);
  for (let r = 0; r < p.rows; r++) {
    for (let c = 0; c < p.cols; c++) {
      padded[r * cols + c] = p.data[r * p.cols + c]!;
    }
  }
  const shifted = circShiftFlat(
    padded,
    [rows, cols],
    [-Math.floor(p.rows / 2), -Math.floor(p.cols / 2)]
  );
  return fft2Flat(shifted, undefined, rows, cols, false);
}

/** Re-exports `flatTo2D` convenience for FFT callers. */
export { flatTo2D };
