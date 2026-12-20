import { unaryVectorTransform } from '../../shared/vector-transform.js';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import {
  vectorCoordinates,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { dwtPeriodization } from '../../signal/wavelets/wavelet-filters.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// Discrete Cosine Transform (DCT-II / DCT-III)
// =============================================================================

/**
 * Discrete Cosine Transform (Type II).
 *
 * @param x - Input signal
 * @returns DCT coefficients
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 *
 * @example
 * dct([1, 2, 3, 4]) // DCT-II coefficients
 */
export const dct = /* @__PURE__ */ unaryVectorTransform('dct', (x: number[]): number[] => {
  const samples = toSamples('dct', x);
  const N: i32 = samples.length;

  const result = new Array(N);
  for (let k: i32 = 0; k < N; k++) {
    let sum: f64 = 0;
    for (let n: i32 = 0; n < N; n++) {
      sum += samples[n] * Math.cos((Math.PI / N) * (n + 0.5) * k);
    }
    result[k] = sum * (k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N));
  }
  return result;
});

/**
 * Inverse Discrete Cosine Transform (Type III).
 *
 * @param X - DCT coefficients
 * @returns Reconstructed signal
 * @throws TypeError if `X` has an unsupported shape or contains an invalid sample
 */
export const idct = /* @__PURE__ */ unaryVectorTransform('idct', (X: number[]): number[] => {
  const coeffs = toSamples('idct', X);
  const N: i32 = coeffs.length;

  const result = new Array(N);
  for (let n: i32 = 0; n < N; n++) {
    let sum: f64 = coeffs[0] * Math.sqrt(1 / N);
    for (let k: i32 = 1; k < N; k++) {
      sum += coeffs[k] * Math.sqrt(2 / N) * Math.cos((Math.PI / N) * (n + 0.5) * k);
    }
    result[n] = sum;
  }
  return result;
});

// =============================================================================
// Discrete Sine Transform (DST-II / DST-III)
// =============================================================================

/**
 * Discrete Sine Transform (Type II).
 *
 * @param x - Input signal
 * @returns DST coefficients
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 */
export const dst = /* @__PURE__ */ unaryVectorTransform('dst', (x: number[]): number[] => {
  const samples = toSamples('dst', x);
  const N: i32 = samples.length;

  const result = new Array(N);
  for (let k: i32 = 0; k < N; k++) {
    let sum: f64 = 0;
    for (let n: i32 = 0; n < N; n++) {
      sum += samples[n] * Math.sin((Math.PI / N) * (n + 0.5) * (k + 1));
    }
    // Orthonormal DST-II: the last basis vector (k = N-1) has norm sqrt(N), so it
    // takes 1/sqrt(N) instead of sqrt(2/N) (#1595).
    result[k] = sum * (k === N - 1 ? Math.sqrt(1 / N) : Math.sqrt(2 / N));
  }
  return result;
});

/**
 * Inverse Discrete Sine Transform (Type III).
 *
 * @param X - DST coefficients
 * @returns Reconstructed signal
 * @throws TypeError if `X` has an unsupported shape or contains an invalid sample
 */
export const idst = /* @__PURE__ */ unaryVectorTransform('idst', (X: number[]): number[] => {
  const coeffs = toSamples('idst', X);
  const N: i32 = coeffs.length;

  const result = new Array(N);
  for (let n: i32 = 0; n < N; n++) {
    let sum: f64 = 0;
    for (let k: i32 = 0; k < N; k++) {
      const factor = k === N - 1 ? Math.sqrt(1 / N) : Math.sqrt(2 / N);
      sum += coeffs[k] * factor * Math.sin((Math.PI / N) * (n + 0.5) * (k + 1));
    }
    result[n] = sum;
  }
  return result;
});

// =============================================================================
// Discrete Wavelet Transform (Haar)
// =============================================================================

/**
 * Single-level discrete wavelet transform (periodization boundary).
 *
 * Haar/db1 use a dedicated closed-form 2-tap path.
 * All other supported families (db2-4, sym2-4, coif1-2) route through the
 * general orthogonal filter bank in `../signal/wavelets/wavelet-filters.ts`, which is
 * verified to reproduce this same Haar/db1 result bit-for-bit and to match
 * `pywt.dwt(..., mode='periodization')` for every family.
 *
 * @param x - Input signal (length >= 2)
 * @param wavelet - Wavelet name; see `SUPPORTED_WAVELETS` in
 *   `../signal/wavelets/wavelet-filters.ts` for the full list
 * @returns `{ approx: number[], detail: number[] }`
 */
export const dwt = /* @__PURE__ */ mathTyped('dwt', {
  any: dwtValue,
  'any, string | undefined': dwtValue,
}) as typeof dwtArray &
  ((x: VectorMatrix, wavelet?: string) => { approx: OutputMatrix; detail: OutputMatrix });

function dwtValue(x: ScientificVector, wavelet?: string) {
  const bands = dwtArray(vectorCoordinates('dwt', x), wavelet);
  return matrixVector(x)
    ? { approx: vectorResult(x, bands.approx), detail: vectorResult(x, bands.detail) }
    : bands;
}

function dwtArray(x: number[], wavelet: string = 'haar'): { approx: number[]; detail: number[] } {
  const n: i32 = x.length;
  if (n < 2) throw new Error('dwt: signal must have at least 2 samples');

  const half: i32 = Math.floor(n / 2);

  if (wavelet === 'haar' || wavelet === 'db1') {
    const approx = new Array(half);
    const detail = new Array(half);
    const s: f64 = 1 / Math.SQRT2;
    for (let i: i32 = 0; i < half; i++) {
      approx[i] = s * (x[2 * i] + x[2 * i + 1]);
      detail[i] = s * (x[2 * i] - x[2 * i + 1]);
    }
    return { approx, detail };
  } else {
    try {
      return dwtPeriodization(x, wavelet);
    } catch (err) {
      throw new Error(`dwt: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
    }
  }
}
