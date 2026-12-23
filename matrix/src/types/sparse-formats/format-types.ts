/**
 * Shared sparse storage format types, low-level CSR/CSC/COO conversion kernels,
 * and format-converter registration hooks.
 *
 * Kept free of imports from `SparseMatrix.ts` so `SparseMatrix` can offer
 * `.toCSC()`, `.toCOO()`, `.toDOK()`, `.toLIL()`, `.toDIA()`, and `.toBSR()`
 * without introducing any circular dependency.
 *
 * @packageDocumentation
 */

import type { DenseMatrix } from '../DenseMatrix.js';
import type { MatrixEntry } from '../Matrix.js';
import { DENSE_MATRIX_MAX_ELEMENTS } from '../dense/limits.js';

/**
 * Largest row or column count a sparse matrix accepts.
 *
 * CSR and CSC store a pointer array of length `rows + 1` or `cols + 1`, so one huge
 * dimension allocates even when the matrix holds no stored entries. The cap matches
 * {@link DENSE_MATRIX_MAX_ELEMENTS}. A product such as `1e6 × 1e6` stays valid.
 */
export const SPARSE_MATRIX_MAX_DIMENSION = DENSE_MATRIX_MAX_ELEMENTS;

/**
 * Throw a RangeError when `rows` or `cols` exceeds {@link SPARSE_MATRIX_MAX_DIMENSION}.
 *
 * Call this before allocating pointer arrays. Integer and sign checks stay with the caller.
 */
export function assertSparseExtent(name: string, rows: number, cols: number): void {
  if (rows > SPARSE_MATRIX_MAX_DIMENSION || cols > SPARSE_MATRIX_MAX_DIMENSION) {
    throw new RangeError(
      `${name}: dimensions must be at most ${SPARSE_MATRIX_MAX_DIMENSION}, got (${rows}, ${cols})`
    );
  }
}

/** Canonical sparse storage format identifiers (SciPy naming). */
export type SparseFormat = 'csr' | 'csc' | 'coo' | 'dok' | 'lil' | 'dia' | 'bsr';

/** Prototype brand shared by all sparse format matrices (CSR, CSC, COO, DOK, LIL, DIA, BSR). */
export const SPARSE_FORMAT_BRAND: unique symbol = Symbol.for('mathts.matrix.SparseFormat');

/** Raw Compressed Sparse Row (CSR) arrays for an `rows × cols` matrix. */
export interface CsrComponents {
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Non-zero values in row-major order. */
  readonly values: Float64Array;
  /** Column index for each stored value. */
  readonly colIndices: Int32Array;
  /** Row start pointers (length `rows + 1`). */
  readonly rowPointers: Int32Array;
}

/** Raw Compressed Sparse Column (CSC) arrays for an `rows × cols` matrix. */
export interface CscComponents {
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Non-zero values in column-major order. */
  readonly values: Float64Array;
  /** Row index for each stored value. */
  readonly rowIndices: Int32Array;
  /** Column start pointers (length `cols + 1`). */
  readonly colPointers: Int32Array;
}

/** Common interface shared by all sparse format matrix classes. */
export interface SparseFormatBase {
  /** Sparse format tag (`'csr'`, `'csc'`, `'coo'`, `'dok'`, `'lil'`, `'dia'`, `'bsr'`). */
  readonly format: SparseFormat;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Matrix dimensions `[rows, cols]`. */
  readonly shape: [number, number];
  /** Number of stored entries. */
  readonly nnz: number;
  /** Read entry `(row, col)` (returns `0` for implicit zeros). */
  get(row: number, col: number): number;
  /** Convert to a dense {@link DenseMatrix}. */
  toDense(): DenseMatrix;
  /** Convert to a nested `number[][]` array. */
  toArray(): number[][];
  /** Extract raw CSR storage arrays. */
  toCSRComponents(): CsrComponents;
  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[];
  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[];
  /** Iterate over stored entries `{ row, col, value }`. */
  entries(): IterableIterator<MatrixEntry<number>>;
}

/** Structural interface for a Compressed Sparse Column (CSC) matrix. */
export interface CscMatrixLike extends SparseFormatBase {
  readonly format: 'csc';
  readonly type: 'CscMatrix';
  readonly data: Float64Array;
  readonly indices: Int32Array;
  readonly indptr: Int32Array;
}

/** Structural interface for a Coordinate (COO) sparse matrix. */
export interface CooMatrixLike extends SparseFormatBase {
  readonly format: 'coo';
  readonly type: 'CooMatrix';
  readonly row: Int32Array;
  readonly col: Int32Array;
  readonly data: Float64Array;
}

/** Structural interface for a Dictionary-of-Keys (DOK) sparse matrix. */
export interface DokMatrixLike extends SparseFormatBase {
  readonly format: 'dok';
  readonly type: 'DokMatrix';
  set(row: number, col: number, value: number): this;
  has(row: number, col: number): boolean;
  delete(row: number, col: number): boolean;
}

/** Structural interface for a List-of-Lists (LIL) sparse matrix. */
export interface LilMatrixLike extends SparseFormatBase {
  readonly format: 'lil';
  readonly type: 'LilMatrix';
  readonly rowCols: ReadonlyArray<readonly number[]>;
  readonly rowData: ReadonlyArray<readonly number[]>;
  set(row: number, col: number, value: number): this;
}

/** Structural interface for a Diagonal (DIA) sparse matrix. */
export interface DiaMatrixLike extends SparseFormatBase {
  readonly format: 'dia';
  readonly type: 'DiaMatrix';
  readonly data: readonly Float64Array[];
  readonly offsets: Int32Array;
}

/** Structural interface for a Block Sparse Row (BSR) matrix. */
export interface BsrMatrixLike extends SparseFormatBase {
  readonly format: 'bsr';
  readonly type: 'BsrMatrix';
  readonly blocksize: [number, number];
  readonly data: Float64Array;
  readonly indices: Int32Array;
  readonly indptr: Int32Array;
}

/** Registry of concrete format converters used by `SparseMatrix` methods without import cycles. */
export interface SparseFormatConverterRegistry {
  toCSC(csr: CsrComponents): CscMatrixLike;
  toCOO(csr: CsrComponents): CooMatrixLike;
  toDOK(csr: CsrComponents): DokMatrixLike;
  toLIL(csr: CsrComponents): LilMatrixLike;
  toDIA(csr: CsrComponents): DiaMatrixLike;
  toBSR(csr: CsrComponents, blocksize?: [number, number]): BsrMatrixLike;
}

let registeredConverters: SparseFormatConverterRegistry | undefined;

/**
 * Register the concrete sparse format converters at module initialization.
 * Not re-exported from the package index.
 *
 * @param converters - Concrete CSR-to-format converters.
 */
export function registerSparseFormatConverters(converters: SparseFormatConverterRegistry): void {
  registeredConverters = converters;
}

/**
 * Retrieve the registered sparse format converters, throwing a descriptive error if unloaded.
 * Not re-exported from the package index.
 */
export function getSparseFormatConverters(): SparseFormatConverterRegistry {
  if (registeredConverters === undefined) {
    throw new Error(
      'Sparse format converters are not loaded; import from @danielsimonjr/mathts-matrix'
    );
  }
  return registeredConverters;
}

/**
 * Validate non-negative integer dimensions `(rows, cols)`.
 *
 * @param name - Caller name for error messages.
 * @param rows - Row count.
 * @param cols - Column count.
 * @throws TypeError when `rows` or `cols` is not an integer.
 * @throws RangeError when `rows` or `cols` is negative or above {@link SPARSE_MATRIX_MAX_DIMENSION}.
 */
export function assertSparseShape(name: string, rows: number, cols: number): void {
  if (
    typeof rows !== 'number' ||
    typeof cols !== 'number' ||
    !Number.isInteger(rows) ||
    !Number.isInteger(cols)
  ) {
    throw new TypeError(
      `${name}: dimensions must be integers, got (${String(rows)}, ${String(cols)})`
    );
  }
  if (rows < 0 || cols < 0) {
    throw new RangeError(`${name}: dimensions must be non-negative, got (${rows}, ${cols})`);
  }
  assertSparseExtent(name, rows, cols);
}

/**
 * Validate a 0-based index pair `(row, col)` against `(rows, cols)`.
 *
 * @param name - Caller name for error messages.
 * @param row - Row index.
 * @param col - Column index.
 * @param rows - Row count.
 * @param cols - Column count.
 * @throws TypeError when indices are not integers.
 * @throws RangeError when indices are out of bounds.
 */
export function assertSparseBounds(
  name: string,
  row: number,
  col: number,
  rows: number,
  cols: number
): void {
  if (!Number.isInteger(row) || !Number.isInteger(col)) {
    throw new TypeError(`${name}: indices must be integers, got (${String(row)}, ${String(col)})`);
  }
  if (row < 0 || row >= rows || col < 0 || col >= cols) {
    throw new RangeError(
      `${name}: index (${row}, ${col}) out of bounds for shape (${rows}, ${cols})`
    );
  }
}

/**
 * Validate a numeric vector length for matrix-vector products.
 *
 * @param name - Caller name for error messages.
 * @param x - Input vector.
 * @param expectedLength - Required length.
 * @throws TypeError when `x` is not an array-like sequence of numbers.
 * @throws RangeError when `x.length !== expectedLength`.
 */
export function assertVectorInput(
  name: string,
  x: readonly number[] | Float64Array,
  expectedLength: number
): void {
  if (!Array.isArray(x) && !(x instanceof Float64Array)) {
    throw new TypeError(`${name}: expected a numeric array`);
  }
  if (x.length !== expectedLength) {
    throw new RangeError(`${name}: expected vector of length ${expectedLength}, got ${x.length}`);
  }
  for (let i = 0; i < x.length; i++) {
    if (typeof x[i] !== 'number') {
      throw new TypeError(`${name}: vector entry ${i} must be a number`);
    }
  }
}

/**
 * Convert raw CSR arrays to canonical CSC arrays (sorted row indices per column) in O(nnz + rows + cols).
 *
 * @param csr - Source CSR arrays.
 * @returns Equivalent CSC arrays.
 */
export function csrComponentsToCsc(csr: CsrComponents): CscComponents {
  const { rows, cols, values, colIndices, rowPointers } = csr;
  const nnz = values.length;
  const colPointers = new Int32Array(cols + 1);
  for (let k = 0; k < nnz; k++) {
    colPointers[colIndices[k] + 1]++;
  }
  for (let j = 0; j < cols; j++) {
    colPointers[j + 1] += colPointers[j];
  }
  const next = colPointers.slice(0, cols);
  const cscValues = new Float64Array(nnz);
  const rowIndices = new Int32Array(nnz);
  for (let i = 0; i < rows; i++) {
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    for (let k = start; k < end; k++) {
      const col = colIndices[k];
      const dst = next[col]++;
      rowIndices[dst] = i;
      cscValues[dst] = values[k];
    }
  }
  return { rows, cols, values: cscValues, rowIndices, colPointers };
}

/**
 * Convert raw CSC arrays to canonical CSR arrays (sorted column indices per row, summing duplicates and dropping zeros).
 *
 * @param csc - Source CSC arrays.
 * @returns Equivalent canonical CSR arrays.
 */
export function cscComponentsToCsr(csc: CscComponents): CsrComponents {
  const { rows, cols, values, rowIndices, colPointers } = csc;
  const nnz = values.length;
  const rowPointers = new Int32Array(rows + 1);
  for (let k = 0; k < nnz; k++) {
    rowPointers[rowIndices[k] + 1]++;
  }
  for (let i = 0; i < rows; i++) {
    rowPointers[i + 1] += rowPointers[i];
  }
  const next = rowPointers.slice(0, rows);
  const rawCols = new Int32Array(nnz);
  const rawVals = new Float64Array(nnz);
  // Iterating columns in ascending order places entries into each row in ascending column order!
  for (let j = 0; j < cols; j++) {
    const start = colPointers[j];
    const end = colPointers[j + 1];
    for (let k = start; k < end; k++) {
      const row = rowIndices[k];
      const dst = next[row]++;
      rawCols[dst] = j;
      rawVals[dst] = values[k];
    }
  }
  // Merge duplicate column indices within each row and drop exact zeros (keeping NaN).
  const outVals: number[] = [];
  const outCols: number[] = [];
  const outPtr = new Int32Array(rows + 1);
  for (let i = 0; i < rows; i++) {
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    let k = start;
    while (k < end) {
      const col = rawCols[k];
      let sum = rawVals[k];
      k++;
      while (k < end && rawCols[k] === col) {
        sum += rawVals[k];
        k++;
      }
      if (sum !== 0) {
        outVals.push(sum);
        outCols.push(col);
      }
    }
    outPtr[i + 1] = outVals.length;
  }
  return {
    rows,
    cols,
    values: new Float64Array(outVals),
    colIndices: new Int32Array(outCols),
    rowPointers: outPtr,
  };
}

/**
 * Convert COO triplets `(row, col, data)` into canonical CSR arrays, summing duplicate coordinates
 * and dropping resulting zeros (preserving `NaN`).
 *
 * @param rows - Number of rows.
 * @param cols - Number of columns.
 * @param rowIdx - Row index array.
 * @param colIdx - Column index array.
 * @param data - Value array.
 * @returns Canonical CSR arrays.
 */
export function tripletsToCsrComponents(
  rows: number,
  cols: number,
  rowIdx: ArrayLike<number>,
  colIdx: ArrayLike<number>,
  data: ArrayLike<number>
): CsrComponents {
  const n = data.length;
  if (rowIdx.length !== n || colIdx.length !== n) {
    throw new RangeError(
      `COO triplets must have matching lengths: row=${rowIdx.length}, col=${colIdx.length}, data=${n}`
    );
  }
  // Count per row
  const rowCounts = new Int32Array(rows + 1);
  for (let k = 0; k < n; k++) {
    const r = rowIdx[k];
    const c = colIdx[k];
    const v = data[k];
    if (
      typeof r !== 'number' ||
      typeof c !== 'number' ||
      !Number.isInteger(r) ||
      !Number.isInteger(c)
    ) {
      throw new TypeError(`COO indices must be integers at position ${k}`);
    }
    if (typeof v !== 'number') {
      throw new TypeError(`COO data must be numbers at position ${k}`);
    }
    if (r < 0 || r >= rows) {
      throw new RangeError(`COO row index ${r} out of range for ${rows} rows`);
    }
    if (c < 0 || c >= cols) {
      throw new RangeError(`COO column index ${c} out of range for ${cols} columns`);
    }
    rowCounts[r + 1]++;
  }
  for (let i = 0; i < rows; i++) {
    rowCounts[i + 1] += rowCounts[i];
  }
  // Bucket by row
  const next = rowCounts.slice(0, rows);
  const bucketCols = new Int32Array(n);
  const bucketVals = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const pos = next[rowIdx[k]]++;
    bucketCols[pos] = colIdx[k];
    bucketVals[pos] = data[k];
  }
  // Sort each row by column and merge duplicates
  const outVals: number[] = [];
  const outCols: number[] = [];
  const outPtr = new Int32Array(rows + 1);
  for (let i = 0; i < rows; i++) {
    const start = rowCounts[i];
    const end = rowCounts[i + 1];
    const len = end - start;
    if (len === 0) {
      outPtr[i + 1] = outVals.length;
      continue;
    }
    const order = new Array<number>(len);
    for (let t = 0; t < len; t++) order[t] = start + t;
    order.sort((a, b) => bucketCols[a] - bucketCols[b]);
    let t = 0;
    while (t < len) {
      const col = bucketCols[order[t]];
      let sum = bucketVals[order[t]];
      t++;
      while (t < len && bucketCols[order[t]] === col) {
        sum += bucketVals[order[t]];
        t++;
      }
      if (sum !== 0) {
        outVals.push(sum);
        outCols.push(col);
      }
    }
    outPtr[i + 1] = outVals.length;
  }
  return {
    rows,
    cols,
    values: new Float64Array(outVals),
    colIndices: new Int32Array(outCols),
    rowPointers: outPtr,
  };
}
