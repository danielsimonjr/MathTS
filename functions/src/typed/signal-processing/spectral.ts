import { signalVectorFunction, unaryVectorTransform } from '../../shared/vector-transform.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { nextPowerOf2, resolvePsdFrameLength } from './helpers.js';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import { fftCoreFloat64, fftExactFloat64 } from '../../signal/transforms/fft-core-f64.js';
import { windowFunctionCore } from '../../signal/spectral/spectral-segments.js';
import { windowFunction } from './windows.js';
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
 * @param x - Input signal
 * @param opts - { windowSize, hopSize, window }
 * @returns `{ magnitude: number[][], frequencies: number[], times: number[] }`
 * @throws TypeError if `x` has an unsupported shape or contains an invalid sample
 * @throws RangeError if the window has no power (a Hann window of length 2 is all zeros)
 */
export const spectrogram = /* @__PURE__ */ signalVectorFunction(
  'spectrogram',
  ['any', 'any, Object | undefined'],
  spectrogramArray
);

function spectrogramArray(
  x: number[],
  opts?: {
    windowSize?: i32;
    hopSize?: i32;
    noverlap?: i32;
    nfft?: i32;
    fs?: f64;
    onesided?: boolean;
    periodic?: boolean;
    window?: string | readonly number[];
  }
): { magnitude: number[][]; frequencies: number[]; times: number[] } {
  const samples = toSamples('spectrogram', x);
  if (samples.length === 0) return { magnitude: [], frequencies: [], times: [] };
  const customWin =
    opts?.window !== undefined && typeof opts.window !== 'string' ? opts.window : undefined;
  const windowSize: i32 =
    opts?.windowSize ??
    (customWin ? customWin.length : resolvePsdFrameLength(samples.length, undefined));
  if (!Number.isInteger(windowSize) || windowSize < 1) {
    throw new RangeError(
      `spectrogram: windowSize must be an integer of at least 1 (got ${windowSize})`
    );
  }
  const hopSize: i32 =
    opts?.hopSize ??
    (opts?.noverlap !== undefined
      ? windowSize - opts.noverlap
      : Math.max(1, Math.floor(windowSize / 2)));
  if (!Number.isInteger(hopSize) || hopSize < 1) {
    throw new RangeError(`spectrogram: hopSize must be an integer of at least 1 (got ${hopSize})`);
  }
  const fs: f64 = opts?.fs ?? 1;
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`spectrogram: fs must be positive and finite (got ${fs})`);
  }
  const nfftOpt = opts?.nfft;
  if (nfftOpt !== undefined && (!Number.isInteger(nfftOpt) || nfftOpt < windowSize)) {
    throw new RangeError(
      `spectrogram: nfft must be an integer >= windowSize (${windowSize}), got ${nfftOpt}`
    );
  }
  const nfft: i32 = nfftOpt ?? nextPowerOf2(windowSize);
  const onesided = opts?.onesided ?? true;
  const nFreqs: i32 = onesided ? Math.floor(nfft / 2) + 1 : nfft;

  let win: number[];
  if (customWin !== undefined) {
    if (customWin.length !== windowSize) {
      throw new RangeError(
        `spectrogram: custom window length (${customWin.length}) must equal windowSize (${windowSize})`
      );
    }
    win = Array.from(customWin);
  } else {
    const winType = typeof opts?.window === 'string' ? opts.window : 'hann';
    win = opts?.periodic
      ? windowFunctionCore(windowSize, winType, true)
      : windowFunction(windowSize, winType);
  }
  // A Hann window of length 2 is [0, 0]: every frame would have zero magnitude.
  let winPower: f64 = 0;
  for (let i: i32 = 0; i < windowSize; i++) winPower += win[i] * win[i];
  if (!(winPower > 0)) {
    const winLabel = typeof opts?.window === 'string' ? opts.window : 'hann';
    throw new RangeError(
      `spectrogram: the '${winLabel}' window of length ${windowSize} is all zeros; use another window or more samples`
    );
  }

  const frequencies: number[] = Array.from({ length: nFreqs }, (_, i) => (i * fs) / nfft);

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
    for (let i: i32 = 0; i < windowSize; i++) {
      real[i] = samples[start + i] * win[i];
    }

    const result = useExact
      ? fftExactFloat64(real, imag, false)
      : fftCoreFloat64(real, imag, false);

    const mag: number[] = new Array<number>(nFreqs);
    for (let i: i32 = 0; i < nFreqs; i++) {
      mag[i] = Math.sqrt(result.real[i] ** 2 + result.imag[i] ** 2);
    }
    magnitude[f] = mag;
  }

  return { magnitude, frequencies, times };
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
 * @param x - Input signal (an array or a typed array)
 * @param opts - { nfft, window }
 * @returns `{ psd: number[], frequencies: number[] }`
 * @throws TypeError if x is not an array or a typed array
 * @throws RangeError if nfft is not a positive integer
 */
export const periodogram = /* @__PURE__ */ signalVectorFunction(
  'periodogram',
  ['any', 'any, Object | undefined'],
  periodogramArray
);

function periodogramArray(
  x: number[] | Float64Array,
  opts?: { nfft?: i32; window?: string }
): { psd: number[]; frequencies: number[] } {
  // A nested array is not a signal: its rows would be read as NaN samples.
  if (Array.isArray(x) && Array.isArray(x[0])) {
    throw new TypeError('periodogram: signal must be a 1-D array or a typed array');
  }
  const samples = toSamples('periodogram', x);
  // SciPy: an empty signal has an empty spectrum.
  if (samples.length === 0) return { psd: [], frequencies: [] };
  const nfftOpt = opts?.nfft;
  if (nfftOpt !== undefined && !(Number.isInteger(nfftOpt) && nfftOpt >= 1)) {
    throw new RangeError(`periodogram: nfft must be a positive integer (got ${nfftOpt})`);
  }
  const nfft: i32 = nfftOpt ?? nextPowerOf2(samples.length);
  // SciPy crops the signal to nfft before the window and the normalisation.
  const seg = nfft < samples.length ? samples.subarray(0, nfft) : samples;
  const n: i32 = seg.length;
  const winType = opts?.window ?? 'hann';

  const win = windowFunction(n, winType);
  let winPower: f64 = 0;
  for (let i: i32 = 0; i < n; i++) winPower += win[i] * win[i];
  winPower /= n;
  // A Hann window of length 2 is [0, 0]: no power, so the periodogram would be 0 / 0 (NaN).
  if (!(winPower > 0)) {
    throw new RangeError(
      `periodogram: the '${winType}' window of length ${n} is all zeros; use another window or more samples`
    );
  }

  const real = new Float64Array(nfft);
  const imag = new Float64Array(nfft);
  for (let i: i32 = 0; i < n; i++) {
    real[i] = seg[i] * win[i];
  }

  // Any length: nfft need not be a power of two.
  const result = fftExactFloat64(real, imag, false);

  const nFreqs: i32 = Math.floor(nfft / 2) + 1;
  const psd: number[] = new Array<number>(nFreqs);
  const frequencies: number[] = new Array<number>(nFreqs);

  for (let i: i32 = 0; i < nFreqs; i++) {
    const power: f64 = (result.real[i] ** 2 + result.imag[i] ** 2) / (n * winPower);
    psd[i] = i > 0 && i < nfft / 2 ? 2 * power : power;
    frequencies[i] = i / nfft;
  }

  return { psd, frequencies };
}
