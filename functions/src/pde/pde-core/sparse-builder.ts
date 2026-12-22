/**
 * Sparse matrix assembly and CSR arithmetic helpers for the PDE/FEM engine.
 *
 * Wraps `@danielsimonjr/mathts-matrix`'s {@link SparseMatrix} with a fast COO
 * accumulator and sparse matrix-vector / Galerkin triple-product kernels.
 *
 * @packageDocumentation
 */

import { SparseMatrix } from '@danielsimonjr/mathts-matrix';

/**
 * Mutable triplet accumulator that builds a canonical {@link SparseMatrix} via
 * `SparseMatrix.fromCOO`, summing duplicate `(row, col)` contributions.
 */
export class SparseAccumulator {
  readonly rows: number;
  readonly cols: number;
  private readonly entries: Array<{ row: number; col: number; value: number }> = [];

  /** Create a sparse accumulator of size `rows × cols`. */
  constructor(rows: number, cols: number) {
    this.rows = rows;
    this.cols = cols;
  }

  /** Add `value` to entry `(row, col)` (skips exact zeros). */
  add(row: number, col: number, value: number): void {
    if (value === 0) return;
    this.entries.push({ row, col, value });
  }

  /** Add a dense element submatrix `Ke` into global DOF indices `dofs`. */
  addElementMatrix(dofs: readonly number[], Ke: readonly (readonly number[])[]): void {
    const m = dofs.length;
    for (let i = 0; i < m; i++) {
      const ri = dofs[i];
      const row = Ke[i];
      for (let j = 0; j < m; j++) {
        const v = row[j];
        if (v !== 0) {
          this.entries.push({ row: ri, col: dofs[j], value: v });
        }
      }
    }
  }

  /** Finalize into an immutable CSR {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    if (this.entries.length === 0) {
      return SparseMatrix.zeros(this.rows, this.cols);
    }
    return SparseMatrix.fromCOO(this.rows, this.cols, this.entries);
  }
}

/** Sparse matrix-vector product `y = A * x`. */
export function sparseMatvec(A: SparseMatrix, x: readonly number[]): number[] {
  const y = new Array<number>(A.rows).fill(0);
  for (const { row, col, value } of A.entries()) {
    y[row] += value * x[col];
  }
  return y;
}

/** Sparse transpose matrix-vector product `y = A^T * x`. */
export function sparseTransposeMatvec(A: SparseMatrix, x: readonly number[]): number[] {
  const y = new Array<number>(A.cols).fill(0);
  for (const { row, col, value } of A.entries()) {
    y[col] += value * x[row];
  }
  return y;
}

/** Compute the sparse linear combination `alpha * A + beta * B`. */
export function sparseLinearComb(
  alpha: number,
  A: SparseMatrix,
  beta: number,
  B: SparseMatrix
): SparseMatrix {
  const acc = new SparseAccumulator(A.rows, A.cols);
  if (alpha !== 0) {
    for (const { row, col, value } of A.entries()) {
      acc.add(row, col, alpha * value);
    }
  }
  if (beta !== 0) {
    for (const { row, col, value } of B.entries()) {
      acc.add(row, col, beta * value);
    }
  }
  return acc.toSparseMatrix();
}

/** Convert a {@link SparseMatrix} to a dense `number[][]` array. */
export function sparseToDense(A: SparseMatrix): number[][] {
  const out: number[][] = Array.from({ length: A.rows }, () => new Array<number>(A.cols).fill(0));
  for (const { row, col, value } of A.entries()) {
    out[row][col] += value;
  }
  return out;
}

/** Extract diagonal vector of a square {@link SparseMatrix}. */
export function sparseDiagonal(A: SparseMatrix): number[] {
  const diag = new Array<number>(Math.min(A.rows, A.cols)).fill(0);
  for (const { row, col, value } of A.entries()) {
    if (row === col) diag[row] += value;
  }
  return diag;
}

/** Check approximate symmetry `|A[i,j] - A[j,i]| <= tol * scale`. */
export function isSparseSymmetric(A: SparseMatrix, tol = 1e-10): boolean {
  if (A.rows !== A.cols) return false;
  const map = new Map<string, number>();
  let maxAbs = 0;
  for (const { row, col, value } of A.entries()) {
    if (Math.abs(value) > maxAbs) maxAbs = Math.abs(value);
    if (row !== col) {
      map.set(`${row},${col}`, (map.get(`${row},${col}`) ?? 0) + value);
    }
  }
  const eps = tol * Math.max(1, maxAbs);
  for (const [key, val] of map) {
    const comma = key.indexOf(',');
    const r = key.slice(0, comma);
    const c = key.slice(comma + 1);
    const trans = map.get(`${c},${r}`) ?? 0;
    if (Math.abs(val - trans) > eps) return false;
  }
  return true;
}

/**
 * Project a sparse matrix `A` through a sparse mapping `B` (`nFull × nRed`) to
 * form `Ac = B^T * A * B`.
 *
 * Optimized for the common FEM nullspace structure where each row of `B` has at
 * most a few nonzeros (1 for free DOFs, 1 for periodic slave DOFs, 0 for Dirichlet).
 */
export function sparseGalerkinProject(A: SparseMatrix, B: SparseMatrix): SparseMatrix {
  const nRed = B.cols;
  const bRows: Array<Array<{ col: number; val: number }>> = Array.from(
    { length: B.rows },
    () => []
  );
  for (const { row, col, value } of B.entries()) {
    if (value !== 0) bRows[row].push({ col, val: value });
  }
  const acc = new SparseAccumulator(nRed, nRed);
  for (const { row, col, value } of A.entries()) {
    const left = bRows[row];
    const right = bRows[col];
    if (left.length === 0 || right.length === 0) continue;
    for (let i = 0; i < left.length; i++) {
      const li = left[i];
      for (let j = 0; j < right.length; j++) {
        const rj = right[j];
        acc.add(li.col, rj.col, li.val * value * rj.val);
      }
    }
  }
  return acc.toSparseMatrix();
}

/**
 * Dense Galerkin projection `V^T * A * V` where `V` is stored as column vectors
 * `V[modeIdx][dofIdx]` (`nModes × nDofs`). Returns a dense `nModes × nModes` matrix.
 */
export function denseModalProject(
  A: SparseMatrix,
  basisCols: readonly (readonly number[])[]
): number[][] {
  const k = basisCols.length;
  const Av: number[][] = basisCols.map((v) => sparseMatvec(A, v));
  const out: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  for (let i = 0; i < k; i++) {
    const vi = basisCols[i];
    for (let j = 0; j < k; j++) {
      const avj = Av[j];
      let sum = 0;
      for (let d = 0; d < vi.length; d++) sum += vi[d] * avj[d];
      out[i][j] = sum;
    }
  }
  return out;
}
