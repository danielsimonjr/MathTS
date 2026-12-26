import {
  unaryVectorTransform,
  binaryVectorTransform,
} from '@danielsimonjr/mathts-geometry/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { fftCoreFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { computePool } from '@danielsimonjr/mathts-parallel';
import { crossCorrelationValues, nextPowerOf2 } from './helpers.js';

// =============================================================================
// Parallel Convolution Functions
// =============================================================================

/**
 * Parallel 1D convolution using FFT method
 *
 * Uses convolution theorem: conv(x,h) = IFFT(FFT(x) * FFT(h))
 */
export const parallelConv = mathTyped('parallelConv', {
  // Convolution of two Float64Arrays
  'Float64Array, Float64Array': async (x: Float64Array, h: Float64Array): Promise<Float64Array> => {
    const n: number = x.length;
    const m: number = h.length;

    if (n === 0 || m === 0) return new Float64Array(0);

    const fullLength: number = n + m - 1;
    const paddedLength: number = nextPowerOf2(fullLength);

    // Zero-pad inputs
    const xPadded = new Float64Array(paddedLength);
    const hPadded = new Float64Array(paddedLength);
    xPadded.set(x);
    hPadded.set(h);

    // Forward FFTs — x and h are independent, so we can run them concurrently.
    let XReal: Float64Array;
    let XImag: Float64Array;
    let HReal: Float64Array;
    let HImag: Float64Array;

    if (computePool.shouldParallelize(2 * paddedLength, 'parallelConv')) {
      // Pack both zero-padded frames into a single 2-frame batch so the worker
      // pool runs FFT(xPadded) and FFT(hPadded) concurrently on two workers.
      const batchReal = new Float64Array(2 * paddedLength);
      const batchImag = new Float64Array(2 * paddedLength);
      batchReal.set(xPadded, 0);
      batchReal.set(hPadded, paddedLength);

      const batch = await computePool.fftBatch(batchReal, batchImag, 2, paddedLength, false);
      XReal = batch.result.real.subarray(0, paddedLength);
      XImag = batch.result.imag.subarray(0, paddedLength);
      HReal = batch.result.real.subarray(paddedLength);
      HImag = batch.result.imag.subarray(paddedLength);
    } else {
      // Sequential fallback: below threshold or pool not initialized.
      const xImag = new Float64Array(paddedLength);
      const hImag = new Float64Array(paddedLength);
      const X = fftCoreFloat64(xPadded, xImag, false);
      const H = fftCoreFloat64(hPadded, hImag, false);
      XReal = X.real;
      XImag = X.imag;
      HReal = H.real;
      HImag = H.imag;
    }

    // Element-wise complex multiplication (sequential — O(N) scalar ops)
    const yReal = new Float64Array(paddedLength);
    const yImag = new Float64Array(paddedLength);
    for (let i: number = 0; i < paddedLength; i++) {
      yReal[i] = XReal[i] * HReal[i] - XImag[i] * HImag[i];
      yImag[i] = XReal[i] * HImag[i] + XImag[i] * HReal[i];
    }

    // IFFT
    const result = fftCoreFloat64(yReal, yImag, true);

    // Return only the valid convolution part
    return result.real.slice(0, fullLength);
  },

  // Convolution of number arrays
  'Array, Array': async (x: number[], h: number[]): Promise<Float64Array> => {
    return parallelConv(
      toSamples('parallelConv', x, 'x'),
      toSamples('parallelConv', h, 'h')
    ) as Promise<Float64Array>;
  },
});

/**
 * Parallel cross-correlation
 */
export const parallelXCorr = mathTyped('parallelXCorr', {
  'Float64Array, Float64Array': async (x: Float64Array, h: Float64Array): Promise<Float64Array> => {
    // Cross-correlation is convolution with reversed kernel
    const hReversed = new Float64Array(h.length);
    for (let i: number = 0; i < h.length; i++) {
      hReversed[i] = h[h.length - 1 - i];
    }
    return parallelConv(x, hReversed) as Promise<Float64Array>;
  },

  'Array, Array': async (x: number[], h: number[]): Promise<Float64Array> => {
    return parallelXCorr(
      toSamples('parallelXCorr', x, 'x'),
      toSamples('parallelXCorr', h, 'h')
    ) as Promise<Float64Array>;
  },
});

/**
 * Parallel auto-correlation
 */
export const parallelAutoCorr = mathTyped('parallelAutoCorr', {
  Float64Array: async (x: Float64Array): Promise<Float64Array> => {
    return parallelXCorr(x, x) as Promise<Float64Array>;
  },

  Array: async (x: number[]): Promise<Float64Array> => {
    return parallelAutoCorr(toSamples('parallelAutoCorr', x)) as Promise<Float64Array>;
  },
});

// =============================================================================
// Cross-Correlation (sequential, pure function)
// =============================================================================

/**
 * Cross-correlation of two real signals via sliding dot product.
 * Returns array of length (a.length + b.length - 1).
 *
 * @param a - First signal
 * @param b - Second signal
 * @returns Cross-correlation array
 */
export const crossCorrelation = /* @__PURE__ */ binaryVectorTransform(
  'crossCorrelation',
  crossCorrelationValues
);

/**
 * Auto-correlation of a signal (cross-correlation with itself).
 *
 * @param a - Input signal
 * @returns Auto-correlation array
 */
export const autoCorrelation = /* @__PURE__ */ unaryVectorTransform(
  'autoCorrelation',
  (a: number[]) => crossCorrelationValues(a, a)
);
