/**
 * Numeric range generators matching NumPy (`linspace`, `logspace`, `geomspace`, `arange`),
 * PTC Mathcad (`logpts`), and MATLAB (`freqspace`) conventions (`#1604`).
 */
import { assertAllocSize } from '../../shared/limits.js';
import {
  assertFiniteNumber,
  assertNonNegInt,
  assertOptionalBoolean,
  assertOptionalOptions,
} from './helpers.js';

/** Options controlling endpoint inclusion and step return for {@link linspace}. */
export interface LinspaceOptions {
  /** Whether `stop` is included as the final sample. Defaults to `true`. */
  readonly endpoint?: boolean;
  /** When `true`, return `[samples, step]` instead of `samples`. Defaults to `false`. */
  readonly retstep?: boolean;
}

/** Options controlling endpoint inclusion and base for {@link logspace}. */
export interface LogspaceOptions {
  /** Whether `base ** stop` is included as the final sample. Defaults to `true`. */
  readonly endpoint?: boolean;
  /** Base of the logarithm space. Defaults to `10`. */
  readonly base?: number;
}

/** Options controlling endpoint inclusion for {@link geomspace}. */
export interface GeomspaceOptions {
  /** Whether `stop` is included as the final sample. Defaults to `true`. */
  readonly endpoint?: boolean;
}

/** Optional mode flag for {@link freqspace}. */
export type FreqspaceFlag = 'whole' | 'meshgrid';

/** 2-D meshgrid frequency arrays returned by `freqspace(n, 'meshgrid')` or `freqspace([m, n], 'meshgrid')`. */
export interface FreqspaceMeshgridResult {
  /** Horizontal (column / x-axis) normalized frequency grid of size `m × n`. */
  readonly f1: number[][];
  /** Vertical (row / y-axis) normalized frequency grid of size `m × n`. */
  readonly f2: number[][];
}

/**
 * Return evenly spaced numbers over a specified interval, matching `numpy.linspace`.
 *
 * When `endpoint` is `true` (default) and `num > 1`, the first sample is `start`
 * and the final sample is exact `stop`. When `retstep` is `true`, returns a
 * `[samples, step]` tuple where `step` is `NaN` for `num === 0` or `(num === 1 && endpoint)`.
 *
 * @param start - Starting value of the sequence (finite number).
 * @param stop - End value of the sequence (finite number).
 * @param num - Number of samples to generate (non-negative integer, default `50`).
 * @param options - Optional `{ endpoint, retstep }` settings.
 * @returns Evenly spaced samples, or `[samples, step]` when `options.retstep` is `true`.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `start`/`stop` are non-finite, `num` is negative/non-integer, or `num` exceeds allocation limits.
 */
export function linspace(start: number, stop: number, num?: number): number[];
export function linspace(
  start: number,
  stop: number,
  num: number | undefined,
  options: LinspaceOptions & { readonly retstep: true }
): [number[], number];
export function linspace(
  start: number,
  stop: number,
  num?: number,
  options?: LinspaceOptions & { readonly retstep?: false }
): number[];
export function linspace(
  start: number,
  stop: number,
  num?: number,
  options?: LinspaceOptions
): number[] | [number[], number];
export function linspace(
  start: number,
  stop: number,
  num = 50,
  options?: LinspaceOptions
): number[] | [number[], number] {
  const s0 = assertFiniteNumber('linspace', 'start', start);
  const s1 = assertFiniteNumber('linspace', 'stop', stop);
  const count = assertNonNegInt('linspace', 'num', num);
  const opts = assertOptionalOptions('linspace', options);
  const endpoint = assertOptionalBoolean('linspace', 'endpoint', opts?.endpoint, true);
  const retstep = assertOptionalBoolean('linspace', 'retstep', opts?.retstep, false);

  assertAllocSize('linspace', [count]);

  const div = endpoint ? count - 1 : count;
  const delta = s1 - s0;

  if (count === 0) {
    return retstep ? [[], Number.NaN] : [];
  }
  if (count === 1) {
    const step = div > 0 ? delta / div : Number.NaN;
    return retstep ? [[s0], step] : [s0];
  }

  const step = Number.isFinite(delta) ? delta / div : s1 / div - s0 / div;
  const out = new Array<number>(count);
  if (step !== 0 && Number.isFinite(step)) {
    for (let i = 0; i < count; i++) {
      out[i] = s0 + i * step;
    }
  } else if (delta !== 0) {
    for (let i = 0; i < count; i++) {
      out[i] = s0 + (i / div) * delta;
    }
  } else {
    out.fill(s0);
  }
  out[0] = s0;
  if (endpoint) {
    out[count - 1] = s1;
  }

  return retstep ? [out, step] : out;
}

/**
 * Return numbers spaced evenly on a log scale (`base ** start` to `base ** stop`),
 * matching `numpy.logspace`.
 *
 * @param start - Exponent of the starting value (`base ** start`).
 * @param stop - Exponent of the ending value (`base ** stop`).
 * @param num - Number of samples to generate (non-negative integer, default `50`).
 * @param options - Optional `{ endpoint, base }` settings (`base` defaults to `10`).
 * @returns Logarithmically spaced sample array.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if inputs are non-finite, `num` is invalid, or `num` exceeds allocation limits.
 */
export function logspace(
  start: number,
  stop: number,
  num = 50,
  options?: LogspaceOptions
): number[] {
  const s0 = assertFiniteNumber('logspace', 'start', start);
  const s1 = assertFiniteNumber('logspace', 'stop', stop);
  const count = assertNonNegInt('logspace', 'num', num);
  const opts = assertOptionalOptions('logspace', options);
  const endpoint = assertOptionalBoolean('logspace', 'endpoint', opts?.endpoint, true);
  const base = opts?.base === undefined ? 10 : assertFiniteNumber('logspace', 'base', opts.base);

  assertAllocSize('logspace', [count]);

  const exponents = linspace(s0, s1, count, { endpoint });
  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    out[i] = Math.pow(base, exponents[i]);
  }
  return out;
}

/**
 * Return numbers spaced evenly on a geometric progression from `start` to `stop`,
 * matching `numpy.geomspace`.
 *
 * Both positive intervals (`start > 0, stop > 0`) and negative intervals
 * (`start < 0, stop < 0`) are supported. Zero endpoints and mixed-sign real
 * intervals throw `RangeError`.
 *
 * @param start - Non-zero starting value of the sequence.
 * @param stop - Non-zero ending value with the same sign as `start`.
 * @param num - Number of samples to generate (non-negative integer, default `50`).
 * @param options - Optional `{ endpoint }` settings (defaults to `{ endpoint: true }`).
 * @returns Geometrically spaced sample array.
 * @throws TypeError if arguments have invalid types.
 * @throws RangeError if `start` or `stop` is zero, non-finite, opposite in sign, or `num` is invalid / too large.
 */
export function geomspace(
  start: number,
  stop: number,
  num = 50,
  options?: GeomspaceOptions
): number[] {
  const s0 = assertFiniteNumber('geomspace', 'start', start);
  const s1 = assertFiniteNumber('geomspace', 'stop', stop);
  const count = assertNonNegInt('geomspace', 'num', num);
  const opts = assertOptionalOptions('geomspace', options);
  const endpoint = assertOptionalBoolean('geomspace', 'endpoint', opts?.endpoint, true);

  if (s0 === 0 || s1 === 0) {
    throw new RangeError('geomspace: geometric sequence cannot include zero');
  }
  if (s0 < 0 !== s1 < 0) {
    throw new RangeError('geomspace: start and stop must have the same sign');
  }

  assertAllocSize('geomspace', [count]);

  if (count === 0) return [];
  if (count === 1) return [s0];

  const sign = s0 < 0 ? -1 : 1;
  const logStart = Math.log10(Math.abs(s0));
  const logStop = Math.log10(Math.abs(s1));
  const exponents = linspace(logStart, logStop, count, { endpoint });
  const out = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    out[i] = sign * Math.pow(10, exponents[i]);
  }
  out[0] = s0;
  if (endpoint) {
    out[count - 1] = s1;
  }
  return out;
}

/**
 * Return evenly spaced values within a half-open interval `[start, stop)`,
 * matching `numpy.arange`.
 *
 * When called with a single argument `arange(stop)`, generates values in `[0, stop)`
 * with step `1`. Supports negative and floating-point steps using NumPy's length
 * formula `Math.ceil((stop - start) / step)`.
 *
 * @param start - Start of interval (or `stop` when called with one argument).
 * @param stop - Exclusive end of interval.
 * @param step - Spacing between consecutive values (default `1`; must be non-zero).
 * @returns Array of evenly spaced values in `[start, stop)`.
 * @throws TypeError if any argument is not a number.
 * @throws RangeError if any argument is non-finite, `step` is zero, or the resulting length exceeds allocation limits.
 */
export function arange(stop: number): number[];
export function arange(start: number, stop: number, step?: number): number[];
export function arange(start: number, stop?: number, step = 1): number[] {
  let s0: number;
  let s1: number;
  let delta: number;

  if (stop === undefined) {
    s0 = 0;
    s1 = assertFiniteNumber('arange', 'stop', start);
    delta = assertFiniteNumber('arange', 'step', step);
  } else {
    s0 = assertFiniteNumber('arange', 'start', start);
    s1 = assertFiniteNumber('arange', 'stop', stop);
    delta = assertFiniteNumber('arange', 'step', step);
  }

  if (delta === 0) {
    throw new RangeError('arange: step must not be zero');
  }

  if ((delta > 0 && s0 >= s1) || (delta < 0 && s0 <= s1)) {
    return [];
  }

  const rawLen = Math.ceil((s1 - s0) / delta);
  if (!Number.isFinite(rawLen)) {
    throw new RangeError('arange: cannot compute finite length for given bounds and step');
  }
  const len = rawLen <= 0 ? 0 : rawLen;
  assertAllocSize('arange', [len]);

  const out = new Array<number>(len);
  for (let i = 0; i < len; i++) {
    out[i] = s0 + i * delta;
  }
  return out;
}

/**
 * Return `n` logarithmically spaced points between strictly positive bounds `start`
 * and `stop` (inclusive), matching PTC Mathcad's `logpts(start, stop, n)`.
 *
 * @param start - Strictly positive starting value.
 * @param stop - Strictly positive ending value.
 * @param n - Number of points to generate (non-negative integer, default `50`).
 * @returns Logarithmically spaced points from `start` to `stop`.
 * @throws TypeError if arguments are not numbers.
 * @throws RangeError if `start <= 0`, `stop <= 0`, inputs are non-finite, or `n` is invalid / too large.
 */
export function logpts(start: number, stop: number, n = 50): number[] {
  const s0 = assertFiniteNumber('logpts', 'start', start);
  const s1 = assertFiniteNumber('logpts', 'stop', stop);
  const count = assertNonNegInt('logpts', 'n', n);
  if (s0 <= 0 || s1 <= 0) {
    throw new RangeError('logpts: start and stop must be strictly positive numbers');
  }
  return geomspace(s0, s1, count, { endpoint: true });
}

/** Build one 2-D MATLAB `freqspace` axis vector of length `size`. */
function freqspaceAxis2D(size: number): number[] {
  if (size === 0) return [];
  const half = Math.floor(size / 2);
  const out = new Array<number>(size);
  for (let k = 0; k < size; k++) {
    out[k] = (2 * (k - half)) / size;
  }
  return out;
}

/**
 * Generate normalized frequency spacing vectors or 2-D grids, matching MATLAB's `freqspace`.
 *
 * - `freqspace(n)`: 1-D frequency vector `(0 : 2/n : 1)` of length `floor(n / 2) + 1`.
 * - `freqspace(n, 'whole')`: 1-D frequency vector `0, 2/n, ..., 2*(n - 1)/n` of length `n`.
 * - `freqspace([m, n])`: 2-D tuple `[f1, f2]` of length-`n` (x) and length-`m` (y)
 *   frequency vectors centered at `0` (`[-k : 2 : k - 2] / k` for even `k`,
 *   `[-(k - 1) : 2 : k - 1] / k` for odd `k`).
 * - `freqspace([m, n], 'meshgrid')` or `freqspace(n, 'meshgrid')`: returns `{ f1, f2 }`
 *   containing `m × n` 2-D coordinate grids formed from `[f1, f2]`.
 *
 * @param n - Positive (or zero) integer for 1-D spacing, or `[m, n]` pair for 2-D spacing.
 * @param flag - Optional `'whole'` (1-D full unit circle) or `'meshgrid'` (2-D grid object).
 * @returns 1-D frequency vector, `[f1, f2]` tuple, or `{ f1, f2 }` meshgrid object.
 * @throws TypeError if `n` or `flag` has an invalid type.
 * @throws RangeError if dimensions are negative/non-integer/too large, tuple length is not 2, or `flag` is invalid for the given form.
 */
export function freqspace(n: number): number[];
export function freqspace(n: number, flag: 'whole'): number[];
export function freqspace(n: number, flag: 'meshgrid'): FreqspaceMeshgridResult;
export function freqspace(dims: readonly [number, number]): [number[], number[]];
export function freqspace(
  dims: readonly [number, number],
  flag: 'meshgrid'
): FreqspaceMeshgridResult;
export function freqspace(
  n: number | readonly [number, number],
  flag?: FreqspaceFlag
): number[] | [number[], number[]] | FreqspaceMeshgridResult;
export function freqspace(
  n: number | readonly [number, number],
  flag?: FreqspaceFlag
): number[] | [number[], number[]] | FreqspaceMeshgridResult {
  if (flag !== undefined) {
    if (typeof flag !== 'string') {
      throw new TypeError("freqspace: flag must be 'whole' or 'meshgrid'");
    }
    if (flag !== 'whole' && flag !== 'meshgrid') {
      throw new RangeError(`freqspace: unknown flag '${flag}'; expected 'whole' or 'meshgrid'`);
    }
  }

  if (typeof n === 'number') {
    const size = assertNonNegInt('freqspace', 'n', n);
    if (flag === 'meshgrid') {
      assertAllocSize('freqspace', [2, size, size]);
      const axis = freqspaceAxis2D(size);
      const f1 = new Array<number[]>(size);
      const f2 = new Array<number[]>(size);
      for (let r = 0; r < size; r++) {
        f1[r] = axis.slice();
        const row = new Array<number>(size);
        row.fill(axis[r]);
        f2[r] = row;
      }
      return { f1, f2 };
    }
    if (size === 0) return [];
    if (flag === 'whole') {
      assertAllocSize('freqspace', [size]);
      const out = new Array<number>(size);
      for (let k = 0; k < size; k++) {
        out[k] = (2 * k) / size;
      }
      return out;
    }
    const len = Math.floor(size / 2) + 1;
    assertAllocSize('freqspace', [len]);
    const out = new Array<number>(len);
    for (let k = 0; k < len; k++) {
      out[k] = 2 * k === size ? 1 : (2 * k) / size;
    }
    return out;
  }

  if (!Array.isArray(n)) {
    throw new TypeError('freqspace: first argument must be a number or a [m, n] pair');
  }
  if (n.length !== 2) {
    throw new RangeError('freqspace: 2-D dimension argument must have length 2 ([m, n])');
  }
  if (flag === 'whole') {
    throw new RangeError("freqspace: 'whole' flag is only valid for 1-D scalar n");
  }

  const rows = assertNonNegInt('freqspace', 'm', n[0]);
  const cols = assertNonNegInt('freqspace', 'n', n[1]);

  if (flag === 'meshgrid') {
    assertAllocSize('freqspace', [2, rows, cols]);
    const xVec = freqspaceAxis2D(cols);
    const yVec = freqspaceAxis2D(rows);
    const f1 = new Array<number[]>(rows);
    const f2 = new Array<number[]>(rows);
    for (let r = 0; r < rows; r++) {
      f1[r] = xVec.slice();
      const row = new Array<number>(cols);
      row.fill(yVec[r]);
      f2[r] = row;
    }
    return { f1, f2 };
  }

  assertAllocSize('freqspace', [rows + cols]);
  const f1 = freqspaceAxis2D(cols);
  const f2 = freqspaceAxis2D(rows);
  return [f1, f2];
}
