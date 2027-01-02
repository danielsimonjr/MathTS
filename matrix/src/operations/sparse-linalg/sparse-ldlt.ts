/**
 * Sparse Symmetric Indefinite `LDL^T` Factorization with Inertia
 *
 * Implements a pure-sparse symmetric indefinite factorization
 *
 *     P A P^T = L D L^T
 *
 * using Bunch-Kaufman partial pivoting with 1×1 and 2×2 diagonal blocks,
 * fill-reducing ordering (`SYMAMD`, `SYMRCM`, or `NATURAL`), and exact
 * inertia counts `(positive, negative, zero)`.
 *
 * References:
 * - J. R. Bunch and L. Kaufman, "Some stable methods for calculating inertia
 *   and solving symmetric linear systems," Mathematics of Computation,
 *   31(137):163-179, 1977.
 * - I. S. Duff and J. K. Reid, "The multifrontal solution of indefinite sparse
 *   symmetric linear equations," ACM Transactions on Mathematical Software,
 *   9(3):302-325, 1983.
 * - T. A. Davis, Direct Methods for Sparse Linear Systems, SIAM, 2006.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import { tripletsToCsrComponents } from '../../types/sparse-formats/format-types.js';
import {
  inputToCsrComponents,
  issparse,
  type SparseMatrixInput,
} from '../../types/sparse-formats/formats.js';
import type { SparseRhs } from './sparse-direct.js';
import { symamd, symrcm } from './sparse-ordering.js';

/** Default Bunch-Kaufman pivoting constant: `(1 + sqrt(17)) / 8`. */
const DEFAULT_PIVOT_THRESHOLD = (1 + Math.sqrt(17)) / 8;

/** Default zero-pivot tolerance relative to `||A||_max`. */
const DEFAULT_ZERO_PIVOT_TOL = 1e-14;

/** Default tolerance for optional symmetry verification. */
const DEFAULT_SYMMETRY_TOL = 1e-12;

/** Fill-reducing symmetric ordering strategy for {@link spldlt}. */
export type SparseLdltOrdering = 'SYMAMD' | 'SYMRCM' | 'NATURAL';

/** Options for {@link spldlt} and {@link spsolveSymmetric}. */
export interface SparseLdltOptions {
  /** Symmetric fill-reducing ordering (default `'SYMAMD'`). */
  ordering?: SparseLdltOrdering;
  /** Bunch-Kaufman pivoting threshold in `(0, 1]` (default `(1 + sqrt(17)) / 8`). */
  pivotThreshold?: number;
  /** Relative tolerance below which a pivot is treated as zero (default `1e-14`). */
  zeroPivotTol?: number;
  /** If `true`, verify that `A` is symmetric within `symmetryTol` (default `false`). */
  checkSymmetry?: boolean;
  /** Absolute/relative tolerance used when `checkSymmetry` is `true` (default `1e-12`). */
  symmetryTol?: number;
}

/** Pivot sign counts of a symmetric matrix `A = L D L^T` (Sylvester's law of inertia). */
export interface SparseInertia {
  /** Number of strictly positive eigenvalues of `D`. */
  readonly positive: number;
  /** Number of strictly negative eigenvalues of `D`. */
  readonly negative: number;
  /** Number of zero pivots (rank deficiency). */
  readonly zero: number;
}

interface PivotBlock {
  start: number;
  size: 1 | 2;
  d11: number;
  d21: number;
  d22: number;
  singular: boolean;
}

function getSym(cols: Map<number, number>[], i: number, j: number): number {
  if (i >= j) {
    return cols[j].get(i) ?? 0;
  }
  return cols[i].get(j) ?? 0;
}

function setSym(cols: Map<number, number>[], i: number, j: number, val: number): void {
  const row = i >= j ? i : j;
  const col = i >= j ? j : i;
  if (val === 0) {
    cols[col].delete(row);
  } else {
    cols[col].set(row, val);
  }
}

function swapActive(
  active: Map<number, number>[],
  lRows: Map<number, number>[],
  perm: Int32Array,
  n: number,
  k: number,
  a: number,
  b: number
): void {
  if (a === b) return;
  const r = a < b ? a : b;
  const p = a < b ? b : a;

  // Swap permutation entries
  const tmpP = perm[r];
  perm[r] = perm[p];
  perm[p] = tmpP;

  // Swap already-computed rows of L (columns 0..k-1)
  if (k > 0) {
    const tmpRow = lRows[r];
    lRows[r] = lRows[p];
    lRows[p] = tmpRow;
  }

  // Symmetric swap of rows/cols r and p within the active submatrix [k..n-1]
  // Collect all indices touching r or p in [k..n-1]
  const indices = new Set<number>();
  for (let i = k; i < n; i++) {
    if (i === r || i === p) continue;
    if (getSym(active, r, i) !== 0 || getSym(active, p, i) !== 0) {
      indices.add(i);
    }
  }

  const arr = getSym(active, r, r);
  const app = getSym(active, p, p);
  const apr = getSym(active, p, r);

  setSym(active, r, r, app);
  setSym(active, p, p, arr);
  setSym(active, p, r, apr);

  for (const i of indices) {
    const vri = getSym(active, r, i);
    const vpi = getSym(active, p, i);
    setSym(active, r, i, vpi);
    setSym(active, p, i, vri);
  }
}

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

/**
 * Factorization object returned by {@link spldlt}.
 *
 * Represents `P A P^T = L D L^T` where:
 * - `L` is unit lower triangular,
 * - `D` is symmetric block-diagonal with 1×1 and 2×2 blocks,
 * - `perm` satisfies `(P A P^T)[i, j] = A[perm[i], perm[j]]`.
 */
export class SparseLDLT {
  readonly shape: [number, number];
  readonly nnz: number;
  readonly L: SparseMatrix;
  readonly D: SparseMatrix;
  readonly perm: Int32Array;
  readonly inertia: SparseInertia;
  readonly isSingular: boolean;

  private readonly _n: number;
  private readonly _blocks: PivotBlock[];
  private readonly _lCols: Map<number, number>[];

  constructor(
    n: number,
    L: SparseMatrix,
    D: SparseMatrix,
    perm: Int32Array,
    inertia: SparseInertia,
    blocks: PivotBlock[],
    lCols: Map<number, number>[]
  ) {
    this._n = n;
    this.shape = [n, n];
    this.L = L;
    this.D = D;
    this.perm = perm;
    this.inertia = inertia;
    this.isSingular = inertia.zero > 0;
    this._blocks = blocks;
    this._lCols = lCols;
    this.nnz = L.nnz + D.nnz;
  }

  /**
   * Solve `A x = b` using the precomputed `P A P^T = L D L^T` factorization.
   *
   * Throws an `Error` if the factorization is singular (`this.isSingular`).
   */
  solve(b: SparseRhs): number[] | number[][] {
    const n = this._n;
    const { is1D, columns } = normalizeRhs('SparseLDLT.solve', b, n);

    if (n === 0) {
      return is1D ? [] : columnsTo2D(columns, 0);
    }
    if (this.isSingular) {
      throw new Error(`SparseLDLT.solve: matrix is singular (zero pivots: ${this.inertia.zero})`);
    }

    const p = this.perm;
    const solCols: number[][] = [];

    for (const rhs of columns) {
      // 1. Permute: y = P b
      const y = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        y[i] = rhs[p[i]];
      }

      // 2. Forward substitution: L z = y (unit lower triangular, column-oriented)
      for (let col = 0; col < n; col++) {
        const yCol = y[col];
        if (yCol === 0) continue;
        const entries = this._lCols[col];
        for (const [row, val] of entries) {
          if (row > col) {
            y[row] -= val * yCol;
          }
        }
      }

      // 3. Block-diagonal solve: D w = z
      for (const blk of this._blocks) {
        const k = blk.start;
        if (blk.size === 1) {
          y[k] /= blk.d11;
        } else {
          const z1 = y[k];
          const z2 = y[k + 1];
          const det = blk.d11 * blk.d22 - blk.d21 * blk.d21;
          y[k] = (blk.d22 * z1 - blk.d21 * z2) / det;
          y[k + 1] = (-blk.d21 * z1 + blk.d11 * z2) / det;
        }
      }

      // 4. Backward substitution: L^T u = w
      for (let col = n - 1; col >= 0; col--) {
        let sum = y[col];
        const entries = this._lCols[col];
        for (const [row, val] of entries) {
          if (row > col) {
            sum -= val * y[row];
          }
        }
        y[col] = sum;
      }

      // 5. Inverse permutation: x = P^T u
      const x = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        x[p[i]] = y[i];
      }
      solCols.push(x);
    }

    return is1D ? solCols[0] : columnsTo2D(solCols, n);
  }
}

/**
 * Compute a sparse symmetric indefinite `LDL^T` factorization with 1×1 and 2×2
 * Bunch-Kaufman pivoting and exact inertia counts `(positive, negative, zero)`.
 */
export function spldlt(A: SparseMatrixInput, options: SparseLdltOptions = {}): SparseLDLT {
  const csr = inputToCsrComponents(A, 'spldlt');
  const n = csr.rows;
  if (n !== csr.cols) {
    throw notSquareError('spldlt');
  }

  const ordering = options.ordering ?? 'SYMAMD';
  const alpha = options.pivotThreshold ?? DEFAULT_PIVOT_THRESHOLD;
  if (!(alpha > 0 && alpha <= 1)) {
    throw new RangeError(`spldlt: pivotThreshold must be in (0, 1], got ${alpha}`);
  }
  const zeroPivotRelTol = options.zeroPivotTol ?? DEFAULT_ZERO_PIVOT_TOL;
  const checkSymmetry = options.checkSymmetry ?? false;
  const symmetryTol = options.symmetryTol ?? DEFAULT_SYMMETRY_TOL;

  if (n === 0) {
    const empty = new SparseMatrix(0, 0, [], [], [0]);
    return new SparseLDLT(
      0,
      empty,
      empty,
      new Int32Array(0),
      { positive: 0, negative: 0, zero: 0 },
      [],
      []
    );
  }

  // Optional symmetry check on CSR input
  if (checkSymmetry) {
    const lookup = Array.from({ length: n }, () => new Map<number, number>());
    for (let i = 0; i < n; i++) {
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        lookup[i].set(csr.colIndices[p], csr.values[p]);
      }
    }
    for (let i = 0; i < n; i++) {
      for (const [j, v] of lookup[i]) {
        const vt = lookup[j].get(i) ?? 0;
        const scale = Math.max(1, Math.abs(v), Math.abs(vt));
        if (Math.abs(v - vt) > symmetryTol * scale) {
          throw new RangeError(`spldlt: input matrix is not symmetric at (${i}, ${j})`);
        }
      }
    }
  }

  // Compute fill-reducing symmetric ordering
  let perm: Int32Array;
  if (ordering === 'NATURAL') {
    perm = new Int32Array(n);
    for (let i = 0; i < n; i++) perm[i] = i;
  } else if (ordering === 'SYMRCM') {
    perm = Int32Array.from(symrcm(A));
  } else {
    perm = Int32Array.from(symamd(A));
  }

  const invPerm = new Int32Array(n);
  for (let i = 0; i < n; i++) invPerm[perm[i]] = i;

  // Build permuted lower-triangular active matrix in column maps
  const active: Map<number, number>[] = Array.from({ length: n }, () => new Map<number, number>());
  let maxAbsA = 0;
  for (let origRow = 0; origRow < n; origRow++) {
    const pi = invPerm[origRow];
    for (let ptr = csr.rowPointers[origRow]; ptr < csr.rowPointers[origRow + 1]; ptr++) {
      const origCol = csr.colIndices[ptr];
      const val = csr.values[ptr];
      if (val === 0) continue;
      const pj = invPerm[origCol];
      if (Math.abs(val) > maxAbsA) maxAbsA = Math.abs(val);
      // Store lower triangle (row >= col)
      if (pi >= pj) {
        active[pj].set(pi, val);
      } else {
        active[pi].set(pj, val);
      }
    }
  }

  const zeroTol = zeroPivotRelTol * (maxAbsA > 0 ? maxAbsA : 1);

  // Store computed L multipliers row-wise during factorization for cheap row swaps
  const lRows: Map<number, number>[] = Array.from({ length: n }, () => new Map<number, number>());
  const blocks: PivotBlock[] = [];
  let posCount = 0;
  let negCount = 0;
  let zeroCount = 0;

  let k = 0;
  while (k < n) {
    const akk = getSym(active, k, k);
    const absAkk = Math.abs(akk);

    // Find largest off-diagonal entry in column k below row k
    let r = k;
    let omega1 = 0;
    for (const [row, val] of active[k]) {
      if (row > k) {
        const av = Math.abs(val);
        if (av > omega1) {
          omega1 = av;
          r = row;
        }
      }
    }

    // Zero column in active submatrix -> 1x1 zero pivot
    if (Math.max(absAkk, omega1) <= zeroTol) {
      blocks.push({ start: k, size: 1, d11: 0, d21: 0, d22: 0, singular: true });
      zeroCount++;
      k++;
      continue;
    }

    let step: 1 | 2 = 1;

    if (absAkk >= alpha * omega1) {
      // Case 1: 1x1 pivot at (k, k)
      step = 1;
    } else {
      // Find largest off-diagonal entry in row/col r within [k..n-1]
      let omegaR = 0;
      for (let i = k; i < n; i++) {
        if (i === r) continue;
        const av = Math.abs(getSym(active, r, i));
        if (av > omegaR) omegaR = av;
      }

      const arr = getSym(active, r, r);
      const absArr = Math.abs(arr);

      if (absAkk * omegaR >= alpha * omega1 * omega1) {
        // Case 2: 1x1 pivot at (k, k)
        step = 1;
      } else if (absArr >= alpha * omegaR) {
        // Case 3: 1x1 pivot at (r, r) -> swap r and k
        swapActive(active, lRows, perm, n, k, k, r);
        step = 1;
      } else {
        // Case 4: 2x2 pivot at (k, r) -> swap r and k+1
        swapActive(active, lRows, perm, n, k, k + 1, r);
        step = 2;
      }
    }

    if (step === 1) {
      const d11 = getSym(active, k, k);
      if (Math.abs(d11) <= zeroTol) {
        blocks.push({ start: k, size: 1, d11: 0, d21: 0, d22: 0, singular: true });
        zeroCount++;
        k++;
        continue;
      }

      if (d11 > 0) posCount++;
      else negCount++;
      blocks.push({ start: k, size: 1, d11, d21: 0, d22: 0, singular: false });

      // Extract non-zero entries in column k below diagonal
      const colEntries: Array<[number, number]> = [];
      for (const [row, val] of active[k]) {
        if (row > k && val !== 0) {
          colEntries.push([row, val]);
        }
      }

      // Store L[i, k] = active[i, k] / d11
      const mults: Array<[number, number]> = [];
      for (const [row, val] of colEntries) {
        const lik = val / d11;
        lRows[row].set(k, lik);
        mults.push([row, lik]);
      }

      // Rank-1 symmetric Schur complement update: A22 -= w * (w / d11)^T
      for (let a = 0; a < colEntries.length; a++) {
        const [rowI, wI] = colEntries[a];
        const lI = mults[a][1];
        for (let b = 0; b <= a; b++) {
          const [rowJ] = colEntries[b];
          const wJ = colEntries[b][1];
          const cur = getSym(active, rowI, rowJ);
          const next = cur - (rowI >= rowJ ? lI * wJ : mults[b][1] * wI);
          setSym(active, rowI, rowJ, next);
        }
      }

      active[k].clear();
      k++;
    } else {
      const d11 = getSym(active, k, k);
      const d21 = getSym(active, k + 1, k);
      const d22 = getSym(active, k + 1, k + 1);
      const det = d11 * d22 - d21 * d21;
      const scale2 = Math.max(Math.abs(d11), Math.abs(d21), Math.abs(d22));

      if (Math.abs(det) <= zeroTol * scale2) {
        blocks.push({ start: k, size: 2, d11, d21, d22, singular: true });
        // Rank of a nonzero singular 2x2 symmetric matrix is 1
        const trace = d11 + d22;
        if (trace > zeroTol) posCount++;
        else if (trace < -zeroTol) negCount++;
        else zeroCount++;
        zeroCount++;
        k += 2;
        continue;
      }

      // Inertia of 2x2 symmetric block D:
      // det < 0 => (1, 1); det > 0 => trace > 0 ? (2, 0) : (0, 2)
      if (det < 0) {
        posCount++;
        negCount++;
      } else if (d11 + d22 > 0) {
        posCount += 2;
      } else {
        negCount += 2;
      }

      blocks.push({ start: k, size: 2, d11, d21, d22, singular: false });

      // Collect all rows > k+1 with nonzeros in column k or column k+1
      const trailingRows = new Set<number>();
      for (const [row, val] of active[k]) {
        if (row > k + 1 && val !== 0) trailingRows.add(row);
      }
      for (const [row, val] of active[k + 1]) {
        if (row > k + 1 && val !== 0) trailingRows.add(row);
      }

      const w1: Array<[number, number]> = [];
      const w2: Array<[number, number]> = [];
      const l1: Array<[number, number]> = [];
      const l2: Array<[number, number]> = [];

      for (const row of trailingRows) {
        const a1 = getSym(active, row, k);
        const a2 = getSym(active, row, k + 1);
        const lk1 = (d22 * a1 - d21 * a2) / det;
        const lk2 = (-d21 * a1 + d11 * a2) / det;
        if (lk1 !== 0) lRows[row].set(k, lk1);
        if (lk2 !== 0) lRows[row].set(k + 1, lk2);
        w1.push([row, a1]);
        w2.push([row, a2]);
        l1.push([row, lk1]);
        l2.push([row, lk2]);
      }

      // Rank-2 symmetric Schur complement update: A22 -= L21 * W^T
      for (let a = 0; a < w1.length; a++) {
        const rowI = w1[a][0];
        const lI1 = l1[a][1];
        const lI2 = l2[a][1];
        for (let b = 0; b <= a; b++) {
          const rowJ = w1[b][0];
          const wJ1 = w1[b][1];
          const wJ2 = w2[b][1];
          const cur = getSym(active, rowI, rowJ);
          const next = cur - (lI1 * wJ1 + lI2 * wJ2);
          setSym(active, rowI, rowJ, next);
        }
      }

      active[k].clear();
      active[k + 1].clear();
      k += 2;
    }
  }

  // Convert row-wise lRows into column-wise lCols + SparseMatrix L
  const lCols: Map<number, number>[] = Array.from({ length: n }, () => new Map<number, number>());
  const lRowIdx: number[] = [];
  const lColIdx: number[] = [];
  const lVals: number[] = [];

  for (let i = 0; i < n; i++) {
    // Unit diagonal
    lRowIdx.push(i);
    lColIdx.push(i);
    lVals.push(1);
    for (const [j, val] of lRows[i]) {
      if (val !== 0 && i > j) {
        lCols[j].set(i, val);
        lRowIdx.push(i);
        lColIdx.push(j);
        lVals.push(val);
      }
    }
  }

  // Build SparseMatrix D from pivot blocks
  const dRowIdx: number[] = [];
  const dColIdx: number[] = [];
  const dVals: number[] = [];
  for (const blk of blocks) {
    const start = blk.start;
    if (blk.size === 1) {
      if (blk.d11 !== 0) {
        dRowIdx.push(start);
        dColIdx.push(start);
        dVals.push(blk.d11);
      }
    } else {
      if (blk.d11 !== 0) {
        dRowIdx.push(start);
        dColIdx.push(start);
        dVals.push(blk.d11);
      }
      if (blk.d21 !== 0) {
        dRowIdx.push(start + 1, start);
        dColIdx.push(start, start + 1);
        dVals.push(blk.d21, blk.d21);
      }
      if (blk.d22 !== 0) {
        dRowIdx.push(start + 1);
        dColIdx.push(start + 1);
        dVals.push(blk.d22);
      }
    }
  }

  const lCsr = tripletsToCsrComponents(n, n, lRowIdx, lColIdx, lVals);
  const dCsr = tripletsToCsrComponents(n, n, dRowIdx, dColIdx, dVals);
  const L = new SparseMatrix(n, n, lCsr.values, lCsr.colIndices, lCsr.rowPointers);
  const D = new SparseMatrix(n, n, dCsr.values, dCsr.colIndices, dCsr.rowPointers);

  return new SparseLDLT(
    n,
    L,
    D,
    perm,
    { positive: posCount, negative: negCount, zero: zeroCount },
    blocks,
    lCols
  );
}

/**
 * Solve a symmetric (positive definite or indefinite) sparse linear system
 * `A x = b` using {@link spldlt}.
 */
export function spsolveSymmetric(
  A: SparseMatrixInput,
  b: SparseRhs,
  options?: SparseLdltOptions
): number[] | number[][] {
  return spldlt(A, options).solve(b);
}
