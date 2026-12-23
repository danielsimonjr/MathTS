/**
 * Wolfram `EigenvalueDecomposition` and `OrderedSchurDecomposition` (#1704).
 *
 * @packageDocumentation
 */

import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { gaussJordanSolve, matMul, transpose } from '../common.js';
import type { LinalgMatrixInput } from '../decompositions-1703/cholesky-ext.js';
import {
  ordeig,
  ordqz,
  ordschur,
  type SchurEigenvalue,
} from '../decompositions-1703/schur-reorder.js';
import { eig } from '../eigen/eig.js';
import { matrixSchur } from '../eigen/schur.js';
import { qr } from '../qr/qr.js';
import { accurateSvd } from '../svd/svd-accurate.js';

/** The default deflation tolerance of `matrixSchur`, 1e-12, limits the backward error. */
const FULL_PRECISION = { tolerance: Number.EPSILON };

/** Result of {@link EigenvalueDecomposition}: `A = S · D · S⁻¹`. */
export interface EigenvalueDecompositionResult {
  /** The eigenvectors, as columns. `Complex` entries when the matrix has complex eigenvalues. */
  S: number[][] | Complex[][];
  /** The diagonal matrix of the eigenvalues, in the order of the columns of `S`. */
  D: number[][] | Complex[][];
}

function squareRows(fn: string, A: LinalgMatrixInput): number[][] {
  const rows = decompositionInputToNestedArray(A);
  for (const row of rows) {
    if (row.length !== rows.length) {
      throw notSquareError(`${fn}: matrix must be square (got ${rows.length}×${row.length})`);
    }
    for (const x of row) {
      if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
    }
  }
  return rows;
}

/**
 * Eigenvalue decomposition `A = S · D · S⁻¹` of a diagonalizable matrix (Wolfram
 * `EigenvalueDecomposition`). The columns of `S` are unit eigenvectors, and the eigenvalues are in
 * order of decreasing absolute value.
 *
 * @param A - A real square matrix.
 * @returns `{ S, D }`: numbers when every eigenvalue is real, else `Complex` entries.
 * @throws RangeError when the matrix is not square.
 * @throws NumericError when the matrix is defective: it has no basis of eigenvectors. Use
 *   `JordanDecomposition` for such a matrix.
 * @example
 * EigenvalueDecomposition([[2, 0], [0, 5]]).D // [[5, 0], [0, 2]]
 */
export function EigenvalueDecomposition(A: LinalgMatrixInput): EigenvalueDecompositionResult {
  const rows = squareRows('EigenvalueDecomposition', A);
  const n = rows.length;
  if (n === 0) return { S: [], D: [] };
  const { values, vectors, vectorsIm, repeatedEigenvalues } = eig(rows);
  const right = vectors.map((v) => v.slice());
  const rightIm = vectorsIm.map((v) => v.slice());
  for (const group of repeatedEigenvalues) {
    if (group.defective) {
      throw new NumericError({
        reason: 'singular',
        fn: 'EigenvalueDecomposition',
        message: `EigenvalueDecomposition: the matrix is not diagonalizable; the eigenvalue ${group.value.re}${group.value.im === 0 ? '' : ` + ${group.value.im}i`} has multiplicity ${group.algebraicMultiplicity} and ${group.independentEigenvectors} independent eigenvectors`,
      });
    }
    if (group.value.im !== 0) continue;
    // The null space of A - λI, from the smallest singular values, is an orthonormal basis.
    const { V } = accurateSvd(
      rows.map((row, i) => row.map((x, j) => (i === j ? x - group.value.re : x)))
    );
    group.indices.forEach((at, k) => {
      right[at] = V.map((row) => row[n - 1 - k]);
      rightIm[at] = new Array<number>(n).fill(0);
    });
  }
  const order = values
    .map((v, i) => ({ i, size: Math.hypot(v.re, v.im) }))
    .sort((a, b) => b.size - a.size || a.i - b.i)
    .map(({ i }) => i);
  const norm = order.map((k) => Math.hypot(...right[k], ...rightIm[k]));
  const entry = (i: number, c: number): { re: number; im: number } => ({
    re: right[order[c]][i] / norm[c],
    im: rightIm[order[c]][i] / norm[c],
  });
  const complex = values.some((v) => v.im !== 0);
  const grid = <T>(f: (i: number, j: number) => T): T[][] =>
    Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => f(i, j)));
  if (!complex) {
    return {
      S: grid((i, j) => entry(i, j).re),
      D: grid((i, j) => (i === j ? values[order[i]].re : 0)),
    };
  }
  return {
    S: grid((i, j) => new Complex(entry(i, j).re, entry(i, j).im)),
    D: grid((i, j) =>
      i === j ? new Complex(values[order[i]].re, values[order[i]].im) : new Complex(0, 0)
    ),
  };
}

/** Generalized real Schur form: `A = Q · S · Pᵀ` and `B = Q · T · Pᵀ`. */
interface GeneralizedSchurRows {
  /** Quasi upper triangular factor of `A`. */
  AA: number[][];
  /** Upper triangular factor of `B`. */
  BB: number[][];
  /** Orthogonal left factor. */
  Q: number[][];
  /** Orthogonal right factor. */
  Z: number[][];
}

/**
 * Generalized real Schur form of the pencil `(A, B)` with `B` invertible: `A = Q AA Zᵀ`,
 * `B = Q BB Zᵀ`. `Z` comes from the real Schur form of `B⁻¹A`, and `Q BB` is the QR
 * factorization of `B Z`.
 */
function generalizedSchurRows(A: number[][], B: number[][]): GeneralizedSchurRows {
  if (A.length === 0) return { AA: [], BB: [], Q: [], Z: [] };
  const quotient = gaussJordanSolve(B, A);
  if (quotient === null) {
    throw new NumericError({
      reason: 'singular',
      fn: 'generalized Schur',
      message: 'generalized Schur decomposition: the second matrix is singular',
    });
  }
  const Z = matrixSchur(quotient, FULL_PRECISION).Q.toArray();
  const factors = qr(matMul(B, Z));
  const Q = factors.Q.toArray();
  const BB = factors.R.toArray().map((row, i) => row.map((x, j) => (j < i ? 0 : x)));
  const AA = matMul(matMul(transpose(Q), A), Z);
  return { AA, BB, Q, Z };
}

/** The named orders of {@link OrderedSchurDecomposition}. */
export type SchurOrderName = 'DecreasingAbs' | 'IncreasingAbs' | 'DecreasingRe' | 'IncreasingRe';

/** An order: a name, or a test that selects the eigenvalues to put first. */
export type SchurOrder = SchurOrderName | ((eigenvalue: SchurEigenvalue) => boolean);

/** Result of {@link OrderedSchurDecomposition} for one matrix: `A = Q · T · Qᵀ`. */
export interface OrderedSchurResult {
  /** Orthogonal matrix. */
  Q: number[][];
  /** Quasi upper triangular matrix with the eigenvalues in the requested order. */
  T: number[][];
}

/** Result of {@link OrderedSchurDecomposition} for a pencil: `A = Q · S · Pᵀ`, `B = Q · T · Pᵀ`. */
export interface OrderedGeneralizedSchurResult {
  /** Orthogonal left factor. */
  Q: number[][];
  /** Quasi upper triangular factor of `A`. */
  S: number[][];
  /** Orthogonal right factor. */
  P: number[][];
  /** Upper triangular factor of `B`. */
  T: number[][];
}

const SCHUR_ORDER_KEYS: Record<SchurOrderName, (z: SchurEigenvalue) => number> = {
  DecreasingAbs: (z) => Math.hypot(z.re, z.im),
  IncreasingAbs: (z) => -Math.hypot(z.re, z.im),
  DecreasingRe: (z) => z.re,
  IncreasingRe: (z) => -z.re,
};

/** Cluster numbers for `ordschur`: a higher number moves to the front, and ties keep their order. */
function clusterNumbers(values: SchurEigenvalue[], order: unknown): number[] {
  if (typeof order === 'function') {
    const test = order as (z: SchurEigenvalue) => boolean;
    return values.map((z) => (test(z) ? 1 : 0));
  }
  if (typeof order !== 'string' || !Object.hasOwn(SCHUR_ORDER_KEYS, order)) {
    throw new RangeError(
      `OrderedSchurDecomposition: the order must be ${Object.keys(SCHUR_ORDER_KEYS).join(', ')} or a function, got ${String(order)}`
    );
  }
  const key = SCHUR_ORDER_KEYS[order as SchurOrderName];
  // The two eigenvalues of a 2 × 2 block are conjugate, but their computed keys can differ in the
  // last bit. The swaps read the first of the pair, so that is harmless.
  return values.map(key);
}

/**
 * Schur decomposition with the eigenvalues in a given order (Wolfram
 * `OrderedSchurDecomposition`): `A = Q · T · Qᵀ`, with `T` quasi upper triangular. A complex
 * conjugate pair stays together as a 2 × 2 block on the diagonal of `T`.
 *
 * With a pair `[A, B]` the result is the ordered generalized decomposition `A = Q · S · Pᵀ`,
 * `B = Q · T · Pᵀ`, for an invertible `B`; the order applies to the generalized eigenvalues.
 *
 * @param A - A real square matrix, or a pair `[A, B]` of real square matrices of the same order.
 * @param order - `'DecreasingAbs'` (the default), `'IncreasingAbs'`, `'DecreasingRe'`,
 *   `'IncreasingRe'`, or a test; the eigenvalues that pass the test come first.
 * @returns `{ Q, T }`, or `{ Q, S, P, T }` for a pair.
 * @throws RangeError when a matrix is not square, the orders differ, or the order name is unknown.
 * @example
 * OrderedSchurDecomposition([[1, 2], [0, 3]], 'DecreasingRe').T // diagonal 3, 1
 */
export function OrderedSchurDecomposition(
  A: readonly [number[][], number[][]],
  order?: SchurOrder
): OrderedGeneralizedSchurResult;
export function OrderedSchurDecomposition(
  A: LinalgMatrixInput,
  order?: SchurOrder
): OrderedSchurResult;
export function OrderedSchurDecomposition(
  A: LinalgMatrixInput | readonly [number[][], number[][]],
  order: SchurOrder = 'DecreasingAbs'
): OrderedSchurResult | OrderedGeneralizedSchurResult {
  const fn = 'OrderedSchurDecomposition';
  if (isMatrixPair(A)) {
    const a = squareRows(fn, A[0]);
    const b = squareRows(fn, A[1]);
    if (a.length !== b.length) {
      throw new RangeError(`${fn}: the two matrices must have the same order`);
    }
    if (a.length === 0) return { Q: [], S: [], P: [], T: [] };
    const { AA, BB, Q, Z } = generalizedSchurRows(a, b);
    // An entry of rounding size below the diagonal would join two blocks.
    cleanSubdiagonal(AA);
    const sorted = ordqz(AA, BB, Q, Z, clusterNumbers(ordeig(AA, BB), order));
    return { Q: sorted.Q, S: sorted.AA, P: sorted.Z, T: sorted.BB };
  }
  const rows = squareRows(fn, A as LinalgMatrixInput);
  if (rows.length === 0) return { Q: [], T: [] };
  const { Q, T } = matrixSchur(rows, FULL_PRECISION);
  const t = T.toArray();
  cleanSubdiagonal(t);
  const sorted = ordschur(Q.toArray(), t, clusterNumbers(ordeig(t), order));
  return { Q: sorted.U, T: sorted.T };
}

function isMatrixPair(A: unknown): A is readonly [number[][], number[][]] {
  return (
    Array.isArray(A) &&
    A.length === 2 &&
    A.every((M: unknown) => Array.isArray(M) && M.length > 0 && Array.isArray(M[0]))
  );
}

/** Zero the entries below the quasi triangular part: below the subdiagonal, and negligible ones on it. */
function cleanSubdiagonal(T: number[][]): void {
  let scale = 0;
  for (const row of T) for (const x of row) scale = Math.max(scale, Math.abs(x));
  const tol = T.length * 8 * Number.EPSILON * scale;
  for (let i = 1; i < T.length; i++) {
    for (let j = 0; j < i - 1; j++) T[i][j] = 0;
    if (Math.abs(T[i][i - 1]) <= tol) T[i][i - 1] = 0;
  }
}
