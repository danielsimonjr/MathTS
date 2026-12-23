/**
 * Shape descriptors of a spectrum — crest, entropy, flatness, kurtosis, skewness (MATLAB Signal
 * Processing and Audio Toolbox) — and the instantaneous frequency and bandwidth of a signal.
 *
 * @packageDocumentation
 */
import { isPlainObject, unwrapRealND } from '../fft-axis-core.js';
import { hilbert } from '../signal-filter-extra.js';
import { unwrap } from '../filters/smoothing-extra.js';
import { pspectrum } from '../time-frequency.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { windowSamples, type SpectralWindow } from '../spectral/averaged-spectrum.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Options of the spectral shape descriptors. */
export interface SpectralShapeOptions {
  /**
   * Window of each frame of a signal (default: a periodic Hamming window of `nperseg` samples).
   */
  window?: SpectralWindow;
  /** Frame length in samples (default `round(0.03 fs)`, 30 ms). */
  nperseg?: number;
  /** Samples that two frames share (default `round(0.02 fs)`, 20 ms). */
  noverlap?: number;
  /** DFT length (default: the frame length). */
  nfft?: number;
  /** Frequency range that is analysed (default: the whole spectrum). */
  freqRange?: readonly [number, number];
  /** Spectrum of a signal frame: `|X|²` (`'power'`, default) or `|X|` (`'magnitude'`). */
  spectrumType?: 'power' | 'magnitude';
}

/** Result of {@link spectralCrest}, one value per frame. */
export interface SpectralCrestResult {
  /** Ratio of the maximum to the mean of the spectrum. */
  crest: number[];
  /** Maximum of the spectrum. */
  peak: number[];
  /** Arithmetic mean of the spectrum. */
  mean: number[];
}

/** Result of {@link spectralFlatness}, one value per frame. */
export interface SpectralFlatnessResult {
  /** Ratio of the geometric to the arithmetic mean, in `[0, 1]`. */
  flatness: number[];
  /** Arithmetic mean of the spectrum. */
  arithmeticMean: number[];
  /** Geometric mean of the spectrum. */
  geometricMean: number[];
}

/** Centroid and spread of a spectrum, one value per frame. */
export interface SpectralMoments {
  /** Mean frequency. */
  centroid: number[];
  /** Standard deviation of the frequency. */
  spread: number[];
}

/** Result of {@link spectralKurtosis}. */
export interface SpectralKurtosisResult extends SpectralMoments {
  /** Fourth standardized moment (3 for a Gaussian shape). */
  kurtosis: number[];
}

/** Result of {@link spectralSkewness}. */
export interface SpectralSkewnessResult extends SpectralMoments {
  /** Third standardized moment. */
  skewness: number[];
}

interface Frames {
  frames: number[][];
  f: number[];
}

/** Spectra of a signal (scalar `f`) or the given spectra (vector `f`), inside the range. */
function spectra(
  fn: string,
  x: unknown,
  f: unknown,
  opts: SpectralShapeOptions | undefined
): Frames {
  const o = checkOptions(fn, opts, [
    'window',
    'nperseg',
    'noverlap',
    'nfft',
    'freqRange',
    'spectrumType',
  ]);
  const all = typeof f === 'number' ? signalSpectra(fn, x, f, o) : givenSpectra(fn, x, f, o);
  if (o.freqRange === undefined) return all;
  const [lo, hi] = numberInterval(fn, 'freqRange', o.freqRange);
  const keep = all.f.map((v) => v >= lo && v <= hi);
  const pick = (row: readonly number[]): number[] => row.filter((_, i) => keep[i]);
  const range = { f: pick(all.f), frames: all.frames.map(pick) };
  if (range.f.length < 2) {
    throw new RangeError(`${fn}: freqRange must hold at least 2 frequencies of the spectrum`);
  }
  return range;
}

function givenSpectra(
  fn: string,
  x: unknown,
  f: unknown,
  o: Partial<SpectralShapeOptions>
): Frames {
  for (const key of ['window', 'nperseg', 'noverlap', 'nfft', 'spectrumType'] as const) {
    if (o[key] !== undefined) {
      throw new RangeError(`${fn}: option '${key}' applies to a signal, not to a spectrum`);
    }
  }
  const frequencies = finiteSignal(fn, f, 'f', 2);
  const { shape, data } = unwrapRealND(fn, x);
  const cols = shape[shape.length - 1];
  if (shape.length > 2 || cols !== frequencies.length) {
    throw new RangeError(
      `${fn}: a spectrum must have one value per frequency (${frequencies.length}); rows are frames`
    );
  }
  if (!data.every((v) => v >= 0 && Number.isFinite(v))) {
    throw new RangeError(`${fn}: a spectrum must be finite and not negative`);
  }
  const rows = data.length / cols;
  return {
    f: frequencies,
    frames: Array.from({ length: rows }, (_, r) =>
      Array.from(data.subarray(r * cols, (r + 1) * cols))
    ),
  };
}

function signalSpectra(
  fn: string,
  x: unknown,
  fsInput: number,
  o: Partial<SpectralShapeOptions>
): Frames {
  const fs = positiveNumber(fn, 'f', fsInput);
  const samples = finiteSignal(fn, x);
  const given =
    o.window !== undefined && typeof o.window !== 'string' && typeof o.window[0] === 'number'
      ? o.window.length
      : undefined;
  const nperseg = o.nperseg ?? given ?? Math.round(0.03 * fs);
  if (nperseg < 2 && o.nperseg === undefined) {
    throw new RangeError(
      `${fn}: the default frame of 30 ms has ${nperseg} samples at f = ${fs}; give nperseg`
    );
  }
  integerInRange(fn, 'nperseg', nperseg, 2);
  if (nperseg > samples.length) {
    throw new RangeError(
      `${fn}: the frame length (${nperseg}) exceeds the signal length (${samples.length})`
    );
  }
  const fallback = o.nperseg === undefined && given === undefined ? 0.02 * fs : (nperseg * 2) / 3;
  const noverlap = integerInRange(
    fn,
    'noverlap',
    o.noverlap ?? Math.min(nperseg - 1, Math.round(fallback)),
    0,
    nperseg - 1
  );
  const nfft = integerInRange(fn, 'nfft', o.nfft ?? nperseg, nperseg);
  const type = oneOf(fn, 'spectrumType', o.spectrumType ?? 'power', ['power', 'magnitude']);
  const win = windowSamples(fn, o.window ?? 'hamming', nperseg, true);
  const bins = Math.floor(nfft / 2) + 1;
  const frames: number[][] = [];
  for (let start = 0; start + nperseg <= samples.length; start += nperseg - noverlap) {
    const frame = new Float64Array(nfft);
    for (let i = 0; i < nperseg; i++) frame[i] = samples[start + i] * win[i];
    const X = fftExactFloat64(frame, undefined, false);
    frames.push(
      Array.from({ length: bins }, (_, k) => {
        const power = X.real[k] ** 2 + X.imag[k] ** 2;
        return type === 'power' ? power : Math.sqrt(power);
      })
    );
  }
  return { frames, f: Array.from({ length: bins }, (_, k) => (k * fs) / nfft) };
}

const total = (v: readonly number[]): number => v.reduce((s, e) => s + e, 0);

/**
 * Spectral crest: maximum over mean of the spectrum — MATLAB `spectralCrest`.
 *
 * @param x - Signal when `f` is a number; a spectrum, or a matrix with one spectrum per row, when
 *   `f` is a vector
 * @param f - Sample rate of the signal, or the frequencies of the spectrum
 * @param opts - {@link SpectralShapeOptions}. The spectrum of a signal frame is `|X|²` of the
 *   one-sided DFT, with no factor of 2
 * @returns `{ crest, peak, mean }`, one value per frame
 * @example
 * spectralCrest([1, 2, 3], [0, 1, 2]).crest; // [1.5]
 */
export function spectralCrest(
  x: unknown,
  f: number | SignalInput,
  opts?: SpectralShapeOptions
): SpectralCrestResult {
  const { frames } = spectra('spectralCrest', x, f, opts);
  const peak = frames.map((s) => Math.max(...s));
  const mean = frames.map((s) => total(s) / s.length);
  return { crest: peak.map((p, i) => p / mean[i]), peak, mean };
}

/**
 * Spectral entropy, `-sum(p log p) / log(n)` with `p` the spectrum scaled to the sum 1 over its
 * `n` bins — MATLAB `spectralEntropy`. It is 1 for a flat spectrum and 0 for a single line.
 *
 * @param x - Input as for {@link spectralCrest}
 * @param f - Sample rate of the signal, or the frequencies of the spectrum
 * @param opts - {@link SpectralShapeOptions}
 * @returns One value per frame
 */
export function spectralEntropy(
  x: unknown,
  f: number | SignalInput,
  opts?: SpectralShapeOptions
): number[] {
  return spectra('spectralEntropy', x, f, opts).frames.map((s) => {
    const sum = total(s);
    if (sum === 0) return NaN;
    const h = s.reduce((acc, v) => (v === 0 ? acc : acc - (v / sum) * Math.log(v / sum)), 0);
    return h / Math.log(s.length);
  });
}

/**
 * Spectral flatness: geometric over arithmetic mean of the spectrum — MATLAB `spectralFlatness`.
 *
 * @param x - Input as for {@link spectralCrest}
 * @param f - Sample rate of the signal, or the frequencies of the spectrum
 * @param opts - {@link SpectralShapeOptions}
 * @returns `{ flatness, arithmeticMean, geometricMean }`, one value per frame
 */
export function spectralFlatness(
  x: unknown,
  f: number | SignalInput,
  opts?: SpectralShapeOptions
): SpectralFlatnessResult {
  const { frames } = spectra('spectralFlatness', x, f, opts);
  const arithmeticMean = frames.map((s) => total(s) / s.length);
  const geometricMean = frames.map((s) => Math.exp(total(s.map(Math.log)) / s.length));
  return {
    flatness: geometricMean.map((g, i) => g / arithmeticMean[i]),
    arithmeticMean,
    geometricMean,
  };
}

/** Centroid, spread and standardized moment of order `order` of each spectrum. */
function moments({ frames, f }: Frames, order: 3 | 4): SpectralMoments & { value: number[] } {
  const centroid: number[] = [];
  const spread: number[] = [];
  const value: number[] = [];
  for (const s of frames) {
    const sum = total(s);
    const mu = total(s.map((v, i) => v * f[i])) / sum;
    const sigma = Math.sqrt(total(s.map((v, i) => v * (f[i] - mu) ** 2)) / sum);
    centroid.push(mu);
    spread.push(sigma);
    value.push(total(s.map((v, i) => v * ((f[i] - mu) / sigma) ** order)) / sum);
  }
  return { centroid, spread, value };
}

/**
 * Spectral kurtosis: fourth standardized moment of the spectrum about its centroid — MATLAB
 * `spectralKurtosis`.
 *
 * @param x - Input as for {@link spectralCrest}
 * @param f - Sample rate of the signal, or the frequencies of the spectrum
 * @param opts - {@link SpectralShapeOptions}
 * @returns `{ kurtosis, spread, centroid }`, one value per frame
 */
export function spectralKurtosis(
  x: unknown,
  f: number | SignalInput,
  opts?: SpectralShapeOptions
): SpectralKurtosisResult {
  const { value, spread, centroid } = moments(spectra('spectralKurtosis', x, f, opts), 4);
  return { kurtosis: value, spread, centroid };
}

/**
 * Spectral skewness: third standardized moment of the spectrum about its centroid — MATLAB
 * `spectralSkewness`.
 *
 * @param x - Input as for {@link spectralCrest}
 * @param f - Sample rate of the signal, or the frequencies of the spectrum
 * @param opts - {@link SpectralShapeOptions}
 * @returns `{ skewness, spread, centroid }`, one value per frame
 */
export function spectralSkewness(
  x: unknown,
  f: number | SignalInput,
  opts?: SpectralShapeOptions
): SpectralSkewnessResult {
  const { value, spread, centroid } = moments(spectra('spectralSkewness', x, f, opts), 3);
  return { skewness: value, spread, centroid };
}

/** Time-frequency distribution, such as the result of `pspectrum(x, { type: 'spectrogram' })`. */
export interface TimeFrequencyDistribution {
  /** Power, `[frame][frequency]`. */
  power: readonly (readonly number[])[];
  /** Frequency of each column. */
  frequencies: SignalInput;
  /** Time of each row. */
  times: SignalInput;
}

/** Options for {@link instfreq}. */
export interface InstfreqOptions {
  /** Sample rate of a signal input in Hz (default 1). */
  fs?: number;
  /**
   * `'tfmoment'` (default): first moment of the power spectrogram of `pspectrum`. `'hilbert'`:
   * derivative of the phase of the analytic signal.
   */
  method?: 'tfmoment' | 'hilbert';
  /** Frequency range of the moment (default: all frequencies). */
  frequencyLimits?: readonly [number, number];
}

/** Options for {@link instbw}. */
export interface InstbwOptions {
  /** Sample rate of a signal input in Hz (default 1). */
  fs?: number;
  /** Frequency range of the moments (default: all frequencies). */
  frequencyLimits?: readonly [number, number];
  /** Factor that multiplies the bandwidth (default 1). */
  scaleFactor?: number;
}

/** Instantaneous frequency and the times of its samples. */
export interface InstfreqResult {
  /** Instantaneous frequency in the unit of `fs`. */
  frequency: number[];
  /** Time of each sample. */
  times: number[];
}

/** Instantaneous bandwidth and the times of its samples. */
export interface InstbwResult {
  /** Instantaneous bandwidth in the unit of `fs`. */
  bandwidth: number[];
  /** Time of each sample. */
  times: number[];
}

/** Mean and standard deviation of the frequency in each frame of a distribution. */
function conditionalMoments(
  fn: string,
  x: unknown,
  fs: number | undefined,
  limits: readonly [number, number] | undefined
): { mean: number[]; deviation: number[]; times: number[] } {
  let distribution: { power: unknown; frequencies: unknown; times: unknown };
  if (isPlainObject(x) && 'power' in x) {
    if (fs !== undefined) throw new RangeError(`${fn}: fs applies to a signal input only`);
    distribution = { power: x.power, frequencies: x.frequencies, times: x.times };
  } else {
    const samples = finiteSignal(fn, x, 'x', 4);
    const { power, frequencies, times } = pspectrum(samples, {
      type: 'spectrogram',
      fs: positiveNumber(fn, 'fs', fs ?? 1),
    });
    distribution = { power, frequencies, times };
  }
  const { frames, f } = spectra(
    fn,
    distribution.power,
    finiteSignal(fn, distribution.frequencies, 'frequencies', 2),
    limits === undefined ? undefined : { freqRange: limits }
  );
  const times = finiteSignal(fn, distribution.times, 'times');
  if (times.length !== frames.length) {
    throw new RangeError(`${fn}: the distribution must have one row per time`);
  }
  const { centroid, spread } = moments({ frames, f }, 3);
  return { mean: centroid, deviation: spread, times };
}

/**
 * Instantaneous frequency — MATLAB `instfreq`.
 *
 * `'tfmoment'` gives the first conditional moment of the spectrogram, one value per frame.
 * `'hilbert'` gives `fs / (2 pi)` times the difference of the unwrapped phase of the analytic
 * signal, one value fewer than the signal has, at the later sample of each pair.
 *
 * @param x - Real signal, or a {@link TimeFrequencyDistribution} (`'tfmoment'` only)
 * @param opts - {@link InstfreqOptions}
 * @returns `{ frequency, times }`
 */
export function instfreq(
  x: SignalInput | TimeFrequencyDistribution,
  opts?: InstfreqOptions
): InstfreqResult {
  const o = checkOptions('instfreq', opts, ['fs', 'method', 'frequencyLimits']);
  const method = oneOf('instfreq', 'method', o.method ?? 'tfmoment', ['tfmoment', 'hilbert']);
  if (method === 'tfmoment') {
    const { mean, times } = conditionalMoments('instfreq', x, o.fs, o.frequencyLimits);
    return { frequency: mean, times };
  }
  if (o.frequencyLimits !== undefined) {
    throw new RangeError("instfreq: frequencyLimits applies to method 'tfmoment' only");
  }
  const fs = positiveNumber('instfreq', 'fs', o.fs ?? 1);
  const samples = finiteSignal('instfreq', x, 'x', 2);
  const phase = unwrap(hilbert(samples).map((z) => Math.atan2(z.im, z.re)));
  const frequency = phase.slice(1).map((v, i) => ((v - phase[i]) * fs) / (2 * Math.PI));
  return { frequency, times: frequency.map((_, i) => (i + 1) / fs) };
}

/**
 * Instantaneous bandwidth — MATLAB `instbw`: the standard deviation of the frequency in each
 * frame of the spectrogram, times `scaleFactor`.
 *
 * @param x - Real signal, or a {@link TimeFrequencyDistribution}
 * @param opts - {@link InstbwOptions}
 * @returns `{ bandwidth, times }`
 */
export function instbw(
  x: SignalInput | TimeFrequencyDistribution,
  opts?: InstbwOptions
): InstbwResult {
  const o = checkOptions('instbw', opts, ['fs', 'frequencyLimits', 'scaleFactor']);
  const factor = positiveNumber('instbw', 'scaleFactor', o.scaleFactor ?? 1);
  const { deviation, times } = conditionalMoments('instbw', x, o.fs, o.frequencyLimits);
  return { bandwidth: deviation.map((v) => v * factor), times };
}
