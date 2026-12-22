/**
 * 2-D Gabor filter bank construction and filtering
 * (MATLAB `gabor` and `imgaborfilt` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImgPositiveNumber,
  flatTo2D,
} from '../img-core/types.js';
import { imfilter } from '../img-spatial/nd-convolve.js';

/** Options for {@link gabor}. */
export interface GaborOptions {
  /** Ratio of semi-minor to semi-major Gaussian axis (`gamma > 0`, default `0.5`). */
  spatialAspectRatio?: number;
  /** Half-response spatial frequency bandwidth in octaves (`> 0`, default `1.0`). */
  spatialFrequencyBandwidth?: number;
}

/** 2-D Gabor filter descriptor returned by {@link gabor}. */
export interface GaborFilter {
  /** Wavelength of the sinusoidal carrier in pixels/cycle (`>= 2`). */
  readonly wavelength: number;
  /** Orientation angle in degrees. */
  readonly orientation: number;
  /** Spatial aspect ratio `gamma`. */
  readonly spatialAspectRatio: number;
  /** Spatial frequency bandwidth in octaves. */
  readonly spatialFrequencyBandwidth: number;
  /** Real (even-symmetric cosine) spatial impulse response kernel. */
  readonly spatialKernelReal: Image2D;
  /** Imaginary (odd-symmetric sine) spatial impulse response kernel. */
  readonly spatialKernelImag: Image2D;
}

/** Result returned by {@link imgaborfilt}. */
export interface ImgaborfiltResult {
  /** Gabor filter response magnitude `hypot(re, im)` at each pixel. */
  magnitude: Image2D;
  /** Gabor filter response phase `atan2(im, re)` in radians at each pixel. */
  phase: Image2D;
}

/** Builds a single 2-D Gabor filter object matching MATLAB `gabor(wavelength, orientation)`. */
function buildSingleGabor(
  wavelength: number,
  orientation: number,
  aspectRatio: number,
  bandwidth: number
): GaborFilter {
  const wl = assertImgPositiveNumber('gabor', 'wavelength', wavelength);
  if (wl < 2) {
    throw new RangeError('gabor: wavelength must be >= 2 pixels/cycle');
  }
  const orient = assertImageFiniteNumber('gabor', 'orientation', orientation);
  const gamma = assertImgPositiveNumber('gabor', 'spatialAspectRatio', aspectRatio);
  const bw = assertImgPositiveNumber('gabor', 'spatialFrequencyBandwidth', bandwidth);

  // MATLAB formula for sigmaX from bandwidth in octaves:
  // sigmaX = (wavelength / pi) * sqrt(ln(2)/2) * (2^bw + 1) / (2^bw - 1)
  const pow2bw = Math.pow(2, bw);
  const sigmaX = (wl / Math.PI) * Math.sqrt(Math.LN2 / 2) * ((pow2bw + 1) / (pow2bw - 1));
  const sigmaY = sigmaX / gamma;

  const theta = (orient * Math.PI) / 180;
  const cosT = Math.cos(theta);
  const sinT = Math.sin(theta);

  // Kernel half-extents cover 3.5 standard deviations of the rotated envelope
  const rx = Math.max(1, Math.ceil(3.5 * Math.hypot(sigmaX * cosT, sigmaY * sinT)));
  const ry = Math.max(1, Math.ceil(3.5 * Math.hypot(sigmaX * sinT, sigmaY * cosT)));
  const rows = 2 * ry + 1;
  const cols = 2 * rx + 1;

  const reBuf = new Float64Array(rows * cols);
  const imBuf = new Float64Array(rows * cols);
  const invTwoSx2 = 1 / (2 * sigmaX * sigmaX);
  const invTwoSy2 = 1 / (2 * sigmaY * sigmaY);
  const twoPiOverWl = (2 * Math.PI) / wl;
  const norm = 1 / (2 * Math.PI * sigmaX * sigmaY);

  for (let r = 0; r < rows; r++) {
    const y = r - ry;
    for (let c = 0; c < cols; c++) {
      const x = c - rx;
      // Rotate coordinates into filter frame (MATLAB convention: theta CCW from +x, +y downward)
      const xr = x * cosT - y * sinT;
      const yr = x * sinT + y * cosT;
      const env = norm * Math.exp(-(xr * xr * invTwoSx2 + yr * yr * invTwoSy2));
      const phase = twoPiOverWl * xr;
      const idx = r * cols + c;
      reBuf[idx] = env * Math.cos(phase);
      imBuf[idx] = env * Math.sin(phase);
    }
  }

  return {
    wavelength: wl,
    orientation: orient,
    spatialAspectRatio: gamma,
    spatialFrequencyBandwidth: bw,
    spatialKernelReal: flatTo2D(reBuf, rows, cols),
    spatialKernelImag: flatTo2D(imBuf, rows, cols),
  };
}

/**
 * Constructs a 2-D Gabor filter or an array of Gabor filters forming a filter bank
 * (MATLAB `gabor` parity).
 *
 * When scalar `wavelength` and `orientation` are passed, returns a single {@link GaborFilter}.
 * When either argument is an array, returns the Cartesian product array of filters.
 *
 * @param wavelength - Wavelength(s) in pixels/cycle (`>= 2`)
 * @param orientation - Orientation angle(s) in degrees
 * @param options - Optional `spatialAspectRatio` (default `0.5`) and `spatialFrequencyBandwidth` (default `1.0`)
 * @returns Single `GaborFilter` or array of `GaborFilter` descriptors
 */
export function gabor(wavelength: number, orientation: number, options?: GaborOptions): GaborFilter;
export function gabor(
  wavelength: number | readonly number[],
  orientation: number | readonly number[],
  options?: GaborOptions
): GaborFilter | GaborFilter[];
export function gabor(
  wavelength: number | readonly number[],
  orientation: number | readonly number[],
  options: GaborOptions = {}
): GaborFilter | GaborFilter[] {
  const gamma = options.spatialAspectRatio ?? 0.5;
  const bw = options.spatialFrequencyBandwidth ?? 1.0;

  const isMulti = Array.isArray(wavelength) || Array.isArray(orientation);
  if (!isMulti) {
    return buildSingleGabor(wavelength as number, orientation as number, gamma, bw);
  }

  const wls = Array.isArray(wavelength) ? wavelength : [wavelength];
  const ors = Array.isArray(orientation) ? orientation : [orientation];
  if (wls.length === 0 || ors.length === 0) {
    throw new RangeError('gabor: wavelength and orientation arrays must not be empty');
  }
  const bank: GaborFilter[] = [];
  for (const wl of wls) {
    for (const ori of ors) {
      bank.push(buildSingleGabor(wl, ori, gamma, bw));
    }
  }
  return bank;
}

/** Checks if an object is a `GaborFilter` descriptor. */
function isGaborFilter(v: unknown): v is GaborFilter {
  return (
    v !== null && typeof v === 'object' && 'spatialKernelReal' in v && 'spatialKernelImag' in v
  );
}

/**
 * Applies a 2-D Gabor filter (or `(wavelength, orientation)` specification) to a
 * 2-D grayscale image, returning the response magnitude and phase
 * (MATLAB `imgaborfilt` parity).
 *
 * @param image - 2-D grayscale image
 * @param filterOrWavelength - A `GaborFilter` from {@link gabor} or scalar wavelength (`>= 2`)
 * @param orientation - Orientation in degrees (required when passing scalar wavelength)
 * @param options - Optional Gabor parameters when passing `(wavelength, orientation)`
 * @returns `{ magnitude, phase }` 2-D response arrays
 */
export function imgaborfilt(
  image: Image2D,
  filterOrWavelength: GaborFilter | number,
  orientation?: number,
  options?: GaborOptions
): ImgaborfiltResult {
  const { rows, cols } = assert2DImage('imgaborfilt', image);
  let filt: GaborFilter;
  if (isGaborFilter(filterOrWavelength)) {
    filt = filterOrWavelength;
  } else if (typeof filterOrWavelength === 'number') {
    if (typeof orientation !== 'number') {
      throw new TypeError('imgaborfilt: orientation (degrees) is required when passing wavelength');
    }
    filt = gabor(filterOrWavelength, orientation, options);
  } else {
    throw new TypeError('imgaborfilt: expected a GaborFilter or numeric wavelength');
  }

  const reResp = assert2DImage(
    'imgaborfilt',
    imfilter(image, filt.spatialKernelReal, { padding: 'replicate', method: 'conv' })
  );
  const imResp = assert2DImage(
    'imgaborfilt',
    imfilter(image, filt.spatialKernelImag, { padding: 'replicate', method: 'conv' })
  );

  const n = rows * cols;
  const mag = new Float64Array(n);
  const phase = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const r = reResp.data[i]!;
    const im = imResp.data[i]!;
    mag[i] = Math.hypot(r, im);
    phase[i] = Math.atan2(im, r);
  }
  return {
    magnitude: flatTo2D(mag, rows, cols),
    phase: flatTo2D(phase, rows, cols),
  };
}
