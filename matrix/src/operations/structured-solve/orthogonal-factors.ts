/**
 * Orthogonal factors and similarity scaling (#1704): SciPy `cossin`, `diagsvd`,
 * `orthogonal_procrustes`, `qr_multiply` and `matrix_balance`.
 *
 * @packageDocumentation
 */

import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { matMul, transpose } from '../common.js';
import type { LinalgMatrixInput } from '../decompositions-1703/cholesky-ext.js';
import { qrPivoted } from '../qr/qr-pivoted.js';
import { qr } from '../qr/qr.js';
import {
  parseMatrix,
  parseRealVector,
  requireNonNegInt,
  type ComplexOrRealMatrixInput,
} from '../special-matrices/matrix-input.js';
import { accurateSvd } from '../svd/svd-accurate.js';

/** Options of {@link cossin}. */
export interface CossinOptions {
  /** The number of rows of the upper left block, `0 < p < m`. */
  p?: number;
  /** The number of columns of the upper left block, `0 < q < m`. */
  q?: number;
  /** Return the four orthogonal blocks and the angles in place of the assembled matrices. */
  separate?: boolean;
  /** Put the minus sign of the sines in the lower left block in place of the upper right one. */
  swapSign?: boolean;
}

/** Result of {@link cossin}: `X = U · CS · Vh`. */
export interface CossinResult {
  /** Block diagonal orthogonal matrix, `diag(U1, U2)`. */
  U: number[][];
  /** The cosine-sine matrix. */
  CS: number[][];
  /** Block diagonal orthogonal matrix, `diag(V1ᵀ, V2ᵀ)`. */
  Vh: number[][];
}

/** Result of {@link cossin} with `separate: true`. */
export interface CossinSeparateResult {
  /** The left blocks: `p × p` and `(m - p) × (m - p)`. */
  U1: number[][];
  /** The lower left factor. */
  U2: number[][];
  /** The angles in ascending order, in `[0, π/2]`; there are `min(p, m - p, q, m - q)` of them. */
  theta: number[];
  /** The upper right factor, transposed: `q × q`. */
  V1h: number[][];
  /** The lower right factor, transposed: `(m - q) × (m - q)`. */
  V2h: number[][];
}

function finiteRows(fn: string, A: LinalgMatrixInput): number[][] {
  const rows = decompositionInputToNestedArray(A).map((row) => Array.from(row));
  for (const row of rows) {
    if (row.length !== rows[0].length) throw new RangeError(`${fn}: rows must have equal length`);
    for (const x of row) {
      if (!Number.isFinite(x)) throw new RangeError(`${fn}: matrix entries must be finite`);
    }
  }
  return rows;
}

function block(A: number[][], r0: number, r1: number, c0: number, c1: number): number[][] {
  return A.slice(r0, r1).map((row) => row.slice(c0, c1));
}

function columnsOf(A: number[][], order: readonly number[]): number[][] {
  return A.map((row) => order.map((j) => row[j]));
}

/** A square orthogonal matrix whose first columns give `A = Q R`, with a diagonal of `R` that is not negative. */
function signedQr(A: number[][]): { Q: number[][]; R: number[][] } {
  const factors = qr(A, { mode: 'complete' });
  const Q = factors.Q.toArray();
  const R = factors.R.toArray();
  for (let k = 0; k < Math.min(R.length, R[0].length); k++) {
    if (R[k][k] >= 0) continue;
    R[k] = R[k].map((x) => -x);
    for (const row of Q) row[k] = -row[k];
  }
  return { Q, R };
}

/** `M[:, columns] = M[:, columns] W` */
function multiplyColumns(M: number[][], columns: readonly number[], W: number[][]): void {
  for (const row of M) {
    const old = columns.map((c) => row[c]);
    columns.forEach((c, j) => {
      row[c] = old.reduce((s, x, i) => s + x * W[i][j], 0);
    });
  }
}

function assertBlocks(X: readonly number[][][]): void {
  const [x11, x12, x21, x22] = X;
  const p = x11.length;
  const q = x11[0]?.length ?? 0;
  if (X.some((x) => x.length === 0 || x[0].length === 0)) {
    throw new RangeError('cossin: every block must have at least one row and one column');
  }
  if (
    x12.length !== p ||
    x21[0].length !== q ||
    x22.length !== x21.length ||
    x22[0].length !== x12[0].length ||
    p + x21.length !== q + x12[0].length
  ) {
    throw new RangeError('cossin: the four blocks do not form a square matrix');
  }
}

/**
 * Cosine-sine decomposition of an orthogonal matrix (SciPy `cossin`): with the partition
 * `X = [[X11, X12], [X21, X22]]`, where `X11` is `p × q`, it gives `X = U · CS · Vh` with
 * `U = diag(U1, U2)`, `Vh = diag(V1ᵀ, V2ᵀ)` and
 *
 * ```text
 *      ┌ I  0  0 │ 0  0  0 ┐
 *      │ 0  C  0 │ 0 -S  0 │
 * CS = │ 0  0  0 │ 0  0 -I │
 *      ├─────────┼─────────┤
 *      │ 0  0  0 │ I  0  0 │
 *      │ 0  S  0 │ 0  C  0 │
 *      └ 0  0  I │ 0  0  0 ┘
 * ```
 *
 * where `C = diag(cos θ)` and `S = diag(sin θ)`.
 *
 * @param X - A real orthogonal `m × m` matrix with `options.p` and `options.q`, or the four blocks
 *   `[X11, X12, X21, X22]`.
 * @param options - `{ p, q, separate, swapSign }`. A missing `p` or `q` is 1 when the other is given.
 * @returns `{ U, CS, Vh }`, or `{ U1, U2, theta, V1h, V2h }` when `separate` is `true`.
 * @throws RangeError when the matrix is not orthogonal or the sizes do not fit.
 */
export function cossin(
  X: LinalgMatrixInput | readonly [number[][], number[][], number[][], number[][]],
  options: CossinOptions & { separate: true }
): CossinSeparateResult;
export function cossin(
  X: LinalgMatrixInput | readonly [number[][], number[][], number[][], number[][]],
  options?: CossinOptions & { separate?: false }
): CossinResult;
export function cossin(
  X: LinalgMatrixInput | readonly [number[][], number[][], number[][], number[][]],
  options: CossinOptions = {}
): CossinResult | CossinSeparateResult {
  const fn = 'cossin';
  let blocks: number[][][];
  if (options.p === undefined && options.q === undefined) {
    const parts: readonly unknown[] = Array.isArray(X) ? X : [];
    if (parts.length !== 4 || !parts.every(isRows)) {
      throw new TypeError(`${fn}: give p and q, or the four blocks [X11, X12, X21, X22]`);
    }
    blocks = parts.map((x) => finiteRows(fn, x));
  } else {
    const M = finiteRows(fn, X as LinalgMatrixInput);
    const m = M.length;
    if (m > 0 && M[0].length !== m) {
      throw notSquareError(`${fn}: matrix must be square (got ${m}×${M[0].length})`);
    }
    const p = requireNonNegInt(fn, 'p', options.p ?? 1);
    const q = requireNonNegInt(fn, 'q', options.q ?? 1);
    if (p <= 0 || p >= m) throw new RangeError(`${fn}: p must satisfy 0 < p < ${m}, got ${p}`);
    if (q <= 0 || q >= m) throw new RangeError(`${fn}: q must satisfy 0 < q < ${m}, got ${q}`);
    blocks = [
      block(M, 0, p, 0, q),
      block(M, 0, p, q, m),
      block(M, p, m, 0, q),
      block(M, p, m, q, m),
    ];
  }
  assertBlocks(blocks);
  const [x11, x12, x21, x22] = blocks;
  const p = x11.length;
  const q = x11[0].length;
  const m = p + x21.length;
  const full = [
    ...x11.map((row, i) => [...row, ...x12[i]]),
    ...x21.map((row, i) => [...row, ...x22[i]]),
  ];
  for (let i = 0; i < m; i++) {
    for (let j = i; j < m; j++) {
      let s = i === j ? -1 : 0;
      for (let k = 0; k < m; k++) s += full[i][k] * full[j][k];
      if (Math.abs(s) > 1e-10) throw new RangeError(`${fn}: the matrix must be orthogonal`);
    }
  }
  const { U1, U2, V1, V2, theta } = cosineSine(x11, x12, x21, x22, options.swapSign === true);
  if (options.separate) return { U1, U2, theta, V1h: transpose(V1), V2h: transpose(V2) };
  return {
    U: blockDiagonal(U1, U2),
    CS: cosineSineMatrix(p, q, m, theta, options.swapSign === true),
    Vh: blockDiagonal(transpose(V1), transpose(V2)),
  };
}

function isRows(x: unknown): x is number[][] {
  return Array.isArray(x) && x.length > 0 && Array.isArray(x[0]);
}

function blockDiagonal(A: number[][], B: number[][]): number[][] {
  const zerosA = new Array<number>(A.length).fill(0);
  const zerosB = new Array<number>(B.length).fill(0);
  return [...A.map((row) => [...row, ...zerosB]), ...B.map((row) => [...zerosA, ...row])];
}

/** Sizes of the identity blocks of the cosine-sine matrix. */
function blockSizes(p: number, q: number, m: number) {
  const r = Math.min(p, q, m - p, m - q);
  return {
    r,
    n11: Math.min(p, q) - r,
    n12: Math.min(p, m - q) - r,
    n21: Math.min(m - p, q) - r,
    n22: Math.min(m - p, m - q) - r,
  };
}

function cosineSineMatrix(
  p: number,
  q: number,
  m: number,
  theta: number[],
  swapSign: boolean
): number[][] {
  const { r, n11, n12, n21, n22 } = blockSizes(p, q, m);
  const M = Array.from({ length: m }, () => new Array<number>(m).fill(0));
  const sign = swapSign ? 1 : -1;
  for (let i = 0; i < n11; i++) M[i][i] = 1;
  for (let i = 0; i < n22; i++) M[p + i][q + i] = 1;
  for (let i = 0; i < n12; i++) M[n11 + r + i][q + n22 + r + i] = sign;
  for (let i = 0; i < n21; i++) M[p + n22 + r + i][n11 + r + i] = -sign;
  for (let i = 0; i < r; i++) {
    const c = Math.cos(theta[i]);
    const s = Math.sin(theta[i]);
    M[n11 + i][n11 + i] = c;
    M[p + n22 + i][q + n22 + i] = c;
    M[n11 + i][q + n22 + i] = sign * s;
    M[p + n22 + i][n11 + i] = -sign * s;
  }
  return M;
}

function cosineSine(
  x11: number[][],
  x12: number[][],
  x21: number[][],
  x22: number[][],
  swapSign: boolean
): { U1: number[][]; U2: number[][]; V1: number[][]; V2: number[][]; theta: number[] } {
  const p = x11.length;
  const q = x11[0].length;
  const m = p + x21.length;
  const { r, n11, n12, n21, n22 } = blockSizes(p, q, m);
  // X11 = U1 diag(1, c, 0) V1ᵀ, with the cosines in descending order.
  const first = accurateSvd(x11, true);
  const U1 = first.U.map((row) => Array.from(row));
  const V1 = first.V.map((row) => Array.from(row));
  const cosines = first.S.slice(n11, n11 + r);
  // The columns of X21 V1 are orthogonal, with the norms 0 (n11 times), sin θ, and 1 (n21 times).
  // The columns with a large sine are accurate, and their QR factorization gives those of U2.
  const small = cosines.filter((c) => c > Math.SQRT1_2).length;
  const large = Array.from({ length: n21 + r - small }, (_, j) => n11 + small + j);
  const lower = signedQr(columnsOf(matMul(x21, V1), large.length > 0 ? large : [0]));
  const sines = cosines.map((_, i) => (i < small ? 0 : lower.R[i - small][i - small]));
  const rest = Array.from({ length: n22 + small }, (_, i) => large.length + i);
  const U2 = columnsOf(lower.Q, [...rest, ...large.map((_, i) => i)]);
  // The SVD of X11 does not separate the cosines close to 1. The remaining block of X21 does, so
  // take its SVD, and carry the rotation of V1 over to U1.
  if (n11 + small > 0 && n22 + small > 0) {
    const u2Columns = Array.from({ length: n22 + small }, (_, i) => i);
    const v1Columns = Array.from({ length: n11 + small }, (_, i) => i);
    const local = matMul(
      transpose(columnsOf(U2, u2Columns)),
      matMul(x21, columnsOf(V1, v1Columns))
    );
    const inner = accurateSvd(local, true);
    // The null vectors first, then ascending sines.
    const W = columnsOf(inner.V, v1Columns.slice().reverse());
    multiplyColumns(U2, u2Columns, columnsOf(inner.U, u2Columns.slice().reverse()));
    multiplyColumns(V1, v1Columns, W);
    const rotated = signedQr(W.map((row, i) => row.map((x) => first.S[i] * x)));
    multiplyColumns(U1, v1Columns, rotated.Q);
    for (let i = 0; i < small; i++) {
      sines[i] = inner.S[small - 1 - i];
      cosines[i] = rotated.R[n11 + i][n11 + i];
    }
  }
  const theta = cosines.map((c, i) => Math.atan2(sines[i], c));
  // Rows of V2ᵀ: from X22 where the block is an identity, from X12 for the other identity, and from
  // both for an angle.
  const top = matMul(transpose(U1), x12);
  const bottom = matMul(transpose(U2), x22);
  const rows = [
    ...bottom.slice(0, n22),
    ...theta.map((t, i) =>
      top[n11 + i].map((x, j) => Math.cos(t) * bottom[n22 + i][j] - Math.sin(t) * x)
    ),
    ...top.slice(n11 + r, n11 + r + n12).map((row) => row.map((x) => -x)),
  ];
  const V2 = signedQr(transpose(rows)).Q;
  // The signs of U2 and V2 together move the minus sign of the sines to the other block.
  if (swapSign) for (const M of [U2, V2]) for (const row of M) row.forEach((x, j) => (row[j] = -x));
  return { U1, U2, V1, V2, theta };
}

/**
 * The `M × N` matrix with the singular values `s` on its diagonal (SciPy `diagsvd`): the middle
 * factor of `A = U · diagsvd(s, M, N) · Vᵀ`.
 *
 * @param s - The singular values.
 * @param M - Number of rows.
 * @param N - Number of columns.
 * @returns The `M × N` matrix.
 * @throws RangeError when the length of `s` is neither `M` nor `N`, or is above one of them.
 * @example
 * diagsvd([2, 1], 2, 3) // [[2, 0, 0], [0, 1, 0]]
 */
export function diagsvd(s: ArrayLike<number>, M: number, N: number): number[][] {
  const values = parseRealVector('diagsvd', s);
  requireNonNegInt('diagsvd', 'M', M);
  requireNonNegInt('diagsvd', 'N', N);
  if (values.length !== Math.min(M, N)) {
    throw new RangeError(
      `diagsvd: the length of s (${values.length}) must be the smaller of M (${M}) and N (${N})`
    );
  }
  return Array.from({ length: M }, (_, i) =>
    Array.from({ length: N }, (_, j) => (i === j ? values[i] : 0))
  );
}

/** Result of {@link orthogonalProcrustes}. */
export interface OrthogonalProcrustesResult {
  /** The orthogonal (or unitary) matrix that minimizes `‖A R - B‖` in the Frobenius norm. */
  R: number[][] | Complex[][];
  /** The sum of the singular values of `Aᵀ B`. */
  scale: number;
}

/**
 * Orthogonal Procrustes problem (SciPy `orthogonal_procrustes`): the orthogonal matrix `R` that
 * maps `A` most closely to `B`, so that `‖A R - B‖` in the Frobenius norm is minimal.
 *
 * @param A - An `m × n` matrix, real or complex.
 * @param B - An `m × n` matrix.
 * @returns `{ R, scale }`; `R` is `n × n`.
 * @throws RangeError when the shapes differ or an entry is not finite.
 * @throws NumericError for complex matrices when `Aᴴ B` is singular: `R` is then not unique.
 * @example
 * orthogonalProcrustes([[2, 0], [0, 1]], [[0, 2], [-1, 0]]).R // [[0, 1], [-1, 0]]
 */
export function orthogonalProcrustes(
  A: ComplexOrRealMatrixInput,
  B: ComplexOrRealMatrixInput
): OrthogonalProcrustesResult {
  const fn = 'orthogonalProcrustes';
  const a = parseMatrix(fn, A);
  const b = parseMatrix(fn, B);
  if (a.rows !== b.rows || a.cols !== b.cols) {
    throw new RangeError(
      `${fn}: the shapes of A (${a.rows}×${a.cols}) and B (${b.rows}×${b.cols}) differ`
    );
  }
  for (const part of [a.re, a.im, b.re, b.im]) if (part !== null) finiteRows(fn, part);
  const n = a.cols;
  if (n === 0 || a.rows === 0) return { R: [], scale: 0 };
  if (a.im === null && b.im === null) {
    const { U, S, V } = accurateSvd(matMul(transpose(a.re), b.re));
    return { R: matMul(U, transpose(V)), scale: S.reduce((s, x) => s + x, 0) };
  }
  // The real form [[X, -Y], [Y, X]] of a complex matrix has each singular value twice, and its
  // orthogonal polar factor is the real form of the unitary one.
  const realForm = (re: number[][], im: number[][] | null): number[][] => [
    ...re.map((row, i) => [...row, ...row.map((_, j) => (im === null ? 0 : -im[i][j]))]),
    ...re.map((row, i) => [...row.map((_, j) => (im === null ? 0 : im[i][j])), ...row]),
  ];
  const { U, S, V } = accurateSvd(matMul(transpose(realForm(a.re, a.im)), realForm(b.re, b.im)));
  if (S[2 * n - 1] <= 2 * n * Number.EPSILON * S[0]) {
    throw new NumericError({
      reason: 'singular',
      fn,
      message: `${fn}: the product of the two complex matrices is singular, so the unitary factor is not unique`,
    });
  }
  const R = matMul(U, transpose(V));
  return {
    R: Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => new Complex(R[i][j], R[n + i][j]))
    ),
    scale: S.reduce((s, x) => s + x, 0) / 2,
  };
}

/** Options of {@link qrMultiply}. */
export interface QrMultiplyOptions {
  /** `'right'` (the default) for `c · Q`, `'left'` for `Q · c`. */
  mode?: 'left' | 'right';
  /** Whether to pivot the columns of `A`. */
  pivoting?: boolean;
}

/** Result of {@link qrMultiply}. */
export interface QrMultiplyResult<T extends number[] | number[][] = number[] | number[][]> {
  /** The product of `Q` and `c`. */
  CQ: T;
  /** The upper triangular factor, `min(m, n) × n`. */
  R: number[][];
  /** With `pivoting`: the column order, so that `A[:, P] = Q · R`. */
  P?: number[];
}

/**
 * QR factorization `A = Q · R`, with the product of `Q` and a matrix or vector in place of `Q`
 * itself (SciPy `qr_multiply`). `Q` is the economic factor, `m × min(m, n)`. The signs of the
 * columns of `Q` are those of this package's `qr`; the products `Q R` and `CQ R` do not depend on
 * them.
 *
 * @param A - An `m × n` matrix.
 * @param c - For `'right'`, a `k × m` matrix or a vector of length `m`; for `'left'`, a
 *   `min(m, n) × k` matrix or a vector of length `min(m, n)`.
 * @param options - `{ mode, pivoting }`.
 * @returns `{ CQ, R }`, and `P` with pivoting.
 * @throws RangeError when the sizes do not fit.
 */
export function qrMultiply(
  A: LinalgMatrixInput,
  c: readonly number[],
  options?: QrMultiplyOptions
): QrMultiplyResult<number[]>;
export function qrMultiply(
  A: LinalgMatrixInput,
  c: LinalgMatrixInput,
  options?: QrMultiplyOptions
): QrMultiplyResult<number[][]>;
export function qrMultiply(
  A: LinalgMatrixInput,
  c: LinalgMatrixInput | readonly number[],
  options: QrMultiplyOptions = {}
): QrMultiplyResult {
  const fn = 'qrMultiply';
  const { mode = 'right', pivoting = false } = options;
  if (mode !== 'left' && mode !== 'right') {
    throw new RangeError(`${fn}: mode must be 'left' or 'right', got ${String(mode)}`);
  }
  const a = finiteRows(fn, A);
  const m = a.length;
  const n = a[0]?.length ?? 0;
  const k = Math.min(m, n);
  const isVector = Array.isArray(c) && !Array.isArray(c[0]);
  const vector = isVector ? parseRealVector(fn, c, { requireFinite: true }) : [];
  const C = isVector
    ? mode === 'right'
      ? [vector]
      : vector.map((x) => [x])
    : finiteRows(fn, c as LinalgMatrixInput);
  const size = mode === 'right' ? (C[0]?.length ?? 0) : C.length;
  if (size !== (mode === 'right' ? m : k)) {
    throw new RangeError(
      `${fn}: c does not fit an A of the shape ${m}×${n} for the mode '${mode}'`
    );
  }
  const pivoted = pivoting ? qrPivoted(a) : null;
  const factors = pivoted ?? qr(a, { mode: 'reduced' });
  const Q = factors.Q.toArray();
  const R = factors.R.toArray();
  const product = mode === 'right' ? matMul(C, Q) : matMul(Q, C);
  const CQ = !isVector ? product : mode === 'right' ? product[0] : product.map((row) => row[0]);
  return pivoted === null ? { CQ, R } : { CQ, R, P: pivoted.P };
}

/** Options of {@link matrixBalance}. */
export interface MatrixBalanceOptions {
  /** Whether to permute the matrix first, to isolate eigenvalues. Default `true`. */
  permute?: boolean;
  /** Whether to scale. Default `true`. */
  scale?: boolean;
  /** Return the scaling and the permutation as vectors in place of the matrix `T`. */
  separate?: boolean;
}

/** Result of {@link matrixBalance}: `B = T⁻¹ · A · T`. */
export interface MatrixBalanceResult {
  /** The balanced matrix. */
  B: number[][] | Complex[][];
  /** The transformation: a permuted diagonal matrix whose nonzero entries are powers of two. */
  T: number[][];
}

/** Result of {@link matrixBalance} with `separate: true`. */
export interface MatrixBalanceSeparateResult {
  /** The balanced matrix. */
  B: number[][] | Complex[][];
  /** The scaling factors, powers of two. */
  scaling: number[];
  /** The permutation: `B[i][j] = A[perm[i]][perm[j]] · scaling[j] / scaling[i]`. */
  perm: number[];
}

/**
 * Balance a square matrix by a permutation and a diagonal similarity (SciPy `matrix_balance`), with
 * the algorithm of LAPACK `gebal`: the 2-norms of each row and column become equal up to a power of
 * two. A power of two causes no rounding, so `B` has exactly the eigenvalues of `A`.
 *
 * `balance` is the MATLAB variant, with 1-norms. For the balance that the eigenvalue solver uses,
 * see `balanceForEig`.
 *
 * @param A - A square matrix, real or complex.
 * @param options - `{ permute, scale, separate }`.
 * @returns `{ B, T }`, or `{ B, scaling, perm }` when `separate` is `true`.
 * @throws RangeError when the matrix is not square or an entry is not finite.
 */
export function matrixBalance(
  A: ComplexOrRealMatrixInput,
  options: MatrixBalanceOptions & { separate: true }
): MatrixBalanceSeparateResult;
export function matrixBalance(
  A: ComplexOrRealMatrixInput,
  options?: MatrixBalanceOptions & { separate?: false }
): MatrixBalanceResult;
export function matrixBalance(
  A: ComplexOrRealMatrixInput,
  options: MatrixBalanceOptions = {}
): MatrixBalanceResult | MatrixBalanceSeparateResult {
  const fn = 'matrixBalance';
  const M = parseMatrix(fn, A);
  const n = M.rows;
  if (n !== M.cols) throw notSquareError(`${fn}: matrix must be square (got ${n}×${M.cols})`);
  finiteRows(fn, M.re);
  if (M.im !== null) finiteRows(fn, M.im);
  const parts = M.im === null ? [M.re] : [M.re, M.im];
  const work = parts.map((part) => part.map((row) => row.slice()));
  const perm = Array.from({ length: n }, (_, i) => i);
  const scaling = new Array<number>(n).fill(1);
  const isZero = (i: number, j: number): boolean => work.every((W) => W[i][j] === 0);
  const exchange = (a: number, b: number): void => {
    if (a === b) return;
    for (const W of work) {
      [W[a], W[b]] = [W[b], W[a]];
      for (const row of W) [row[a], row[b]] = [row[b], row[a]];
    }
    [perm[a], perm[b]] = [perm[b], perm[a]];
  };
  // The active block is [low, high]; the rest is upper triangular.
  let low = 0;
  let high = n - 1;
  if (options.permute ?? true) {
    for (let found = true; found && high >= 0;) {
      found = false;
      for (let i = high; i >= 0 && high >= 0; i--) {
        let isolated = true;
        for (let j = 0; j <= high && isolated; j++) isolated = i === j || isZero(i, j);
        if (!isolated) continue;
        exchange(i, high);
        found = true;
        high--;
      }
    }
    for (let found = high >= 0; found;) {
      found = false;
      for (let j = low; j <= high; j++) {
        let isolated = true;
        for (let i = low; i <= high && isolated; i++) isolated = i === j || isZero(i, j);
        if (!isolated) continue;
        exchange(j, low);
        found = true;
        low++;
      }
    }
  }
  if (options.scale ?? true) scaleBlock(work, low, high, scaling);
  const imaginary = work[1];
  const B =
    imaginary === undefined
      ? work[0]
      : work[0].map((row, i) => row.map((x, j) => new Complex(x, imaginary[i][j])));
  if (options.separate) return { B, scaling, perm };
  const T = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) T[perm[j]][j] = scaling[j];
  return { B, T };
}

/** The scaling loop of LAPACK `gebal`, on the rows and columns `low` to `high`. */
function scaleBlock(work: number[][][], low: number, high: number, scaling: number[]): void {
  const n = scaling.length;
  const tiny = 2 ** -1022 / 2 ** -52;
  const huge = 1 / tiny;
  const tiny2 = tiny * 2;
  const huge2 = 1 / tiny2;
  const size = (i: number, j: number): number => Math.hypot(...work.map((W) => W[i][j]));
  for (let changed = true; changed;) {
    changed = false;
    for (let i = low; i <= high; i++) {
      let c = 0;
      let r = 0;
      for (let k = low; k <= high; k++) {
        c = Math.hypot(c, size(k, i));
        r = Math.hypot(r, size(i, k));
      }
      let ca = 0;
      let ra = 0;
      for (let k = 0; k <= high; k++) ca = Math.max(ca, size(k, i));
      for (let k = low; k < n; k++) ra = Math.max(ra, size(i, k));
      if (c === 0 || r === 0) continue;
      const sum = c + r;
      let f = 1;
      let g = r / 2;
      while (c < g && Math.max(f, c, ca) < huge2 && Math.min(r, g, ra) > tiny2) {
        f *= 2;
        c *= 2;
        ca *= 2;
        r /= 2;
        g /= 2;
        ra /= 2;
      }
      g = c / 2;
      while (g >= r && Math.max(r, ra) < huge2 && Math.min(f, c, g, ca) > tiny2) {
        f /= 2;
        c /= 2;
        g /= 2;
        ca /= 2;
        r *= 2;
        ra *= 2;
      }
      if (c + r >= 0.95 * sum) continue;
      if (f < 1 && scaling[i] < 1 && f * scaling[i] <= tiny) continue;
      if (f > 1 && scaling[i] > 1 && scaling[i] >= huge / f) continue;
      scaling[i] *= f;
      changed = true;
      for (const W of work) {
        for (let k = low; k < n; k++) W[i][k] /= f;
        for (let k = 0; k <= high; k++) W[k][i] *= f;
      }
    }
  }
}
