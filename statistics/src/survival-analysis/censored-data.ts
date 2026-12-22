import { type f64 } from '../families/types.js';

/** Initialization options for {@link CensoredData}. */
export interface CensoredDataInit {
  /** Exact (uncensored) observations. */
  uncensored?: ArrayLike<f64>;
  /** Left-censored upper bounds (`X <= value`). */
  left?: ArrayLike<f64>;
  /** Right-censored lower bounds (`X >= value`). */
  right?: ArrayLike<f64>;
  /** Interval-censored pairs `[low, high]` (`low <= X <= high`). */
  interval?: readonly (readonly [f64, f64])[];
}

function toValidatedFloatArray(name: string, field: string, values?: ArrayLike<f64>): f64[] {
  if (values === undefined) return [];
  if (values === null || (!Array.isArray(values) && !ArrayBuffer.isView(values))) {
    throw new TypeError(`${name}: ${field} must be an array or typed array`);
  }
  const out = new Array<f64>(values.length);
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (typeof v !== 'number' || Number.isNaN(v)) {
      throw new RangeError(`${name}: ${field}[${i}] must be a non-NaN number`);
    }
    out[i] = v;
  }
  return out;
}

/**
 * Container for uncensored, left-censored, right-censored, and interval-censored observations
 * (matching `scipy.stats.CensoredData`).
 */
export class CensoredData {
  /** Exact (uncensored) observations. */
  readonly uncensored: readonly f64[];
  /** Left-censored upper bounds (`X <= value`). */
  readonly left: readonly f64[];
  /** Right-censored lower bounds (`X >= value`). */
  readonly right: readonly f64[];
  /** Interval-censored bounds `[low, high]` with `low < high`. */
  readonly interval: readonly (readonly [f64, f64])[];

  constructor(init: CensoredDataInit = {}) {
    if (init === null || typeof init !== 'object') {
      throw new TypeError('CensoredData: init must be an object');
    }
    const uncensored = toValidatedFloatArray('CensoredData', 'uncensored', init.uncensored);
    const left = toValidatedFloatArray('CensoredData', 'left', init.left);
    const right = toValidatedFloatArray('CensoredData', 'right', init.right);
    const interval: [f64, f64][] = [];

    if (init.interval !== undefined) {
      if (!Array.isArray(init.interval)) {
        throw new TypeError('CensoredData: interval must be an array of [low, high] pairs');
      }
      for (let i = 0; i < init.interval.length; i++) {
        const pair = init.interval[i];
        if (!Array.isArray(pair) || pair.length !== 2) {
          throw new TypeError(`CensoredData: interval[${i}] must be a [low, high] pair`);
        }
        const [lo, hi] = pair;
        if (
          typeof lo !== 'number' ||
          typeof hi !== 'number' ||
          Number.isNaN(lo) ||
          Number.isNaN(hi)
        ) {
          throw new RangeError(`CensoredData: interval[${i}] endpoints must be non-NaN numbers`);
        }
        if (lo > hi) {
          throw new RangeError(
            `CensoredData: interval[${i}] requires low <= high (got [${lo}, ${hi}])`
          );
        }
        if (lo === hi) {
          if (!Number.isFinite(lo)) {
            throw new RangeError('CensoredData: degenerate infinite interval is invalid');
          }
          uncensored.push(lo);
        } else if (lo === -Infinity && Number.isFinite(hi)) {
          left.push(hi);
        } else if (Number.isFinite(lo) && hi === Infinity) {
          right.push(lo);
        } else if (lo === -Infinity && hi === Infinity) {
          throw new RangeError('CensoredData: interval [-Infinity, Infinity] is uninformative');
        } else {
          interval.push([lo, hi]);
        }
      }
    }

    this.uncensored = uncensored;
    this.left = left;
    this.right = right;
    this.interval = interval;
  }

  /** Total number of observations (uncensored + censored). */
  get length(): number {
    return this.uncensored.length + this.left.length + this.right.length + this.interval.length;
  }

  /** Total number of censored observations (`left + right + interval`). */
  numCensored(): number {
    return this.left.length + this.right.length + this.interval.length;
  }

  /**
   * Create a {@link CensoredData} instance from right-censored data (`scipy.stats.CensoredData.right_censored`).
   *
   * @param x - Observed values
   * @param censored - Indicator array (`true` / non-zero = right-censored, `false` / `0` = uncensored)
   */
  static rightCensored(x: ArrayLike<f64>, censored: ArrayLike<boolean | number>): CensoredData {
    const vals = toValidatedFloatArray('CensoredData.rightCensored', 'x', x);
    if (censored === null || censored === undefined || censored.length !== vals.length) {
      throw new RangeError('CensoredData.rightCensored: x and censored must have the same length');
    }
    const uncensored: f64[] = [];
    const right: f64[] = [];
    for (let i = 0; i < vals.length; i++) {
      if (censored[i]) right.push(vals[i]);
      else uncensored.push(vals[i]);
    }
    return new CensoredData({ uncensored, right });
  }

  /**
   * Create a {@link CensoredData} instance from left-censored data (`scipy.stats.CensoredData.left_censored`).
   *
   * @param x - Observed values
   * @param censored - Indicator array (`true` / non-zero = left-censored, `false` / `0` = uncensored)
   */
  static leftCensored(x: ArrayLike<f64>, censored: ArrayLike<boolean | number>): CensoredData {
    const vals = toValidatedFloatArray('CensoredData.leftCensored', 'x', x);
    if (censored === null || censored === undefined || censored.length !== vals.length) {
      throw new RangeError('CensoredData.leftCensored: x and censored must have the same length');
    }
    const uncensored: f64[] = [];
    const left: f64[] = [];
    for (let i = 0; i < vals.length; i++) {
      if (censored[i]) left.push(vals[i]);
      else uncensored.push(vals[i]);
    }
    return new CensoredData({ uncensored, left });
  }

  /**
   * Create a {@link CensoredData} instance from interval-censored bounds (`scipy.stats.CensoredData.interval_censored`).
   *
   * @param low - Lower bounds (may contain `-Infinity` for left-censored)
   * @param high - Upper bounds (may contain `Infinity` for right-censored)
   */
  static intervalCensored(low: ArrayLike<f64>, high: ArrayLike<f64>): CensoredData {
    const lows = toValidatedFloatArray('CensoredData.intervalCensored', 'low', low);
    const highs = toValidatedFloatArray('CensoredData.intervalCensored', 'high', high);
    if (lows.length !== highs.length) {
      throw new RangeError('CensoredData.intervalCensored: low and high must have the same length');
    }
    const pairs: [f64, f64][] = [];
    for (let i = 0; i < lows.length; i++) pairs.push([lows[i], highs[i]]);
    return new CensoredData({ interval: pairs });
  }
}
