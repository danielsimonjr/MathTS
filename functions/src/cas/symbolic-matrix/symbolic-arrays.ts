/**
 * Symbolic forms of the MATLAB array functions: `transpose`, `tril`, `triu`, `reshape`, `vertcat`,
 * `sort` and `nthroot`. The numeric functions keep their names.
 *
 * @packageDocumentation
 */

import { type Sx, sxFreeSymbols, sxNum, sxPow, sxRational } from '../exact-expression/sx.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { evaluateSx, printSx } from '../exact-expression/sx-text.js';
import type { SymInput } from '../symbolic-toolbox/sym-core.js';
import {
  isEntryList,
  readEntry,
  readExactRows,
  realRootSx,
  type SymArrayInput,
  writeRows,
} from './exact-rows.js';
import type { SymEntryInput, SymMatrixInput } from './symbolic-matrix.js';

/**
 * The transpose of a symbolic matrix, without conjugation (MATLAB `transpose(sym)`, `A.'`).
 *
 * @example
 * symTranspose([['a', 'b'], ['c', 'd']]) // => [['a', 'c'], ['b', 'd']]
 */
export function symTranspose(A: SymArrayInput): string[][] {
  const rows = readExactRows(A, 'symTranspose');
  return writeRows((rows[0] ?? []).map((_, j) => rows.map((row) => row[j])));
}

function triangle(A: SymMatrixInput, k: number, caller: string, lower: boolean): string[][] {
  if (!Number.isInteger(k)) throw new TypeError(`${caller}: the diagonal must be an integer`);
  return readExactRows(A, caller).map((row, i) =>
    row.map((v, j) => ((lower ? j - i <= k : j - i >= k) ? printSx(v) : '0'))
  );
}

/**
 * The entries of a symbolic matrix on and below a diagonal; the other entries become `'0'` (MATLAB
 * `tril(sym)`).
 *
 * @param A - The matrix
 * @param k - The diagonal: 0 for the main diagonal, positive above it
 *
 * @example
 * symTril([['a', 'b'], ['c', 'd']]) // => [['a', '0'], ['c', 'd']]
 */
export const symTril = (A: SymMatrixInput, k = 0): string[][] => triangle(A, k, 'symTril', true);

/**
 * The entries of a symbolic matrix on and above a diagonal; the other entries become `'0'` (MATLAB
 * `triu(sym)`).
 *
 * @param A - The matrix
 * @param k - The diagonal: 0 for the main diagonal, positive above it
 *
 * @example
 * symTriu([['a', 'b'], ['c', 'd']], 1) // => [['0', 'b'], ['0', '0']]
 */
export const symTriu = (A: SymMatrixInput, k = 0): string[][] => triangle(A, k, 'symTriu', false);

/**
 * A symbolic matrix with the same entries in another shape (MATLAB `reshape(sym, m, n)`). The
 * entries are read and written column by column, as in MATLAB; the numeric `reshape` goes row by row.
 *
 * @param A - Matrix or list of entries
 * @param m - Number of rows, or null to find it from the other size
 * @param n - Number of columns, or null
 *
 * @example
 * symReshape([['a', 'b'], ['c', 'd']], 1, 4) // => [['a', 'c', 'b', 'd']]
 */
export function symReshape(A: SymArrayInput, m: number | null, n: number | null): string[][] {
  const caller = 'symReshape';
  const rows = readExactRows(A, caller);
  const flat = (rows[0] ?? []).flatMap((_, j) => rows.map((row) => row[j]));
  for (const size of [m, n]) {
    if (size !== null && (!Number.isInteger(size) || size < 0)) {
      throw new RangeError(`${caller}: a size must be a nonnegative integer or null`);
    }
  }
  if (m === null && n === null) throw new RangeError(`${caller}: only one size can be null`);
  const height = m ?? flat.length / (n || 1);
  const width = n ?? flat.length / (m || 1);
  if (!Number.isInteger(height) || !Number.isInteger(width) || height * width !== flat.length) {
    throw new RangeError(
      `${caller}: ${flat.length} entries do not fit a ${m ?? '?'}x${n ?? '?'} matrix`
    );
  }
  return Array.from({ length: height }, (_, i) =>
    Array.from({ length: width }, (__, j) => printSx(flat[i + j * height]))
  );
}

/**
 * Stack symbolic matrices on top of each other (MATLAB `vertcat(sym, ...)`). A list of entries is one
 * row, and an empty matrix is skipped.
 *
 * @throws RangeError when the numbers of columns differ
 *
 * @example
 * symVertcat(['a', 'b'], [['c', 'd'], ['e', 'f']]) // => [['a', 'b'], ['c', 'd'], ['e', 'f']]
 */
export function symVertcat(...matrices: SymArrayInput[]): string[][] {
  const all = matrices
    .map((A) => readExactRows(A, 'symVertcat'))
    .filter((A) => A.length > 0 && A[0].length > 0);
  if (all.some((A) => A[0].length !== all[0][0].length)) {
    throw new RangeError('symVertcat: the matrices do not have the same number of columns');
  }
  return writeRows(all.flat());
}

/** Options of {@link symSort}. */
export interface SymSortOptions {
  /** `'ascend'` (default) or `'descend'`. */
  direction?: 'ascend' | 'descend';
  /** 1 sorts each column of a matrix (default), 2 sorts each row. */
  dim?: 1 | 2;
}

/** Sorted entries and where they were. */
export interface SymSortResult<T> {
  /** The entries in order. */
  values: T;
  /** The 0-based position of each entry in the input. */
  index: T extends string[] ? number[] : number[][];
}

/** Numbers by value (complex numbers by size, then angle) before expressions by text. */
function compareEntries(a: Sx, b: Sx): number {
  const [free, other] = [a, b].map((e) => sxFreeSymbols(e).size > 0);
  if (free !== other) return free ? 1 : -1;
  if (free) {
    const [s, t] = [printSx(a), printSx(b)];
    return s < t ? -1 : s > t ? 1 : 0;
  }
  const [p, q] = [sxRational(a), sxRational(b)];
  if (p !== null && q !== null) {
    const d = p.num * q.den - q.num * p.den;
    return d < 0n ? -1 : d > 0n ? 1 : 0;
  }
  const [u, v] = [evaluateSx(a), evaluateSx(b)];
  if (u.im === 0 && v.im === 0) return u.re - v.re;
  return (
    Math.hypot(u.re, u.im) - Math.hypot(v.re, v.im) ||
    Math.atan2(u.im, u.re) - Math.atan2(v.im, v.re)
  );
}

function sortEntries(v: readonly Sx[], down: boolean): { values: string[]; index: number[] } {
  const index = v.map((_, i) => i);
  index.sort((i, j) => {
    const c = compareEntries(v[i], v[j]);
    // Numbers stay before expressions, and equal entries keep their order, in both directions.
    const mixed = sxFreeSymbols(v[i]).size > 0 !== sxFreeSymbols(v[j]).size > 0;
    return (down && !mixed ? -c : c) || i - j;
  });
  return { values: index.map((i) => printSx(v[i])), index };
}

/**
 * Sort symbolic entries (MATLAB `sort(sym)`): exact numbers by value, then expressions by text.
 *
 * @param A - List of entries, or a matrix, whose columns are sorted
 * @param options - `direction` and `dim`
 * @returns The sorted entries and their 0-based positions in the input
 *
 * @example
 * symSort([7, 'c', '1/2', 'sqrt(2)', 'a']).values // => ['1/2', 'sqrt(2)', '7', 'a', 'c']
 */
export function symSort(
  A: readonly SymEntryInput[],
  options?: SymSortOptions
): SymSortResult<string[]>;
export function symSort(A: SymMatrixInput, options?: SymSortOptions): SymSortResult<string[][]>;
export function symSort(
  A: SymArrayInput,
  options: SymSortOptions = {}
): SymSortResult<string[]> | SymSortResult<string[][]> {
  const { direction = 'ascend', dim = 1 } = options;
  if (direction !== 'ascend' && direction !== 'descend') {
    throw new RangeError("symSort: direction must be 'ascend' or 'descend'");
  }
  if (dim !== 1 && dim !== 2) throw new RangeError('symSort: dim must be 1 or 2');
  const down = direction === 'descend';
  const rows = readExactRows(A, 'symSort');
  if (isEntryList(A)) return sortEntries(rows[0] ?? [], down);
  if (dim === 2) {
    const out = rows.map((row) => sortEntries(row, down));
    return { values: out.map((r) => r.values), index: out.map((r) => r.index) };
  }
  const cols = (rows[0] ?? []).map((_, j) =>
    sortEntries(
      rows.map((row) => row[j]),
      down
    )
  );
  return {
    values: rows.map((_, i) => cols.map((c) => c.values[i])),
    index: rows.map((_, i) => cols.map((c) => c.index[i])),
  };
}

/**
 * The real root of order `n` of an exact number or expression, or of each entry of a matrix (MATLAB
 * `nthroot(sym, n)`). Symbols stand for real numbers.
 *
 * @param x - Number, expression, list of entries, or matrix
 * @param n - The order, a nonzero integer
 * @throws RangeError for a root of even order of a negative number
 *
 * @example
 * symNthroot(-8, 3)       // => '-2'
 * symNthroot('54', 3)     // => '3*2^(1/3)'
 * symNthroot('x^3', 3)    // => 'x'
 * symNthroot('4*x^2', 2)  // => '2*abs(x)'
 */
export function symNthroot(x: SymInput, n: number): string;
export function symNthroot(x: SymArrayInput, n: number): string[][];
export function symNthroot(x: SymInput | SymArrayInput, n: number): string | string[][] {
  if (!Number.isInteger(n) || n === 0) {
    throw new RangeError('symNthroot: the order must be a nonzero integer');
  }
  const one = (e: Sx): string => {
    const r = realRootSx(e, Math.abs(n));
    return printSx(sxSimplify(n < 0 ? sxPow(r, sxNum(-1)) : r));
  };
  if (Array.isArray(x) || (typeof x === 'object' && 'entries' in x)) {
    return readExactRows(x as SymArrayInput, 'symNthroot').map((row) => row.map(one));
  }
  return one(readEntry(x, 'symNthroot', 'x'));
}
