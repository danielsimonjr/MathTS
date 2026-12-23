/**
 * Spans, threading marks, vectors from ranges and two-way table lookup (#1704): Wolfram `Span` and
 * `NonThreadable`, Mathcad `vec` and `vhlookup`.
 *
 * @packageDocumentation
 */

import { matrixTranspose } from '../batched-page/stack-transpose.js';
import { requireFiniteNumber } from '../special-matrices/matrix-input.js';

/** End of a {@link Span}: an index from 0, a negative index from the end, or `'All'`. */
export type SpanEnd = number | 'All';

/** A range of positions, made by {@link Span}. */
export interface SpanSpec {
  /** Discriminant tag `'Span'`. */
  readonly kind: 'Span';
  /** The first position. */
  readonly start: number;
  /** The last position, which is in the range. */
  readonly end: SpanEnd;
  /** The step. */
  readonly step: number;
  /** The positions that the span selects from a list with `length` elements. */
  indices: (length: number) => number[];
  /** The elements of a list that the span selects. */
  take: <T>(list: readonly T[]) => T[];
}

/**
 * A range of positions `i, i + k, …, j` (Wolfram `i ;; j ;; k`). Positions start at 0, and `-1` is
 * the last element. Both ends are in the range.
 *
 * @param start - The first position. Default 0.
 * @param end - The last position. Default `'All'`: the end of the list, in the direction of `step`.
 * @param step - The step, not 0. Default 1. A negative step goes back, by default from the end.
 * @returns An object with `indices(length)` and `take(list)`.
 * @throws RangeError when a position is not an integer or the step is 0; `indices` and `take` throw
 *   it when an end is outside the list.
 * @example
 * Span(1, -2).take(['a', 'b', 'c', 'd']) // ['b', 'c']
 * Span('All', 'All', -1).take([1, 2, 3]) // [3, 2, 1]
 */
export function Span(start: SpanEnd = 'All', end: SpanEnd = 'All', step = 1): SpanSpec {
  const fn = 'Span';
  const integer = (name: string, x: unknown): number => {
    if (typeof x !== 'number') throw new TypeError(`${fn}: ${name} must be a number or 'All'`);
    if (!Number.isInteger(x)) throw new RangeError(`${fn}: ${name} must be an integer, got ${x}`);
    return x;
  };
  if (integer('step', step) === 0) throw new RangeError(`${fn}: step must not be 0`);
  const first = start === 'All' ? (step > 0 ? 0 : -1) : integer('start', start);
  const last = end === 'All' ? end : integer('end', end);
  const indices = (length: number): number[] => {
    const from = first < 0 ? first + length : first;
    const to = last === 'All' ? (step > 0 ? length - 1 : 0) : last < 0 ? last + length : last;
    // `i ;; i - 1` is an empty range, also at the end of the list.
    if (step > 0 ? to === from - 1 : to === from + 1) return [];
    for (const at of [from, to]) {
      if (at < 0 || at >= length) {
        throw new RangeError(`${fn}: the range is outside a list with ${length} elements`);
      }
    }
    const count = Math.floor((to - from) / step) + 1;
    return Array.from({ length: Math.max(0, count) }, (_, k) => from + k * step);
  };
  return {
    kind: 'Span',
    start: first,
    end: last,
    step,
    indices,
    take: (list) => indices(list.length).map((i) => list[i]),
  };
}

/** A value that list functions do not thread over, made by {@link NonThreadable}. */
export interface NonThreadableValue<T = unknown> {
  /** Discriminant tag `'NonThreadable'`. */
  readonly kind: 'NonThreadable';
  /** The value. */
  readonly value: T;
}

/**
 * Mark a value as one unit for threading (Wolfram attribute `NonThreadable`). `thread`, `mapThread`
 * and `elementwise` pass a marked array to the function whole, and do not split it.
 *
 * @param value - The value.
 * @example
 * thread((x, v) => x * v.length, [[1, 2], NonThreadable([7, 8, 9])]) // [3, 6]
 */
export function NonThreadable<T>(value: T): NonThreadableValue<T> {
  return Object.freeze({ kind: 'NonThreadable' as const, value });
}

/**
 * Whether a value was marked by {@link NonThreadable}.
 *
 * @param value - The value to test.
 */
export function isNonThreadable(value: unknown): value is NonThreadableValue {
  return (
    typeof value === 'object' &&
    value !== null &&
    'kind' in value &&
    value.kind === 'NonThreadable' &&
    'value' in value
  );
}

/**
 * A vector from a range or a matrix (Mathcad `vec`).
 *
 * - `vec(start, stop)` and `vec(start, step, stop)` give the numbers of the range, `stop` included
 *   when a whole number of steps reaches it. With two arguments the step is 1 or -1.
 * - `vec(x)` for a list gives a copy.
 * - `vec(A)` for a matrix gives its columns one below the other.
 *
 * @param start - The first number, or a list or matrix.
 * @param stepOrStop - The step (three arguments) or the last number (two arguments).
 * @param stop - The last number.
 * @returns The vector.
 * @throws RangeError when a number is not finite, the step is 0 or it points away from `stop`.
 * @example
 * vec(1, 0.5, 3) // [1, 1.5, 2, 2.5, 3]
 * vec([[1, 2], [3, 4]]) // [1, 3, 2, 4]
 */
export function vec(start: number, stop: number): number[];
export function vec(start: number, step: number, stop: number): number[];
export function vec<T>(A: readonly (readonly T[])[]): T[];
export function vec<T>(x: readonly T[]): T[];
export function vec(
  start: number | readonly unknown[],
  stepOrStop?: number,
  stop?: number
): unknown[] {
  const fn = 'vec';
  if (Array.isArray(start)) {
    if (stepOrStop !== undefined) {
      throw new TypeError(`${fn}: a list or matrix must be the only argument`);
    }
    if (start.some((x) => Array.isArray(x))) {
      return (matrixTranspose(start) as unknown[][]).flat(1);
    }
    return [...(start as readonly unknown[])];
  }
  const first = requireFiniteNumber(fn, 'start', start);
  const last = requireFiniteNumber(fn, 'stop', stop ?? stepOrStop);
  const step =
    stop === undefined ? (last < first ? -1 : 1) : requireFiniteNumber(fn, 'step', stepOrStop);
  if (step === 0) throw new RangeError(`${fn}: step must not be 0`);
  const steps = (last - first) / step;
  if (steps < 0) throw new RangeError(`${fn}: the step ${step} points away from ${last}`);
  // A decimal step has a rounding error, so accept a last point that misses stop by a few units.
  const count = Math.floor(steps * (1 + 4 * Number.EPSILON) + 1e-12) + 1;
  return Array.from({ length: count }, (_, k) =>
    k > 0 && Math.abs(k - steps) <= 1e-12 * Math.max(1, steps) ? last : first + k * step
  );
}

/** How {@link vhlookup} compares a table entry with the lookup value. */
export type VhlookupModifier = 'eq' | 'near' | 'gt' | 'lt' | 'geq' | 'leq' | 'range';

/** A test of {@link vhlookup}: whether a table entry matches the lookup value. */
export type VhlookupTest = (entry: unknown, value: unknown) => boolean;

/** Options of {@link vhlookup}. */
export interface VhlookupOptions {
  /** The comparison, or a function. Default `'eq'`. */
  modifier?: VhlookupModifier | VhlookupTest;
  /** Relative tolerance of `'eq'` for numbers. Default 1e-15. */
  tolerance?: number;
}

/** Positions of a line of labels that match a value. */
function matchingPositions(
  fn: string,
  z: unknown,
  labels: readonly unknown[],
  modifier: VhlookupModifier | VhlookupTest,
  tolerance: number
): number[] {
  const where = (test: (x: unknown) => boolean): number[] =>
    labels.flatMap((x, i) => (test(x) ? [i] : []));
  if (typeof modifier === 'function') return where((x) => modifier(x, z));
  if (modifier === 'range') {
    if (!Array.isArray(z) || z.length !== 2) {
      throw new TypeError(`${fn}: 'range' needs a lookup value [low, high]`);
    }
    const low = requireFiniteNumber(fn, 'low', z[0]);
    const high = requireFiniteNumber(fn, 'high', z[1]);
    return where((x) => typeof x === 'number' && x >= low && x <= high);
  }
  if (modifier === 'eq') {
    return where((x) =>
      typeof x === 'number' && typeof z === 'number'
        ? x === z || Math.abs(x - z) <= tolerance * Math.max(Math.abs(x), Math.abs(z))
        : x === z
    );
  }
  const target = requireFiniteNumber(fn, 'the lookup value', z);
  if (modifier === 'near') {
    let best = Infinity;
    for (const x of labels) if (typeof x === 'number') best = Math.min(best, Math.abs(x - target));
    return where((x) => typeof x === 'number' && Math.abs(x - target) === best);
  }
  const tests: Partial<Record<string, (x: number) => boolean>> = {
    gt: (x) => x > target,
    lt: (x) => x < target,
    geq: (x) => x >= target,
    leq: (x) => x <= target,
  };
  const test = tests[modifier];
  if (test === undefined) throw new RangeError(`${fn}: unknown modifier ${String(modifier)}`);
  return where((x) => typeof x === 'number' && test(x));
}

/**
 * Look up a value in a table by its row and column labels (Mathcad `vhlookup(z1, z2, A)`): find `z1`
 * in the first column of `A` and `z2` in the first row, and return the entry where they meet.
 *
 * @param z1 - The row label.
 * @param z2 - The column label.
 * @param A - The table. Its first column and first row are the labels; the corner entry is not one.
 * @param options - `{ modifier, tolerance }`.
 * @returns The entry. When more than one row or column matches, the matrix of all the entries.
 * @throws RangeError when no label matches or the rows have different lengths.
 * @example
 * vhlookup('b', 20, [['', 10, 20], ['a', 1, 2], ['b', 3, 4]]) // 4
 */
export function vhlookup(
  z1: unknown,
  z2: unknown,
  A: readonly (readonly unknown[])[],
  options: VhlookupOptions = {}
): unknown {
  const fn = 'vhlookup';
  const { modifier = 'eq', tolerance = 1e-15 } = options;
  if (requireFiniteNumber(fn, 'tolerance', tolerance) < 0) {
    throw new RangeError(`${fn}: tolerance must not be negative`);
  }
  if (!Array.isArray(A) || A.length === 0 || A.some((row) => !Array.isArray(row))) {
    throw new TypeError(`${fn}: the table must be a matrix`);
  }
  if (A.some((row) => row.length !== A[0].length)) {
    throw new RangeError(`${fn}: the rows of the table must have one length`);
  }
  const rows = matchingPositions(
    fn,
    z1,
    A.slice(1).map((row: readonly unknown[]) => row[0]),
    modifier,
    tolerance
  );
  const cols = matchingPositions(fn, z2, A[0].slice(1), modifier, tolerance);
  if (rows.length === 0 || cols.length === 0) {
    throw new RangeError(
      `${fn}: ${rows.length === 0 ? 'the first column' : 'the first row'} has no match`
    );
  }
  const found = rows.map((i) => cols.map((j) => (A[i + 1] as readonly unknown[])[j + 1]));
  return rows.length === 1 && cols.length === 1 ? found[0][0] : found;
}
