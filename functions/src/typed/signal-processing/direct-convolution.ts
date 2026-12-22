import { mathTyped } from '@danielsimonjr/mathts-core';
import { matrixVector, vectorResult, type OutputMatrix } from '../../shared/vector-transform.js';
import {
  numberVector,
  vectorMatrixEntries,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import { crossCorrelationValues, nextPowerOf2 } from './helpers.js';
import { fftCoreFloat64 } from '../../signal/transforms/fft-core-f64.js';
import type { ConvMode } from '../../signal/correlation/conv.js';
import { convolveGpuDispatch, type GpuConvolveOptions } from '../../gpu-kernels/convolution-gpu.js';

/**
 * Output slice of a full convolution or correlation for 'full', 'same' or 'valid'.
 *
 * numpy.convolve and numpy.correlate swap the inputs when the second is longer than the
 * first, so the slice is taken relative to the longer input: 'same' has length max(na, nb)
 * and 'valid' has length max(na, nb) - min(na, nb) + 1. Convolution is commutative. For
 * correlation, swapping the inputs reverses the full result and mirrors the window, which
 * gives the same slice (checked against numpy.correlate with the inputs in both orders).
 */
function applyMode(
  full: number[],
  na: number,
  nb: number,
  mode: ConvMode = 'full',
  name: string
): number[] {
  if (mode === 'full' || na === 0 || nb === 0) return full;
  if (mode !== 'same' && mode !== 'valid') {
    throw new TypeError(
      `${name}: mode must be 'full', 'same' or 'valid' (got ${JSON.stringify(mode)})`
    );
  }
  const n1 = Math.max(na, nb);
  const n2 = Math.min(na, nb);
  const start = mode === 'same' ? (n2 - 1) >> 1 : n2 - 1;
  return full.slice(start, start + (mode === 'same' ? n1 : n1 - n2 + 1));
}

function convolutionValues(a: number[], b: number[]): number[] {
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return [];
  const result: number[] = new Array(na + nb - 1).fill(0);
  for (let i = 0; i < na; i++) {
    for (let j = 0; j < nb; j++) result[i + j] += a[i] * b[j];
  }
  return result;
}

type SignalVecInput = readonly number[] | Float64Array | VectorMatrix;

function fftConvolutionValues(a: number[], b: number[], correlateFlag: boolean): number[] {
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return [];
  const fullLen = na + nb - 1;
  const fftLen = nextPowerOf2(fullLen);
  const padA = new Float64Array(fftLen);
  const padB = new Float64Array(fftLen);
  for (let i = 0; i < na; i++) padA[i] = a[i];
  if (correlateFlag) {
    const last = nb - 1;
    for (let i = 0; i < nb; i++) padB[i] = b[last - i];
  } else {
    for (let i = 0; i < nb; i++) padB[i] = b[i];
  }
  const specA = fftCoreFloat64(padA, undefined, false);
  const specB = fftCoreFloat64(padB, undefined, false);
  const prodRe = new Float64Array(fftLen);
  const prodIm = new Float64Array(fftLen);
  for (let i = 0; i < fftLen; i++) {
    prodRe[i] = specA.real[i] * specB.real[i] - specA.imag[i] * specB.imag[i];
    prodIm[i] = specA.real[i] * specB.imag[i] + specA.imag[i] * specB.real[i];
  }
  const inv = fftCoreFloat64(prodRe, prodIm, true);
  const out = new Array<number>(fullLen);
  for (let i = 0; i < fullLen; i++) out[i] = inv.real[i];
  return out;
}

function binaryWithMode(name: string, kernel: (a: number[], b: number[]) => number[]) {
  const run = (a: SignalVecInput, b: SignalVecInput, mode?: ConvMode) => {
    const left = matrixVector(a);
    const right = matrixVector(b);
    const av = left ? numberVector(name, vectorMatrixEntries(name, a)) : numberVector(name, a);
    const bv = right ? numberVector(name, vectorMatrixEntries(name, b)) : numberVector(name, b);
    const out = applyMode(kernel(av, bv), av.length, bv.length, mode, name);
    if (left) return vectorResult(a, out);
    return right ? vectorResult(b, out) : out;
  };
  return mathTyped(name, {
    'any, any': run,
    'any, any, string | undefined': run,
  }) as {
    (
      a: readonly number[] | Float64Array,
      b: readonly number[] | Float64Array,
      mode?: ConvMode
    ): number[];
    (a: VectorMatrix, b: SignalVecInput, mode?: ConvMode): OutputMatrix;
    (a: readonly number[] | Float64Array, b: VectorMatrix, mode?: ConvMode): OutputMatrix;
  };
}

// =============================================================================
// Convolution / Correlation Aliases (if not already exported as plain functions)
// =============================================================================

/**
 * Direct convolution of two signals (alias for sequential use).
 *
 * `mode` follows `numpy.convolve`: `'full'` (default) returns `a.length + b.length - 1`
 * values, `'same'` returns `max(a.length, b.length)` values centred on the full result, and
 * `'valid'` returns only the positions where the inputs fully overlap, of length
 * `max(a.length, b.length) - min(a.length, b.length) + 1`.
 *
 * @param a - First signal
 * @param b - Second signal
 * @param mode - `'full'` (default), `'same'` or `'valid'`
 * @returns Convolution result
 *
 * @example
 * convolve([1, 2, 3, 4, 5], [1, 1, 1], 'same'); // [3, 6, 9, 12, 9]
 */
export const convolve = /* @__PURE__ */ binaryWithMode('convolve', convolutionValues);

/**
 * Cross-correlation of two signals (alias).
 *
 * `mode` follows `numpy.correlate` except for the default: `'full'` (default, unchanged
 * from earlier MathTS versions; `numpy.correlate` defaults to `'valid'`), `'same'` or
 * `'valid'`. The full result has length `a.length + b.length - 1`, and index `k`
 * corresponds to lag `k - (b.length - 1)`. As in `numpy.correlate`, when `b` is longer than
 * `a` the inputs are swapped, so `'same'` has length `max(a.length, b.length)`.
 *
 * @param a - First signal
 * @param b - Second signal
 * @param mode - `'full'` (default), `'same'` or `'valid'`
 * @returns Cross-correlation result
 */
export const correlate = /* @__PURE__ */ binaryWithMode('correlate', crossCorrelationValues);

function toSignalNumbers(
  name: string,
  x: readonly number[] | Float64Array | VectorMatrix
): number[] {
  if (matrixVector(x)) return numberVector(name, vectorMatrixEntries(name, x));
  if (x instanceof Float64Array) return Array.from(x);
  return numberVector(name, x);
}

async function runAsyncConvolution(
  name: 'convolveAsync' | 'correlateAsync',
  correlateFlag: boolean,
  a: readonly number[] | Float64Array | VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode: ConvMode = 'full',
  options?: GpuConvolveOptions
): Promise<number[] | OutputMatrix> {
  const left = matrixVector(a);
  const right = matrixVector(b);
  const av = toSignalNumbers(name, a);
  const bv = toSignalNumbers(name, b);

  const gpuFull = await convolveGpuDispatch(av, bv, correlateFlag, options);
  const full = gpuFull
    ? Array.from(gpuFull)
    : av.length * bv.length > 4096
      ? fftConvolutionValues(av, bv, correlateFlag)
      : correlateFlag
        ? crossCorrelationValues(av, bv)
        : convolutionValues(av, bv);
  const out = applyMode(full, av.length, bv.length, mode, name);
  if (left) return vectorResult(a, out);
  return right ? vectorResult(b, out) : out;
}

/**
 * Asynchronous 1D linear convolution with opt-in WebGPU FFT acceleration for
 * large inputs (`padded FFT length >= 1,048,576`, Wave 5.2).
 *
 * Synchronous {@link convolve} stays JS. When `enableGpu()` is off, inputs are
 * below the GPU threshold, or WebGPU is unavailable, falls back transparently
 * to exact f64 CPU execution.
 *
 * @param a - First real signal (`number[]`, `Float64Array`, or vector Matrix)
 * @param b - Second real signal (`number[]`, `Float64Array`, or vector Matrix)
 * @param mode - `'full'` (default), `'same'`, or `'valid'`
 * @param options - Optional GPU dispatch options (`{ gpu?: boolean }`)
 * @returns Promise of the convolved signal (preserving matrix container type)
 */
export async function convolveAsync(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<number[]>;
export async function convolveAsync(
  a: VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
export async function convolveAsync(
  a: readonly number[] | Float64Array,
  b: VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
export async function convolveAsync(
  a: readonly number[] | Float64Array | VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode: ConvMode = 'full',
  options?: GpuConvolveOptions
): Promise<number[] | OutputMatrix> {
  return runAsyncConvolution('convolveAsync', false, a, b, mode, options);
}

/**
 * Asynchronous 1D cross-correlation with opt-in WebGPU FFT acceleration for
 * large inputs (`padded FFT length >= 1,048,576`, Wave 5.2).
 *
 * Synchronous {@link correlate} stays JS. When `enableGpu()` is off, inputs are
 * below the GPU threshold, or WebGPU is unavailable, falls back transparently
 * to exact f64 CPU execution.
 *
 * @param a - First real signal (`number[]`, `Float64Array`, or vector Matrix)
 * @param b - Second real signal (`number[]`, `Float64Array`, or vector Matrix)
 * @param mode - `'full'` (default), `'same'`, or `'valid'`
 * @param options - Optional GPU dispatch options (`{ gpu?: boolean }`)
 * @returns Promise of the cross-correlated signal (preserving matrix container type)
 */
export async function correlateAsync(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<number[]>;
export async function correlateAsync(
  a: VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
export async function correlateAsync(
  a: readonly number[] | Float64Array,
  b: VectorMatrix,
  mode?: ConvMode,
  options?: GpuConvolveOptions
): Promise<OutputMatrix>;
export async function correlateAsync(
  a: readonly number[] | Float64Array | VectorMatrix,
  b: readonly number[] | Float64Array | VectorMatrix,
  mode: ConvMode = 'full',
  options?: GpuConvolveOptions
): Promise<number[] | OutputMatrix> {
  return runAsyncConvolution('correlateAsync', true, a, b, mode, options);
}
