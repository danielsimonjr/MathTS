/**
 * Rank-revealing decompositions (#1704): Wolfram `RankDecomposition`, `RangeSpace` and
 * `DrazinInverse`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import type { Fraction } from '@danielsimonjr/mathts-core';
import { accurateSvd } from '../svd/svd-accurate.js';
import { assertMatrixTolerance } from '../special-matrices/matrix-input.js';
import {
  COMPLEX_FIELD,
  fieldInverse,
  fieldMultiply,
  largestEntry,
  RATIONAL_FIELD,
  readFieldMatrix,
  readSquareFieldMatrix,
  reducedEchelon,
  writeComplex,
  writeRational,
  type ComplexFieldValue,
  type ExactMatrixEntry,
  type ExactMatrixInput,
  type FieldMatrix,
  type ScalarField,
} from './scalar-field.js';

/** Options of the rank-revealing decompositions. */
export interface RankToleranceOptions {
  /**
   * Relative tolerance (Wolfram `Tolerance`): a pivot or singular value of a floating-point
   * matrix counts as zero when it is at most `tolerance` times the largest one. The default
   * is `max(m, n) * 2^-52`. An exact matrix has no rounding, so a tolerance does not apply to it.
   */
  tolerance?: number;
}

/** Result of {@link RankDecomposition}: `A = C · F`. */
export interface RankDecompositionResult<T extends ExactMatrixEntry = number> {
  /** `m × r` matrix of full column rank: the pivot columns of `A`. */
  C: T[][];
  /** `r × n` matrix of full row rank: the nonzero rows of the reduced echelon form of `A`. */
  F: T[][];
  /** The rank. */
  rank: number;
}

/** Read `tolerance`, relative to the largest entry or singular value. */
export function relativeTolerance(
  fn: string,
  options: RankToleranceOptions | undefined,
  rows: number,
  cols: number
): number {
  return assertMatrixTolerance(fn, options?.tolerance, Math.max(rows, cols, 1) * Number.EPSILON);
}

function rankFactors<T>(
  F: ScalarField<T>,
  A: T[][],
  cols: number,
  tol: number
): { C: T[][]; R: T[][]; rank: number } {
  const { R, pivots } = reducedEchelon(F, A, cols, tol);
  return {
    C: A.map((row) => pivots.map((c) => row[c])),
    R: R.slice(0, pivots.length),
    rank: pivots.length,
  };
}

function floatThreshold(M: FieldMatrix & { exact: false }, relative: number): number {
  return relative * largestEntry(COMPLEX_FIELD, M.data);
}

/**
 * Full-rank factorization `A = C · F` (Wolfram `RankDecomposition`), where `C` is `m × r` with
 * full column rank, `F` is `r × n` with full row rank, and `r` is the rank of `A`.
 *
 * `C` holds the pivot columns of `A`; `F` holds the nonzero rows of its reduced row echelon form.
 * Integer, bigint and `Fraction` matrices are computed exactly.
 *
 * @param A - An `m × n` matrix, real or complex.
 * @param options - `{ tolerance }` for a floating-point matrix.
 * @returns `{ C, F, rank }`.
 * @example
 * RankDecomposition([[1, 2], [2, 4]]) // { C: [[1], [2]], F: [[1, 2]], rank: 1 }
 */
export function RankDecomposition(
  A: readonly (readonly number[])[],
  options?: RankToleranceOptions
): RankDecompositionResult;
export function RankDecomposition(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): RankDecompositionResult<ExactMatrixEntry>;
export function RankDecomposition(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): RankDecompositionResult<ExactMatrixEntry> {
  const M = readFieldMatrix('RankDecomposition', A);
  const relative = relativeTolerance('RankDecomposition', options, M.rows, M.cols);
  if (M.exact) {
    const { C, R, rank } = rankFactors(RATIONAL_FIELD, M.data, M.cols, 0);
    return { C: writeRational(C, M.numeric), F: writeRational(R, M.numeric), rank };
  }
  const { C, R, rank } = rankFactors(COMPLEX_FIELD, M.data, M.cols, floatThreshold(M, relative));
  return { C: writeComplex(C, M.complex), F: writeComplex(R, M.complex), rank };
}

/**
 * A basis of the column space of a matrix (Wolfram `RangeSpace`), as a list of vectors.
 *
 * An exact matrix gives its pivot columns, which are a basis of independent columns of `A`. A
 * floating-point matrix gives an orthonormal basis: the left singular vectors of the singular
 * values above the tolerance.
 *
 * @param A - An `m × n` matrix, real or complex.
 * @param options - `{ tolerance }` for a floating-point matrix.
 * @returns `r` vectors of length `m`, where `r` is the rank.
 * @example
 * RangeSpace([[1, 2], [2, 4]]) // [[1, 2]]
 */
export function RangeSpace(
  A: readonly (readonly number[])[],
  options?: RankToleranceOptions
): number[][];
export function RangeSpace(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): ExactMatrixEntry[][];
export function RangeSpace(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): ExactMatrixEntry[][] {
  const M = readFieldMatrix('RangeSpace', A);
  const relative = relativeTolerance('RangeSpace', options, M.rows, M.cols);
  if (M.rows === 0 || M.cols === 0) return [];
  if (M.exact) {
    const { pivots } = reducedEchelon(RATIONAL_FIELD, M.data, M.cols, 0);
    return writeRational(
      pivots.map((c) => M.data.map((row) => row[c])),
      M.numeric
    );
  }
  if (!M.complex) {
    const { U, S } = accurateSvd(M.data.map((row) => row.map((z) => z.re)));
    const basis: number[][] = [];
    for (let k = 0; k < S.length; k++) {
      if (S[k] > relative * S[0]) basis.push(U.map((row) => row[k]));
    }
    return basis;
  }
  // The real form [[Re, -Im], [Im, Re]] has every singular value twice, so its left singular
  // vectors span the realification. Orthonormalize the pivot columns of A instead.
  const { pivots } = reducedEchelon(COMPLEX_FIELD, M.data, M.cols, floatThreshold(M, relative));
  return orthonormalColumns(pivots.map((c) => M.data.map((row) => row[c]))).map((v) =>
    v.map((z) => new Complex(z.re, z.im))
  );
}

/** Gram-Schmidt with a second pass, for independent complex vectors. */
function orthonormalColumns(vectors: ComplexFieldValue[][]): ComplexFieldValue[][] {
  const F = COMPLEX_FIELD;
  const basis: ComplexFieldValue[][] = [];
  for (const v of vectors) {
    let w = v;
    for (let pass = 0; pass < 2; pass++) {
      for (const q of basis) {
        let dot = F.zero;
        for (let i = 0; i < w.length; i++) dot = F.add(dot, F.mul(F.conj(q[i]), w[i]));
        w = w.map((x, i) => F.sub(x, F.mul(dot, q[i])));
      }
    }
    const norm = Math.hypot(...w.map((z) => Math.hypot(z.re, z.im)));
    basis.push(w.map((z) => ({ re: z.re / norm, im: z.im / norm })));
  }
  return basis;
}

/**
 * Cline's algorithm: factor `A = B1 G1`, `G1 B1 = B2 G2`, ... until `Gk Bk` is invertible or
 * zero. Then the Drazin inverse is `B1 ... Bk (Gk Bk)^-(k+1) Gk ... G1`.
 */
function drazin<T>(F: ScalarField<T>, A: T[][], relative: number): T[][] {
  const n = A.length;
  const zero = Array.from({ length: n }, () => new Array<T>(n).fill(F.zero));
  // The scale of A, not of the factors: a nilpotent part leaves products of rounding size.
  const tol = relative * largestEntry(F, A);
  let left: T[][] | null = null;
  let right: T[][] | null = null;
  let core = A;
  for (let k = 0; k <= n; k++) {
    const size = core.length;
    if (size === 0) return zero;
    const { C, R, rank } = rankFactors(F, core, size, tol);
    if (rank === 0) return zero;
    if (rank === size) {
      const inverse = fieldInverse(F, core, 0);
      if (inverse === null) return zero;
      if (left === null || right === null) return inverse;
      let power = inverse;
      for (let i = 0; i < k; i++) power = fieldMultiply(F, power, inverse);
      return fieldMultiply(F, fieldMultiply(F, left, power), right);
    }
    left = left === null ? C : fieldMultiply(F, left, C);
    right = right === null ? R : fieldMultiply(F, R, right);
    core = fieldMultiply(F, R, C);
  }
  return zero;
}

/**
 * The Drazin inverse of a square matrix (Wolfram `DrazinInverse`): the unique `D` with
 * `A·D = D·A`, `D·A·D = D` and `A^(k+1)·D = A^k`, where `k` is the index of `A`.
 *
 * It is the inverse of an invertible matrix and zero for a nilpotent one. Integer, bigint and
 * `Fraction` matrices are computed exactly; a matrix of integer numbers gives rounded numbers.
 *
 * @param A - A square matrix, real or complex.
 * @param options - `{ tolerance }` for the rank decisions of a floating-point matrix.
 * @returns The Drazin inverse, `n × n`.
 * @throws RangeError when the matrix is not square.
 * @example
 * DrazinInverse([[2, 1, 0], [0, 0, 1], [0, 0, 0]]) // [[0.5, 0.25, 0.125], [0, 0, 0], [0, 0, 0]]
 */
export function DrazinInverse(
  A: readonly (readonly number[])[],
  options?: RankToleranceOptions
): number[][];
export function DrazinInverse(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): ExactMatrixEntry[][];
export function DrazinInverse(
  A: ExactMatrixInput,
  options?: RankToleranceOptions
): ExactMatrixEntry[][] {
  const M = readSquareFieldMatrix('DrazinInverse', A);
  const relative = relativeTolerance('DrazinInverse', options, M.rows, M.cols);
  if (M.exact) {
    const D: Fraction[][] = drazin(RATIONAL_FIELD, M.data, 0);
    return writeRational(D, M.numeric);
  }
  return writeComplex(drazin(COMPLEX_FIELD, M.data, relative), M.complex);
}
