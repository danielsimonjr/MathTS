/**
 * Band powers and bandwidths of a power spectral density: `bandpower`, `meanfreq`, `medfreq`,
 * `obw` and `powerbw` (MATLAB Signal Processing Toolbox).
 *
 * Every function takes a real signal, or a spectrum object `{ psd, frequencies }` (or
 * `{ power, frequencies }`) such as the result of `periodogram`, `welch` or `pspectrum`. A bin of
 * a density is a rectangle around its frequency.
 *
 * @packageDocumentation
 */
import { isPlainObject } from '../fft-axis-core.js';
import { averagedCrossSpectrum, planSegments } from '../spectral/averaged-spectrum.js';
import type { WindowSpec } from '../windows-waveforms/windows.js';
import {
  checkOptions,
  finiteSignal,
  numberInterval,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** A one-sided power spectral density under either of the two names that the package uses. */
export type SpectrumObject =
  { psd: SignalInput; frequencies: SignalInput } | { power: SignalInput; frequencies: SignalInput };

/** A signal, or its spectrum. */
export type SignalOrSpectrum = SignalInput | SpectrumObject;

/** Sampled density: values and ascending frequencies. */
export interface Density {
  psd: number[];
  f: number[];
}

/** Options for {@link bandpower}, {@link meanfreq} and {@link medfreq}. */
export interface BandOptions {
  /** Sample rate of a signal input in Hz (default 1). */
  fs?: number;
  /** Frequency range `[lo, hi]` (default: the whole spectrum). */
  freqRange?: readonly [number, number];
}

/** Options for {@link obw}. */
export interface ObwOptions extends BandOptions {
  /** Occupied percentage of the power (default 99). */
  percent?: number;
}

/** Options for {@link powerbw}. */
export interface PowerbwOptions extends BandOptions {
  /** Drop from the reference level in dB (default `10 log10(2)`, half power). */
  dropDb?: number;
}

/** Frequency statistic and the power of its band. */
export interface BandFrequencyResult {
  /** Frequency in the unit of `fs`. */
  frequency: number;
  /** Power in the band. */
  power: number;
}

/** Bandwidth, its edges and its power. */
export interface PowerBandwidthResult {
  /** `hi - lo`. */
  bandwidth: number;
  /** Lower edge. */
  lo: number;
  /** Upper edge. */
  hi: number;
  /** Power between the edges. */
  power: number;
}

/** Check a density: equal lengths, ascending frequencies, non-negative values. */
function checkedDensity(fn: string, psd: unknown, frequencies: unknown): Density {
  const p = finiteSignal(fn, psd, 'the spectrum', 2);
  const f = finiteSignal(fn, frequencies, 'frequencies', 2);
  if (p.length !== f.length) {
    throw new RangeError(`${fn}: the spectrum and its frequencies must have the same length`);
  }
  if (p.some((v) => v < 0)) throw new RangeError(`${fn}: a power density must not be negative`);
  if (f.some((v, i) => i > 0 && !(v > f[i - 1]))) {
    throw new RangeError(`${fn}: frequencies must increase`);
  }
  return { psd: p, f };
}

/** Density of a spectrum object, or `undefined` for any other input. */
export function densityOfObject(fn: string, x: unknown): Density | undefined {
  if (!isPlainObject(x) || !('frequencies' in x)) return undefined;
  const values = 'psd' in x ? x.psd : 'power' in x ? x.power : undefined;
  if (values === undefined) {
    throw new TypeError(`${fn}: a spectrum object needs 'psd' or 'power', and 'frequencies'`);
  }
  return checkedDensity(fn, values, x.frequencies);
}

/** One-sided periodogram density of a signal with a window, at `nfft = n`. */
export function signalDensity(
  fn: string,
  x: readonly number[],
  fs: number,
  window: WindowSpec,
  scaling: 'density' | 'spectrum' = 'density'
): Density {
  const plan = planSegments(
    fn,
    x.length,
    { fs, scaling },
    { nperseg: x.length, noverlap: () => 0, window, periodic: false, detrend: false }
  );
  const { re, frequencies } = averagedCrossSpectrum(fn, x, x, plan);
  return { psd: re, f: frequencies };
}

/** Density of a signal (periodogram with `window`) or of a spectrum object. */
export function densityOf(
  fn: string,
  x: unknown,
  fs: number | undefined,
  window: WindowSpec
): Density {
  const given = densityOfObject(fn, x);
  if (given !== undefined) {
    if (fs !== undefined) throw new RangeError(`${fn}: fs applies to a signal input only`);
    return given;
  }
  const samples = finiteSignal(fn, x, 'x', 2);
  return signalDensity(fn, samples, positiveNumber(fn, 'fs', fs ?? 1), window);
}

/** Index of the last frequency `<= lo` and of the first frequency `>= hi`. */
export function bandIndices(
  fn: string,
  f: readonly number[],
  range: readonly [number, number]
): [number, number] {
  const [lo, hi] = numberInterval(fn, 'freqRange', range);
  if (lo < f[0] || hi > f[f.length - 1]) {
    throw new RangeError(
      `${fn}: freqRange [${lo}, ${hi}] must be inside the spectrum [${f[0]}, ${f[f.length - 1]}]`
    );
  }
  let first = 0;
  while (first + 1 < f.length && f[first + 1] <= lo) first++;
  let last = f.length - 1;
  while (last > 0 && f[last - 1] >= hi) last--;
  return [first, last];
}

/**
 * Power of each bin: its density times the distance to the next frequency; the last bin is as
 * wide as the mean distance.
 */
function binPowers({ psd, f }: Density): number[] {
  const mean = (f[f.length - 1] - f[0]) / (f.length - 1);
  return psd.map((v, i) => v * (i + 1 < f.length ? f[i + 1] - f[i] : mean));
}

/**
 * Integral of a density over a range by the rectangle rule of MATLAB `bandpower`: the bins from
 * the last frequency `<= lo` to the first `>= hi`.
 */
export function rectanglePower(
  fn: string,
  density: Density,
  range: readonly [number, number]
): number {
  const [first, last] = bandIndices(fn, density.f, range);
  return binPowers(density)
    .slice(first, last + 1)
    .reduce((s, v) => s + v, 0);
}

/**
 * Average power of a signal, or its power in a frequency band — MATLAB `bandpower`.
 *
 * Without a range a signal gives `mean(x²)`. With a range the power is the integral of the
 * periodogram with a symmetric Hamming window. A spectrum object is integrated as it is.
 *
 * @param x - {@link SignalOrSpectrum}
 * @param opts - {@link BandOptions}
 * @returns Power
 * @example
 * bandpower(x, { fs: 1000, freqRange: [50, 100] });
 */
export function bandpower(x: SignalOrSpectrum, opts?: BandOptions): number {
  const o = checkOptions('bandpower', opts, ['fs', 'freqRange']);
  if (o.freqRange === undefined && densityOfObject('bandpower', x) === undefined) {
    if (o.fs !== undefined) positiveNumber('bandpower', 'fs', o.fs);
    const samples = finiteSignal('bandpower', x);
    return samples.reduce((s, v) => s + v * v, 0) / samples.length;
  }
  const density = densityOf('bandpower', x, o.fs, 'hamming');
  const { f } = density;
  return rectanglePower('bandpower', density, o.freqRange ?? [f[0], f[f.length - 1]]);
}

/**
 * Mean frequency of a power spectrum, `sum(f P) / sum(P)` — MATLAB `meanfreq`. A signal is
 * measured on its periodogram with a rectangular window.
 *
 * @param x - {@link SignalOrSpectrum}
 * @param opts - {@link BandOptions}
 * @returns `{ frequency, power }`
 */
export function meanfreq(x: SignalOrSpectrum, opts?: BandOptions): BandFrequencyResult {
  const o = checkOptions('meanfreq', opts, ['fs', 'freqRange']);
  const density = densityOf('meanfreq', x, o.fs, 'rectangular');
  const { f } = density;
  const [first, last] = bandIndices('meanfreq', f, o.freqRange ?? [f[0], f[f.length - 1]]);
  const powers = binPowers(density);
  let power = 0;
  let moment = 0;
  for (let i = first; i <= last; i++) {
    power += powers[i];
    moment += powers[i] * f[i];
  }
  return { frequency: moment / power, power };
}

/**
 * Cumulative power of the bins on the borders halfway between the frequencies, and its values at
 * the ends of the range.
 */
function cumulativePower(
  fn: string,
  density: Density,
  range: readonly [number, number] | undefined
): { edges: number[]; cumulative: number[]; low: number; high: number } {
  const { f } = density;
  const edges = [f[0], ...f.slice(1).map((v, i) => (v + f[i]) / 2), f[f.length - 1]];
  const cumulative = [0];
  binPowers(density).forEach((v, i) => cumulative.push(cumulative[i] + v));
  if (range === undefined) {
    return { edges, cumulative, low: 0, high: cumulative[cumulative.length - 1] };
  }
  bandIndices(fn, f, range);
  const at = (target: number): number => {
    const i = Math.max(
      1,
      edges.findIndex((v) => v >= target)
    );
    const t = (target - edges[i - 1]) / (edges[i] - edges[i - 1]);
    return cumulative[i - 1] + t * (cumulative[i] - cumulative[i - 1]);
  };
  return { edges, cumulative, low: at(range[0]), high: at(range[1]) };
}

/** Frequency where the piecewise-linear cumulative power reaches `target`. */
function frequencyAtPower(edges: number[], cumulative: number[], target: number): number {
  const i = Math.max(
    1,
    cumulative.findIndex((v) => v >= target)
  );
  const rise = cumulative[i] - cumulative[i - 1];
  return rise === 0
    ? edges[i]
    : edges[i - 1] + ((target - cumulative[i - 1]) / rise) * (edges[i] - edges[i - 1]);
}

/**
 * Median frequency of a power spectrum: half of the power is below it — MATLAB `medfreq`. A
 * signal is measured on its periodogram with a rectangular window.
 *
 * @param x - {@link SignalOrSpectrum}
 * @param opts - {@link BandOptions}
 * @returns `{ frequency, power }`
 */
export function medfreq(x: SignalOrSpectrum, opts?: BandOptions): BandFrequencyResult {
  const o = checkOptions('medfreq', opts, ['fs', 'freqRange']);
  const density = densityOf('medfreq', x, o.fs, 'rectangular');
  const { edges, cumulative, low, high } = cumulativePower('medfreq', density, o.freqRange);
  const power = high - low;
  const middle = frequencyAtPower(edges, cumulative, low + power / 2);
  return { frequency: power === 0 ? NaN : middle, power };
}

/**
 * Occupied bandwidth: the band that leaves `(100 - percent) / 2` percent of the power on each side
 * — MATLAB `obw`. A signal is measured on its periodogram with a rectangular window.
 *
 * @param x - {@link SignalOrSpectrum}
 * @param opts - {@link ObwOptions}
 * @returns `{ bandwidth, lo, hi, power }`; `power` is the occupied power
 */
export function obw(x: SignalOrSpectrum, opts?: ObwOptions): PowerBandwidthResult {
  const o = checkOptions('obw', opts, ['fs', 'freqRange', 'percent']);
  const percent = positiveNumber('obw', 'percent', o.percent ?? 99);
  if (percent > 100) throw new RangeError('obw: percent must be at most 100');
  const density = densityOf('obw', x, o.fs, 'rectangular');
  const { edges, cumulative, low, high } = cumulativePower('obw', density, o.freqRange);
  const total = high - low;
  const tail = (total * (1 - percent / 100)) / 2;
  const lo = frequencyAtPower(edges, cumulative, low + tail);
  const hi = frequencyAtPower(edges, cumulative, high - tail);
  return { bandwidth: hi - lo, lo, hi, power: total - 2 * tail };
}

/**
 * Power bandwidth: the distance between the frequencies where the spectrum falls below a
 * reference level by `dropDb` — MATLAB `powerbw`. The reference is the maximum of the spectrum, or
 * the mean level in `freqRange` when it is given. The edges are interpolated linearly in dB.
 *
 * @param x - {@link SignalOrSpectrum}; a signal is measured on its periodogram with a
 *   rectangular window
 * @param opts - {@link PowerbwOptions}
 * @returns `{ bandwidth, lo, hi, power }`
 */
export function powerbw(x: SignalOrSpectrum, opts?: PowerbwOptions): PowerBandwidthResult {
  const o = checkOptions('powerbw', opts, ['fs', 'freqRange', 'dropDb']);
  const drop = positiveNumber('powerbw', 'dropDb', o.dropDb ?? 10 * Math.log10(2));
  const density = densityOf('powerbw', x, o.fs, 'rectangular');
  const { psd, f } = density;
  const n = f.length;
  const first = psd.indexOf(Math.max(...psd));
  let left = first;
  let right = first;
  let reference = psd[first];
  if (o.freqRange !== undefined) {
    [left, right] = bandIndices('powerbw', f, o.freqRange);
    const span = f.slice(left, right + 1);
    const widths = binPowers({ psd: span.map(() => 1), f: span }).reduce((s, v) => s + v, 0);
    reference =
      rectanglePower('powerbw', { psd: psd.slice(left, right + 1), f: span }, [
        span[0],
        span[span.length - 1],
      ]) / widths;
  }
  if (reference === 0) throw new RangeError('powerbw: the spectrum has no power');
  const level = 10 * Math.log10(reference) - drop;
  const dB = psd.map((v) => 10 * Math.log10(v));
  // The crossing lies between an index inside the band and its outer neighbour below the level.
  const cross = (inner: number, outer: number): number => {
    if (dB[inner] < level) return f[inner];
    if (dB[outer] === -Infinity) return f[outer];
    return f[inner] + ((level - dB[inner]) / (dB[outer] - dB[inner])) * (f[outer] - f[inner]);
  };
  let i = left;
  while (i > 0 && dB[i - 1] >= level) i--;
  const lo = i === 0 ? f[0] : cross(i, i - 1);
  let j = right;
  while (j < n - 1 && dB[j + 1] >= level) j++;
  const hi = j === n - 1 ? f[n - 1] : cross(j, j + 1);
  return { bandwidth: hi - lo, lo, hi, power: rectanglePower('powerbw', density, [lo, hi]) };
}
