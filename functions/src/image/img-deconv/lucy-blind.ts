/**
 * Iterative maximum-likelihood Richardson–Lucy and blind deconvolution
 * (MATLAB `deconvlucy` and `deconvblind` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImageFiniteNumber,
  assertImagePositiveInt,
  flatTo2D,
} from '../img-core/types.js';
import { circShiftFlat, fft2Flat, psf2otf2DFlat } from '../img-core/fft-nd.js';

/** Options for {@link deconvlucy} and {@link deconvblind}. */
export interface DeconvLucyOptions {
  /** Number of Richardson–Lucy iterations (`>= 1`, default `10`). */
  numit?: number;
  /** Additive noise damping threshold (`>= 0`, default `0`). */
  dampar?: number;
  /** Optional per-pixel weight mask matching `image` (default all ones). */
  weight?: Image2D;
}

/** Result returned by {@link deconvblind}. */
export interface DeconvblindResult {
  /** Restored 2-D image. */
  image: Image2D;
  /** Estimated 2-D point-spread function (normalized to unit sum). */
  psf: Image2D;
}

/** Circular convolution `ifft2(fft2(a) * OTF)` (or correlation when `conjOtf = true`). */
function freqApply2D(
  a: Float64Array,
  otfRe: Float64Array,
  otfIm: Float64Array,
  rows: number,
  cols: number,
  conjOtf: boolean
): Float64Array {
  const A = fft2Flat(a, undefined, rows, cols, false);
  const n = rows * cols;
  const prodRe = new Float64Array(n);
  const prodIm = new Float64Array(n);
  const sign = conjOtf ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const ar = A.real[i]!;
    const ai = A.imag[i]!;
    const hr = otfRe[i]!;
    const hi = sign * otfIm[i]!;
    prodRe[i] = ar * hr - ai * hi;
    prodIm[i] = ar * hi + ai * hr;
  }
  return fft2Flat(prodRe, prodIm, rows, cols, true).real;
}

/**
 * Deconvolves a 2-D image using the accelerated Richardson–Lucy algorithm
 * with Biggs–Andrews vector extrapolation (MATLAB `deconvlucy` parity).
 *
 * @param image - 2-D blurred non-negative grayscale image
 * @param psf - 2-D point-spread function
 * @param options - Optional `numit` (default `10`), `dampar` (default `0`), and `weight` mask
 * @returns Restored 2-D image
 */
export function deconvlucy(image: Image2D, psf: Image2D, options: DeconvLucyOptions = {}): Image2D {
  const img = assert2DImage('deconvlucy', image);
  const p = assert2DImage('deconvlucy', psf);
  if (p.rows > img.rows || p.cols > img.cols) {
    throw new RangeError('deconvlucy: PSF size must not exceed image size');
  }
  const numit = assertImagePositiveInt('deconvlucy', 'numit', options.numit ?? 10);
  const dampar = assertImageFiniteNumber('deconvlucy', 'dampar', options.dampar ?? 0);
  if (dampar < 0) {
    throw new RangeError('deconvlucy: dampar must be non-negative');
  }

  const { rows, cols } = img;
  const n = rows * cols;
  let weightData: Float64Array;
  if (options.weight !== undefined) {
    const w = assert2DImage('deconvlucy', options.weight);
    if (w.rows !== rows || w.cols !== cols) {
      throw new RangeError('deconvlucy: weight mask must match image dimensions');
    }
    weightData = w.data;
  } else {
    weightData = new Float64Array(n);
    weightData.fill(1);
  }

  const H = psf2otf2DFlat(psf, rows, cols);
  // Sensitivity scale = corr(PSF, W)
  const scale = freqApply2D(weightData, H.real, H.imag, rows, cols, true);
  const eps = 1e-12;

  let J = new Float64Array(img.data);
  for (let i = 0; i < n; i++) {
    if (J[i]! < 0) J[i] = 0;
  }
  let JPrev = new Float64Array(J);
  const gPrev = new Float64Array(n);
  const gCurr = new Float64Array(n);
  const Y = new Float64Array(n);
  const ratio = new Float64Array(n);
  const dampar2 = 0.5 * dampar * dampar;

  for (let iter = 0; iter < numit; iter++) {
    // Biggs–Andrews acceleration factor lambda
    let lambda = 0;
    if (iter >= 2) {
      let num = 0;
      let den = 0;
      for (let i = 0; i < n; i++) {
        num += gCurr[i]! * gPrev[i]!;
        den += gPrev[i]! * gPrev[i]!;
      }
      if (den > 1e-30) {
        lambda = Math.max(0, Math.min(1, num / den));
      }
    }

    for (let i = 0; i < n; i++) {
      const y = J[i]! + lambda * (J[i]! - JPrev[i]!);
      Y[i] = y > 0 ? y : 0;
    }

    const reblurred = freqApply2D(Y, H.real, H.imag, rows, cols, false);
    for (let i = 0; i < n; i++) {
      const rb = Math.max(reblurred[i]!, eps);
      const obs = Math.max(img.data[i]!, 0);
      if (dampar2 > 0 && obs > eps) {
        const t = Math.min(1, (obs * Math.log(obs / rb) + rb - obs) / dampar2);
        const u = Math.pow(t, 9) * (10 - 9 * t);
        ratio[i] = weightData[i]! * (1 + (u * (obs - rb)) / rb);
      } else {
        ratio[i] = (weightData[i]! * obs) / rb;
      }
    }

    const corr = freqApply2D(ratio, H.real, H.imag, rows, cols, true);
    const JNext = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const sc = Math.max(scale[i]!, eps);
      const nextVal = (Y[i]! * corr[i]!) / sc;
      JNext[i] = nextVal > 0 ? nextVal : 0;
    }

    gPrev.set(gCurr);
    for (let i = 0; i < n; i++) {
      gCurr[i] = JNext[i]! - Y[i]!;
    }
    JPrev = J;
    J = JNext;
  }

  return flatTo2D(J, rows, cols);
}

/**
 * Performs blind maximum-likelihood Richardson–Lucy deconvolution, jointly
 * restoring both the image and the unknown PSF (MATLAB `deconvblind` parity).
 *
 * Alternates Richardson–Lucy image updates and PSF updates (cropped to `initPsf`
 * size, clamped non-negative, and normalized to unit sum).
 *
 * @param image - 2-D blurred non-negative grayscale image
 * @param initPsf - Initial guess for the 2-D point-spread function
 * @param options - Optional `numit` (default `10`), `dampar` (default `0`), and `weight` mask
 * @returns `{ image, psf }` restored image and estimated normalized PSF
 */
export function deconvblind(
  image: Image2D,
  initPsf: Image2D,
  options: DeconvLucyOptions = {}
): DeconvblindResult {
  const img = assert2DImage('deconvblind', image);
  const pInit = assert2DImage('deconvblind', initPsf);
  if (pInit.rows > img.rows || pInit.cols > img.cols) {
    throw new RangeError('deconvblind: initPsf size must not exceed image size');
  }
  const numit = assertImagePositiveInt('deconvblind', 'numit', options.numit ?? 10);
  const dampar = assertImageFiniteNumber('deconvblind', 'dampar', options.dampar ?? 0);
  if (dampar < 0) {
    throw new RangeError('deconvblind: dampar must be non-negative');
  }

  const { rows, cols } = img;
  const n = rows * cols;
  const pr = pInit.rows;
  const pc = pInit.cols;

  let weightData: Float64Array;
  if (options.weight !== undefined) {
    const w = assert2DImage('deconvblind', options.weight);
    if (w.rows !== rows || w.cols !== cols) {
      throw new RangeError('deconvblind: weight mask must match image dimensions');
    }
    weightData = w.data;
  } else {
    weightData = new Float64Array(n);
    weightData.fill(1);
  }

  // Initialize non-negative image and unit-sum PSF
  const J = new Float64Array(n);
  for (let i = 0; i < n; i++) J[i] = Math.max(0, img.data[i]!);

  const P = new Float64Array(pr * pc);
  let pSum = 0;
  for (let i = 0; i < P.length; i++) {
    const v = Math.max(0, pInit.data[i]!);
    P[i] = v;
    pSum += v;
  }
  if (pSum > 0) {
    for (let i = 0; i < P.length; i++) P[i] = P[i]! / pSum;
  } else {
    P.fill(1 / P.length);
  }

  const eps = 1e-12;
  const ratio = new Float64Array(n);
  const shiftBack = [Math.floor(pr / 2), Math.floor(pc / 2)];
  const shiftFwd = [-Math.floor(pr / 2), -Math.floor(pc / 2)];

  const psfToOtf = (psfBuf: Float64Array): { real: Float64Array; imag: Float64Array } => {
    const padded = new Float64Array(n);
    for (let r = 0; r < pr; r++) {
      for (let c = 0; c < pc; c++) {
        padded[r * cols + c] = psfBuf[r * pc + c]!;
      }
    }
    const shifted = circShiftFlat(padded, [rows, cols], shiftFwd);
    return fft2Flat(shifted, undefined, rows, cols, false);
  };

  const dampar2 = 0.5 * dampar * dampar;
  const computeRatio = (reblurred: Float64Array): void => {
    for (let i = 0; i < n; i++) {
      const rb = Math.max(reblurred[i]!, eps);
      const obs = Math.max(0, img.data[i]!);
      if (dampar2 > 0 && obs > eps) {
        const t = Math.min(1, (obs * Math.log(obs / rb) + rb - obs) / dampar2);
        const u = Math.pow(t, 9) * (10 - 9 * t);
        ratio[i] = weightData[i]! * (1 + (u * (obs - rb)) / rb);
      } else {
        ratio[i] = (weightData[i]! * obs) / rb;
      }
    }
  };

  const JNext = new Float64Array(n);
  for (let iter = 0; iter < numit; iter++) {
    // Simultaneous ML-EM update of J and P from current (J, P)
    const H = psfToOtf(P);
    const JFft = fft2Flat(J, undefined, rows, cols, false);
    const reblurred = freqApply2D(J, H.real, H.imag, rows, cols, false);
    computeRatio(reblurred);

    const scaleJ = freqApply2D(weightData, H.real, H.imag, rows, cols, true);
    const corrJ = freqApply2D(ratio, H.real, H.imag, rows, cols, true);
    for (let i = 0; i < n; i++) {
      JNext[i] = Math.max(0, (J[i]! * corrJ[i]!) / Math.max(scaleJ[i]!, eps));
    }

    const scalePFull = freqApply2D(weightData, JFft.real, JFft.imag, rows, cols, true);
    const corrPFull = freqApply2D(ratio, JFft.real, JFft.imag, rows, cols, true);
    const corrPShifted = circShiftFlat(corrPFull, [rows, cols], shiftBack);
    const scalePShifted = circShiftFlat(scalePFull, [rows, cols], shiftBack);

    let sumP = 0;
    for (let r = 0; r < pr; r++) {
      for (let c = 0; c < pc; c++) {
        const pIdx = r * pc + c;
        const fullIdx = r * cols + c;
        const nextP = Math.max(
          0,
          (P[pIdx]! * corrPShifted[fullIdx]!) / Math.max(scalePShifted[fullIdx]!, eps)
        );
        P[pIdx] = nextP;
        sumP += nextP;
      }
    }
    if (sumP > 0) {
      for (let i = 0; i < P.length; i++) P[i] = P[i]! / sumP;
    }
    J.set(JNext);
  }

  return {
    image: flatTo2D(J, rows, cols),
    psf: flatTo2D(P, pr, pc),
  };
}
