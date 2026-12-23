/**
 * Pulse and transition metrics of two-level waveforms: `midcross`, `risetime`, `falltime`,
 * `slewrate`, `overshoot`, `undershoot`, `settlingtime`, `pulsewidth`, `pulseperiod`, `pulsesep`
 * and `dutycycle` (MATLAB Signal Processing Toolbox).
 *
 * The state levels come from `statelevels`. A transition is a passage between the 2 % boundaries
 * of the two states; its reference instants are found by linear interpolation between samples.
 * Every metric returns one value per transition or pulse, in time order, and an empty array when
 * the waveform has none.
 *
 * @packageDocumentation
 */
import {
  checkOptions,
  numberInterval,
  oneOf,
  positiveNumber,
  type SignalInput,
} from '../spectral/spectral-options.js';
import {
  crossingTime,
  findTransitions,
  percentLevel,
  PULSE_KEYS,
  readWaveform,
  type PulseOptions,
  type Transition,
  type Waveform,
} from './state-levels.js';

/** Options for {@link midcross} and the pulse functions. */
export interface MidcrossOptions extends PulseOptions {
  /** Level of the crossing in percent of the amplitude (default 50). */
  midPercent?: number;
}

/** Options for {@link risetime}, {@link falltime} and {@link slewrate}. */
export interface TransitionOptions extends PulseOptions {
  /** Lower and upper reference level in percent of the amplitude (default `[10, 90]`). */
  percentReferenceLevels?: readonly [number, number];
}

/** Options for {@link overshoot} and {@link undershoot}. */
export interface AberrationOptions extends TransitionOptions {
  /**
   * `'postshoot'` (default) looks after the transition and measures from the state that it
   * enters; `'preshoot'` looks before it and measures from the state that it leaves.
   */
  region?: 'postshoot' | 'preshoot';
  /** Length of the region in transition durations (default 3). */
  seekFactor?: number;
}

/** Options for {@link settlingtime}. */
export interface SettlingOptions extends MidcrossOptions {
  /** Time after the mid crossing in which the waveform must settle. */
  duration: number;
}

/** Options for {@link pulsewidth}, {@link pulseperiod}, {@link pulsesep}, {@link dutycycle}. */
export interface PulseTrainOptions extends MidcrossOptions {
  /** `'positive'` (default): a pulse starts with a rising transition; `'negative'`: falling. */
  polarity?: 'positive' | 'negative';
}

/** Mid-reference level crossings of {@link midcross}. */
export interface MidcrossResult {
  /** Time of each crossing. */
  crossings: number[];
  /** Mid-reference level. */
  level: number;
}

/** Transition times and reference crossings. */
export interface TransitionTimeResult {
  /** Duration of each transition between the reference levels. */
  duration: number[];
  /** Time of each crossing of the lower reference level. */
  lowerCross: number[];
  /** Time of each crossing of the upper reference level. */
  upperCross: number[];
  /** Lower reference level. */
  lowerLevel: number;
  /** Upper reference level. */
  upperLevel: number;
}

/** Slew rates and reference crossings of {@link slewrate}. */
export interface SlewrateResult extends Omit<TransitionTimeResult, 'duration'> {
  /** Slope of each transition: positive for a rising, negative for a falling one. */
  rate: number[];
}

/** Aberrations of {@link overshoot} and {@link undershoot}. */
export interface AberrationResult {
  /** Aberration of each transition in percent of the amplitude; 0 when there is none. */
  percent: number[];
  /** Extreme level in each region. */
  levels: number[];
  /** Time of the extreme in each region. */
  instants: number[];
}

/** Settling of {@link settlingtime}; `NaN` for a transition that does not settle. */
export interface SettlingResult {
  /** Time from the mid crossing to the last entry into the state boundaries. */
  duration: number[];
  /** Level at the settling instant: the state boundary that the waveform crosses. */
  levels: number[];
  /** Settling instant. */
  instants: number[];
}

/** One measurement per pulse with the crossings that bound it. */
export interface PulseResult {
  /** Width, period, separation or duty cycle of each pulse. */
  values: number[];
  /** Mid crossing that starts each pulse. */
  initialCross: number[];
  /** Mid crossing that ends each pulse. */
  finalCross: number[];
  /** Mid crossing that starts the next pulse. */
  nextCross: number[];
  /** Mid-reference level. */
  level: number;
}

function midPercentOf(fn: string, value: number | undefined): number {
  const percent = value ?? 50;
  if (typeof percent !== 'number' || !(percent > 0 && percent < 100)) {
    throw new RangeError(`${fn}: midPercent must be between 0 and 100 (got ${String(percent)})`);
  }
  return percent;
}

/**
 * Times at which a two-level waveform crosses its mid-reference level — MATLAB `midcross`.
 *
 * @param x - Real waveform
 * @param opts - {@link MidcrossOptions}
 * @returns `{ crossings, level }`
 */
export function midcross(x: SignalInput, opts?: MidcrossOptions): MidcrossResult {
  const o = checkOptions('midcross', opts, [...PULSE_KEYS, 'midPercent']);
  const wave = readWaveform('midcross', x, o);
  const level = percentLevel(wave, midPercentOf('midcross', o.midPercent));
  return { crossings: findTransitions(wave).map((tr) => crossingTime(wave, tr, level)), level };
}

function referenceLevels(
  fn: string,
  wave: Waveform,
  value: readonly [number, number] | undefined
): [number, number] {
  const [lo, hi] = numberInterval(fn, 'percentReferenceLevels', value ?? [10, 90]);
  if (lo <= 0 || hi >= 100) {
    throw new RangeError(`${fn}: percentReferenceLevels must be between 0 and 100`);
  }
  return [percentLevel(wave, lo), percentLevel(wave, hi)];
}

function transitionTimes(
  fn: string,
  x: unknown,
  opts: TransitionOptions | undefined,
  keep: (tr: Transition) => boolean
): TransitionTimeResult {
  const o = checkOptions(fn, opts, [...PULSE_KEYS, 'percentReferenceLevels']);
  const wave = readWaveform(fn, x, o);
  const [lowerLevel, upperLevel] = referenceLevels(fn, wave, o.percentReferenceLevels);
  const transitions = findTransitions(wave).filter(keep);
  const lowerCross = transitions.map((tr) => crossingTime(wave, tr, lowerLevel));
  const upperCross = transitions.map((tr) => crossingTime(wave, tr, upperLevel));
  return {
    duration: upperCross.map((u, i) => Math.abs(u - lowerCross[i])),
    lowerCross,
    upperCross,
    lowerLevel,
    upperLevel,
  };
}

/**
 * Duration of each rising transition from the 10 % to the 90 % reference level — MATLAB
 * `risetime`.
 *
 * @param x - Real waveform
 * @param opts - {@link TransitionOptions}
 * @returns `{ duration, lowerCross, upperCross, lowerLevel, upperLevel }`
 */
export function risetime(x: SignalInput, opts?: TransitionOptions): TransitionTimeResult {
  return transitionTimes('risetime', x, opts, (tr) => tr.rising);
}

/**
 * Duration of each falling transition from the 90 % to the 10 % reference level — MATLAB
 * `falltime`.
 *
 * @param x - Real waveform
 * @param opts - {@link TransitionOptions}
 * @returns `{ duration, lowerCross, upperCross, lowerLevel, upperLevel }`
 */
export function falltime(x: SignalInput, opts?: TransitionOptions): TransitionTimeResult {
  return transitionTimes('falltime', x, opts, (tr) => !tr.rising);
}

/**
 * Slope of each transition between the 10 % and the 90 % reference level — MATLAB `slewrate`.
 *
 * @param x - Real waveform
 * @param opts - {@link TransitionOptions}
 * @returns `{ rate, lowerCross, upperCross, lowerLevel, upperLevel }`
 */
export function slewrate(x: SignalInput, opts?: TransitionOptions): SlewrateResult {
  const { lowerCross, upperCross, lowerLevel, upperLevel } = transitionTimes(
    'slewrate',
    x,
    opts,
    () => true
  );
  const rate = upperCross.map((u, i) => (upperLevel - lowerLevel) / (u - lowerCross[i]));
  return { rate, lowerCross, upperCross, lowerLevel, upperLevel };
}

function aberrations(
  fn: string,
  x: unknown,
  opts: AberrationOptions | undefined,
  sign: 1 | -1
): AberrationResult {
  const o = checkOptions(fn, opts, [
    ...PULSE_KEYS,
    'percentReferenceLevels',
    'region',
    'seekFactor',
  ]);
  const region = oneOf(fn, 'region', o.region ?? 'postshoot', ['postshoot', 'preshoot']);
  const seek = positiveNumber(fn, 'seekFactor', o.seekFactor ?? 3);
  const wave = readWaveform(fn, x, o);
  const [lowerLevel, upperLevel] = referenceLevels(fn, wave, o.percentReferenceLevels);
  const transitions = findTransitions(wave);
  const { t, low, high } = wave;
  const result: AberrationResult = { percent: [], levels: [], instants: [] };
  transitions.forEach((tr, k) => {
    const span =
      seek * Math.abs(crossingTime(wave, tr, upperLevel) - crossingTime(wave, tr, lowerLevel));
    let first: number;
    let last: number;
    if (region === 'postshoot') {
      first = tr.end;
      last = first;
      const limit = transitions[k + 1]?.start ?? t.length - 1;
      while (last < limit && t[last + 1] <= t[first] + span) last++;
    } else {
      last = tr.start;
      first = last;
      const limit = transitions[k - 1]?.end ?? 0;
      while (first > limit && t[first - 1] >= t[last] - span) first--;
    }
    let at = first;
    for (let i = first; i <= last; i++) if (sign * wave.x[i] > sign * wave.x[at]) at = i;
    const state = (region === 'postshoot') === tr.rising ? high : low;
    result.percent.push(Math.max(0, (100 * sign * (wave.x[at] - state)) / (high - low)));
    result.levels.push(wave.x[at]);
    result.instants.push(t[at]);
  });
  return result;
}

/**
 * Overshoot of each transition in percent of the amplitude — MATLAB `overshoot`: the largest
 * deviation above the final state (`'postshoot'`) or above the initial state (`'preshoot'`).
 *
 * @param x - Real waveform
 * @param opts - {@link AberrationOptions}
 * @returns `{ percent, levels, instants }`
 */
export function overshoot(x: SignalInput, opts?: AberrationOptions): AberrationResult {
  return aberrations('overshoot', x, opts, 1);
}

/**
 * Undershoot of each transition in percent of the amplitude — MATLAB `undershoot`: the largest
 * deviation below the final state (`'postshoot'`) or below the initial state (`'preshoot'`).
 *
 * @param x - Real waveform
 * @param opts - {@link AberrationOptions}
 * @returns `{ percent, levels, instants }`
 */
export function undershoot(x: SignalInput, opts?: AberrationOptions): AberrationResult {
  return aberrations('undershoot', x, opts, -1);
}

/**
 * Settling time of each transition — MATLAB `settlingtime`: the time from the mid crossing to
 * the last entry of the waveform into the boundaries (`tolerance`, 2 %) of the final state.
 *
 * @param x - Real waveform
 * @param opts - {@link SettlingOptions}; `duration` is the `d` of MATLAB
 * @returns `{ duration, levels, instants }`; `NaN` when the waveform is outside the boundaries at
 *   the end of the interval, or when the next transition or the end of the data comes first
 */
export function settlingtime(x: SignalInput, opts: SettlingOptions): SettlingResult {
  const fn = 'settlingtime';
  const o = checkOptions(fn, opts, [...PULSE_KEYS, 'midPercent', 'duration']);
  const seek = positiveNumber(fn, 'duration', o.duration);
  const wave = readWaveform(fn, x, o);
  const mid = percentLevel(wave, midPercentOf(fn, o.midPercent));
  const { t, margin } = wave;
  const transitions = findTransitions(wave);
  const result: SettlingResult = { duration: [], levels: [], instants: [] };
  transitions.forEach((tr, k) => {
    const cross = crossingTime(wave, tr, mid);
    const state = tr.rising ? wave.high : wave.low;
    const outside = (i: number): boolean => Math.abs(wave.x[i] - state) > margin;
    const limit = transitions[k + 1]?.start ?? t.length - 1;
    let last = tr.start;
    while (last < limit && t[last + 1] <= cross + seek) last++;
    if (t[limit] < cross + seek || outside(last)) {
      result.duration.push(NaN);
      result.levels.push(NaN);
      result.instants.push(NaN);
      return;
    }
    let i = last;
    while (i > tr.start && !outside(i - 1)) i--;
    // Sample i - 1 is outside and sample i inside: interpolate the crossing of the boundary.
    const level = wave.x[i - 1] > state ? state + margin : state - margin;
    const fraction = (level - wave.x[i - 1]) / (wave.x[i] - wave.x[i - 1]);
    const instant = t[i - 1] + fraction * (t[i] - t[i - 1]);
    result.duration.push(instant - cross);
    result.levels.push(level);
    result.instants.push(instant);
  });
  return result;
}

function pulses(
  fn: string,
  x: unknown,
  opts: PulseTrainOptions | undefined,
  needsNext: boolean,
  measure: (initial: number, final: number, next: number) => number
): PulseResult {
  const o = checkOptions(fn, opts, [...PULSE_KEYS, 'midPercent', 'polarity']);
  const polarity = oneOf(fn, 'polarity', o.polarity ?? 'positive', ['positive', 'negative']);
  const wave = readWaveform(fn, x, o);
  const level = percentLevel(wave, midPercentOf(fn, o.midPercent));
  const transitions = findTransitions(wave);
  const cross = transitions.map((tr) => crossingTime(wave, tr, level));
  const result: PulseResult = {
    values: [],
    initialCross: [],
    finalCross: [],
    nextCross: [],
    level,
  };
  transitions.forEach((tr, k) => {
    if (tr.rising !== (polarity === 'positive')) return;
    if (k + (needsNext ? 2 : 1) >= cross.length) return;
    const next = cross[k + 2] ?? NaN;
    result.values.push(measure(cross[k], cross[k + 1], next));
    result.initialCross.push(cross[k]);
    result.finalCross.push(cross[k + 1]);
    result.nextCross.push(next);
  });
  return result;
}

/**
 * Width of each pulse between its mid crossings — MATLAB `pulsewidth`.
 *
 * @param x - Real waveform
 * @param opts - {@link PulseTrainOptions}
 * @returns A {@link PulseResult}; `nextCross` of the last pulse can be `NaN`
 */
export function pulsewidth(x: SignalInput, opts?: PulseTrainOptions): PulseResult {
  return pulses('pulsewidth', x, opts, false, (initial, final) => final - initial);
}

/**
 * Period of each pulse: from its first mid crossing to that of the next pulse — MATLAB
 * `pulseperiod`.
 *
 * @param x - Real waveform
 * @param opts - {@link PulseTrainOptions}
 * @returns A {@link PulseResult}; the last pulse has no period and is left out
 */
export function pulseperiod(x: SignalInput, opts?: PulseTrainOptions): PulseResult {
  return pulses('pulseperiod', x, opts, true, (initial, _final, next) => next - initial);
}

/**
 * Separation of adjacent pulses: from the end of a pulse to the start of the next — MATLAB
 * `pulsesep`.
 *
 * @param x - Real waveform
 * @param opts - {@link PulseTrainOptions}
 * @returns A {@link PulseResult}; the last pulse is left out
 */
export function pulsesep(x: SignalInput, opts?: PulseTrainOptions): PulseResult {
  return pulses('pulsesep', x, opts, true, (_initial, final, next) => next - final);
}

/**
 * Duty cycle of a pulse train — MATLAB `dutycycle`: the ratio of the width to the period of each
 * pulse; or, for two numbers, the product of a pulse width and a repetition frequency.
 *
 * @param x - Real waveform, or the pulse width `tau`
 * @param opts - {@link PulseTrainOptions}, or the pulse repetition frequency
 * @returns A {@link PulseResult}, or a number for two numbers, which is NaN if one of them is
 * @example
 * dutycycle(0.002, 100); // 0.2
 */
export function dutycycle(tau: number, prf: number): number;
export function dutycycle(x: SignalInput, opts?: PulseTrainOptions): PulseResult;
export function dutycycle(
  x: SignalInput | number,
  opts?: PulseTrainOptions | number
): PulseResult | number {
  if (typeof x === 'number' || typeof opts === 'number') {
    if (Number.isNaN(x) || Number.isNaN(opts)) return NaN;
    const tau = positiveNumber('dutycycle', 'tau', x);
    const prf = positiveNumber('dutycycle', 'prf', opts);
    if (tau * prf > 1) throw new RangeError('dutycycle: tau * prf must be at most 1');
    return tau * prf;
  }
  return pulses(
    'dutycycle',
    x,
    opts,
    true,
    (initial, final, next) => (final - initial) / (next - initial)
  );
}
