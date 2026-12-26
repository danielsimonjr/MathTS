/**
 * Level measurements: decibel conversions, root-sum-of-squares, peak-to-RMS ratio, the
 * equivalent noise bandwidth of a window, and the vector strength of events.
 *
 * @packageDocumentation
 */
import { unwrapComplexND, unwrapRealND } from '../fft-axis-core.js';
import { finiteSignal, positiveNumber, type SignalInput } from '../spectral/spectral-options.js';

/** Options for {@link rssq} and {@link peak2rms}. */
export interface LevelOptions {
  /** `0` measures each column of a matrix (default, as MATLAB), `1` each row. */
  axis?: 0 | 1;
}

/** Result of {@link vectorstrength}. */
export interface VectorStrengthResult<T extends number | number[]> {
  /** Synchronization strength in `[0, 1]`; one value per period. */
  strength: T;
  /** Phase of the resultant in radians; one value per period. */
  phase: T;
}

function mapReal(fn: string, x: unknown, f: (v: number) => number): number | number[] | number[][] {
  if (typeof x === 'number') return f(x);
  const { shape, data } = unwrapRealND(fn, x);
  if (shape.length > 2) throw new RangeError(`${fn}: the input must be a scalar, vector or matrix`);
  const out = Array.from(data, f);
  if (shape.length < 2) return out;
  return Array.from({ length: shape[0] }, (_, r) => out.slice(r * shape[1], (r + 1) * shape[1]));
}

/**
 * Decibels of a power ratio, `10 log10(y)` — MATLAB `pow2db`.
 *
 * @param y - Power: a number, a vector or a matrix of non-negative values
 * @returns Decibels in the shape of `y`; `-Infinity` for 0
 * @throws RangeError for a negative power
 */
export function pow2db(y: number): number;
export function pow2db(y: SignalInput): number[];
export function pow2db(y: readonly (readonly number[])[]): number[][];
export function pow2db(y: unknown): number | number[] | number[][];
export function pow2db(y: unknown): number | number[] | number[][] {
  return mapReal('pow2db', y, (v) => {
    if (v < 0) throw new RangeError(`pow2db: a power must not be negative (got ${v})`);
    return 10 * Math.log10(v);
  });
}

/**
 * Power ratio of a decibel value, `10^(x / 10)` — MATLAB `db2pow`.
 *
 * @param x - Decibels: a number, a vector or a matrix
 * @returns Power in the shape of `x`
 */
export function db2pow(x: number): number;
export function db2pow(x: SignalInput): number[];
export function db2pow(x: readonly (readonly number[])[]): number[][];
export function db2pow(x: unknown): number | number[] | number[][];
export function db2pow(x: unknown): number | number[] | number[][] {
  return mapReal('db2pow', x, (v) => 10 ** (v / 10));
}

/**
 * Decibels of a voltage or a power measurement — MATLAB `db`.
 *
 * `'voltage'` (default) gives `10 log10(|x|² / R)`, which is `20 log10 |x|` for `R = 1`;
 * `'power'` gives `10 log10(x)`.
 *
 * @param x - Real or complex number, vector or matrix
 * @param signalType - `'voltage'` or `'power'`, or the load resistance `R` in ohms
 * @param R - Load resistance in ohms (default 1); only for `'voltage'`
 * @returns Decibels in the shape of `x`
 * @example
 * db(10); // 20
 * db(10, 'power'); // 10
 */
export function db(x: number, signalType?: 'voltage' | 'power' | number, R?: number): number;
export function db(x: SignalInput, signalType?: 'voltage' | 'power' | number, R?: number): number[];
export function db(
  x: unknown,
  signalType?: 'voltage' | 'power' | number,
  R?: number
): number | number[] | number[][];
export function db(
  x: unknown,
  signalType: 'voltage' | 'power' | number = 'voltage',
  R?: number
): number | number[] | number[][] {
  if (signalType === 'power') {
    if (R !== undefined) throw new RangeError("db: a resistance applies to 'voltage' only");
    return mapReal('db', x, (v) => {
      if (v < 0) throw new RangeError(`db: a power must not be negative (got ${v})`);
      return 10 * Math.log10(v);
    });
  }
  if (signalType !== 'voltage' && typeof signalType !== 'number') {
    throw new RangeError(`db: signalType must be 'voltage' or 'power' (got ${String(signalType)})`);
  }
  const load = positiveNumber('db', 'R', typeof signalType === 'number' ? signalType : (R ?? 1));
  const offset = 10 * Math.log10(load);
  const convert = (magnitude: number): number => 20 * Math.log10(magnitude) - offset;
  if (typeof x === 'number') return convert(Math.abs(x));
  const single = typeof x === 'object' && x !== null && 're' in x && typeof x.re === 'number';
  const { shape, re, im } = unwrapComplexND('db', single ? [x] : x);
  if (shape.length > 2) throw new RangeError('db: the input must be a scalar, vector or matrix');
  const out = Array.from(re, (v, i) => convert(Math.hypot(v, im[i])));
  if (single) return out[0];
  if (shape.length < 2) return out;
  return Array.from({ length: shape[0] }, (_, r) => out.slice(r * shape[1], (r + 1) * shape[1]));
}

/** Apply a measurement to a vector, or to each column or row of a matrix. */
function reduceLines(
  fn: string,
  x: unknown,
  opts: LevelOptions | undefined,
  f: (magnitudes: number[]) => number
): number | number[] {
  const axis = opts?.axis ?? 0;
  if (axis !== 0 && axis !== 1) throw new RangeError(`${fn}: axis must be 0 or 1`);
  const { shape, re, im } = unwrapComplexND(fn, x);
  const magnitude = Array.from(re, (v, i) => (im[i] === 0 ? Math.abs(v) : Math.hypot(v, im[i])));
  if (shape.length === 1) return f(magnitude);
  if (shape.length !== 2) throw new RangeError(`${fn}: the input must be a vector or a matrix`);
  const [rows, cols] = shape;
  return axis === 0
    ? Array.from({ length: cols }, (_, c) =>
        f(Array.from({ length: rows }, (_, r) => magnitude[r * cols + c]))
      )
    : Array.from({ length: rows }, (_, r) => f(magnitude.slice(r * cols, (r + 1) * cols)));
}

/** Root of the sum of squares without overflow. */
function rootSumSquares(magnitudes: readonly number[]): number {
  let top = 0;
  for (const v of magnitudes) {
    if (Number.isNaN(v)) return NaN;
    top = Math.max(top, v);
  }
  if (top === 0 || top === Infinity) return top;
  let s = 0;
  for (const v of magnitudes) s += (v / top) ** 2;
  return top * Math.sqrt(s);
}

/**
 * Root sum of squares `sqrt(sum |x|²)` — MATLAB `rssq`.
 *
 * @param x - Real or complex vector, or a matrix measured along {@link LevelOptions.axis}
 * @param opts - {@link LevelOptions}
 * @returns A number for a vector (0 for an empty one), or one value per column or row
 */
export function rssq(x: SignalInput, opts?: LevelOptions): number;
export function rssq(x: unknown, opts?: LevelOptions): number | number[];
export function rssq(x: unknown, opts?: LevelOptions): number | number[] {
  return reduceLines('rssq', x, opts, rootSumSquares);
}

/**
 * Peak-magnitude-to-RMS ratio (crest factor) `max |x| / rms(x)` — MATLAB `peak2rms`.
 *
 * @param x - Real or complex vector, or a matrix measured along {@link LevelOptions.axis}
 * @param opts - {@link LevelOptions}
 * @returns A number for a vector, or one value per column or row; `NaN` for an all-zero input,
 *   whose ratio is `0 / 0`
 * @throws RangeError for an empty input
 */
export function peak2rms(x: SignalInput, opts?: LevelOptions): number;
export function peak2rms(x: unknown, opts?: LevelOptions): number | number[];
export function peak2rms(x: unknown, opts?: LevelOptions): number | number[] {
  return reduceLines('peak2rms', x, opts, (magnitudes) => {
    if (magnitudes.length === 0) throw new RangeError('peak2rms: the input must not be empty');
    const top = magnitudes.reduce((m, v) => (Number.isNaN(v) ? NaN : Math.max(m, v)), 0);
    return (top * Math.sqrt(magnitudes.length)) / rootSumSquares(magnitudes);
  });
}

/**
 * Equivalent noise bandwidth of a window, `n sum(w²) / sum(w)²` bins — MATLAB `enbw`.
 *
 * @param window - Window samples
 * @param fs - Sample rate; with it the bandwidth is in Hz, `fs sum(w²) / sum(w)²`
 * @returns Bandwidth in bins, or in Hz when `fs` is given
 * @example
 * enbw(hannWindow(1000, { sym: false })); // 1.5
 */
export function enbw(window: SignalInput, fs?: number): number {
  const w = finiteSignal('enbw', window, 'window');
  const rate = fs === undefined ? w.length : positiveNumber('enbw', 'fs', fs);
  const sum = w.reduce((s, v) => s + v, 0);
  if (sum === 0) throw new RangeError('enbw: the window samples must not sum to 0');
  return (rate * w.reduce((s, v) => s + v * v, 0)) / (sum * sum);
}

/**
 * Vector strength of events for one or more periods — SciPy `vectorstrength`: the length and the
 * angle of the mean of `exp(2 pi i t / period)`.
 *
 * @param events - Event times
 * @param period - Period, or a vector of periods, in the unit of the times
 * @returns `{ strength, phase }`: numbers for a number `period`, else one value per period
 */
export function vectorstrength(events: SignalInput, period: number): VectorStrengthResult<number>;
export function vectorstrength(
  events: SignalInput,
  period: SignalInput
): VectorStrengthResult<number[]>;
export function vectorstrength(
  events: SignalInput,
  period: number | SignalInput
): VectorStrengthResult<number> | VectorStrengthResult<number[]> {
  const t = finiteSignal('vectorstrength', events, 'events');
  const one = (T: number): VectorStrengthResult<number> => {
    if (!(T > 0) || !Number.isFinite(T)) {
      throw new RangeError(`vectorstrength: periods must be positive and finite (got ${T})`);
    }
    let re = 0;
    let im = 0;
    for (const v of t) {
      const angle = (2 * Math.PI * v) / T;
      re += Math.cos(angle);
      im += Math.sin(angle);
    }
    re /= t.length;
    im /= t.length;
    return { strength: Math.hypot(re, im), phase: Math.atan2(im, re) };
  };
  if (typeof period === 'number') return one(period);
  const all = finiteSignal('vectorstrength', period, 'period').map(one);
  return { strength: all.map((r) => r.strength), phase: all.map((r) => r.phase) };
}
