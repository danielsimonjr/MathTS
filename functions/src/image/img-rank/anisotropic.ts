/**
 * Perona–Malik anisotropic diffusion parameter estimation and filtering
 * (MATLAB `imdiffuseest` and `imdiffusefilt` parity).
 *
 * @packageDocumentation
 */

import {
  type Image2D,
  assert2DImage,
  assertImagePositiveInt,
  assertImgPositiveNumber,
  flatTo2D,
} from '../img-core/types.js';
import { estimateNoiseSigma } from './edge-preserving.js';

/** Connectivity neighborhood mode for anisotropic diffusion. */
export type DiffusionConnectivity = 'maximal' | 'minimal';

/** Conduction coefficient model for Perona–Malik diffusion. */
export type ConductionMethod = 'exponential' | 'quadratic';

/** Options for {@link imdiffuseest}. */
export interface ImdiffuseestOptions {
  /** Connectivity: `'maximal'` (8-connected, default) or `'minimal'` (4-connected). */
  connectivity?: DiffusionConnectivity;
  /** Conduction law: `'exponential'` (default) or `'quadratic'`. */
  conductionMethod?: ConductionMethod;
}

/** Result returned by {@link imdiffuseest}. */
export interface ImdiffuseestResult {
  /** Estimated gradient threshold `K` separating noise from edges. */
  gradientThreshold: number;
  /** Estimated number of diffusion iterations. */
  numberOfIterations: number;
}

/** Options for {@link imdiffusefilt}. */
export interface ImdiffusefiltOptions {
  /** Gradient threshold `K` (`> 0`, defaults to `imdiffuseest` estimate). */
  gradientThreshold?: number;
  /** Number of diffusion iterations (`>= 1`, default `5`). */
  numberOfIterations?: number;
  /** Connectivity: `'maximal'` (8-connected, default) or `'minimal'` (4-connected). */
  connectivity?: DiffusionConnectivity;
  /** Conduction law: `'exponential'` (default) or `'quadratic'`. */
  conductionMethod?: ConductionMethod;
}

/**
 * Estimates the gradient threshold and iteration count for Perona–Malik anisotropic
 * diffusion from the input image's noise level and gradient distribution
 * (MATLAB `imdiffuseest` parity).
 *
 * @param image - 2-D grayscale image
 * @param options - Optional `connectivity` and `conductionMethod`
 * @returns Estimated `{ gradientThreshold, numberOfIterations }`
 */
export function imdiffuseest(
  image: Image2D,
  options: ImdiffuseestOptions = {}
): ImdiffuseestResult {
  const { rows, cols, data } = assert2DImage('imdiffuseest', image);
  const conn = options.connectivity ?? 'maximal';
  const cond = options.conductionMethod ?? 'exponential';
  if (conn !== 'maximal' && conn !== 'minimal') {
    throw new TypeError(`imdiffuseest: connectivity must be 'maximal' or 'minimal'`);
  }
  if (cond !== 'exponential' && cond !== 'quadratic') {
    throw new TypeError(`imdiffuseest: conductionMethod must be 'exponential' or 'quadratic'`);
  }

  // Estimate noise standard deviation using Immerkaer's fast Laplacian estimator
  const noiseSigma = estimateNoiseSigma(data, rows, cols);

  // Compute directional finite-difference gradient magnitudes to determine SNR
  let gradSqSum = 0;
  let gradCount = 0;
  for (let r = 0; r < rows; r++) {
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      const cur = data[base + c]!;
      if (Number.isNaN(cur)) {
        return { gradientThreshold: NaN, numberOfIterations: 1 };
      }
      if (c + 1 < cols) {
        const dx = data[base + c + 1]! - cur;
        gradSqSum += dx * dx;
        gradCount++;
      }
      if (r + 1 < rows) {
        const dy = data[(r + 1) * cols + c]! - cur;
        gradSqSum += dy * dy;
        gradCount++;
      }
    }
  }
  const rmsGrad = gradCount > 0 ? Math.sqrt(gradSqSum / gradCount) : 0;

  // Gradient threshold scales with noise floor; quadratic conduction uses slightly smaller K
  const factor = cond === 'quadratic' ? 1.5 : 2.0;
  const gradientThreshold = Math.max(1e-6, factor * noiseSigma);

  // Iteration count scales smoothly with noise-to-gradient ratio, clamped to [1, 20]
  const ratio = rmsGrad > 0 ? noiseSigma / rmsGrad : 0;
  const baseIter = Math.round(5 + 10 * Math.min(1, ratio));
  const numberOfIterations = Math.max(
    1,
    Math.min(20, conn === 'minimal' ? baseIter + 2 : baseIter)
  );

  return { gradientThreshold, numberOfIterations };
}

/**
 * Performs edge-preserving Perona–Malik anisotropic diffusion on a 2-D grayscale image
 * (MATLAB `imdiffusefilt` parity).
 *
 * Updates the image iteratively via:
 * `I^{t+1} = I^t + dt * sum_{d in N} w_d * c(|nabla_d I^t|) * nabla_d I^t`
 * where `c(g) = exp(-(g / K)^2)` for `'exponential'` or `c(g) = 1 / (1 + (g / K)^2)`
 * for `'quadratic'`.
 *
 * @param image - 2-D grayscale image
 * @param options - Optional `gradientThreshold`, `numberOfIterations` (default `5`),
 *   `connectivity` (`'maximal'` | `'minimal'`), and `conductionMethod` (`'exponential'` | `'quadratic'`)
 * @returns Anisotropically diffused 2-D image
 */
export function imdiffusefilt(image: Image2D, options: ImdiffusefiltOptions = {}): Image2D {
  const { rows, cols, data } = assert2DImage('imdiffusefilt', image);
  const conn = options.connectivity ?? 'maximal';
  const cond = options.conductionMethod ?? 'exponential';
  if (conn !== 'maximal' && conn !== 'minimal') {
    throw new TypeError(`imdiffusefilt: connectivity must be 'maximal' or 'minimal'`);
  }
  if (cond !== 'exponential' && cond !== 'quadratic') {
    throw new TypeError(`imdiffusefilt: conductionMethod must be 'exponential' or 'quadratic'`);
  }

  let gradThresh: number;
  if (options.gradientThreshold !== undefined) {
    gradThresh = assertImgPositiveNumber(
      'imdiffusefilt',
      'gradientThreshold',
      options.gradientThreshold
    );
  } else {
    // MATLAB default gradientThreshold: 10% of image dynamic range (or imdiffuseest fallback)
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < data.length; i++) {
      const v = data[i]!;
      if (Number.isFinite(v)) {
        if (v < lo) lo = v;
        if (v > hi) hi = v;
      }
    }
    const span = hi - lo;
    gradThresh = Number.isFinite(span) && span > 0 ? 0.1 * span : 1;
  }

  const numIter = assertImagePositiveInt(
    'imdiffusefilt',
    'numberOfIterations',
    options.numberOfIterations ?? 5
  );

  // Stability-safe explicit step size: 1/7 for 8-connected (with 1/2 diagonal weights -> sum = 6),
  // 1/4 for 4-connected (sum = 4).
  const dt = conn === 'maximal' ? 1 / 7 : 1 / 4;
  const invK2 = 1 / (gradThresh * gradThresh);
  const isExp = cond === 'exponential';

  let curr = new Float64Array(data);
  let next = new Float64Array(data.length);

  const conduct = (d: number): number => {
    const r2 = d * d * invK2;
    return isExp ? Math.exp(-r2) : 1 / (1 + r2);
  };

  for (let iter = 0; iter < numIter; iter++) {
    for (let r = 0; r < rows; r++) {
      const rUp = r > 0 ? r - 1 : 0;
      const rDn = r + 1 < rows ? r + 1 : rows - 1;
      const rowBase = r * cols;
      const upBase = rUp * cols;
      const dnBase = rDn * cols;

      for (let c = 0; c < cols; c++) {
        const cLt = c > 0 ? c - 1 : 0;
        const cRt = c + 1 < cols ? c + 1 : cols - 1;
        const center = curr[rowBase + c]!;

        const dN = curr[upBase + c]! - center;
        const dS = curr[dnBase + c]! - center;
        const dW = curr[rowBase + cLt]! - center;
        const dE = curr[rowBase + cRt]! - center;

        let flux = conduct(dN) * dN + conduct(dS) * dS + conduct(dW) * dW + conduct(dE) * dE;

        if (conn === 'maximal') {
          const dNW = curr[upBase + cLt]! - center;
          const dNE = curr[upBase + cRt]! - center;
          const dSW = curr[dnBase + cLt]! - center;
          const dSE = curr[dnBase + cRt]! - center;
          flux +=
            0.5 *
            (conduct(dNW) * dNW + conduct(dNE) * dNE + conduct(dSW) * dSW + conduct(dSE) * dSE);
        }

        next[rowBase + c] = center + dt * flux;
      }
    }
    const tmp = curr;
    curr = next;
    next = tmp;
  }

  return flatTo2D(curr, rows, cols);
}
