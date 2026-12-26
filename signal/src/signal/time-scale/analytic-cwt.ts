/**
 * Continuous wavelet transform with analytic wavelets, computed with the Fourier transform: the
 * core of `cwt` with options, `wcoherence` and `wsst`.
 *
 * @packageDocumentation
 */
import { assertAllocSize } from '../../shared/limits.js';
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

/** Analytic wavelet: generalized Morse, Morlet (Gabor) or bump. */
export type AnalyticWavelet = 'morse' | 'amor' | 'bump';

/** Options of {@link cwt} for an analytic wavelet. */
export interface AnalyticCwtOptions {
  /** `'morse'` (default), `'amor'` (analytic Morlet) or `'bump'`. */
  wavelet?: AnalyticWavelet;
  /** Sampling frequency of the output frequencies (default 1, cycles per sample). */
  samplingFrequency?: number;
  /** Number of scales per octave (default 10). */
  voicesPerOctave?: number;
  /** Lowest and highest frequency (default: what the length of the signal permits). */
  frequencyLimits?: readonly [number, number];
  /** Scales in samples, in place of `voicesPerOctave` and `frequencyLimits`. */
  scales?: SignalInput;
  /** Symmetry parameter γ of the Morse wavelet (default 3). */
  symmetry?: number;
  /** Time-bandwidth product `P² = β γ` of the Morse wavelet (default 60). */
  timeBandwidth?: number;
  /** Mirror the signal at both ends (default `true`); otherwise it is periodic. */
  extendSignal?: boolean;
}

/** Coefficients of {@link cwt} for an analytic wavelet. */
export interface AnalyticCwt {
  /** Real parts, one row per scale. */
  re: number[][];
  /** Imaginary parts, one row per scale. */
  im: number[][];
  /** Center frequency of each row, from the highest to the lowest. */
  frequencies: number[];
  /** Scale of each row in samples. */
  scales: number[];
  /**
   * Cone of influence: at each sample the frequency below which the ends of the signal affect the
   * coefficients.
   */
  coi: number[];
}

/** Fourier transform of an analytic wavelet with the peak value 2. */
export interface WaveletSpectrum {
  psi: (w: number) => number;
  /** Frequency of the peak in rad/sample at the scale 1. */
  centre: number;
  /** Time in which the wavelet decays, `sqrt(2)` for the Morlet wavelet, at the scale 1. */
  spread: number;
}

/** Fourier transforms of the wavelets. */
export function waveletSpectrum(
  wavelet: AnalyticWavelet,
  gamma = 3,
  timeBandwidth = 60
): WaveletSpectrum {
  if (wavelet === 'amor') {
    return {
      psi: (w) => (w > 0 ? 2 * Math.exp(-((w - 6) ** 2) / 2) : 0),
      centre: 6,
      spread: Math.SQRT2,
    };
  }
  if (wavelet === 'bump') {
    const psi = (w: number): number => {
      const u = ((w - 5) / 0.6) ** 2;
      return u < 1 ? 2 * Math.exp(1 - 1 / (1 - u)) : 0;
    };
    return { psi, centre: 5, spread: timeSpread(psi, 4.4, 5.6) };
  }
  const beta = timeBandwidth / gamma;
  const centre = (beta / gamma) ** (1 / gamma);
  const psi = (w: number): number =>
    w > 0 ? 2 * Math.exp(beta * Math.log(w / centre) - w ** gamma + centre ** gamma) : 0;
  let high = centre;
  while (psi(high) > 1e-17) high *= 1.1;
  return { psi, centre, spread: timeSpread(psi, 0, high) };
}

/** Twice the standard deviation of `|ψ(t)|²`, from the derivative of the Fourier transform. */
function timeSpread(psi: (w: number) => number, lo: number, hi: number): number {
  const n = 2000;
  const h = (hi - lo) / n;
  let [slope, power] = [0, 0];
  for (let i = 0; i < n; i++) {
    slope += ((psi(lo + (i + 1) * h) - psi(lo + i * h)) / h) ** 2;
    power += psi(lo + (i + 0.5) * h) ** 2;
  }
  return 2 * Math.sqrt(slope / power);
}

/** Forward transform of a signal, mirrored on both sides by half its length when `extend`. */
export interface PaddedSpectrum {
  re: Float64Array;
  im: Float64Array;
  /** Length of the signal, and of the extension before it. */
  n: number;
  before: number;
}

/** Transform a signal for {@link filterRow}. */
export function paddedSpectrum(x: readonly number[], extend: boolean): PaddedSpectrum {
  const n = x.length;
  const before = extend ? n >> 1 : 0;
  const data = extend
    ? Float64Array.from({ length: n + 2 * before }, (_, i) => {
        const k = i - before;
        return x[k < 0 ? -k - 1 : k < n ? k : 2 * n - 1 - k];
      })
    : Float64Array.from(x);
  const { real, imag } = fftExactFloat64(data);
  return { re: real, im: imag, n, before };
}

/** Coefficients of one scale: the inverse transform of the spectrum times `gain(ω)` for `ω >= 0`. */
export function filterRow(
  spectrum: PaddedSpectrum,
  gain: (w: number) => number,
  derivative = false
): { re: Float64Array; im: Float64Array } {
  const size = spectrum.re.length;
  const re = new Float64Array(size);
  const im = new Float64Array(size);
  for (let k = 0; k <= size >> 1; k++) {
    const w = (2 * Math.PI * k) / size;
    const g = gain(w);
    if (derivative) {
      re[k] = -w * g * spectrum.im[k];
      im[k] = w * g * spectrum.re[k];
    } else {
      re[k] = g * spectrum.re[k];
      im[k] = g * spectrum.im[k];
    }
  }
  const y = fftExactFloat64(re, im, true);
  const { before, n } = spectrum;
  return { re: y.real.slice(before, before + n), im: y.imag.slice(before, before + n) };
}

/** Scales between the frequency limits with `voices` per octave, from the smallest one. */
export function scaleRange(
  fn: string,
  w: WaveletSpectrum,
  n: number,
  voices: number,
  fs: number,
  limits: readonly [number, number] | undefined
): number[] {
  // Default: the response at the Nyquist frequency is half the peak, and the longest wavelet has
  // the length of the signal.
  let upper = w.centre;
  while (w.psi(upper) > 1) upper *= 1.001;
  let smallest = upper / Math.PI;
  let largest = Math.max(smallest, n / (2 * w.spread));
  if (limits !== undefined) {
    const [lo, hi] = numberInterval(fn, 'frequencyLimits', limits);
    if (!(lo > 0) || !(hi <= fs / 2)) {
      throw new RangeError(`${fn}: frequencyLimits must be in (0, ${fs / 2}]`);
    }
    smallest = (w.centre * fs) / (2 * Math.PI * hi);
    largest = (w.centre * fs) / (2 * Math.PI * lo);
  }
  const count = Math.floor(voices * Math.log2(largest / smallest) + 1e-9) + 1;
  return Array.from({ length: count }, (_, i) => smallest * 2 ** (i / voices));
}

/** Cone of influence in units of the sampling frequency `fs`. */
export function coneOfInfluence(w: WaveletSpectrum, n: number, fs: number): number[] {
  return Array.from({ length: n }, (_, t) => {
    const distance = Math.min(t + 1, n - t);
    return Math.min(fs / 2, (w.centre * w.spread * fs) / (2 * Math.PI * distance));
  });
}

/** The transform behind {@link cwt} with an options object. */
export function analyticCwt(x: SignalInput, opts: AnalyticCwtOptions): AnalyticCwt {
  const fn = 'cwt';
  const o = checkOptions(fn, opts, [
    'wavelet',
    'samplingFrequency',
    'voicesPerOctave',
    'frequencyLimits',
    'scales',
    'symmetry',
    'timeBandwidth',
    'extendSignal',
  ]);
  const signal = finiteSignal(fn, x, 'x', 4);
  const wavelet = oneOf(fn, 'wavelet', o.wavelet ?? 'morse', ['morse', 'amor', 'bump']);
  const fs = positiveNumber(fn, 'samplingFrequency', o.samplingFrequency ?? 1);
  const voices = integerInRange(fn, 'voicesPerOctave', o.voicesPerOctave ?? 10, 1, 48);
  const gamma = positiveNumber(fn, 'symmetry', o.symmetry ?? 3);
  const product = positiveNumber(fn, 'timeBandwidth', o.timeBandwidth ?? 60);
  if (wavelet !== 'morse' && (o.symmetry !== undefined || o.timeBandwidth !== undefined)) {
    throw new TypeError(`${fn}: symmetry and timeBandwidth are for the Morse wavelet`);
  }
  if (!(gamma >= 1) || !(product >= gamma) || !(product <= 40 * gamma)) {
    throw new RangeError(
      `${fn}: the Morse wavelet needs symmetry >= 1 and timeBandwidth / symmetry in [1, 40]`
    );
  }
  if (o.scales !== undefined && (o.frequencyLimits ?? o.voicesPerOctave) !== undefined) {
    throw new TypeError(`${fn}: give either scales, or voicesPerOctave and frequencyLimits`);
  }
  const w = waveletSpectrum(wavelet, gamma, product);
  const scales =
    o.scales === undefined
      ? scaleRange(fn, w, signal.length, voices, fs, o.frequencyLimits)
      : finiteSignal(fn, o.scales, 'scales');
  if (scales.some((s) => !(s > 0))) throw new RangeError(`${fn}: scales must be positive`);
  assertAllocSize(fn, [scales.length, signal.length]);
  const spectrum = paddedSpectrum(signal, o.extendSignal ?? true);
  const rows = scales.map((s) => filterRow(spectrum, (v) => w.psi(s * v)));
  return {
    re: rows.map((r) => Array.from(r.re)),
    im: rows.map((r) => Array.from(r.im)),
    frequencies: scales.map((s) => (w.centre * fs) / (2 * Math.PI * s)),
    scales,
    coi: coneOfInfluence(w, signal.length, fs),
  };
}
