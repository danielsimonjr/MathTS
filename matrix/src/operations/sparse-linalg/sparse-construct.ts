/**
 * Sparse Matrix Constructors & Structural Assembly
 *
 * Implements SciPy (`scipy.sparse`) and MATLAB sparse matrix constructors and
 * structural assembly operations without densifying inputs:
 * {@link diags}, {@link spdiags}, {@link spones}, {@link spalloc},
 * {@link sprand}, {@link sprandn}, {@link sprandsym}, {@link nonzeros},
 * {@link spfun}, {@link sparseEye}, {@link sparseBlockDiag},
 * {@link sparseKron}, {@link sparseKronsum}, {@link sparseHstack},
 * {@link sparseVstack}, {@link sparseBmat}, {@link sparseFind},
 * {@link nnz}, and {@link density}.
 *
 * @packageDocumentation
 */

import { boxMuller, createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { isDenseMatrix } from '../../types/DenseMatrix.js';
import { SparseMatrix } from '../../types/SparseMatrix.js';
import {
  assertSparseShape,
  tripletsToCsrComponents,
  type CsrComponents,
} from '../../types/sparse-formats/format-types.js';
import {
  inputToCsrComponents,
  type SparseMatrixInput,
} from '../../types/sparse-formats/formats.js';

/** Result returned by {@link sparseFind}: parallel coordinate and value arrays. */
export interface SparseFindResult {
  /** Row indices of non-zero entries. */
  rows: number[];
  /** Column indices of non-zero entries. */
  cols: number[];
  /** Non-zero values corresponding to `(rows[k], cols[k])`. */
  values: number[];
}

/** Seed specification accepted by {@link sprand}, {@link sprandn}, and {@link sprandsym}. */
export type SparseRngSeed = number | string | SeededRng;

/** Options for {@link sprandsym}. */
export interface SprandsymOptions {
  /** Seed or {@link SeededRng} for reproducible generation. */
  seed?: SparseRngSeed;
  /** Distribution of random entries: `'normal'` (default, matching MATLAB) or `'uniform'`. */
  kind?: 'normal' | 'uniform';
  /** If `true`, shift the diagonal to guarantee strict diagonal dominance (symmetric positive definite). */
  spd?: boolean;
}

/** Block cell accepted by {@link sparseBmat}: a matrix or `null`/`undefined` for a zero block. */
export type SparseBlockEntry = SparseMatrixInput | null | undefined;

function csrToSparseMatrix(csr: CsrComponents): SparseMatrix {
  return new SparseMatrix(csr.rows, csr.cols, csr.values, csr.colIndices, csr.rowPointers);
}

function resolveUniformAndNormal(seed?: SparseRngSeed): {
  uniform: () => number;
  normal: () => number;
} {
  if (seed === undefined) {
    let spare: number | null = null;
    return {
      uniform: () => Math.random(),
      normal: () => {
        if (spare !== null) {
          const z = spare;
          spare = null;
          return z;
        }
        const [z0, z1] = boxMuller(Math.random(), Math.random());
        spare = z1;
        return z0;
      },
    };
  }
  if (typeof seed === 'number' || typeof seed === 'string') {
    const rng = createSeededRng(seed);
    return { uniform: () => rng.next(), normal: () => rng.normal() };
  }
  if (
    typeof seed === 'object' &&
    seed !== null &&
    typeof seed.next === 'function' &&
    typeof seed.normal === 'function'
  ) {
    return { uniform: () => seed.next(), normal: () => seed.normal() };
  }
  throw new TypeError('Sparse random generator: seed must be a number, string, or SeededRng');
}

/**
 * Sample `k` distinct integers in `[0, total)` in O(k) time using Floyd's algorithm,
 * avoiding O(total) allocation for large sparse dimensions.
 */
function sampleDistinctIndices(total: number, k: number, uniform: () => number): number[] {
  if (k <= 0) return [];
  if (k >= total) {
    const all = new Array<number>(total);
    for (let i = 0; i < total; i++) all[i] = i;
    return all;
  }
  const chosen = new Set<number>();
  for (let j = total - k; j < total; j++) {
    const t = Math.floor(uniform() * (j + 1));
    if (chosen.has(t)) {
      chosen.add(j);
    } else {
      chosen.add(t);
    }
  }
  return Array.from(chosen);
}

function assertDensity(name: string, p: number): void {
  if (typeof p !== 'number' || Number.isNaN(p)) {
    throw new TypeError(`${name}: density must be a finite number in [0, 1]`);
  }
  if (p < 0 || p > 1) {
    throw new RangeError(`${name}: density must be in [0, 1], got ${p}`);
  }
}

function assertDiagonalNumberArray(name: string, arr: readonly number[]): void {
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') {
      throw new TypeError(`${name}: diagonal entry at index ${i} must be a number`);
    }
  }
}

/**
 * Construct a sparse matrix from one or more diagonals, matching `scipy.sparse.diags`.
 *
 * Each diagonal array is indexed from the start of that diagonal (0-based):
 * for offset `k >= 0`, `A[i, i + k] = diag[i]`; for offset `k < 0`,
 * `A[i - k, i] = diag[i]`. Scalar entries in `diagonals` broadcast across the
 * full length of their diagonal.
 *
 * @param diagonals - A single diagonal array, scalar, or sequence of diagonals/scalars.
 * @param offsets - Single integer offset or array of offsets (default `0`).
 * @param shape - Optional `[rows, cols]`; when omitted, inferred as a square matrix from the first diagonal.
 * @returns A CSR {@link SparseMatrix}.
 * @throws TypeError on invalid input types or non-integer offsets/shape.
 * @throws RangeError on duplicate offsets or mismatched diagonal lengths.
 */
export function diags(
  diagonals: number | readonly number[] | ReadonlyArray<number | readonly number[]>,
  offsets: number | readonly number[] = 0,
  shape?: readonly [number, number]
): SparseMatrix {
  let diagList: Array<number | readonly number[]>;
  let offsetList: number[];

  if (typeof offsets === 'number') {
    if (!Number.isInteger(offsets)) {
      throw new TypeError(`diags: offset must be an integer, got ${offsets}`);
    }
    offsetList = [offsets];
    if (typeof diagonals === 'number') {
      diagList = [diagonals];
    } else if (Array.isArray(diagonals)) {
      if (diagonals.length > 0 && Array.isArray(diagonals[0])) {
        throw new RangeError('diags: multiple diagonals provided with a single offset');
      }
      diagList = [diagonals as readonly number[]];
    } else {
      throw new TypeError('diags: diagonals must be a number or array');
    }
  } else if (Array.isArray(offsets)) {
    offsetList = [];
    for (let i = 0; i < offsets.length; i++) {
      const k = offsets[i];
      if (typeof k !== 'number' || !Number.isInteger(k)) {
        throw new TypeError(`diags: offset at index ${i} must be an integer`);
      }
      offsetList.push(k);
    }
    if (!Array.isArray(diagonals)) {
      throw new TypeError('diags: diagonals must be an array when offsets is an array');
    }
    if (diagonals.length !== offsetList.length) {
      throw new RangeError(
        `diags: number of diagonals (${diagonals.length}) must match offsets length (${offsetList.length})`
      );
    }
    diagList = [];
    for (let i = 0; i < diagonals.length; i++) {
      const item = diagonals[i];
      if (typeof item !== 'number' && !Array.isArray(item)) {
        throw new TypeError(`diags: diagonal ${i} must be a number or numeric array`);
      }
      diagList.push(item);
    }
  } else {
    throw new TypeError('diags: offsets must be an integer or array of integers');
  }

  // Check duplicate offsets
  const seenOffsets = new Set<number>();
  for (const k of offsetList) {
    if (seenOffsets.has(k)) {
      throw new RangeError(`diags: offsets array contains duplicate value ${k}`);
    }
    seenOffsets.add(k);
  }

  let rows: number;
  let cols: number;
  if (shape !== undefined) {
    if (!Array.isArray(shape) || shape.length !== 2) {
      throw new TypeError('diags: shape must be a [rows, cols] tuple');
    }
    assertSparseShape('diags', shape[0], shape[1]);
    [rows, cols] = shape;
  } else {
    if (diagList.length === 0) {
      return SparseMatrix.zeros(0, 0);
    }
    const first = diagList[0];
    if (typeof first === 'number') {
      throw new RangeError('diags: shape must be specified when all diagonals are scalars');
    }
    const n = first.length + Math.abs(offsetList[0]);
    rows = n;
    cols = n;
    assertSparseShape('diags', rows, cols);
  }

  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];

  for (let d = 0; d < offsetList.length; d++) {
    const k = offsetList[d];
    const rowStart = Math.max(0, -k);
    const colStart = Math.max(0, k);
    const expectedLen = Math.max(0, Math.min(rows - rowStart, cols - colStart));
    const entry = diagList[d];

    if (typeof entry === 'number') {
      if (entry !== 0) {
        for (let t = 0; t < expectedLen; t++) {
          rIdx.push(rowStart + t);
          cIdx.push(colStart + t);
          vals.push(entry);
        }
      }
    } else {
      assertDiagonalNumberArray('diags', entry);
      if (entry.length !== expectedLen) {
        throw new RangeError(
          `diags: diagonal ${d} (offset ${k}) has length ${entry.length}, expected ${expectedLen} for shape (${rows}, ${cols})`
        );
      }
      for (let t = 0; t < expectedLen; t++) {
        const v = entry[t];
        if (v !== 0) {
          rIdx.push(rowStart + t);
          cIdx.push(colStart + t);
          vals.push(v);
        }
      }
    }
  }

  return csrToSparseMatrix(tripletsToCsrComponents(rows, cols, rIdx, cIdx, vals));
}

/**
 * Construct a sparse matrix from column-aligned diagonals, matching
 * `scipy.sparse.spdiags(data, diags, m, n)`.
 *
 * For each diagonal row `d` with offset `k = diagsOffsets[d]`, entry
 * `A[j - k, j]` is set to `data[d][j]` for all valid in-bounds indices
 * `0 <= j < min(n, data[d].length)` and `0 <= j - k < m`.
 *
 * @param data - 2-D array (or 1-D array for a single offset) of diagonal rows.
 * @param diagsOffsets - Single integer offset or array of integer offsets.
 * @param m - Optional number of rows (defaults to the column length of `data`).
 * @param n - Optional number of columns (defaults to `m`).
 * @returns A CSR {@link SparseMatrix}.
 */
export function spdiags(
  data: readonly number[] | ReadonlyArray<readonly number[] | Float64Array>,
  diagsOffsets: number | readonly number[],
  m?: number,
  n?: number
): SparseMatrix {
  let rowsData: ReadonlyArray<readonly number[] | Float64Array>;
  let offsets: number[];

  if (typeof diagsOffsets === 'number') {
    if (!Number.isInteger(diagsOffsets)) {
      throw new TypeError(`spdiags: offset must be an integer, got ${diagsOffsets}`);
    }
    offsets = [diagsOffsets];
    if (Array.isArray(data) && (data.length === 0 || typeof data[0] === 'number')) {
      rowsData = [data as readonly number[]];
    } else if (Array.isArray(data)) {
      rowsData = data as ReadonlyArray<readonly number[] | Float64Array>;
    } else {
      throw new TypeError('spdiags: data must be a 1-D or 2-D numeric array');
    }
  } else if (Array.isArray(diagsOffsets)) {
    offsets = [];
    for (let i = 0; i < diagsOffsets.length; i++) {
      const k = diagsOffsets[i];
      if (typeof k !== 'number' || !Number.isInteger(k)) {
        throw new TypeError(`spdiags: offset ${i} must be an integer`);
      }
      offsets.push(k);
    }
    if (!Array.isArray(data)) {
      throw new TypeError('spdiags: data must be a 2-D numeric array');
    }
    rowsData = data as ReadonlyArray<readonly number[] | Float64Array>;
  } else {
    throw new TypeError('spdiags: diagsOffsets must be an integer or array of integers');
  }

  if (rowsData.length !== offsets.length) {
    throw new RangeError(
      `spdiags: number of data rows (${rowsData.length}) must match offsets length (${offsets.length})`
    );
  }

  const defaultDim = rowsData.length > 0 ? rowsData[0].length : 0;
  const rows = m ?? defaultDim;
  const cols = n ?? rows;
  assertSparseShape('spdiags', rows, cols);

  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];

  for (let d = 0; d < offsets.length; d++) {
    const k = offsets[d];
    const rowArr = rowsData[d];
    const jStart = Math.max(0, k);
    const jEnd = Math.min(cols, rowArr.length, rows + k);
    for (let j = jStart; j < jEnd; j++) {
      const v = rowArr[j];
      if (typeof v !== 'number') {
        throw new TypeError(`spdiags: data[${d}][${j}] must be a number`);
      }
      if (v !== 0) {
        rIdx.push(j - k);
        cIdx.push(j);
        vals.push(v);
      }
    }
  }

  return csrToSparseMatrix(tripletsToCsrComponents(rows, cols, rIdx, cIdx, vals));
}

/**
 * Replace every non-zero entry of `A` with `1`, preserving its exact sparsity pattern
 * (MATLAB `spones`).
 *
 * @param A - Input sparse or dense matrix.
 * @returns A `SparseMatrix` with `1` at every non-zero position of `A`.
 */
export function spones(A: SparseMatrixInput): SparseMatrix {
  const csr = inputToCsrComponents(A, 'spones');
  const ones = new Float64Array(csr.values.length).fill(1);
  return new SparseMatrix(
    csr.rows,
    csr.cols,
    ones,
    new Int32Array(csr.colIndices),
    new Int32Array(csr.rowPointers)
  );
}

/**
 * Allocate an empty `m × n` sparse matrix (MATLAB `spalloc`).
 *
 * @param m - Number of rows.
 * @param n - Number of columns.
 * @param nzmax - Optional non-negative integer capacity hint (validated; CSR allocates dynamically).
 * @returns An `m × n` zero {@link SparseMatrix}.
 */
export function spalloc(m: number, n: number, nzmax = 0): SparseMatrix {
  assertSparseShape('spalloc', m, n);
  if (typeof nzmax !== 'number' || !Number.isInteger(nzmax) || nzmax < 0) {
    throw new RangeError(`spalloc: nzmax must be a non-negative integer, got ${String(nzmax)}`);
  }
  return SparseMatrix.zeros(m, n);
}

/**
 * Generate a random `m × n` sparse matrix with uniform `[0, 1)` entries and given
 * `density ∈ [0, 1]` (MATLAB `sprand` / SciPy `scipy.sparse.rand`).
 *
 * Uses O(nnz) Floyd sampling without replacement so large sparse matrices do not
 * allocate O(m·n) memory. Pass `seed` (number, string, or {@link SeededRng}) for
 * deterministic output.
 *
 * @param m - Number of rows.
 * @param n - Number of columns.
 * @param p - Non-zero density in `[0, 1]`.
 * @param seed - Optional deterministic PRNG seed or {@link SeededRng}.
 * @returns A random CSR {@link SparseMatrix}.
 */
export function sprand(m: number, n: number, p: number, seed?: SparseRngSeed): SparseMatrix {
  assertSparseShape('sprand', m, n);
  assertDensity('sprand', p);
  const total = m * n;
  if (total === 0 || p === 0) return SparseMatrix.zeros(m, n);
  const { uniform } = resolveUniformAndNormal(seed);
  const k = Math.min(total, Math.round(total * p));
  const indices = sampleDistinctIndices(total, k, uniform);
  const rIdx = new Int32Array(indices.length);
  const cIdx = new Int32Array(indices.length);
  const vals = new Float64Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const flat = indices[i];
    rIdx[i] = Math.floor(flat / n);
    cIdx[i] = flat % n;
    let v = uniform();
    if (v === 0) v = Number.EPSILON;
    vals[i] = v;
  }
  return csrToSparseMatrix(tripletsToCsrComponents(m, n, rIdx, cIdx, vals));
}

/**
 * Generate a random `m × n` sparse matrix with standard normal `N(0, 1)` entries and
 * given `density ∈ [0, 1]` (MATLAB `sprandn`).
 *
 * @param m - Number of rows.
 * @param n - Number of columns.
 * @param p - Non-zero density in `[0, 1]`.
 * @param seed - Optional deterministic PRNG seed or {@link SeededRng}.
 * @returns A random CSR {@link SparseMatrix}.
 */
export function sprandn(m: number, n: number, p: number, seed?: SparseRngSeed): SparseMatrix {
  assertSparseShape('sprandn', m, n);
  assertDensity('sprandn', p);
  const total = m * n;
  if (total === 0 || p === 0) return SparseMatrix.zeros(m, n);
  const { uniform, normal } = resolveUniformAndNormal(seed);
  const k = Math.min(total, Math.round(total * p));
  const indices = sampleDistinctIndices(total, k, uniform);
  const rIdx = new Int32Array(indices.length);
  const cIdx = new Int32Array(indices.length);
  const vals = new Float64Array(indices.length);
  for (let i = 0; i < indices.length; i++) {
    const flat = indices[i];
    rIdx[i] = Math.floor(flat / n);
    cIdx[i] = flat % n;
    let v = normal();
    if (v === 0) v = 1e-12;
    vals[i] = v;
  }
  return csrToSparseMatrix(tripletsToCsrComponents(m, n, rIdx, cIdx, vals));
}

/**
 * Generate a symmetric `n × n` random sparse matrix with approximate density `p ∈ [0, 1]`
 * (MATLAB `sprandsym`).
 *
 * When `opts.spd` is `true`, diagonal entries are raised to enforce strict diagonal
 * dominance, guaranteeing a symmetric positive-definite matrix.
 *
 * @param n - Matrix dimension.
 * @param p - Target density in `[0, 1]`.
 * @param opts - Optional seed, value distribution (`'normal'` or `'uniform'`), and `spd` flag.
 * @returns A symmetric CSR {@link SparseMatrix}.
 */
export function sprandsym(n: number, p: number, opts?: SprandsymOptions): SparseMatrix {
  assertSparseShape('sprandsym', n, n);
  assertDensity('sprandsym', p);
  if (n === 0) return SparseMatrix.zeros(0, 0);
  const { uniform, normal } = resolveUniformAndNormal(opts?.seed);
  const kind = opts?.kind ?? 'normal';
  const draw = () => {
    const v = kind === 'uniform' ? uniform() : normal();
    return v === 0 ? 1e-12 : v;
  };

  const upperCount = (n * (n + 1)) / 2;
  const targetUpper = Math.min(upperCount, Math.round(upperCount * p));
  const chosen = sampleDistinctIndices(upperCount, targetUpper, uniform);

  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];
  const offDiagAbsSum = opts?.spd ? new Float64Array(n) : undefined;
  const diagPresent = opts?.spd ? new Float64Array(n) : undefined;

  for (const idx of chosen) {
    // Map triangular index idx in [0, n*(n+1)/2) to (i, j) with 0 <= i <= j < n.
    // Row i has (n - i) entries; solving i*(2n - i + 1)/2 <= idx:
    const b = 2 * n + 1;
    const i = Math.floor((b - Math.sqrt(b * b - 8 * idx)) / 2);
    const rowBase = (i * (2 * n - i + 1)) / 2;
    const j = i + (idx - rowBase);
    const v = draw();
    if (i === j) {
      if (diagPresent) {
        diagPresent[i] += v;
      } else {
        rIdx.push(i);
        cIdx.push(i);
        vals.push(v);
      }
    } else {
      rIdx.push(i, j);
      cIdx.push(j, i);
      vals.push(v, v);
      if (offDiagAbsSum) {
        const av = Math.abs(v);
        offDiagAbsSum[i] += av;
        offDiagAbsSum[j] += av;
      }
    }
  }

  if (opts?.spd && offDiagAbsSum && diagPresent) {
    for (let i = 0; i < n; i++) {
      const dVal = offDiagAbsSum[i] + Math.abs(diagPresent[i]) + 1;
      rIdx.push(i);
      cIdx.push(i);
      vals.push(dVal);
    }
  }

  return csrToSparseMatrix(tripletsToCsrComponents(n, n, rIdx, cIdx, vals));
}

/**
 * Return the non-zero values of a matrix as a flat numeric array (MATLAB `nonzeros`).
 *
 * @param A - Input sparse or dense matrix.
 * @returns Array of non-zero entries in row-major (CSR) order.
 */
export function nonzeros(A: SparseMatrixInput): number[] {
  const csr = inputToCsrComponents(A, 'nonzeros');
  const out: number[] = [];
  for (let k = 0; k < csr.values.length; k++) {
    if (csr.values[k] !== 0) {
      out.push(csr.values[k]);
    }
  }
  return out;
}

/**
 * Apply `fn` solely to the non-zero entries of `A` and return a sparse matrix with the
 * transformed values (MATLAB `spfun`). Entries mapped to `0` are dropped.
 *
 * @param fn - Callback invoked as `fn(value, row, col)` for each non-zero entry.
 * @param A - Input sparse or dense matrix.
 * @returns Transformed CSR {@link SparseMatrix}.
 */
export function spfun(
  fn: (value: number, row: number, col: number) => number,
  A: SparseMatrixInput
): SparseMatrix {
  if (typeof fn !== 'function') {
    throw new TypeError('spfun: first argument must be a function');
  }
  const csr = inputToCsrComponents(A, 'spfun');
  const rIdx: number[] = [];
  const cIdx: number[] = [];
  const vals: number[] = [];
  for (let i = 0; i < csr.rows; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      const col = csr.colIndices[p];
      const nextVal = fn(csr.values[p], i, col);
      if (typeof nextVal !== 'number') {
        throw new TypeError(`spfun: callback must return a number, got ${typeof nextVal}`);
      }
      if (nextVal !== 0) {
        rIdx.push(i);
        cIdx.push(col);
        vals.push(nextVal);
      }
    }
  }
  return csrToSparseMatrix(tripletsToCsrComponents(csr.rows, csr.cols, rIdx, cIdx, vals));
}

/**
 * Construct an `m × n` sparse matrix with ones on the `k`-th diagonal and zeros elsewhere,
 * matching `scipy.sparse.eye` / `scipy.sparse.eye_array`.
 *
 * @param m - Number of rows.
 * @param n - Number of columns (defaults to `m`).
 * @param k - Diagonal offset (`0` = main, `>0` = upper, `<0` = lower; default `0`).
 * @returns CSR {@link SparseMatrix}.
 */
export function sparseEye(m: number, n: number = m, k: number = 0): SparseMatrix {
  assertSparseShape('sparseEye', m, n);
  if (typeof k !== 'number' || !Number.isInteger(k)) {
    throw new TypeError(`sparseEye: diagonal offset k must be an integer, got ${String(k)}`);
  }
  const rowStart = Math.max(0, -k);
  const colStart = Math.max(0, k);
  const len = Math.max(0, Math.min(m - rowStart, n - colStart));
  const values = new Float64Array(len).fill(1);
  const colIndices = new Int32Array(len);
  const rowPointers = new Int32Array(m + 1);
  for (let t = 0; t < len; t++) {
    colIndices[t] = colStart + t;
  }
  for (let i = 0; i < m; i++) {
    const inside = i >= rowStart && i < rowStart + len ? 1 : 0;
    rowPointers[i + 1] = rowPointers[i] + inside;
  }
  return new SparseMatrix(m, n, values, colIndices, rowPointers);
}

/**
 * Build a sparse block-diagonal matrix from an array of matrices without densifying,
 * matching `scipy.sparse.block_diag`.
 *
 * @param matrices - Sequence of matrices to place along the block diagonal.
 * @returns CSR {@link SparseMatrix}.
 */
export function sparseBlockDiag(matrices: readonly SparseMatrixInput[]): SparseMatrix {
  if (!Array.isArray(matrices)) {
    throw new TypeError('sparseBlockDiag: expected an array of matrices');
  }
  if (matrices.length === 0) return SparseMatrix.zeros(0, 0);
  const csrs = matrices.map((m, idx) => inputToCsrComponents(m, `sparseBlockDiag[${idx}]`));
  let totalRows = 0;
  let totalCols = 0;
  let totalNnz = 0;
  for (const c of csrs) {
    totalRows += c.rows;
    totalCols += c.cols;
    totalNnz += c.values.length;
  }
  const values = new Float64Array(totalNnz);
  const colIndices = new Int32Array(totalNnz);
  const rowPointers = new Int32Array(totalRows + 1);
  let rowOff = 0;
  let colOff = 0;
  let nzOff = 0;
  for (const c of csrs) {
    for (let i = 0; i < c.rows; i++) {
      const start = c.rowPointers[i];
      const end = c.rowPointers[i + 1];
      for (let p = start; p < end; p++) {
        values[nzOff] = c.values[p];
        colIndices[nzOff] = c.colIndices[p] + colOff;
        nzOff++;
      }
      rowPointers[rowOff + i + 1] = nzOff;
    }
    rowOff += c.rows;
    colOff += c.cols;
  }
  return new SparseMatrix(totalRows, totalCols, values, colIndices, rowPointers);
}

/**
 * Compute the sparse Kronecker product `A ⊗ B` in O(nnz(A) · nnz(B)) without densifying,
 * matching `scipy.sparse.kron`.
 *
 * @param A - Left factor (`mA × nA`).
 * @param B - Right factor (`mB × nB`).
 * @returns CSR {@link SparseMatrix} of shape `(mA * mB) × (nA * nB)`.
 */
export function sparseKron(A: SparseMatrixInput, B: SparseMatrixInput): SparseMatrix {
  const a = inputToCsrComponents(A, 'sparseKron(A)');
  const b = inputToCsrComponents(B, 'sparseKron(B)');
  const outRows = a.rows * b.rows;
  const outCols = a.cols * b.cols;
  if (outRows === 0 || outCols === 0 || a.values.length === 0 || b.values.length === 0) {
    return SparseMatrix.zeros(outRows, outCols);
  }
  const values: number[] = [];
  const colIndices: number[] = [];
  const rowPointers = new Int32Array(outRows + 1);
  for (let ia = 0; ia < a.rows; ia++) {
    const aStart = a.rowPointers[ia];
    const aEnd = a.rowPointers[ia + 1];
    for (let ib = 0; ib < b.rows; ib++) {
      const bStart = b.rowPointers[ib];
      const bEnd = b.rowPointers[ib + 1];
      const outRow = ia * b.rows + ib;
      // Because a.colIndices[aStart..aEnd) and b.colIndices[bStart..bEnd) are both strictly
      // increasing and 0 <= jb < b.cols, ja * b.cols + jb is automatically strictly increasing!
      for (let pa = aStart; pa < aEnd; pa++) {
        const va = a.values[pa];
        const colBase = a.colIndices[pa] * b.cols;
        for (let pb = bStart; pb < bEnd; pb++) {
          const prod = va * b.values[pb];
          if (prod !== 0) {
            values.push(prod);
            colIndices.push(colBase + b.colIndices[pb]);
          }
        }
      }
      rowPointers[outRow + 1] = values.length;
    }
  }
  return new SparseMatrix(
    outRows,
    outCols,
    new Float64Array(values),
    new Int32Array(colIndices),
    rowPointers
  );
}

/**
 * Compute the sparse Kronecker sum `kron(I_B, A) + kron(B, I_A)` for square matrices
 * `A` and `B`, matching `scipy.sparse.kronsum`.
 *
 * @param A - Square matrix (`m × m`).
 * @param B - Square matrix (`n × n`).
 * @returns CSR {@link SparseMatrix} of shape `(m * n) × (m * n)`.
 * @throws Error when `A` or `B` is not square.
 */
export function sparseKronsum(A: SparseMatrixInput, B: SparseMatrixInput): SparseMatrix {
  const a = csrToSparseMatrix(inputToCsrComponents(A, 'sparseKronsum(A)'));
  const b = csrToSparseMatrix(inputToCsrComponents(B, 'sparseKronsum(B)'));
  if (a.rows !== a.cols) {
    throw notSquareError(`sparseKronsum: A must be square, got ${a.rows}×${a.cols}`);
  }
  if (b.rows !== b.cols) {
    throw notSquareError(`sparseKronsum: B must be square, got ${b.rows}×${b.cols}`);
  }
  const term1 = sparseKron(SparseMatrix.identity(b.rows), a);
  const term2 = sparseKron(b, SparseMatrix.identity(a.rows));
  return term1.add(term2);
}

/**
 * Stack sparse or dense matrices horizontally (column-wise) without densifying,
 * matching `scipy.sparse.hstack`.
 *
 * @param blocks - Non-empty array of matrices with identical row counts.
 * @returns Horizontally stacked CSR {@link SparseMatrix}.
 */
export function sparseHstack(blocks: readonly SparseMatrixInput[]): SparseMatrix {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw new RangeError('sparseHstack: blocks must be a non-empty array of matrices');
  }
  const csrs = blocks.map((b, idx) => inputToCsrComponents(b, `sparseHstack[${idx}]`));
  const rows = csrs[0].rows;
  let totalCols = 0;
  let totalNnz = 0;
  for (let b = 0; b < csrs.length; b++) {
    if (csrs[b].rows !== rows) {
      throw new RangeError(`sparseHstack: block ${b} has ${csrs[b].rows} rows, expected ${rows}`);
    }
    totalCols += csrs[b].cols;
    totalNnz += csrs[b].values.length;
  }
  const values = new Float64Array(totalNnz);
  const colIndices = new Int32Array(totalNnz);
  const rowPointers = new Int32Array(rows + 1);
  let pos = 0;
  for (let i = 0; i < rows; i++) {
    let colOff = 0;
    for (let b = 0; b < csrs.length; b++) {
      const c = csrs[b];
      for (let p = c.rowPointers[i]; p < c.rowPointers[i + 1]; p++) {
        values[pos] = c.values[p];
        colIndices[pos] = c.colIndices[p] + colOff;
        pos++;
      }
      colOff += c.cols;
    }
    rowPointers[i + 1] = pos;
  }
  return new SparseMatrix(rows, totalCols, values, colIndices, rowPointers);
}

/**
 * Stack sparse or dense matrices vertically (row-wise) without densifying,
 * matching `scipy.sparse.vstack`.
 *
 * @param blocks - Non-empty array of matrices with identical column counts.
 * @returns Vertically stacked CSR {@link SparseMatrix}.
 */
export function sparseVstack(blocks: readonly SparseMatrixInput[]): SparseMatrix {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw new RangeError('sparseVstack: blocks must be a non-empty array of matrices');
  }
  const csrs = blocks.map((b, idx) => inputToCsrComponents(b, `sparseVstack[${idx}]`));
  const cols = csrs[0].cols;
  let totalRows = 0;
  let totalNnz = 0;
  for (let b = 0; b < csrs.length; b++) {
    if (csrs[b].cols !== cols) {
      throw new RangeError(
        `sparseVstack: block ${b} has ${csrs[b].cols} columns, expected ${cols}`
      );
    }
    totalRows += csrs[b].rows;
    totalNnz += csrs[b].values.length;
  }
  const values = new Float64Array(totalNnz);
  const colIndices = new Int32Array(totalNnz);
  const rowPointers = new Int32Array(totalRows + 1);
  let rowOff = 0;
  let nzOff = 0;
  for (const c of csrs) {
    values.set(c.values, nzOff);
    colIndices.set(c.colIndices, nzOff);
    for (let i = 0; i < c.rows; i++) {
      rowPointers[rowOff + i + 1] = nzOff + c.rowPointers[i + 1];
    }
    rowOff += c.rows;
    nzOff += c.values.length;
  }
  return new SparseMatrix(totalRows, cols, values, colIndices, rowPointers);
}

/**
 * Assemble a sparse matrix from a 2-D grid of sparse/dense blocks with `null`/`undefined`
 * entries denoting zero blocks, matching `scipy.sparse.bmat` / `scipy.sparse.block_array`.
 *
 * @param blocks - Rectangular 2-D grid of matrices or `null`/`undefined`.
 * @returns Assembled CSR {@link SparseMatrix}.
 */
export function sparseBmat(blocks: ReadonlyArray<readonly SparseBlockEntry[]>): SparseMatrix {
  if (!Array.isArray(blocks) || blocks.length === 0) {
    throw new RangeError('sparseBmat: blocks must be a non-empty 2-D grid');
  }
  const M = blocks.length;
  if (!Array.isArray(blocks[0]) || blocks[0].length === 0) {
    throw new RangeError('sparseBmat: blocks must be a non-empty 2-D grid');
  }
  const N = blocks[0].length;
  const grid: Array<Array<CsrComponents | null>> = [];
  const blockRows = new Int32Array(M).fill(-1);
  const blockCols = new Int32Array(N).fill(-1);

  for (let bi = 0; bi < M; bi++) {
    const row = blocks[bi];
    if (!Array.isArray(row) || row.length !== N) {
      throw new RangeError(`sparseBmat: ragged block grid at row ${bi}`);
    }
    const csrRow: Array<CsrComponents | null> = [];
    for (let bj = 0; bj < N; bj++) {
      const cell = row[bj];
      if (cell === null || cell === undefined) {
        csrRow.push(null);
        continue;
      }
      const csr = inputToCsrComponents(cell, `sparseBmat[${bi}][${bj}]`);
      if (blockRows[bi] === -1) {
        blockRows[bi] = csr.rows;
      } else if (blockRows[bi] !== csr.rows) {
        throw new RangeError(
          `sparseBmat: block (${bi}, ${bj}) has ${csr.rows} rows, expected ${blockRows[bi]}`
        );
      }
      if (blockCols[bj] === -1) {
        blockCols[bj] = csr.cols;
      } else if (blockCols[bj] !== csr.cols) {
        throw new RangeError(
          `sparseBmat: block (${bi}, ${bj}) has ${csr.cols} cols, expected ${blockCols[bj]}`
        );
      }
      csrRow.push(csr);
    }
    grid.push(csrRow);
  }

  for (let bi = 0; bi < M; bi++) {
    if (blockRows[bi] === -1) {
      throw new RangeError(`sparseBmat: block row ${bi} contains only null/empty blocks`);
    }
  }
  for (let bj = 0; bj < N; bj++) {
    if (blockCols[bj] === -1) {
      throw new RangeError(`sparseBmat: block column ${bj} contains only null/empty blocks`);
    }
  }

  let totalRows = 0;
  let totalCols = 0;
  const colOffsets = new Int32Array(N);
  for (let bi = 0; bi < M; bi++) totalRows += blockRows[bi];
  for (let bj = 0; bj < N; bj++) {
    colOffsets[bj] = totalCols;
    totalCols += blockCols[bj];
  }

  const values: number[] = [];
  const colIndices: number[] = [];
  const rowPointers = new Int32Array(totalRows + 1);
  let outRow = 0;
  for (let bi = 0; bi < M; bi++) {
    const rCount = blockRows[bi];
    for (let localRow = 0; localRow < rCount; localRow++) {
      for (let bj = 0; bj < N; bj++) {
        const blk = grid[bi][bj];
        if (!blk) continue;
        const cOff = colOffsets[bj];
        for (let p = blk.rowPointers[localRow]; p < blk.rowPointers[localRow + 1]; p++) {
          values.push(blk.values[p]);
          colIndices.push(blk.colIndices[p] + cOff);
        }
      }
      outRow++;
      rowPointers[outRow] = values.length;
    }
  }

  return new SparseMatrix(
    totalRows,
    totalCols,
    new Float64Array(values),
    new Int32Array(colIndices),
    rowPointers
  );
}

/**
 * Extract the indices and values of all non-zero elements as parallel arrays
 * `{ rows, cols, values }`, matching `scipy.sparse.find`.
 *
 * @param A - Input sparse or dense matrix.
 * @returns Parallel `{ rows, cols, values }` arrays in row-major order.
 */
export function sparseFind(A: SparseMatrixInput): SparseFindResult {
  const csr = inputToCsrComponents(A, 'sparseFind');
  const rows: number[] = [];
  const cols: number[] = [];
  const values: number[] = [];
  for (let i = 0; i < csr.rows; i++) {
    for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
      const v = csr.values[p];
      if (v !== 0) {
        rows.push(i);
        cols.push(csr.colIndices[p]);
        values.push(v);
      }
    }
  }
  return { rows, cols, values };
}

/**
 * Count the number of non-zero elements in a sparse or dense matrix (MATLAB `nnz`).
 *
 * @param A - Input sparse or dense matrix, or 2-D numeric array.
 * @returns Count of non-zero entries.
 */
export function nnz(A: SparseMatrixInput): number {
  if (isDenseMatrix(A)) {
    const flat = A.toFloat64Array();
    let count = 0;
    for (let i = 0; i < flat.length; i++) {
      if (flat[i] !== 0) count++;
    }
    return count;
  }
  const csr = inputToCsrComponents(A, 'nnz');
  let count = 0;
  for (let k = 0; k < csr.values.length; k++) {
    if (csr.values[k] !== 0) count++;
  }
  return count;
}

/**
 * Compute the density (fraction of non-zero elements `nnz(A) / (rows * cols)`) of a
 * sparse or dense matrix. Returns `0` for an empty (`0`-element) matrix.
 *
 * @param A - Input sparse or dense matrix, or 2-D numeric array.
 * @returns Fraction of non-zero entries in `[0, 1]`.
 */
export function density(A: SparseMatrixInput): number {
  if (isDenseMatrix(A)) {
    const total = A.rows * A.cols;
    return total === 0 ? 0 : nnz(A) / total;
  }
  const csr = inputToCsrComponents(A, 'density');
  const total = csr.rows * csr.cols;
  if (total === 0) return 0;
  let count = 0;
  for (let k = 0; k < csr.values.length; k++) {
    if (csr.values[k] !== 0) count++;
  }
  return count / total;
}
