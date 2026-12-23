/**
 * Normal forms of an integer matrix (#1704): Wolfram `HermiteReduce`, `HermiteDecomposition`,
 * `SmithReduce` and `SmithDecomposition`. All arithmetic is exact, with bigints.
 *
 * @packageDocumentation
 */

import { hermiteForm, INTEGER_RING, smithForm } from './euclidean-forms.js';

/** An integer matrix: rows of integers, as numbers or bigints. */
export type IntegerMatrixInput = ReadonlyArray<readonly (number | bigint)[]>;

/** Result of {@link HermiteDecomposition}: `U · A = R`. */
export interface HermiteDecompositionResult {
  /** Unimodular integer matrix (determinant 1 or -1). */
  U: bigint[][];
  /** Hermite normal form of the input. */
  R: bigint[][];
}

/** Result of {@link SmithDecomposition}: `U · A · V = S`. */
export interface SmithDecompositionResult {
  /** Unimodular integer row transformation. */
  U: bigint[][];
  /** Smith normal form of the input. */
  S: bigint[][];
  /** Unimodular integer column transformation. */
  V: bigint[][];
}

/** Read an integer matrix as rows of bigints. */
export function readIntegerMatrix(fn: string, A: unknown): bigint[][] {
  if (!Array.isArray(A)) throw new TypeError(`${fn}: expected a matrix as an array of rows`);
  let columns = -1;
  return A.map((row: unknown): bigint[] => {
    if (!Array.isArray(row)) throw new TypeError(`${fn}: expected a matrix as an array of rows`);
    if (columns < 0) columns = row.length;
    if (row.length !== columns) {
      throw new RangeError(`${fn}: matrix rows must have equal length`);
    }
    return row.map((x: unknown): bigint => {
      if (typeof x === 'bigint') return x;
      if (typeof x !== 'number') {
        throw new TypeError(`${fn}: matrix entries must be integers, got ${typeof x}`);
      }
      if (!Number.isSafeInteger(x)) {
        throw new RangeError(`${fn}: matrix entries must be integers, got ${x}`);
      }
      return BigInt(x);
    });
  });
}

/**
 * Hermite normal form of an integer matrix (Wolfram `HermiteReduce`): row echelon form with
 * positive pivots, and each entry above a pivot `p` in `[0, p)`. Unimodular row operations give
 * it, and it is unique.
 *
 * @param A - Integer matrix, `m × n`.
 * @returns The `m × n` normal form, as bigints.
 * @throws TypeError or RangeError when an entry is not an integer.
 * @example
 * HermiteReduce([[2, 4, 4], [-6, 6, 12]]) // [[2n, 4n, 4n], [0n, 18n, 24n]]
 */
export function HermiteReduce(A: IntegerMatrixInput): bigint[][] {
  return hermiteForm(INTEGER_RING, readIntegerMatrix('HermiteReduce', A)).H;
}

/**
 * Hermite normal form of an integer matrix, with its transformation (Wolfram
 * `HermiteDecomposition`).
 *
 * @param A - Integer matrix, `m × n`.
 * @returns `{ U, R }` with `U` unimodular and `U · A = R`.
 */
export function HermiteDecomposition(A: IntegerMatrixInput): HermiteDecompositionResult {
  const { U, H } = hermiteForm(INTEGER_RING, readIntegerMatrix('HermiteDecomposition', A));
  return { U, R: H };
}

/**
 * Smith normal form of an integer matrix (Wolfram `SmithReduce`): diagonal, not negative, and
 * each diagonal entry divides the next.
 *
 * @param A - Integer matrix, `m × n`.
 * @returns The `m × n` diagonal normal form, as bigints.
 * @example
 * SmithReduce([[2, 4, 4], [-6, 6, 12], [10, -4, -16]]) // diagonal 2n, 6n, 12n
 */
export function SmithReduce(A: IntegerMatrixInput): bigint[][] {
  return smithForm(INTEGER_RING, readIntegerMatrix('SmithReduce', A)).S;
}

/**
 * Smith normal form of an integer matrix, with its transformations (Wolfram
 * `SmithDecomposition`).
 *
 * @param A - Integer matrix, `m × n`.
 * @returns `{ U, S, V }` with `U` and `V` unimodular and `U · A · V = S`.
 */
export function SmithDecomposition(A: IntegerMatrixInput): SmithDecompositionResult {
  const { U, S, V } = smithForm(INTEGER_RING, readIntegerMatrix('SmithDecomposition', A));
  return { U, S, V };
}
