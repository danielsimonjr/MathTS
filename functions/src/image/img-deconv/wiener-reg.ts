/**
 * Frequency-domain image deconvolution:
 * MATLAB `deconvwnr` (Wiener filter) and `deconvreg` (regularized constrained least squares).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  flatTo2D,
} from '../img-core/types.js';
import { fft2Flat, psf2otf2DFlat } from '../img-core/fft-nd.js';

/** Options for {@link deconvreg}. */
export interface DeconvregOptions {
  /** Target additive noise power `NP = sum(|H * F - G|^2)` (`>= 0`, default `0`). */
  noisePower?: number;
  /** Search interval `[minLagra, maxLagra]` for the Lagrange multiplier (default `[1e-9, 1e9]`). */
  lrRange?: readonly [number, number];
  /** Regularization operator kernel (default 2-D discrete Laplacian). */
  regOp?: Image2D;
}

/** Result returned by {@link deconvreg}. */
export interface DeconvregResult {
  /** Restored 2-D image. */
  image: Image2D;
  /** Selected Lagrange regularization parameter. */
  lagra: number;
}

const DEFAULT_LAPLACIAN_REG: Image2D = [
  [0, -1, 0],
  [-1, 4, -1],
  [0, -1, 0],
];

/**
 * Deconvolves a 2-D blurred image using the Wiener filter in the frequency domain
 * (MATLAB `deconvwnr` parity).
 *
 * Computes `F_hat = (conj(H) / (|H|^2 + NSR)) * G`, where `H = psf2otf(psf, size(image))`
 * and `G = fft2(image)`. Accepts either a scalar noise-to-signal power ratio `nsr`
 * (default `0`, pure inverse filter) or a 2-D NSR spectrum array matching `image`.
 *
 * @param image - 2-D blurred grayscale image
 * @param psf - 2-D point-spread function
 * @param nsr - Scalar non-negative noise-to-signal power ratio (default `0`) or 2-D spectrum
 * @returns Restored 2-D image
 */
export function deconvwnr(image: Image2D, psf: Image2D, nsr: number | Image2D = 0): Image2D {
  const img = assert2DImage('deconvwnr', image);
  const p = assert2DImage('deconvwnr', psf);
  if (p.rows > img.rows || p.cols > img.cols) {
    throw new RangeError('deconvwnr: PSF size must not exceed image size');
  }

  let nsrScalar = 0;
  let nsrGrid: Float64Array | undefined;
  if (typeof nsr === 'number') {
    nsrScalar = assertImageFiniteNumber('deconvwnr', 'nsr', nsr);
    if (nsrScalar < 0) {
      throw new RangeError('deconvwnr: nsr must be non-negative');
    }
  } else {
    const ng = assert2DImage('deconvwnr', nsr);
    if (ng.rows !== img.rows || ng.cols !== img.cols) {
      throw new RangeError('deconvwnr: 2-D nsr array must match image dimensions');
    }
    nsrGrid = ng.data;
  }

  const { rows, cols } = img;
  const n = rows * cols;
  const H = psf2otf2DFlat(psf, rows, cols);
  const G = fft2Flat(img.data, undefined, rows, cols, false);

  const outRe = new Float64Array(n);
  const outIm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const hr = H.real[i]!;
    const hi = H.imag[i]!;
    const h2 = hr * hr + hi * hi;
    const reg = nsrGrid ? nsrGrid[i]! : nsrScalar;
    const denom = h2 + reg;
    if (denom === 0) {
      outRe[i] = 0;
      outIm[i] = 0;
      continue;
    }
    // conj(H) * G = (hr - i*hi)*(gr + i*gi) = (hr*gr + hi*gi) + i*(hr*gi - hi*gr)
    const gr = G.real[i]!;
    const gi = G.imag[i]!;
    outRe[i] = (hr * gr + hi * gi) / denom;
    outIm[i] = (hr * gi - hi * gr) / denom;
  }

  const restored = fft2Flat(outRe, outIm, rows, cols, true).real;
  return flatTo2D(restored, rows, cols);
}

/**
 * Deconvolves a 2-D blurred image using constrained least-squares (Tikhonov)
 * regularization in the frequency domain (MATLAB `deconvreg` parity).
 *
 * Solves `min ||H * F - G||^2 + lagra * ||L * F||^2` where `L` is the regularization
 * operator (default 2-D discrete Laplacian). When `noisePower > 0` and `lrRange` is an
 * interval `[lo, hi]`, uses monotonic log-space bisection to find `lagra` such that the
 * spatial residual power `(1/N) * sum(|H*F - G|^2)` matches `noisePower`.
 *
 * @param image - 2-D blurred grayscale image
 * @param psf - 2-D point-spread function
 * @param options - Optional `noisePower`, `lrRange`, and `regOp`
 * @returns `{ image, lagra }` restored image and selected Lagrange multiplier
 */
export function deconvreg(
  image: Image2D,
  psf: Image2D,
  options: DeconvregOptions = {}
): DeconvregResult {
  const img = assert2DImage('deconvreg', image);
  const p = assert2DImage('deconvreg', psf);
  if (p.rows > img.rows || p.cols > img.cols) {
    throw new RangeError('deconvreg: PSF size must not exceed image size');
  }
  const noisePower = assertImageFiniteNumber('deconvreg', 'noisePower', options.noisePower ?? 0);
  if (noisePower < 0) {
    throw new RangeError('deconvreg: noisePower must be non-negative');
  }
  const regOp = options.regOp ?? DEFAULT_LAPLACIAN_REG;
  const regImg = assert2DImage('deconvreg', regOp);
  if (regImg.rows > img.rows || regImg.cols > img.cols) {
    throw new RangeError('deconvreg: regOp size must not exceed image size');
  }

  const lrRange = options.lrRange ?? [1e-9, 1e9];
  if (!Array.isArray(lrRange) || lrRange.length !== 2) {
    throw new TypeError('deconvreg: lrRange must be a [min, max] pair');
  }
  const lrMin = assertImageFiniteNumber('deconvreg', 'lrRange[0]', lrRange[0]);
  const lrMax = assertImageFiniteNumber('deconvreg', 'lrRange[1]', lrRange[1]);
  if (lrMin < 0 || lrMax < lrMin) {
    throw new RangeError('deconvreg: lrRange must satisfy 0 <= min <= max');
  }

  const { rows, cols } = img;
  const n = rows * cols;
  const H = psf2otf2DFlat(psf, rows, cols);
  const L = psf2otf2DFlat(regOp, rows, cols);
  const G = fft2Flat(img.data, undefined, rows, cols, false);

  const H2 = new Float64Array(n);
  const L2 = new Float64Array(n);
  const G2 = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    H2[i] = H.real[i]! * H.real[i]! + H.imag[i]! * H.imag[i]!;
    L2[i] = L.real[i]! * L.real[i]! + L.imag[i]! * L.imag[i]!;
    G2[i] = G.real[i]! * G.real[i]! + G.imag[i]! * G.imag[i]!;
  }

  // Residual power as a monotonically non-decreasing function of lagra:
  // R(lagra) = (1/N) * sum |G * (lagra*L2 / (H2 + lagra*L2))|^2
  const residualPower = (lagra: number): number => {
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const num = lagra * L2[i]!;
      const den = H2[i]! + num;
      const frac = den > 0 ? num / den : 0;
      sum += frac * frac * G2[i]!;
    }
    return sum / n;
  };

  let lagra: number;
  if (lrMin === lrMax) {
    lagra = lrMin;
  } else if (noisePower === 0) {
    lagra = lrMin;
  } else {
    const rLow = residualPower(lrMin);
    const rHigh = residualPower(lrMax);
    if (noisePower <= rLow) {
      lagra = lrMin;
    } else if (noisePower >= rHigh) {
      lagra = lrMax;
    } else {
      // Log-space bisection (60 iterations achieves ~1e-18 relative precision)
      let lo = Math.log(Math.max(lrMin, 1e-15));
      let hi = Math.log(Math.max(lrMax, 1e-15));
      for (let it = 0; it < 60; it++) {
        const mid = 0.5 * (lo + hi);
        if (residualPower(Math.exp(mid)) < noisePower) {
          lo = mid;
        } else {
          hi = mid;
        }
      }
      lagra = Math.exp(0.5 * (lo + hi));
    }
  }

  const outRe = new Float64Array(n);
  const outIm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const denom = H2[i]! + lagra * L2[i]!;
    if (denom === 0) {
      outRe[i] = 0;
      outIm[i] = 0;
      continue;
    }
    const hr = H.real[i]!;
    const hi = H.imag[i]!;
    const gr = G.real[i]!;
    const gi = G.imag[i]!;
    outRe[i] = (hr * gr + hi * gi) / denom;
    outIm[i] = (hr * gi - hi * gr) / denom;
  }

  const restored = fft2Flat(outRe, outIm, rows, cols, true).real;
  return { image: flatTo2D(restored, rows, cols), lagra };
}
