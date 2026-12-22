import { type f64 } from '../families/types.js';
import { normalQuantileStdAccurate } from '../families/family-core/tail-math.js';
import { CensoredData } from './censored-data.js';

/** Options for {@link survivalModelFit}. */
export interface SurvivalModelFitOptions {
  /** Confidence level for pointwise survival intervals (default `0.95`). */
  confidence?: f64;
  /** Confidence interval method: `'log-log'` (Kalbfleisch-Prentice, default) or `'linear'` (Greenwood). */
  ciMethod?: 'log-log' | 'linear';
}

/**
 * Fitted nonparametric survival model (Kaplan-Meier + Nelson-Aalen) returned by {@link survivalModelFit}.
 */
export interface SurvivalModel {
  /** Sorted unique event times where at least one event occurred. */
  readonly times: readonly f64[];
  /** Kaplan-Meier survival probability `S(t_i)` at each event time. */
  readonly survival: readonly f64[];
  /** Greenwood standard error of `S(t_i)`. */
  readonly stdError: readonly f64[];
  /** Lower confidence bound for `S(t_i)`. */
  readonly ciLower: readonly f64[];
  /** Upper confidence bound for `S(t_i)`. */
  readonly ciUpper: readonly f64[];
  /** Nelson-Aalen cumulative hazard `H(t_i)` at each event time. */
  readonly cumulativeHazard: readonly f64[];
  /** Number of subjects at risk just prior to each event time. */
  readonly atRisk: readonly number[];
  /** Number of observed events at each event time. */
  readonly events: readonly number[];
  /** Number of censored subjects in `(t_{i-1}, t_i]` (at or before `t_i`). */
  readonly censored: readonly number[];
  /** Confidence level used for intervals. */
  readonly confidence: f64;
  /** Median survival time (smallest `t` with `S(t) <= 0.5`, or `NaN` if never reached). */
  readonly median: f64;
  /** Right-continuous Kaplan-Meier survival step function `S(t)`. */
  survivalFunction: (t: f64) => f64;
  /** Empirical discrete hazard `d_i / n_i` at event time `t` (`0` elsewhere). */
  hazardFunction: (t: f64) => f64;
  /** Right-continuous Nelson-Aalen cumulative hazard step function `H(t)`. */
  cumulativeHazardFunction: (t: f64) => f64;
}

interface SurvivalObs {
  time: f64;
  event: boolean;
}

/**
 * Fit a Kaplan-Meier nonparametric survival model (Wolfram `SurvivalModelFit`).
 *
 * Accepts either `(times, events?, opts?)` where `events[i]` is `true`/`1` for an observed event
 * and `false`/`0` for right-censored (defaulting to all events observed), or a {@link CensoredData}
 * instance containing uncensored (event) and right-censored observations.
 *
 * @param input - Event/censoring times array or {@link CensoredData}
 * @param eventsOrOpts - Event indicator array (if `input` is times) or options (if `input` is `CensoredData`)
 * @param maybeOpts - Optional confidence level and CI method
 * @returns Fitted {@link SurvivalModel}
 */
export function survivalModelFit(
  input: ArrayLike<f64> | CensoredData,
  eventsOrOpts?: ArrayLike<boolean | number> | SurvivalModelFitOptions,
  maybeOpts?: SurvivalModelFitOptions
): SurvivalModel {
  let obs: SurvivalObs[];
  let opts: SurvivalModelFitOptions;

  if (input instanceof CensoredData) {
    if (input.left.length > 0 || input.interval.length > 0) {
      throw new RangeError(
        'survivalModelFit: Kaplan-Meier supports uncensored and right-censored observations only'
      );
    }
    obs = [];
    for (let i = 0; i < input.uncensored.length; i++) {
      obs.push({ time: input.uncensored[i], event: true });
    }
    for (let i = 0; i < input.right.length; i++) {
      obs.push({ time: input.right[i], event: false });
    }
    opts = (eventsOrOpts as SurvivalModelFitOptions | undefined) ?? {};
  } else {
    if (
      input === null ||
      input === undefined ||
      (!Array.isArray(input) && !ArrayBuffer.isView(input))
    ) {
      throw new TypeError('survivalModelFit: input must be an array of times or CensoredData');
    }
    const isEventArray =
      eventsOrOpts !== undefined &&
      (Array.isArray(eventsOrOpts) || ArrayBuffer.isView(eventsOrOpts));
    const events = isEventArray ? (eventsOrOpts as ArrayLike<boolean | number>) : undefined;
    opts = (isEventArray ? maybeOpts : (eventsOrOpts as SurvivalModelFitOptions | undefined)) ?? {};

    if (events !== undefined && events.length !== input.length) {
      throw new RangeError('survivalModelFit: times and events must have the same length');
    }
    obs = new Array<SurvivalObs>(input.length);
    for (let i = 0; i < input.length; i++) {
      const t = input[i];
      if (typeof t !== 'number' || !Number.isFinite(t)) {
        throw new RangeError(`survivalModelFit: times[${i}] must be a finite number`);
      }
      const ev = events !== undefined ? Boolean(events[i]) : true;
      obs[i] = { time: t, event: ev };
    }
  }

  if (obs.length === 0) {
    throw new RangeError('survivalModelFit: data must be non-empty');
  }

  const confidence = opts.confidence ?? 0.95;
  if (
    typeof confidence !== 'number' ||
    !Number.isFinite(confidence) ||
    confidence <= 0 ||
    confidence >= 1
  ) {
    throw new RangeError(`survivalModelFit: confidence must be in (0, 1) (got ${confidence})`);
  }
  const ciMethod = opts.ciMethod ?? 'log-log';
  if (ciMethod !== 'log-log' && ciMethod !== 'linear') {
    throw new TypeError(`survivalModelFit: unknown ciMethod "${String(ciMethod)}"`);
  }

  // Sort ascending by time; at tied times, events occur just before censoring (standard KM rule).
  obs.sort((a, b) =>
    a.time !== b.time ? a.time - b.time : a.event === b.event ? 0 : a.event ? -1 : 1
  );

  const times: f64[] = [];
  const survival: f64[] = [];
  const stdError: f64[] = [];
  const ciLower: f64[] = [];
  const ciUpper: f64[] = [];
  const cumulativeHazard: f64[] = [];
  const atRisk: number[] = [];
  const eventsArr: number[] = [];
  const censoredArr: number[] = [];

  const z = normalQuantileStdAccurate(0.5 * (1 + confidence));
  let nRisk = obs.length;
  let s = 1;
  let greenwoodSum = 0;
  let cumHaz = 0;
  let i = 0;

  while (i < obs.length) {
    const t = obs[i].time;
    let d = 0;
    let c = 0;
    while (i < obs.length && obs[i].time === t) {
      if (obs[i].event) d++;
      else c++;
      i++;
    }
    if (d > 0) {
      s *= 1 - d / nRisk;
      cumHaz += d / nRisk;
      if (nRisk > d) {
        greenwoodSum += d / (nRisk * (nRisk - d));
      }
      const se = s * Math.sqrt(greenwoodSum);
      let lo: f64;
      let hi: f64;
      if (s <= 0 || s >= 1 || se === 0) {
        lo = s;
        hi = s;
      } else if (ciMethod === 'linear') {
        lo = Math.max(0, s - z * se);
        hi = Math.min(1, s + z * se);
      } else {
        // Kalbfleisch-Prentice log-log transformation: S^(exp(+- z * sqrt(greenwoodSum) / |ln S|))
        const logS = Math.log(s);
        const factor = (z * Math.sqrt(greenwoodSum)) / Math.abs(logS);
        lo = Math.pow(s, Math.exp(factor));
        hi = Math.pow(s, Math.exp(-factor));
      }

      times.push(t);
      survival.push(s);
      stdError.push(se);
      ciLower.push(lo);
      ciUpper.push(hi);
      cumulativeHazard.push(cumHaz);
      atRisk.push(nRisk);
      eventsArr.push(d);
      censoredArr.push(c);
    }
    nRisk -= d + c;
  }

  let median = NaN;
  for (let j = 0; j < times.length; j++) {
    if (survival[j] <= 0.5) {
      median = times[j];
      break;
    }
  }

  const indexAtOrBefore = (t: f64): number => {
    if (times.length === 0 || t < times[0]) return -1;
    let lo = 0;
    let hi = times.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (times[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
    return lo;
  };

  return {
    times,
    survival,
    stdError,
    ciLower,
    ciUpper,
    cumulativeHazard,
    atRisk,
    events: eventsArr,
    censored: censoredArr,
    confidence,
    median,
    survivalFunction: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const idx = indexAtOrBefore(t);
      return idx < 0 ? 1 : survival[idx];
    },
    hazardFunction: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const idx = indexAtOrBefore(t);
      if (idx < 0 || times[idx] !== t) return 0;
      return eventsArr[idx] / atRisk[idx];
    },
    cumulativeHazardFunction: (t: f64) => {
      if (Number.isNaN(t)) return NaN;
      const idx = indexAtOrBefore(t);
      return idx < 0 ? 0 : cumulativeHazard[idx];
    },
  };
}
