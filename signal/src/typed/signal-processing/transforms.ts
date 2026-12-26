import {
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  vectorCoordinates,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { dwtPeriodization } from '../../signal/wavelets/wavelet-filters.js';
import { runDct1D, type DctOptions, type DctType } from '../../signal/dct-dst.js';
import type { FftNorm } from '../../signal/nd-fft-core.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

type DctSignature = {
  (
    x: number[],
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): number[];
  (
    x: number[][],
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): number[][];
  (
    x: VectorMatrix,
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): OutputMatrix;
  (
    x: ScientificVector,
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): number[];
  (
    x: unknown,
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): unknown;
};

function makeDctTyped(name: string, kind: 'dct' | 'dst', inverse: boolean): DctSignature {
  const run = (
    x: unknown,
    typeOrOpts?: DctType | DctOptions,
    nOrOpts?: number | DctOptions,
    axis?: number,
    norm?: FftNorm
  ): unknown => {
    if (matrixVector(x)) {
      const coords = vectorCoordinates(name, x as ScientificVector);
      const out = runDct1D(name, coords, kind, inverse, 'ortho', typeOrOpts, nOrOpts, axis, norm);
      return vectorResult(x, out as number[]);
    }
    return runDct1D(name, x, kind, inverse, 'ortho', typeOrOpts, nOrOpts, axis, norm);
  };
  return mathTyped(name, {
    any: run,
    'any, number | Object | undefined': run,
    'any, number, number | Object | undefined': run,
    'any, number, number, number | undefined': run,
    'any, number, number, number, string | undefined': run,
  }) as DctSignature;
}

// =============================================================================
// Discrete Cosine Transform (DCT I-IV)
// =============================================================================

/**
 * Discrete Cosine Transform (Types I–IV).
 *
 * Defaults to orthonormal Type II (`type = 2`, `norm = 'ortho'`), matching MATLAB `dct`
 * and `scipy.fft.dct(x, type=2, norm='ortho')`. Pass `type` (`1 | 2 | 3 | 4`) or an
 * options object `{ type?, n?, axis?, norm? }` for any SciPy normalization (`'backward'`,
 * `'ortho'`, `'forward'`) or N-D axis transform.
 *
 * @param x - Input signal (1-D array, N-D nested array, TypedArray, or Matrix)
 * @param typeOrOpts - DCT type (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }`
 * @param nOrOpts - Transform length `n` or `{ n?, axis?, norm? }`
 * @param axis - Axis along which to transform (default `-1`)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`, default `'ortho'`)
 * @returns DCT coefficients
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 *
 * @example
 * dct([1, 2, 3, 4]) // Orthonormal DCT-II coefficients
 * dct([1, 2, 3, 4], { type: 1, norm: 'backward' }) // Unnormalized SciPy DCT-I
 */
export const dct = /* @__PURE__ */ makeDctTyped('dct', 'dct', false);

/**
 * Inverse Discrete Cosine Transform (Types I–IV).
 *
 * Defaults to orthonormal Type II inverse (Type III, `norm = 'ortho'`). Pass `type`
 * (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }` to invert the matching {@link dct}.
 *
 * @param X - DCT coefficients
 * @param typeOrOpts - DCT type (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }`
 * @param nOrOpts - Transform length `n` or `{ n?, axis?, norm? }`
 * @param axis - Axis along which to transform (default `-1`)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`, default `'ortho'`)
 * @returns Reconstructed signal
 * @throws TypeError if `X` has an unsupported shape or contains an invalid sample
 */
export const idct = /* @__PURE__ */ makeDctTyped('idct', 'dct', true);

// =============================================================================
// Discrete Sine Transform (DST I-IV)
// =============================================================================

/**
 * Discrete Sine Transform (Types I–IV).
 *
 * Defaults to orthonormal Type II (`type = 2`, `norm = 'ortho'`), matching
 * `scipy.fft.dst(x, type=2, norm='ortho')`. Pass `type` (`1 | 2 | 3 | 4`) or
 * `{ type?, n?, axis?, norm? }` for any SciPy normalization (`'backward'`, `'ortho'`,
 * `'forward'`) or N-D axis transform.
 *
 * @param x - Input signal
 * @param typeOrOpts - DST type (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }`
 * @param nOrOpts - Transform length `n` or `{ n?, axis?, norm? }`
 * @param axis - Axis along which to transform (default `-1`)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`, default `'ortho'`)
 * @returns DST coefficients
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 */
export const dst = /* @__PURE__ */ makeDctTyped('dst', 'dst', false);

/**
 * Inverse Discrete Sine Transform (Types I–IV).
 *
 * Defaults to orthonormal Type II inverse (Type III, `norm = 'ortho'`). Pass `type`
 * (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }` to invert the matching {@link dst}.
 *
 * @param X - DST coefficients
 * @param typeOrOpts - DST type (`1 | 2 | 3 | 4`) or `{ type?, n?, axis?, norm? }`
 * @param nOrOpts - Transform length `n` or `{ n?, axis?, norm? }`
 * @param axis - Axis along which to transform (default `-1`)
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`, default `'ortho'`)
 * @returns Reconstructed signal
 * @throws TypeError if `X` has an unsupported shape or contains an invalid sample
 */
export const idst = /* @__PURE__ */ makeDctTyped('idst', 'dst', true);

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
  if (x.some((v) => typeof v !== 'number')) {
    throw new TypeError('dwt: expected a 1-D numeric signal (use wave2d for an image)');
  }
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
