import { signalVectorFunction, unaryVectorTransform } from '../../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { nextPowerOf2, resolvePsdFrameLength } from './helpers.js';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { Complex, mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { fftCoreFloat64, fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { windowFunctionCore } from '../../signal/spectral/spectral-segments.js';
import {
  averagedCrossSpectrum,
  detrendInPlace,
  frequencyBins,
  planSegments,
  powerScale,
  sideFactor,
  windowSamples,
  type SegmentDetrend,
  type SpectralScaling,
  type SpectralWindow,
} from '../../signal/spectral/averaged-spectrum.js';
import { checkOptions, oneOf } from '../../signal/spectral/spectral-options.js';
import { unwrap } from '../../signal/filters/smoothing-extra.js';
import { fft2dGpuDispatch, type GpuFftOptions } from '../../gpu-kernels/fft-gpu.js';

/** 64-bit float (default for decimals) */
type f64 = number;
/** 32-bit signed integer */
type i32 = number;

// =============================================================================
// 2D FFT
// =============================================================================

/**
 * 2D FFT of a matrix (array of arrays).
 *
 * The transform is two batches of independent 1D FFTs: every row, then every
 * column. The spectrum has the shape of the input, as numpy.fft.fft2 and MATLAB fft2 do:
 * each axis is transformed at its own length (Bluestein when that length is not a power of
 * two), with no zero-padding (#1594). It is synchronous at every size. For worker threads, call
 * `computePool.fftBatch` from `@danielsimonjr/mathts-parallel` on the packed rows.
 *
 * @param xInput - 2D input (rows x cols), each value is real
 * @returns `{ real: number[][], imag: number[][] }`
 */
export function fft2d(xInput: NativeMatrixInput<number[][]>): {
  real: number[][];
  imag: number[][];
} {
  const x: number[][] = nativeMatrixRows(xInput);
  if (!Array.isArray(x)) throw new TypeError('fft2d: expected a 2-D array');
  const rows: i32 = x.length;
  // No elements, no spectrum: keep the input shape. Padding 0 to a power of two would give 1x1.
  if (rows === 0) return { real: [], imag: [] };
  // Each row is an array or a typed array of values. A 1-D or 3-D input, or rows of unequal
  // length, would read `undefined` or an array as a sample and give NaN or a cropped spectrum.
  const isRow = (row: unknown): boolean =>
    Array.isArray(row) || (ArrayBuffer.isView(row) && !(row instanceof DataView));
  const cols: i32 = isRow(x[0]) ? x[0].length : 0;
  for (let r: i32 = 0; r < rows; r++) {
    if (!isRow(x[r]) || Array.isArray(x[r][0])) {
      throw new TypeError('fft2d: expected a 2-D array');
    }
    if (x[r].length !== cols) {
      throw new RangeError(
        `fft2d: every row must have ${cols} values (row ${r} has ${x[r].length})`
      );
    }
  }
  if (cols === 0) {
    return { real: x.map(() => []), imag: x.map(() => []) };
  }

  // ---- Pass 1: FFT every row ----------------------------------------------
  // Pack `rows` zero-padded rows of `cols` into one contiguous
  // batch. After the transform, `rowReal`/`rowImag` hold the row-FFT result
  // laid out as `rows` frames of `cols`.
  const rowReal = new Float64Array(rows * cols);
  const rowImag = new Float64Array(rows * cols);
  for (let r: i32 = 0; r < rows; r++) {
    const base: i32 = r * cols;
    const lim: i32 = cols;
    for (let c: i32 = 0; c < lim; c++) {
      rowReal[base + c] = x[r][c];
    }
  }

  // fftCoreFloat64 returns new arrays; copy each row result back into the batch.
  for (let r: i32 = 0; r < rows; r++) {
    const base: i32 = r * cols;
    const slice = fftExactFloat64(
      rowReal.subarray(base, base + cols),
      rowImag.subarray(base, base + cols),
      false
    );
    rowReal.set(slice.real, base);
    rowImag.set(slice.imag, base);
  }
  const rowFFTReal = rowReal;
  const rowFFTImag = rowImag;

  // ---- Pass 2: FFT every column -------------------------------------------
  // Transpose the row-FFT result into column-major frames: `cols`
  // frames of `rows`.
  const colReal = new Float64Array(cols * rows);
  const colImag = new Float64Array(cols * rows);
  for (let c: i32 = 0; c < cols; c++) {
    const base: i32 = c * rows;
    for (let r: i32 = 0; r < rows; r++) {
      colReal[base + r] = rowFFTReal[r * cols + c];
      colImag[base + r] = rowFFTImag[r * cols + c];
    }
  }

  for (let c: i32 = 0; c < cols; c++) {
    const base: i32 = c * rows;
    const slice = fftExactFloat64(
      colReal.subarray(base, base + rows),
      colImag.subarray(base, base + rows),
      false
    );
    colReal.set(slice.real, base);
    colImag.set(slice.imag, base);
  }
  const colFFTReal = colReal;
  const colFFTImag = colImag;

  // ---- Reassemble into row-major 2D output --------------------------------
  const outReal: number[][] = Array.from({ length: rows }, () => new Array(cols));
  const outImag: number[][] = Array.from({ length: rows }, () => new Array(cols));
  for (let c: i32 = 0; c < cols; c++) {
    const base: i32 = c * rows;
    for (let r: i32 = 0; r < rows; r++) {
      outReal[r][c] = colFFTReal[base + r];
      outImag[r][c] = colFFTImag[base + r];
    }
  }

  return { real: outReal, imag: outImag };
}

/**
 * Asynchronous 2D FFT with opt-in WebGPU acceleration (Wave 5.1).
 *
 * Keeps synchronous {@link fft2d} untouched on JS. When `enableGpu()` is enabled
 * (or `{ gpu: true }` is passed), both dimensions are powers of two, and
 * `rows * cols >= 262_144` (elements per 2D transform), dispatches the entire
 * 2D transform (row passes, transpose, column passes, transpose back) in a
 * single WebGPU submission (`f32` precision, ~4e-7 peak-relative). In all other
 * cases — or if WebGPU is unavailable or declines — falls back transparently to
 * exact f64 {@link fft2d}.
 *
 * @param xInput - 2D real matrix (`number[][]` or `DenseMatrix`/`SparseMatrix`)
 * @param options - Optional GPU dispatch options (`{ gpu?: boolean }`)
 * @returns Promise of `{ real: number[][], imag: number[][] }`
 */
export async function fft2dAsync(
  xInput: NativeMatrixInput<number[][]>,
  options?: GpuFftOptions
): Promise<{ real: number[][]; imag: number[][] }> {
  const x: number[][] = nativeMatrixRows(xInput);
  if (!Array.isArray(x)) throw new TypeError('fft2dAsync: expected a 2-D array');
  const rows: i32 = x.length;
  if (rows === 0) return { real: [], imag: [] };
  const isRow = (row: unknown): boolean =>
    Array.isArray(row) || (ArrayBuffer.isView(row) && !(row instanceof DataView));
  const cols: i32 = isRow(x[0]) ? x[0].length : 0;
  for (let r: i32 = 0; r < rows; r++) {
    if (!isRow(x[r]) || Array.isArray(x[r][0])) {
      throw new TypeError('fft2dAsync: expected a 2-D array');
    }
    if (x[r].length !== cols) {
      throw new RangeError(
        `fft2dAsync: every row must have ${cols} values (row ${r} has ${x[r].length})`
      );
    }
  }
  if (cols === 0) {
    return { real: x.map(() => []), imag: x.map(() => []) };
  }

  const total = rows * cols;
  if (total >= 262_144 && (rows & (rows - 1)) === 0 && (cols & (cols - 1)) === 0) {
    const flatRe = new Float64Array(total);
    const flatIm = new Float64Array(total);
    for (let r: i32 = 0; r < rows; r++) {
      const base = r * cols;
      const row = x[r];
      for (let c: i32 = 0; c < cols; c++) flatRe[base + c] = row[c];
    }
    const gpuRes = await fft2dGpuDispatch(flatRe, flatIm, rows, cols, false, options);
    if (gpuRes) {
      const outReal: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      const outImag: number[][] = Array.from({ length: rows }, () => new Array<number>(cols));
      for (let r: i32 = 0; r < rows; r++) {
        const base = r * cols;
        for (let c: i32 = 0; c < cols; c++) {
          outReal[r][c] = gpuRes.real[base + c];
          outImag[r][c] = gpuRes.imag[base + c];
        }
      }
      return { real: outReal, imag: outImag };
    }
  }

  return fft2d(x);
}

// =============================================================================
// Continuous Fourier Transform (numerical approximation)
// =============================================================================

/**
 * Numerical continuous Fourier transform.
 * F(omega) = integral f(t) * exp(-j*omega*t) dt
 *
 * @param f - Time-domain function
 * @param t - Time sample points
 * @param omega - Frequency to evaluate at
 * @returns `{ re: number, im: number }`
 */
export const fourier = /* @__PURE__ */ mathTyped('fourier', {
  'Function, any, number': fourierGrid,
}) as typeof fourierGrid;

function fourierGrid(f: (t: f64) => f64, time: ScientificVector, omega: f64): { re: f64; im: f64 } {
  const t = vectorCoordinates('fourier', time);
  let re: f64 = 0;
  let im: f64 = 0;
  for (let i: i32 = 1; i < t.length; i++) {
    const dt: f64 = t[i] - t[i - 1];
    const tmid: f64 = (t[i] + t[i - 1]) / 2;
    const fv: f64 = f(tmid);
    re += fv * Math.cos(-omega * tmid) * dt;
    im += fv * Math.sin(-omega * tmid) * dt;
  }
  return { re, im };
}

/**
 * Numerical inverse Fourier transform.
 * f(t) = (1/2pi) integral F(omega) * exp(j*omega*t) domega
 *
 * @param F - Frequency-domain function returning {re, im}
 * @param omega - Frequency sample points
 * @param t - Time point to evaluate at
 * @returns Reconstructed value at t
 */
export const invFourier = /* @__PURE__ */ mathTyped('invFourier', {
  'Function, any, number': invFourierGrid,
}) as typeof invFourierGrid;

function invFourierGrid(
  F: (omega: f64) => { re: f64; im: f64 },
  frequencies: ScientificVector,
  t: f64
): f64 {
  const omega = vectorCoordinates('invFourier', frequencies);
  let result: f64 = 0;
  for (let i: i32 = 1; i < omega.length; i++) {
    const dw: f64 = omega[i] - omega[i - 1];
    const wmid: f64 = (omega[i] + omega[i - 1]) / 2;
    const fv = F(wmid);
    // Re{ F(w) * exp(j*w*t) } = F_re * cos(wt) - F_im * sin(wt)
    result += (fv.re * Math.cos(wmid * t) - fv.im * Math.sin(wmid * t)) * dw;
  }
  return result / (2 * Math.PI);
}

// =============================================================================
// Hilbert Transform
// =============================================================================

/**
 * Hilbert transform of a real signal via FFT.
 *
 * @param x - Real input signal
 * @returns Imaginary part of the analytic signal
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 */
export const hilbertTransform = /* @__PURE__ */ unaryVectorTransform(
  'hilbertTransform',
  (x: number[]): number[] => {
    const samples = toSamples('hilbertTransform', x);
    const n: i32 = samples.length;

    // Length-n DFT (Bluestein for non-power-of-two n), the transform scipy.signal.hilbert
    // uses. Zero-padding to the next power of two changes the frequency bins, so the
    // imaginary part of the padded analytic signal is not the Hilbert transform of x.
    const spectrum = fftExactFloat64(samples, new Float64Array(n), false);

    // Analytic signal, in place: multiply positive frequencies by 2, keep DC (and the
    // Nyquist bin when n is even), zero negative frequencies.
    const { real, imag } = spectrum;
    for (let i: i32 = 1; i < (n + 1) >> 1; i++) {
      real[i] *= 2;
      imag[i] *= 2;
    }
    for (let i: i32 = (n >> 1) + 1; i < n; i++) {
      real[i] = 0;
      imag[i] = 0;
    }

    const analytic = fftExactFloat64(real, imag, true);

    // Return imaginary part (the Hilbert transform)
    return Array.from(analytic.imag);
  }
);

// =============================================================================
// Spectrogram (STFT)
// =============================================================================

/**
 * Compute spectrogram using Short-Time Fourier Transform.
 *
 * Each windowed frame is an independent FFT, zero-padded to the next power of two (`nfft`), so
 * bin `i` is at the frequency `i / nfft`. The function is synchronous at every size. For worker
 * threads, call `computePool.fftBatch` from `@danielsimonjr/mathts-parallel` on the packed frames.
 *
 * A defaulted `windowSize` is 256 clamped to the signal length, as for {@link welchPSD}; a
 * defaulted `hopSize` is half the window, and at least 1. An explicit `windowSize` longer than
 * the signal returns no frames. `windowSize` and `hopSize` must be integers of at least 1.
 * An empty signal has no frames and no frequencies, as for {@link welchPSD}.
 *
 * `mode` and `scaling` add `values`, the array that `scipy.signal.spectrogram` returns. The
 * defaults of this function are not those of SciPy: its call is
 * `{ nperseg: 256, noverlap: 32, nfft: 256, window: ['tukey', 0.25], periodic: true,
 * detrend: 'constant', mode: 'psd' }`.
 *
 * @param x - Input signal
 * @param opts - {@link SpectrogramOptions}
 * @returns `{ magnitude: number[][], frequencies: number[], times: number[], values? }`
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample, or for an
 *   unknown option
 * @throws RangeError if the window has no power (a Hann window of length 2 is all zeros)
 */
export const spectrogram = /* @__PURE__ */ signalVectorFunction(
  'spectrogram',
  ['any', 'any, Object | undefined'],
  spectrogramArray
);

/** Names that {@link windowFunctionCore} evaluates itself. */
function isClassicWindow(window: SpectralWindow): window is string & SpectralWindow {
  return (
    typeof window === 'string' &&
    ['hamming', 'hann', 'hanning', 'blackman', 'bartlett', 'rectangular', 'rect'].includes(window)
  );
}

function isComplexRow(row: number[] | Complex[]): row is Complex[] {
  return row.length > 0 && typeof row[0] !== 'number';
}

/** Options for {@link spectrogram}. */
export interface SpectrogramOptions {
  /** Frame length in samples (`nperseg` is the SciPy name). */
  windowSize?: i32;
  /** SciPy name of `windowSize`. */
  nperseg?: i32;
  /** Distance between frame starts. */
  hopSize?: i32;
  /** Samples that two frames share: `windowSize - hopSize`. */
  noverlap?: i32;
  /** DFT length (default: the next power of two). */
  nfft?: i32;
  /** Sample rate in Hz (default 1). */
  fs?: f64;
  /** One-sided spectrum (default `true`). */
  onesided?: boolean;
  /** DFT-periodic form of a named window (default `false`). */
  periodic?: boolean;
  /** Window name, SciPy tuple such as `['tukey', 0.25]`, or window samples (default `'hann'`). */
  window?: SpectralWindow;
  /** Trend removed from each frame (default `false`; SciPy uses `'constant'`). */
  detrend?: SegmentDetrend;
  /** Scaling of `values`: `'density'` (default) or `'spectrum'`. */
  scaling?: SpectralScaling;
  /**
   * Also return `values`, the output of `scipy.signal.spectrogram(..., mode)`: the power density,
   * the complex STFT, its magnitude, its angle, or its phase unwrapped along the frequency axis.
   */
  mode?: SpectrogramMode;
}

/** Content of `values` in the result of {@link spectrogram}. */
export type SpectrogramMode = 'psd' | 'complex' | 'magnitude' | 'angle' | 'phase';

/** Result of {@link spectrogram}: one row per frame. */
export interface SpectrogramResult {
  /** Unscaled magnitude `|DFT(window * frame)|`. */
  magnitude: number[][];
  frequencies: number[];
  times: number[];
  /** Present when `mode` or `scaling` is given; scaled as SciPy scales it. */
  values?: number[][] | Complex[][];
}

const SPECTROGRAM_KEYS = [
  'windowSize',
  'nperseg',
  'hopSize',
  'noverlap',
  'nfft',
  'fs',
  'onesided',
  'periodic',
  'window',
  'detrend',
  'scaling',
  'mode',
] as const satisfies readonly (keyof SpectrogramOptions)[];

/** One scaled spectrogram row in the form that `mode` names. */
function spectrogramRow(
  mode: SpectrogramMode,
  real: Float64Array,
  imag: Float64Array,
  bins: i32,
  nfft: i32,
  scale: f64,
  onesided: boolean
): number[] | Complex[] {
  const amplitude = Math.sqrt(scale);
  const row = (f: (k: i32) => f64): number[] => Array.from({ length: bins }, (_, k) => f(k));
  switch (mode) {
    case 'psd':
      return row((k) => (real[k] ** 2 + imag[k] ** 2) * scale * sideFactor(k, nfft, onesided));
    case 'complex':
      return Array.from(
        { length: bins },
        (_, k) => new Complex(real[k] * amplitude, imag[k] * amplitude)
      );
    case 'magnitude':
      return row((k) => Math.hypot(real[k], imag[k]) * amplitude);
    case 'angle':
      return row((k) => Math.atan2(imag[k], real[k]));
    case 'phase':
      return unwrap(row((k) => Math.atan2(imag[k], real[k])));
  }
}

function spectrogramArray(x: number[], options?: SpectrogramOptions): SpectrogramResult {
  const opts = checkOptions('spectrogram', options, SPECTROGRAM_KEYS);
  const samples = toSamples('spectrogram', x);
  if (samples.length === 0) return { magnitude: [], frequencies: [], times: [] };
  const windowSpec = opts.window ?? 'hann';
  const customWin =
    typeof windowSpec !== 'string' && typeof windowSpec[0] !== 'string' ? windowSpec : undefined;
  if (opts.windowSize !== undefined && opts.nperseg !== undefined) {
    throw new TypeError('spectrogram: give windowSize or nperseg, not both');
  }
  const windowSize: i32 =
    opts.windowSize ??
    opts.nperseg ??
    (customWin ? customWin.length : resolvePsdFrameLength(samples.length, undefined));
  if (!Number.isInteger(windowSize) || windowSize < 1) {
    throw new RangeError(
      `spectrogram: windowSize must be an integer of at least 1 (got ${windowSize})`
    );
  }
  const hopSize: i32 =
    opts.hopSize ??
    (opts.noverlap !== undefined
      ? windowSize - opts.noverlap
      : Math.max(1, Math.floor(windowSize / 2)));
  if (!Number.isInteger(hopSize) || hopSize < 1) {
    throw new RangeError(`spectrogram: hopSize must be an integer of at least 1 (got ${hopSize})`);
  }
  const fs: f64 = opts.fs ?? 1;
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`spectrogram: fs must be positive and finite (got ${fs})`);
  }
  const nfftOpt = opts.nfft;
  if (nfftOpt !== undefined && (!Number.isInteger(nfftOpt) || nfftOpt < windowSize)) {
    throw new RangeError(
      `spectrogram: nfft must be an integer >= windowSize (${windowSize}), got ${nfftOpt}`
    );
  }
  const nfft: i32 = nfftOpt ?? nextPowerOf2(windowSize);
  const onesided = opts.onesided ?? true;
  const nFreqs: i32 = onesided ? Math.floor(nfft / 2) + 1 : nfft;

  if (customWin !== undefined && customWin.length !== windowSize) {
    throw new RangeError(
      `spectrogram: custom window length (${customWin.length}) must equal windowSize (${windowSize})`
    );
  }
  const win = isClassicWindow(windowSpec)
    ? windowFunctionCore(windowSize, windowSpec, opts.periodic ?? false)
    : windowSamples('spectrogram', windowSpec, windowSize, opts.periodic ?? false);
  const detrend = opts.detrend ?? false;
  if (detrend !== false) oneOf('spectrogram', 'detrend', detrend, ['constant', 'linear']);
  const mode =
    opts.mode === undefined && opts.scaling === undefined
      ? undefined
      : oneOf('spectrogram', 'mode', opts.mode ?? 'psd', [
          'psd',
          'complex',
          'magnitude',
          'angle',
          'phase',
        ]);
  const scaling = oneOf('spectrogram', 'scaling', opts.scaling ?? 'density', [
    'density',
    'spectrum',
  ]);
  // A Hann window of length 2 is [0, 0]: every frame would have zero magnitude.
  let winPower: f64 = 0;
  for (let i: i32 = 0; i < windowSize; i++) winPower += win[i] * win[i];
  if (!(winPower > 0)) {
    const winLabel = typeof windowSpec === 'string' ? windowSpec : 'custom';
    throw new RangeError(
      `spectrogram: the '${winLabel}' window of length ${windowSize} is all zeros; use another window or more samples`
    );
  }

  const frequencies = onesided
    ? frequencyBins(nfft, fs, true)
    : Array.from({ length: nFreqs }, (_, i) => (i * fs) / nfft);
  const scale = mode === undefined ? 1 : powerScale('spectrogram', win, fs, scaling);
  const realRows: number[][] = [];
  const complexRows: Complex[][] = [];

  // Collect every frame start offset; each frame is an independent FFT.
  const starts: i32[] = [];
  for (let start: i32 = 0; start + windowSize <= samples.length; start += hopSize) {
    starts.push(start);
  }
  const frameCount: i32 = starts.length;
  // Outputs are sized once from the frame count rather than grown with push.
  const magnitude: number[][] = new Array<number[]>(frameCount);
  const times: number[] = new Array<number>(frameCount);
  if (frameCount === 0) {
    return { magnitude, frequencies, times };
  }

  for (let f: i32 = 0; f < frameCount; f++) {
    times[f] = (starts[f] + windowSize / 2) / fs;
  }

  const useExact = (nfft & (nfft - 1)) !== 0;
  // Each frame is an independent FFT of nfft points.
  for (let f: i32 = 0; f < frameCount; f++) {
    const start: i32 = starts[f];
    const real = new Float64Array(nfft);
    const imag = new Float64Array(nfft);
    for (let i: i32 = 0; i < windowSize; i++) real[i] = samples[start + i];
    detrendInPlace(real, windowSize, detrend);
    for (let i: i32 = 0; i < windowSize; i++) real[i] *= win[i];

    const result = useExact
      ? fftExactFloat64(real, imag, false)
      : fftCoreFloat64(real, imag, false);

    const mag: number[] = new Array<number>(nFreqs);
    for (let i: i32 = 0; i < nFreqs; i++) {
      mag[i] = Math.sqrt(result.real[i] ** 2 + result.imag[i] ** 2);
    }
    magnitude[f] = mag;
    if (mode !== undefined) {
      const row = spectrogramRow(mode, result.real, result.imag, nFreqs, nfft, scale, onesided);
      if (isComplexRow(row)) complexRows.push(row);
      else realRows.push(row);
    }
  }
  if (mode === undefined) return { magnitude, frequencies, times };
  const values = mode === 'complex' ? complexRows : realRows;
  return { magnitude, frequencies, times, values };
}

// =============================================================================
// Periodogram (Power Spectral Density)
// =============================================================================

/**
 * Estimate power spectral density using periodogram method.
 *
 * `nfft` can be any positive integer (default: the next power of two). A signal longer
 * than `nfft` is cropped to its first `nfft` samples, as SciPy does.
 *
 * The call that `scipy.signal.periodogram(x, fs)` makes is `{ fs, nfft: x.length,
 * window: 'rect', detrend: 'constant' }`.
 *
 * @param x - Input signal (an array or a typed array)
 * @param opts - {@link PeriodogramOptions}
 * @returns `{ psd: number[], frequencies: number[] }`
 * @throws TypeError if x is not an array or a typed array, or for an unknown option
 * @throws RangeError if nfft is not a positive integer
 */
export const periodogram = /* @__PURE__ */ signalVectorFunction(
  'periodogram',
  ['any', 'any, Object | undefined'],
  periodogramArray
);

/** Options for {@link periodogram}. */
export interface PeriodogramOptions {
  /** DFT length (default: the next power of two). A longer signal is cropped to it. */
  nfft?: i32;
  /** Window name, SciPy tuple such as `['kaiser', 8]`, or window samples (default `'hann'`). */
  window?: SpectralWindow;
  /** DFT-periodic form of a named window, as SciPy uses (default `false`: symmetric). */
  periodic?: boolean;
  /** Sample rate in Hz (default 1). */
  fs?: f64;
  /** `'density'` (units²/Hz, default) or `'spectrum'` (units²). */
  scaling?: SpectralScaling;
  /** Trend removed from the signal (default `false`; SciPy uses `'constant'`). */
  detrend?: SegmentDetrend;
  /** One-sided spectrum (default `true`), or all `nfft` bins in DFT order. */
  onesided?: boolean;
}

function periodogramArray(
  x: number[] | Float64Array,
  options?: PeriodogramOptions
): { psd: number[]; frequencies: number[] } {
  const opts = checkOptions('periodogram', options, [
    'nfft',
    'window',
    'periodic',
    'fs',
    'scaling',
    'detrend',
    'onesided',
  ]);
  // A nested array is not a signal: its rows would be read as NaN samples.
  if (Array.isArray(x) && Array.isArray(x[0])) {
    throw new TypeError('periodogram: signal must be a 1-D array or a typed array');
  }
  const samples = toSamples('periodogram', x);
  // SciPy: an empty signal has an empty spectrum.
  if (samples.length === 0) return { psd: [], frequencies: [] };
  const nfftOpt = opts.nfft;
  if (nfftOpt !== undefined && !(Number.isInteger(nfftOpt) && nfftOpt >= 1)) {
    throw new RangeError(`periodogram: nfft must be a positive integer (got ${nfftOpt})`);
  }
  const nfft: i32 = nfftOpt ?? nextPowerOf2(samples.length);
  // SciPy crops the signal to nfft before the window and the normalisation.
  const seg = nfft < samples.length ? samples.subarray(0, nfft) : samples;
  const n: i32 = seg.length;
  const window = opts.window ?? 'hann';
  const plan = planSegments(
    'periodogram',
    n,
    {
      ...opts,
      nfft,
      nperseg: n,
      noverlap: 0,
      // The classic names keep their own convention for a window of one sample.
      window: isClassicWindow(window)
        ? windowFunctionCore(n, window, opts.periodic ?? false)
        : window,
    },
    { nperseg: n, window: 'hann', periodic: false, detrend: false }
  );
  // A Hann window of length 2 is [0, 0]: no power, so the periodogram would be 0 / 0 (NaN).
  if (!plan.win.some((w) => w !== 0)) {
    throw new RangeError(
      `periodogram: the '${typeof window === 'string' ? window : 'custom'}' window of length ${n} is all zeros; use another window or more samples`
    );
  }
  const { re, frequencies } = averagedCrossSpectrum('periodogram', seg, seg, plan);
  return { psd: re, frequencies };
}
