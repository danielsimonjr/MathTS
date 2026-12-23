/**
 * Phase 6 Task 4 — inverse DWT, multilevel wavedec/waverec (perfect
 * reconstruction), and the continuous wavelet transform (CWT).
 *
 * `idwt` inverts `dwt` (`../../typed/signal-processing/transforms.ts`) via the shared periodization
 * filter bank in `./wavelet-filters.ts`, which supports the full family list
 * (`SUPPORTED_WAVELETS`: haar, db1-4, sym2-4, coif1-2) and matches
 * `pywt.idwt(..., mode='periodization')` bit-for-bit. For Haar/db1 this is
 * verified equivalent to the earlier hardcoded closed-form 2-tap inverse
 * (`x[2i] = s*(approx[i]+detail[i])`, `x[2i+1] = s*(approx[i]-detail[i])`,
 * `s = 1/sqrt(2)`) — no behavior change for existing callers.
 *
 * @packageDocumentation
 */

import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  matrixVector,
  vectorResult,
  matrixResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import {
  vectorCoordinates,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { dwt } from '../../typed/signal.js';
import { idwtPeriodization } from './wavelet-filters.js';
import { convDirect } from '../correlation/conv.js';
import {
  analyticCwt,
  type AnalyticCwt,
  type AnalyticCwtOptions,
} from '../time-scale/analytic-cwt.js';

type TwoVectorTransform<Result> = ((a: number[], b: number[], wavelet?: string) => Result) &
  ((a: VectorMatrix, b: ScientificVector, wavelet?: string) => OutputMatrix) &
  ((a: number[], b: VectorMatrix, wavelet?: string) => OutputMatrix);

/**
 * Inverse single-level discrete wavelet transform (periodization boundary).
 * Exactly inverts `dwt` for every wavelet in `SUPPORTED_WAVELETS`
 * (`./wavelet-filters.ts`): haar, db1-4, sym2-4, coif1-2.
 *
 * @param approx - Approximation (low-pass) coefficients
 * @param detail - Detail (high-pass) coefficients, same length as `approx`
 * @param wavelet - Wavelet name (default 'haar'); see `SUPPORTED_WAVELETS`
 * @returns Reconstructed signal, length `2 * approx.length`
 */
export const idwt = /* @__PURE__ */ mathTyped('idwt', {
  'any, any': idwtValue,
  'any, any, string | undefined': idwtValue,
}) as TwoVectorTransform<number[]>;

function idwtValue(approx: ScientificVector, detail: ScientificVector, wavelet?: string) {
  const data = idwtArray(
    vectorCoordinates('idwt', approx),
    vectorCoordinates('idwt', detail),
    wavelet
  );
  if (matrixVector(approx)) return vectorResult(approx, data);
  return matrixVector(detail) ? vectorResult(detail, data) : data;
}

function idwtArray(approx: number[], detail: number[], wavelet: string = 'haar'): number[] {
  try {
    return idwtPeriodization(approx, detail, wavelet);
  } catch (err) {
    throw new Error(`idwt: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
  }
}

/**
 * Multilevel discrete wavelet decomposition: repeatedly applies `dwt` to the
 * approximation coefficients.
 *
 * @param x - Input signal
 * @param wavelet - Wavelet name (passed through to `dwt`); see
 *   `SUPPORTED_WAVELETS` in `./wavelet-filters.ts`
 * @param level - Number of decomposition levels (>= 1)
 * @returns `[cA_level, cD_level, cD_{level-1}, ..., cD_1]` (pywt order)
 */
export const wavedec = /* @__PURE__ */ mathTyped('wavedec', {
  any: wavedecValue,
  'any, string | undefined': wavedecValue,
  'any, string | undefined, number | undefined': wavedecValue,
}) as typeof wavedecArray & ((x: VectorMatrix, wavelet?: string, level?: number) => OutputMatrix[]);

function wavedecValue(x: ScientificVector, wavelet?: string, level?: number) {
  const bands = wavedecArray(vectorCoordinates('wavedec', x), wavelet, level);
  return matrixVector(x) ? bands.map((band) => vectorResult(x, band)) : bands;
}

function wavedecArray(x: number[], wavelet: string = 'haar', level: number = 1): number[][] {
  if (!Number.isInteger(level) || level < 1) {
    throw new Error('wavedec: level must be an integer >= 1');
  }

  const coeffs: number[][] = [];
  let approx = x.slice();
  for (let l = 0; l < level; l++) {
    const { approx: a, detail: d } = dwt(approx, wavelet);
    coeffs.unshift(d);
    approx = a;
  }
  coeffs.unshift(approx);
  return coeffs;
}

/**
 * Inverse of `wavedec`: repeatedly applies `idwt` from the coarsest level
 * (`coeffs[0]` = cA_level) up to the finest detail (`coeffs[coeffs.length-1]`
 * = cD_1), reconstructing the original signal.
 *
 * @param coeffsInput - Coefficient arrays as returned by `wavedec`
 * @param wavelet - Wavelet name (passed through to `idwt`)
 * @returns Reconstructed signal
 */
export const waverec = /* @__PURE__ */ mathTyped('waverec', {
  any: waverecValue,
  'any, string | undefined': waverecValue,
}) as ((bands: number[][], wavelet?: string) => number[]) &
  ((bands: VectorMatrix[] | VectorMatrix, wavelet?: string) => OutputMatrix) &
  typeof waverecValue;

function waverecValue(bands: NativeMatrixInput<number[][]> | VectorMatrix[], wavelet?: string) {
  if (matrixVector(bands)) {
    const result = waverecArray(nativeMatrixRows(bands) as number[][], wavelet);
    return vectorResult(bands, result);
  }
  const container = bands.find(matrixVector);
  if (!container) return waverecArray(bands as number[][], wavelet);
  const rows = bands.map((band) => vectorCoordinates('waverec', band));
  return vectorResult(container, waverecArray(rows, wavelet));
}

function waverecArray(coeffs: number[][], wavelet: string = 'haar'): number[] {
  if (coeffs.length < 2) {
    throw new Error('waverec: coeffs must contain at least [cA, cD]');
  }

  let approx = coeffs[0].slice();
  for (let i = 1; i < coeffs.length; i++) {
    approx = idwtArray(approx, coeffs[i], wavelet);
  }
  return approx;
}

/** Discretized, normalized Ricker (Mexican-hat) wavelet: `(1-t^2)e^(-t^2/2)`. */
function rickerWavelet(points: number, scale: number): number[] {
  const amplitude = 2 / (Math.sqrt(3 * scale) * Math.pow(Math.PI, 0.25));
  const out = new Array<number>(points);
  const center = (points - 1) / 2;
  for (let i = 0; i < points; i++) {
    const t = (i - center) / scale;
    const t2 = t * t;
    out[i] = amplitude * (1 - t2) * Math.exp(-t2 / 2);
  }
  return out;
}

/** Discretized, normalized real Morlet wavelet: `cos(5t)e^(-t^2/2)`. */
function morletWavelet(points: number, scale: number): number[] {
  const norm = 1 / (Math.sqrt(scale) * Math.pow(Math.PI, 0.25));
  const out = new Array<number>(points);
  const center = (points - 1) / 2;
  for (let i = 0; i < points; i++) {
    const t = (i - center) / scale;
    out[i] = norm * Math.cos(5 * t) * Math.exp(-(t * t) / 2);
  }
  return out;
}

/**
 * Continuous wavelet transform.
 *
 * With `scales`, convolves `x` with a discretized, normalized real wavelet at each requested scale.
 * With an options object, or `x` alone, uses an analytic wavelet as MATLAB `[wt, f, coi] = cwt(x,
 * wname, fs)` does: a generalized Morse wavelet by default, or the analytic Morlet or bump wavelet. A
 * sinusoid of amplitude `A` then has coefficients of the magnitude `A` at its frequency.
 *
 * @param x - Input signal
 * @param scales - Wavelet scales to evaluate (each > 0), or {@link AnalyticCwtOptions}
 * @param wavelet - 'ricker' (Mexican-hat, default) or 'morlet', for given scales
 * @returns `scales.length` x `x.length` matrix, row `i` = CWT at `scales[i]`; with options, an
 *   {@link AnalyticCwt}
 */
export const cwt = /* @__PURE__ */ mathTyped('cwt', {
  any: (x: ScientificVector) => analyticCwt(x, {}),
  'any, any': cwtValue,
  'any, any, string | undefined': cwtValue,
}) as ContinuousWaveletTransform;

/** Call signatures of {@link cwt}. */
export interface ContinuousWaveletTransform extends TwoVectorTransform<number[][]> {
  (x: ScientificVector, opts?: AnalyticCwtOptions): AnalyticCwt;
}

function cwtValue(
  x: ScientificVector,
  scales: ScientificVector | AnalyticCwtOptions,
  wavelet?: string
) {
  if (isCwtOptions(scales)) {
    if (wavelet !== undefined) throw new TypeError('cwt: give the wavelet in the options object');
    return analyticCwt(x, scales);
  }
  const samples = vectorCoordinates('cwt', x),
    scaleValues = vectorCoordinates('cwt', scales);
  const rows = cwtArray(samples, scaleValues, wavelet);
  const container = matrixVector(x) ? x : matrixVector(scales) ? scales : undefined;
  return container ? matrixResult(container, rows, [scaleValues.length, samples.length]) : rows;
}

/** A plain object is the options; vectors are arrays, typed arrays or matrices. */
function isCwtOptions(value: unknown): value is AnalyticCwtOptions {
  return (
    typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype
  );
}

function cwtArray(x: number[], scales: number[], wavelet: string = 'ricker'): number[][] {
  if (wavelet !== 'ricker' && wavelet !== 'morlet') {
    throw new Error(`cwt: unsupported wavelet "${wavelet}"`);
  }

  return scales.map((scale) => {
    if (scale <= 0) throw new Error('cwt: scales must be positive');
    return convDirect(x, sampledWavelet(wavelet, scale, x.length), 'same');
  });
}

/** The samples of a wavelet that `cwt` convolves with a signal of length `n` at one scale. */
export function sampledWavelet(wavelet: 'ricker' | 'morlet', scale: number, n: number): number[] {
  const points = Math.max(1, Math.min(Math.round(10 * scale), n));
  return wavelet === 'ricker' ? rickerWavelet(points, scale) : morletWavelet(points, scale);
}
