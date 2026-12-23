/**
 * Wolfram Language & Mathcad descriptive/spatial/multivariate parity functions
 * (`#1685` / STAT-4-p3):
 *
 * - Order selection: `TakeLargestBy`, `TakeSmallest`, `TakeSmallestBy`
 * - Time & option descriptors: `TimeObject`, `Weights`, `VarianceEstimatorFunction`
 * - Spatial / geostatistics: `VariogramFunction`, `WatershedComponents`
 * - Signal / data smoothing: `VSmooth` (PTC Mathcad iterative median smoother)
 * - Multivariate linear dependence: `WilksW`
 *
 * @packageDocumentation
 */
import { nativeMatrixRows, type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { hasNaN, numberVector } from '@danielsimonjr/mathts-matrix/internal';
import type { DescriptiveVector } from './trimmed-and-winsorized.js';

const MAD_NORMAL_SCALE = 1.482602218505602;

function trimClockFraction(text: string): string {
  let end = text.length;
  while (end > 0 && text.charCodeAt(end - 1) === 48) end--;
  return end === text.length ? text : text.slice(0, end);
}

function isMatrixLike(x: unknown): x is { toArray: () => unknown } {
  return typeof x === 'object' && x !== null && 'toArray' in x && typeof x.toArray === 'function';
}

function readNumVec(name: string, x: DescriptiveVector): number[] {
  if (
    x === null ||
    x === undefined ||
    !(Array.isArray(x) || ArrayBuffer.isView(x) || isMatrixLike(x))
  ) {
    throw new TypeError(`${name}: expected a numeric array, TypedArray, or Matrix`);
  }
  return numberVector(name, x);
}

function assertNonNegInt(name: string, label: string, n: number): number {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError(`${name}: ${label} must be a non-negative integer`);
  }
  return n;
}

// ===========================================================================
// Rows 1–3: TakeLargestBy, TakeSmallest, TakeSmallestBy
// ===========================================================================

/**
 * Return the `n` elements of `list` for which `fn(element)` is largest, ordered
 * from largest to smallest with stable tie-breaking (`Wolfram: TakeLargestBy`).
 *
 * @param list - Input sequence.
 * @param fn - Scoring function mapping each element to a real number.
 * @param n - Number of elements to return (default `1`, clamped at `list.length`).
 */
export function TakeLargestBy<T>(
  list: readonly T[] | ArrayLike<T>,
  fn: (item: T, index: number) => number,
  n = 1
): T[] {
  if (list === null || list === undefined || (!Array.isArray(list) && !ArrayBuffer.isView(list))) {
    throw new TypeError('TakeLargestBy: list must be an array or TypedArray');
  }
  if (typeof fn !== 'function') {
    throw new TypeError('TakeLargestBy: fn must be a function');
  }
  const count = assertNonNegInt('TakeLargestBy', 'n', n);
  const len = list.length;
  if (len === 0 || count === 0) return [];
  const scored: { item: T; score: number; idx: number }[] = new Array(len);
  for (let i = 0; i < len; i++) {
    const item = list[i];
    const score = fn(item, i);
    if (typeof score !== 'number') {
      throw new TypeError('TakeLargestBy: fn must return a number');
    }
    scored[i] = { item, score, idx: i };
  }
  scored.sort((a, b) => {
    const aNaN = Number.isNaN(a.score);
    const bNaN = Number.isNaN(b.score);
    if (aNaN && bNaN) return a.idx - b.idx;
    if (aNaN) return 1;
    if (bNaN) return -1;
    if (b.score !== a.score) return b.score - a.score;
    return a.idx - b.idx;
  });
  const take = Math.min(count, len);
  const out = new Array<T>(take);
  for (let i = 0; i < take; i++) out[i] = scored[i].item;
  return out;
}

/**
 * Return the `n` smallest numeric elements of `list` in ascending order
 * (`Wolfram: TakeSmallest`).
 *
 * @param list - Numeric array, TypedArray, or Matrix.
 * @param n - Number of elements to return (default `1`, clamped at `list.length`).
 */
export function TakeSmallest(list: DescriptiveVector, n = 1): number[] {
  const arr = readNumVec('TakeSmallest', list);
  const count = assertNonNegInt('TakeSmallest', 'n', n);
  if (arr.length === 0 || count === 0) return [];
  const sorted = [...arr].sort((a, b) => {
    const aNaN = Number.isNaN(a);
    const bNaN = Number.isNaN(b);
    if (aNaN && bNaN) return 0;
    if (aNaN) return 1;
    if (bNaN) return -1;
    return a - b;
  });
  return sorted.slice(0, Math.min(count, sorted.length));
}

/**
 * Return the `n` elements of `list` for which `fn(element)` is smallest, ordered
 * from smallest to largest with stable tie-breaking (`Wolfram: TakeSmallestBy`).
 *
 * @param list - Input sequence.
 * @param fn - Scoring function mapping each element to a real number.
 * @param n - Number of elements to return (default `1`, clamped at `list.length`).
 */
export function TakeSmallestBy<T>(
  list: readonly T[] | ArrayLike<T>,
  fn: (item: T, index: number) => number,
  n = 1
): T[] {
  if (list === null || list === undefined || (!Array.isArray(list) && !ArrayBuffer.isView(list))) {
    throw new TypeError('TakeSmallestBy: list must be an array or TypedArray');
  }
  if (typeof fn !== 'function') {
    throw new TypeError('TakeSmallestBy: fn must be a function');
  }
  const count = assertNonNegInt('TakeSmallestBy', 'n', n);
  const len = list.length;
  if (len === 0 || count === 0) return [];
  const scored: { item: T; score: number; idx: number }[] = new Array(len);
  for (let i = 0; i < len; i++) {
    const item = list[i];
    const score = fn(item, i);
    if (typeof score !== 'number') {
      throw new TypeError('TakeSmallestBy: fn must return a number');
    }
    scored[i] = { item, score, idx: i };
  }
  scored.sort((a, b) => {
    const aNaN = Number.isNaN(a.score);
    const bNaN = Number.isNaN(b.score);
    if (aNaN && bNaN) return a.idx - b.idx;
    if (aNaN) return 1;
    if (bNaN) return -1;
    if (a.score !== b.score) return a.score - b.score;
    return a.idx - b.idx;
  });
  const take = Math.min(count, len);
  const out = new Array<T>(take);
  for (let i = 0; i < take; i++) out[i] = scored[i].item;
  return out;
}

// ===========================================================================
// Row 5: TimeObject
// ===========================================================================

/** Input forms accepted by {@link TimeObject}. */
export type TimeObjectInput =
  | readonly [number]
  | readonly [number, number]
  | readonly [number, number, number]
  | string
  | Date
  | { hour: number; minute?: number; second?: number; timeZone?: string | number };

/** Options for {@link TimeObject}. */
export interface TimeObjectOptions {
  /** Optional time-zone offset (hours) or IANA/ISO string. */
  timeZone?: string | number;
}

/** Structured time-of-day value returned by {@link TimeObject}. */
export interface TimeObjectValue {
  /** Discriminator tag. */
  readonly kind: 'TimeObject';
  /** Hour component (`0`–`23`). */
  readonly hour: number;
  /** Minute component (`0`–`59`). */
  readonly minute: number;
  /** Second component (`0 <= second < 60`, may be fractional). */
  readonly second: number;
  /** Optional time zone. */
  readonly timeZone?: string | number;
  /** Total elapsed seconds since `00:00:00`. */
  readonly totalSeconds: number;
  /** Format as ISO-8601 time string (`HH:MM:SS` or `HH:MM:SS.sss`). */
  toString: () => string;
  /** Return total elapsed seconds since midnight. */
  toSeconds: () => number;
  /** Compare chronologically (`-1`, `0`, or `1`). */
  compare: (other: TimeObjectValue) => -1 | 0 | 1;
  /** Return a new {@link TimeObjectValue} shifted by `deltaSeconds` modulo 24 hours. */
  add: (deltaSeconds: number) => TimeObjectValue;
  /** Signed difference `this.totalSeconds − other.totalSeconds` in seconds. */
  diff: (other: TimeObjectValue) => number;
}

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

function buildTimeObject(
  hour: number,
  minute: number,
  second: number,
  timeZone?: string | number
): TimeObjectValue {
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    throw new RangeError(`TimeObject: hour (${hour}) must be an integer in [0, 23]`);
  }
  if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
    throw new RangeError(`TimeObject: minute (${minute}) must be an integer in [0, 59]`);
  }
  if (typeof second !== 'number' || !Number.isFinite(second) || second < 0 || second >= 60) {
    throw new RangeError(`TimeObject: second (${second}) must be finite in [0, 60)`);
  }
  const totalSeconds = hour * 3600 + minute * 60 + second;
  const format = (): string => {
    const intSec = Math.floor(second);
    const frac = second - intSec;
    const secStr =
      frac === 0 ? pad2(intSec) : `${pad2(intSec)}${trimClockFraction(frac.toFixed(6).slice(1))}`;
    const base = `${pad2(hour)}:${pad2(minute)}:${secStr}`;
    if (timeZone === undefined) return base;
    if (typeof timeZone === 'string') return `${base}${timeZone}`;
    const sign = timeZone >= 0 ? '+' : '-';
    const absH = Math.floor(Math.abs(timeZone));
    const absM = Math.round((Math.abs(timeZone) - absH) * 60);
    return `${base}${sign}${pad2(absH)}:${pad2(absM)}`;
  };

  const self: TimeObjectValue = {
    kind: 'TimeObject',
    hour,
    minute,
    second,
    ...(timeZone !== undefined ? { timeZone } : {}),
    totalSeconds,
    toString: format,
    toSeconds: () => totalSeconds,
    compare: (other: TimeObjectValue): -1 | 0 | 1 => {
      if (totalSeconds < other.totalSeconds) return -1;
      if (totalSeconds > other.totalSeconds) return 1;
      return 0;
    },
    add: (deltaSeconds: number): TimeObjectValue => {
      if (typeof deltaSeconds !== 'number' || !Number.isFinite(deltaSeconds)) {
        throw new RangeError('TimeObject.add: deltaSeconds must be finite');
      }
      const day = 86400;
      const wrapped = (((totalSeconds + deltaSeconds) % day) + day) % day;
      const h = Math.floor(wrapped / 3600);
      const rem = wrapped - h * 3600;
      const m = Math.floor(rem / 60);
      const s = rem - m * 60;
      return buildTimeObject(h, m, s, timeZone);
    },
    diff: (other: TimeObjectValue): number => totalSeconds - other.totalSeconds,
  };
  return self;
}

/**
 * Construct a structured time-of-day value (`Wolfram: TimeObject`).
 *
 * Accepts `[hour, minute?, second?]`, an ISO-8601 time string (`"HH:MM[:SS[.fff]][Z|±HH:MM]"`),
 * a `{ hour, minute?, second?, timeZone? }` record, or a `Date` instance. When
 * omitted, defaults to midnight `00:00:00`.
 *
 * @param spec - Time specification.
 * @param opts - Optional `{ timeZone }`.
 */
export function TimeObject(spec?: TimeObjectInput, opts?: TimeObjectOptions): TimeObjectValue {
  let tz = opts?.timeZone;
  if (spec === undefined) {
    return buildTimeObject(0, 0, 0, tz);
  }
  if (spec instanceof Date) {
    if (Number.isNaN(spec.getTime())) {
      throw new RangeError('TimeObject: invalid Date');
    }
    return buildTimeObject(
      spec.getHours(),
      spec.getMinutes(),
      spec.getSeconds() + spec.getMilliseconds() / 1000,
      tz
    );
  }
  if (typeof spec === 'string') {
    const match = /^(\d{1,2}):(\d{2})(?::(\d{2}(?:\.\d+)?))?(Z|[+-]\d{2}:\d{2})?$/.exec(
      spec.trim()
    );
    if (!match) {
      throw new RangeError(`TimeObject: invalid time string "${spec}"`);
    }
    const h = Number(match[1]);
    const m = Number(match[2]);
    const s = match[3] !== undefined ? Number(match[3]) : 0;
    if (tz === undefined && match[4] !== undefined) tz = match[4];
    return buildTimeObject(h, m, s, tz);
  }
  if (Array.isArray(spec)) {
    if (spec.length < 1 || spec.length > 3) {
      throw new RangeError('TimeObject: tuple must have 1 to 3 elements [hour, minute?, second?]');
    }
    const h = spec[0];
    const m = spec.length >= 2 ? spec[1] : 0;
    const s = spec.length === 3 ? spec[2] : 0;
    if (typeof h !== 'number' || typeof m !== 'number' || typeof s !== 'number') {
      throw new TypeError('TimeObject: tuple elements must be numbers');
    }
    return buildTimeObject(h, m, s, tz);
  }
  if (typeof spec === 'object' && spec !== null && 'hour' in spec) {
    const h = spec.hour;
    const m = spec.minute ?? 0;
    const s = spec.second ?? 0;
    if (tz === undefined && spec.timeZone !== undefined) tz = spec.timeZone;
    if (typeof h !== 'number' || typeof m !== 'number' || typeof s !== 'number') {
      throw new TypeError('TimeObject: hour, minute, and second must be numbers');
    }
    return buildTimeObject(h, m, s, tz);
  }
  throw new TypeError('TimeObject: unsupported time specification');
}

// ===========================================================================
// Row 16: VarianceEstimatorFunction
// ===========================================================================

/** Built-in residual variance estimator names for {@link VarianceEstimatorFunction}. */
export type VarianceEstimatorName = 'Automatic' | 'Unbiased' | 'MSE' | 'Biased' | 'MAD' | 'MAE';

/** Custom estimator callback `(residuals, weights?) => number`. */
export type VarianceEstimatorCallback = (
  residuals: readonly number[],
  weights?: readonly number[]
) => number;

/** Options for {@link VarianceEstimatorFunction}. */
export interface VarianceEstimatorOptions {
  /** Default number of fitted parameters `p` subtracted from `n` in unbiased mode (default `0`). */
  numParameters?: number;
}

/** Variance estimator descriptor returned by {@link VarianceEstimatorFunction}. */
export interface VarianceEstimatorSpec {
  /** Discriminator tag. */
  readonly kind: 'VarianceEstimatorFunction';
  /** Estimator name (`'Automatic'`, `'MSE'`, `'MAD'`, `'MAE'`, `'Constant'`, or `'Custom'`). */
  readonly name: string;
  /** Default number of fitted model parameters `p`. */
  readonly numParameters: number;
  /**
   * Evaluate the error variance scale estimate from `residuals`, optional `weights`,
   * and optional parameter count `numParameters`.
   */
  evaluate: (
    residuals: DescriptiveVector,
    weights?: DescriptiveVector,
    numParameters?: number
  ) => number;
}

function medianOf(arr: readonly number[]): number {
  const s = [...arr].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 === 1 ? s[m] : 0.5 * (s[m - 1] + s[m]);
}

/**
 * Construct an error-variance scale estimator for linear and nonlinear model fits
 * (`Wolfram: VarianceEstimatorFunction`).
 *
 * - `'Automatic'` / `'Unbiased'` (default): `Σ w_i r_i² / (n − p)`.
 * - `'MSE'` / `'Biased'`: `Σ w_i r_i² / n`.
 * - `'MAD'`: `(1.482602218505602 * median(|r_i|))²`.
 * - `'MAE'`: `(mean(|r_i|))²`.
 * - Finite non-negative `number` `c`: constant scale `c` (Wolfram `VarianceEstimatorFunction -> (1 &)`).
 * - Custom callback `(residuals, weights?) => number`.
 *
 * @param spec - Built-in estimator name, constant variance scale, or custom callback.
 * @param opts - Optional `{ numParameters }`.
 */
export function VarianceEstimatorFunction(
  spec: VarianceEstimatorName | number | VarianceEstimatorCallback = 'Automatic',
  opts?: VarianceEstimatorOptions
): VarianceEstimatorSpec {
  const defaultP = opts?.numParameters ?? 0;
  if (typeof defaultP !== 'number' || !Number.isInteger(defaultP) || defaultP < 0) {
    throw new RangeError('VarianceEstimatorFunction: numParameters must be a non-negative integer');
  }

  if (typeof spec === 'number') {
    if (!Number.isFinite(spec) || spec < 0) {
      throw new RangeError('VarianceEstimatorFunction: constant variance must be finite and >= 0');
    }
    return {
      kind: 'VarianceEstimatorFunction',
      name: 'Constant',
      numParameters: defaultP,
      evaluate: (residuals: DescriptiveVector, weights?: DescriptiveVector): number => {
        const r = readNumVec('VarianceEstimatorFunction', residuals);
        if (r.length === 0)
          throw new RangeError('VarianceEstimatorFunction: residuals must not be empty');
        if (weights !== undefined) {
          const w = readNumVec('VarianceEstimatorFunction', weights);
          if (w.length !== r.length) {
            throw new RangeError('VarianceEstimatorFunction: weights length must match residuals');
          }
        }
        return spec;
      },
    };
  }

  if (typeof spec === 'function') {
    return {
      kind: 'VarianceEstimatorFunction',
      name: 'Custom',
      numParameters: defaultP,
      evaluate: (residuals: DescriptiveVector, weights?: DescriptiveVector): number => {
        const r = readNumVec('VarianceEstimatorFunction', residuals);
        const w =
          weights !== undefined ? readNumVec('VarianceEstimatorFunction', weights) : undefined;
        if (w !== undefined && w.length !== r.length) {
          throw new RangeError('VarianceEstimatorFunction: weights length must match residuals');
        }
        return spec(r, w);
      },
    };
  }

  if (typeof spec !== 'string') {
    throw new TypeError('VarianceEstimatorFunction: spec must be a name, number, or function');
  }
  const key = spec.toLowerCase();
  const canonical: Record<string, string> = {
    automatic: 'Automatic',
    unbiased: 'Unbiased',
    mse: 'MSE',
    biased: 'Biased',
    mad: 'MAD',
    mae: 'MAE',
  };
  const name = canonical[key];
  if (!name) {
    throw new RangeError(
      `VarianceEstimatorFunction: unknown estimator "${spec}"; expected Automatic, Unbiased, MSE, Biased, MAD, or MAE`
    );
  }

  return {
    kind: 'VarianceEstimatorFunction',
    name,
    numParameters: defaultP,
    evaluate: (
      residuals: DescriptiveVector,
      weights?: DescriptiveVector,
      numParameters?: number
    ): number => {
      const r = readNumVec('VarianceEstimatorFunction', residuals);
      const n = r.length;
      if (n === 0) throw new RangeError('VarianceEstimatorFunction: residuals must not be empty');
      if (hasNaN(r)) return NaN;
      const w =
        weights !== undefined ? readNumVec('VarianceEstimatorFunction', weights) : undefined;
      if (w !== undefined) {
        if (w.length !== n) {
          throw new RangeError('VarianceEstimatorFunction: weights length must match residuals');
        }
        if (hasNaN(w)) return NaN;
        if (w.some((wi) => !Number.isFinite(wi) || wi < 0)) {
          throw new RangeError('VarianceEstimatorFunction: weights must be finite and >= 0');
        }
      }
      if (key === 'mad') {
        const absR = r.map(Math.abs);
        const s = MAD_NORMAL_SCALE * medianOf(absR);
        return s * s;
      }
      if (key === 'mae') {
        let sumAbs = 0;
        for (let i = 0; i < n; i++) sumAbs += Math.abs(r[i]);
        const m = sumAbs / n;
        return m * m;
      }
      let rss = 0;
      for (let i = 0; i < n; i++) {
        const wi = w !== undefined ? w[i] : 1;
        rss += wi * r[i] * r[i];
      }
      if (key === 'mse' || key === 'biased') {
        return rss / n;
      }
      const p = numParameters ?? defaultP;
      if (typeof p !== 'number' || !Number.isInteger(p) || p < 0) {
        throw new RangeError(
          'VarianceEstimatorFunction: numParameters must be a non-negative integer'
        );
      }
      if (n <= p) {
        throw new RangeError(
          `VarianceEstimatorFunction: degrees of freedom n - p = ${n - p} must be positive`
        );
      }
      return rss / (n - p);
    },
  };
}

// ===========================================================================
// Row 17: VariogramFunction
// ===========================================================================

/** Built-in theoretical semivariogram families for {@link VariogramFunction}. */
export type VariogramModelFamily =
  | 'Spherical'
  | 'Exponential'
  | 'Gaussian'
  | 'Cubic'
  | 'Linear'
  | 'Power'
  | 'Matern'
  | 'HoleEffect'
  | 'Nugget';

/** Parameters for {@link VariogramFunction}. */
export interface VariogramParameters {
  /** Partial sill `c` (`>= 0`, default `1`). */
  sill?: number;
  /** Range / correlation length `a` (`> 0`, default `1`). */
  range?: number;
  /** Nugget variance `c₀` (`>= 0`, default `0`). */
  nugget?: number;
  /** Exponent for `'Power'` model (`0 < exponent < 2`, default `1.5`). */
  exponent?: number;
  /** Smoothness `ν` for `'Matern'` model (`0.5`, `1.5`, or `2.5`, default `1.5`). */
  nu?: 0.5 | 1.5 | 2.5;
}

/** Theoretical semivariogram model returned by {@link VariogramFunction}. */
export interface VariogramFunctionModel {
  /** Discriminator tag. */
  readonly kind: 'VariogramFunction';
  /** Model family name. */
  readonly model: string;
  /** Partial sill `c`. */
  readonly sill: number;
  /** Range / scale parameter `a`. */
  readonly range: number;
  /** Nugget variance `c₀`. */
  readonly nugget: number;
  /** Evaluate semivariogram `γ(h)` at lag distance `h >= 0`. */
  evaluate: (h: number) => number;
  /** Evaluate stationary covariance `C(h) = (nugget + sill) − γ(h)` for bounded models. */
  covariance: (h: number) => number;
  /** Evaluate semivariogram `γ(||p1 − p2||₂)` between two spatial coordinate vectors. */
  evaluatePoints: (p1: readonly number[], p2: readonly number[]) => number;
}

/**
 * Construct an isotropic theoretical semivariogram function `γ(h)`
 * (`Wolfram: VariogramFunction`).
 *
 * Supports `'Spherical'`, `'Exponential'`, `'Gaussian'`, `'Cubic'`, `'Linear'`,
 * `'Power'`, `'Matern'` (`ν ∈ {0.5, 1.5, 2.5}`), `'HoleEffect'`, `'Nugget'`,
 * or a custom `(h: number) => number` function.
 *
 * @param model - Variogram family name (default `'Spherical'`) or custom function.
 * @param params - Optional `{ sill, range, nugget, exponent, nu }`.
 */
export function VariogramFunction(
  model: VariogramModelFamily | ((h: number) => number) = 'Spherical',
  params?: VariogramParameters
): VariogramFunctionModel {
  const sill = params?.sill ?? 1;
  const range = params?.range ?? 1;
  const nugget = params?.nugget ?? 0;
  const exponent = params?.exponent ?? 1.5;
  const nu = params?.nu ?? 1.5;

  if (typeof sill !== 'number' || !Number.isFinite(sill) || sill < 0) {
    throw new RangeError('VariogramFunction: sill must be finite and >= 0');
  }
  if (typeof range !== 'number' || !Number.isFinite(range) || !(range > 0)) {
    throw new RangeError('VariogramFunction: range must be finite and > 0');
  }
  if (typeof nugget !== 'number' || !Number.isFinite(nugget) || nugget < 0) {
    throw new RangeError('VariogramFunction: nugget must be finite and >= 0');
  }

  let name: string;
  let evalCore: (h: number) => number;
  let isBounded = true;

  if (typeof model === 'function') {
    name = 'Custom';
    evalCore = model;
  } else if (typeof model === 'string') {
    const key = model.toLowerCase();
    switch (key) {
      case 'spherical':
        name = 'Spherical';
        evalCore = (h: number): number => {
          if (h === 0) return 0;
          if (h >= range) return nugget + sill;
          const u = h / range;
          return nugget + sill * (1.5 * u - 0.5 * u * u * u);
        };
        break;
      case 'exponential':
        name = 'Exponential';
        evalCore = (h: number): number =>
          h === 0 ? 0 : nugget + sill * (1 - Math.exp(-h / range));
        break;
      case 'gaussian':
        name = 'Gaussian';
        evalCore = (h: number): number => {
          if (h === 0) return 0;
          const u = h / range;
          return nugget + sill * (1 - Math.exp(-(u * u)));
        };
        break;
      case 'cubic':
        name = 'Cubic';
        evalCore = (h: number): number => {
          if (h === 0) return 0;
          if (h >= range) return nugget + sill;
          const u = h / range;
          const u2 = u * u;
          const u3 = u2 * u;
          const u5 = u3 * u2;
          const u7 = u5 * u2;
          return nugget + sill * (7 * u2 - 8.75 * u3 + 3.5 * u5 - 0.75 * u7);
        };
        break;
      case 'linear':
        name = 'Linear';
        isBounded = false;
        evalCore = (h: number): number => (h === 0 ? 0 : nugget + sill * (h / range));
        break;
      case 'power':
        if (
          typeof exponent !== 'number' ||
          !Number.isFinite(exponent) ||
          !(exponent > 0 && exponent < 2)
        ) {
          throw new RangeError('VariogramFunction: Power exponent must be in (0, 2)');
        }
        name = 'Power';
        isBounded = false;
        evalCore = (h: number): number => (h === 0 ? 0 : nugget + sill * h ** exponent);
        break;
      case 'matern':
        if (nu !== 0.5 && nu !== 1.5 && nu !== 2.5) {
          throw new RangeError('VariogramFunction: Matern nu must be 0.5, 1.5, or 2.5');
        }
        name = 'Matern';
        evalCore = (h: number): number => {
          if (h === 0) return 0;
          const u = h / range;
          if (nu === 0.5) return nugget + sill * (1 - Math.exp(-u));
          if (nu === 1.5) {
            const z = Math.SQRT2 * Math.sqrt(1.5) * u; // sqrt(3) * u
            return nugget + sill * (1 - (1 + z) * Math.exp(-z));
          }
          const z = Math.sqrt(5) * u;
          return nugget + sill * (1 - (1 + z + (z * z) / 3) * Math.exp(-z));
        };
        break;
      case 'holeeffect':
      case 'hole-effect':
        name = 'HoleEffect';
        evalCore = (h: number): number => {
          if (h === 0) return 0;
          const u = h / range;
          return nugget + sill * (1 - Math.sin(u) / u);
        };
        break;
      case 'nugget':
        name = 'Nugget';
        evalCore = (h: number): number => (h === 0 ? 0 : nugget);
        break;
      default:
        throw new RangeError(`VariogramFunction: unknown model "${model}"`);
    }
  } else {
    throw new TypeError('VariogramFunction: model must be a family name or function');
  }

  const evaluate = (h: number): number => {
    if (typeof h !== 'number')
      throw new TypeError('VariogramFunction.evaluate: h must be a number');
    if (Number.isNaN(h)) return NaN;
    if (h < 0) throw new RangeError('VariogramFunction.evaluate: lag distance h must be >= 0');
    return evalCore(h);
  };

  const covariance = (h: number): number => {
    const g = evaluate(h);
    if (!isBounded) return NaN;
    return sill + nugget - g;
  };

  const evaluatePoints = (p1: readonly number[], p2: readonly number[]): number => {
    if (!Array.isArray(p1) || !Array.isArray(p2)) {
      throw new TypeError('VariogramFunction.evaluatePoints: p1 and p2 must be coordinate arrays');
    }
    if (p1.length !== p2.length || p1.length === 0) {
      throw new RangeError(
        'VariogramFunction.evaluatePoints: points must have matching positive length'
      );
    }
    let s = 0;
    for (let i = 0; i < p1.length; i++) {
      const d = p1[i] - p2[i];
      s += d * d;
    }
    return evaluate(Math.sqrt(s));
  };

  return {
    kind: 'VariogramFunction',
    model: name,
    sill,
    range,
    nugget,
    evaluate,
    covariance,
    evaluatePoints,
  };
}

// ===========================================================================
// Row 18: VSmooth (PTC Mathcad iterative median smoother)
// ===========================================================================

/** Options for {@link VSmooth}. */
export interface VSmoothOptions {
  /** Convergence tolerance `TOL` on maximum element-wise change (default `1e-12`). */
  tol?: number;
  /** Maximum passes per window width (default `1000`). */
  maxIter?: number;
}

function medsmoothPass(v: readonly number[], width: number): number[] {
  const n = v.length;
  const half = (width - 1) >> 1;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const k = Math.min(half, i, n - 1 - i);
    if (k === 0) {
      out[i] = v[i];
    } else {
      const win = v.slice(i - k, i + k + 1).sort((a, b) => a - b);
      out[i] = win[k];
    }
  }
  return out;
}

/**
 * Repeated variable-window median smoother (`PTC Mathcad: VSmooth(v, w)`).
 *
 * For each odd positive integer window width in `w`, repeatedly applies Mathcad's
 * contracted-endpoint median filter (`medsmooth`) to `v` until the maximum change
 * between consecutive passes is at most `tol` (default `1e-12`).
 *
 * @param v - Real data vector.
 * @param w - Odd positive integer window width (or sequence of widths), each `< v.length`.
 * @param opts - Optional `{ tol, maxIter }`.
 */
export function VSmooth(
  v: DescriptiveVector,
  w: number | DescriptiveVector,
  opts?: VSmoothOptions
): number[] {
  const arr = readNumVec('VSmooth', v);
  const n = arr.length;
  if (n === 0) throw new RangeError('VSmooth: input vector v must not be empty');
  if (arr.some((x) => !Number.isFinite(x))) {
    throw new RangeError('VSmooth: input vector v must contain finite numbers');
  }

  const widths = typeof w === 'number' ? [w] : readNumVec('VSmooth', w);
  if (widths.length === 0) {
    throw new RangeError('VSmooth: window width vector w must not be empty');
  }
  for (let i = 0; i < widths.length; i++) {
    const wi = widths[i];
    if (!Number.isInteger(wi) || wi < 1 || wi % 2 === 0 || wi >= n) {
      throw new RangeError(
        `VSmooth: window width (${wi}) must be a positive odd integer less than v.length (${n})`
      );
    }
  }

  const tol = opts?.tol ?? 1e-12;
  const maxIter = opts?.maxIter ?? 1000;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('VSmooth: tol must be a finite non-negative number');
  }
  if (typeof maxIter !== 'number' || !Number.isInteger(maxIter) || maxIter < 1) {
    throw new RangeError('VSmooth: maxIter must be a positive integer');
  }

  let cur = arr.slice();
  for (let wi = 0; wi < widths.length; wi++) {
    const width = widths[wi];
    if (width === 1) continue;
    for (let iter = 0; iter < maxIter; iter++) {
      const next = medsmoothPass(cur, width);
      let maxDiff = 0;
      for (let i = 0; i < n; i++) {
        const diff = Math.abs(next[i] - cur[i]);
        if (diff > maxDiff) maxDiff = diff;
      }
      cur = next;
      if (maxDiff <= tol) break;
    }
  }
  return cur;
}

// ===========================================================================
// Row 20: WatershedComponents
// ===========================================================================

/** Watershed segmentation algorithm variant for {@link WatershedComponents}. */
export type WatershedMethod = 'Watershed' | 'Basins' | 'Immersion';

/** Marker input for {@link WatershedComponents}: label matrix or `[row, col]` seed list. */
export type WatershedMarkers = readonly (readonly number[])[] | NativeMatrixInput<number[][]>;

/** Options for {@link WatershedComponents}. */
export interface WatershedOptions {
  /** Algorithm variant (`'Watershed'` default, `'Basins'`, or `'Immersion'`). */
  method?: WatershedMethod;
  /** Whether diagonal 8-neighbors are included (default `true`, matching Wolfram). */
  cornerNeighbors?: boolean;
}

interface HeapNode {
  priority: number;
  order: number;
  index: number;
}

function heapPush(heap: HeapNode[], node: HeapNode): void {
  heap.push(node);
  let i = heap.length - 1;
  while (i > 0) {
    const p = (i - 1) >> 1;
    const parent = heap[p];
    if (
      parent.priority < node.priority ||
      (parent.priority === node.priority && parent.order <= node.order)
    ) {
      break;
    }
    heap[i] = parent;
    i = p;
  }
  heap[i] = node;
}

function heapPop(heap: HeapNode[]): HeapNode {
  const top = heap[0];
  const last = heap.pop()!;
  if (heap.length > 0) {
    let i = 0;
    const len = heap.length;
    while (true) {
      const l = 2 * i + 1;
      const r = l + 1;
      let smallest = i;
      if (
        l < len &&
        (heap[l].priority < last.priority ||
          (heap[l].priority === last.priority && heap[l].order < last.order))
      ) {
        smallest = l;
      }
      const ref = smallest === i ? last : heap[smallest];
      if (
        r < len &&
        (heap[r].priority < ref.priority ||
          (heap[r].priority === ref.priority && heap[r].order < ref.order))
      ) {
        smallest = r;
      }
      if (smallest === i) break;
      heap[i] = heap[smallest];
      i = smallest;
    }
    heap[i] = last;
  }
  return top;
}

function parseImage2D(
  name: string,
  input: readonly (readonly number[])[] | NativeMatrixInput<number[][]>
): number[][] {
  if (input === null || input === undefined) {
    throw new TypeError(`${name}: image must be a 2-D numeric matrix`);
  }
  const rows = isMatrixLike(input) ? nativeMatrixRows(input) : input;
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new RangeError(`${name}: image must be a non-empty 2-D numeric matrix`);
  }
  const first = rows[0];
  if (!Array.isArray(first) || first.length === 0) {
    throw new RangeError(`${name}: image rows must be non-empty numeric arrays`);
  }
  const cols = first.length;
  const out: number[][] = new Array(rows.length);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${name}: image rows must all have equal length`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const v = row[c];
      if (typeof v !== 'number') throw new TypeError(`${name}: image elements must be numbers`);
      if (!Number.isFinite(v)) throw new RangeError(`${name}: image elements must be finite`);
      copy[c] = v;
    }
    out[r] = copy;
  }
  return out;
}

/**
 * Morphological watershed segmentation of a 2-D intensity matrix
 * (`Wolfram: WatershedComponents`).
 *
 * Segments catchment basins around regional minima (or explicit `markers`) using
 * Meyer's priority-queue flooding algorithm. Positive integers `1..K` label the
 * catchment basins; in `'Watershed'` (default) and `'Immersion'` modes, ridge
 * pixels separating distinct basins are labeled `0`. In `'Basins'` mode, every
 * pixel is assigned to a basin.
 *
 * @param image - 2-D numeric intensity matrix.
 * @param markers - Optional same-shape integer seed matrix (nonzero = seed label)
 *   or list of `[row, col]` seed positions.
 * @param opts - Optional `{ method, cornerNeighbors }`.
 */
export function WatershedComponents(
  image: readonly (readonly number[])[] | NativeMatrixInput<number[][]>,
  markers?: WatershedMarkers | null,
  opts?: WatershedOptions
): number[][] {
  const img = parseImage2D('WatershedComponents', image);
  const rows = img.length;
  const cols = img[0].length;
  const total = rows * cols;
  const method = opts?.method ?? 'Watershed';
  if (method !== 'Watershed' && method !== 'Basins' && method !== 'Immersion') {
    throw new RangeError(
      `WatershedComponents: unknown method "${String(method)}"; expected 'Watershed', 'Basins', or 'Immersion'`
    );
  }
  const cornerNeighbors = opts?.cornerNeighbors ?? true;
  if (typeof cornerNeighbors !== 'boolean') {
    throw new TypeError('WatershedComponents: cornerNeighbors must be a boolean');
  }

  const dr = cornerNeighbors ? [-1, -1, -1, 0, 0, 1, 1, 1] : [-1, 0, 0, 1];
  const dc = cornerNeighbors ? [-1, 0, 1, -1, 1, -1, 0, 1] : [0, -1, 1, 0];
  const nDirs = dr.length;

  const vals = new Float64Array(total);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      vals[r * cols + c] = img[r][c];
    }
  }

  // -1 = unlabeled, 0 = watershed ridge, >0 = basin label
  const labels = new Int32Array(total).fill(-1);

  if (markers !== undefined && markers !== null) {
    const mRows = isMatrixLike(markers) ? nativeMatrixRows(markers) : markers;
    if (!Array.isArray(mRows) || mRows.length === 0) {
      throw new RangeError('WatershedComponents: markers must not be empty');
    }
    const isMatrixShape =
      mRows.length === rows && Array.isArray(mRows[0]) && mRows[0].length === cols;
    if (isMatrixShape) {
      let hasSeed = false;
      for (let r = 0; r < rows; r++) {
        const row = mRows[r];
        if (!Array.isArray(row) || row.length !== cols) {
          throw new RangeError('WatershedComponents: marker matrix shape must match image');
        }
        for (let c = 0; c < cols; c++) {
          const mv = row[c];
          if (typeof mv !== 'number' || !Number.isInteger(mv) || mv < 0) {
            throw new RangeError(
              'WatershedComponents: marker labels must be non-negative integers'
            );
          }
          if (mv > 0) {
            labels[r * cols + c] = mv;
            hasSeed = true;
          }
        }
      }
      if (!hasSeed) {
        throw new RangeError(
          'WatershedComponents: marker matrix must contain at least one positive seed'
        );
      }
    } else {
      // Seed coordinate list [[row, col], ...]
      for (let i = 0; i < mRows.length; i++) {
        const pt = mRows[i];
        if (
          !Array.isArray(pt) ||
          pt.length !== 2 ||
          !Number.isInteger(pt[0]) ||
          !Number.isInteger(pt[1]) ||
          pt[0] < 0 ||
          pt[0] >= rows ||
          pt[1] < 0 ||
          pt[1] >= cols
        ) {
          throw new RangeError(
            'WatershedComponents: seed coordinates must be in-bounds [row, col] pairs'
          );
        }
        labels[pt[0] * cols + pt[1]] = i + 1;
      }
    }
  } else {
    // Detect regional minima via flood-fill on equal-intensity plateaus.
    const visited = new Uint8Array(total);
    let nextLabel = 1;
    const queue = new Int32Array(total);
    for (let idx = 0; idx < total; idx++) {
      if (visited[idx]) continue;
      const v0 = vals[idx];
      let head = 0;
      let tail = 0;
      queue[tail++] = idx;
      visited[idx] = 1;
      let isMin = true;
      while (head < tail) {
        const cur = queue[head++];
        const r = Math.floor(cur / cols);
        const c = cur - r * cols;
        for (let d = 0; d < nDirs; d++) {
          const nr = r + dr[d];
          const nc = c + dc[d];
          if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
          const nIdx = nr * cols + nc;
          const nv = vals[nIdx];
          if (nv < v0) {
            isMin = false;
          } else if (nv === v0 && !visited[nIdx]) {
            visited[nIdx] = 1;
            queue[tail++] = nIdx;
          }
        }
      }
      if (isMin) {
        for (let k = 0; k < tail; k++) {
          labels[queue[k]] = nextLabel;
        }
        nextLabel++;
      }
    }
  }

  // Priority-queue flooding (Meyer's watershed algorithm).
  const inQueue = new Uint8Array(total);
  const heap: HeapNode[] = [];
  let order = 0;
  const computeRidges = method !== 'Basins';

  for (let idx = 0; idx < total; idx++) {
    if (labels[idx] <= 0) continue;
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    for (let d = 0; d < nDirs; d++) {
      const nr = r + dr[d];
      const nc = c + dc[d];
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nIdx = nr * cols + nc;
      if (labels[nIdx] === -1 && !inQueue[nIdx]) {
        inQueue[nIdx] = 1;
        heapPush(heap, { priority: vals[nIdx], order: order++, index: nIdx });
      }
    }
  }

  while (heap.length > 0) {
    const node = heapPop(heap);
    const idx = node.index;
    if (labels[idx] !== -1) continue;
    const r = Math.floor(idx / cols);
    const c = idx - r * cols;
    let foundLabel = 0;
    let multiple = false;
    for (let d = 0; d < nDirs; d++) {
      const nr = r + dr[d];
      const nc = c + dc[d];
      if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
      const nl = labels[nr * cols + nc];
      if (nl > 0) {
        if (foundLabel === 0) foundLabel = nl;
        else if (nl !== foundLabel) {
          multiple = true;
          if (!computeRidges) break;
        }
      }
    }

    if (computeRidges && multiple) {
      labels[idx] = 0;
    } else if (foundLabel > 0) {
      labels[idx] = foundLabel;
      for (let d = 0; d < nDirs; d++) {
        const nr = r + dr[d];
        const nc = c + dc[d];
        if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
        const nIdx = nr * cols + nc;
        if (labels[nIdx] === -1 && !inQueue[nIdx]) {
          inQueue[nIdx] = 1;
          heapPush(heap, { priority: vals[nIdx], order: order++, index: nIdx });
        }
      }
    }
  }

  const out: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const lv = labels[r * cols + c];
      row[c] = lv < 0 ? 0 : lv;
    }
    out[r] = row;
  }
  return out;
}

// ===========================================================================
// Row 21: Weights
// ===========================================================================

/** Validated weight descriptor returned by {@link Weights}. */
export interface WeightsSpec {
  /** Discriminator tag. */
  readonly kind: 'Weights';
  /** Copy of validated non-negative weights. */
  readonly weights: number[];
  /** Probability-normalized weights summing to `1`. */
  readonly normalized: number[];
  /** Sum of weights `Σ w_i`. */
  readonly total: number;
  /** Kish's effective sample size `(Σ w_i)² / Σ (w_i²)`. */
  readonly effectiveSampleSize: number;
}

/**
 * Construct a validated observation-weights descriptor (`Wolfram: Weights`).
 *
 * Verifies that `values` is non-empty, finite, non-negative, and has positive
 * total mass, and returns raw weights, normalized weights, total weight, and
 * Kish's effective sample size `(Σ w_i)² / Σ w_i²`.
 *
 * @param values - Non-negative finite observation weights.
 */
export function Weights(values: DescriptiveVector): WeightsSpec {
  const arr = readNumVec('Weights', values);
  if (arr.length === 0) {
    throw new RangeError('Weights: weight vector must not be empty');
  }
  let total = 0;
  let sumSq = 0;
  for (let i = 0; i < arr.length; i++) {
    const w = arr[i];
    if (!Number.isFinite(w) || w < 0) {
      throw new RangeError('Weights: weights must be finite non-negative numbers');
    }
    total += w;
    sumSq += w * w;
  }
  if (!(total > 0)) {
    throw new RangeError('Weights: sum of weights must be strictly positive');
  }
  const normalized = arr.map((w) => w / total);
  return {
    kind: 'Weights',
    weights: arr.slice(),
    normalized,
    total,
    effectiveSampleSize: (total * total) / sumSq,
  };
}

// ===========================================================================
// Row 22: WilksW
// ===========================================================================

/** Matrix or vector input accepted by {@link WilksW}. */
export type WilksInput =
  readonly number[] | Float64Array | readonly (readonly number[])[] | NativeMatrixInput<number[][]>;

function parseSampleMatrix(name: string, label: string, input: WilksInput): number[][] {
  if (input === null || input === undefined) {
    throw new TypeError(`${name}: ${label} must be a numeric vector or 2-D matrix`);
  }
  if (input instanceof Float64Array) {
    if (input.length === 0) throw new RangeError(`${name}: ${label} must not be empty`);
    return Array.from(input, (v) => [v]);
  }
  if (isMatrixLike(input)) {
    const raw = input.toArray();
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new RangeError(`${name}: ${label} must be a non-empty numeric vector or 2-D matrix`);
    }
    if (typeof raw[0] === 'number') {
      return raw.map((v) => {
        if (typeof v !== 'number')
          throw new TypeError(`${name}: ${label} elements must be numbers`);
        return [v];
      });
    }
    const rows: number[][] = [];
    for (let r = 0; r < raw.length; r++) {
      const row = raw[r];
      if (!Array.isArray(row) || row.length === 0) {
        throw new RangeError(`${name}: ${label} rows must be non-empty numeric arrays`);
      }
      if (r > 0 && row.length !== rows[0].length) {
        throw new RangeError(`${name}: ${label} rows must all have equal length`);
      }
      const copy = new Array<number>(row.length);
      for (let c = 0; c < row.length; c++) {
        const v = row[c];
        if (typeof v !== 'number')
          throw new TypeError(`${name}: ${label} elements must be numbers`);
        copy[c] = v;
      }
      rows.push(copy);
    }
    return rows;
  }
  if (!Array.isArray(input) || input.length === 0) {
    throw new RangeError(`${name}: ${label} must be a non-empty numeric vector or 2-D matrix`);
  }
  if (typeof input[0] === 'number') {
    const out: number[][] = new Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const v = input[i];
      if (typeof v !== 'number') throw new TypeError(`${name}: ${label} elements must be numbers`);
      out[i] = [v];
    }
    return out;
  }
  const first = input[0];
  if (!Array.isArray(first) || first.length === 0) {
    throw new RangeError(`${name}: ${label} rows must be non-empty numeric arrays`);
  }
  const cols = first.length;
  const out: number[][] = new Array(input.length);
  for (let r = 0; r < input.length; r++) {
    const row = input[r];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${name}: ${label} rows must all have equal length`);
    }
    const copy = new Array<number>(cols);
    for (let c = 0; c < cols; c++) {
      const v = row[c];
      if (typeof v !== 'number') throw new TypeError(`${name}: ${label} elements must be numbers`);
      copy[c] = v;
    }
    out[r] = copy;
  }
  return out;
}

/** Log of the absolute determinant via LU with partial pivoting; `-Infinity` if singular. */
function logAbsDet(mat: readonly (readonly number[])[]): number {
  const n = mat.length;
  const a = mat.map((row) => row.slice());
  let logDet = 0;
  for (let k = 0; k < n; k++) {
    let pivRow = k;
    let pivAbs = Math.abs(a[k][k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(a[i][k]);
      if (v > pivAbs) {
        pivAbs = v;
        pivRow = i;
      }
    }
    if (pivAbs <= 1e-15 * Math.max(1, Math.abs(a[0][0]))) {
      if (pivAbs === 0) return -Infinity;
    }
    if (pivRow !== k) {
      const tmp = a[k];
      a[k] = a[pivRow];
      a[pivRow] = tmp;
    }
    const piv = a[k][k];
    if (piv === 0) return -Infinity;
    logDet += Math.log(Math.abs(piv));
    for (let i = k + 1; i < n; i++) {
      const factor = a[i][k] / piv;
      for (let j = k + 1; j < n; j++) {
        a[i][j] -= factor * a[k][j];
      }
    }
  }
  return logDet;
}

function sampleCovarianceBlock(
  centered: readonly (readonly number[])[],
  colStart: number,
  colCount: number
): number[][] {
  const n = centered.length;
  const denom = n - 1;
  const cov: number[][] = Array.from({ length: colCount }, () =>
    new Array<number>(colCount).fill(0)
  );
  for (let i = 0; i < colCount; i++) {
    for (let j = i; j < colCount; j++) {
      let s = 0;
      for (let r = 0; r < n; r++) {
        s += centered[r][colStart + i] * centered[r][colStart + j];
      }
      const val = s / denom;
      cov[i][j] = val;
      cov[j][i] = val;
    }
  }
  return cov;
}

/**
 * Wilks's `W` measure of multivariate linear dependence between `m1` and `m2`
 * (`Wolfram: WilksW`).
 *
 * Defined from the pooled sample covariance matrix `Σ` partitioned into individual
 * block covariances `Σ₁₁` and `Σ₂₂` as:
 *
 * `W = 1 − det(Σ) / (det(Σ₁₁) · det(Σ₂₂))`
 *
 * Values lie in `[0, 1]`, near `0` for linearly independent datasets and near `1`
 * for strongly linearly dependent datasets. For two 1-D vectors, equals `r²`.
 *
 * @param m1 - First sample vector (`n`) or matrix (`n × p`).
 * @param m2 - Second sample vector (`n`) or matrix (`n × q`).
 */
export function WilksW(m1: WilksInput, m2: WilksInput): number {
  const a = parseSampleMatrix('WilksW', 'm1', m1);
  const b = parseSampleMatrix('WilksW', 'm2', m2);
  const n = a.length;
  if (b.length !== n) {
    throw new RangeError(`WilksW: m1 and m2 must have equal row counts (${n} vs ${b.length})`);
  }
  if (n < 2) {
    throw new RangeError('WilksW: need at least 2 observations');
  }
  const p = a[0].length;
  const q = b[0].length;
  const totalCols = p + q;

  // Stack [m1, m2] and check finite / NaN values.
  const means = new Array<number>(totalCols).fill(0);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < p; c++) {
      const v = a[r][c];
      if (Number.isNaN(v)) return NaN;
      if (!Number.isFinite(v)) throw new RangeError('WilksW: inputs must be finite');
      means[c] += v;
    }
    for (let c = 0; c < q; c++) {
      const v = b[r][c];
      if (Number.isNaN(v)) return NaN;
      if (!Number.isFinite(v)) throw new RangeError('WilksW: inputs must be finite');
      means[p + c] += v;
    }
  }
  for (let c = 0; c < totalCols; c++) means[c] /= n;

  const centered: number[][] = new Array(n);
  for (let r = 0; r < n; r++) {
    const row = new Array<number>(totalCols);
    for (let c = 0; c < p; c++) row[c] = a[r][c] - means[c];
    for (let c = 0; c < q; c++) row[p + c] = b[r][c] - means[p + c];
    centered[r] = row;
  }

  const s11 = sampleCovarianceBlock(centered, 0, p);
  const s22 = sampleCovarianceBlock(centered, p, q);
  const sAll = sampleCovarianceBlock(centered, 0, totalCols);

  const ld11 = logAbsDet(s11);
  const ld22 = logAbsDet(s22);
  if (!Number.isFinite(ld11) || !Number.isFinite(ld22)) {
    throw new RangeError('WilksW: covariance matrix of an input block is singular');
  }
  const ldAll = logAbsDet(sAll);
  if (!Number.isFinite(ldAll)) return 1.0;

  const ratio = Math.exp(ldAll - ld11 - ld22);
  const w = 1 - ratio;
  if (w < 0 && w > -1e-12) return 0;
  if (w > 1 && w < 1 + 1e-12) return 1;
  return w;
}
