/**
 * Argument checks that the spectral, linear-prediction and measurement functions share.
 *
 * Every options object goes through {@link checkOptions}, which rejects an unknown key: a
 * misspelled option must not give a result that was computed with the default.
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';

/** A 1-D real signal: an array, a typed array or a vector matrix. */
export type SignalInput = readonly number[] | Float64Array | VectorMatrix;

/** Check that `opts` is a plain options object that holds only the keys of `allowed`. */
export function checkOptions<T extends object>(
  fn: string,
  opts: T | undefined,
  allowed: readonly (keyof T & string)[]
): Partial<T> {
  if (opts === undefined) return {};
  if (
    typeof opts !== 'object' ||
    opts === null ||
    Array.isArray(opts) ||
    ArrayBuffer.isView(opts)
  ) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  for (const key of Object.keys(opts)) {
    if (!allowed.some((name) => name === key)) {
      throw new TypeError(`${fn}: unknown option '${key}' (options: ${allowed.join(', ')})`);
    }
  }
  return opts;
}

/** Read a 1-D signal of finite numbers with at least `minLength` samples. */
export function finiteSignal(fn: string, x: unknown, label = 'x', minLength = 1): number[] {
  const samples = numberVector(fn, x);
  if (samples.length < minLength) {
    throw new RangeError(
      `${fn}: ${label} must have at least ${minLength} sample${minLength === 1 ? '' : 's'} (got ${samples.length})`
    );
  }
  const bad = samples.findIndex((v) => !Number.isFinite(v));
  if (bad >= 0) {
    throw new RangeError(`${fn}: ${label} must be finite (got ${samples[bad]} at index ${bad})`);
  }
  return samples;
}

/** Check a finite number that is greater than 0. */
export function positiveNumber(fn: string, name: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof value})`);
  }
  if (!(value > 0) || !Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${name} must be positive and finite (got ${value})`);
  }
  return value;
}

/** Check an integer in `[min, max]`. */
export function integerInRange(
  fn: string,
  name: string,
  value: unknown,
  min: number,
  max = Number.MAX_SAFE_INTEGER
): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof value})`);
  }
  if (!Number.isInteger(value) || value < min || value > max) {
    const range = max === Number.MAX_SAFE_INTEGER ? `>= ${min}` : `in [${min}, ${max}]`;
    throw new RangeError(`${fn}: ${name} must be an integer ${range} (got ${value})`);
  }
  return value;
}

/** Check that `value` is one of the string literals `choices`. */
export function oneOf<T extends string>(
  fn: string,
  name: string,
  value: unknown,
  choices: readonly T[]
): T {
  const hit = choices.find((c) => c === value);
  if (hit === undefined) {
    const list = choices.map((c) => `'${c}'`).join(', ');
    throw new RangeError(`${fn}: ${name} must be one of ${list} (got ${String(value)})`);
  }
  return hit;
}

/** Check an increasing pair of finite numbers `[lo, hi]`. */
export function numberInterval(fn: string, name: string, value: unknown): [number, number] {
  const pair = numberVector(fn, value);
  if (pair.length !== 2 || !(pair[0] < pair[1])) {
    throw new RangeError(`${fn}: ${name} must be a pair [lo, hi] with lo < hi`);
  }
  return [pair[0], pair[1]];
}

/** Dot product of two sequences of equal length. */
export function sumOfProducts(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}
