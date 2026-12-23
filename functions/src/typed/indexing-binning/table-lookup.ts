/**
 * Table lookup in the manner of Mathcad: `lookup`, `vlookup`, `hlookup` and `match` (`#1612`).
 *
 * Indices are 0-based (Mathcad with its default `ORIGIN`). Every function returns an array of all
 * matches, as Mathcad does, and reports a value that is not found as an error. Mathcad compares
 * numbers within its `TOL` (0.001 by default); here a comparison is exact unless `tol` is given.
 */
import {
  assertOptionalPlainOptions,
  describeValueType,
  toFlatNd,
  type ArrayOpsInput,
  type FlatNdArray,
} from '../array-ops/helpers.js';

/** Relation between a table entry and the value that the caller looks for. */
export type LookupModifier = 'eq' | 'near' | 'gt' | 'lt' | 'geq' | 'leq' | 'range';

/** Options of {@link lookup}, {@link vlookup}, {@link hlookup} and {@link match}. */
export interface LookupOptions {
  /**
   * `'eq'` (default) finds equal entries, `'near'` the entries nearest to the value, `'gt'`,
   * `'lt'`, `'geq'` and `'leq'` the entries on that side of it, and `'range'` the entries in the
   * closed interval `[low, high]`, which then takes the place of the value.
   */
  modifier?: LookupModifier;
  /** Largest difference between two equal numbers (default 0). Used by `'eq'` only. */
  tol?: number;
}

/** What a lookup searches for: a value, or `[low, high]` with the modifier `'range'`. */
export type LookupKey = number | string | readonly [low: number, high: number];

const ORDERED: Readonly<Record<string, (entry: number, z: number) => boolean>> = {
  gt: (entry, z) => entry > z,
  lt: (entry, z) => entry < z,
  geq: (entry, z) => entry >= z,
  leq: (entry, z) => entry <= z,
};

/** A number, or an error. NaN is no key: it would match nothing without a word. */
function realKey(fn: string, z: unknown): number {
  if (typeof z !== 'number') {
    throw new TypeError(`${fn}: this modifier needs a number, got ${describeValueType(z)}`);
  }
  if (Number.isNaN(z)) throw new RangeError(`${fn}: cannot look for NaN`);
  return z;
}

/** Positions of the entries that stand in the wanted relation to `z`, in order. */
function findEntries(
  fn: string,
  z: LookupKey,
  entries: readonly unknown[],
  options: LookupOptions | undefined
): number[] {
  const opts = assertOptionalPlainOptions(fn, options) ?? {};
  for (const key of Object.keys(opts)) {
    if (key !== 'modifier' && key !== 'tol') throw new TypeError(`${fn}: unknown option "${key}"`);
  }
  const modifier = opts.modifier ?? 'eq';
  const tol = opts.tol ?? 0;
  if (typeof tol !== 'number' || !(tol >= 0)) {
    throw new TypeError(`${fn}: tol must be a non-negative number`);
  }
  if (opts.tol !== undefined && modifier !== 'eq') {
    throw new TypeError(`${fn}: tol applies to the modifier "eq" only`);
  }
  const where = (test: (entry: unknown) => boolean): number[] =>
    entries.flatMap((entry, i) => (test(entry) ? [i] : []));
  const numeric = (test: (entry: number) => boolean): number[] =>
    where((entry) => typeof entry === 'number' && test(entry));

  let found: number[];
  if (modifier === 'eq') {
    if (typeof z === 'string') {
      found = where((entry) => entry === z);
    } else {
      const key = realKey(fn, z);
      found = numeric((entry) => entry === key || Math.abs(entry - key) <= tol);
    }
  } else if (modifier === 'near') {
    const key = realKey(fn, z);
    const distance = (entry: number): number => (entry === key ? 0 : Math.abs(entry - key));
    const nearest = entries.reduce<number>(
      (m, entry) =>
        typeof entry === 'number' && !Number.isNaN(entry) ? Math.min(m, distance(entry)) : m,
      Infinity
    );
    found = numeric((entry) => distance(entry) === nearest);
  } else if (modifier === 'range') {
    if (!Array.isArray(z) || z.length !== 2) {
      throw new TypeError(`${fn}: the modifier "range" needs a pair [low, high]`);
    }
    const [low, high] = [realKey(fn, z[0]), realKey(fn, z[1])];
    if (low > high) throw new RangeError(`${fn}: [low, high] needs low <= high`);
    found = numeric((entry) => entry >= low && entry <= high);
  } else if (typeof modifier === 'string' && Object.hasOwn(ORDERED, modifier)) {
    const key = realKey(fn, z);
    found = numeric((entry) => ORDERED[modifier](entry, key));
  } else {
    throw new RangeError(`${fn}: unknown modifier "${String(modifier)}"`);
  }
  if (found.length === 0) throw new RangeError(`${fn}: no entry matches the value`);
  return found;
}

/** Read a vector or a matrix. */
function table(fn: string, a: unknown): FlatNdArray<unknown> {
  const flat = toFlatNd(fn, a);
  if (flat.shape.length < 1 || flat.shape.length > 2) {
    throw new RangeError(`${fn}: expected a vector or a matrix, got ${flat.shape.length} axes`);
  }
  return flat;
}

/**
 * Entries of `b` at the positions where `a` holds a value (Mathcad `lookup`).
 *
 * @param z - The value, a number or a string, or `[low, high]` with the modifier `'range'`.
 * @param a - Vector or matrix to search.
 * @param b - Vector or matrix with the shape of `a`.
 * @param options - `{ modifier, tol }`.
 * @returns All matches in row-major order.
 * @throws RangeError when nothing matches, or the shapes differ.
 * @example lookup(3, [1, 2, 3], ['a', 'b', 'c']) // ['c']
 */
export function lookup(
  z: LookupKey,
  a: ArrayOpsInput,
  b: ArrayOpsInput,
  options?: LookupOptions
): unknown[] {
  const from = table('lookup', a);
  const to = table('lookup', b);
  if (to.shape.length !== from.shape.length || to.shape.some((n, d) => n !== from.shape[d])) {
    throw new RangeError('lookup: both tables must have the same shape');
  }
  return findEntries('lookup', z, from.data, options).map((i) => to.data[i]);
}

/** Validate a row or column number. */
function line(fn: string, name: string, index: unknown, length: number): number {
  if (typeof index !== 'number') throw new TypeError(`${fn}: ${name} must be an integer`);
  if (!Number.isInteger(index) || index < 0 || index >= length) {
    throw new RangeError(`${fn}: ${name} ${index} is outside [0, ${length - 1}]`);
  }
  return index;
}

function matrixTable(fn: string, a: unknown): { rows: number; columns: number; data: unknown[] } {
  const { shape, data } = table(fn, a);
  if (shape.length !== 2) throw new RangeError(`${fn}: expected a matrix`);
  return { rows: shape[0], columns: shape[1], data };
}

/**
 * Search the first column of a matrix and return the entries of another column in the same rows
 * (Mathcad `vlookup`).
 *
 * @param column - 0-based column of the results.
 * @throws RangeError when nothing matches, or the column does not exist.
 * @example vlookup(2, [[1, 10], [2, 20], [2, 25]], 1) // [20, 25]
 */
export function vlookup(
  z: LookupKey,
  a: ArrayOpsInput,
  column: number,
  options?: LookupOptions
): unknown[] {
  const { rows, columns, data } = matrixTable('vlookup', a);
  const c = line('vlookup', 'column', column, columns);
  const keys = Array.from({ length: rows }, (_, i) => data[i * columns]);
  return findEntries('vlookup', z, keys, options).map((i) => data[i * columns + c]);
}

/**
 * Search the first row of a matrix and return the entries of another row in the same columns
 * (Mathcad `hlookup`).
 *
 * @param row - 0-based row of the results.
 * @throws RangeError when nothing matches, or the row does not exist.
 * @example hlookup('b', [['a', 'b'], [1, 2]], 1) // [2]
 */
export function hlookup(
  z: LookupKey,
  a: ArrayOpsInput,
  row: number,
  options?: LookupOptions
): unknown[] {
  const { rows, columns, data } = matrixTable('hlookup', a);
  const r = line('hlookup', 'row', row, rows);
  return findEntries('hlookup', z, data.slice(0, columns), options).map(
    (j) => data[r * columns + j]
  );
}

/**
 * Positions of a value in a vector or a matrix (Mathcad `match`).
 *
 * @returns 0-based indices for a vector, `[row, column]` pairs in row-major order for a matrix.
 * @throws RangeError when nothing matches.
 * @example match(5, [5, 1, 5]) // [0, 2]
 * @example match(2.9, [[1, 2], [3, 4]], { modifier: 'near' }) // [[1, 0]]
 */
export function match(
  z: LookupKey,
  a: ArrayOpsInput,
  options?: LookupOptions
): number[] | [row: number, column: number][] {
  const { shape, data } = table('match', a);
  const found = findEntries('match', z, data, options);
  if (shape.length === 1) return found;
  return found.map((i): [row: number, column: number] => [Math.floor(i / shape[1]), i % shape[1]]);
}
