/**
 * State levels and transitions of a two-level waveform: the base of the pulse metrics.
 *
 * @packageDocumentation
 */
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';

/** Options for {@link statelevels}. */
export interface StateLevelOptions {
  /** Number of histogram bins (default 100). */
  bins?: number;
  /** Level of a sub-histogram: its most frequent bin (`'mode'`, default) or its `'mean'`. */
  method?: 'mode' | 'mean';
  /** Range of the histogram (default: the range of the signal). */
  bounds?: readonly [number, number];
}

/** Result of {@link statelevels}. */
export interface StateLevelResult {
  /** Low and high state level. */
  levels: [number, number];
  /** Number of samples in each bin. */
  histogram: number[];
  /** Center of each bin. */
  binLevels: number[];
}

/**
 * Low and high state level of a two-level waveform by the histogram method of IEEE Std 181 —
 * MATLAB `statelevels`. The histogram is split in the middle of its occupied bins; each level is
 * the mode, or the mean, of one half.
 *
 * @param x - Real waveform with at least 2 samples
 * @param opts - {@link StateLevelOptions}
 * @returns `{ levels, histogram, binLevels }`
 */
export function statelevels(x: SignalInput, opts?: StateLevelOptions): StateLevelResult {
  const fn = 'statelevels';
  const o = checkOptions(fn, opts, ['bins', 'method', 'bounds']);
  const samples = finiteSignal(fn, x, 'x', 2);
  const bins = integerInRange(fn, 'bins', o.bins ?? 100, 2, 1 << 24);
  const method = oneOf(fn, 'method', o.method ?? 'mode', ['mode', 'mean']);
  let lower = Infinity;
  let upper = -Infinity;
  if (o.bounds === undefined) {
    for (const v of samples) {
      lower = Math.min(lower, v);
      upper = Math.max(upper, v);
    }
    // The bounds lie just outside the data, so that the extremes are inside a bin.
    lower -= Number.EPSILON;
    upper += Number.EPSILON;
    if (!(upper > lower)) {
      throw new RangeError(`${fn}: the waveform is constant and has no two states`);
    }
  } else {
    [lower, upper] = numberInterval(fn, 'bounds', o.bounds);
  }
  const width = (upper - lower) / bins;
  const histogram = new Array<number>(bins).fill(0);
  for (const v of samples) {
    const bin = Math.ceil((bins * (v - lower)) / (upper - lower));
    if (bin >= 1 && bin <= bins) histogram[bin - 1]++;
  }
  const first = histogram.findIndex((c) => c > 0);
  if (first < 0) throw new RangeError(`${fn}: no sample is inside the bounds`);
  const last = histogram.findLastIndex((c) => c > 0);
  const middle = first + Math.floor((last - first) / 2);
  const level = (from: number, to: number): number => {
    let best = from;
    let count = 0;
    let moment = 0;
    for (let i = from; i <= to; i++) {
      if (histogram[i] > histogram[best]) best = i;
      count += histogram[i];
      moment += histogram[i] * (i + 0.5);
    }
    return lower + width * (method === 'mode' ? best + 0.5 : moment / count);
  };
  return {
    levels: [level(first, middle), level(middle, last)],
    histogram,
    binLevels: histogram.map((_, i) => lower + (i + 0.5) * width),
  };
}

/** Options that every pulse metric shares. */
export interface PulseOptions {
  /** Sample rate in Hz (default 1). */
  fs?: number;
  /** Time of each sample, instead of `fs`. */
  times?: SignalInput;
  /** Low and high state level (default: {@link statelevels}). */
  stateLevels?: readonly [number, number];
  /** Tolerance of the state boundaries in percent of the amplitude (default 2). */
  tolerance?: number;
}

/** Keys of {@link PulseOptions}. */
export const PULSE_KEYS = ['fs', 'times', 'stateLevels', 'tolerance'] as const;

/** A checked waveform with its state levels. */
export interface Waveform {
  x: number[];
  t: number[];
  low: number;
  high: number;
  /** Half-width of the state boundaries. */
  margin: number;
}

/** Passage from one state to the other. */
export interface Transition {
  rising: boolean;
  /** Last sample inside the state that the transition leaves. */
  start: number;
  /** First sample inside the state that it enters. */
  end: number;
}

/** Check the waveform and resolve its time axis and state levels. */
export function readWaveform(fn: string, x: unknown, opts: Partial<PulseOptions>): Waveform {
  const samples = finiteSignal(fn, x, 'x', 2);
  let t: number[];
  if (opts.times === undefined) {
    const fs = positiveNumber(fn, 'fs', opts.fs ?? 1);
    t = samples.map((_, i) => i / fs);
  } else {
    if (opts.fs !== undefined) throw new RangeError(`${fn}: give fs or times, not both`);
    t = finiteSignal(fn, opts.times, 'times', 2);
    if (t.length !== samples.length || t.some((v, i) => i > 0 && !(v > t[i - 1]))) {
      throw new RangeError(`${fn}: times must increase and have one value per sample`);
    }
  }
  const [low, high] =
    opts.stateLevels === undefined
      ? statelevels(samples).levels
      : numberInterval(fn, 'stateLevels', opts.stateLevels);
  const tolerance = opts.tolerance ?? 2;
  if (typeof tolerance !== 'number' || !(tolerance >= 0 && tolerance < 50)) {
    throw new RangeError(`${fn}: tolerance must be in [0, 50) percent (got ${String(tolerance)})`);
  }
  return { x: samples, t, low, high, margin: ((high - low) * tolerance) / 100 };
}

/**
 * All transitions: passages from the upper boundary of the low state to the lower boundary of
 * the high state, and back. An excursion that returns to its own state is not a transition.
 */
export function findTransitions({ x, low, high, margin }: Waveform): Transition[] {
  const out: Transition[] = [];
  let state: 'low' | 'high' | undefined;
  let last = 0;
  x.forEach((v, i) => {
    const now = v <= low + margin ? 'low' : v >= high - margin ? 'high' : undefined;
    if (now === undefined) return;
    if (state !== undefined && now !== state) {
      out.push({ rising: now === 'high', start: last, end: i });
    }
    state = now;
    last = i;
  });
  return out;
}

/** Interpolated time of the first crossing of `level` inside a transition. */
export function crossingTime({ x, t }: Waveform, tr: Transition, level: number): number {
  for (let i = tr.start; i < tr.end; i++) {
    const crossed = tr.rising
      ? x[i] < level && x[i + 1] >= level
      : x[i] > level && x[i + 1] <= level;
    if (crossed) return t[i] + ((level - x[i]) / (x[i + 1] - x[i])) * (t[i + 1] - t[i]);
  }
  // The transition starts exactly at the level.
  return t[tr.start];
}

/** Level at a percentage of the way from the low to the high state. */
export function percentLevel({ low, high }: Waveform, percent: number): number {
  return low + ((high - low) * percent) / 100;
}
