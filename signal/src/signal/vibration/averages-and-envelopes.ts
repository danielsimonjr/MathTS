/**
 * Time-synchronous average (`tsa`) and envelope spectrum (`envspectrum`) of rotating machinery.
 *
 * @packageDocumentation
 */
import { interp1 } from '../../numeric/splines-and-interpolation/interp1d.js';
import { assertAllocSize } from '../../shared/limits.js';
import { convDirect } from '../correlation/conv.js';
import { firwin } from '../filters/filter-design.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { clampedLinear } from './rotation-speed.js';

/** Options for {@link tsa}. */
export interface TsaOptions {
  /** Number of pulses in one rotation (default 1). */
  pulsesPerRotation?: number;
  /** Number of rotations in the average (default 1). */
  numRotations?: number;
  /**
   * Interpolation of the signal (default `'linear'`), or `'fft'` to average the Fourier coefficients
   * of the segments.
   */
  method?: 'linear' | 'spline' | 'pchip' | 'fft';
  /** Factor on the number of samples in the average (default 1). */
  resampleFactor?: number;
}

/** Result of {@link tsa}. */
export interface TsaResult {
  /** Average signal. */
  average: number[];
  /** Time of each value, for the mean speed. */
  t: number[];
  /** Rotations at each value. */
  phase: number[];
  /** Mean speed in revolutions per minute. */
  rpm: number;
  /** Number of segments in the average. */
  segments: number;
}

/**
 * Time-synchronous average of a vibration signal, matching MATLAB `[ta, t, p, rpm] = tsa(x, fs, tp)`.
 *
 * Each rotation is resampled to the same number of samples, and the samples of equal phase are
 * averaged. What is not locked to the rotation cancels. Between two pulses the speed is constant.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param pulses - Time of each tachometer pulse in s, or the constant time between two pulses
 * @param opts - {@link TsaOptions}
 */
export function tsa(
  x: SignalInput,
  fs: number,
  pulses: SignalInput | number,
  opts?: TsaOptions
): TsaResult {
  const fn = 'tsa';
  const o = checkOptions(fn, opts, [
    'pulsesPerRotation',
    'numRotations',
    'method',
    'resampleFactor',
  ]);
  const signal = finiteSignal(fn, x, 'x', 4);
  positiveNumber(fn, 'fs', fs);
  const duration = (signal.length - 1) / fs;
  let tp: number[];
  if (typeof pulses === 'number') {
    const period = positiveNumber(fn, 'pulses', pulses);
    const count = Math.floor(duration / period + 1e-9) + 1;
    assertAllocSize(fn, [count]);
    tp = Array.from({ length: count }, (_, i) => i * period);
  } else {
    tp = finiteSignal(fn, pulses, 'pulses');
    if (!tp.every((v, i) => i === 0 || v > tp[i - 1])) {
      throw new RangeError(`${fn}: pulses must increase`);
    }
    tp = tp.filter((v) => v >= 0 && v <= duration * (1 + 1e-12));
  }
  const perRotation = integerInRange(fn, 'pulsesPerRotation', o.pulsesPerRotation ?? 1, 1);
  const rotations = integerInRange(fn, 'numRotations', o.numRotations ?? 1, 1);
  const method = oneOf(fn, 'method', o.method ?? 'linear', ['linear', 'spline', 'pchip', 'fft']);
  const factor = positiveNumber(fn, 'resampleFactor', o.resampleFactor ?? 1);
  const step = perRotation * rotations;
  const segments = Math.floor((tp.length - 1) / step);
  if (segments < 1) {
    throw new RangeError(`${fn}: the pulses within the signal must span ${rotations} rotation(s)`);
  }
  const span = (tp[segments * step] - tp[0]) / segments;
  const size = Math.max(1, Math.round(span * fs * factor));
  assertAllocSize(fn, [segments, size]);
  const average = new Float64Array(size);
  if (method === 'fft') {
    const [re, im] = [new Float64Array(size), new Float64Array(size)];
    for (let s = 0; s < segments; s++) {
      const from = Math.round(tp[s * step] * fs);
      const to = Math.max(from + 1, Math.round(tp[(s + 1) * step] * fs));
      const part = Float64Array.from(signal.slice(from, to));
      const { real, imag } = fftExactFloat64(part);
      const m = part.length;
      // Coefficients that both lengths hold; the one at the Nyquist frequency stands for two
      for (let k = 0; 2 * k <= Math.min(m, size); k++) {
        const [ends, fits] = [2 * k === m, 2 * k === size];
        const g = (ends && !fits ? 0.5 : fits && !ends ? 2 : 1) / (m * segments);
        re[k] += g * real[k];
        if (!fits) im[k] += g * imag[k];
      }
    }
    for (let k = 1; 2 * k < size; k++) [re[size - k], im[size - k]] = [re[k], -im[k]];
    average.set(fftExactFloat64(re, im, true).real.map((v) => v * size));
  } else {
    const pulseIndex = tp.map((_, i) => i);
    const samples = signal.map((_, i) => i / fs);
    const at = clampedLinear(
      pulseIndex,
      tp,
      Array.from({ length: segments * size }, (_, i) => (i * step) / size)
    ).map((v) => Math.min(v, duration));
    interp1(samples, signal, at, method).forEach((v, i) => {
      average[i % size] += v / segments;
    });
  }
  return {
    average: Array.from(average),
    t: Array.from({ length: size }, (_, i) => (i * span) / size),
    phase: Array.from({ length: size }, (_, i) => (i * rotations) / size),
    rpm: (60 * rotations) / span,
    segments,
  };
}

/** Options for {@link envspectrum}. */
export interface EnvspectrumOptions {
  /**
   * `'hilbert'` (default): the magnitude of the analytic signal after a bandpass filter. `'demod'`:
   * the signal is shifted to frequency 0 and lowpass filtered.
   */
  method?: 'hilbert' | 'demod';
  /** Band of the carrier in Hz (default `[fs / 4, 3 fs / 8]`). */
  band?: readonly [number, number];
  /** Order of the FIR filter, even (default 50). */
  filterOrder?: number;
}

/** Result of {@link envspectrum}. */
export interface EnvspectrumResult {
  /** Amplitude of each sinusoid in the envelope, without its mean. */
  spectrum: number[];
  /** Frequencies from 0 to half the sampling frequency. */
  frequencies: number[];
  /** Envelope of the signal. */
  envelope: number[];
}

/**
 * Envelope spectrum of a vibration signal, matching MATLAB `[es, f, env, t] = envspectrum(x, fs)`: a
 * tool to find the repetition rate of the impacts of a damaged bearing or gear.
 *
 * The mean of the signal is removed first. The delay of the filter is compensated.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param opts - {@link EnvspectrumOptions}
 */
export function envspectrum(
  x: SignalInput,
  fs: number,
  opts?: EnvspectrumOptions
): EnvspectrumResult {
  const fn = 'envspectrum';
  const o = checkOptions(fn, opts, ['method', 'band', 'filterOrder']);
  const signal = finiteSignal(fn, x, 'x', 4);
  positiveNumber(fn, 'fs', fs);
  const method = oneOf(fn, 'method', o.method ?? 'hilbert', ['hilbert', 'demod']);
  const order = integerInRange(fn, 'filterOrder', o.filterOrder ?? 50, 2, 100_000);
  if (order % 2 !== 0) throw new RangeError(`${fn}: filterOrder must be even (got ${order})`);
  const [low, high] = numberInterval(fn, 'band', o.band ?? [fs / 4, (3 * fs) / 8]);
  if (!(low > 0 && high < fs / 2))
    throw new RangeError(`${fn}: band must be within (0, ${fs / 2})`);
  const n = signal.length;
  const mean = signal.reduce((s, v) => s + v, 0) / n;
  const centred = signal.map((v) => v - mean);
  const filter = (y: number[], h: number[]): number[] =>
    convDirect(y, h, 'full').slice(order / 2, order / 2 + n);
  let envelope: number[];
  if (method === 'hilbert') {
    const h = firwin(order + 1, [low, high], { pass_zero: false, fs });
    const { real, imag } = fftExactFloat64(Float64Array.from(filter(centred, h)));
    for (let k = 1; k < n; k++) {
      const g = 2 * k < n ? 2 : 2 * k === n ? 1 : 0;
      real[k] *= g;
      imag[k] *= g;
    }
    const y = fftExactFloat64(real, imag, true);
    envelope = Array.from(y.real, (v, i) => Math.hypot(v, y.imag[i]));
  } else {
    const h = firwin(order + 1, (high - low) / 2, { fs });
    const w = (Math.PI * (low + high)) / fs;
    const re = filter(
      centred.map((v, i) => v * Math.cos(w * i)),
      h
    );
    const im = filter(
      centred.map((v, i) => -v * Math.sin(w * i)),
      h
    );
    envelope = re.map((v, i) => 2 * Math.hypot(v, im[i]));
  }
  const level = envelope.reduce((s, v) => s + v, 0) / n;
  const { real, imag } = fftExactFloat64(Float64Array.from(envelope, (v) => v - level));
  const frequencies = Array.from({ length: (n >> 1) + 1 }, (_, k) => (k * fs) / n);
  return {
    spectrum: frequencies.map(
      (_, k) => ((k === 0 || 2 * k === n ? 1 : 2) * Math.hypot(real[k], imag[k])) / n
    ),
    frequencies,
    envelope,
  };
}
