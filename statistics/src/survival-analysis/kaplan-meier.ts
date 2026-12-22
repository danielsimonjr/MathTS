/**
 * Non-parametric Kaplan-Meier survival function estimator with right-censoring,
 * Nelson-Aalen cumulative hazard, Greenwood standard error, and confidence intervals
 * (MATLAB `survival` / `ecdf` survival surface).
 */
import { _normalQuantileStd } from '../families/scalars.js';
import { assertDoeFiniteNumber, assertFiniteVector } from '../experimental-design/helpers.js';
import { type f64 } from '../families/types.js';
import { normalQuantileStdAccurate } from '../families/family-core/tail-math.js';
import { CensoredData } from './censored-data.js';

/** Confidence interval transformation for {@link survival}. */
export type SurvivalConfType = 'log-log' | 'plain' | 'log';

/** Options for {@link survival}. */
export interface SurvivalOptions {
  /**
   * Right-censoring indicators of length `n`: `1` or `true` denotes a right-censored
   * observation, `0` or `false` denotes an observed event (MATLAB convention).
   * Mutually exclusive with `event`.
   */
  censoring?: readonly (boolean | number)[];
  /**
   * Event indicators of length `n`: `1` or `true` denotes an observed event, `0` or `false`
   * denotes right-censored. Mutually exclusive with `censoring`.
   */
  event?: readonly (boolean | number)[];
  /** Optional positive observation weights (length `n`, default all `1`). */
  weights?: readonly number[] | Float64Array;
  /** Significance level in `(0, 1)` for pointwise confidence bounds (default `0.05` for 95% CI). */
  alpha?: number;
  /**
   * Confidence interval scale (default `'log-log'`, Kalbfleisch-Prentice / MATLAB `ecdf` bounds):
   * - `'log-log'`: `S(t)^{exp(±z * se_loglog)}` (always lies in `[0, 1]`)
   * - `'plain'`: Greenwood linear `S(t) ± z * se` clamped to `[0, 1]`
   * - `'log'`: `S(t) * exp(±z * se / S(t))` clamped to `[0, 1]`
   */
  confType?: SurvivalConfType;
}

/** Kaplan-Meier survival estimate returned by {@link survival}. */
export interface SurvivalResult {
  /** Unique sorted event times `t_1 < t_2 < ... < t_m`. */
  time: number[];
  /** Product-limit survival probabilities `S(t_k)`. */
  survival: number[];
  /** Nelson-Aalen cumulative hazard estimates `H(t_k) = sum_{j <= k} d_j / n_j`. */
  cumHazard: number[];
  /** Greenwood standard error `se(S(t_k))`. */
  se: number[];
  /** Lower `(1 - alpha)` confidence bound at each event time. */
  lower: number[];
  /** Upper `(1 - alpha)` confidence bound at each event time. */
  upper: number[];
  /** Number (or weighted sum) at risk immediately prior to each event time `t_k`. */
  atRisk: number[];
  /** Number (or weighted sum) of events at each event time `t_k`. */
  events: number[];
  /** Number (or weighted sum) of right-censored observations in `(t_{k-1}, t_k]`. */
  censored: number[];
  /** Estimated median survival time (`inf { t : S(t) <= 0.5 }`, or `NaN` if `S` stays above `0.5`). */
  medianSurvival: number;
  /** Total number of observations. */
  numObservations: number;
  /** Total number of uncensored events. */
  numEvents: number;
  /** Total number of right-censored observations. */
  numCensored: number;
  /** Right-continuous Kaplan-Meier step function `S(t)` (`1` for `t < t_1`). */
  evaluate: (t: number) => number;
}

/** Parse a `censoring` or `event` indicator vector into a boolean `isEvent` array (`true` = observed event). */
export function parseEventIndicators(
  fn: string,
  n: number,
  censoring?: readonly (boolean | number)[],
  event?: readonly (boolean | number)[]
): boolean[] {
  if (censoring !== undefined && event !== undefined) {
    throw new RangeError(`${fn}: specify at most one of 'censoring' or 'event'`);
  }
  const src = censoring ?? event;
  const invert = censoring !== undefined;
  if (src === undefined) {
    return new Array<boolean>(n).fill(true);
  }
  if (!Array.isArray(src)) {
    throw new TypeError(
      `${fn}: ${invert ? 'censoring' : 'event'} must be an array of booleans or 0/1`
    );
  }
  if (src.length !== n) {
    throw new RangeError(
      `${fn}: ${invert ? 'censoring' : 'event'} length (${src.length}) must match times length (${n})`
    );
  }
  const out = new Array<boolean>(n);
  for (let i = 0; i < n; i++) {
    const v = src[i];
    let flag: boolean;
    if (typeof v === 'boolean') {
      flag = v;
    } else if (typeof v === 'number' && (v === 0 || v === 1)) {
      flag = v === 1;
    } else {
      throw new TypeError(
        `${fn}: ${invert ? 'censoring' : 'event'}[${i}] must be a boolean or 0/1`
      );
    }
    out[i] = invert ? !flag : flag;
  }
  return out;
}

/**
 * Compute the Kaplan-Meier product-limit survival curve, Nelson-Aalen cumulative hazard,
 * Greenwood standard errors, and pointwise confidence bounds for right-censored time-to-event
 * data (MATLAB `survival`).
 *
 * @param times - Non-negative finite survival / censoring times (length `n >= 1`)
 * @param opts - Optional `{ censoring, event, weights, alpha, confType }`
 * @returns Kaplan-Meier survival estimate object
 */
export function survival(
  times: readonly number[] | Float64Array,
  opts?: SurvivalOptions
): SurvivalResult {
  const tVec = assertFiniteVector('survival', 'times', times, 1);
  const n = tVec.length;
  for (let i = 0; i < n; i++) {
    if (tVec[i] < 0) {
      throw new RangeError(`survival: times[${i}] must be non-negative (got ${tVec[i]})`);
    }
  }

  const isEvent = parseEventIndicators('survival', n, opts?.censoring, opts?.event);

  let weights: number[];
  if (opts?.weights !== undefined) {
    weights = assertFiniteVector('survival', 'weights', opts.weights, n);
    if (weights.length !== n) {
      throw new RangeError(
        `survival: weights length (${weights.length}) must match times length (${n})`
      );
    }
    for (let i = 0; i < n; i++) {
      if (!(weights[i] > 0)) {
        throw new RangeError(`survival: weights[${i}] must be strictly positive`);
      }
    }
  } else {
    weights = new Array<number>(n).fill(1);
  }

  const alpha =
    opts?.alpha === undefined ? 0.05 : assertDoeFiniteNumber('survival', 'alpha', opts.alpha);
  if (alpha <= 0 || alpha >= 1) {
    throw new RangeError('survival: alpha must lie strictly in (0, 1)');
  }
  const confType: SurvivalConfType = opts?.confType ?? 'log-log';
  if (confType !== 'log-log' && confType !== 'plain' && confType !== 'log') {
    throw new TypeError("survival: confType must be 'log-log', 'plain', or 'log'");
  }
  const zCrit = _normalQuantileStd(1 - alpha / 2);

  // Group observations by unique time ascending.
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => tVec[a] - tVec[b]);

  let totalWeight = 0;
  let numEvents = 0;
  let numCensored = 0;
  for (let i = 0; i < n; i++) {
    totalWeight += weights[i];
    if (isEvent[i]) numEvents++;
    else numCensored++;
  }

  const timeOut: number[] = [];
  const survOut: number[] = [];
  const cumHazOut: number[] = [];
  const seOut: number[] = [];
  const lowerOut: number[] = [];
  const upperOut: number[] = [];
  const atRiskOut: number[] = [];
  const eventsOut: number[] = [];
  const censoredOut: number[] = [];

  let risk = totalWeight;
  let sCur = 1;
  let hCur = 0;
  let greenwoodSum = 0;
  let pendingCensored = 0;

  let idx = 0;
  while (idx < n) {
    const t = tVec[order[idx]];
    let dWeight = 0;
    let cWeight = 0;
    while (idx < n && tVec[order[idx]] === t) {
      const obs = order[idx];
      if (isEvent[obs]) dWeight += weights[obs];
      else cWeight += weights[obs];
      idx++;
    }

    if (dWeight > 0) {
      const riskAtT = risk;
      sCur *= 1 - dWeight / riskAtT;
      if (sCur < 0) sCur = 0;
      hCur += dWeight / riskAtT;

      const denom = riskAtT * (riskAtT - dWeight);
      if (denom > 0) {
        greenwoodSum += dWeight / denom;
      }

      const seVal = sCur > 0 ? sCur * Math.sqrt(greenwoodSum) : 0;
      let lo: number;
      let hi: number;

      if (sCur <= 0) {
        lo = 0;
        hi = 0;
      } else if (sCur >= 1) {
        lo = 1;
        hi = 1;
      } else if (confType === 'plain') {
        lo = Math.max(0, sCur - zCrit * seVal);
        hi = Math.min(1, sCur + zCrit * seVal);
      } else if (confType === 'log') {
        const half = zCrit * Math.sqrt(greenwoodSum);
        lo = Math.max(0, sCur * Math.exp(-half));
        hi = Math.min(1, sCur * Math.exp(half));
      } else {
        // Kalbfleisch-Prentice log-log bounds.
        const seLogLog = Math.sqrt(greenwoodSum) / Math.abs(Math.log(sCur));
        lo = Math.pow(sCur, Math.exp(zCrit * seLogLog));
        hi = Math.pow(sCur, Math.exp(-zCrit * seLogLog));
      }

      timeOut.push(t);
      survOut.push(sCur);
      cumHazOut.push(hCur);
      seOut.push(seVal);
      lowerOut.push(lo);
      upperOut.push(hi);
      atRiskOut.push(riskAtT);
      eventsOut.push(dWeight);
      censoredOut.push(pendingCensored + cWeight);
      pendingCensored = 0;
    } else {
      pendingCensored += cWeight;
    }

    risk -= dWeight + cWeight;
  }

  // Median survival: smallest t with S(t) <= 0.5 (linearly midpoint when S hits exactly 0.5 and continues).
  let medianSurvival = NaN;
  for (let k = 0; k < survOut.length; k++) {
    if (survOut[k] <= 0.5 + 1e-15) {
      if (Math.abs(survOut[k] - 0.5) <= 1e-12 && k + 1 < survOut.length) {
        medianSurvival = 0.5 * (timeOut[k] + timeOut[k + 1]);
      } else {
        medianSurvival = timeOut[k];
      }
      break;
    }
  }

  const evaluate = (t: number): number => {
    assertDoeFiniteNumber('survival.evaluate', 't', t);
    if (t < 0) return 1;
    if (timeOut.length === 0 || t < timeOut[0]) return 1;
    // Binary search for largest index k with timeOut[k] <= t.
    let lo = 0;
    let hi = timeOut.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1;
      if (timeOut[mid] <= t) lo = mid;
      else hi = mid - 1;
    }
    return survOut[lo];
  };

  return {
    time: timeOut,
    survival: survOut,
    cumHazard: cumHazOut,
    se: seOut,
    lower: lowerOut,
    upper: upperOut,
    atRisk: atRiskOut,
    events: eventsOut,
    censored: censoredOut,
    medianSurvival,
    numObservations: n,
    numEvents,
    numCensored,
    evaluate,
  };
}

// =============================================================================
// Wolfram-style survivalModelFit (#1676)
// =============================================================================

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
