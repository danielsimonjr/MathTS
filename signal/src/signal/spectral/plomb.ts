/**
 * Lomb-Scargle periodogram with a frequency grid, scalings and detection levels — MATLAB
 * `plomb`. `lombScargle` is the SciPy form with given angular frequencies.
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  checkOptions,
  finiteSignal,
  oneOf,
  positiveNumber,
  type SignalInput,
} from './spectral-options.js';

/** Options for {@link plomb}. */
export interface PlombOptions {
  /** Time of each sample. */
  t?: SignalInput;
  /** Sample rate of uniform samples, instead of `t` (default 1). */
  fs?: number;
  /** Highest frequency (default: half the mean sample rate). */
  fmax?: number;
  /** Oversampling factor of the frequency grid (default 4). */
  ofac?: number;
  /** Frequencies to evaluate, instead of the grid. */
  frequencies?: SignalInput;
  /**
   * `'psd'` (default): power spectral density; `'power'`: power spectrum; `'normalized'`: the
   * standard periodogram, scaled by twice the variance.
   */
  spectrumType?: 'psd' | 'power' | 'normalized';
  /** Probabilities of detection for which to return the power level. */
  pd?: number | SignalInput;
}

/** Result of {@link plomb}. */
export interface PlombResult {
  /** Periodogram in the scaling of `spectrumType`. */
  power: number[];
  /** Frequency of each value. */
  frequencies: number[];
  /** Level that a peak must exceed for each probability of `pd` (only with `pd`). */
  detectionLevels?: number[];
}

/**
 * Lomb-Scargle power spectral density of unevenly sampled data — MATLAB `plomb`. `NaN` samples
 * are missing data. The mean is removed.
 *
 * The default grid is `k / (ofac N ts)`, `k = 1, 2, ...` up to `fmax`, with `ts` the mean
 * distance of the samples. For uniform samples and the Fourier frequencies the `'psd'` equals the
 * one-sided periodogram with a rectangular window.
 *
 * @param x - Real samples
 * @param opts - {@link PlombOptions}
 * @returns `{ power, frequencies }`, and `detectionLevels` when `pd` is given: the level that
 *   white noise stays below at every independent frequency with that probability
 */
export function plomb(x: SignalInput, opts?: PlombOptions): PlombResult {
  const fn = 'plomb';
  const o = checkOptions(fn, opts, [
    't',
    'fs',
    'fmax',
    'ofac',
    'frequencies',
    'spectrumType',
    'pd',
  ]);
  const samples = numberVector(fn, x);
  if (samples.some((v) => v === Infinity || v === -Infinity)) {
    throw new RangeError(`${fn}: x must not be infinite`);
  }
  if (o.t !== undefined && o.fs !== undefined) {
    throw new RangeError(`${fn}: give t or fs, not both`);
  }
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const times = o.t === undefined ? samples.map((_, i) => i / fs) : finiteSignal(fn, o.t, 't');
  if (times.length !== samples.length) {
    throw new RangeError(`${fn}: t must have one value per sample`);
  }
  if (times.some((v, i) => i > 0 && !(v > times[i - 1]))) {
    throw new RangeError(`${fn}: t must increase`);
  }
  const keep = samples.map((v) => !Number.isNaN(v));
  const raw = samples.filter((_, i) => keep[i]);
  const t = times.filter((_, i) => keep[i]);
  const n = raw.length;
  if (n < 2) throw new RangeError(`${fn}: x must have at least 2 samples that are not NaN`);
  const mean = raw.reduce((s, v) => s + v, 0) / n;
  const y = raw.map((v) => v - mean);
  const variance = y.reduce((s, v) => s + v * v, 0) / (n - 1);
  const ts = (t[n - 1] - t[0]) / (n - 1);
  const type = oneOf(fn, 'spectrumType', o.spectrumType ?? 'psd', ['psd', 'power', 'normalized']);

  let frequencies: number[];
  const ofac = positiveNumber(fn, 'ofac', o.ofac ?? 4);
  if (o.frequencies === undefined) {
    const step = 1 / (ofac * n * ts);
    const fmax = positiveNumber(fn, 'fmax', o.fmax ?? 1 / (2 * ts));
    const count = Math.floor((fmax / step) * (1 + 4 * Number.EPSILON));
    if (count < 1 || count > 1 << 26) {
      throw new RangeError(`${fn}: fmax gives ${count} frequencies; it must give 1 to 2^26`);
    }
    frequencies = Array.from({ length: count }, (_, k) => (k + 1) * step);
  } else {
    if (o.fmax !== undefined) throw new RangeError(`${fn}: give fmax or frequencies, not both`);
    frequencies = finiteSignal(fn, o.frequencies, 'frequencies');
  }

  const scale = { psd: ts, power: 1 / n, normalized: 1 / (2 * variance) }[type];
  const power = frequencies.map((f) => scale * lombPower(t, y, 2 * Math.PI * f));
  if (o.pd === undefined) return { power, frequencies };
  const probabilities = typeof o.pd === 'number' ? [o.pd] : finiteSignal(fn, o.pd, 'pd');
  const independent = (2 * frequencies.length) / ofac;
  const detectionLevels = probabilities.map((p) => {
    if (!(p > 0 && p < 1)) throw new RangeError(`${fn}: pd must be between 0 and 1 (got ${p})`);
    // P(all below z) = (1 - exp(-z))^M for the normalized periodogram of white noise.
    const z = -Math.log(-Math.expm1(Math.log(p) / independent));
    return z * 2 * variance * scale;
  });
  return { power, frequencies, detectionLevels };
}

/** `(sum y cos)² / sum cos² + (sum y sin)² / sum sin²` about the offset that decorrelates them. */
function lombPower(t: number[], y: number[], w: number): number {
  let s2 = 0;
  let c2 = 0;
  for (const v of t) {
    s2 += Math.sin(2 * w * v);
    c2 += Math.cos(2 * w * v);
  }
  const phase = Math.atan2(s2, c2) / 2;
  let yc = 0;
  let ys = 0;
  let cc = 0;
  let ss = 0;
  t.forEach((v, i) => {
    const c = Math.cos(w * v - phase);
    const s = Math.sin(w * v - phase);
    yc += y[i] * c;
    ys += y[i] * s;
    cc += c * c;
    ss += s * s;
  });
  // At 0 and at the Nyquist frequency of uniform samples one of the two parts is empty.
  const floor = t.length * 1e-14;
  return (cc > floor ? (yc * yc) / cc : 0) + (ss > floor ? (ys * ys) / ss : 0);
}
