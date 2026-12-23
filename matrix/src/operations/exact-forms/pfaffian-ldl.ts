/**
 * Wolfram `PfaffianDet` and `LDLDecomposition` (#1704), exact for exact input.
 *
 * @packageDocumentation
 */

import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import {
  COMPLEX_FIELD,
  largestEntry,
  RATIONAL_FIELD,
  readSquareFieldMatrix,
  writeComplex,
  writeRational,
  type ExactMatrixEntry,
  type ExactMatrixInput,
  type ScalarField,
} from './scalar-field.js';

/** Result of {@link LDLDecomposition}: `A = L · D · Lᴴ`. */
export interface LDLDecompositionResult<T extends ExactMatrixEntry = number> {
  /** Unit lower triangular factor. */
  L: T[][];
  /** Diagonal factor, as a matrix. */
  D: T[][];
}

/** Whether `A[i][j]` is `sign * conj?(A[j][i])` within `tol`, for every pair. */
function hasSymmetry<T>(
  F: ScalarField<T>,
  A: T[][],
  negative: boolean,
  conjugate: boolean,
  tol: number
): boolean {
  for (let i = 0; i < A.length; i++) {
    for (let j = i; j < A.length; j++) {
      const other = conjugate ? F.conj(A[j][i]) : A[j][i];
      const difference = negative ? F.add(A[i][j], other) : F.sub(A[i][j], other);
      if (F.size(difference) > tol) return false;
    }
  }
  return true;
}

/** Pfaffian by the Parlett-Reid reduction: skew elimination with row and column pivoting. */
function pfaffian<T>(F: ScalarField<T>, input: T[][]): T {
  const n = input.length;
  if (n % 2 === 1) return F.zero;
  const A = input.map((row) => row.slice());
  let result = F.one;
  for (let k = 0; k + 1 < n; k += 2) {
    let best = k + 1;
    for (let i = k + 2; i < n; i++) if (F.size(A[k][i]) > F.size(A[k][best])) best = i;
    if (F.isZero(A[k][best])) return F.zero;
    if (best !== k + 1) {
      [A[k + 1], A[best]] = [A[best], A[k + 1]];
      for (const row of A) [row[k + 1], row[best]] = [row[best], row[k + 1]];
      result = F.sub(F.zero, result);
    }
    const p = A[k][k + 1];
    result = F.mul(result, p);
    // Schur complement of the 2 × 2 block [[0, p], [-p, 0]].
    for (let i = k + 2; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const correction = F.div(
          F.sub(F.mul(A[k + 1][i], A[k][j]), F.mul(A[k][i], A[k + 1][j])),
          p
        );
        A[i][j] = F.add(A[i][j], correction);
        A[j][i] = F.sub(F.zero, A[i][j]);
      }
    }
  }
  return result;
}

/**
 * The Pfaffian of an antisymmetric matrix (Wolfram `PfaffianDet`). Its square is the determinant;
 * it is 0 for a matrix of odd order and 1 for an empty matrix.
 *
 * @param A - An antisymmetric matrix (`Aᵀ = -A`), real or complex. An integer, bigint or
 *   `Fraction` matrix is computed exactly.
 * @returns The Pfaffian: a number, a `Fraction` for `Fraction` or bigint input, or a `Complex`.
 * @throws RangeError when the matrix is not square or not antisymmetric.
 * @example
 * PfaffianDet([[0, 3], [-3, 0]]) // 3
 */
export function PfaffianDet(A: readonly (readonly number[])[]): number;
export function PfaffianDet(A: ExactMatrixInput): ExactMatrixEntry;
export function PfaffianDet(A: ExactMatrixInput): ExactMatrixEntry {
  const M = readSquareFieldMatrix('PfaffianDet', A);
  if (M.exact) {
    if (!hasSymmetry(RATIONAL_FIELD, M.data, true, false, 0)) {
      throw new RangeError('PfaffianDet: the matrix must be antisymmetric');
    }
    const value = pfaffian(RATIONAL_FIELD, M.data);
    return M.numeric ? value.toNumber() : value;
  }
  const tol = 1e-12 * largestEntry(COMPLEX_FIELD, M.data);
  if (!hasSymmetry(COMPLEX_FIELD, M.data, true, false, tol)) {
    throw new RangeError('PfaffianDet: the matrix must be antisymmetric');
  }
  const value = pfaffian(COMPLEX_FIELD, M.data);
  return M.complex ? new Complex(value.re, value.im) : value.re;
}

function ldlFactors<T>(F: ScalarField<T>, A: T[][], tol: number): { L: T[][]; d: T[] } {
  const n = A.length;
  const L = A.map((_, i) => A.map((_, j) => (i === j ? F.one : F.zero)));
  const d = new Array<T>(n).fill(F.zero);
  for (let j = 0; j < n; j++) {
    let pivot = A[j][j];
    for (let k = 0; k < j; k++) {
      pivot = F.sub(pivot, F.mul(F.mul(L[j][k], F.conj(L[j][k])), d[k]));
    }
    const zeroPivot = F.size(pivot) <= tol;
    d[j] = zeroPivot ? F.zero : pivot;
    for (let i = j + 1; i < n; i++) {
      let x = A[i][j];
      for (let k = 0; k < j; k++) {
        x = F.sub(x, F.mul(F.mul(L[i][k], F.conj(L[j][k])), d[k]));
      }
      if (!zeroPivot) {
        L[i][j] = F.div(x, pivot);
      } else if (F.size(x) > tol) {
        throw new NumericError({
          reason: 'singular',
          fn: 'LDLDecomposition',
          message: `LDLDecomposition: the leading minor of order ${j + 1} is zero, so the matrix has no LDL factorization without pivoting`,
        });
      }
    }
  }
  return { L, d };
}

/**
 * LDL decomposition of a symmetric or Hermitian matrix (Wolfram `LDLDecomposition`):
 * `A = L · D · Lᴴ` with `L` unit lower triangular and `D` diagonal. There is no pivoting, so the
 * factors are unique when they exist and the leading minors are not zero.
 *
 * @param A - A symmetric (real) or Hermitian (complex) matrix; exact input gives exact factors.
 * @returns `{ L, D }`.
 * @throws RangeError when the matrix is not square, or not symmetric or Hermitian.
 * @throws NumericError when a zero pivot has a nonzero column below it.
 * @example
 * LDLDecomposition([[4, 2], [2, 3]]) // { L: [[1, 0], [0.5, 1]], D: [[4, 0], [0, 2]] }
 */
export function LDLDecomposition(A: readonly (readonly number[])[]): LDLDecompositionResult;
export function LDLDecomposition(A: ExactMatrixInput): LDLDecompositionResult<ExactMatrixEntry>;
export function LDLDecomposition(A: ExactMatrixInput): LDLDecompositionResult<ExactMatrixEntry> {
  const M = readSquareFieldMatrix('LDLDecomposition', A);
  const asymmetric = 'LDLDecomposition: the matrix must be symmetric or Hermitian';
  if (M.exact) {
    if (!hasSymmetry(RATIONAL_FIELD, M.data, false, true, 0)) throw new RangeError(asymmetric);
    const { L, d } = ldlFactors(RATIONAL_FIELD, M.data, 0);
    const D = d.map((x, i) => d.map((_, j) => (i === j ? x : RATIONAL_FIELD.zero)));
    return { L: writeRational(L, M.numeric), D: writeRational(D, M.numeric) };
  }
  const scale = largestEntry(COMPLEX_FIELD, M.data);
  if (!hasSymmetry(COMPLEX_FIELD, M.data, false, true, 1e-12 * scale)) {
    throw new RangeError(asymmetric);
  }
  const { L, d } = ldlFactors(COMPLEX_FIELD, M.data, M.rows * Number.EPSILON * scale);
  const D = d.map((x, i) => d.map((_, j) => (i === j ? x : COMPLEX_FIELD.zero)));
  return { L: writeComplex(L, M.complex), D: writeComplex(D, M.complex) };
}
