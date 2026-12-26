/**
 * Rotational speed from a tachometer signal (`tachorpm`) or from the vibration itself (`rpmtrack`).
 *
 * @packageDocumentation
 */
import { bsplineEval, bsplineFit } from '../../numeric/elementwise-and-fitting/bspline.js';
import { crossingTime, findTransitions, readWaveform } from '../measurements/state-levels.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { smoothPath } from '../time-scale/ridge-tracking.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Linear interpolation that is constant outside the points. */
export function clampedLinear(
  t: readonly number[],
  y: readonly number[],
  at: readonly number[]
): number[] {
  let i = 0;
  let previous = -Infinity;
  return at.map((v) => {
    if (v < previous) i = 0;
    previous = v;
    while (i < t.length - 1 && t[i + 1] < v) i++;
    if (v <= t[0]) return y[0];
    if (i >= t.length - 1) return y[t.length - 1];
    return y[i] + ((v - t[i]) / (t[i + 1] - t[i])) * (y[i + 1] - y[i]);
  });
}

/** Check the signal and the speed of each sample. */
export function readRotation(
  fn: string,
  x: unknown,
  fs: unknown,
  rpm: unknown
): { signal: number[]; speed: number[]; fs: number } {
  const signal = finiteSignal(fn, x, 'x', 2);
  const rate = positiveNumber(fn, 'fs', fs);
  const values = typeof rpm === 'number' ? signal.map(() => rpm) : finiteSignal(fn, rpm, 'rpm');
  if (values.length !== signal.length) {
    throw new RangeError(
      `${fn}: rpm must have one value per sample (got ${values.length} for ${signal.length})`
    );
  }
  if (!values.every((v) => v > 0 && v < Infinity))
    throw new RangeError(`${fn}: rpm must be positive`);
  return { signal, speed: values, fs: rate };
}

/** Angle of the shaft in revolutions at each sample, from the trapezoidal rule. */
export function shaftAngle(speed: readonly number[], fs: number): number[] {
  let sum = 0;
  return speed.map((v, i) => (i === 0 ? 0 : (sum += (v + speed[i - 1]) / (120 * fs))));
}

/** Options for {@link tachorpm}. */
export interface TachorpmOptions {
  /** Number of pulses in one revolution (default 1). */
  pulsesPerRev?: number;
  /** Sampling frequency of the result (default: that of the signal). */
  outputFs?: number;
  /**
   * `'smooth'` (default) fits a cubic B-spline to the speeds by least squares; `'linear'`
   * interpolates them.
   */
  fitType?: 'smooth' | 'linear';
  /** Number of breakpoints of the spline (default 10, or fewer for a few pulses). */
  fitPoints?: number;
  /** Low and high level of the pulses (default: from the histogram of the signal). */
  stateLevels?: readonly [number, number];
}

/** Result of {@link tachorpm}. */
export interface TachorpmResult {
  /** Rotational speed in revolutions per minute. */
  rpm: number[];
  /** Time of each value. */
  t: number[];
  /** Times of the pulses: their rising edges at half height. */
  tp: number[];
}

/**
 * Rotational speed from the pulses of a tachometer, matching MATLAB `[rpm, t, tp] = tachorpm(x, fs)`.
 *
 * The time between two rising edges gives the speed at the middle of the interval. Before the first
 * and after the last of these points the speed is constant.
 *
 * @param x - Tachometer signal
 * @param fs - Sampling frequency in Hz
 * @param opts - {@link TachorpmOptions}
 */
export function tachorpm(x: SignalInput, fs: number, opts?: TachorpmOptions): TachorpmResult {
  const fn = 'tachorpm';
  const o = checkOptions(fn, opts, [
    'pulsesPerRev',
    'outputFs',
    'fitType',
    'fitPoints',
    'stateLevels',
  ]);
  positiveNumber(fn, 'fs', fs);
  const perRev = positiveNumber(fn, 'pulsesPerRev', o.pulsesPerRev ?? 1);
  const rate = positiveNumber(fn, 'outputFs', o.outputFs ?? fs);
  const type = oneOf(fn, 'fitType', o.fitType ?? 'smooth', ['smooth', 'linear']);
  const points = integerInRange(fn, 'fitPoints', o.fitPoints ?? 10, 2, 10_000);
  const wave = readWaveform(fn, x, { fs, stateLevels: o.stateLevels });
  const middle = (wave.low + wave.high) / 2;
  const tp = findTransitions(wave)
    .filter((tr) => tr.rising)
    .map((tr) => crossingTime(wave, tr, middle));
  if (tp.length < 2)
    throw new RangeError(`${fn}: x must have at least 2 pulses (got ${tp.length})`);
  const at = tp.slice(1).map((v, i) => (v + tp[i]) / 2);
  const speed = tp.slice(1).map((v, i) => 60 / (perRev * (v - tp[i])));
  const count = Math.floor(((wave.x.length - 1) / fs) * rate + 1e-9) + 1;
  const t = Array.from({ length: count }, (_, i) => i / rate);
  if (type === 'linear' || at.length < 5) return { rpm: clampedLinear(at, speed, t), t, tp };
  const curve = bsplineFit(at, speed, { nknots: Math.min(points, at.length - 2) - 2 });
  const [first, last] = [at[0], at[at.length - 1]];
  const rpm = t.map((v) => bsplineEval(curve, Math.min(last, Math.max(first, v))));
  return { rpm, t, tp };
}

/** Options for {@link rpmtrack}. */
export interface RpmtrackOptions {
  /** Length of a time segment in samples (default `n / 16`, at least 32). */
  segmentLength?: number;
  /** Penalty for a change of the frequency by one bin between two segments (default 0.05). */
  penalty?: number;
  /** Frequencies that the track may use (default: 0 to `fs / 2`). */
  frequencyLimits?: readonly [number, number];
}

/**
 * Rotational speed from the vibration signal of a machine, matching MATLAB `rpm = rpmtrack(x, fs,
 * order, p)`: follows the ridge of one order in the time-frequency plane through the given points.
 *
 * The spectra use a Hann window with 87.5 % overlap. The ridge has the largest sum of the logarithms
 * of the magnitudes less the penalty for its jumps, and it passes within one bin of each point.
 *
 * @param x - Vibration signal
 * @param fs - Sampling frequency in Hz
 * @param order - Order of the ridge: its frequency divided by the rotational frequency
 * @param points - Points `[time, frequency]` on the ridge in s and Hz, at least one
 * @param opts - {@link RpmtrackOptions}
 * @returns Speed in revolutions per minute at the time of each sample
 */
export function rpmtrack(
  x: SignalInput,
  fs: number,
  order: number,
  points: readonly (readonly [number, number])[],
  opts?: RpmtrackOptions
): { rpm: number[]; t: number[] } {
  const fn = 'rpmtrack';
  const o = checkOptions(fn, opts, ['segmentLength', 'penalty', 'frequencyLimits']);
  positiveNumber(fn, 'fs', fs);
  positiveNumber(fn, 'order', order);
  const signal = finiteSignal(fn, x, 'x', 16);
  const n = signal.length;
  const size = integerInRange(
    fn,
    'segmentLength',
    o.segmentLength ?? Math.min(n, Math.max(32, n >> 4)),
    8,
    n
  );
  const penalty = positiveNumber(fn, 'penalty', o.penalty ?? 0.05);
  const [low, high] = numberInterval(fn, 'frequencyLimits', o.frequencyLimits ?? [0, fs / 2]);
  if (!(low >= 0) || !(high <= fs / 2)) {
    throw new RangeError(`${fn}: frequencyLimits must be within [0, ${fs / 2}]`);
  }
  if (!Array.isArray(points))
    throw new TypeError(`${fn}: points must be an array of [time, frequency]`);
  const marks = points.map((p) => finiteSignal(fn, p, 'a point', 2));
  if (marks.length === 0) throw new RangeError(`${fn}: points must hold at least one point`);
  const duration = (n - 1) / fs;
  const outside = marks.find(
    ([t, f, ...rest]) => rest.length > 0 || t < 0 || t > duration || f < low || f > high || f === 0
  );
  if (outside !== undefined) {
    throw new RangeError(
      `${fn}: the point [${outside.join(', ')}] is outside the time-frequency plane`
    );
  }

  // Spectra with a frequency grid four times as fine as the resolution
  const hop = Math.max(1, size >> 3);
  const length = 4 * size;
  const window = Array.from(
    { length: size },
    (_, i) => Math.sin((Math.PI * (i + 0.5)) / size) ** 2
  );
  const from = Math.max(1, Math.ceil((low * length) / fs));
  const to = Math.min((length >> 1) - 1, Math.floor((high * length) / fs));
  const starts = Array.from({ length: Math.floor((n - size) / hop) + 1 }, (_, i) => i * hop);
  const times = starts.map((s) => (s + (size - 1) / 2) / fs);
  const magnitudes = starts.map((s) => {
    const part = new Float64Array(length);
    for (let i = 0; i < size; i++) part[i] = window[i] * signal[s + i];
    const { real, imag } = fftExactFloat64(part);
    return Float64Array.from({ length: (length >> 1) + 1 }, (_, k) =>
      Math.log(Math.max(Math.hypot(real[k], imag[k]), Number.MIN_VALUE))
    );
  });
  const allowed = times.map((): [number, number] => [from, to]);
  for (const [t, f] of marks) {
    const column = Math.min(
      times.length - 1,
      Math.max(0, Math.round((t * fs - (size - 1) / 2) / hop))
    );
    const bin = Math.min(to, Math.max(from, Math.round((f * length) / fs)));
    allowed[column] = [Math.max(from, bin - 4), Math.min(to, bin + 4)];
  }
  const path = smoothPath(
    (i, j) => {
      const k = i + from;
      return k < allowed[j][0] || k > allowed[j][1] ? Infinity : -magnitudes[j][k];
    },
    to - from + 1,
    times.length,
    penalty
  );
  // The smooth path can pass beside a peak. Its peak is within the main lobe, 4 bins at most, and
  // the vertex of the parabola through the logarithms around it refines the frequency.
  const frequency = path.map((i, j) => {
    const m = magnitudes[j];
    let k = i + from;
    for (let step = 0; step < 4; step++) {
      const next = m[k + 1] > m[k] ? k + 1 : m[k - 1] > m[k] ? k - 1 : k;
      if (next === k || next < from || next > to) break;
      k = next;
    }
    const [a, b, c] = [m[k - 1], m[k], m[k + 1]];
    const curvature = a - 2 * b + c;
    const offset = curvature < 0 && b >= a && b >= c ? (0.5 * (a - c)) / curvature : 0;
    return ((k + offset) * fs) / length;
  });
  const t = signal.map((_, i) => i / fs);
  return {
    rpm: clampedLinear(
      times,
      frequency.map((f) => (60 * f) / order),
      t
    ),
    t,
  };
}
