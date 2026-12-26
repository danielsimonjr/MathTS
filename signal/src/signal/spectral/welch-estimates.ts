/**
 * Welch power and cross spectra with the defaults of SciPy (`welch`) and MATLAB (`pwelch`, `cpsd`,
 * `tfestimate`), and the Wolfram Language `PeriodogramArray`.
 *
 * The sample rate `fs` defaults to 1 everywhere, so a frequency is in cycles per sample. MATLAB
 * uses rad/sample when it has no sample rate: pass `fs: 2 * Math.PI` for the same numbers.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { unwrapComplexND } from '../fft-axis-core.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import {
  AVERAGED_SPECTRUM_KEYS,
  averagedCrossSpectrum,
  planSegments,
  windowSamples,
  type AveragedSpectrumOptions,
  type SegmentDefaults,
  type SpectralWindow,
} from './averaged-spectrum.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from './spectral-options.js';

/** Power spectral density (or power spectrum) and its frequencies. */
export interface PowerSpectrumResult {
  /** Density in units²/Hz, or power in units² for `scaling: 'spectrum'`. */
  psd: number[];
  /** Frequency of each bin in the unit of `fs`. */
  frequencies: number[];
}

/** Complex cross spectral density and its frequencies. */
export interface CrossSpectrumResult {
  /** Cross spectral density `X · conj(Y)`. */
  csd: Complex[];
  /** Frequency of each bin in the unit of `fs`. */
  frequencies: number[];
}

/** Options for {@link tfestimate}. */
export interface TfestimateOptions extends Omit<AveragedSpectrumOptions, 'scaling'> {
  /**
   * `'H1'` (default) is `Pyx / Pxx`, unbiased for noise at the output; `'H2'` is `Pyy / Pxy`,
   * unbiased for noise at the input.
   */
  estimator?: 'H1' | 'H2';
}

/** Transfer function estimate and its frequencies. */
export interface TfestimateResult {
  /** Complex transfer function from the input to the output. */
  h: Complex[];
  /** Frequency of each bin in the unit of `fs`. */
  frequencies: number[];
}

/** Next power of two that is at least `n` and at least 256, the MATLAB default DFT length. */
export function matlabDftLength(n: number): number {
  return Math.max(256, 2 ** Math.ceil(Math.log2(n)));
}

/** MATLAB layout: eight half-overlapped Hamming segments, no detrend. */
function matlabDefaults(n: number): SegmentDefaults {
  return {
    nperseg: Math.max(1, Math.floor(n / 4.5)),
    nfft: matlabDftLength,
    window: 'hamming',
    periodic: false,
    detrend: false,
  };
}

/**
 * Power spectral density by Welch's method with the defaults of `scipy.signal.welch`: a periodic
 * Hann window of `min(256, x.length)` samples, half overlap, and the mean of each segment removed.
 *
 * @param x - Real signal
 * @param opts - {@link AveragedSpectrumOptions}
 * @returns `{ psd, frequencies }`
 * @throws RangeError if `nperseg` exceeds the signal length (SciPy shortens it with a warning)
 * @example
 * const { psd, frequencies } = welch(x, { fs: 1000, nperseg: 128, average: 'median' });
 */
export function welch(x: SignalInput, opts?: AveragedSpectrumOptions): PowerSpectrumResult {
  const o = checkOptions('welch', opts, AVERAGED_SPECTRUM_KEYS);
  const samples = finiteSignal('welch', x);
  const plan = planSegments('welch', samples.length, o, {
    nperseg: Math.min(256, samples.length),
    window: 'hann',
    periodic: true,
    detrend: 'constant',
  });
  const { re, frequencies } = averagedCrossSpectrum('welch', samples, samples, plan);
  return { psd: re, frequencies };
}

/**
 * Power spectral density by Welch's method with the defaults of MATLAB `pwelch`: eight segments
 * with half overlap (`nperseg = floor(n / 4.5)`), a symmetric Hamming window, no detrend, and a
 * DFT of `max(256, nextpow2)` points.
 *
 * @param x - Real signal
 * @param opts - {@link AveragedSpectrumOptions}; `fs: 2 * Math.PI` gives the rad/sample output
 *   that MATLAB returns without a sample rate
 * @returns `{ psd, frequencies }`
 */
export function pwelch(x: SignalInput, opts?: AveragedSpectrumOptions): PowerSpectrumResult {
  const o = checkOptions('pwelch', opts, AVERAGED_SPECTRUM_KEYS);
  const samples = finiteSignal('pwelch', x);
  const plan = planSegments('pwelch', samples.length, o, matlabDefaults(samples.length));
  const { re, frequencies } = averagedCrossSpectrum('pwelch', samples, samples, plan);
  return { psd: re, frequencies };
}

function signalPair(fn: string, x: SignalInput, y: SignalInput): [number[], number[]] {
  const a = finiteSignal(fn, x, 'x');
  const b = finiteSignal(fn, y, 'y');
  if (a.length !== b.length) {
    throw new RangeError(`${fn}: x and y must have the same length (${a.length} and ${b.length})`);
  }
  return [a, b];
}

/**
 * Complex cross power spectral density with the defaults of MATLAB `cpsd` (see {@link pwelch}).
 *
 * The convention is that of MATLAB: `Pxy = X · conj(Y)`, the transform of
 * `Rxy(m) = E{x(n + m) conj(y(n))}`. SciPy `csd(x, y)` is the conjugate of it.
 *
 * @param x - First real signal
 * @param y - Second real signal of the same length
 * @param opts - {@link AveragedSpectrumOptions}
 * @returns `{ csd, frequencies }` with one `Complex` value per bin
 */
export function cpsd(
  x: SignalInput,
  y: SignalInput,
  opts?: AveragedSpectrumOptions
): CrossSpectrumResult {
  const o = checkOptions('cpsd', opts, AVERAGED_SPECTRUM_KEYS);
  const [a, b] = signalPair('cpsd', x, y);
  const plan = planSegments('cpsd', a.length, o, matlabDefaults(a.length));
  const { re, im, frequencies } = averagedCrossSpectrum('cpsd', a, b, plan);
  return { csd: re.map((r, k) => new Complex(r, im[k])), frequencies };
}

/**
 * Transfer function from input `x` to output `y`, estimated from averaged spectra — MATLAB
 * `tfestimate`. The segment defaults are those of {@link pwelch}.
 *
 * @param x - Real input signal
 * @param y - Real output signal of the same length
 * @param opts - {@link TfestimateOptions}
 * @returns `{ h, frequencies }`
 */
export function tfestimate(
  x: SignalInput,
  y: SignalInput,
  opts?: TfestimateOptions
): TfestimateResult {
  const { estimator = 'H1', ...segments } = checkOptions('tfestimate', opts, [
    'fs',
    'nperseg',
    'noverlap',
    'nfft',
    'window',
    'periodic',
    'detrend',
    'onesided',
    'average',
    'estimator',
  ]);
  const kind = oneOf('tfestimate', 'estimator', estimator, ['H1', 'H2']);
  const [a, b] = signalPair('tfestimate', x, y);
  const plan = planSegments('tfestimate', a.length, segments, matlabDefaults(a.length));
  const cross = averagedCrossSpectrum('tfestimate', b, a, plan); // Pyx
  const ref = kind === 'H1' ? a : b;
  const auto = averagedCrossSpectrum('tfestimate', ref, ref, plan).re;
  const h = cross.re.map((re, k) => {
    const im = cross.im[k];
    if (kind === 'H1') return new Complex(re / auto[k], im / auto[k]);
    // Pyy / Pxy with Pxy = conj(Pyx): multiply by Pyx and divide by |Pyx|².
    const scale = auto[k] / (re * re + im * im);
    return new Complex(re * scale, im * scale);
  });
  return { h, frequencies: cross.frequencies };
}

/** Window of {@link PeriodogramArray}: a named or sampled window, or a function on `[-1/2, 1/2]`. */
export type PartitionWindow = SpectralWindow | ((t: number) => number);

/**
 * Samples of a partition window. A function is evaluated on `n` equally spaced points of
 * `[-1/2, 1/2]`, as the Wolfram Language samples a window function.
 */
export function partitionWindow(
  fn: string,
  window: PartitionWindow | undefined,
  n: number
): number[] {
  if (window === undefined) return new Array<number>(n).fill(1);
  if (typeof window !== 'function') return windowSamples(fn, window, n, false);
  return Array.from({ length: n }, (_, i) => {
    const v = window(n === 1 ? 0 : i / (n - 1) - 0.5);
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new TypeError(`${fn}: the window function must return finite numbers`);
    }
    return v;
  });
}

/**
 * Power spectrum of `list` as the Wolfram Language `PeriodogramArray` gives it: the squared
 * magnitude of the unitary DFT (`Fourier`), with no window and no one-sided folding. Entry `k`
 * belongs to the frequency `k / n` cycles per sample.
 *
 * With a partition length `n` the result is the mean over the partitions `list[j d .. j d + n)`.
 *
 * @param list - Real or complex samples
 * @param n - Partition length (default: the whole list)
 * @param d - Partition offset (default `n`, no overlap)
 * @param window - Window that multiplies each partition (default: none)
 * @returns `n` power values
 * @example
 * PeriodogramArray([1, 0, 0, 0]); // [0.25, 0.25, 0.25, 0.25]
 */
export function PeriodogramArray(
  list: unknown,
  n?: number,
  d?: number,
  window?: PartitionWindow
): number[] {
  const fn = 'PeriodogramArray';
  const { shape, re, im } = unwrapComplexND(fn, list);
  if (shape.length !== 1) throw new RangeError(`${fn}: the data must be a 1-D list`);
  const total = shape[0];
  if (total === 0) throw new RangeError(`${fn}: the data must not be empty`);
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: the data must be finite`);
  }
  const length = integerInRange(fn, 'n', n ?? total, 1, total);
  const offset = integerInRange(fn, 'd', d ?? length, 1);
  const win = partitionWindow(fn, window, length);
  const out = new Array<number>(length).fill(0);
  let count = 0;
  for (let start = 0; start + length <= total; start += offset, count++) {
    const real = Float64Array.from(win, (w, i) => w * re[start + i]);
    const imag = Float64Array.from(win, (w, i) => w * im[start + i]);
    const X = fftExactFloat64(real, imag, false);
    for (let k = 0; k < length; k++) out[k] += X.real[k] ** 2 + X.imag[k] ** 2;
  }
  return out.map((v) => v / (length * count));
}
