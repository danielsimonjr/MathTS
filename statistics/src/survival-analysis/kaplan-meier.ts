/**
 * Non-parametric Kaplan-Meier survival function estimator with right-censoring,
 * Nelson-Aalen cumulative hazard, Greenwood standard error, and confidence intervals
 * (MATLAB `survival` / `ecdf` survival surface).
 */
import { _normalQuantileStd } from '../families/scalars.js';
import { assertDoeFiniteNumber, assertFiniteVector } from '../experimental-design/helpers.js';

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
