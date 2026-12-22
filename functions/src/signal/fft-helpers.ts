/**
 * `numpy.fft` / `scipy.fft`-compatible Fourier transform helpers built on
 * {@link fftExactFloat64} via the shared N-D engine in `./nd-fft-core.js`.
 *
 * Every transform handles arbitrary lengths (exact Bluestein chirp-z for
 * non-power-of-two lengths, radix-2 for powers of two) and supports unified
 * `n`/`s`, `axis`/`axes`, and `norm` (`'backward' | 'ortho' | 'forward'`) options.
 *
 * @packageDocumentation
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  DenseMatrix,
  SparseMatrix,
  isNativeMatrix,
  isSparseMatrix as nativeSparse,
} from '@danielsimonjr/mathts-matrix';
import {
  collectionSize,
  type VectorMatrix,
  denseOfSize,
  sparseOfSize,
} from '@danielsimonjr/mathts-matrix/internal';
import { factoryIsSparseMatrix as isSparseMatrix } from '@danielsimonjr/mathts-core/factory-substrate';
import { isMatrix } from '../shared/is.js';
import { assertAllocSize } from '../shared/limits.js';
import {
  fftshiftVector as fftshiftGeneric,
  ifftshiftVector as ifftshiftGeneric,
} from './transforms/fft.js';
import {
  inferShape,
  normalizeSignalAxis,
  parseFft1DArgs,
  parseFftNDArgs,
  runFftND,
  runHfft1D,
  runHfftND,
  runIhfft1D,
  runIhfftND,
  runIrfft1D,
  runIrfftND,
  runRfft1D,
  runRfftND,
  unwrapToNestedArray,
  type ComplexSplit,
  type Fft1DOptions,
  type FftNDOptions,
  type FftNorm,
} from './nd-fft-core.js';

export type { ComplexSplit, Fft1DOptions, FftNDOptions, FftNorm };

/**
 * Real FFT: compute the 1-D discrete Fourier transform of a real signal along `axis`
 * (default last axis) and keep only the non-redundant first `floor(n/2) + 1` bins.
 *
 * Matches `numpy.fft.rfft` / `scipy.fft.rfft`. Accepts positional `(x, n?, axis?, norm?)`
 * or an options object `(x, { n?, axis?, norm? })`. A Matrix is unwrapped; the result is
 * always plain arrays.
 *
 * @param x - Real input signal (1-D array, N-D nested array, TypedArray, or Matrix)
 * @param nOrOpts - Transform length `n` (zero-padded or cropped), or `{ n?, axis?, norm? }`
 * @param axisOrOpts - Axis index (default `-1`), or `{ axis?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` with the transformed axis of length `floor(n/2) + 1`
 *
 * @example
 * rfft([1, 2, 3], 4); // { re: [6, -2, 2], im: [0, -2, 0] }
 */
export function rfft(
  x: number[],
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function rfft(
  x: number[][],
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function rfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function rfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { n, axis, norm: resolvedNorm } = parseFft1DArgs('rfft', nOrOpts, axisOrOpts, norm);
  return runRfft1D('rfft', x, n, axis, resolvedNorm);
}

/**
 * Inverse real FFT: reconstruct a real signal along `axis` (default last axis) from
 * the non-redundant Hermitian half-spectrum produced by {@link rfft}.
 *
 * Matches `numpy.fft.irfft` / `scipy.fft.irfft`. Accepts positional `(spec, n?, axis?, norm?)`
 * or an options object `(spec, { n?, axis?, norm? })`.
 *
 * @param spec - Half-spectrum (`{ re, im }` or array of numbers / `{ re, im }` objects)
 * @param nOrOpts - Reconstructed signal length (default `2 * (m - 1)`), or `{ n?, axis?, norm? }`
 * @param axisOrOpts - Axis index (default `-1`), or `{ axis?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real-valued signal of length `n` along the transformed axis
 */
export function irfft(
  spec: { re: number[]; im: number[] },
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): number[];
export function irfft(
  spec: { re: number[][]; im: number[][] },
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): number[][];
export function irfft(
  spec: { re: unknown; im: unknown } | unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): number[];
export function irfft(
  spec: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): unknown {
  if (spec === null || (typeof spec !== 'object' && !Array.isArray(spec))) {
    throw new TypeError('irfft: expected a { re, im } half-spectrum or array');
  }
  const { n, axis, norm: resolvedNorm } = parseFft1DArgs('irfft', nOrOpts, axisOrOpts, norm);
  return runIrfft1D('irfft', spec, n, axis, resolvedNorm);
}

/**
 * Roll the selected axes of a nested array (when `axisSet` is omitted, every axis rolls).
 */
function shiftSelectedAxes(
  x: unknown[],
  roll: (a: unknown[]) => unknown[],
  axisSet: ReadonlySet<number> | undefined,
  depth: number
): unknown[] {
  const rolled = axisSet === undefined || axisSet.has(depth) ? roll(x) : x.slice();
  return rolled.some(Array.isArray)
    ? rolled.map((row) =>
        Array.isArray(row) ? shiftSelectedAxes(row, roll, axisSet, depth + 1) : row
      )
    : rolled;
}

function spectrumShift(name: string, roll: (data: unknown[]) => unknown[]) {
  function shift(
    x: VectorMatrix,
    axes?: number | readonly number[]
  ): DenseMatrix | SparseMatrix | ReturnType<typeof denseOfSize> | ReturnType<typeof sparseOfSize>;
  function shift(x: number[], axes?: number | readonly number[]): number[];
  function shift(x: unknown, axes?: number | readonly number[]): unknown[];
  function shift(x: unknown, axes?: number | readonly number[]) {
    const raw = unwrapToNestedArray(name, x);
    const shape = inferShape(name, raw);
    let axisSet: Set<number> | undefined;
    if (axes !== undefined) {
      const list = Array.isArray(axes) ? axes : [axes];
      axisSet = new Set<number>();
      for (const ax of list) {
        axisSet.add(normalizeSignalAxis(name, ax, shape.length));
      }
    }
    const shifted = shiftSelectedAxes(raw, roll, axisSet, 0);
    if (isNativeMatrix(x)) {
      const dense =
        x.rows && x.cols
          ? DenseMatrix.fromArray(shifted as number[][])
          : DenseMatrix.zeros(x.rows, x.cols);
      return nativeSparse(x) ? SparseMatrix.fromDense(dense) : dense;
    }
    if (!isMatrix(x)) return shifted;
    const dims = collectionSize(x);
    return isSparseMatrix(x)
      ? sparseOfSize(shifted as unknown[][], dims)
      : denseOfSize(shifted, dims);
  }
  return mathTyped<
    Record<'any' | 'any, number | Array | undefined', (...args: never[]) => unknown>
  >(name, {
    any: shift,
    'any, number | Array | undefined': shift,
  }) as typeof shift;
}

/**
 * Move zero frequency to the center along the specified `axes` (default: all axes),
 * retaining a Matrix's shape and storage. Matches `numpy.fft.fftshift`.
 *
 * @param x - Input array, nested array, TypedArray, or Matrix
 * @param axes - Optional axis index or array of axis indices to shift (supports negative axes)
 * @returns Shifted array or Matrix
 */
export const fftshift = /* #__PURE__ */ spectrumShift('fftshift', fftshiftGeneric);

/**
 * Undo {@link fftshift} along the specified `axes` (default: all axes),
 * retaining a Matrix's shape and storage. Matches `numpy.fft.ifftshift`.
 *
 * @param x - Input array, nested array, TypedArray, or Matrix
 * @param axes - Optional axis index or array of axis indices to shift (supports negative axes)
 * @returns Unshifted array or Matrix
 */
export const ifftshift = /* #__PURE__ */ spectrumShift('ifftshift', ifftshiftGeneric);

/**
 * DFT sample frequencies: `[0, 1, ..., ceil(n/2)-1, -floor(n/2), ..., -1] / (n*d)`.
 *
 * @param n - Number of samples
 * @param d - Sample spacing (default `1`)
 * @returns Sample frequency bins of length `n`
 */
export function fftfreq(n: number, d: number = 1): number[] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError(`fftfreq: n must be a non-negative integer (got ${String(n)})`);
  }
  if (typeof d !== 'number' || d === 0 || Number.isNaN(d)) {
    throw new RangeError(`fftfreq: d must be a nonzero finite number (got ${String(d)})`);
  }
  assertAllocSize('fftfreq', [n]);
  const result = new Array<number>(n);
  const posCount = Math.ceil(n / 2);
  const negCount = Math.floor(n / 2);
  for (let k = 0; k < posCount; k++) {
    result[k] = k / (n * d);
  }
  for (let k = 0; k < negCount; k++) {
    result[posCount + k] = (k - negCount) / (n * d);
  }
  return result;
}

/**
 * DFT sample frequencies matching {@link rfft} output: `[0, 1, ..., floor(n/2)] / (n*d)`.
 *
 * @param n - Number of samples
 * @param d - Sample spacing (default `1`)
 * @returns Non-negative sample frequency bins of length `floor(n/2) + 1`
 */
export function rfftfreq(n: number, d: number = 1): number[] {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError(`rfftfreq: n must be a non-negative integer (got ${String(n)})`);
  }
  if (typeof d !== 'number' || d === 0 || Number.isNaN(d)) {
    throw new RangeError(`rfftfreq: d must be a nonzero finite number (got ${String(d)})`);
  }
  assertAllocSize('rfftfreq', [n]);
  if (n === 0) return [];
  const half = Math.floor(n / 2);
  const result = new Array<number>(half + 1);
  for (let k = 0; k <= half; k++) {
    result[k] = k / (n * d);
  }
  return result;
}

/**
 * N-dimensional discrete Fourier transform, matching `numpy.fft.fftn` / `scipy.fft.fftn`.
 *
 * Transforms over `axes` (default: all axes) with optional target shape `s` and normalization
 * `norm`. Accepts real or complex (`{ re, im }` or Complex-entry) inputs, Matrices, and TypedArrays.
 *
 * @param x - Real or complex N-D input array or Matrix
 * @param sOrOpts - Target lengths `s` per axis, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices to transform, or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` nested arrays of the transformed shape
 */
export function fftn(
  x: number[],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function fftn(
  x: number[][],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function fftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function fftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('fftn', sOrOpts, axesOrOpts, norm);
  return runFftND('fftn', x, false, undefined, s, axes, resolvedNorm);
}

/**
 * N-dimensional inverse discrete Fourier transform, matching `numpy.fft.ifftn` / `scipy.fft.ifftn`.
 *
 * @param x - Real or complex (`{ re, im }` or nested array) N-D input
 * @param sOrOpts - Target lengths `s` per axis, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices to transform, or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` nested arrays of the inverse-transformed shape
 */
export function ifftn(
  x: number[] | ComplexSplit<number[]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function ifftn(
  x: number[][] | ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function ifftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function ifftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('ifftn', sOrOpts, axesOrOpts, norm);
  return runFftND('ifftn', x, true, undefined, s, axes, resolvedNorm);
}

/**
 * 2-dimensional discrete Fourier transform along the last two axes (default `[-2, -1]`),
 * matching `numpy.fft.fft2` / `scipy.fft.fft2` / MATLAB `fft2`.
 *
 * @param x - Real or complex 2-D (or higher-rank) array or Matrix
 * @param sOrOpts - Target `[rows, cols]` shape, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Two axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` nested arrays of the 2-D spectrum
 */
export function fft2(
  x: number[][] | ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function fft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function fft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('fft2', sOrOpts, axesOrOpts, norm);
  return runFftND('fft2', x, false, 2, s, axes, resolvedNorm);
}

/**
 * 2-dimensional inverse discrete Fourier transform along the last two axes (default `[-2, -1]`),
 * matching `numpy.fft.ifft2` / `scipy.fft.ifft2` / MATLAB `ifft2`.
 *
 * @param x - Real or complex 2-D (or higher-rank) spectrum
 * @param sOrOpts - Target `[rows, cols]` shape, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Two axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` nested arrays of the reconstructed 2-D signal
 */
export function ifft2(
  x: number[][] | ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function ifft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function ifft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('ifft2', sOrOpts, axesOrOpts, norm);
  return runFftND('ifft2', x, true, 2, s, axes, resolvedNorm);
}

/**
 * 2-dimensional real FFT, matching `numpy.fft.rfft2` / `scipy.fft.rfft2`.
 * Performs a real FFT along the last transformed axis and complex FFT along the first.
 *
 * @param x - Real 2-D (or higher-rank) input array or Matrix
 * @param sOrOpts - Target shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` with the last transformed axis of length `floor(s[-1]/2) + 1`
 */
export function rfft2(
  x: number[][],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function rfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function rfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('rfft2', sOrOpts, axesOrOpts, norm);
  return runRfftND('rfft2', x, 2, s, axes, resolvedNorm);
}

/**
 * 2-dimensional inverse real FFT, matching `numpy.fft.irfft2` / `scipy.fft.irfft2`.
 *
 * @param spec - Complex half-spectrum (`{ re, im }` or nested complex array)
 * @param sOrOpts - Target output shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real 2-D (or N-D) reconstructed array
 */
export function irfft2(
  spec: ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[][];
export function irfft2(
  spec: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown;
export function irfft2(
  spec: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('irfft2', sOrOpts, axesOrOpts, norm);
  return runIrfftND('irfft2', spec, 2, s, axes, resolvedNorm);
}

/**
 * N-dimensional real FFT, matching `numpy.fft.rfftn` / `scipy.fft.rfftn`.
 *
 * @param x - Real N-D input array or Matrix
 * @param sOrOpts - Target shape `s` per axis, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default: all axes), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` with the last transformed axis of length `floor(s[-1]/2) + 1`
 */
export function rfftn(
  x: number[],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function rfftn(
  x: number[][],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function rfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function rfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('rfftn', sOrOpts, axesOrOpts, norm);
  return runRfftND('rfftn', x, undefined, s, axes, resolvedNorm);
}

/**
 * N-dimensional inverse real FFT, matching `numpy.fft.irfftn` / `scipy.fft.irfftn`.
 *
 * @param spec - Complex half-spectrum (`{ re, im }` or nested complex array)
 * @param sOrOpts - Target output shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default: all axes), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real N-D reconstructed nested array
 */
export function irfftn(
  spec: ComplexSplit<number[]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[];
export function irfftn(
  spec: ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[][];
export function irfftn(
  spec: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown;
export function irfftn(
  spec: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('irfftn', sOrOpts, axesOrOpts, norm);
  return runIrfftND('irfftn', spec, undefined, s, axes, resolvedNorm);
}

/**
 * 1-D Hermitian FFT of a signal with Hermitian symmetry (producing a real spectrum),
 * matching `numpy.fft.hfft` / `scipy.fft.hfft`.
 *
 * @param x - Hermitian-symmetric input (non-redundant half as `{ re, im }` or array)
 * @param nOrOpts - Output length (default `2 * (m - 1)`), or `{ n?, axis?, norm? }`
 * @param axisOrOpts - Axis index (default `-1`), or `{ axis?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real-valued spectrum
 */
export function hfft(
  x: number[] | ComplexSplit<number[]>,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): number[];
export function hfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): unknown;
export function hfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): unknown {
  const { n, axis, norm: resolvedNorm } = parseFft1DArgs('hfft', nOrOpts, axisOrOpts, norm);
  return runHfft1D('hfft', x, n, axis, resolvedNorm);
}

/**
 * 1-D inverse Hermitian FFT of a real spectrum (producing the non-redundant half of a
 * Hermitian-symmetric signal), matching `numpy.fft.ihfft` / `scipy.fft.ihfft`.
 *
 * @param x - Real input spectrum
 * @param nOrOpts - Transform length along `axis`, or `{ n?, axis?, norm? }`
 * @param axisOrOpts - Axis index (default `-1`), or `{ axis?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` Hermitian half-signal of length `floor(n/2) + 1`
 */
export function ihfft(
  x: number[],
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function ihfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function ihfft(
  x: unknown,
  nOrOpts?: number | Fft1DOptions,
  axisOrOpts?: number | Fft1DOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { n, axis, norm: resolvedNorm } = parseFft1DArgs('ihfft', nOrOpts, axisOrOpts, norm);
  return runIhfft1D('ihfft', x, n, axis, resolvedNorm);
}

/**
 * 2-D Hermitian FFT of a Hermitian-symmetric input, matching `scipy.fft.hfft2`.
 *
 * @param x - Hermitian-symmetric 2-D (or higher-rank) input
 * @param sOrOpts - Target real output shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real 2-D (or N-D) spectrum
 */
export function hfft2(
  x: number[][] | ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[][];
export function hfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown;
export function hfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('hfft2', sOrOpts, axesOrOpts, norm);
  return runHfftND('hfft2', x, 2, s, axes, resolvedNorm);
}

/**
 * 2-D inverse Hermitian FFT of a real spectrum, matching `scipy.fft.ihfft2`.
 *
 * @param x - Real 2-D (or higher-rank) input
 * @param sOrOpts - Target shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default `[-2, -1]`), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` Hermitian half-signal
 */
export function ihfft2(
  x: number[][],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function ihfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function ihfft2(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('ihfft2', sOrOpts, axesOrOpts, norm);
  return runIhfftND('ihfft2', x, 2, s, axes, resolvedNorm);
}

/**
 * N-D Hermitian FFT of a Hermitian-symmetric input, matching `scipy.fft.hfftn`.
 *
 * @param x - Hermitian-symmetric N-D input
 * @param sOrOpts - Target real output shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default: all axes), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns Real N-D spectrum
 */
export function hfftn(
  x: number[] | ComplexSplit<number[]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[];
export function hfftn(
  x: number[][] | ComplexSplit<number[][]>,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): number[][];
export function hfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown;
export function hfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): unknown {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('hfftn', sOrOpts, axesOrOpts, norm);
  return runHfftND('hfftn', x, undefined, s, axes, resolvedNorm);
}

/**
 * N-D inverse Hermitian FFT of a real spectrum, matching `scipy.fft.ihfftn`.
 *
 * @param x - Real N-D input
 * @param sOrOpts - Target shape `s`, or `{ s?, axes?, norm? }`
 * @param axesOrOpts - Axis indices (default: all axes), or `{ axes?, norm? }`
 * @param norm - Normalization mode (`'backward' | 'ortho' | 'forward'`)
 * @returns `{ re, im }` Hermitian half-signal
 */
export function ihfftn(
  x: number[],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[]; im: number[] };
export function ihfftn(
  x: number[][],
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: number[][]; im: number[][] };
export function ihfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown };
export function ihfftn(
  x: unknown,
  sOrOpts?: readonly number[] | FftNDOptions,
  axesOrOpts?: readonly number[] | FftNDOptions,
  norm?: FftNorm
): { re: unknown; im: unknown } {
  const { s, axes, norm: resolvedNorm } = parseFftNDArgs('ihfftn', sOrOpts, axesOrOpts, norm);
  return runIhfftND('ihfftn', x, undefined, s, axes, resolvedNorm);
}
