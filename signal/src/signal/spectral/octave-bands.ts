/**
 * Octave bands: `freqoctspace` and `poctave` (MATLAB Signal Processing Toolbox).
 *
 * The bands are those of IEC 61260-1: centers `fr G^(k/b)` for odd `b` and `fr G^((2k+1)/(2b))`
 * for even `b`, with `G = 10^(3/10)` or 2, and edges `center G^(±1/(2b))`.
 *
 * @packageDocumentation
 */
import { butter } from '../filters/filter-design.js';
import { sosfiltState } from '../filters/iir-design.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { densityOfObject, type SignalOrSpectrum } from '../measurements/power-bands.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
} from './spectral-options.js';

/** Options for {@link freqoctspace}. */
export interface FreqoctspaceOptions {
  /** Base of the octave ratio: 10 (default, `G = 10^0.3`) or 2 (`G = 2`). */
  octaveRatioBase?: 10 | 2;
  /** Reference frequency (default 1000). */
  referenceFrequency?: number;
}

/** Bands of {@link freqoctspace}. */
export interface OctaveBands {
  /** Center frequency of each band, ascending. */
  centers: number[];
  /** Lower and upper edge of each band. */
  edges: [number, number][];
}

/**
 * Fractional-octave bands whose centers are inside a range — MATLAB `freqoctspace`.
 *
 * @param fmin - Lowest center frequency
 * @param fmax - Highest center frequency
 * @param n - Bands per octave (default 1)
 * @param opts - {@link FreqoctspaceOptions}
 * @returns `{ centers, edges }`
 * @example
 * freqoctspace(500, 2000).centers; // [501.19, 1000, 1995.26]
 */
export function freqoctspace(
  fmin: number,
  fmax: number,
  n = 1,
  opts?: FreqoctspaceOptions
): OctaveBands {
  const fn = 'freqoctspace';
  const o = checkOptions(fn, opts, ['octaveRatioBase', 'referenceFrequency']);
  positiveNumber(fn, 'fmin', fmin);
  positiveNumber(fn, 'fmax', fmax);
  if (fmin > fmax) throw new RangeError(`${fn}: fmin must not exceed fmax`);
  integerInRange(fn, 'n', n, 1, 1000);
  const base = o.octaveRatioBase ?? 10;
  if (base !== 10 && base !== 2) throw new RangeError(`${fn}: octaveRatioBase must be 10 or 2`);
  const G = base === 10 ? 10 ** 0.3 : 2;
  const reference = positiveNumber(fn, 'referenceFrequency', o.referenceFrequency ?? 1000);
  const offset = n % 2 === 0 ? 0.5 : 0;
  // A limit that is itself a center must not be lost to rounding.
  const position = (f: number): number => (n * Math.log(f / reference)) / Math.log(G) - offset;
  const first = Math.ceil(position(fmin) - 1e-9);
  const last = Math.floor(position(fmax) + 1e-9);
  const centers = Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, i) => reference * G ** ((first + i + offset) / n)
  );
  const half = G ** (1 / (2 * n));
  return { centers, edges: centers.map((c) => [c / half, c * half]) };
}

/** Options for {@link poctave}. */
export interface PoctaveOptions extends FreqoctspaceOptions {
  /** Sample rate of a signal input in Hz (default 1). */
  fs?: number;
  /** Bands per octave (default 1). */
  bandsPerOctave?: number;
  /** Range of the center frequencies (default `[max(3, fs / 16000), fs / 2]`). */
  freqLimits?: readonly [number, number];
  /** Order of the band filters for a signal: an even number (default 6). */
  filterOrder?: number;
  /** Frequency weighting of IEC 61672-1 (default `'none'`). */
  weighting?: 'none' | 'A' | 'C';
}

/** Result of {@link poctave}. */
export interface PoctaveResult {
  /** Average power of each band. */
  power: number[];
  /** Center frequency of each band. */
  centers: number[];
  /** Edges of each band. */
  edges: [number, number][];
}

/** Power gain of the A or the C weighting curve at `f` Hz; 1 at 1 kHz. */
function weightingGain(kind: 'A' | 'C', f: number): number {
  const curve = (v: number): number => {
    const f2 = v * v;
    const c = (12194 ** 2 * f2) / ((f2 + 20.6 ** 2) * (f2 + 12194 ** 2));
    return kind === 'C' ? c : (c * f2) / Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2));
  };
  return (curve(f) / curve(1000)) ** 2;
}

/** Signal with the amplitude of each frequency weighted; the phase does not change. */
function weightedSignal(x: number[], fs: number, kind: 'A' | 'C'): number[] {
  const n = x.length;
  const X = fftExactFloat64(Float64Array.from(x), new Float64Array(n), false);
  const gain = X.real.map((_, k) => Math.sqrt(weightingGain(kind, (Math.min(k, n - k) * fs) / n)));
  const y = fftExactFloat64(
    X.real.map((v, k) => v * gain[k]),
    X.imag.map((v, k) => v * gain[k]),
    true
  );
  return Array.from(y.real);
}

/**
 * Power in octave bands — MATLAB `poctave`.
 *
 * A signal goes through a Butterworth band filter for each band; the result is the mean square of
 * the output. A spectrum object `{ psd, frequencies }` is integrated over each band, with each
 * bin a rectangle around its frequency. A band whose upper edge is above `fs / 2` is left out.
 *
 * @param x - Real signal, or a one-sided spectrum object
 * @param opts - {@link PoctaveOptions}
 * @returns `{ power, centers, edges }`
 */
export function poctave(x: SignalOrSpectrum, opts?: PoctaveOptions): PoctaveResult {
  const fn = 'poctave';
  const o = checkOptions(fn, opts, [
    'fs',
    'bandsPerOctave',
    'freqLimits',
    'filterOrder',
    'weighting',
    'octaveRatioBase',
    'referenceFrequency',
  ]);
  const density = densityOfObject(fn, x);
  if (density !== undefined && (o.fs !== undefined || o.filterOrder !== undefined)) {
    throw new RangeError(`${fn}: fs and filterOrder apply to a signal input only`);
  }
  const order = integerInRange(fn, 'filterOrder', o.filterOrder ?? 6, 2, 40);
  if (order % 2 !== 0) throw new RangeError(`${fn}: filterOrder must be even (got ${order})`);
  const weighting = oneOf(fn, 'weighting', o.weighting ?? 'none', ['none', 'A', 'C']);
  const fs = positiveNumber(fn, 'fs', o.fs ?? 1);
  const nyquist = density === undefined ? fs / 2 : density.f[density.f.length - 1];
  const [fmin, fmax] =
    o.freqLimits === undefined
      ? [Math.max(3, nyquist / 8000), nyquist]
      : numberInterval(fn, 'freqLimits', o.freqLimits);
  if (!(fmin > 0 && fmin < fmax && fmax <= nyquist)) {
    throw new RangeError(
      `${fn}: the band limits [${fmin}, ${fmax}] must be inside (0, ${nyquist}]; give freqLimits`
    );
  }
  const grid: FreqoctspaceOptions = {};
  if (o.octaveRatioBase !== undefined) grid.octaveRatioBase = o.octaveRatioBase;
  if (o.referenceFrequency !== undefined) grid.referenceFrequency = o.referenceFrequency;
  const all = freqoctspace(fmin, fmax, o.bandsPerOctave ?? 1, grid);
  const inside = all.edges.map(([, hi]) => hi <= nyquist);
  const edges = all.edges.filter((_, i) => inside[i]);
  const centers = all.centers.filter((_, i) => inside[i]);

  if (density !== undefined) {
    const { psd, f } = density;
    const border = [f[0], ...f.slice(1).map((v, i) => (v + f[i]) / 2), f[f.length - 1]];
    const weighted =
      weighting === 'none' ? psd : psd.map((v, i) => v * weightingGain(weighting, f[i]));
    const power = edges.map(([lo, hi]) =>
      weighted.reduce(
        (s, v, i) => s + v * Math.max(0, Math.min(hi, border[i + 1]) - Math.max(lo, border[i])),
        0
      )
    );
    return { power, centers, edges };
  }
  const raw = finiteSignal(fn, x);
  const samples = weighting === 'none' ? raw : weightedSignal(raw, fs, weighting);
  const power = edges.map(([lo, hi]) => {
    const band: [number, number] = [(2 * lo) / fs, (2 * hi) / fs];
    const sos =
      band[1] < 1
        ? butter(order / 2, band, 'bandpass', { output: 'sos' })
        : butter(order / 2, band[0], 'highpass', { output: 'sos' });
    const y = sosfiltState(sos, samples).y;
    return y.reduce((s, v) => s + v * v, 0) / y.length;
  });
  return { power, centers, edges };
}
