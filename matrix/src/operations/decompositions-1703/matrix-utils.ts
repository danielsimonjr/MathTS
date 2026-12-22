/**
 * Matrix Utilities, Queries, Norms, Powers & Structured Array Builders (#1703)
 *
 * Implements Group N and extended matrix-utility parity functions:
 * - {@link adjugate} / {@link Adjugate}, {@link minors} / {@link Minors}, {@link permanent} / {@link Permanent}
 * - {@link bandwidth}, {@link rcond}, {@link normest}, {@link vecnorm}
 * - {@link expmv}, {@link lscov}, {@link mpower}, {@link lsqminnorm}, {@link lstsqFull}
 * - {@link cond1}, {@link conde}, {@link condi}
 * - {@link norm1}, {@link norme}, {@link normi} (Unit-aware Mathcad norms)
 * - {@link matrixNorm} / {@link matrix_norm}, {@link vectorNorm} / {@link vector_norm} (NumPy 2.x Array API)
 * - {@link traceOffset}, {@link innerProduct}, {@link outer2d}
 * - {@link Band}, {@link CenterArray}
 *
 * @packageDocumentation
 */

import {
  DimensionError,
  Unit,
  isUnit,
  norm2 as coreNorm2,
  pairwiseSum,
} from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix, isSparseMatrix } from '../../types/SparseMatrix.js';
import { decompositionInputToNestedArray } from '../as-packed.js';
import { eig } from '../eigen/eig.js';
import { matrixExpm } from '../matrix-function/expm.js';
import { matrixLogm } from '../matrix-function/logm.js';
import { expmMultiply } from '../sparse-linalg/matrix-action-and-eigen.js';
import { spbandwidth } from '../sparse-linalg/sparse-ordering.js';
import { lstsq, type LstsqOptions, type LstsqResult } from '../svd/lstsq.js';
import { cond, singularValues, svd } from '../svd/svd.js';
import { cholesky } from '../triangular/cholesky.js';
import { condest } from '../triangular/condest.js';
import { lu, luSolve } from '../triangular/lu.js';
import type { LinalgMatrixInput } from './cholesky-ext.js';

/** Result of {@link bandwidth} when no direction selector is given. */
export interface BandwidthResult {
  /** Lower bandwidth `max({ i - j : A[i][j] !== 0, i > j }, 0)`. */
  lower: number;
  /** Upper bandwidth `max({ j - i : A[i][j] !== 0, j > i }, 0)`. */
  upper: number;
}

/** Options for {@link expmv}. */
export interface ExpmvOptions {
  /** Optional known trace of `A` for shift stabilization. */
  traceA?: number;
}

/** Result of {@link lscov} (MATLAB `[x, stdx, mse, S] = lscov(A, b, V, alg)`). */
export interface LscovResult {
  /** Least-squares solution vector `x`. */
  x: number[];
  /** Standard errors of `x` (`sqrt(diag(S))`). */
  stdx: number[];
  /** Mean squared error `eᵀ V⁻¹ e / (m - rank)`. */
  mse: number;
  /** Estimated covariance matrix `S = mse · (Aᵀ V⁻¹ A)⁻¹`. */
  S: number[][];
}

/** Algorithm selector for {@link lscov}. */
export type LscovAlgorithm = 'chol' | 'orth';

/** Options for {@link lsqminnorm}. */
export interface LsqMinNormOptions {
  /** Tolerance for treating singular values as zero (default `max(m, n) * eps * max(S)`). */
  tol?: number;
  /** When `true`, return `{ x, rank, residualNorm, isRankDeficient }` instead of bare `x`. */
  returnInfo?: boolean;
}

/** Detailed result of {@link lsqminnorm} when `{ returnInfo: true }` is set. */
export interface LsqMinNormInfo<T extends number[] | number[][] = number[] | number[][]> {
  /** Minimum-norm least-squares solution. */
  x: T;
  /** Effective numerical rank of `A`. */
  rank: number;
  /** Residual 2-norm(s) `‖A x - b‖₂`. */
  residualNorm: number[];
  /** `true` when `rank < min(m, n)`. */
  isRankDeficient: boolean;
}

/** Options for {@link matrixNorm} / {@link matrix_norm} (NumPy 2.x Array API). */
export interface MatrixNormOptions {
  /** Matrix norm order: `'fro'` (default), `'nuc'`, `1`, `-1`, `2`, `-2`, `Infinity`, `-Infinity`. */
  ord?: 'fro' | 'nuc' | 1 | -1 | 2 | -2 | number;
  /** Preserve the two matrix axes as length-1 dimensions (default `false`). */
  keepdims?: boolean;
}

/** Options for {@link vectorNorm} / {@link vector_norm} (NumPy 2.x Array API). */
export interface VectorNormOptions {
  /** Vector norm order (default `2`; supports any real number, `Infinity`, `-Infinity`). */
  ord?: number;
  /** Axis or axes to reduce over (`null` / `undefined` flattens the whole array). */
  axis?: number | readonly number[] | null;
  /** Preserve reduced axes as length-1 dimensions (default `false`). */
  keepdims?: boolean;
}

/** Descriptor returned by {@link Band} when `shape` is omitted. */
export interface BandSpec<T = number> {
  /** Discriminant tag `'Band'`. */
  readonly kind: 'Band';
  /** Starting `[row, col]` coordinate. */
  readonly start: readonly [number, number];
  /** Values to place along the diagonal (scalar, vector, or block array). */
  readonly values: T | readonly T[] | readonly (readonly T[])[];
}

/** Determinant of a small/medium square matrix via partial-pivoted elimination (safe on singular). */
function detSmall(M: readonly (readonly number[])[]): number {
  const n = M.length;
  if (n === 0) return 1;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  if (n === 3) {
    return (
      M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) -
      M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) +
      M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
    );
  }
  const W = M.map((r) => r.slice());
  let sign = 1;
  for (let k = 0; k < n; k++) {
    let best = k;
    let bestVal = Math.abs(W[k][k]);
    for (let i = k + 1; i < n; i++) {
      const v = Math.abs(W[i][k]);
      if (v > bestVal) {
        bestVal = v;
        best = i;
      }
    }
    if (bestVal === 0) return 0;
    if (best !== k) {
      const tmp = W[k];
      W[k] = W[best];
      W[best] = tmp;
      sign = -sign;
    }
    const piv = W[k][k];
    for (let i = k + 1; i < n; i++) {
      const f = W[i][k] / piv;
      for (let j = k + 1; j < n; j++) W[i][j] -= f * W[k][j];
    }
  }
  let prod = sign;
  for (let i = 0; i < n; i++) prod *= W[i][i];
  return prod;
}

/**
 * Compute the classical adjugate (transpose of the cofactor matrix) of a square matrix `A`
 * (Mathematica `Adjugate`).
 *
 * Satisfies `A · adjugate(A) = det(A) · I`, including when `A` is singular.
 *
 * @param A - Square real matrix `n × n`.
 * @returns The `n × n` adjugate matrix.
 */
export function adjugate(A: LinalgMatrixInput): number[][] {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`adjugate: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`adjugate: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  if (n === 0) return [];
  if (n === 1) return [[1]];
  if (n === 2) {
    return [
      [rows[1][1], -rows[0][1]],
      [-rows[1][0], rows[0][0]],
    ];
  }

  const adj: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const sub: number[][] = Array.from({ length: n - 1 }, () => new Array<number>(n - 1).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let si = 0;
      for (let i = 0; i < n; i++) {
        if (i === r) continue;
        let sj = 0;
        for (let j = 0; j < n; j++) {
          if (j === c) continue;
          sub[si][sj++] = rows[i][j];
        }
        si++;
      }
      const d = detSmall(sub);
      const cofactor = (r + c) % 2 === 0 ? d : -d;
      // Transpose: adj[c][r] = cofactor(r, c)
      adj[c][r] = cofactor === 0 ? 0 : cofactor;
    }
  }
  return adj;
}

/** Mathematica PascalCase alias of {@link adjugate}. */
export const Adjugate = adjugate;

/** Generate all `k`-combinations of `0..n-1` in lexicographic order. */
function combinationsIdx(n: number, k: number): number[][] {
  const result: number[][] = [];
  const cur = new Array<number>(k);
  const dfs = (start: number, depth: number): void => {
    if (depth === k) {
      result.push(cur.slice());
      return;
    }
    for (let i = start; i <= n - (k - depth); i++) {
      cur[depth] = i;
      dfs(i + 1, depth + 1);
    }
  };
  dfs(0, 0);
  return result;
}

/**
 * Compute all `k × k` minors (submatrix determinants) of an `m × n` matrix `A`
 * (Mathematica `Minors[A, k]`).
 *
 * Rows and columns of the output `C(m, k) × C(n, k)` matrix correspond to `k`-subsets of
 * rows and columns in lexicographic order. When `k` is omitted, defaults to `min(m, n) - 1`
 * (for a square `n × n` matrix, the `(n - 1) × (n - 1)` minors).
 *
 * @param A - Real `m × n` matrix.
 * @param k - Minor order `0 <= k <= min(m, n)` (default `min(m, n) - 1`).
 * @returns Matrix of `k × k` submatrix determinants.
 */
export function minors(A: LinalgMatrixInput, k?: number): number[][] {
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) throw new TypeError('minors: matrix must be rectangular');
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`minors: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  const minMN = Math.min(m, n);
  const order = k === undefined ? Math.max(0, minMN - 1) : k;
  if (!Number.isInteger(order) || order < 0 || order > minMN) {
    throw new RangeError(`minors: order k must be an integer in [0, ${minMN}] (got ${order})`);
  }
  if (order === 0) return [[1]];

  const rowCombs = combinationsIdx(m, order);
  const colCombs = combinationsIdx(n, order);
  const sub: number[][] = Array.from({ length: order }, () => new Array<number>(order).fill(0));
  const out: number[][] = Array.from({ length: rowCombs.length }, () =>
    new Array<number>(colCombs.length).fill(0)
  );

  for (let ri = 0; ri < rowCombs.length; ri++) {
    const rIdx = rowCombs[ri];
    for (let ci = 0; ci < colCombs.length; ci++) {
      const cIdx = colCombs[ci];
      for (let i = 0; i < order; i++) {
        for (let j = 0; j < order; j++) sub[i][j] = rows[rIdx[i]][cIdx[j]];
      }
      out[ri][ci] = detSmall(sub);
    }
  }
  return out;
}

/** Mathematica PascalCase alias of {@link minors}. */
export const Minors = minors;

/** Ryser's formula with Gray code for a square `n × n` matrix in `O(n · 2ⁿ)`. */
function permanentSquareRyser(A: readonly (readonly number[])[]): number {
  const n = A.length;
  if (n === 0) return 1;
  if (n === 1) return A[0][0];
  if (n > 24) {
    throw new RangeError(`permanent: matrix order ${n} exceeds the exact Ryser limit (24)`);
  }
  const rowSum = new Float64Array(n);
  const totalSubsets = 1 << n;
  let prevGray = 0;
  let sum = 0;

  for (let step = 1; step < totalSubsets; step++) {
    const gray = step ^ (step >> 1);
    const diff = gray ^ prevGray;
    const bit = 31 - Math.clz32(diff);
    const added = (gray & diff) !== 0;
    let prod = 1;
    for (let i = 0; i < n; i++) {
      rowSum[i] += added ? A[i][bit] : -A[i][bit];
      prod *= rowSum[i];
    }
    // Sign = (-1)^(|S|) where |S| = popcount(gray)
    let bits = gray;
    let parity = 0;
    while (bits !== 0) {
      parity ^= 1;
      bits &= bits - 1;
    }
    sum += parity === 0 ? prod : -prod;
    prevGray = gray;
  }

  return n % 2 === 0 ? sum : -sum;
}

/**
 * Compute the permanent of a square (or rectangular `m × n`) matrix using Ryser's algorithm
 * with Gray-code subset traversal (Mathematica `Permanent`).
 *
 * @param A - Real `m × n` matrix (`min(m, n) <= 24`).
 * @returns The permanent of `A`.
 */
export function permanent(A: LinalgMatrixInput): number {
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) throw new TypeError('permanent: matrix must be rectangular');
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`permanent: non-finite entry at (${i}, ${j})`);
      }
    }
  }
  if (m === 0 || n === 0) return 1;
  if (m === n) return permanentSquareRyser(rows);
  // Rectangular permanent: sum over min(m, n)-sized square submatrices along the longer axis
  if (m < n) {
    let total = 0;
    for (const cols of combinationsIdx(n, m)) {
      const sub = rows.map((r) => cols.map((c) => r[c]));
      total += permanentSquareRyser(sub);
    }
    return total;
  }
  let total = 0;
  for (const rIdx of combinationsIdx(m, n)) {
    const sub = rIdx.map((r) => rows[r]);
    total += permanentSquareRyser(sub);
  }
  return total;
}

/** Mathematica PascalCase alias of {@link permanent}. */
export const Permanent = permanent;

/**
 * Return the lower and upper bandwidth of a dense or sparse matrix
 * (SciPy `scipy.linalg.bandwidth` / MATLAB `bandwidth`).
 *
 * @param A - Dense or sparse matrix.
 * @param type - Optional `'lower'` or `'upper'` to return a single integer (MATLAB style).
 * @returns `{ lower, upper }` (default) or single `number` when `type` is specified.
 */
export function bandwidth(A: LinalgMatrixInput | SparseMatrix, type: 'lower' | 'upper'): number;
export function bandwidth(A: LinalgMatrixInput | SparseMatrix): BandwidthResult;
export function bandwidth(
  A: LinalgMatrixInput | SparseMatrix,
  type?: 'lower' | 'upper'
): BandwidthResult | number {
  if (type !== undefined && type !== 'lower' && type !== 'upper') {
    throw new TypeError(`bandwidth: type must be 'lower' or 'upper' (got "${String(type)}")`);
  }
  if (isSparseMatrix(A)) {
    const sb = spbandwidth(A);
    if (type === 'lower') return sb.lower;
    if (type === 'upper') return sb.upper;
    return { lower: sb.lower, upper: sb.upper };
  }
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  let lower = 0;
  let upper = 0;
  for (let i = 0; i < m; i++) {
    if (rows[i].length !== n) throw new TypeError('bandwidth: matrix must be rectangular');
    for (let j = 0; j < n; j++) {
      if (rows[i][j] !== 0) {
        if (i > j && i - j > lower) lower = i - j;
        if (j > i && j - i > upper) upper = j - i;
      }
    }
  }
  if (type === 'lower') return lower;
  if (type === 'upper') return upper;
  return { lower, upper };
}

/**
 * Reciprocal 1-norm condition number estimate (MATLAB `rcond`).
 *
 * Reuses {@link condest} (Hager–Higham 1-norm power iteration). Returns `1` for the identity,
 * `0` for singular/zero matrices, `Infinity` for an empty `0 × 0` matrix, and `NaN` if any entry is `NaN`.
 *
 * @param A - Square real matrix.
 * @returns Estimated reciprocal 1-norm condition number `1 / cond₁(A) ∈ [0, 1]`.
 */
export function rcond(A: LinalgMatrixInput): number {
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`rcond: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (Number.isNaN(rows[i][j])) return NaN;
      if (!Number.isFinite(rows[i][j])) return 0;
    }
  }
  if (n === 0) return Infinity;
  const est = condest(DenseMatrix.fromArray(rows));
  if (!Number.isFinite(est) || est <= 0) return 0;
  return Math.min(1, 1 / est);
}

/**
 * Estimate the matrix 2-norm `‖A‖₂` via power iteration on `Aᵀ A` (MATLAB `normest`).
 *
 * Avoids computing a full SVD; works on dense and sparse matrices.
 *
 * @param A - Dense or sparse matrix (`m × n`).
 * @param tol - Relative convergence tolerance (default `1e-6`, matching MATLAB).
 * @param maxIter - Maximum power iterations (default `100`).
 * @returns Estimated spectral 2-norm `‖A‖₂`.
 */
export function normest(A: LinalgMatrixInput | SparseMatrix, tol = 1e-6, maxIter = 100): number {
  if (!Number.isFinite(tol) || tol <= 0) {
    throw new RangeError(`normest: tol must be a positive finite number (got ${tol})`);
  }
  const rows = isSparseMatrix(A) ? A.toArray() : decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  if (m === 0 || n === 0) return 0;

  // Initialize x with column 1-norms (MATLAB normest.m initialization)
  const x = new Float64Array(n);
  let xNorm = 0;
  for (let j = 0; j < n; j++) {
    let colSum = 0;
    for (let i = 0; i < m; i++) {
      const v = rows[i][j];
      if (Number.isNaN(v)) return NaN;
      if (!Number.isFinite(v)) return Infinity;
      colSum += Math.abs(v);
    }
    x[j] = colSum;
    xNorm += colSum * colSum;
  }
  xNorm = Math.sqrt(xNorm);
  if (xNorm === 0) return 0;
  for (let j = 0; j < n; j++) x[j] /= xNorm;

  const y = new Float64Array(m);
  let e = 0;
  let e0 = 0;

  for (let iter = 0; iter < maxIter; iter++) {
    // y = A * x
    let ySq = 0;
    for (let i = 0; i < m; i++) {
      let s = 0;
      const row = rows[i];
      for (let j = 0; j < n; j++) s += row[j] * x[j];
      y[i] = s;
      ySq += s * s;
    }
    const yNorm = Math.sqrt(ySq);
    if (yNorm === 0) return 0;
    for (let i = 0; i < m; i++) y[i] /= yNorm;

    // x = Aᵀ * y
    let xSq = 0;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += rows[i][j] * y[i];
      x[j] = s;
      xSq += s * s;
    }
    e = Math.sqrt(xSq);
    if (e === 0) return 0;
    for (let j = 0; j < n; j++) x[j] /= e;

    if (iter > 0 && Math.abs(e - e0) <= tol * e) break;
    e0 = e;
  }

  return e;
}

/** Vector `p`-norm of a numeric 1-D sequence. */
function vecPNorm(vals: readonly number[], p: number): number {
  const n = vals.length;
  if (n === 0) return 0;
  for (let i = 0; i < n; i++) {
    if (Number.isNaN(vals[i])) return NaN;
  }
  if (p === 2) return coreNorm2(vals);
  if (p === 1) {
    let s = 0;
    for (let i = 0; i < n; i++) s += Math.abs(vals[i]);
    return s;
  }
  if (p === Infinity) {
    let mx = 0;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(vals[i]);
      if (a > mx) mx = a;
    }
    return mx;
  }
  if (p === -Infinity) {
    let mn = Infinity;
    for (let i = 0; i < n; i++) {
      const a = Math.abs(vals[i]);
      if (a < mn) mn = a;
    }
    return mn;
  }
  if (p === 0) {
    let cnt = 0;
    for (let i = 0; i < n; i++) if (vals[i] !== 0) cnt++;
    return cnt;
  }
  if (!Number.isFinite(p)) {
    throw new RangeError(`vecnorm: invalid norm order p=${p}`);
  }
  // Scaled p-norm to avoid overflow/underflow
  let scale = p > 0 ? 0 : Infinity;
  for (let i = 0; i < n; i++) {
    const a = Math.abs(vals[i]);
    if (p > 0 ? a > scale : a < scale) scale = a;
  }
  if (scale === 0) return 0;
  if (!Number.isFinite(scale)) return scale;
  const terms = new Array<number>(n);
  for (let i = 0; i < n; i++) terms[i] = Math.pow(Math.abs(vals[i]) / scale, p);
  return scale * Math.pow(pairwiseSum(terms), 1 / p);
}

/**
 * Vector-wise `p`-norm along a dimension (MATLAB `vecnorm(A, p, dim)`).
 *
 * - For a 1-D vector: returns its scalar `p`-norm.
 * - For a 2-D matrix (`m × n`):
 *   - `dim = 1` (default, MATLAB column-wise): returns `number[]` of length `n` (norm of each column).
 *   - `dim = 2` (MATLAB row-wise): returns `number[]` of length `m` (norm of each row).
 *
 * @param A - 1-D vector or 2-D matrix (`DenseMatrix` or nested array).
 * @param p - Norm order (default `2`; supports `1`, `2`, `Infinity`, `-Infinity`, `'fro'`, or any positive real).
 * @param dim - 1-based dimension (`1` = columns default, `2` = rows).
 * @returns Scalar norm for 1-D input, or vector of norms along `dim` for 2-D input.
 */
export function vecnorm(
  A: readonly number[] | Float64Array | LinalgMatrixInput,
  p: number | 'fro' = 2,
  dim?: 1 | 2
): number | number[] {
  const ord = p === 'fro' ? 2 : p;
  if (typeof ord !== 'number') {
    throw new TypeError(`vecnorm: invalid norm order "${String(p)}"`);
  }
  if (A instanceof Float64Array) {
    return vecPNorm(Array.from(A), ord);
  }
  if (Array.isArray(A) && (A.length === 0 || !Array.isArray(A[0]))) {
    const vals: number[] = [];
    for (let i = 0; i < A.length; i++) vals.push(Number(A[i]));
    return vecPNorm(vals, ord);
  }
  const rows = decompositionInputToNestedArray(A as LinalgMatrixInput);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  const targetDim = dim ?? 1;
  if (targetDim !== 1 && targetDim !== 2) {
    throw new RangeError(`vecnorm: dim must be 1 or 2 for 2-D matrices (got ${String(targetDim)})`);
  }
  if (targetDim === 1) {
    const out = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const col = new Array<number>(m);
      for (let i = 0; i < m; i++) col[i] = rows[i][j];
      out[j] = vecPNorm(col, ord);
    }
    return out;
  }
  return rows.map((row) => vecPNorm(row, ord));
}

/**
 * Compute the action of the matrix exponential `exp(t · A) · b` without forming `exp(t · A)`
 * (MATLAB `expmv` / Al-Mohy & Higham 2011).
 *
 * Works on dense and sparse matrices, vector or multi-column matrix `b`, and either a single
 * scalar time `t` (default `1`) or an array of time points `t: number[]`.
 * Delegates to {@link expmMultiply} for the Al-Mohy–Higham scaling and Taylor kernel.
 *
 * @param A - Square dense or sparse matrix `n × n`.
 * @param b - Vector `number[]` / `Float64Array` or matrix `number[][]` / `DenseMatrix`.
 * @param t - Scalar time (default `1`) or array of time points.
 * @param options - Optional {@link ExpmvOptions}.
 * @returns `exp(t A) b` (or array of results when `t` is an array).
 */
export function expmv(
  A: LinalgMatrixInput | SparseMatrix,
  b: readonly number[] | Float64Array | readonly (readonly number[])[] | DenseMatrix,
  t: number | readonly number[] = 1,
  options: ExpmvOptions = {}
): number[] | number[][] | Array<number[] | number[][]> {
  const mat = isSparseMatrix(A) ? A : DenseMatrix.fromArray(decompositionInputToNestedArray(A));
  if (mat.rows !== mat.cols) {
    throw notSquareError(`expmv: matrix must be square (got ${mat.rows}×${mat.cols})`);
  }

  const evalAt = (tk: number): number[] | number[][] => {
    if (!Number.isFinite(tk)) {
      throw new RangeError(`expmv: time t must be finite (got ${tk})`);
    }
    const scaled =
      tk === 1
        ? mat
        : isSparseMatrix(mat)
          ? mat.scale(tk)
          : DenseMatrix.fromArray(mat.toArray().map((row) => row.map((v) => v * tk)));
    const bInput = isDenseMatrix(b)
      ? b.toArray()
      : b instanceof Float64Array
        ? Array.from(b)
        : (b as number[] | number[][]);
    const traceA = options.traceA !== undefined ? options.traceA * tk : undefined;
    return expmMultiply(scaled, bInput, traceA !== undefined ? { traceA } : undefined) as
      number[] | number[][];
  };

  if (Array.isArray(t)) {
    return t.map((tk) => evalAt(tk));
  }
  return evalAt(t as number);
}

/**
 * Weighted and generalized least squares (MATLAB `[x, stdx, mse, S] = lscov(A, b, V, alg)`).
 *
 * Solves `min_x (b - A x)ᵀ V⁻¹ (b - A x)`:
 * - `V` omitted: ordinary least squares (`V = I`).
 * - `V` as a 1-D vector `w` of nonnegative weights: weighted least squares (`V = diag(1 / w)`).
 * - `V` as an `m × m` symmetric positive-definite covariance matrix: generalized least squares.
 *
 * @param A - Design matrix (`m × n`).
 * @param b - Observation vector (length `m`).
 * @param V - Optional weight vector `w` (length `m`) or covariance matrix (`m × m`).
 * @param alg - Optional algorithm `'chol'` (default) or `'orth'`.
 * @returns `{ x, stdx, mse, S }`.
 */
export function lscov(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array,
  V?: readonly number[] | Float64Array | LinalgMatrixInput,
  alg: LscovAlgorithm = 'chol'
): LscovResult {
  if (alg !== 'chol' && alg !== 'orth') {
    throw new TypeError(`lscov: alg must be 'chol' or 'orth' (got "${String(alg)}")`);
  }
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  const bVec = Array.from(b);
  if (bVec.length !== m) {
    throw new RangeError(`lscov: b length (${bVec.length}) must match A rows (${m})`);
  }
  if (m === 0 || n === 0) {
    return { x: [], stdx: [], mse: 0, S: [] };
  }

  let Aeff: number[][];
  let beff: number[];

  if (V === undefined) {
    Aeff = rows.map((r) => r.slice());
    beff = bVec.slice();
  } else if (
    V instanceof Float64Array ||
    (Array.isArray(V) && (V.length === 0 || !Array.isArray(V[0])))
  ) {
    // 1-D weight vector w (V = diag(1 / w))
    const w = Array.from(V as ArrayLike<number>);
    if (w.length !== m) {
      throw new RangeError(`lscov: weight vector length (${w.length}) must match m (${m})`);
    }
    Aeff = new Array(m);
    beff = new Array(m);
    for (let i = 0; i < m; i++) {
      if (w[i] < 0 || !Number.isFinite(w[i])) {
        throw new RangeError(`lscov: weights must be non-negative finite numbers (got ${w[i]})`);
      }
      const sw = Math.sqrt(w[i]);
      Aeff[i] = rows[i].map((v) => v * sw);
      beff[i] = bVec[i] * sw;
    }
  } else {
    // m × m SPD covariance matrix V = L Lᵀ => solve L Aeff = A, L beff = b
    const vMat = decompositionInputToNestedArray(V as LinalgMatrixInput);
    if (vMat.length !== m || (m > 0 && vMat[0].length !== m)) {
      throw new RangeError(`lscov: covariance matrix V must be ${m}×${m}`);
    }
    const L = cholesky(vMat, { lower: true }).L.toArray();
    const forwardSub = (rhs: number[]): number[] => {
      const y = new Array<number>(m).fill(0);
      for (let i = 0; i < m; i++) {
        let s = rhs[i];
        for (let k = 0; k < i; k++) s -= L[i][k] * y[k];
        y[i] = s / L[i][i];
      }
      return y;
    };
    beff = forwardSub(bVec);
    Aeff = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    for (let j = 0; j < n; j++) {
      const col = rows.map((r) => r[j]);
      const y = forwardSub(col);
      for (let i = 0; i < m; i++) Aeff[i][j] = y[i];
    }
  }

  // Solve min ‖Aeff x - beff‖₂ via SVD for exact rank & covariance (Aeffᵀ Aeff)⁺
  const { U, S: sv, V: Vt } = svd(Aeff, { fullMatrices: false });
  const maxS = sv.length > 0 ? sv[0] : 0;
  const tol = Number.EPSILON * Math.max(m, n) * maxS;
  let rank = 0;
  for (let i = 0; i < sv.length; i++) if (sv[i] > tol) rank++;

  const x = new Array<number>(n).fill(0);
  for (let l = 0; l < sv.length; l++) {
    if (sv[l] <= tol) continue;
    let utb = 0;
    for (let i = 0; i < m; i++) utb += U[i][l] * beff[i];
    const coeff = utb / sv[l];
    for (let j = 0; j < n; j++) x[j] += Vt[j][l] * coeff;
  }

  // Residual sum of squares in whitened coordinates = (b - A x)ᵀ V⁻¹ (b - A x)
  let rss = 0;
  for (let i = 0; i < m; i++) {
    let ax = 0;
    for (let j = 0; j < n; j++) ax += Aeff[i][j] * x[j];
    const diff = beff[i] - ax;
    rss += diff * diff;
  }
  const dof = m - rank;
  const mse = dof > 0 ? rss / dof : 0;

  // Covariance matrix S = mse * V * diag(1 / sv_l^2) * Vᵀ
  const S: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let acc = 0;
      for (let l = 0; l < sv.length; l++) {
        if (sv[l] <= tol) continue;
        acc += (Vt[i][l] * Vt[j][l]) / (sv[l] * sv[l]);
      }
      const val = mse * acc;
      S[i][j] = val;
      S[j][i] = val;
    }
  }
  const stdx = Array.from({ length: n }, (_, i) => Math.sqrt(Math.max(0, S[i][i])));

  return { x, stdx, mse, S };
}

/**
 * Matrix (or scalar) power `A^p` dispatching cleanly by exponent type (MATLAB `mpower`).
 *
 * - Scalar `A`: `Math.pow(A, p)`.
 * - Integer `p = 0`: identity matrix `I_n`.
 * - Positive integer `p`: binary exponentiation (exact squaring).
 * - Negative integer `p`: LU inversion followed by binary exponentiation of `|p|`.
 * - Non-integer real `p`: computes `expm(p · logm(A))` when real `logm` exists, falling back
 *   to eigendecomposition for general matrices.
 *
 * @param A - Scalar number or square matrix (`DenseMatrix` or nested array).
 * @param p - Real exponent (integer or fractional).
 * @returns `A^p` (number for scalar `A`, `DenseMatrix` for `DenseMatrix`, else `number[][]`).
 */
export function mpower(A: number, p: number): number;
export function mpower(A: DenseMatrix, p: number): DenseMatrix;
export function mpower(A: LinalgMatrixInput, p: number): number[][] | DenseMatrix;
export function mpower(
  A: number | LinalgMatrixInput,
  p: number
): number | number[][] | DenseMatrix {
  if (typeof p !== 'number') {
    throw new TypeError(`mpower: exponent p must be a number (got ${typeof p})`);
  }
  if (typeof A === 'number') {
    return Math.pow(A, p);
  }
  if (!Number.isFinite(p)) {
    throw new RangeError(`mpower: exponent p must be a finite number (got ${String(p)})`);
  }
  const wrapDense = isDenseMatrix(A);
  const rows = decompositionInputToNestedArray(A);
  const n = rows.length;
  for (let i = 0; i < n; i++) {
    if (rows[i].length !== n) {
      throw notSquareError(`mpower: matrix must be square (got ${n}×${rows[i].length})`);
    }
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(rows[i][j])) {
        throw new RangeError(`mpower: non-finite entry at (${i}, ${j})`);
      }
    }
  }

  const finish = (M: number[][]): number[][] | DenseMatrix =>
    wrapDense ? DenseMatrix.fromArray(M) : M;

  if (n === 0) return finish([]);
  if (p === 0) {
    return finish(
      Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)))
    );
  }
  if (p === 1) {
    return finish(rows.map((r) => r.slice()));
  }

  const matMulN = (X: number[][], Y: number[][]): number[][] => {
    const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < n; k++) {
        const xik = X[i][k];
        if (xik === 0) continue;
        for (let j = 0; j < n; j++) out[i][j] += xik * Y[k][j];
      }
    }
    return out;
  };

  const powInt = (base: number[][], exp: number): number[][] => {
    let res: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    );
    let b = base.map((r) => r.slice());
    let e = exp;
    while (e > 0) {
      if (e & 1) res = matMulN(res, b);
      e = Math.floor(e / 2);
      if (e > 0) b = matMulN(b, b);
    }
    return res;
  };

  if (Number.isInteger(p)) {
    if (p > 0) return finish(powInt(rows, p));
    const fac = lu(rows);
    const invA: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    const e = new Float64Array(n);
    for (let col = 0; col < n; col++) {
      e[col] = 1;
      const sol = luSolve(fac, e);
      e[col] = 0;
      for (let row = 0; row < n; row++) invA[row][col] = sol[row];
    }
    return finish(p === -1 ? invA : powInt(invA, -p));
  }

  // Non-integer real power: try expm(p * logm(A)) first (works even for defective matrices with positive real eigenvalues!)
  try {
    const logA = matrixLogm(DenseMatrix.fromArray(rows)).toArray();
    const scaled = logA.map((r) => r.map((v) => v * p));
    const res = matrixExpm(DenseMatrix.fromArray(scaled)).toArray();
    if (res.every((r) => r.every(Number.isFinite))) {
      return finish(res);
    }
  } catch {
    // Fall through to eigendecomposition for matrices without a real logarithm
  }

  // Eigendecomposition fallback: A = V diag(λ) V⁻¹ => A^p = V diag(λ^p) V⁻¹
  const { values, vectors } = eig(rows, { computeVectors: true, vectorLayout: 'columns' });
  const facV = lu(vectors);
  const invV: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const e = new Float64Array(n);
  for (let col = 0; col < n; col++) {
    e[col] = 1;
    const sol = luSolve(facV, e);
    e[col] = 0;
    for (let row = 0; row < n; row++) invV[row][col] = sol[row];
  }
  const scaledV: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const ev = values[j];
    if (Math.abs(ev.im) > 1e-12 || ev.re < 0) {
      throw new RangeError(
        'mpower: fractional power requires positive real eigenvalues for real matrix output'
      );
    }
    const lp = Math.pow(ev.re, p);
    for (let i = 0; i < n; i++) scaledV[i][j] = vectors[i][j] * lp;
  }
  return finish(matMulN(scaledV, invV));
}

/**
 * Structured least-squares solver always returning `{ x, residuals, rank, singularValues }`
 * (matching NumPy `numpy.linalg.lstsq` / SciPy `scipy.linalg.lstsq`).
 *
 * @param A - Coefficient matrix `m × n`.
 * @param b - Right-hand side vector or matrix.
 * @param options - Optional `{ rcond?, cond? }` singular-value cutoff.
 * @returns `{ x, residuals, rank, singularValues }`.
 */
export function lstsqFull(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array,
  options?: Omit<LstsqOptions, 'fullOutput'>
): LstsqResult<number[]>;
export function lstsqFull(
  A: LinalgMatrixInput,
  b: readonly (readonly number[])[],
  options?: Omit<LstsqOptions, 'fullOutput'>
): LstsqResult<number[][]>;
export function lstsqFull(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[],
  options?: Omit<LstsqOptions, 'fullOutput'>
): LstsqResult<number[] | number[][]>;
export function lstsqFull(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[],
  options: Omit<LstsqOptions, 'fullOutput'> = {}
): LstsqResult<number[] | number[][]> {
  return lstsq(A, b as readonly number[], { ...options, fullOutput: true });
}

/**
 * Minimum-norm least-squares solution with tolerance control and optional rank-deficiency
 * reporting (MATLAB `lsqminnorm(A, b, tol)`).
 *
 * @param A - Coefficient matrix `m × n`.
 * @param b - Right-hand side vector or matrix.
 * @param tolOrOpts - Optional numeric tolerance `tol` or {@link LsqMinNormOptions}.
 * @returns Solution `x` (default), or {@link LsqMinNormInfo} when `returnInfo: true`.
 */
export function lsqminnorm(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array,
  tolOrOpts: LsqMinNormOptions & { returnInfo: true }
): LsqMinNormInfo<number[]>;
export function lsqminnorm(
  A: LinalgMatrixInput,
  b: readonly (readonly number[])[],
  tolOrOpts: LsqMinNormOptions & { returnInfo: true }
): LsqMinNormInfo<number[][]>;
export function lsqminnorm(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array,
  tolOrOpts?: number | (LsqMinNormOptions & { returnInfo?: false })
): number[];
export function lsqminnorm(
  A: LinalgMatrixInput,
  b: readonly (readonly number[])[],
  tolOrOpts?: number | (LsqMinNormOptions & { returnInfo?: false })
): number[][];
export function lsqminnorm(
  A: LinalgMatrixInput,
  b: readonly number[] | Float64Array | readonly (readonly number[])[],
  tolOrOpts?: number | LsqMinNormOptions
): number[] | number[][] | LsqMinNormInfo<number[] | number[][]> {
  const rows = decompositionInputToNestedArray(A);
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  const opts: LsqMinNormOptions =
    typeof tolOrOpts === 'number' ? { tol: tolOrOpts } : (tolOrOpts ?? {});
  if (opts.tol !== undefined && (!Number.isFinite(opts.tol) || opts.tol < 0)) {
    throw new RangeError(`lsqminnorm: tol must be a non-negative finite number (got ${opts.tol})`);
  }

  // Convert absolute MATLAB `tol` to relative `rcond = tol / max(S)` when provided
  let rcondOpt: number | null = null;
  if (opts.tol !== undefined) {
    const sv = singularValues(rows);
    const maxS = sv.length > 0 ? sv[0] : 0;
    rcondOpt = maxS > 0 ? opts.tol / maxS : 0;
  }

  const isVec = !Array.isArray(b) || b.length === 0 || !Array.isArray(b[0]);
  const full: LstsqResult<number[] | number[][]> = isVec
    ? lstsq(A, b as readonly number[] | Float64Array, { rcond: rcondOpt, fullOutput: true })
    : lstsq(A, b as readonly (readonly number[])[], { rcond: rcondOpt, fullOutput: true });
  if (!opts.returnInfo) {
    return full.x;
  }

  const bCols: number[][] = isVec
    ? Array.from(b as ArrayLike<number>, (v) => [v])
    : (b as readonly (readonly number[])[]).map((r) => r.slice());
  const xCols: number[][] =
    full.x.length > 0 && Array.isArray(full.x[0])
      ? (full.x as number[][])
      : (full.x as number[]).map((v) => [v]);
  const k = bCols.length > 0 ? bCols[0].length : 0;
  const residualNorm: number[] = [];
  for (let col = 0; col < k; col++) {
    let rss = 0;
    for (let i = 0; i < m; i++) {
      let ax = 0;
      for (let j = 0; j < n; j++) ax += rows[i][j] * xCols[j][col];
      const d = ax - bCols[i][col];
      rss += d * d;
    }
    residualNorm.push(Math.sqrt(rss));
  }
  return {
    x: full.x,
    rank: full.rank,
    residualNorm,
    isRankDeficient: full.rank < Math.min(m, n),
  };
}

/** Mathcad 1-norm condition number `cond(A, 1) = ‖A‖₁ · ‖A⁻¹‖₁`. */
export function cond1(A: LinalgMatrixInput): number {
  return cond(A, 1);
}

/** Mathcad Euclidean (Frobenius) condition number `cond(A, 'fro') = ‖A‖_F · ‖A⁻¹‖_F`. */
export function conde(A: LinalgMatrixInput): number {
  return cond(A, 'fro');
}

/** Mathcad infinity-norm condition number `cond(A, Infinity) = ‖A‖_∞ · ‖A⁻¹‖_∞`. */
export function condi(A: LinalgMatrixInput): number {
  return cond(A, Infinity);
}

/** Narrowing guard for core Unit instances. */
function isUnitObj(v: unknown): v is Unit {
  return isUnit(v);
}

/** Unit-aware helper for Mathcad `norm1`, `norme`, `normi`. */
function unitAwareNorm(
  x: unknown,
  vecFn: (v: number[]) => number,
  matFn: (m: number[][]) => number,
  fnName: string
): number | Unit {
  if (isDenseMatrix(x)) {
    return matFn(x.toArray());
  }
  if (x instanceof Float64Array) {
    return vecFn(Array.from(x));
  }
  if (!Array.isArray(x)) {
    if (typeof x === 'number') return Math.abs(x);
    if (isUnitObj(x)) {
      if (x.value === null || x.value === undefined) {
        throw new TypeError(`${fnName}: cannot compute norm of a valueless unit`);
      }
      return x.abs();
    }
    throw new TypeError(`${fnName}: expected a number, Unit, vector, matrix, or DenseMatrix`);
  }
  if (x.length === 0) return 0;
  const is2D = Array.isArray(x[0]);
  let baseUnit: Unit | null = null;
  let sawNumber = false;

  const extractLeaf = (el: unknown): number => {
    if (isUnitObj(el)) {
      if (sawNumber) throw new TypeError(`${fnName}: cannot mix Unit and non-Unit entries`);
      if (el.value === null || el.value === undefined) {
        throw new TypeError(`${fnName}: cannot compute norm of a valueless unit`);
      }
      if (baseUnit === null) {
        const copy = el.clone();
        copy.value = null;
        copy.clearExactSI();
        baseUnit = copy;
      } else if (!el.equalBase(baseUnit)) {
        throw new DimensionError(
          `${fnName}: incompatible units (${el.formatUnits()} vs ${baseUnit.formatUnits()})`
        );
      }
      return Number(el.toNumeric(baseUnit));
    }
    if (typeof el === 'number') {
      if (baseUnit !== null) throw new TypeError(`${fnName}: cannot mix Unit and non-Unit entries`);
      sawNumber = true;
      return el;
    }
    throw new TypeError(`${fnName}: entries must be numbers or compatible Units`);
  };

  let mag: number;
  if (is2D) {
    const rows = (x as unknown[][]).map((row) => {
      if (!Array.isArray(row))
        throw new TypeError(`${fnName}: ragged matrix rows are not supported`);
      return row.map(extractLeaf);
    });
    mag = matFn(rows);
  } else {
    mag = vecFn(x.map(extractLeaf));
  }

  if (baseUnit === null || !Number.isFinite(mag)) return mag;
  const wrapped = new Unit(mag, baseUnit);
  if (wrapped.hasBase('NONE')) return Number(wrapped.value);
  return wrapped;
}

/**
 * Mathcad 1-norm (`norm1`): sum of absolute entries for a vector, max column sum for a matrix.
 * Supports plain numbers and compatible {@link Unit} vectors/matrices.
 */
export function norm1(x: unknown): number | Unit {
  return unitAwareNorm(
    x,
    (v) => vecPNorm(v, 1),
    (m) => {
      const r = m.length;
      const c = r > 0 ? m[0].length : 0;
      let mx = 0;
      for (let j = 0; j < c; j++) {
        let s = 0;
        for (let i = 0; i < r; i++) s += Math.abs(m[i][j]);
        if (s > mx) mx = s;
      }
      return mx;
    },
    'norm1'
  );
}

/**
 * Mathcad Euclidean / Frobenius norm (`norme`): `sqrt(sum(|x_i|²))` for vectors and matrices.
 * Supports plain numbers and compatible {@link Unit} vectors/matrices.
 */
export function norme(x: unknown): number | Unit {
  return unitAwareNorm(
    x,
    (v) => coreNorm2(v),
    (m) => coreNorm2(m.flat()),
    'norme'
  );
}

/**
 * Mathcad infinity-norm (`normi`): max absolute entry for a vector, max row sum for a matrix.
 * Supports plain numbers and compatible {@link Unit} vectors/matrices.
 */
export function normi(x: unknown): number | Unit {
  return unitAwareNorm(
    x,
    (v) => vecPNorm(v, Infinity),
    (m) => {
      let mx = 0;
      for (const row of m) {
        let s = 0;
        for (let j = 0; j < row.length; j++) s += Math.abs(row[j]);
        if (s > mx) mx = s;
      }
      return mx;
    },
    'normi'
  );
}

/** Single 2-D matrix norm for all Array API orders: `'fro' | 'nuc' | 1 | -1 | 2 | -2 | Infinity | -Infinity`. */
function singleMatrixNorm(
  rows: readonly (readonly number[])[],
  ord: NonNullable<MatrixNormOptions['ord']>
): number {
  const m = rows.length;
  const n = m > 0 ? rows[0].length : 0;
  if (m === 0 || n === 0) return 0;

  let hasInf = false;
  let hasNaN = false;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      const v = rows[i][j];
      if (v === Infinity || v === -Infinity) hasInf = true;
      else if (Number.isNaN(v)) hasNaN = true;
    }
  }
  if (ord === 'fro') {
    if (hasInf) return Infinity;
    if (hasNaN) return NaN;
    return coreNorm2(rows.flat());
  }
  if (ord === 1) {
    let mx = 0;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += Math.abs(rows[i][j]);
      if (Number.isNaN(s)) return NaN;
      if (s > mx) mx = s;
    }
    return mx;
  }
  if (ord === -1) {
    let mn = Infinity;
    for (let j = 0; j < n; j++) {
      let s = 0;
      for (let i = 0; i < m; i++) s += Math.abs(rows[i][j]);
      if (Number.isNaN(s)) return NaN;
      if (s < mn) mn = s;
    }
    return mn;
  }
  if (ord === Infinity) {
    let mx = 0;
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += Math.abs(rows[i][j]);
      if (Number.isNaN(s)) return NaN;
      if (s > mx) mx = s;
    }
    return mx;
  }
  if (ord === -Infinity) {
    let mn = Infinity;
    for (let i = 0; i < m; i++) {
      let s = 0;
      for (let j = 0; j < n; j++) s += Math.abs(rows[i][j]);
      if (Number.isNaN(s)) return NaN;
      if (s < mn) mn = s;
    }
    return mn;
  }
  if (ord === 2 || ord === -2 || ord === 'nuc') {
    if (hasInf) return Infinity;
    if (hasNaN) return NaN;
    const sv = singularValues(rows as number[][]);
    if (sv.length === 0) return 0;
    if (ord === 'nuc') return pairwiseSum(sv);
    return ord === 2 ? sv[0] : sv[sv.length - 1];
  }
  throw new TypeError(
    `matrixNorm: unsupported order "${String(ord)}" (expected 'fro', 'nuc', 1, -1, 2, -2, Infinity, or -Infinity)`
  );
}

/** Infer rectangular N-D shape and flatten to a `number[]`. */
function flattenNdNumbers(fnName: string, input: unknown): { shape: number[]; data: number[] } {
  if (isDenseMatrix(input)) {
    return { shape: [input.rows, input.cols], data: Array.from(input.toFloat64Array()) };
  }
  if (input instanceof Float64Array) {
    return { shape: [input.length], data: Array.from(input) };
  }
  if (typeof input === 'number') {
    return { shape: [], data: [input] };
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: expected a nested number array, Float64Array, or DenseMatrix`);
  }
  const shape: number[] = [];
  let cur: unknown = input;
  while (Array.isArray(cur)) {
    shape.push(cur.length);
    cur = cur[0];
  }
  const data: number[] = [];
  const walk = (node: unknown, depth: number): void => {
    if (depth === shape.length) {
      if (typeof node !== 'number') {
        throw new TypeError(`${fnName}: array entries must be numbers`);
      }
      data.push(node);
      return;
    }
    if (!Array.isArray(node) || node.length !== shape[depth]) {
      throw new TypeError(`${fnName}: array must be rectangular`);
    }
    for (let i = 0; i < node.length; i++) walk(node[i], depth + 1);
  };
  walk(input, 0);
  return { shape, data };
}

/** Rebuild an N-D nested array from a flat array and shape. */
function unflattenNd<T>(shape: readonly number[], data: readonly T[]): unknown {
  if (shape.length === 0) return data[0];
  let idx = 0;
  const build = (depth: number): unknown => {
    const len = shape[depth];
    const out = new Array<unknown>(len);
    if (depth === shape.length - 1) {
      for (let i = 0; i < len; i++) out[i] = data[idx++];
      return out;
    }
    for (let i = 0; i < len; i++) out[i] = build(depth + 1);
    return out;
  };
  return build(0);
}

/**
 * NumPy 2.x Array API `matrix_norm(x, { ord, keepdims })`: computes the matrix norm of a 2-D
 * matrix or a batched stack of matrices `(..., m, n)`.
 *
 * Supports `'fro'` (default, matching NumPy 2.x `matrix_norm`), `'nuc'`, `1`, `-1`, `2`, `-2`,
 * `Infinity`, and `-Infinity`.
 */
export function matrixNorm(x: unknown, options: MatrixNormOptions = {}): number | unknown[] {
  const ord = options.ord ?? 'fro';
  const keepdims = options.keepdims ?? false;
  const { shape, data } = flattenNdNumbers('matrixNorm', x);
  if (shape.length < 2) {
    throw new RangeError(
      `matrixNorm: input must be at least 2-D (got shape [${shape.join(', ')}])`
    );
  }
  const m = shape[shape.length - 2];
  const n = shape[shape.length - 1];
  const batchShape = shape.slice(0, -2);
  const batchCount = batchShape.reduce((a, b) => a * b, 1);
  const pageSize = m * n;
  const results = new Array<number>(batchCount);

  for (let b = 0; b < batchCount; b++) {
    const base = b * pageSize;
    const mat: number[][] = Array.from({ length: m }, (_, i) => {
      const row = new Array<number>(n);
      for (let j = 0; j < n; j++) row[j] = data[base + i * n + j];
      return row;
    });
    results[b] = singleMatrixNorm(mat, ord);
  }

  const outShape = keepdims ? [...batchShape, 1, 1] : batchShape;
  return unflattenNd(outShape, results) as number | unknown[];
}

/** NumPy snake_case alias of {@link matrixNorm}. */
export const matrix_norm = matrixNorm;

/**
 * NumPy 2.x Array API `vector_norm(x, { ord, axis, keepdims })`: computes the vector `p`-norm
 * over the entire array or along specified axis/axes for arbitrary N-D inputs.
 */
export function vectorNorm(x: unknown, options: VectorNormOptions = {}): number | unknown[] {
  const ord = options.ord ?? 2;
  const keepdims = options.keepdims ?? false;
  const { shape, data } = flattenNdNumbers('vectorNorm', x);
  const ndim = shape.length;

  let axes: number[];
  if (options.axis === undefined || options.axis === null) {
    axes = Array.from({ length: ndim }, (_, i) => i);
  } else {
    const rawAxes = Array.isArray(options.axis) ? options.axis : [options.axis];
    const seen = new Set<number>();
    axes = rawAxes.map((ax) => {
      const normAx = ax < 0 ? ax + ndim : ax;
      if (!Number.isInteger(normAx) || normAx < 0 || normAx >= ndim) {
        throw new RangeError(`vectorNorm: axis ${ax} out of bounds for rank ${ndim}`);
      }
      if (seen.has(normAx)) throw new RangeError(`vectorNorm: duplicate axis ${ax}`);
      seen.add(normAx);
      return normAx;
    });
  }

  if (axes.length === ndim) {
    const val = vecPNorm(data, ord);
    if (!keepdims) return val;
    return unflattenNd(new Array<number>(ndim).fill(1), [val]) as unknown[];
  }

  const reducedSet = new Set(axes);
  const keepAxes: number[] = [];
  for (let d = 0; d < ndim; d++) if (!reducedSet.has(d)) keepAxes.push(d);

  // Compute strides of input
  const strides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) strides[d] = strides[d + 1] * shape[d + 1];

  const outDims = keepAxes.map((d) => shape[d]);
  const redDims = axes.map((d) => shape[d]);
  const outCount = outDims.reduce((a, b) => a * b, 1);
  const redCount = redDims.reduce((a, b) => a * b, 1);

  const outFlat = new Array<number>(outCount);
  const sliceBuf = new Array<number>(redCount);
  const outCoords = new Array<number>(keepAxes.length).fill(0);
  const redCoords = new Array<number>(axes.length).fill(0);

  for (let oi = 0; oi < outCount; oi++) {
    let rem = oi;
    for (let k = keepAxes.length - 1; k >= 0; k--) {
      outCoords[k] = rem % outDims[k];
      rem = Math.floor(rem / outDims[k]);
    }
    let baseOffset = 0;
    for (let k = 0; k < keepAxes.length; k++) baseOffset += outCoords[k] * strides[keepAxes[k]];

    for (let ri = 0; ri < redCount; ri++) {
      let rrem = ri;
      for (let k = axes.length - 1; k >= 0; k--) {
        redCoords[k] = rrem % redDims[k];
        rrem = Math.floor(rrem / redDims[k]);
      }
      let offset = baseOffset;
      for (let k = 0; k < axes.length; k++) offset += redCoords[k] * strides[axes[k]];
      sliceBuf[ri] = data[offset];
    }
    outFlat[oi] = vecPNorm(sliceBuf, ord);
  }

  const finalShape = keepdims ? shape.map((dim, d) => (reducedSet.has(d) ? 1 : dim)) : outDims;
  return unflattenNd(finalShape, outFlat) as number | unknown[];
}

/** NumPy snake_case alias of {@link vectorNorm}. */
export const vector_norm = vectorNorm;

/**
 * Sum along diagonals with arbitrary `offset` and N-D axes `(axis1, axis2)`
 * (NumPy `numpy.trace(a, offset=0, axis1=0, axis2=1)` / `numpy.linalg.trace`).
 *
 * @param A - 2-D or N-D nested array or `DenseMatrix`.
 * @param offset - Diagonal offset (`0` = main diagonal, `> 0` above, `< 0` below).
 * @param axis1 - First axis of the 2-D sub-arrays (default `0`).
 * @param axis2 - Second axis of the 2-D sub-arrays (default `1`).
 * @returns Scalar trace for 2-D input, or N-2 dimensional array for N-D input.
 */
export function traceOffset(A: unknown, offset = 0, axis1 = 0, axis2 = 1): number | unknown[] {
  if (!Number.isInteger(offset)) {
    throw new TypeError(`traceOffset: offset must be an integer (got ${offset})`);
  }
  const { shape, data } = flattenNdNumbers('traceOffset', A);
  const ndim = shape.length;
  if (ndim < 2) {
    throw new RangeError(`traceOffset: input must be at least 2-D (got rank ${ndim})`);
  }
  const a1 = axis1 < 0 ? axis1 + ndim : axis1;
  const a2 = axis2 < 0 ? axis2 + ndim : axis2;
  if (
    !Number.isInteger(a1) ||
    a1 < 0 ||
    a1 >= ndim ||
    !Number.isInteger(a2) ||
    a2 < 0 ||
    a2 >= ndim ||
    a1 === a2
  ) {
    throw new RangeError(`traceOffset: invalid axes (${axis1}, ${axis2}) for rank ${ndim}`);
  }

  const strides = new Array<number>(ndim).fill(1);
  for (let d = ndim - 2; d >= 0; d--) strides[d] = strides[d + 1] * shape[d + 1];

  const m = shape[a1];
  const n = shape[a2];
  const keepAxes: number[] = [];
  for (let d = 0; d < ndim; d++) if (d !== a1 && d !== a2) keepAxes.push(d);
  const outShape = keepAxes.map((d) => shape[d]);
  const outCount = outShape.reduce((a, b) => a * b, 1);
  const outFlat = new Array<number>(outCount);

  const rowStart = offset >= 0 ? 0 : -offset;
  const colStart = offset >= 0 ? offset : 0;
  const diagLen = Math.max(0, Math.min(m - rowStart, n - colStart));

  for (let oi = 0; oi < outCount; oi++) {
    let rem = oi;
    let base = 0;
    for (let k = keepAxes.length - 1; k >= 0; k--) {
      const coord = rem % outShape[k];
      rem = Math.floor(rem / outShape[k]);
      base += coord * strides[keepAxes[k]];
    }
    let sum = 0;
    for (let t = 0; t < diagLen; t++) {
      sum += data[base + (rowStart + t) * strides[a1] + (colStart + t) * strides[a2]];
    }
    outFlat[oi] = sum;
  }

  return unflattenNd(outShape, outFlat) as number | unknown[];
}

/**
 * NumPy-style N-D inner product (`numpy.inner(a, b)`): contracts the **last** axis of `a`
 * with the **last** axis of `b`.
 *
 * - For 1-D vectors: scalar dot product.
 * - For scalars: product `a * b`.
 * - For N-D arrays `a` of shape `(..., k)` and `b` of shape `(..., k)`:
 *   returns shape `[...a.shape.slice(0, -1), ...b.shape.slice(0, -1)]`.
 */
export function innerProduct(a: unknown, b: unknown): number | unknown[] {
  const fa = flattenNdNumbers('innerProduct', a);
  const fb = flattenNdNumbers('innerProduct', b);
  if (fa.shape.length === 0 && fb.shape.length === 0) {
    return fa.data[0] * fb.data[0];
  }
  if (fa.shape.length === 0) {
    const s = fa.data[0];
    return unflattenNd(
      fb.shape,
      fb.data.map((v) => s * v)
    ) as unknown[];
  }
  if (fb.shape.length === 0) {
    const s = fb.data[0];
    return unflattenNd(
      fa.shape,
      fa.data.map((v) => v * s)
    ) as unknown[];
  }

  const kA = fa.shape[fa.shape.length - 1];
  const kB = fb.shape[fb.shape.length - 1];
  if (kA !== kB) {
    throw new RangeError(`innerProduct: last axes do not match (${kA} !== ${kB})`);
  }
  const outShapeA = fa.shape.slice(0, -1);
  const outShapeB = fb.shape.slice(0, -1);
  const countA = outShapeA.reduce((acc, d) => acc * d, 1);
  const countB = outShapeB.reduce((acc, d) => acc * d, 1);
  const outFlat = new Array<number>(countA * countB);

  for (let i = 0; i < countA; i++) {
    const aBase = i * kA;
    for (let j = 0; j < countB; j++) {
      const bBase = j * kB;
      let sum = 0;
      for (let t = 0; t < kA; t++) sum += fa.data[aBase + t] * fb.data[bBase + t];
      outFlat[i * countB + j] = sum;
    }
  }

  return unflattenNd([...outShapeA, ...outShapeB], outFlat) as number | unknown[];
}

/**
 * NumPy-style 2-D outer product (`numpy.outer(a, b)`): flattens `a` and `b` and returns
 * a 2-D `number[][]` matrix `out[i][j] = a_flat[i] * b_flat[j]`.
 */
export function outer2d(a: unknown, b: unknown): number[][] {
  const fa = flattenNdNumbers('outer2d', a);
  const fb = flattenNdNumbers('outer2d', b);
  return fa.data.map((ai) => fb.data.map((bj) => ai * bj));
}

/**
 * Mathematica `Band` constructor / matrix builder: places scalar, diagonal vector, or
 * diagonal blocks along a matrix diagonal starting at `start = [row, col]` (0-based).
 *
 * When `shape` (`[rows, cols]`) is supplied, builds and returns the concrete `rows × cols`
 * matrix filled with `background` (default `0`) outside the band.
 * When `shape` is omitted, returns a {@link BandSpec} descriptor.
 *
 * @param start - 0-based `[row, col]` starting position of the band.
 * @param values - Scalar (repeated along diagonal), 1-D vector of diagonal entries, or array of 2-D blocks.
 * @param shape - Optional `[rows, cols]` target matrix shape.
 * @param background - Fill value outside the band (default `0`).
 */
export function Band<T = number>(
  start: readonly [number, number],
  values: T | readonly T[] | readonly (readonly T[])[],
  shape: readonly [number, number],
  background?: T
): T[][];
export function Band<T = number>(
  start: readonly [number, number],
  values: T | readonly T[] | readonly (readonly T[])[]
): BandSpec<T>;
export function Band<T = number>(
  start: readonly [number, number],
  values: T | readonly T[] | readonly (readonly T[])[],
  shape?: readonly [number, number],
  background?: T
): T[][] | BandSpec<T> {
  if (
    !Array.isArray(start) ||
    start.length !== 2 ||
    !Number.isInteger(start[0]) ||
    !Number.isInteger(start[1]) ||
    start[0] < 0 ||
    start[1] < 0
  ) {
    throw new RangeError('Band: start must be a non-negative integer pair [row, col]');
  }
  if (shape === undefined) {
    return { kind: 'Band', start: [start[0], start[1]], values };
  }
  const [m, n] = shape;
  if (!Number.isInteger(m) || !Number.isInteger(n) || m < 0 || n < 0) {
    throw new RangeError(`Band: shape must be non-negative integers (got [${m}, ${n}])`);
  }
  const bg = (background ?? 0) as T;
  const mat: T[][] = Array.from({ length: m }, () => new Array<T>(n).fill(bg));
  const [r0, c0] = start;

  if (!Array.isArray(values)) {
    // Scalar repeated along the entire diagonal starting at (r0, c0)
    for (let k = 0; r0 + k < m && c0 + k < n; k++) {
      mat[r0 + k][c0 + k] = values as T;
    }
    return mat;
  }

  // Check if values is a 2-D single block or array of 2-D blocks
  if (values.length > 0 && Array.isArray(values[0])) {
    const first = values[0] as readonly unknown[];
    if (first.length > 0 && Array.isArray(first[0])) {
      // Array of 2-D blocks placed diagonally
      let curR = r0;
      let curC = c0;
      for (let bIdx = 0; bIdx < values.length; bIdx++) {
        const blk = values[bIdx] as readonly (readonly T[])[];
        const bm = blk.length;
        const bn = bm > 0 ? blk[0].length : 0;
        for (let i = 0; i < bm && curR + i < m; i++) {
          for (let j = 0; j < bn && curC + j < n; j++) {
            mat[curR + i][curC + j] = blk[i][j];
          }
        }
        curR += bm;
        curC += bn;
      }
      return mat;
    }
    // Single 2-D block tiled along the diagonal
    const blk = values as readonly (readonly T[])[];
    const bm = blk.length;
    const bn = bm > 0 ? blk[0].length : 0;
    if (bm > 0 && bn > 0) {
      let curR = r0;
      let curC = c0;
      while (curR + bm <= m && curC + bn <= n) {
        for (let i = 0; i < bm; i++) {
          for (let j = 0; j < bn; j++) mat[curR + i][curC + j] = blk[i][j];
        }
        curR += bm;
        curC += bn;
      }
    }
    return mat;
  }

  // 1-D vector of entries along the diagonal (cycling if shorter? No: Mathematica places each entry once)
  const vec = values as readonly T[];
  for (let k = 0; k < vec.length && r0 + k < m && c0 + k < n; k++) {
    mat[r0 + k][c0 + k] = vec[k];
  }
  return mat;
}

/**
 * Center a scalar, vector, matrix, or N-D array inside a target array of dimensions `dims`,
 * padding with `pad` (default `0`) or cropping symmetrically when smaller (Mathematica `CenterArray`).
 *
 * @param arr - Input scalar or nested array (1-D, 2-D, or N-D).
 * @param dims - Target dimension `n` (1-D) or tuple `[n_0, n_1, ...]`.
 * @param pad - Padding fill value (default `0`).
 * @returns Centered array with shape `dims`.
 */
export function CenterArray<T = number>(
  arr: T | unknown[],
  dims: number | readonly number[],
  pad?: T
): unknown[] {
  const targetDims = Array.isArray(dims) ? [...dims] : [dims as number];
  for (const d of targetDims) {
    if (!Number.isInteger(d) || d < 0) {
      throw new RangeError(`CenterArray: dimensions must be non-negative integers (got ${d})`);
    }
  }
  const fillVal = (pad ?? 0) as T;

  // Determine input shape and convert scalar to 1x1x...1 of matching rank
  let src: unknown = arr;
  const srcShape: number[] = [];
  let cur: unknown = arr;
  while (Array.isArray(cur)) {
    srcShape.push(cur.length);
    cur = cur[0];
  }
  if (srcShape.length === 0) {
    // Wrap scalar into rank `targetDims.length`
    for (let d = 0; d < targetDims.length; d++) {
      src = [src];
      srcShape.push(1);
    }
  }
  if (srcShape.length !== targetDims.length) {
    throw new RangeError(
      `CenterArray: input rank (${srcShape.length}) must match target dimensions length (${targetDims.length})`
    );
  }

  const build = (srcNode: unknown, depth: number): unknown[] => {
    const tDim = targetDims[depth];
    const sDim = srcShape[depth];
    const out = new Array<unknown>(tDim);
    const makePad = (d: number): unknown => {
      if (d === targetDims.length - 1) return fillVal;
      const subLen = targetDims[d + 1];
      const sub = new Array<unknown>(subLen);
      for (let i = 0; i < subLen; i++) sub[i] = makePad(d + 1);
      return sub;
    };

    const srcArr = srcNode as unknown[];
    if (tDim >= sDim) {
      const offset = Math.floor((tDim - sDim) / 2);
      for (let i = 0; i < tDim; i++) {
        const si = i - offset;
        if (si < 0 || si >= sDim) {
          out[i] = makePad(depth);
        } else {
          out[i] = depth === targetDims.length - 1 ? srcArr[si] : build(srcArr[si], depth + 1);
        }
      }
    } else {
      // Symmetrically crop from center
      const cropStart = Math.floor((sDim - tDim) / 2);
      for (let i = 0; i < tDim; i++) {
        const si = cropStart + i;
        out[i] = depth === targetDims.length - 1 ? srcArr[si] : build(srcArr[si], depth + 1);
      }
    }
    return out;
  };

  return build(src, 0);
}
