/**
 * Direct Sparse Linear Algebra Solvers & Decompositions
 *
 * Implements pure-sparse (no densification) direct solvers and factorizations
 * matching `scipy.sparse.linalg`:
 * {@link SuperLU}, {@link splu}, {@link spilu}, {@link spsolve},
 * {@link spsolveTriangular}, {@link factorized}, {@link spnorm},
 * {@link sparseInv}, {@link sparseMatrixPower}, and {@link sparseExpm}.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import { sqrtOfSumSquares } from '../../types/dense/reduction.js';
import {
  cscComponentsToCsr,
  csrComponentsToCsc,
  tripletsToCsrComponents,
  type CscComponents,
  type CsrComponents,
} from '../../types/sparse-formats/format-types.js';
import {
  inputToCsrComponents,
  issparse,
  type SparseMatrixInput,
} from '../../types/sparse-formats/formats.js';
import { colamd, symamd } from './sparse-ordering.js';

/** Column permutation strategy for {@link splu}, {@link spilu}, and {@link spsolve}. */
export type PermcSpec = 'COLAMD' | 'MMD_AT_PLUS_A' | 'MMD_ATA' | 'NATURAL';

/** Transpose flag for {@link SuperLU.solve} (`'N'` = normal, `'T'`/`'H'` = transpose). */
export type SparseSolveTrans = 'N' | 'T' | 'H';

/** Options for {@link splu}, {@link spsolve}, and {@link factorized}. */
export interface SpluOptions {
  /** Column fill-reducing permutation strategy (default `'COLAMD'`). */
  permcSpec?: PermcSpec;
  /** Partial pivoting threshold in `[0, 1]` favoring diagonal entries (default `1.0`). */
  diagPivotThresh?: number;
}

/** Options for {@link spilu} (incomplete LU with dual drop tolerance and fill limit). */
export interface SpiluOptions extends SpluOptions {
  /** Drop tolerance relative to column norm (default `1e-4`). */
  dropTol?: number;
  /** Fill-factor upper bound multiplier relative to average column non-zeros (default `10`). */
  fillFactor?: number;
}

/** Options for {@link spsolveTriangular}. */
export interface SpsolveTriangularOptions {
  /** `true` for lower triangular `L x = b` (default), `false` for upper triangular `U x = b`. */
  lower?: boolean;
  /** If `true`, assume diagonal entries are identically `1` without reading them (default `false`). */
  unitDiagonal?: boolean;
}

/** Supported norm orders for {@link spnorm} (matching `scipy.sparse.linalg.norm`). */
export type SparseNormOrd = 'fro' | 1 | -1 | 'inf' | '-inf' | number;

/** Right-hand-side input accepted by sparse direct solvers: 1-D vector or 2-D multi-RHS matrix. */
export type SparseRhs =
  readonly number[] | Float64Array | ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix;

// ============================================================================
// RHS normalization & sparse triangular solve kernels
// ============================================================================

function normalizeRhs(
  name: string,
  b: SparseRhs,
  n: number
): { is1D: boolean; columns: number[][] } {
  if (b instanceof Float64Array) {
    if (b.length !== n) {
      throw new RangeError(`${name}: RHS length ${b.length} does not match matrix size ${n}`);
    }
    return { is1D: true, columns: [Array.from(b)] };
  }
  if (isDenseMatrix(b)) {
    if (b.rows !== n) {
      throw new RangeError(`${name}: RHS row count ${b.rows} does not match matrix size ${n}`);
    }
    const cols: number[][] = [];
    for (let j = 0; j < b.cols; j++) {
      const col = new Array<number>(n);
      for (let i = 0; i < n; i++) col[i] = b.get(i, j);
      cols.push(col);
    }
    return { is1D: false, columns: cols };
  }
  if (issparse(b)) {
    const bCsr = inputToCsrComponents(b, name);
    if (bCsr.rows !== n) {
      throw new RangeError(`${name}: RHS row count ${bCsr.rows} does not match matrix size ${n}`);
    }
    const cols: number[][] = Array.from({ length: bCsr.cols }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let p = bCsr.rowPointers[i]; p < bCsr.rowPointers[i + 1]; p++) {
        cols[bCsr.colIndices[p]][i] = bCsr.values[p];
      }
    }
    return { is1D: false, columns: cols };
  }
  if (!Array.isArray(b)) {
    throw new TypeError(`${name}: RHS must be a 1-D numeric array, 2-D numeric array, or matrix`);
  }
  if (b.length === 0) {
    if (n !== 0) {
      throw new RangeError(`${name}: empty RHS for ${n}×${n} matrix`);
    }
    return { is1D: true, columns: [[]] };
  }
  if (Array.isArray(b[0])) {
    const rows2d = b as ReadonlyArray<readonly number[]>;
    if (rows2d.length !== n) {
      throw new RangeError(
        `${name}: RHS row count ${rows2d.length} does not match matrix size ${n}`
      );
    }
    const nrhs = rows2d[0].length;
    const cols: number[][] = Array.from({ length: nrhs }, () => new Array<number>(n));
    for (let i = 0; i < n; i++) {
      const row = rows2d[i];
      if (!Array.isArray(row) || row.length !== nrhs) {
        throw new RangeError(`${name}: ragged 2-D RHS at row ${i}`);
      }
      for (let j = 0; j < nrhs; j++) {
        const v = row[j];
        if (typeof v !== 'number') {
          throw new TypeError(`${name}: RHS[${i}][${j}] must be a number`);
        }
        cols[j][i] = v;
      }
    }
    return { is1D: false, columns: cols };
  }
  const vec = b as readonly number[];
  if (vec.length !== n) {
    throw new RangeError(`${name}: RHS length ${vec.length} does not match matrix size ${n}`);
  }
  const col = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = vec[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${name}: RHS[${i}] must be a number`);
    }
    col[i] = v;
  }
  return { is1D: true, columns: [col] };
}

function columnsTo2D(columns: number[][], n: number): number[][] {
  const nrhs = columns.length;
  return Array.from({ length: n }, (_, i) => Array.from({ length: nrhs }, (_, j) => columns[j][i]));
}

/** Solve lower-triangular CSR system `L x = b` in place into a new vector. */
function solveLowerCsr(
  csr: CsrComponents,
  b: readonly number[],
  unitDiagonal: boolean,
  caller: string
): number[] {
  const n = csr.rows;
  const x = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let sum = b[i];
    let diag = unitDiagonal ? 1 : 0;
    const start = csr.rowPointers[i];
    const end = csr.rowPointers[i + 1];
    for (let p = start; p < end; p++) {
      const j = csr.colIndices[p];
      if (j < i) {
        sum -= csr.values[p] * x[j];
      } else if (j === i && !unitDiagonal) {
        diag = csr.values[p];
      }
    }
    if (!unitDiagonal) {
      if (diag === 0) {
        throw new Error(`${caller}: singular lower-triangular matrix (zero diagonal at row ${i})`);
      }
      x[i] = sum / diag;
    } else {
      x[i] = sum;
    }
  }
  return x;
}

/** Solve upper-triangular CSR system `U x = b` into a new vector. */
function solveUpperCsr(
  csr: CsrComponents,
  b: readonly number[],
  unitDiagonal: boolean,
  caller: string
): number[] {
  const n = csr.rows;
  const x = new Array<number>(n);
  for (let i = n - 1; i >= 0; i--) {
    let sum = b[i];
    let diag = unitDiagonal ? 1 : 0;
    const start = csr.rowPointers[i];
    const end = csr.rowPointers[i + 1];
    for (let p = start; p < end; p++) {
      const j = csr.colIndices[p];
      if (j > i) {
        sum -= csr.values[p] * x[j];
      } else if (j === i && !unitDiagonal) {
        diag = csr.values[p];
      }
    }
    if (!unitDiagonal) {
      if (diag === 0) {
        throw new Error(`${caller}: singular upper-triangular matrix (zero diagonal at row ${i})`);
      }
      x[i] = sum / diag;
    } else {
      x[i] = sum;
    }
  }
  return x;
}

/**
 * Solve a sparse triangular system `A x = b` directly on CSR storage without
 * densifying `A`, matching `scipy.sparse.linalg.spsolve_triangular`.
 *
 * @param A - Square triangular sparse (or dense) matrix.
 * @param b - Right-hand side vector (1-D) or matrix of RHS columns (2-D).
 * @param opts - `{ lower?: boolean, unitDiagonal?: boolean }`.
 * @returns Solution vector (`number[]`) for 1-D `b`, or 2-D matrix (`number[][]`) for 2-D `b`.
 */
export function spsolveTriangular(
  A: SparseMatrixInput,
  b: readonly number[] | Float64Array,
  opts?: SpsolveTriangularOptions
): number[];
export function spsolveTriangular(
  A: SparseMatrixInput,
  b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix,
  opts?: SpsolveTriangularOptions
): number[][];
export function spsolveTriangular(
  A: SparseMatrixInput,
  b: SparseRhs,
  opts?: SpsolveTriangularOptions
): number[] | number[][];
export function spsolveTriangular(
  A: SparseMatrixInput,
  b: SparseRhs,
  opts?: SpsolveTriangularOptions
): number[] | number[][] {
  const csr = inputToCsrComponents(A, 'spsolveTriangular');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`spsolveTriangular: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  const lower = opts?.lower ?? true;
  const unitDiagonal = opts?.unitDiagonal ?? false;
  const { is1D, columns } = normalizeRhs('spsolveTriangular', b, n);

  if (n === 0) {
    return is1D ? [] : [];
  }

  const solved = columns.map((col) =>
    lower
      ? solveLowerCsr(csr, col, unitDiagonal, 'spsolveTriangular')
      : solveUpperCsr(csr, col, unitDiagonal, 'spsolveTriangular')
  );
  return is1D ? solved[0] : columnsTo2D(solved, n);
}

// ============================================================================
// SuperLU Factor Object & Gilbert-Peierls Left-Looking Sparse LU / ILUTP
// ============================================================================

/**
 * Sparse LU (or incomplete LU) factorization object returned by {@link splu} and
 * {@link spilu}, matching `scipy.sparse.linalg.SuperLU`.
 *
 * Satisfies `P_r * A * P_c = L * U` (exact for `splu`, approximate for `spilu`), where:
 * - `(P_r * v)[permR[i]] = v[i]` (row `i` of `A` maps to row `permR[i]` of `L * U`)
 * - `(P_c * v)[i] = v[permC[i]]` (column `i` of `A` maps to column `permC[i]` of `L * U`)
 */
export class SuperLU {
  /** Unit lower-triangular sparse factor `L`. */
  readonly L: SparseMatrix;
  /** Upper-triangular sparse factor `U`. */
  readonly U: SparseMatrix;
  /** Row permutation vector `permR` matching SciPy `SuperLU.perm_r`. */
  readonly permR: number[];
  /** Column permutation vector `permC` matching SciPy `SuperLU.perm_c`. */
  readonly permC: number[];
  /** Matrix dimensions `[n, n]`. */
  readonly shape: [number, number];

  private readonly _lCsr: CsrComponents;
  private readonly _uCsr: CsrComponents;
  private _ltCsr?: CsrComponents;
  private _utCsr?: CsrComponents;

  /**
   * Construct a `SuperLU` factor object from its sparse factors and permutations.
   *
   * @param L - Unit lower-triangular sparse matrix.
   * @param U - Upper-triangular sparse matrix.
   * @param permR - Inverse row permutation array.
   * @param permC - Inverse column permutation array.
   */
  constructor(L: SparseMatrix, U: SparseMatrix, permR: number[], permC: number[]) {
    this.L = L;
    this.U = U;
    this.permR = permR.slice();
    this.permC = permC.slice();
    this.shape = [L.rows, L.cols];
    const lRaw = L.getCSR();
    const uRaw = U.getCSR();
    this._lCsr = {
      rows: L.rows,
      cols: L.cols,
      values: lRaw.values,
      colIndices: lRaw.colIndices,
      rowPointers: lRaw.rowPointers,
    };
    this._uCsr = {
      rows: U.rows,
      cols: U.cols,
      values: uRaw.values,
      colIndices: uRaw.colIndices,
      rowPointers: uRaw.rowPointers,
    };
  }

  /** Combined number of non-zeros in `L` and `U`. */
  get nnz(): number {
    return this.L.nnz + this.U.nnz;
  }

  private getTransposedFactors(): { lt: CsrComponents; ut: CsrComponents } {
    if (!this._ltCsr) {
      const lT = this.L.transpose().getCSR();
      this._ltCsr = {
        rows: this.L.cols,
        cols: this.L.rows,
        values: lT.values,
        colIndices: lT.colIndices,
        rowPointers: lT.rowPointers,
      };
    }
    if (!this._utCsr) {
      const uT = this.U.transpose().getCSR();
      this._utCsr = {
        rows: this.U.cols,
        cols: this.U.rows,
        values: uT.values,
        colIndices: uT.colIndices,
        rowPointers: uT.rowPointers,
      };
    }
    return { lt: this._ltCsr, ut: this._utCsr };
  }

  /**
   * Solve `A x = b` (`trans = 'N'`, default) or `A^T x = b` (`trans = 'T' | 'H'`)
   * using the cached sparse `L`, `U` factors.
   *
   * @param b - Right-hand side vector (1-D) or multi-RHS matrix (2-D).
   * @param trans - `'N'` (default), `'T'`, or `'H'`.
   * @returns Solution vector (`number[]`) for 1-D `b`, or 2-D matrix (`number[][]`) for 2-D `b`.
   */
  solve(b: readonly number[] | Float64Array, trans?: SparseSolveTrans): number[];
  solve(
    b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix,
    trans?: SparseSolveTrans
  ): number[][];
  solve(b: SparseRhs, trans?: SparseSolveTrans): number[] | number[][];
  solve(b: SparseRhs, trans: SparseSolveTrans = 'N'): number[] | number[][] {
    if (trans !== 'N' && trans !== 'T' && trans !== 'H') {
      throw new TypeError(`SuperLU.solve: trans must be 'N', 'T', or 'H', got ${String(trans)}`);
    }
    const n = this.shape[0];
    const { is1D, columns } = normalizeRhs('SuperLU.solve', b, n);
    if (n === 0) return is1D ? [] : [];

    const solveOne = (rhs: number[]): number[] => {
      if (trans === 'N') {
        // Pr * A * Pc = L * U  =>  L U (Pc^T x) = Pr b
        const pb = new Array<number>(n);
        for (let i = 0; i < n; i++) pb[this.permR[i]] = rhs[i];
        const z = solveLowerCsr(this._lCsr, pb, true, 'SuperLU.solve');
        const y = solveUpperCsr(this._uCsr, z, false, 'SuperLU.solve');
        const x = new Array<number>(n);
        for (let i = 0; i < n; i++) x[i] = y[this.permC[i]];
        return x;
      }
      // A^T x = b  =>  U^T L^T (Pr x) = Pc^T b
      const { lt, ut } = this.getTransposedFactors();
      const cb = new Array<number>(n);
      for (let i = 0; i < n; i++) cb[this.permC[i]] = rhs[i];
      const z = solveLowerCsr(ut, cb, false, 'SuperLU.solve');
      const y = solveUpperCsr(lt, z, true, 'SuperLU.solve');
      const x = new Array<number>(n);
      for (let i = 0; i < n; i++) x[i] = y[this.permR[i]];
      return x;
    };

    const solved = columns.map(solveOne);
    return is1D ? solved[0] : columnsTo2D(solved, n);
  }
}

/**
 * Iterative DFS reachability in lower-triangular CSC factor `L` from non-zeros of `A[:, col]`.
 * Writes topological order into `xi[top..n-1]` and returns `top`.
 */
function sparseReach(
  lColPtr: number[],
  lRowIdx: number[],
  aCsc: CscComponents,
  col: number,
  pinv: Int32Array,
  xi: Int32Array,
  marked: Uint8Array,
  pStack: Int32Array
): number {
  const n = aCsc.rows;
  let top = n;

  for (let p = aCsc.colPointers[col]; p < aCsc.colPointers[col + 1]; p++) {
    const startRow = aCsc.rowIndices[p];
    if (marked[startRow]) continue;

    // Iterative DFS starting from startRow (stored in xi[0..head])
    let head = 0;
    xi[0] = startRow;
    while (head >= 0) {
      const j = xi[head];
      const jnew = pinv[j];
      if (!marked[j]) {
        marked[j] = 1;
        pStack[head] = jnew < 0 ? 0 : lColPtr[jnew];
      }
      let done = true;
      if (jnew >= 0) {
        const pEnd = lColPtr[jnew + 1];
        for (let lp = pStack[head]; lp < pEnd; lp++) {
          const i = lRowIdx[lp];
          if (marked[i]) continue;
          pStack[head] = lp + 1;
          xi[++head] = i;
          done = false;
          break;
        }
      }
      if (done) {
        head--;
        xi[--top] = j;
      }
    }
  }

  for (let p = top; p < n; p++) {
    marked[xi[p]] = 0;
  }
  return top;
}

/**
 * Core Gilbert–Peierls left-looking sparse LU / ILUTP factorization on CSC.
 * When `dropTol === 0` and `maxColFill === Infinity`, computes exact sparse LU.
 */
function sparseLuKernel(
  A: SparseMatrixInput,
  caller: string,
  permcSpec: PermcSpec,
  diagPivotThresh: number,
  dropTol: number,
  fillFactor: number
): SuperLU {
  const csr = inputToCsrComponents(A, caller);
  if (csr.rows !== csr.cols) {
    throw notSquareError(`${caller}: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) {
    return new SuperLU(SparseMatrix.zeros(0, 0), SparseMatrix.zeros(0, 0), [], []);
  }
  if (
    typeof diagPivotThresh !== 'number' ||
    Number.isNaN(diagPivotThresh) ||
    diagPivotThresh < 0 ||
    diagPivotThresh > 1
  ) {
    throw new RangeError(
      `${caller}: diagPivotThresh must be in [0, 1], got ${String(diagPivotThresh)}`
    );
  }

  // Column ordering q: column `col = q[k]` is processed at step k
  let q: number[];
  if (permcSpec === 'NATURAL') {
    q = Array.from({ length: n }, (_, k) => k);
  } else if (permcSpec === 'MMD_AT_PLUS_A') {
    q = symamd(A);
  } else if (permcSpec === 'COLAMD' || permcSpec === 'MMD_ATA') {
    q = colamd(A);
  } else {
    throw new TypeError(
      `${caller}: permcSpec must be 'COLAMD', 'MMD_AT_PLUS_A', 'MMD_ATA', or 'NATURAL', got ${String(permcSpec)}`
    );
  }

  const aCsc = csrComponentsToCsc(csr);
  const avgColNnz = Math.max(1, Math.ceil(aCsc.values.length / n));
  const maxColFill = Number.isFinite(fillFactor)
    ? Math.max(1, Math.ceil(fillFactor * avgColNnz))
    : Infinity;

  const lVals: number[] = [];
  const lRows: number[] = [];
  const lPtr: number[] = new Array<number>(n + 1).fill(0);

  const uVals: number[] = [];
  const uRows: number[] = [];
  const uPtr: number[] = new Array<number>(n + 1).fill(0);

  const pinv = new Int32Array(n).fill(-1);
  const x = new Float64Array(n);
  const xi = new Int32Array(n);
  const marked = new Uint8Array(n);
  const pStack = new Int32Array(n);

  for (let k = 0; k < n; k++) {
    lPtr[k] = lVals.length;
    uPtr[k] = uVals.length;
    const col = q[k];

    // Sparse triangular solve L * x = A[:, col] over reachable nodes xi[top..n-1]
    const top = sparseReach(lPtr, lRows, aCsc, col, pinv, xi, marked, pStack);
    for (let p = top; p < n; p++) x[xi[p]] = 0;

    let colNormSq = 0;
    for (let p = aCsc.colPointers[col]; p < aCsc.colPointers[col + 1]; p++) {
      const val = aCsc.values[p];
      x[aCsc.rowIndices[p]] = val;
      colNormSq += val * val;
    }
    const colNorm = Math.sqrt(colNormSq);

    for (let px = top; px < n; px++) {
      const j = xi[px];
      const J = pinv[j];
      if (J < 0) continue;
      // L[:, J] has L(J, J) = 1 at lPtr[J]
      const xj = x[j];
      if (xj === 0) continue;
      for (let lp = lPtr[J] + 1; lp < lPtr[J + 1]; lp++) {
        x[lRows[lp]] -= lVals[lp] * xj;
      }
    }

    // Separate already-pivotal entries (U) and unpivoted candidates (L + pivot)
    let ipiv = -1;
    let maxAbs = -1;
    const uCand: Array<{ row: number; val: number }> = [];
    for (let px = top; px < n; px++) {
      const i = xi[px];
      const val = x[i];
      if (pinv[i] < 0) {
        const av = Math.abs(val);
        if (Number.isNaN(av)) {
          throw new Error(
            `${caller}: encountered NaN during sparse LU factorization at column ${k}`
          );
        }
        if (av > maxAbs) {
          maxAbs = av;
          ipiv = i;
        }
      } else if (val !== 0) {
        uCand.push({ row: pinv[i], val });
      }
    }

    if (ipiv === -1 || maxAbs === 0) {
      throw new Error(`${caller}: matrix is singular (zero pivot at column ${k})`);
    }

    // Prefer diagonal entry if within diagPivotThresh of maxAbs
    if (pinv[col] < 0) {
      const diagAbs = Math.abs(x[col]);
      if (diagAbs > 0 && diagAbs >= diagPivotThresh * maxAbs) {
        ipiv = col;
      }
    }

    const pivot = x[ipiv];
    pinv[ipiv] = k;

    // Apply drop tolerance / fill cap to off-diagonal U entries (no-op when exact LU)
    if (dropTol > 0 || Number.isFinite(maxColFill)) {
      const uThresh = dropTol * colNorm;
      const keptU = uCand.filter((e) => Math.abs(e.val) >= uThresh);
      if (keptU.length > maxColFill) {
        keptU.sort((a, b) => Math.abs(b.val) - Math.abs(a.val));
        keptU.length = maxColFill;
      }
      keptU.sort((a, b) => a.row - b.row);
      for (const e of keptU) {
        uRows.push(e.row);
        uVals.push(e.val);
      }
    } else {
      uCand.sort((a, b) => a.row - b.row);
      for (const e of uCand) {
        uRows.push(e.row);
        uVals.push(e.val);
      }
    }
    // Pivot U[k, k] is always placed last in column k
    uRows.push(k);
    uVals.push(pivot);

    // L[ipiv, k] = 1 is placed first in column k (before row-index remapping)
    lRows.push(ipiv);
    lVals.push(1);

    const lCand: Array<{ row: number; val: number }> = [];
    for (let px = top; px < n; px++) {
      const i = xi[px];
      if (pinv[i] < 0) {
        const lik = x[i] / pivot;
        if (lik !== 0) {
          lCand.push({ row: i, val: lik });
        }
      }
      x[i] = 0;
    }

    if (dropTol > 0 || Number.isFinite(maxColFill)) {
      const keptL = lCand.filter((e) => Math.abs(e.val) >= dropTol);
      if (keptL.length > maxColFill) {
        keptL.sort((a, b) => Math.abs(b.val) - Math.abs(a.val));
        keptL.length = maxColFill;
      }
      for (const e of keptL) {
        lRows.push(e.row);
        lVals.push(e.val);
      }
    } else {
      for (const e of lCand) {
        lRows.push(e.row);
        lVals.push(e.val);
      }
    }
  }

  lPtr[n] = lVals.length;
  uPtr[n] = uVals.length;

  // Remap unpermuted row indices of L through final pinv
  const lRowsMapped = new Int32Array(lRows.length);
  for (let p = 0; p < lRows.length; p++) {
    lRowsMapped[p] = pinv[lRows[p]];
  }

  const lCsr = cscComponentsToCsr({
    rows: n,
    cols: n,
    values: new Float64Array(lVals),
    rowIndices: lRowsMapped,
    colPointers: new Int32Array(lPtr),
  });
  const uCsr = cscComponentsToCsr({
    rows: n,
    cols: n,
    values: new Float64Array(uVals),
    rowIndices: new Int32Array(uRows),
    colPointers: new Int32Array(uPtr),
  });

  const L = new SparseMatrix(n, n, lCsr.values, lCsr.colIndices, lCsr.rowPointers);
  const U = new SparseMatrix(n, n, uCsr.values, uCsr.colIndices, uCsr.rowPointers);

  // permR = pinv (row i -> permR[i]); permC = inv(q) (col q[k] -> k)
  const permR = Array.from(pinv);
  const permC = new Array<number>(n);
  for (let k = 0; k < n; k++) permC[q[k]] = k;

  return new SuperLU(L, U, permR, permC);
}

/**
 * Compute the sparse LU decomposition of a square sparse matrix `A` via
 * Gilbert–Peierls left-looking factorization with partial pivoting and
 * fill-reducing column ordering, matching `scipy.sparse.linalg.splu`.
 *
 * @param A - Square non-singular sparse (or dense) matrix.
 * @param opts - Optional `{ permcSpec?, diagPivotThresh? }`.
 * @returns A {@link SuperLU} factorization object with `.L`, `.U`, `.permR`, `.permC`, and `.solve(b)`.
 */
export function splu(A: SparseMatrixInput, opts?: SpluOptions): SuperLU {
  return sparseLuKernel(
    A,
    'splu',
    opts?.permcSpec ?? 'COLAMD',
    opts?.diagPivotThresh ?? 1.0,
    0,
    Infinity
  );
}

/**
 * Compute an incomplete sparse LU factorization (ILUTP) with dual drop tolerance
 * and fill-factor cap, matching `scipy.sparse.linalg.spilu`.
 *
 * @param A - Square sparse (or dense) matrix.
 * @param opts - `{ dropTol?: number, fillFactor?: number, permcSpec?: PermcSpec, diagPivotThresh?: number }`.
 * @returns A {@link SuperLU} preconditioner object whose `.solve(b)` approximates `A⁻¹ b`.
 */
export function spilu(A: SparseMatrixInput, opts?: SpiluOptions): SuperLU {
  const dropTol = opts?.dropTol ?? 1e-4;
  const fillFactor = opts?.fillFactor ?? 10;
  if (typeof dropTol !== 'number' || Number.isNaN(dropTol) || dropTol < 0) {
    throw new RangeError(`spilu: dropTol must be >= 0, got ${String(dropTol)}`);
  }
  if (typeof fillFactor !== 'number' || Number.isNaN(fillFactor) || fillFactor <= 0) {
    throw new RangeError(`spilu: fillFactor must be > 0, got ${String(fillFactor)}`);
  }
  return sparseLuKernel(
    A,
    'spilu',
    opts?.permcSpec ?? 'COLAMD',
    opts?.diagPivotThresh ?? 0.1,
    dropTol,
    fillFactor
  );
}

/**
 * Solve the sparse linear system `A x = b` directly via sparse LU factorization
 * without densifying `A`, matching `scipy.sparse.linalg.spsolve`.
 *
 * @param A - Square non-singular sparse (or dense) matrix.
 * @param b - Right-hand side vector (1-D) or matrix of RHS columns (2-D).
 * @param opts - Optional `{ permcSpec?, diagPivotThresh? }`.
 * @returns Solution vector (`number[]`) for 1-D `b`, or 2-D matrix (`number[][]`) for 2-D `b`.
 */
export function spsolve(
  A: SparseMatrixInput,
  b: readonly number[] | Float64Array,
  opts?: SpluOptions
): number[];
export function spsolve(
  A: SparseMatrixInput,
  b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix,
  opts?: SpluOptions
): number[][];
export function spsolve(
  A: SparseMatrixInput,
  b: SparseRhs,
  opts?: SpluOptions
): number[] | number[][];
export function spsolve(
  A: SparseMatrixInput,
  b: SparseRhs,
  opts?: SpluOptions
): number[] | number[][] {
  return splu(A, opts).solve(b);
}

/**
 * Pre-factorize a square sparse matrix `A` once and return a reusable solve
 * closure `(b, trans?) => x`, matching `scipy.sparse.linalg.factorized`.
 *
 * @param A - Square non-singular sparse (or dense) matrix.
 * @param opts - Optional `{ permcSpec?, diagPivotThresh? }`.
 * @returns A closure solving `A x = b` (or `A^T x = b`) using the cached sparse LU factors.
 */
export function factorized(
  A: SparseMatrixInput,
  opts?: SpluOptions
): {
  (b: readonly number[] | Float64Array, trans?: SparseSolveTrans): number[];
  (
    b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix,
    trans?: SparseSolveTrans
  ): number[][];
  (b: SparseRhs, trans?: SparseSolveTrans): number[] | number[][];
} {
  const lu = splu(A, opts);
  function solveFn(b: readonly number[] | Float64Array, trans?: SparseSolveTrans): number[];
  function solveFn(
    b: ReadonlyArray<readonly number[]> | DenseMatrix | SparseMatrix,
    trans?: SparseSolveTrans
  ): number[][];
  function solveFn(b: SparseRhs, trans?: SparseSolveTrans): number[] | number[][];
  function solveFn(b: SparseRhs, trans: SparseSolveTrans = 'N'): number[] | number[][] {
    return lu.solve(b, trans);
  }
  return solveFn;
}

// ============================================================================
// Sparse Norm, Inverse, Power, and Padé Expm
// ============================================================================

/**
 * Compute a matrix norm of a sparse matrix without densifying, matching
 * `scipy.sparse.linalg.norm`.
 *
 * Supported `ord` values:
 * - `'fro'` (default): Frobenius norm
 * - `1`: maximum absolute column sum
 * - `-1`: minimum absolute column sum
 * - `Infinity` or `'inf'`: maximum absolute row sum
 * - `-Infinity` or `'-inf'`: minimum absolute row sum
 *
 * @param A - Input sparse (or dense) matrix.
 * @param ord - Norm order (default `'fro'`).
 * @returns Scalar matrix norm.
 */
export function spnorm(A: SparseMatrixInput, ord: SparseNormOrd = 'fro'): number {
  const csr = inputToCsrComponents(A, 'spnorm');
  const { rows, cols, values, colIndices, rowPointers } = csr;
  if (rows === 0 || cols === 0) return 0;

  // Propagate NaN consistently across all norm orders
  for (let k = 0; k < values.length; k++) {
    if (Number.isNaN(values[k])) return NaN;
  }

  if (ord === 'fro') {
    let sumSq = 0;
    for (let k = 0; k < values.length; k++) {
      sumSq += values[k] * values[k];
    }
    return sqrtOfSumSquares(sumSq, () => values);
  }

  if (ord === 1 || ord === -1) {
    const colSums = new Float64Array(cols);
    for (let k = 0; k < values.length; k++) {
      colSums[colIndices[k]] += Math.abs(values[k]);
    }
    if (ord === 1) {
      let maxVal = 0;
      for (let j = 0; j < cols; j++) if (colSums[j] > maxVal) maxVal = colSums[j];
      return maxVal;
    }
    let minVal = Infinity;
    for (let j = 0; j < cols; j++) if (colSums[j] < minVal) minVal = colSums[j];
    return minVal;
  }

  if (ord === Infinity || ord === 'inf' || ord === -Infinity || ord === '-inf') {
    const isMax = ord === Infinity || ord === 'inf';
    let best = isMax ? 0 : Infinity;
    for (let i = 0; i < rows; i++) {
      let rowSum = 0;
      for (let p = rowPointers[i]; p < rowPointers[i + 1]; p++) {
        rowSum += Math.abs(values[p]);
      }
      if (isMax) {
        if (rowSum > best) best = rowSum;
      } else if (rowSum < best) {
        best = rowSum;
      }
    }
    return best;
  }

  throw new RangeError(
    `spnorm: unsupported norm order '${String(ord)}' (expected 'fro', 1, -1, Infinity/'inf', or -Infinity/'-inf')`
  );
}

/**
 * Compute the inverse of a square sparse matrix via sparse LU column solves,
 * matching `scipy.sparse.linalg.inv`.
 *
 * @param A - Square non-singular sparse (or dense) matrix.
 * @returns Inverse matrix `A⁻¹` as a CSR {@link SparseMatrix}.
 */
export function sparseInv(A: SparseMatrixInput): SparseMatrix {
  const csr = inputToCsrComponents(A, 'sparseInv');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`sparseInv: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) return SparseMatrix.zeros(0, 0);
  const lu = splu(A);
  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];
  const e = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    e[j] = 1;
    const col = lu.solve(e);
    e[j] = 0;
    for (let i = 0; i < n; i++) {
      if (col[i] !== 0) {
        rIdx.push(i);
        cIdx.push(j);
        vals.push(col[i]);
      }
    }
  }
  const invCsr = tripletsToCsrComponents(n, n, rIdx, cIdx, vals);
  return new SparseMatrix(n, n, invCsr.values, invCsr.colIndices, invCsr.rowPointers);
}

/**
 * Raise a square sparse matrix `A` to an integer power `k` by sparse binary
 * exponentiation without densifying, matching `scipy.sparse.linalg.matrix_power`.
 *
 * Supports `k = 0` (identity), `k > 0`, and `k < 0` (via {@link sparseInv}).
 *
 * @param A - Square sparse (or dense) matrix.
 * @param power - Integer exponent.
 * @returns `A^power` as a CSR {@link SparseMatrix}.
 */
export function sparseMatrixPower(A: SparseMatrixInput, power: number): SparseMatrix {
  const csr = inputToCsrComponents(A, 'sparseMatrixPower');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`sparseMatrixPower: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  if (typeof power !== 'number' || !Number.isInteger(power)) {
    throw new TypeError(`sparseMatrixPower: power must be an integer, got ${String(power)}`);
  }
  const n = csr.rows;
  if (power === 0) return SparseMatrix.identity(n);

  let base =
    power < 0 ? sparseInv(A) : new SparseMatrix(n, n, csr.values, csr.colIndices, csr.rowPointers);
  let exp = Math.abs(power);
  let result = SparseMatrix.identity(n);
  let hasResult = false;

  while (exp > 0) {
    if ((exp & 1) === 1) {
      result = hasResult ? result.multiply(base) : base;
      hasResult = true;
    }
    exp = Math.floor(exp / 2);
    if (exp > 0) {
      base = base.multiply(base);
    }
  }
  return result;
}

// Padé [13/13] coefficients from Higham (2005) / Al-Mohy & Higham (2009)
const PADE13_B = [
  64764752532480000, 32382376266240000, 7771770303897600, 1187353796428800, 129060195264000,
  10559470521600, 670442572800, 33522128640, 1323241920, 40840800, 960960, 16380, 182, 1,
] as const;

const THETA_13 = 5.371920351148152;

/**
 * Compute the matrix exponential `exp(A)` of a square sparse matrix using
 * Higham's scaling-and-squaring `[13/13]` Padé approximant on sparse storage
 * (`splu` solve + sparse multiplications), matching `scipy.sparse.linalg.expm`.
 *
 * @param A - Square sparse (or dense) matrix.
 * @returns `exp(A)` as a CSR {@link SparseMatrix}.
 */
export function sparseExpm(A: SparseMatrixInput): SparseMatrix {
  const csr = inputToCsrComponents(A, 'sparseExpm');
  if (csr.rows !== csr.cols) {
    throw notSquareError(`sparseExpm: matrix must be square, got ${csr.rows}×${csr.cols}`);
  }
  const n = csr.rows;
  if (n === 0) return SparseMatrix.zeros(0, 0);

  const norm1 = spnorm(A, 1);
  if (Number.isNaN(norm1)) {
    throw new Error('sparseExpm: input matrix contains NaN');
  }
  if (!Number.isFinite(norm1)) {
    throw new Error('sparseExpm: input matrix contains a non-finite value');
  }
  if (norm1 === 0) return SparseMatrix.identity(n);

  const s = Math.max(0, Math.ceil(Math.log2(norm1 / THETA_13)));
  const scaleFactor = Math.pow(2, -s);
  const As = new SparseMatrix(n, n, csr.values, csr.colIndices, csr.rowPointers).scale(scaleFactor);
  const I = SparseMatrix.identity(n);

  const A2 = As.multiply(As);
  const A4 = A2.multiply(A2);
  const A6 = A4.multiply(A2);

  // U = As * (A6 * (b13 A6 + b11 A4 + b9 A2) + b7 A6 + b5 A4 + b3 A2 + b1 I)
  const uHigh = A6.scale(PADE13_B[13]).add(A4.scale(PADE13_B[11])).add(A2.scale(PADE13_B[9]));
  const uLow = A6.scale(PADE13_B[7])
    .add(A4.scale(PADE13_B[5]))
    .add(A2.scale(PADE13_B[3]))
    .add(I.scale(PADE13_B[1]));
  const U = As.multiply(A6.multiply(uHigh).add(uLow));

  // V = A6 * (b12 A6 + b10 A4 + b8 A2) + b6 A6 + b4 A4 + b2 A2 + b0 I
  const vHigh = A6.scale(PADE13_B[12]).add(A4.scale(PADE13_B[10])).add(A2.scale(PADE13_B[8]));
  const vLow = A6.scale(PADE13_B[6])
    .add(A4.scale(PADE13_B[4]))
    .add(A2.scale(PADE13_B[2]))
    .add(I.scale(PADE13_B[0]));
  const V = A6.multiply(vHigh).add(vLow);

  // Solve (V - U) * R = (V + U) column-by-column via sparse LU
  const denom = V.subtract(U);
  const numer = V.add(U);
  const lu = splu(denom);
  const numerCsc = csrComponentsToCsc(inputToCsrComponents(numer, 'sparseExpm'));

  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];
  const rhs = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    for (let p = numerCsc.colPointers[j]; p < numerCsc.colPointers[j + 1]; p++) {
      rhs[numerCsc.rowIndices[p]] = numerCsc.values[p];
    }
    const sol = lu.solve(rhs);
    for (let p = numerCsc.colPointers[j]; p < numerCsc.colPointers[j + 1]; p++) {
      rhs[numerCsc.rowIndices[p]] = 0;
    }
    for (let i = 0; i < n; i++) {
      if (sol[i] !== 0) {
        rIdx.push(i);
        cIdx.push(j);
        vals.push(sol[i]);
      }
    }
  }
  const rCsr = tripletsToCsrComponents(n, n, rIdx, cIdx, vals);
  let R = new SparseMatrix(n, n, rCsr.values, rCsr.colIndices, rCsr.rowPointers);

  for (let k = 0; k < s; k++) {
    R = R.multiply(R);
  }
  return R;
}
