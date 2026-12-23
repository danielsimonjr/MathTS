/**
 * Wavelet coherence (`wcoherence`) and the wavelet synchrosqueezed transform (`wsst`).
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import {
  coneOfInfluence,
  filterRow,
  paddedSpectrum,
  scaleRange,
  waveletSpectrum,
} from './analytic-cwt.js';

/** Options for {@link wcoherence}. */
export interface WcoherenceOptions {
  /** Sampling frequency (default 1). */
  samplingFrequency?: number;
  /** Number of scales per octave (default 12). */
  voicesPerOctave?: number;
  /** Number of scales that the smoothing averages (default: the number per octave). */
  scalesToSmooth?: number;
  /** Lowest and highest frequency (default: what the length of the signals permits). */
  frequencyLimits?: readonly [number, number];
}

/** Result of {@link wcoherence}; each matrix has one row per frequency. */
export interface WcoherenceResult {
  /** Magnitude-squared coherence in `[0, 1]`. */
  coherence: number[][];
  /** Phase of the smoothed cross spectrum in radians: positive where `x` leads. */
  phase: number[][];
  /** Center frequencies, from the highest to the lowest. */
  frequencies: number[];
  /** Cone of influence, as for {@link cwt}. */
  coi: number[];
}

/** Smooth each row with the Gaussian `exp(-(s ω)² / 4)` and then average adjacent rows. */
function smooth(rows: Float64Array[], scales: readonly number[], width: number): Float64Array[] {
  const n = rows[0].length;
  const inTime = rows.map((row, r) => {
    const { real, imag } = fftExactFloat64(row);
    for (let k = 0; k < n; k++) {
      const w = (2 * Math.PI * Math.min(k, n - k)) / n;
      const g = Math.exp(-((scales[r] * w) ** 2) / 4);
      real[k] *= g;
      imag[k] *= g;
    }
    return fftExactFloat64(real, imag, true).real;
  });
  const before = (width - 1) >> 1;
  return inTime.map((_, r) => {
    const out = new Float64Array(n);
    for (let i = r - before; i < r - before + width; i++) {
      const row = inTime[i];
      if (row !== undefined) for (let t = 0; t < n; t++) out[t] += row[t] / width;
    }
    return out;
  });
}

/**
 * Magnitude-squared wavelet coherence of two signals, matching MATLAB `[wcoh, wcs, f, coi] =
 * wcoherence(x, y, fs)`: where in time and frequency the signals have a constant phase relation.
 *
 * The transforms use the analytic Morlet wavelet. The products of the coefficients, divided by the
 * scale, are smoothed in time and over the scales (Torrence and Webster 1999); without smoothing the
 * coherence would be 1 everywhere.
 *
 * @param x - First signal, at least 4 samples
 * @param y - Second signal of the same length
 * @param opts - {@link WcoherenceOptions}
 */
export function wcoherence(
  x: SignalInput,
  y: SignalInput,
  opts?: WcoherenceOptions
): WcoherenceResult {
  const fn = 'wcoherence';
  const o = checkOptions(fn, opts, [
    'samplingFrequency',
    'voicesPerOctave',
    'scalesToSmooth',
    'frequencyLimits',
  ]);
  const [a, b] = [finiteSignal(fn, x, 'x', 4), finiteSignal(fn, y, 'y', 4)];
  if (a.length !== b.length) throw new RangeError(`${fn}: x and y must have the same length`);
  const fs = positiveNumber(fn, 'samplingFrequency', o.samplingFrequency ?? 1);
  const voices = integerInRange(fn, 'voicesPerOctave', o.voicesPerOctave ?? 12, 1, 48);
  const width = integerInRange(fn, 'scalesToSmooth', o.scalesToSmooth ?? voices, 1, 1000);
  const w = waveletSpectrum('amor');
  const scales = scaleRange(fn, w, a.length, voices, fs, o.frequencyLimits);
  assertAllocSize(fn, [scales.length, a.length]);
  const [X, Y] = [paddedSpectrum(a, true), paddedSpectrum(b, true)];
  const products: Float64Array[][] = [[], [], [], []];
  for (const s of scales) {
    const [p, q] = [X, Y].map((spectrum) => filterRow(spectrum, (v) => w.psi(s * v)));
    const row = (g: (i: number) => number): Float64Array =>
      Float64Array.from({ length: a.length }, (_, i) => g(i) / s);
    products[0].push(row((i) => p.re[i] ** 2 + p.im[i] ** 2));
    products[1].push(row((i) => q.re[i] ** 2 + q.im[i] ** 2));
    products[2].push(row((i) => p.re[i] * q.re[i] + p.im[i] * q.im[i]));
    products[3].push(row((i) => p.im[i] * q.re[i] - p.re[i] * q.im[i]));
  }
  const [xx, yy, re, im] = products.map((rows) => smooth(rows, scales, width));
  return {
    coherence: scales.map((_, r) =>
      Array.from(xx[r], (v, i) => {
        const power = v * yy[r][i];
        return power > 0 ? Math.min(1, (re[r][i] ** 2 + im[r][i] ** 2) / power) : 0;
      })
    ),
    phase: scales.map((_, r) => Array.from(re[r], (v, i) => Math.atan2(im[r][i], v))),
    frequencies: scales.map((s) => (w.centre * fs) / (2 * Math.PI * s)),
    coi: coneOfInfluence(w, a.length, fs),
  };
}

/** Options for {@link wsst}. */
export interface WsstOptions {
  /** Sampling frequency (default 1). */
  samplingFrequency?: number;
  /** `'amor'` (default, analytic Morlet) or `'bump'`. */
  wavelet?: 'amor' | 'bump';
  /** Number of scales per octave, and of frequencies per octave (default 32). */
  voicesPerOctave?: number;
  /** Mirror the signal at both ends (default `false`: periodic). */
  extendSignal?: boolean;
}

/** Result of {@link wsst}. */
export interface WsstResult {
  /** Real parts, one row per frequency. */
  re: number[][];
  /** Imaginary parts, one row per frequency. */
  im: number[][];
  /** Frequencies in increasing order, with equal ratios. */
  frequencies: number[];
}

/**
 * Wavelet synchrosqueezed transform, matching MATLAB `[sst, f] = wsst(x, fs, wav)`: a continuous
 * wavelet transform whose coefficients are moved to the instantaneous frequency, so each component
 * of the signal becomes a sharp ridge (Daubechies, Lu and Wu 2011).
 *
 * The sum of the real parts over all frequencies gives back the signal, except for its mean and what
 * lies outside the frequency range; the sum over a part of the rows gives one component.
 *
 * @param x - Signal with at least 4 samples
 * @param opts - {@link WsstOptions}
 */
export function wsst(x: SignalInput, opts?: WsstOptions): WsstResult {
  const fn = 'wsst';
  const o = checkOptions(fn, opts, [
    'samplingFrequency',
    'wavelet',
    'voicesPerOctave',
    'extendSignal',
  ]);
  const signal = finiteSignal(fn, x, 'x', 4);
  const n = signal.length;
  const fs = positiveNumber(fn, 'samplingFrequency', o.samplingFrequency ?? 1);
  const wavelet = oneOf(fn, 'wavelet', o.wavelet ?? 'amor', ['amor', 'bump']);
  const voices = integerInRange(fn, 'voicesPerOctave', o.voicesPerOctave ?? 32, 4, 48);
  const { psi, centre } = waveletSpectrum(wavelet);
  // Scales whose wavelets cover the frequencies from 1 / n to 1 / 2 with all of their spectrum
  const [first, last] = [Math.floor(-voices * 1.5), Math.ceil(voices * (Math.log2(n) + 1.5))];
  const rows = Math.max(2, Math.round(voices * Math.log2(n / 2)) + 1);
  assertAllocSize(fn, [rows, n]);
  const re = Array.from({ length: rows }, () => new Float64Array(n));
  const im = Array.from({ length: rows }, () => new Float64Array(n));
  const spectrum = paddedSpectrum(signal, o.extendSignal ?? false);
  // x = Re Σ_s W(s, t) 2 / Σ_s ψ(s ω): the same sum over the scales for every frequency ω
  let constant = 0;
  for (let i = -voices * 6; i <= voices * 6; i++) constant += psi(centre * 2 ** (i / voices)) / 2;
  const base = (rows - 1) / Math.log2(n / 2);
  const peak = Math.max(...signal.map(Math.abs));
  for (let j = first; j <= last; j++) {
    const s = (centre / Math.PI) * 2 ** (j / voices);
    const gain = (v: number): number => psi(s * v);
    const W = filterRow(spectrum, gain);
    const D = filterRow(spectrum, gain, true);
    for (let t = 0; t < n; t++) {
      const power = W.re[t] ** 2 + W.im[t] ** 2;
      if (!(power > (1e-10 * peak) ** 2)) continue;
      // Instantaneous frequency Im(W' / W) in cycles per sample
      const f = (D.im[t] * W.re[t] - D.re[t] * W.im[t]) / power / (2 * Math.PI);
      if (!(f > 0)) continue;
      const row = Math.round(base * Math.log2(f * n));
      if (row < 0 || row >= rows) continue;
      re[row][t] += W.re[t] / constant;
      im[row][t] += W.im[t] / constant;
    }
  }
  return {
    re: re.map((r) => Array.from(r)),
    im: im.map((r) => Array.from(r)),
    frequencies: re.map((_, i) => (fs / n) * 2 ** (i / base)),
  };
}
