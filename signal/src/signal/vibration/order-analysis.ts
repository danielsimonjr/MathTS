/**
 * Order analysis of rotating machinery: maps over the rotational speed (`rpmfreqmap`,
 * `rpmordermap`), the average order spectrum (`orderspectrum`) and order tracks (`ordertrack`).
 *
 * @packageDocumentation
 */
import { assertAllocSize, assertLoopOrder } from '../../shared/limits.js';
import { besselIScalar } from '@danielsimonjr/mathts-core/special';
import { resolveFirWindow } from '../filters/filter-design.js';
import {
  checkOptions,
  finiteSignal,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';
import { exactSinc } from '../wavelets/bandlimited-wavelets.js';
import { orderEnvelopes, type VoldKalmanOptions } from './order-waveforms.js';
import { clampedLinear, readRotation, shaftAngle } from './rotation-speed.js';

/** Quantity of a spectrum: root mean square, peak or power of each sinusoid. */
export type SpectrumAmplitude = 'rms' | 'peak' | 'power';

/** Options for {@link rpmfreqmap} and {@link rpmordermap}. */
export interface RpmMapOptions {
  /**
   * Resolution bandwidth, in Hz for a frequency map (default `fs / 128`) and in orders for an order
   * map (default 1/128 of the highest order).
   */
  resolution?: number;
  /** Quantity (default `'rms'`). */
  amplitude?: SpectrumAmplitude;
  /** Overlap of the segments in percent, in `[0, 100)` (default 50). */
  overlapPercent?: number;
  /** `'dB'` for decibels (default `'linear'`). */
  scale?: 'linear' | 'dB';
  /** Window (default `'hann'` for a frequency map and `'flattop'` for an order map). */
  window?: 'hann' | 'hamming' | 'flattop' | 'boxcar' | readonly ['kaiser', number];
}

/** Map with one row per frequency and one column per segment. */
export interface RpmFrequencyMap {
  map: number[][];
  /** Frequency of each row in Hz. */
  frequencies: number[];
  /** Rotational speed at the center of each segment. */
  rpm: number[];
  /** Time of the center of each segment. */
  time: number[];
  /** Resolution bandwidth. */
  resolution: number;
}

/** Map with one row per order and one column per segment. */
export interface RpmOrderMap extends Omit<RpmFrequencyMap, 'frequencies'> {
  /** Order of each row. */
  orders: number[];
}

const MAP_KEYS = ['resolution', 'amplitude', 'overlapPercent', 'scale', 'window'] as const;

/** Convert a mean square to the wanted quantity and scale. */
function quantity(power: number, amplitude: SpectrumAmplitude, scale: 'linear' | 'dB'): number {
  // `power` is the mean square; the peak of a sinusoid is sqrt(2) times its root mean square.
  if (scale === 'dB') return 10 * Math.log10(amplitude === 'peak' ? 2 * power : power);
  if (amplitude === 'power') return power;
  return Math.sqrt(amplitude === 'peak' ? 2 * power : power);
}

interface SegmentSpectra {
  /** Mean square per frequency and segment. */
  power: number[][];
  /** Row frequencies and segment centers, in units of the rate and of samples. */
  rows: number[];
  centres: number[];
  resolution: number;
}

/** Windowed spectra of overlapping segments whose resolution bandwidth is `opts.resolution`. */
function segmentSpectra(
  fn: string,
  y: readonly number[],
  rate: number,
  defaults: { resolution: number; window: 'hann' | 'flattop' },
  o: Partial<RpmMapOptions>
): SegmentSpectra {
  const overlap = o.overlapPercent ?? 50;
  if (typeof overlap !== 'number') throw new TypeError(`${fn}: overlapPercent must be a number`);
  if (!(overlap >= 0 && overlap < 100)) {
    throw new RangeError(`${fn}: overlapPercent must be in [0, 100) (got ${overlap})`);
  }
  const window = o.window ?? defaults.window;
  const taps = (n: number): number[] =>
    resolveFirWindow(fn, n, window as string | [string, number]);
  const bandwidth = (w: readonly number[]): number =>
    w.reduce((s, v) => s + v * v, 0) / w.reduce((s, v) => s + v, 0) ** 2;
  const wanted = positiveNumber(fn, 'resolution', o.resolution ?? defaults.resolution);
  // The noise bandwidth of a window of length n is c / n with c constant for large n.
  let length = Math.ceil((1000 * bandwidth(taps(1000)) * rate) / wanted);
  if (length > y.length) {
    if (o.resolution !== undefined) {
      throw new RangeError(`${fn}: x is too short for the resolution ${wanted}`);
    }
    length = y.length;
  }
  length = Math.max(4, length);
  const w = taps(length);
  const gain = w.reduce((s, v) => s + v, 0);
  const hop = Math.max(1, length - Math.floor((length * overlap) / 100));
  const count = Math.floor((y.length - length) / hop) + 1;
  const half = length >> 1;
  assertAllocSize(fn, [half + 1, count]);
  const power = Array.from({ length: half + 1 }, () => new Array<number>(count));
  const centres: number[] = [];
  for (let s = 0; s < count; s++) {
    const { real, imag } = fftExactFloat64(Float64Array.from(w, (v, i) => v * y[s * hop + i]));
    for (let k = 0; k <= half; k++) {
      const sides = k === 0 || 2 * k === length ? 1 : 2;
      power[k][s] = (sides * (real[k] ** 2 + imag[k] ** 2)) / gain ** 2;
    }
    centres.push(s * hop + (length - 1) / 2);
  }
  return {
    power,
    rows: power.map((_, k) => (k * rate) / length),
    centres,
    resolution: bandwidth(w) * rate,
  };
}

/** Check the amplitude and the scale. */
function readQuantity(
  fn: string,
  o: Partial<RpmMapOptions>
): { amplitude: SpectrumAmplitude; scale: 'linear' | 'dB' } {
  return {
    amplitude: oneOf(fn, 'amplitude', o.amplitude ?? 'rms', ['rms', 'peak', 'power']),
    scale: oneOf(fn, 'scale', o.scale ?? 'linear', ['linear', 'dB']),
  };
}

/**
 * Frequency-RPM map of a vibration signal, matching MATLAB `[map, freq, rpm, time, res] =
 * rpmfreqmap(x, fs, rpm, res)`: the short-time spectra of the signal with the speed of each segment.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param rpm - Speed in revolutions per minute at each sample, or one constant speed
 * @param opts - {@link RpmMapOptions}
 */
export function rpmfreqmap(
  x: SignalInput,
  fs: number,
  rpm: SignalInput | number,
  opts?: RpmMapOptions
): RpmFrequencyMap {
  const fn = 'rpmfreqmap';
  const o = checkOptions(fn, opts, MAP_KEYS);
  const input = readRotation(fn, x, fs, rpm);
  const { amplitude, scale } = readQuantity(fn, o);
  const s = segmentSpectra(fn, input.signal, fs, { resolution: fs / 128, window: 'hann' }, o);
  const index = input.signal.map((_, i) => i);
  return {
    map: s.power.map((r) => r.map((v) => quantity(v, amplitude, scale))),
    frequencies: s.rows,
    rpm: clampedLinear(index, input.speed, s.centres),
    time: s.centres.map((v) => v / fs),
    resolution: s.resolution,
  };
}

/** Order spectra of the segments, as mean squares. */
function orderSpectra(
  fn: string,
  x: unknown,
  fs: unknown,
  rpm: unknown,
  o: Partial<RpmMapOptions>
): SegmentSpectra & { rpm: number[]; time: number[] } {
  const { signal, speed, fs: rate } = readRotation(fn, x, fs, rpm);
  // Samples per revolution, so the highest order is half of it at the highest speed
  const perRev = (60 * rate) / speed.reduce((m, v) => Math.max(m, v), 0);
  const angle = shaftAngle(speed, rate);
  const count = Math.floor(angle[angle.length - 1] * perRev + 1e-9) + 1;
  const index = signal.map((_, i) => i);
  const at = clampedLinear(
    angle,
    index,
    Array.from({ length: count }, (_, i) => i / perRev)
  );
  const y = resampleAt(fn, signal, at);
  const s = segmentSpectra(fn, y, perRev, { resolution: perRev / 256, window: 'flattop' }, o);
  const samples = clampedLinear(
    angle,
    index,
    s.centres.map((v) => v / perRev)
  );
  return { ...s, rpm: clampedLinear(index, speed, samples), time: samples.map((v) => v / rate) };
}

/**
 * Values of the band-limited signal `x` at the increasing positions `at`, in samples. Where the
 * positions are farther apart than one sample, the kernel removes what would alias.
 */
function resampleAt(fn: string, x: readonly number[], at: readonly number[]): number[] {
  const [lobes, shape] = [16, 9];
  const norm = besselIScalar(0, shape);
  const step = at.map((_, i) => {
    const [a, b] = [Math.max(0, i - 1), Math.min(at.length - 1, i + 1)];
    return b > a ? Math.max(1, (at[b] - at[a]) / (b - a)) : 1;
  });
  assertLoopOrder(
    fn,
    'interpolation work',
    step.reduce((s, v) => s + 2 * lobes * v, 0),
    2 ** 31
  );
  return at.map((p, i) => {
    const reach = lobes * step[i];
    let [sum, weights] = [0, 0];
    for (let k = Math.ceil(p - reach); k <= Math.floor(p + reach); k++) {
      const u = (k - p) / reach;
      const g =
        (exactSinc((k - p) / step[i]) *
          besselIScalar(0, shape * Math.sqrt(Math.max(0, 1 - u * u)))) /
        norm;
      weights += g;
      if (k >= 0 && k < x.length) sum += g * x[k];
    }
    return sum / weights;
  });
}

/**
 * Order-RPM map of a vibration signal, matching MATLAB `[map, order, rpm, time, res] =
 * rpmordermap(x, fs, rpm, res)`.
 *
 * The signal is resampled to a constant number of samples per revolution, so a vibration that is
 * locked to the shaft stays in one row while the speed changes. The highest order is that which stays
 * below half the sampling frequency at the highest speed.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param rpm - Speed in revolutions per minute at each sample, or one constant speed
 * @param opts - {@link RpmMapOptions}
 */
export function rpmordermap(
  x: SignalInput,
  fs: number,
  rpm: SignalInput | number,
  opts?: RpmMapOptions
): RpmOrderMap {
  const fn = 'rpmordermap';
  const o = checkOptions(fn, opts, MAP_KEYS);
  const { amplitude, scale } = readQuantity(fn, o);
  const s = orderSpectra(fn, x, fs, rpm, o);
  return {
    map: s.power.map((r) => r.map((v) => quantity(v, amplitude, scale))),
    orders: s.rows,
    rpm: s.rpm,
    time: s.time,
    resolution: s.resolution,
  };
}

/**
 * Average spectrum of a vibration signal over the orders, matching MATLAB `[spec, order] =
 * orderspectrum(x, fs, rpm)`: the mean of the squared order spectra over time.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param rpm - Speed in revolutions per minute at each sample, or one constant speed
 * @param opts - {@link RpmMapOptions}
 */
export function orderspectrum(
  x: SignalInput,
  fs: number,
  rpm: SignalInput | number,
  opts?: RpmMapOptions
): { spectrum: number[]; orders: number[] } {
  const fn = 'orderspectrum';
  const o = checkOptions(fn, opts, MAP_KEYS);
  const { amplitude, scale } = readQuantity(fn, o);
  const s = orderSpectra(fn, x, fs, rpm, o);
  return {
    spectrum: s.power.map((r) =>
      quantity(r.reduce((a, v) => a + v, 0) / r.length, amplitude, scale)
    ),
    orders: s.rows,
  };
}

/** Options for {@link ordertrack}. */
export interface OrdertrackOptions extends RpmMapOptions {
  /**
   * `'map'` (default) reads the tracks from the order map; `'vold-kalman'` takes them from the
   * envelopes of {@link orderwaveform}, with one value per sample.
   */
  method?: 'map' | 'vold-kalman';
  /** Options of the Vold-Kalman filter. */
  filter?: VoldKalmanOptions;
}

/** Result of {@link ordertrack}. */
export interface OrdertrackResult {
  /** Magnitude, one row per order. */
  magnitude: number[][];
  /** Speed of each column. */
  rpm: number[];
  /** Time of each column. */
  time: number[];
}

/**
 * Magnitudes of single orders over time, matching MATLAB `[mag, rpm, time] = ordertrack(x, fs, rpm,
 * orderlist)`.
 *
 * With `'map'` the magnitude is that of the nearest row of the order map. The Vold-Kalman filter
 * separates close and crossing orders better.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param rpm - Speed in revolutions per minute at each sample, or one constant speed
 * @param orders - Orders to track
 * @param opts - {@link OrdertrackOptions}
 */
export function ordertrack(
  x: SignalInput,
  fs: number,
  rpm: SignalInput | number,
  orders: SignalInput,
  opts?: OrdertrackOptions
): OrdertrackResult {
  const fn = 'ordertrack';
  const o = checkOptions(fn, opts, [...MAP_KEYS, 'method', 'filter']);
  const { amplitude, scale } = readQuantity(fn, o);
  const wanted = finiteSignal(fn, orders, 'orders');
  if (oneOf(fn, 'method', o.method ?? 'map', ['map', 'vold-kalman']) === 'vold-kalman') {
    if (o.resolution ?? o.overlapPercent ?? o.window) {
      throw new TypeError(`${fn}: resolution, overlapPercent and window are for the method 'map'`);
    }
    const input = readRotation(fn, x, fs, rpm);
    const envelopes = orderEnvelopes(fn, input.signal, input.speed, fs, wanted, o.filter);
    return {
      // The peak is twice the magnitude of the envelope, so the mean square is 2 |a|².
      magnitude: envelopes.map(({ re, im }) =>
        Array.from(re, (v, i) => quantity(2 * (v * v + im[i] * im[i]), amplitude, scale))
      ),
      rpm: input.speed,
      time: input.signal.map((_, i) => i / fs),
    };
  }
  if (o.filter !== undefined) throw new TypeError(`${fn}: filter is for the method 'vold-kalman'`);
  const s = orderSpectra(fn, x, fs, rpm, o);
  const highest = s.rows[s.rows.length - 1];
  const step = s.rows[1];
  return {
    magnitude: wanted.map((v) => {
      if (!(v >= 0 && v <= highest)) {
        throw new RangeError(`${fn}: the orders must be within [0, ${highest}] (got ${v})`);
      }
      return s.power[Math.min(s.rows.length - 1, Math.round(v / step))].map((p) =>
        quantity(p, amplitude, scale)
      );
    }),
    rpm: s.rpm,
    time: s.time,
  };
}
