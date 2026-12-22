/**
 * Edge tapering to reduce ringing artifacts prior to Fourier deconvolution
 * (MATLAB `edgetaper` parity).
 *
 * @packageDocumentation
 */

import { type Image2D, assert2DImage, flatTo2D } from '../img-core/types.js';
import { fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { fft2Flat, psf2otf2DFlat } from '../img-core/fft-nd.js';

/**
 * Computes the 1-D autocorrelation weighting vector `beta` of length `outLen`
 * from a 1-D PSF projection `proj` (MATLAB `edgetaper` exact formulation).
 */
function edgeTaperWeight1D(proj: Float64Array, outLen: number): Float64Array {
  const n = outLen;
  const padded = new Float64Array(n);
  const pLen = proj.length;
  // Circularly place projection centered at index 0 for autocorrelation via |FFT|^2
  const half = Math.floor(pLen / 2);
  for (let i = 0; i < pLen; i++) {
    const idx = (((i - half) % n) + n) % n;
    padded[idx] = padded[idx]! + proj[i]!;
  }
  const spec = fftExactFloat64(padded, undefined, false);
  const pow = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    pow[i] = spec.real[i]! * spec.real[i]! + spec.imag[i]! * spec.imag[i]!;
  }
  const ac = fftExactFloat64(pow, undefined, true).real;

  // Normalize autocorrelation so max === 1, shift so peak is at boundary (index 0), then beta = 1 - ac
  let maxVal = 0;
  for (let i = 0; i < n; i++) {
    if (ac[i]! > maxVal) maxVal = ac[i]!;
  }
  const beta = new Float64Array(n);
  if (maxVal <= 0) {
    beta.fill(1);
    return beta;
  }
  // MATLAB computes autocorrelation of length (n - 1) and appends ac[0] at the end,
  // giving symmetric tapering with 0 at both edges (0 and n - 1) and 1 in the interior.
  for (let i = 0; i < n; i++) {
    const distEdge = Math.min(i, n - 1 - i);
    const v = ac[distEdge]! / maxVal;
    beta[i] = Math.max(0, Math.min(1, 1 - v));
  }
  return beta;
}

/**
 * Blurs the edges of a 2-D image using `psf` to suppress boundary ringing artifacts
 * before Fourier-domain deconvolution (MATLAB `edgetaper` parity).
 *
 * Computes the separable autocorrelation weighting `alpha` of the PSF's 1-D projections,
 * blurs `image` circularly with `psf`, and blends `J = alpha * I + (1 - alpha) * blurredI`.
 *
 * @param image - 2-D grayscale image (`M x N`)
 * @param psf - 2-D point-spread function (must be smaller than `image` along each axis)
 * @returns Edge-tapered 2-D image
 */
export function edgetaper(image: Image2D, psf: Image2D): Image2D {
  const img = assert2DImage('edgetaper', image);
  const p = assert2DImage('edgetaper', psf);
  if (p.rows > img.rows || p.cols > img.cols) {
    throw new RangeError('edgetaper: PSF size must not exceed image size');
  }

  // Normalize PSF to unit sum if nonzero
  let psfSum = 0;
  for (let i = 0; i < p.data.length; i++) psfSum += p.data[i]!;
  const psfNorm: Image2D =
    psfSum !== 0
      ? flatTo2D(
          Float64Array.from(p.data, (v) => v / psfSum),
          p.rows,
          p.cols
        )
      : psf;

  // Compute 1-D marginal projections along rows and columns
  const rowProj = new Float64Array(p.rows);
  const colProj = new Float64Array(p.cols);
  for (let r = 0; r < p.rows; r++) {
    for (let c = 0; c < p.cols; c++) {
      const v = psfNorm[r]![c]!;
      rowProj[r] = rowProj[r]! + v;
      colProj[c] = colProj[c]! + v;
    }
  }

  const betaY = edgeTaperWeight1D(rowProj, img.rows);
  const betaX = edgeTaperWeight1D(colProj, img.cols);

  // Circular convolution I * PSF in frequency domain
  const otf = psf2otf2DFlat(psfNorm, img.rows, img.cols);
  const imgFft = fft2Flat(img.data, undefined, img.rows, img.cols, false);
  const n = img.rows * img.cols;
  const prodRe = new Float64Array(n);
  const prodIm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    prodRe[i] = imgFft.real[i]! * otf.real[i]! - imgFft.imag[i]! * otf.imag[i]!;
    prodIm[i] = imgFft.real[i]! * otf.imag[i]! + imgFft.imag[i]! * otf.real[i]!;
  }
  const blurred = fft2Flat(prodRe, prodIm, img.rows, img.cols, true).real;

  // Blend alpha * I + (1 - alpha) * blurred
  const out = new Float64Array(n);
  for (let r = 0; r < img.rows; r++) {
    const by = betaY[r]!;
    const base = r * img.cols;
    for (let c = 0; c < img.cols; c++) {
      const alpha = by * betaX[c]!;
      const idx = base + c;
      out[idx] = alpha * img.data[idx]! + (1 - alpha) * blurred[idx]!;
    }
  }
  return flatTo2D(out, img.rows, img.cols);
}
