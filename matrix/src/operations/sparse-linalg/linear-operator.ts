/**
 * Matrix-Free Linear Operators (`LinearOperator`, `aslinearoperator`, `LaplacianNd`)
 *
 * Implements `scipy.sparse.linalg.LinearOperator`, `aslinearoperator`, and
 * `LaplacianNd` with full algebraic composition (`add`, `subtract`, `scale`,
 * `negate`, `compose`, `power`, `transpose`/`adjoint`) and sparse/dense adapters.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import { defineMatrixBrand } from '../../types/type-marker.js';
import {
  assertSparseShape,
  assertVectorInput,
  tripletsToCsrComponents,
} from '../../types/sparse-formats/format-types.js';
import {
  inputToCsrComponents,
  type SparseMatrixInput,
} from '../../types/sparse-formats/formats.js';

const LINEAR_OPERATOR_BRAND: unique symbol = Symbol.for('mathts.matrix.LinearOperator');

/** Configuration accepted by the {@link LinearOperator} constructor. */
export interface LinearOperatorConfig {
  /** Operator dimensions `[rows, cols]`. */
  shape: readonly [number, number];
  /** Forward matrix-vector action `x -> A x` (length `cols -> rows`). */
  matvec?: (x: number[]) => number[];
  /** Adjoint/transpose action `x -> A^T x` (length `rows -> cols`). */
  rmatvec?: (x: number[]) => number[];
  /** Forward matrix-matrix action `X -> A X` (`cols × k -> rows × k`). */
  matmat?: (X: number[][]) => number[][];
  /** Adjoint matrix-matrix action `X -> A^T X` (`rows × k -> cols × k`). */
  rmatmat?: (X: number[][]) => number[][];
}

/** Input accepted by {@link aslinearoperator} and iterative sparse solvers. */
export type LinearOperatorLike = LinearOperator | SparseMatrixInput;

/** Boundary condition options for {@link LaplacianNd}. */
export type LaplacianBoundaryCondition = 'neumann' | 'dirichlet' | 'periodic';

/** Options accepted by {@link LaplacianNd}. */
export interface LaplacianNdOptions {
  /** Boundary conditions along all grid axes (default `'neumann'`). */
  boundaryConditions?: LaplacianBoundaryCondition;
}

function assertMatrixColumns(name: string, X: number[][], expectedRows: number): number {
  if (!Array.isArray(X)) {
    throw new TypeError(`${name}: expected a 2-D numeric array`);
  }
  if (X.length !== expectedRows) {
    throw new RangeError(`${name}: expected ${expectedRows} rows, got ${X.length}`);
  }
  const k = expectedRows > 0 ? X[0].length : 0;
  for (let i = 0; i < expectedRows; i++) {
    if (!Array.isArray(X[i]) || X[i].length !== k) {
      throw new RangeError(`${name}: ragged 2-D array at row ${i}`);
    }
    for (let j = 0; j < k; j++) {
      if (typeof X[i][j] !== 'number') {
        throw new TypeError(`${name}: entry (${i}, ${j}) must be a number`);
      }
    }
  }
  return k;
}

function applyMatvecToMatrix(
  mv: (x: number[]) => number[],
  X: number[][],
  outRows: number,
  k: number
): number[][] {
  if (k === 0) return Array.from({ length: outRows }, () => []);
  const out: number[][] = Array.from({ length: outRows }, () => new Array<number>(k));
  const col = new Array<number>(X.length);
  for (let j = 0; j < k; j++) {
    for (let i = 0; i < X.length; i++) col[i] = X[i][j];
    const y = mv(col);
    for (let i = 0; i < outRows; i++) out[i][j] = y[i];
  }
  return out;
}

/**
 * Matrix-free linear operator interface matching `scipy.sparse.linalg.LinearOperator`.
 *
 * Wraps `matvec` / `rmatvec` / `matmat` / `rmatmat` callbacks with validated
 * `[rows, cols]` dimensions and supports algebraic composition (`add`,
 * `subtract`, `scale`, `negate`, `compose`, `power`, `transpose`, `adjoint`).
 */
export class LinearOperator {
  /** Operator dimensions `[rows, cols]`. */
  readonly shape: [number, number];
  /** Number of output rows. */
  readonly rows: number;
  /** Number of input columns. */
  readonly cols: number;

  private readonly _matvec: (x: number[]) => number[];
  private readonly _rmatvec?: (x: number[]) => number[];
  private readonly _matmat?: (X: number[][]) => number[][];
  private readonly _rmatmat?: (X: number[][]) => number[][];

  /**
   * Construct a `LinearOperator` from a shape and action callbacks.
   *
   * @param config - `{ shape, matvec?, rmatvec?, matmat?, rmatmat? }`.
   * @throws TypeError when `shape` is invalid or neither `matvec` nor `matmat` is supplied.
   */
  constructor(config: LinearOperatorConfig) {
    if (
      typeof config !== 'object' ||
      config === null ||
      !Array.isArray(config.shape) ||
      config.shape.length !== 2
    ) {
      throw new TypeError('LinearOperator: config must provide a [rows, cols] shape tuple');
    }
    const [rows, cols] = config.shape;
    assertSparseShape('LinearOperator', rows, cols);
    if (typeof config.matvec !== 'function' && typeof config.matmat !== 'function') {
      throw new TypeError('LinearOperator: must provide at least matvec or matmat');
    }
    this.rows = rows;
    this.cols = cols;
    this.shape = [rows, cols];

    if (typeof config.matvec === 'function') {
      this._matvec = config.matvec;
    } else {
      const mm = config.matmat as (X: number[][]) => number[][];
      this._matvec = (x: number[]) => mm(x.map((v) => [v])).map((r) => r[0]);
    }
    this._matmat = config.matmat;

    if (typeof config.rmatvec === 'function') {
      this._rmatvec = config.rmatvec;
    } else if (typeof config.rmatmat === 'function') {
      const rmm = config.rmatmat;
      this._rmatvec = (x: number[]) => rmm(x.map((v) => [v])).map((r) => r[0]);
    }
    this._rmatmat = config.rmatmat;
  }

  /** Whether this operator supports adjoint (`rmatvec` / `rmatmat`) actions. */
  get hasAdjoint(): boolean {
    return this._rmatvec !== undefined;
  }

  /** Apply `A * x` to a vector `x` of length `cols`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('LinearOperator.matvec', x, this.cols);
    const out = this._matvec(Array.from(x));
    if (!Array.isArray(out) || out.length !== this.rows) {
      throw new RangeError(
        `LinearOperator.matvec: callback returned length ${Array.isArray(out) ? out.length : -1}, expected ${this.rows}`
      );
    }
    return out;
  }

  /** Apply `A^T * x` to a vector `x` of length `rows`. */
  rmatvec(x: readonly number[]): number[] {
    if (!this._rmatvec) {
      throw new Error('LinearOperator.rmatvec: adjoint (rmatvec) is not defined for this operator');
    }
    assertVectorInput('LinearOperator.rmatvec', x, this.rows);
    const out = this._rmatvec(Array.from(x));
    if (!Array.isArray(out) || out.length !== this.cols) {
      throw new RangeError(
        `LinearOperator.rmatvec: callback returned length ${Array.isArray(out) ? out.length : -1}, expected ${this.cols}`
      );
    }
    return out;
  }

  /** Apply `A * X` to a `cols × k` matrix `X`. */
  matmat(X: number[][]): number[][] {
    const k = assertMatrixColumns('LinearOperator.matmat', X, this.cols);
    if (this._matmat) {
      return this._matmat(X);
    }
    return applyMatvecToMatrix((v) => this.matvec(v), X, this.rows, k);
  }

  /** Apply `A^T * X` to a `rows × k` matrix `X`. */
  rmatmat(X: number[][]): number[][] {
    if (!this._rmatvec) {
      throw new Error('LinearOperator.rmatmat: adjoint is not defined for this operator');
    }
    const k = assertMatrixColumns('LinearOperator.rmatmat', X, this.rows);
    if (this._rmatmat) {
      return this._rmatmat(X);
    }
    return applyMatvecToMatrix((v) => this.rmatvec(v), X, this.cols, k);
  }

  /** Return the transpose / adjoint operator `A^T` (shape `[cols, rows]`). */
  transpose(): LinearOperator {
    if (!this._rmatvec) {
      throw new Error('LinearOperator.transpose: cannot transpose operator without rmatvec');
    }
    return new LinearOperator({
      shape: [this.cols, this.rows],
      matvec: (x) => this.rmatvec(x),
      rmatvec: (x) => this.matvec(x),
      matmat: (X) => this.rmatmat(X),
      rmatmat: (X) => this.matmat(X),
    });
  }

  /** Alias for {@link transpose} (for real operators `A^H === A^T`). */
  adjoint(): LinearOperator {
    return this.transpose();
  }

  /** Return the sum operator `A + B`. */
  add(other: LinearOperatorLike): LinearOperator {
    const B = aslinearoperator(other);
    if (this.rows !== B.rows || this.cols !== B.cols) {
      throw new RangeError(
        `LinearOperator.add: shape mismatch (${this.rows}×${this.cols}) vs (${B.rows}×${B.cols})`
      );
    }
    return new LinearOperator({
      shape: [this.rows, this.cols],
      matvec: (x) => {
        const a = this.matvec(x);
        const b = B.matvec(x);
        return a.map((v, i) => v + b[i]);
      },
      rmatvec:
        this.hasAdjoint && B.hasAdjoint
          ? (x) => {
              const a = this.rmatvec(x);
              const b = B.rmatvec(x);
              return a.map((v, i) => v + b[i]);
            }
          : undefined,
    });
  }

  /** Return the difference operator `A - B`. */
  subtract(other: LinearOperatorLike): LinearOperator {
    const B = aslinearoperator(other);
    if (this.rows !== B.rows || this.cols !== B.cols) {
      throw new RangeError(
        `LinearOperator.subtract: shape mismatch (${this.rows}×${this.cols}) vs (${B.rows}×${B.cols})`
      );
    }
    return new LinearOperator({
      shape: [this.rows, this.cols],
      matvec: (x) => {
        const a = this.matvec(x);
        const b = B.matvec(x);
        return a.map((v, i) => v - b[i]);
      },
      rmatvec:
        this.hasAdjoint && B.hasAdjoint
          ? (x) => {
              const a = this.rmatvec(x);
              const b = B.rmatvec(x);
              return a.map((v, i) => v - b[i]);
            }
          : undefined,
    });
  }

  /** Return the scaled operator `alpha * A`. */
  scale(scalar: number): LinearOperator {
    if (typeof scalar !== 'number') {
      throw new TypeError(`LinearOperator.scale: scalar must be a number, got ${typeof scalar}`);
    }
    return new LinearOperator({
      shape: [this.rows, this.cols],
      matvec: (x) => this.matvec(x).map((v) => scalar * v),
      rmatvec: this.hasAdjoint ? (x) => this.rmatvec(x).map((v) => scalar * v) : undefined,
    });
  }

  /** Return the negated operator `-A`. */
  negate(): LinearOperator {
    return this.scale(-1);
  }

  /** Return the composed product operator `A * B` (`(A * B)(x) = A(B(x))`). */
  compose(other: LinearOperatorLike): LinearOperator {
    const B = aslinearoperator(other);
    if (this.cols !== B.rows) {
      throw new RangeError(
        `LinearOperator.compose: inner dimensions mismatch (${this.rows}×${this.cols}) @ (${B.rows}×${B.cols})`
      );
    }
    return new LinearOperator({
      shape: [this.rows, B.cols],
      matvec: (x) => this.matvec(B.matvec(x)),
      rmatvec: this.hasAdjoint && B.hasAdjoint ? (x) => B.rmatvec(this.rmatvec(x)) : undefined,
    });
  }

  /** Return the non-negative integer power `A^k` for a square operator. */
  power(k: number): LinearOperator {
    if (this.rows !== this.cols) {
      throw notSquareError(
        `LinearOperator.power: operator must be square, got ${this.rows}×${this.cols}`
      );
    }
    if (typeof k !== 'number' || !Number.isInteger(k) || k < 0) {
      throw new RangeError(
        `LinearOperator.power: exponent must be a non-negative integer, got ${String(k)}`
      );
    }
    const n = this.rows;
    if (k === 0) {
      return new LinearOperator({
        shape: [n, n],
        matvec: (x) => x.slice(),
        rmatvec: (x) => x.slice(),
      });
    }
    return new LinearOperator({
      shape: [n, n],
      matvec: (x) => {
        let cur = x.slice();
        for (let step = 0; step < k; step++) cur = this.matvec(cur);
        return cur;
      },
      rmatvec: this.hasAdjoint
        ? (x) => {
            let cur = x.slice();
            for (let step = 0; step < k; step++) cur = this.rmatvec(cur);
            return cur;
          }
        : undefined,
    });
  }
}

defineMatrixBrand(LinearOperator.prototype, LINEAR_OPERATOR_BRAND);

/**
 * Type guard identifying {@link LinearOperator} instances across package copies.
 *
 * @param value - Value to inspect.
 * @returns Whether `value` is a `LinearOperator`.
 */
export function isLinearOperator(value: unknown): value is LinearOperator {
  return (
    typeof value === 'object' &&
    value !== null &&
    Reflect.get(value, LINEAR_OPERATOR_BRAND) === true
  );
}

/**
 * Wrap any matrix (`SparseMatrix`, any sparse format class, `DenseMatrix`, 2-D
 * `number[][]`) or existing {@link LinearOperator} into a {@link LinearOperator}
 * without densifying sparse inputs, matching `scipy.sparse.linalg.aslinearoperator`.
 *
 * @param A - Matrix or linear operator.
 * @returns A {@link LinearOperator}.
 */
export function aslinearoperator(A: LinearOperatorLike): LinearOperator {
  if (isLinearOperator(A)) return A;

  if (isDenseMatrix(A)) {
    const rows = A.rows;
    const cols = A.cols;
    const flat = A.toFloat64Array();
    return new LinearOperator({
      shape: [rows, cols],
      matvec: (x) => {
        const y = new Array<number>(rows).fill(0);
        for (let i = 0; i < rows; i++) {
          let sum = 0;
          const base = i * cols;
          for (let j = 0; j < cols; j++) sum += flat[base + j] * x[j];
          y[i] = sum;
        }
        return y;
      },
      rmatvec: (x) => {
        const y = new Array<number>(cols).fill(0);
        for (let i = 0; i < rows; i++) {
          const xi = x[i];
          if (xi === 0) continue;
          const base = i * cols;
          for (let j = 0; j < cols; j++) y[j] += flat[base + j] * xi;
        }
        return y;
      },
    });
  }

  const csr = inputToCsrComponents(A, 'aslinearoperator');
  const { rows, cols, values, colIndices, rowPointers } = csr;
  return new LinearOperator({
    shape: [rows, cols],
    matvec: (x) => {
      const y = new Array<number>(rows).fill(0);
      for (let i = 0; i < rows; i++) {
        let sum = 0;
        for (let p = rowPointers[i]; p < rowPointers[i + 1]; p++) {
          sum += values[p] * x[colIndices[p]];
        }
        y[i] = sum;
      }
      return y;
    },
    rmatvec: (x) => {
      const y = new Array<number>(cols).fill(0);
      for (let i = 0; i < rows; i++) {
        const xi = x[i];
        if (xi === 0) continue;
        for (let p = rowPointers[i]; p < rowPointers[i + 1]; p++) {
          y[colIndices[p]] += values[p] * xi;
        }
      }
      return y;
    },
  });
}

// ============================================================================
// LaplacianNd (N-dimensional finite-difference Laplacian LinearOperator)
// ============================================================================

function compute1DLaplacianEigenvalues(n: number, bc: LaplacianBoundaryCondition): number[] {
  const out = new Array<number>(n);
  if (bc === 'neumann') {
    for (let k = 0; k < n; k++) {
      const s = Math.sin((Math.PI * k) / (2 * n));
      out[k] = -4 * s * s;
    }
  } else if (bc === 'dirichlet') {
    for (let k = 0; k < n; k++) {
      const s = Math.sin((Math.PI * (k + 1)) / (2 * (n + 1)));
      out[k] = -4 * s * s;
    }
  } else {
    // periodic
    for (let k = 0; k < n; k++) {
      const s = Math.sin((Math.PI * k) / n);
      out[k] = -4 * s * s;
    }
  }
  return out;
}

/**
 * N-dimensional discrete grid Laplacian as a matrix-free {@link LinearOperator},
 * matching `scipy.sparse.linalg.LaplacianNd`.
 *
 * Uses the negative semi-definite SciPy convention (diagonal `-2` per interior
 * axis, `+1` for nearest neighbors) with `'neumann'` (default), `'dirichlet'`,
 * or `'periodic'` boundary conditions.
 */
export class LaplacianNd extends LinearOperator {
  /** Grid shape `[n_0, n_1, ..., n_{d-1}]`. */
  readonly gridShape: readonly number[];
  /** Boundary condition along every grid axis. */
  readonly boundaryConditions: LaplacianBoundaryCondition;

  /**
   * Construct an N-dimensional Laplacian operator on a grid of shape `gridShape`.
   *
   * @param gridShape - Positive integer grid dimensions along each axis.
   * @param opts - `{ boundaryConditions?: 'neumann' | 'dirichlet' | 'periodic' }`.
   */
  constructor(gridShape: readonly number[], opts?: LaplacianNdOptions) {
    if (!Array.isArray(gridShape) || gridShape.length === 0) {
      throw new RangeError('LaplacianNd: gridShape must be a non-empty array of positive integers');
    }
    let total = 1;
    for (let d = 0; d < gridShape.length; d++) {
      const dim = gridShape[d];
      if (typeof dim !== 'number' || !Number.isInteger(dim) || dim < 1) {
        throw new RangeError(
          `LaplacianNd: gridShape[${d}] must be a positive integer, got ${String(dim)}`
        );
      }
      total *= dim;
    }
    const bc = opts?.boundaryConditions ?? 'neumann';
    if (bc !== 'neumann' && bc !== 'dirichlet' && bc !== 'periodic') {
      throw new TypeError(
        `LaplacianNd: boundaryConditions must be 'neumann', 'dirichlet', or 'periodic', got ${String(bc)}`
      );
    }

    const dims = gridShape.slice();
    const strides = new Int32Array(dims.length);
    strides[dims.length - 1] = 1;
    for (let d = dims.length - 2; d >= 0; d--) {
      strides[d] = strides[d + 1] * dims[d + 1];
    }

    const applyLaplacian = (x: number[]): number[] => {
      const y = new Array<number>(total).fill(0);
      for (let axis = 0; axis < dims.length; axis++) {
        const n = dims[axis];
        if (n === 1) {
          if (bc === 'dirichlet') {
            for (let idx = 0; idx < total; idx++) y[idx] -= 2 * x[idx];
          }
          continue;
        }
        const stride = strides[axis];
        const block = stride * n;
        for (let outer = 0; outer < total; outer += block) {
          for (let inner = 0; inner < stride; inner++) {
            const base = outer + inner;
            for (let i = 0; i < n; i++) {
              const cur = base + i * stride;
              let val = 0;
              if (bc === 'neumann') {
                const deg = (i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0);
                val = -deg * x[cur];
                if (i > 0) val += x[cur - stride];
                if (i < n - 1) val += x[cur + stride];
              } else if (bc === 'dirichlet') {
                val = -2 * x[cur];
                if (i > 0) val += x[cur - stride];
                if (i < n - 1) val += x[cur + stride];
              } else {
                // periodic
                const prev = base + ((i - 1 + n) % n) * stride;
                const next = base + ((i + 1) % n) * stride;
                val = -2 * x[cur] + x[prev] + x[next];
              }
              y[cur] += val;
            }
          }
        }
      }
      return y;
    };

    super({
      shape: [total, total],
      matvec: applyLaplacian,
      rmatvec: applyLaplacian,
    });
    this.gridShape = dims;
    this.boundaryConditions = bc;
  }

  /**
   * Return the exact analytic eigenvalues of the N-D Laplacian in ascending order.
   * When `m` is given, returns the `m` algebraically largest eigenvalues (closest to 0),
   * matching `scipy.sparse.linalg.LaplacianNd.eigenvalues(m)`.
   *
   * @param m - Optional number of largest eigenvalues to return (default: all).
   * @returns Ascending array of exact eigenvalues.
   */
  eigenvalues(m?: number): number[] {
    const N = this.rows;
    if (m !== undefined) {
      if (!Number.isInteger(m) || m < 0 || m > N) {
        throw new RangeError(
          `LaplacianNd.eigenvalues: m must be an integer in [0, ${N}], got ${String(m)}`
        );
      }
      if (m === 0) return [];
    }
    let sums = [0];
    for (const n of this.gridShape) {
      const eigs1D = compute1DLaplacianEigenvalues(n, this.boundaryConditions);
      const next: number[] = [];
      for (const s of sums) {
        for (const e of eigs1D) next.push(s + e);
      }
      sums = next;
    }
    sums.sort((a, b) => a - b);
    return m === undefined ? sums : sums.slice(N - m);
  }

  /**
   * Assemble the exact sparse matrix representation of this Laplacian as a CSR {@link SparseMatrix}.
   *
   * @returns CSR {@link SparseMatrix} of shape `N × N`.
   */
  tosparse(): SparseMatrix {
    const total = this.rows;
    const dims = this.gridShape;
    const bc = this.boundaryConditions;
    const strides = new Int32Array(dims.length);
    strides[dims.length - 1] = 1;
    for (let d = dims.length - 2; d >= 0; d--) {
      strides[d] = strides[d + 1] * dims[d + 1];
    }

    const rIdx: number[] = [];
    const cIdx: number[] = [];
    const vals: number[] = [];

    for (let axis = 0; axis < dims.length; axis++) {
      const n = dims[axis];
      if (n === 1) {
        if (bc === 'dirichlet') {
          for (let idx = 0; idx < total; idx++) {
            rIdx.push(idx);
            cIdx.push(idx);
            vals.push(-2);
          }
        }
        continue;
      }
      const stride = strides[axis];
      const block = stride * n;
      for (let outer = 0; outer < total; outer += block) {
        for (let inner = 0; inner < stride; inner++) {
          const base = outer + inner;
          for (let i = 0; i < n; i++) {
            const cur = base + i * stride;
            if (bc === 'neumann') {
              const deg = (i > 0 ? 1 : 0) + (i < n - 1 ? 1 : 0);
              rIdx.push(cur);
              cIdx.push(cur);
              vals.push(-deg);
              if (i > 0) {
                rIdx.push(cur);
                cIdx.push(cur - stride);
                vals.push(1);
              }
              if (i < n - 1) {
                rIdx.push(cur);
                cIdx.push(cur + stride);
                vals.push(1);
              }
            } else if (bc === 'dirichlet') {
              rIdx.push(cur);
              cIdx.push(cur);
              vals.push(-2);
              if (i > 0) {
                rIdx.push(cur);
                cIdx.push(cur - stride);
                vals.push(1);
              }
              if (i < n - 1) {
                rIdx.push(cur);
                cIdx.push(cur + stride);
                vals.push(1);
              }
            } else {
              const prev = base + ((i - 1 + n) % n) * stride;
              const next = base + ((i + 1) % n) * stride;
              rIdx.push(cur, cur, cur);
              cIdx.push(cur, prev, next);
              vals.push(-2, 1, 1);
            }
          }
        }
      }
    }

    const csr = tripletsToCsrComponents(total, total, rIdx, cIdx, vals);
    return new SparseMatrix(total, total, csr.values, csr.colIndices, csr.rowPointers);
  }

  /** Assemble the dense 2-D array representation of this Laplacian. */
  toarray(): number[][] {
    return this.tosparse().toArray();
  }

  /** Assemble the {@link DenseMatrix} representation of this Laplacian. */
  todense(): DenseMatrix {
    return this.tosparse().toDense();
  }
}
