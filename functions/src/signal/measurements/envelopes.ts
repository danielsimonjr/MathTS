/**
 * Signal envelopes: `envelope` with the four methods of MATLAB, and `bandpassEnvelope`, the
 * band-selecting analytic envelope of `scipy.signal.envelope`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { interp1 } from '../../numeric/splines-and-interpolation/interp1d.js';
import { isPlainObject, unwrapComplexND } from '../fft-axis-core.js';
import { hilbert } from '../signal-filter-extra.js';
import { findPeaks } from '../spectral/spectral-peaks.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { kaiserWindow } from '../windows-waveforms/windows.js';

/** Options for {@link envelope}. */
export interface EnvelopeOptions {
  /**
   * `'analytic'` (default): mean plus and minus the magnitude of the analytic signal. `'fir'`:
   * the same with an FIR Hilbert filter of `length` taps. `'rms'`: moving RMS over `length`
   * samples. `'peak'`: spline through the local maxima that are more than `length` samples apart.
   */
  method?: 'analytic' | 'fir' | 'rms' | 'peak';
  /** Filter length, window length or peak distance; needed by all methods but `'analytic'`. */
  length?: number;
}

/** Upper and lower envelope. */
export interface EnvelopeResult {
  /** Upper envelope. */
  upper: number[];
  /** Lower envelope. */
  lower: number[];
}

/** Magnitude of the analytic signal from a Kaiser-windowed FIR Hilbert filter of `n` taps. */
function firMagnitude(x: readonly number[], n: number): number[] {
  const window = kaiserWindow(n, 8, { sym: true });
  const re = new Array<number>(n);
  const im = new Array<number>(n);
  let gain = 0;
  for (let i = 0; i < n; i++) {
    const t = ((1 - n) / 2 + i) / 2;
    const sinc = t === 0 ? 1 : Math.sin(Math.PI * t) / (Math.PI * t);
    re[i] = sinc * Math.cos(Math.PI * t) * window[i];
    im[i] = sinc * Math.sin(Math.PI * t) * window[i];
    gain += re[i];
  }
  // The central part of the convolution, as conv(x, h, 'same').
  const delay = Math.ceil((n - 1) / 2);
  return x.map((_, k) => {
    let a = 0;
    let b = 0;
    for (let i = 0; i < n; i++) {
      const at = k + delay - i;
      if (at < 0 || at >= x.length) continue;
      a += re[i] * x[at];
      b += im[i] * x[at];
    }
    return Math.hypot(a, b) / gain;
  });
}

/** Moving RMS over `n` samples; the window shrinks at the ends (MATLAB `movmean` alignment). */
function movingRms(x: readonly number[], n: number): number[] {
  const back = Math.floor(n / 2);
  const ahead = n - 1 - back;
  return x.map((_, k) => {
    const from = Math.max(0, k - back);
    const to = Math.min(x.length - 1, k + ahead);
    let s = 0;
    for (let i = from; i <= to; i++) s += x[i] * x[i];
    return Math.sqrt(s / (to - from + 1));
  });
}

/** Not-a-knot spline through the maxima that are at least `n` samples apart. */
function peakSpline(x: readonly number[], n: number): number[] {
  let at: number[] = [];
  if (x.length > n + 1) {
    const peaks = findPeaks(x.slice(), { distance: n + 1 });
    at = Array.from(peaks);
  }
  // Too few peaks for a curve: the end points complete it.
  if (at.length < 2) at = [...new Set([0, ...at, x.length - 1])];
  if (at.length < 2) return x.slice();
  const grid = x.map((_, i) => i);
  return Array.from(
    interp1(
      at,
      at.map((i) => x[i]),
      grid,
      'spline'
    )
  );
}

/**
 * Upper and lower envelope of a real signal — MATLAB `envelope`.
 *
 * @param x - Real signal
 * @param opts - {@link EnvelopeOptions}; without options the envelopes are the mean of `x` plus
 *   and minus the magnitude of the analytic signal of `x` without its mean
 * @returns `{ upper, lower }`
 * @example
 * const { upper, lower } = envelope(x, { method: 'rms', length: 150 });
 */
export function envelope(x: SignalInput, opts?: EnvelopeOptions): EnvelopeResult {
  const fn = 'envelope';
  const o = checkOptions(fn, opts, ['method', 'length']);
  const samples = finiteSignal(fn, x);
  const method = oneOf(fn, 'method', o.method ?? 'analytic', ['analytic', 'fir', 'rms', 'peak']);
  if (method === 'analytic' && o.length !== undefined) {
    throw new RangeError(`${fn}: length needs method 'fir', 'rms' or 'peak'`);
  }
  if (method === 'peak') {
    const n = integerInRange(fn, 'length', o.length, 1);
    return {
      upper: peakSpline(samples, n),
      lower: peakSpline(
        samples.map((v) => -v),
        n
      ).map((v) => -v),
    };
  }
  const mean = samples.reduce((s, v) => s + v, 0) / samples.length;
  const centered = samples.map((v) => v - mean);
  let amplitude: number[];
  if (method === 'analytic') {
    amplitude = hilbert(centered).map((z) => Math.hypot(z.re, z.im));
  } else {
    const n = integerInRange(fn, 'length', o.length, 1);
    amplitude = method === 'fir' ? firMagnitude(centered, n) : movingRms(centered, n);
  }
  return { upper: amplitude.map((v) => mean + v), lower: amplitude.map((v) => mean - v) };
}

/** Options for {@link bandpassEnvelope}. */
export interface BandpassEnvelopeOptions {
  /**
   * Band `[start, stop]` of DFT bins, `stop` excluded, with
   * `-floor(n / 2) <= start < stop <= ceil(n / 2)`; `null` is the limit on that side. The default
   * `[1, null]` removes the mean and the negative frequencies.
   */
  band?: readonly [number | null, number | null];
  /** Number of output samples (default: the input length). */
  nOut?: number;
  /** Return the squared envelope. */
  squared?: boolean;
  /**
   * What the residual holds: `'lowpass'` (default) the bins below the band, `'all'` every bin
   * outside the band, `null` no residual.
   */
  residual?: 'lowpass' | 'all' | null;
}

/** Result of {@link bandpassEnvelope}. */
export interface BandpassEnvelopeResult<T extends number | Complex> {
  /** Envelope: magnitude of the analytic signal of the band. */
  envelope: number[];
  /** Part of the signal outside the band; left out for `residual: null`. */
  residual?: T[];
}

/** Whether the elements of `z` are complex numbers, even with an imaginary part of 0. */
function hasComplexType(z: unknown): boolean {
  if (isPlainObject(z)) return true;
  const first: unknown = Array.isArray(z) ? z[0] : undefined;
  return typeof first === 'object' && first !== null && 're' in first;
}

/**
 * Envelope of a frequency band of a real or complex signal, and the rest of the signal —
 * `scipy.signal.envelope`, whose name MATLAB uses for another function ({@link envelope}).
 *
 * @param z - Real signal, or a complex one as `{ re, im }` or an array of complex values. Only
 *   the non-negative bins of a real signal count, and its residual is real
 * @param opts - {@link BandpassEnvelopeOptions}
 * @returns `{ envelope, residual }`
 * @example
 * const { envelope: amplitude, residual: mean } = bandpassEnvelope(x);
 */
export function bandpassEnvelope(
  z: SignalInput,
  opts?: BandpassEnvelopeOptions
): BandpassEnvelopeResult<number>;
export function bandpassEnvelope(
  z: unknown,
  opts?: BandpassEnvelopeOptions
): BandpassEnvelopeResult<number> | BandpassEnvelopeResult<Complex>;
export function bandpassEnvelope(
  z: unknown,
  opts?: BandpassEnvelopeOptions
): BandpassEnvelopeResult<number> | BandpassEnvelopeResult<Complex> {
  const fn = 'bandpassEnvelope';
  const o = checkOptions(fn, opts, ['band', 'nOut', 'squared', 'residual']);
  const { shape, re, im } = unwrapComplexND(fn, z);
  if (shape.length !== 1 || shape[0] === 0) {
    throw new RangeError(`${fn}: the signal must be a non-empty vector`);
  }
  if (!re.every(Number.isFinite) || !im.every(Number.isFinite)) {
    throw new RangeError(`${fn}: the signal must be finite`);
  }
  const n = shape[0];
  const nOut = integerInRange(fn, 'nOut', o.nOut ?? n, 1);
  const kind = o.residual === undefined ? 'lowpass' : o.residual;
  if (kind !== null) oneOf(fn, 'residual', kind, ['lowpass', 'all']);
  const low = -Math.floor(n / 2);
  const high = Math.ceil(n / 2);
  const [from, to] = o.band ?? [n > 1 ? 1 : null, null];
  const start = integerInRange(fn, 'band[0]', from ?? low, low, high - 1);
  const stop = integerInRange(fn, 'band[1]', to ?? high, start + 1, high);
  const real = !hasComplexType(z);
  const Z = fftExactFloat64(re, im, false);

  // Envelope: the band moves to baseband, which does not change the magnitude.
  const bandRe = new Float64Array(nOut);
  const bandIm = new Float64Array(nOut);
  for (let bin = start; bin < stop && bin - start < nOut; bin++) {
    // The negative bins of a real signal count as 0; its unpaired Nyquist bin is `low`.
    if (real && bin < 0 && !(bin === low && n % 2 === 0)) continue;
    const gain = real && bin > 0 ? 2 : 1;
    const at = (bin + n) % n;
    bandRe[bin - start] = gain * Z.real[at];
    bandIm[bin - start] = gain * Z.imag[at];
  }
  const y = fftExactFloat64(bandRe, bandIm, true);
  const scale = nOut / n;
  const magnitude = Array.from(y.real, (v, i) => Math.hypot(v, y.imag[i]) * scale);
  const env = o.squared === true ? magnitude.map((v) => v * v) : magnitude;
  if (kind === null) return { envelope: env };

  const outside = (bin: number): boolean => bin < start || (kind === 'all' && bin >= stop);
  const restRe = new Float64Array(nOut);
  const restIm = new Float64Array(nOut);
  const add = (bin: number, at: number, gain: number): void => {
    const to = ((bin % nOut) + nOut) % nOut;
    restRe[to] += gain * Z.real[at];
    restIm[to] += gain * Z.imag[at];
  };
  for (let bin = low; bin < high; bin++) {
    const nyquist = n % 2 === 0 && bin === low;
    // Both halves of a real spectrum follow the rule of the non-negative bin.
    if (!outside(real && !nyquist ? Math.abs(bin) : bin)) continue;
    const at = (bin + n) % n;
    if (nyquist && nOut > n) {
      add(bin, at, 0.5);
      add(-bin, at, 0.5);
    } else if (2 * Math.abs(bin) <= nOut) {
      add(bin, at, 1);
    }
  }
  const rest = fftExactFloat64(restRe, restIm, true);
  if (real) return { envelope: env, residual: Array.from(rest.real, (v) => v * scale) };
  return {
    envelope: env,
    residual: Array.from(rest.real, (v, i) => new Complex(v * scale, rest.imag[i] * scale)),
  };
}
