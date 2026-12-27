/**
 * MATLAB Symbolic Math Toolbox `cumsum` and `cumprod` (#1619 rows 8 and 9).
 *
 * @packageDocumentation
 */
import { isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { isDenseMatrix } from '@danielsimonjr/mathts-matrix';
import { isSymMatrixValue, isSymValue } from '../../../../functions/src/shared/sym-brand.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import { exAdd, exMul, type Ex } from '../calculus-kernel/ex.js';
import { SymbolicMatrix } from '../symbolic-matrix/symbolic-matrix.js';
import { SymExpr, type SymInput } from './sym-core.js';

/** The direction of a cumulative operation. */
export type CumulativeDirection = 'forward' | 'reverse';

/** An array for {@link symCumsum}: a vector, nested rows, a dense matrix or a symbolic matrix. */
export type CumulativeInput =
  SymbolicMatrix | Float64Array | readonly SymInput[] | readonly (readonly SymInput[])[];

/** The result: numbers for numeric input, otherwise {@link SymExpr} entries. */
export type CumulativeResult = number[] | number[][] | SymExpr[] | SymExpr[][] | SymbolicMatrix;

/**
 * Cumulative sums of an array with symbolic elements (MATLAB `cumsum` for `sym`).
 *
 * @param a - Vector or matrix of numbers, expression strings and `SymExpr`
 * @param dim - 1 for sums down the columns, 2 for sums along the rows; the default is the first
 *   dimension with more than one element
 * @param direction - `'forward'` (default) or `'reverse'`
 * @returns The array of partial sums: numbers when every element is a number
 *
 * @example
 * symCumsum(['x', 'x', 1]).map(String) // ['x', '2 * x', '2 * x + 1']
 */
export function symCumsum(
  a: CumulativeInput,
  dim?: 1 | 2,
  direction: CumulativeDirection = 'forward'
): CumulativeResult {
  return cumulative(a, dim, direction, 'symCumsum', (p, q) => p + q, exAdd);
}

/**
 * Cumulative products of an array with symbolic elements (MATLAB `cumprod` for `sym`).
 *
 * @param a - Vector or matrix of numbers, expression strings and `SymExpr`
 * @param dim - 1 for products down the columns, 2 for products along the rows; the default is the
 *   first dimension with more than one element
 * @param direction - `'forward'` (default) or `'reverse'`
 * @returns The array of partial products: numbers when every element is a number
 *
 * @example
 * symCumprod(['x', 'y', 2]).map(String) // ['x', 'x * y', '2 * x * y']
 */
export function symCumprod(
  a: CumulativeInput,
  dim?: 1 | 2,
  direction: CumulativeDirection = 'forward'
): CumulativeResult {
  return cumulative(a, dim, direction, 'symCumprod', (p, q) => p * q, exMul);
}

function cumulative(
  a: CumulativeInput,
  dim: 1 | 2 | undefined,
  direction: CumulativeDirection,
  caller: string,
  numeric: (p: number, q: number) => number,
  symbolic: (p: Ex, q: Ex) => Ex
): CumulativeResult {
  if (direction !== 'forward' && direction !== 'reverse') {
    throw new RangeError(`${caller}: direction must be 'forward' or 'reverse'`);
  }
  if (dim !== undefined && dim !== 1 && dim !== 2) {
    throw new RangeError(`${caller}: dim must be 1 or 2`);
  }
  const { rows, vector } = readRows(a, caller);
  const width = rows[0]?.length ?? 0;
  if (rows.some((r) => r.length !== width)) {
    throw new RangeError(`${caller}: the rows have different lengths`);
  }
  if (vector && dim === 2) throw new RangeError(`${caller}: a vector has one dimension`);
  const down = !vector && (dim ?? (rows.length > 1 ? 1 : 2)) === 1;
  const run = <T>(table: readonly (readonly T[])[], op: (p: T, q: T) => T): T[][] => {
    const lines = (down ? transpose(table, width) : table).map((line) => {
      const l = direction === 'reverse' ? [...line].reverse() : [...line];
      for (let i = 1; i < l.length; i++) l[i] = op(l[i - 1], l[i]);
      return direction === 'reverse' ? l.reverse() : l;
    });
    return down ? transpose(lines, rows.length) : lines;
  };
  if (rows.every((r) => r.every((v) => typeof v === 'number'))) {
    const out = run(rows as number[][], numeric);
    return vector ? (out[0] ?? []) : out;
  }
  const out = run(
    rows.map((r) => r.map((v) => exParse(v, caller))),
    symbolic
  ).map((r) => r.map(exText));
  if (isSymMatrixValue(a)) return new SymbolicMatrix(out);
  const wrapped = out.map((r) => r.map((t) => new SymExpr(t)));
  return vector ? (wrapped[0] ?? []) : wrapped;
}

function transpose<T>(m: readonly (readonly T[])[], width: number): T[][] {
  return Array.from({ length: width }, (_, j) => m.map((r) => r[j]));
}

/** The rows of the input; a vector is one row. */
function readRows(a: unknown, caller: string): { rows: SymInput[][]; vector: boolean } {
  const fail = (): TypeError =>
    new TypeError(`${caller}: expected a vector or matrix of numbers and expressions`);
  if (isSymMatrixValue(a) || isDenseMatrix(a)) {
    return { rows: a.toArray() as SymInput[][], vector: false };
  }
  if (a instanceof Float64Array) return { rows: [Array.from(a)], vector: true };
  if (!Array.isArray(a)) throw fail();
  const nested = a.length > 0 && a.every((r) => Array.isArray(r) || r instanceof Float64Array);
  const rows = nested ? a.map((r) => Array.from(r as ArrayLike<unknown>)) : [Array.from(a)];
  const scalar = (v: unknown): v is SymInput =>
    typeof v === 'number' ||
    typeof v === 'string' ||
    typeof v === 'bigint' ||
    isSymValue(v) ||
    isFraction(v) ||
    isBigNumber(v);
  return {
    rows: rows.map((r) =>
      r.map((v) => {
        if (!scalar(v)) throw fail();
        return v;
      })
    ),
    vector: !nested,
  };
}
