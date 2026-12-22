/**
 * SciPy-compatible Sparse Matrix Storage Formats & Conversions
 *
 * Implements all seven standard sparse matrix storage formats backed cleanly by
 * CSR {@link SparseMatrix}:
 * - {@link CsrMatrix} — Compressed Sparse Row (subclass of `SparseMatrix`)
 * - {@link CscMatrix} — Compressed Sparse Column
 * - {@link CooMatrix} — Coordinate / Triplet list
 * - {@link DokMatrix} — Dictionary of Keys
 * - {@link LilMatrix} — Row-based List of Lists
 * - {@link DiaMatrix} — Diagonal storage (SciPy column-aligned convention)
 * - {@link BsrMatrix} — Block Sparse Row
 *
 * Plus functional converters ({@link tocsr}, {@link tocsc}, {@link tocoo},
 * {@link todok}, {@link tolil}, {@link todia}, {@link tobsr}) and type guards
 * ({@link issparse}, {@link isspmatrix}).
 *
 * @packageDocumentation
 */

import { DenseMatrix, isDenseMatrix } from '../DenseMatrix.js';
import type { MatrixEntry } from '../Matrix.js';
import { SparseMatrix, isSparseMatrix } from '../SparseMatrix.js';
import { defineMatrixBrand } from '../type-marker.js';
import {
  SPARSE_FORMAT_BRAND,
  assertSparseBounds,
  assertSparseShape,
  assertVectorInput,
  cscComponentsToCsr,
  csrComponentsToCsc,
  registerSparseFormatConverters,
  tripletsToCsrComponents,
  type BsrMatrixLike,
  type CooMatrixLike,
  type CscMatrixLike,
  type CsrComponents,
  type DiaMatrixLike,
  type DokMatrixLike,
  type LilMatrixLike,
  type SparseFormatBase,
} from './format-types.js';

/** Union of all native sparse matrix classes supported by MathTS. */
export type AnySparseMatrix =
  SparseMatrix | CsrMatrix | CscMatrix | CooMatrix | DokMatrix | LilMatrix | DiaMatrix | BsrMatrix;

/** Any matrix input accepted by sparse format converters and constructors. */
export type SparseMatrixInput = AnySparseMatrix | DenseMatrix | ReadonlyArray<readonly number[]>;

function isPlain2DNumberArray(value: unknown): value is ReadonlyArray<readonly number[]> {
  return Array.isArray(value) && (value.length === 0 || Array.isArray(value[0]));
}

function array2DToCsrComponents(
  arr: ReadonlyArray<readonly number[]>,
  dropTolerance = 0
): CsrComponents {
  const rows = arr.length;
  if (rows === 0) {
    return {
      rows: 0,
      cols: 0,
      values: new Float64Array(0),
      colIndices: new Int32Array(0),
      rowPointers: new Int32Array([0]),
    };
  }
  const firstRow = arr[0];
  if (!Array.isArray(firstRow)) {
    throw new TypeError('Expected a 2-D numeric array');
  }
  const cols = firstRow.length;
  const values: number[] = [];
  const colIndices: number[] = [];
  const rowPointers = new Int32Array(rows + 1);
  for (let i = 0; i < rows; i++) {
    const row = arr[i];
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`Ragged 2-D array at row ${i}: expected length ${cols}`);
    }
    for (let j = 0; j < cols; j++) {
      const v = row[j];
      if (typeof v !== 'number') {
        throw new TypeError(`Expected number at (${i}, ${j}), got ${typeof v}`);
      }
      if (Number.isNaN(v) || Math.abs(v) > dropTolerance) {
        values.push(v);
        colIndices.push(j);
      }
    }
    rowPointers[i + 1] = values.length;
  }
  return {
    rows,
    cols,
    values: new Float64Array(values),
    colIndices: new Int32Array(colIndices),
    rowPointers,
  };
}

function csrComponentsToDense(csr: CsrComponents): DenseMatrix {
  const { rows, cols, values, colIndices, rowPointers } = csr;
  const data = new Float64Array(rows * cols);
  for (let i = 0; i < rows; i++) {
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    const base = i * cols;
    for (let k = start; k < end; k++) {
      data[base + colIndices[k]] = values[k];
    }
  }
  return new DenseMatrix(rows, cols, data);
}

function csrComponentsToSparseMatrix(csr: CsrComponents): SparseMatrix {
  return new SparseMatrix(
    csr.rows,
    csr.cols,
    new Float64Array(csr.values),
    new Int32Array(csr.colIndices),
    new Int32Array(csr.rowPointers)
  );
}

function csrComponentsFromSparseMatrix(m: SparseMatrix): CsrComponents {
  const { values, colIndices, rowPointers } = m.getCSR();
  return { rows: m.rows, cols: m.cols, values, colIndices, rowPointers };
}

function csrComponentsMatvec(csr: CsrComponents, x: readonly number[]): number[] {
  assertVectorInput('matvec', x, csr.cols);
  const { rows, values, colIndices, rowPointers } = csr;
  const y = new Array<number>(rows).fill(0);
  for (let i = 0; i < rows; i++) {
    let sum = 0;
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    for (let k = start; k < end; k++) {
      sum += values[k] * x[colIndices[k]];
    }
    y[i] = sum;
  }
  return y;
}

function csrComponentsRmatvec(csr: CsrComponents, x: readonly number[]): number[] {
  assertVectorInput('rmatvec', x, csr.rows);
  const { rows, cols, values, colIndices, rowPointers } = csr;
  const y = new Array<number>(cols).fill(0);
  for (let i = 0; i < rows; i++) {
    const xi = x[i];
    if (xi === 0) continue;
    const start = rowPointers[i];
    const end = rowPointers[i + 1];
    for (let k = start; k < end; k++) {
      y[colIndices[k]] += values[k] * xi;
    }
  }
  return y;
}

function isBoxedSparseLike(value: unknown): value is {
  size(): number[];
  forEach(callback: (value: unknown, index: number[]) => void, skipZeros?: boolean): void;
} {
  if (typeof value !== 'object' || value === null) return false;
  const isSp = Reflect.get(value, 'isSparseMatrix');
  const sizeFn = Reflect.get(value, 'size');
  const forEachFn = Reflect.get(value, 'forEach');
  return isSp === true && typeof sizeFn === 'function' && typeof forEachFn === 'function';
}

function isBoxedDenseLike(value: unknown): value is {
  size(): number[];
  toArray(): unknown;
} {
  if (typeof value !== 'object' || value === null) return false;
  const isDm = Reflect.get(value, 'isDenseMatrix');
  const sizeFn = Reflect.get(value, 'size');
  const toArrayFn = Reflect.get(value, 'toArray');
  return isDm === true && typeof sizeFn === 'function' && typeof toArrayFn === 'function';
}

function isSparseFormatObject(value: unknown): value is SparseFormatBase {
  return (
    typeof value === 'object' && value !== null && Reflect.get(value, SPARSE_FORMAT_BRAND) === true
  );
}

/**
 * Convert any supported matrix input (native `SparseMatrix`, any sparse format class,
 * `DenseMatrix`, boxed compat matrix, or 2-D `number[][]`) to raw CSR components.
 *
 * @param input - Matrix input.
 * @param caller - Caller name for error diagnostics.
 * @returns Canonical CSR components.
 * @throws TypeError when `input` is not a valid 2-D numeric matrix.
 */
export function inputToCsrComponents(input: unknown, caller = 'sparse'): CsrComponents {
  if (isSparseMatrix(input)) {
    return csrComponentsFromSparseMatrix(input);
  }
  if (isSparseFormatObject(input)) {
    return input.toCSRComponents();
  }
  if (isDenseMatrix(input)) {
    return csrComponentsFromSparseMatrix(SparseMatrix.fromDense(input));
  }
  if (isPlain2DNumberArray(input)) {
    return array2DToCsrComponents(input);
  }
  if (isBoxedSparseLike(input)) {
    const dims = input.size();
    if (!Array.isArray(dims) || dims.length !== 2) {
      throw new RangeError(`${caller}: expected a 2-D sparse matrix`);
    }
    const [rows, cols] = dims;
    const rIdx: number[] = [];
    const cIdx: number[] = [];
    const vals: number[] = [];
    input.forEach((v, idx) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${caller}: expected numeric matrix entries`);
      }
      if (v !== 0) {
        rIdx.push(idx[0]);
        cIdx.push(idx[1]);
        vals.push(v);
      }
    }, true);
    return tripletsToCsrComponents(rows, cols, rIdx, cIdx, vals);
  }
  if (isBoxedDenseLike(input)) {
    const arr = input.toArray();
    if (isPlain2DNumberArray(arr)) {
      return array2DToCsrComponents(arr);
    }
  }
  throw new TypeError(
    `${caller}: expected a SparseMatrix, sparse format matrix, DenseMatrix, or 2-D number array`
  );
}

/**
 * Convert any supported matrix input to a canonical CSR {@link SparseMatrix}.
 *
 * @param input - Matrix input.
 * @param caller - Caller name for error messages.
 * @returns A CSR {@link SparseMatrix}.
 */
export function toSparseMatrix(input: SparseMatrixInput, caller = 'toSparseMatrix'): SparseMatrix {
  if (isSparseMatrix(input)) {
    return input instanceof CsrMatrix
      ? csrComponentsToSparseMatrix(input.toCSRComponents())
      : input;
  }
  return csrComponentsToSparseMatrix(inputToCsrComponents(input, caller));
}

// ============================================================================
// CsrMatrix (Compressed Sparse Row — SciPy csr_matrix / csr_array parity)
// ============================================================================

/**
 * Compressed Sparse Row (CSR) sparse matrix extending {@link SparseMatrix}
 * with SciPy-compatible `data` / `indices` / `indptr` / `format` properties
 * and direct format conversions.
 */
export class CsrMatrix extends SparseMatrix implements SparseFormatBase {
  /** Storage format identifier (`'csr'`). */
  readonly format = 'csr' as const;

  /**
   * Create a CSR matrix from raw CSR arrays.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   * @param data - Non-zero values in row-major order.
   * @param indices - Column indices for each value.
   * @param indptr - Row pointer array of length `rows + 1`.
   */
  constructor(
    rows: number,
    cols: number,
    data: Float64Array | number[],
    indices: Int32Array | number[],
    indptr: Int32Array | number[]
  ) {
    super(rows, cols, data, indices, indptr);
  }

  /** Matrix dimensions `[rows, cols]` (SciPy `csr_matrix.shape`). */
  override get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Copy of the non-zero values array (SciPy `csr_matrix.data`). */
  get data(): Float64Array {
    return this.getCSR().values;
  }

  /** Copy of the column indices array (SciPy `csr_matrix.indices`). */
  get indices(): Int32Array {
    return this.getCSR().colIndices;
  }

  /** Copy of the row pointer array (SciPy `csr_matrix.indptr`). */
  get indptr(): Int32Array {
    return this.getCSR().rowPointers;
  }

  /** Create a `CsrMatrix` from any CSR components struct. */
  static fromCSRComponents(csr: CsrComponents): CsrMatrix {
    return new CsrMatrix(
      csr.rows,
      csr.cols,
      new Float64Array(csr.values),
      new Int32Array(csr.colIndices),
      new Int32Array(csr.rowPointers)
    );
  }

  /** Create a `CsrMatrix` from an existing {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): CsrMatrix {
    return CsrMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Create a `CsrMatrix` from a {@link DenseMatrix}. */
  static override fromDense(dense: DenseMatrix, dropTolerance = 0): CsrMatrix {
    return CsrMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Create a `CsrMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): CsrMatrix {
    return CsrMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  /** Create a `CsrMatrix` from coordinate triplets `(row, col, data)`. */
  static fromTriplets(
    rows: number,
    cols: number,
    rowIdx: ArrayLike<number>,
    colIdx: ArrayLike<number>,
    data: ArrayLike<number>
  ): CsrMatrix {
    assertSparseShape('CsrMatrix.fromTriplets', rows, cols);
    return CsrMatrix.fromCSRComponents(tripletsToCsrComponents(rows, cols, rowIdx, colIdx, data));
  }

  /** Extract raw CSR storage arrays. */
  toCSRComponents(): CsrComponents {
    return csrComponentsFromSparseMatrix(this);
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    return csrComponentsMatvec(this.toCSRComponents(), x);
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    return csrComponentsRmatvec(this.toCSRComponents(), x);
  }

  /** Return a clone of this CSR matrix with exact zeros removed. */
  eliminateZeros(): CsrMatrix {
    const { values, colIndices, rowPointers } = this.getCSR();
    const outVals: number[] = [];
    const outCols: number[] = [];
    const outPtr = new Int32Array(this.rows + 1);
    for (let i = 0; i < this.rows; i++) {
      for (let k = rowPointers[i]; k < rowPointers[i + 1]; k++) {
        if (values[k] !== 0) {
          outVals.push(values[k]);
          outCols.push(colIndices[k]);
        }
      }
      outPtr[i + 1] = outVals.length;
    }
    return new CsrMatrix(
      this.rows,
      this.cols,
      new Float64Array(outVals),
      new Int32Array(outCols),
      outPtr
    );
  }

  /** Return a canonical `CsrMatrix` with duplicate column entries summed and sorted. */
  sumDuplicates(): CsrMatrix {
    const { values, colIndices, rowPointers } = this.getCSR();
    const rowIdx = new Int32Array(values.length);
    for (let i = 0; i < this.rows; i++) {
      for (let k = rowPointers[i]; k < rowPointers[i + 1]; k++) {
        rowIdx[k] = i;
      }
    }
    return CsrMatrix.fromTriplets(this.rows, this.cols, rowIdx, colIndices, values);
  }

  /** Return a clone of this matrix as a `CsrMatrix` (SciPy alias). */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to Compressed Sparse Column ({@link CscMatrix}). */
  override toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to Coordinate ({@link CooMatrix}) format. */
  override toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to Dictionary-of-Keys ({@link DokMatrix}) format. */
  override toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to List-of-Lists ({@link LilMatrix}) format. */
  override toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to Diagonal ({@link DiaMatrix}) format. */
  override toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to Block Sparse Row ({@link BsrMatrix}) format. */
  override toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }
}

defineMatrixBrand(CsrMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// CscMatrix (Compressed Sparse Column — SciPy csc_matrix / csc_array parity)
// ============================================================================

/**
 * Compressed Sparse Column (CSC) sparse matrix storing non-zeros column-by-column
 * in `(data, indices, indptr)` arrays, ideal for column slicing and direct sparse
 * LU / Cholesky factorizations.
 */
export class CscMatrix implements CscMatrixLike {
  /** Runtime type tag. */
  readonly type = 'CscMatrix' as const;
  /** Storage format identifier (`'csc'`). */
  readonly format = 'csc' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Non-zero values in column-major order. */
  readonly data: Float64Array;
  /** Row index for each stored value. */
  readonly indices: Int32Array;
  /** Column start pointers (length `cols + 1`). */
  readonly indptr: Int32Array;

  /**
   * Construct a CSC matrix from `(rows, cols, data, rowIndices, colPointers)`.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   * @param data - Non-zero values in column-major order.
   * @param indices - Row indices for each value.
   * @param indptr - Column start pointers (length `cols + 1`).
   */
  constructor(
    rows: number,
    cols: number,
    data: Float64Array | number[],
    indices: Int32Array | number[],
    indptr: Int32Array | number[]
  ) {
    assertSparseShape('CscMatrix', rows, cols);
    this.rows = rows;
    this.cols = cols;
    this.data = data instanceof Float64Array ? new Float64Array(data) : new Float64Array(data);
    this.indices =
      indices instanceof Int32Array ? new Int32Array(indices) : new Int32Array(indices);
    this.indptr = indptr instanceof Int32Array ? new Int32Array(indptr) : new Int32Array(indptr);

    if (this.indptr.length !== cols + 1) {
      throw new RangeError(
        `CscMatrix: indptr length must be ${cols + 1}, got ${this.indptr.length}`
      );
    }
    if (this.data.length !== this.indices.length) {
      throw new RangeError('CscMatrix: data and indices must have the same length');
    }
    if (this.indptr[0] !== 0) {
      throw new RangeError('CscMatrix: indptr[0] must be 0');
    }
    if (this.indptr[cols] !== this.data.length) {
      throw new RangeError('CscMatrix: indptr[cols] must equal data.length');
    }
    for (let j = 0; j < cols; j++) {
      if (this.indptr[j + 1] < this.indptr[j]) {
        throw new RangeError(`CscMatrix: indptr must be non-decreasing at column ${j}`);
      }
    }
    for (let k = 0; k < this.indices.length; k++) {
      const r = this.indices[k];
      if (r < 0 || r >= rows) {
        throw new RangeError(`CscMatrix: row index ${r} out of range for ${rows} rows`);
      }
    }
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Number of stored entries. */
  get nnz(): number {
    return this.data.length;
  }

  /** Construct a `CscMatrix` from CSR components. */
  static fromCSRComponents(csr: CsrComponents): CscMatrix {
    const csc = csrComponentsToCsc(csr);
    return new CscMatrix(csc.rows, csc.cols, csc.values, csc.rowIndices, csc.colPointers);
  }

  /** Construct a `CscMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): CscMatrix {
    return CscMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Construct a `CscMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, dropTolerance = 0): CscMatrix {
    return CscMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Construct a `CscMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): CscMatrix {
    return CscMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  /** Construct a `CscMatrix` from coordinate triplets `(row, col, data)`. */
  static fromTriplets(
    rows: number,
    cols: number,
    rowIdx: ArrayLike<number>,
    colIdx: ArrayLike<number>,
    data: ArrayLike<number>
  ): CscMatrix {
    assertSparseShape('CscMatrix.fromTriplets', rows, cols);
    return CscMatrix.fromCSRComponents(tripletsToCsrComponents(rows, cols, rowIdx, colIdx, data));
  }

  /** Read entry `(row, col)` (summing duplicates if unsorted). */
  get(row: number, col: number): number {
    assertSparseBounds('CscMatrix.get', row, col, this.rows, this.cols);
    let sum = 0;
    const start = this.indptr[col];
    const end = this.indptr[col + 1];
    for (let k = start; k < end; k++) {
      if (this.indices[k] === row) sum += this.data[k];
    }
    return sum;
  }

  /** Compute matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('CscMatrix.matvec', x, this.cols);
    const y = new Array<number>(this.rows).fill(0);
    for (let j = 0; j < this.cols; j++) {
      const xj = x[j];
      if (xj === 0) continue;
      const start = this.indptr[j];
      const end = this.indptr[j + 1];
      for (let k = start; k < end; k++) {
        y[this.indices[k]] += this.data[k] * xj;
      }
    }
    return y;
  }

  /** Compute transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('CscMatrix.rmatvec', x, this.rows);
    const y = new Array<number>(this.cols).fill(0);
    for (let j = 0; j < this.cols; j++) {
      let sum = 0;
      const start = this.indptr[j];
      const end = this.indptr[j + 1];
      for (let k = start; k < end; k++) {
        sum += this.data[k] * x[this.indices[k]];
      }
      y[j] = sum;
    }
    return y;
  }

  /** Transpose this CSC matrix (returns a `CscMatrix`). */
  transpose(): CscMatrix {
    return CscMatrix.fromSparseMatrix(this.toSparseMatrix().transpose());
  }

  /** Iterate over stored entries in column-major order. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (let j = 0; j < this.cols; j++) {
      for (let k = this.indptr[j]; k < this.indptr[j + 1]; k++) {
        yield { row: this.indices[k], col: j, value: this.data[k] };
      }
    }
  }

  /** Extract canonical CSR components. */
  toCSRComponents(): CsrComponents {
    return cscComponentsToCsr({
      rows: this.rows,
      cols: this.cols,
      values: this.data,
      rowIndices: this.indices,
      colPointers: this.indptr,
    });
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Return a copy of this `CscMatrix`. */
  toCSC(): CscMatrix {
    return new CscMatrix(this.rows, this.cols, this.data, this.indices, this.indptr);
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to {@link CooMatrix}. */
  toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to {@link DokMatrix}. */
  toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to {@link LilMatrix}. */
  toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to {@link DiaMatrix}. */
  toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to {@link BsrMatrix}. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to a {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to a nested `number[][]` array. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Deep copy this `CscMatrix`. */
  clone(): CscMatrix {
    return this.toCSC();
  }
}

defineMatrixBrand(CscMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// CooMatrix (Coordinate / Triplet format — SciPy coo_matrix / coo_array parity)
// ============================================================================

/**
 * Coordinate (COO) sparse matrix storing `(row, col, data)` triplet arrays.
 *
 * Preserves duplicate coordinates as supplied (matching `scipy.sparse.coo_matrix`);
 * call {@link sumDuplicates} or convert to CSR/CSC/dense to merge duplicates by summation.
 */
export class CooMatrix implements CooMatrixLike {
  /** Runtime type tag. */
  readonly type = 'CooMatrix' as const;
  /** Storage format identifier (`'coo'`). */
  readonly format = 'coo' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Row indices of stored triplets. */
  readonly row: Int32Array;
  /** Column indices of stored triplets. */
  readonly col: Int32Array;
  /** Values of stored triplets. */
  readonly data: Float64Array;

  /**
   * Construct a COO matrix from `(rows, cols, rowIndices, colIndices, data)`.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   * @param row - Row index array.
   * @param col - Column index array.
   * @param data - Value array.
   */
  constructor(
    rows: number,
    cols: number,
    row: Int32Array | number[],
    col: Int32Array | number[],
    data: Float64Array | number[]
  ) {
    assertSparseShape('CooMatrix', rows, cols);
    if (row.length !== data.length || col.length !== data.length) {
      throw new RangeError(
        `CooMatrix: row (${row.length}), col (${col.length}), and data (${data.length}) must have equal length`
      );
    }
    this.rows = rows;
    this.cols = cols;
    this.row = new Int32Array(row.length);
    this.col = new Int32Array(col.length);
    this.data = new Float64Array(data.length);
    for (let k = 0; k < data.length; k++) {
      const r = row[k];
      const c = col[k];
      const v = data[k];
      if (
        typeof r !== 'number' ||
        typeof c !== 'number' ||
        !Number.isInteger(r) ||
        !Number.isInteger(c)
      ) {
        throw new TypeError(`CooMatrix: indices must be integers at position ${k}`);
      }
      if (typeof v !== 'number') {
        throw new TypeError(`CooMatrix: data must be numeric at position ${k}`);
      }
      if (r < 0 || r >= rows || c < 0 || c >= cols) {
        throw new RangeError(
          `CooMatrix: coordinate (${r}, ${c}) out of bounds for (${rows}, ${cols})`
        );
      }
      this.row[k] = r;
      this.col[k] = c;
      this.data[k] = v;
    }
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Number of stored triplets (including duplicates until {@link sumDuplicates} is called). */
  get nnz(): number {
    return this.data.length;
  }

  /** Construct a `CooMatrix` from CSR components. */
  static fromCSRComponents(csr: CsrComponents): CooMatrix {
    const nnz = csr.values.length;
    const row = new Int32Array(nnz);
    for (let i = 0; i < csr.rows; i++) {
      for (let k = csr.rowPointers[i]; k < csr.rowPointers[i + 1]; k++) {
        row[k] = i;
      }
    }
    return new CooMatrix(csr.rows, csr.cols, row, csr.colIndices, csr.values);
  }

  /** Construct a `CooMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): CooMatrix {
    return CooMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Construct a `CooMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, dropTolerance = 0): CooMatrix {
    return CooMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Construct a `CooMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): CooMatrix {
    return CooMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  /** Read entry `(row, col)` (summing all matching triplets). */
  get(row: number, col: number): number {
    assertSparseBounds('CooMatrix.get', row, col, this.rows, this.cols);
    let sum = 0;
    for (let k = 0; k < this.data.length; k++) {
      if (this.row[k] === row && this.col[k] === col) {
        sum += this.data[k];
      }
    }
    return sum;
  }

  /** Return a canonical `CooMatrix` with duplicate `(row, col)` triplets summed and sorted. */
  sumDuplicates(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** Return a `CooMatrix` with explicit zero entries dropped. */
  eliminateZeros(): CooMatrix {
    const r: number[] = [];
    const c: number[] = [];
    const d: number[] = [];
    for (let k = 0; k < this.data.length; k++) {
      if (this.data[k] !== 0) {
        r.push(this.row[k]);
        c.push(this.col[k]);
        d.push(this.data[k]);
      }
    }
    return new CooMatrix(this.rows, this.cols, r, c, d);
  }

  /** Transpose this COO matrix. */
  transpose(): CooMatrix {
    return new CooMatrix(this.cols, this.rows, this.col, this.row, this.data);
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('CooMatrix.matvec', x, this.cols);
    const y = new Array<number>(this.rows).fill(0);
    for (let k = 0; k < this.data.length; k++) {
      y[this.row[k]] += this.data[k] * x[this.col[k]];
    }
    return y;
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('CooMatrix.rmatvec', x, this.rows);
    const y = new Array<number>(this.cols).fill(0);
    for (let k = 0; k < this.data.length; k++) {
      y[this.col[k]] += this.data[k] * x[this.row[k]];
    }
    return y;
  }

  /** Iterate over stored triplets. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (let k = 0; k < this.data.length; k++) {
      yield { row: this.row[k], col: this.col[k], value: this.data[k] };
    }
  }

  /** Extract canonical CSR components (summing duplicate triplets). */
  toCSRComponents(): CsrComponents {
    return tripletsToCsrComponents(this.rows, this.cols, this.row, this.col, this.data);
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to {@link CscMatrix}. */
  toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Return a copy of this `CooMatrix`. */
  toCOO(): CooMatrix {
    return new CooMatrix(this.rows, this.cols, this.row, this.col, this.data);
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to {@link DokMatrix}. */
  toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to {@link LilMatrix}. */
  toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to {@link DiaMatrix}. */
  toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to {@link BsrMatrix}. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to nested `number[][]`. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Clone this `CooMatrix`. */
  clone(): CooMatrix {
    return this.toCOO();
  }
}

defineMatrixBrand(CooMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// DokMatrix (Dictionary of Keys — SciPy dok_matrix / dok_array parity)
// ============================================================================

/**
 * Dictionary-of-Keys (DOK) sparse matrix offering O(1) incremental element
 * insertion, update, lookup, and deletion before converting to CSR or CSC.
 */
export class DokMatrix implements DokMatrixLike {
  /** Runtime type tag. */
  readonly type = 'DokMatrix' as const;
  /** Storage format identifier (`'dok'`). */
  readonly format = 'dok' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  private readonly _rows: Map<number, Map<number, number>> = new Map();
  private _nnz = 0;

  /**
   * Construct an empty (or pre-populated) `rows × cols` DOK matrix.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   * @param entries - Optional initial entries.
   */
  constructor(
    rows: number,
    cols: number,
    entries?: Iterable<{ row: number; col: number; value: number }>
  ) {
    assertSparseShape('DokMatrix', rows, cols);
    this.rows = rows;
    this.cols = cols;
    if (entries) {
      for (const e of entries) {
        this.set(e.row, e.col, e.value);
      }
    }
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Number of stored non-zero entries. */
  get nnz(): number {
    return this._nnz;
  }

  /** Construct a `DokMatrix` from CSR components. */
  static fromCSRComponents(csr: CsrComponents): DokMatrix {
    const dok = new DokMatrix(csr.rows, csr.cols);
    for (let i = 0; i < csr.rows; i++) {
      const start = csr.rowPointers[i];
      const end = csr.rowPointers[i + 1];
      if (start === end) continue;
      const rowMap = new Map<number, number>();
      for (let k = start; k < end; k++) {
        const v = csr.values[k];
        if (v !== 0) {
          rowMap.set(csr.colIndices[k], v);
        }
      }
      if (rowMap.size > 0) {
        dok._rows.set(i, rowMap);
        dok._nnz += rowMap.size;
      }
    }
    return dok;
  }

  /** Construct a `DokMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): DokMatrix {
    return DokMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Construct a `DokMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, dropTolerance = 0): DokMatrix {
    return DokMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Construct a `DokMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): DokMatrix {
    return DokMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  /** Read entry `(row, col)` in O(1) time. */
  get(row: number, col: number): number {
    assertSparseBounds('DokMatrix.get', row, col, this.rows, this.cols);
    return this._rows.get(row)?.get(col) ?? 0;
  }

  /**
   * Mutate entry `(row, col)` in O(1) time. Setting `value === 0` removes the key.
   *
   * @param row - Row index.
   * @param col - Column index.
   * @param value - Numeric value to store.
   * @returns `this` for chaining.
   */
  set(row: number, col: number, value: number): this {
    assertSparseBounds('DokMatrix.set', row, col, this.rows, this.cols);
    if (typeof value !== 'number') {
      throw new TypeError(`DokMatrix.set: expected numeric value, got ${typeof value}`);
    }
    let rowMap = this._rows.get(row);
    if (value === 0) {
      if (rowMap?.delete(col)) {
        this._nnz--;
        if (rowMap.size === 0) this._rows.delete(row);
      }
      return this;
    }
    if (!rowMap) {
      rowMap = new Map<number, number>();
      this._rows.set(row, rowMap);
    }
    if (!rowMap.has(col)) {
      this._nnz++;
    }
    rowMap.set(col, value);
    return this;
  }

  /** Return `true` if a non-zero entry is stored at `(row, col)`. */
  has(row: number, col: number): boolean {
    assertSparseBounds('DokMatrix.has', row, col, this.rows, this.cols);
    return this._rows.get(row)?.has(col) ?? false;
  }

  /** Delete entry `(row, col)` (setting it to zero); returns `true` if an entry was removed. */
  delete(row: number, col: number): boolean {
    assertSparseBounds('DokMatrix.delete', row, col, this.rows, this.cols);
    const rowMap = this._rows.get(row);
    if (rowMap?.delete(col)) {
      this._nnz--;
      if (rowMap.size === 0) this._rows.delete(row);
      return true;
    }
    return false;
  }

  /** Return all stored `(row, col)` coordinate pairs. */
  keys(): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    for (const [r, rowMap] of this._rows) {
      for (const c of rowMap.keys()) {
        out.push([r, c]);
      }
    }
    return out;
  }

  /** Transpose this DOK matrix. */
  transpose(): DokMatrix {
    const out = new DokMatrix(this.cols, this.rows);
    for (const [r, rowMap] of this._rows) {
      for (const [c, v] of rowMap) {
        out.set(c, r, v);
      }
    }
    return out;
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('DokMatrix.matvec', x, this.cols);
    const y = new Array<number>(this.rows).fill(0);
    for (const [r, rowMap] of this._rows) {
      let sum = 0;
      for (const [c, v] of rowMap) {
        sum += v * x[c];
      }
      y[r] = sum;
    }
    return y;
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('DokMatrix.rmatvec', x, this.rows);
    const y = new Array<number>(this.cols).fill(0);
    for (const [r, rowMap] of this._rows) {
      const xr = x[r];
      if (xr === 0) continue;
      for (const [c, v] of rowMap) {
        y[c] += v * xr;
      }
    }
    return y;
  }

  /** Iterate over stored entries. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (const [row, rowMap] of this._rows) {
      for (const [col, value] of rowMap) {
        yield { row, col, value };
      }
    }
  }

  /** Extract canonical CSR components. */
  toCSRComponents(): CsrComponents {
    const values = new Float64Array(this._nnz);
    const colIndices = new Int32Array(this._nnz);
    const rowPointers = new Int32Array(this.rows + 1);
    let idx = 0;
    for (let i = 0; i < this.rows; i++) {
      const rowMap = this._rows.get(i);
      if (rowMap && rowMap.size > 0) {
        const sortedCols = Array.from(rowMap.keys()).sort((a, b) => a - b);
        for (const c of sortedCols) {
          colIndices[idx] = c;
          values[idx] = rowMap.get(c) ?? 0;
          idx++;
        }
      }
      rowPointers[i + 1] = idx;
    }
    return { rows: this.rows, cols: this.cols, values, colIndices, rowPointers };
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to {@link CscMatrix}. */
  toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to {@link CooMatrix}. */
  toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Return a deep copy of this `DokMatrix`. */
  toDOK(): DokMatrix {
    return new DokMatrix(this.rows, this.cols, this.entries());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to {@link LilMatrix}. */
  toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to {@link DiaMatrix}. */
  toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to {@link BsrMatrix}. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to nested `number[][]`. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Deep copy this `DokMatrix`. */
  clone(): DokMatrix {
    return this.toDOK();
  }
}

defineMatrixBrand(DokMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// LilMatrix (List of Lists — SciPy lil_matrix / lil_array parity)
// ============================================================================

/**
 * Row-based List-of-Lists (LIL) sparse matrix storing sorted per-row column
 * index lists (`rowCols`) and corresponding value lists (`rowData`), ideal for
 * incremental row-oriented assembly and slicing.
 */
export class LilMatrix implements LilMatrixLike {
  /** Runtime type tag. */
  readonly type = 'LilMatrix' as const;
  /** Storage format identifier (`'lil'`). */
  readonly format = 'lil' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  private readonly _rowCols: number[][];
  private readonly _rowData: number[][];
  private _nnz = 0;

  /**
   * Construct an empty `rows × cols` LIL matrix.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   */
  constructor(rows: number, cols: number) {
    assertSparseShape('LilMatrix', rows, cols);
    this.rows = rows;
    this.cols = cols;
    this._rowCols = Array.from({ length: rows }, () => []);
    this._rowData = Array.from({ length: rows }, () => []);
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Number of stored non-zero entries. */
  get nnz(): number {
    return this._nnz;
  }

  /** Per-row sorted column indices (SciPy `lil_matrix.rows` analog). */
  get rowCols(): ReadonlyArray<readonly number[]> {
    return this._rowCols;
  }

  /** Per-row stored values matching {@link rowCols} (SciPy `lil_matrix.data` analog). */
  get rowData(): ReadonlyArray<readonly number[]> {
    return this._rowData;
  }

  /** Construct a `LilMatrix` from CSR components. */
  static fromCSRComponents(csr: CsrComponents): LilMatrix {
    const lil = new LilMatrix(csr.rows, csr.cols);
    for (let i = 0; i < csr.rows; i++) {
      const start = csr.rowPointers[i];
      const end = csr.rowPointers[i + 1];
      const cols = lil._rowCols[i];
      const vals = lil._rowData[i];
      for (let k = start; k < end; k++) {
        if (csr.values[k] !== 0) {
          cols.push(csr.colIndices[k]);
          vals.push(csr.values[k]);
          lil._nnz++;
        }
      }
    }
    return lil;
  }

  /** Construct a `LilMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): LilMatrix {
    return LilMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Construct a `LilMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, dropTolerance = 0): LilMatrix {
    return LilMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Construct a `LilMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): LilMatrix {
    return LilMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  private findInRow(row: number, col: number): { found: boolean; pos: number } {
    const cols = this._rowCols[row];
    let lo = 0;
    let hi = cols.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      if (cols[mid] === col) return { found: true, pos: mid };
      if (cols[mid] < col) lo = mid + 1;
      else hi = mid - 1;
    }
    return { found: false, pos: lo };
  }

  /** Read entry `(row, col)` via binary search within the row. */
  get(row: number, col: number): number {
    assertSparseBounds('LilMatrix.get', row, col, this.rows, this.cols);
    const { found, pos } = this.findInRow(row, col);
    return found ? this._rowData[row][pos] : 0;
  }

  /**
   * Mutate entry `(row, col)`, maintaining sorted column order within the row.
   * Setting `value === 0` removes the entry.
   *
   * @param row - Row index.
   * @param col - Column index.
   * @param value - Numeric value to store.
   * @returns `this` for chaining.
   */
  set(row: number, col: number, value: number): this {
    assertSparseBounds('LilMatrix.set', row, col, this.rows, this.cols);
    if (typeof value !== 'number') {
      throw new TypeError(`LilMatrix.set: expected numeric value, got ${typeof value}`);
    }
    const { found, pos } = this.findInRow(row, col);
    if (found) {
      if (value === 0) {
        this._rowCols[row].splice(pos, 1);
        this._rowData[row].splice(pos, 1);
        this._nnz--;
      } else {
        this._rowData[row][pos] = value;
      }
    } else if (value !== 0) {
      this._rowCols[row].splice(pos, 0, col);
      this._rowData[row].splice(pos, 0, value);
      this._nnz++;
    }
    return this;
  }

  /** Return a 1-row `LilMatrix` copy of row `index`. */
  getRowView(index: number): LilMatrix {
    if (!Number.isInteger(index) || index < 0 || index >= this.rows) {
      throw new RangeError(
        `LilMatrix.getRowView: row ${index} out of bounds for ${this.rows} rows`
      );
    }
    const out = new LilMatrix(1, this.cols);
    out._rowCols[0] = this._rowCols[index].slice();
    out._rowData[0] = this._rowData[index].slice();
    out._nnz = out._rowCols[0].length;
    return out;
  }

  /** Transpose this LIL matrix. */
  transpose(): LilMatrix {
    return LilMatrix.fromSparseMatrix(this.toSparseMatrix().transpose());
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('LilMatrix.matvec', x, this.cols);
    const y = new Array<number>(this.rows).fill(0);
    for (let i = 0; i < this.rows; i++) {
      const cols = this._rowCols[i];
      const vals = this._rowData[i];
      let sum = 0;
      for (let k = 0; k < cols.length; k++) {
        sum += vals[k] * x[cols[k]];
      }
      y[i] = sum;
    }
    return y;
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('LilMatrix.rmatvec', x, this.rows);
    const y = new Array<number>(this.cols).fill(0);
    for (let i = 0; i < this.rows; i++) {
      const xi = x[i];
      if (xi === 0) continue;
      const cols = this._rowCols[i];
      const vals = this._rowData[i];
      for (let k = 0; k < cols.length; k++) {
        y[cols[k]] += vals[k] * xi;
      }
    }
    return y;
  }

  /** Iterate over stored entries in row-major order. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (let i = 0; i < this.rows; i++) {
      const cols = this._rowCols[i];
      const vals = this._rowData[i];
      for (let k = 0; k < cols.length; k++) {
        yield { row: i, col: cols[k], value: vals[k] };
      }
    }
  }

  /** Extract canonical CSR components. */
  toCSRComponents(): CsrComponents {
    const values = new Float64Array(this._nnz);
    const colIndices = new Int32Array(this._nnz);
    const rowPointers = new Int32Array(this.rows + 1);
    let idx = 0;
    for (let i = 0; i < this.rows; i++) {
      const cols = this._rowCols[i];
      const vals = this._rowData[i];
      for (let k = 0; k < cols.length; k++) {
        colIndices[idx] = cols[k];
        values[idx] = vals[k];
        idx++;
      }
      rowPointers[i + 1] = idx;
    }
    return { rows: this.rows, cols: this.cols, values, colIndices, rowPointers };
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to {@link CscMatrix}. */
  toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to {@link CooMatrix}. */
  toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to {@link DokMatrix}. */
  toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Return a deep copy of this `LilMatrix`. */
  toLIL(): LilMatrix {
    const out = new LilMatrix(this.rows, this.cols);
    for (let i = 0; i < this.rows; i++) {
      out._rowCols[i] = this._rowCols[i].slice();
      out._rowData[i] = this._rowData[i].slice();
    }
    out._nnz = this._nnz;
    return out;
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to {@link DiaMatrix}. */
  toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to {@link BsrMatrix}. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to nested `number[][]`. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Deep copy this `LilMatrix`. */
  clone(): LilMatrix {
    return this.toLIL();
  }
}

defineMatrixBrand(LilMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// DiaMatrix (Diagonal storage — SciPy dia_matrix / dia_array parity)
// ============================================================================

/**
 * Diagonal (DIA) sparse matrix matching `scipy.sparse.dia_matrix`.
 *
 * Uses SciPy's exact column-aligned convention: for diagonal index `d` with
 * offset `k = offsets[d]` (`k = 0` main diagonal, `k > 0` superdiagonal,
 * `k < 0` subdiagonal), entry `A[i, j]` with `j - i = k` is stored at
 * `data[d][j]` for `0 <= i < rows`, `0 <= j < min(cols, data[d].length)`.
 */
export class DiaMatrix implements DiaMatrixLike {
  /** Runtime type tag. */
  readonly type = 'DiaMatrix' as const;
  /** Storage format identifier (`'dia'`). */
  readonly format = 'dia' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Diagonal value rows (one `Float64Array` per offset, column-indexed). */
  readonly data: readonly Float64Array[];
  /** Diagonal offsets (`j - i`). */
  readonly offsets: Int32Array;

  /**
   * Construct a DIA matrix from `(rows, cols, data, offsets)`.
   *
   * @param rows - Number of rows.
   * @param cols - Number of columns.
   * @param data - Array of diagonal value rows (column-aligned per SciPy `dia_matrix`).
   * @param offsets - Integer diagonal offsets (`0` = main, `>0` = upper, `<0` = lower).
   */
  constructor(
    rows: number,
    cols: number,
    data: ReadonlyArray<Float64Array | readonly number[]>,
    offsets: Int32Array | readonly number[]
  ) {
    assertSparseShape('DiaMatrix', rows, cols);
    if (data.length !== offsets.length) {
      throw new RangeError(
        `DiaMatrix: number of data rows (${data.length}) must match offsets length (${offsets.length})`
      );
    }
    const seen = new Set<number>();
    const off = new Int32Array(offsets.length);
    const copiedData: Float64Array[] = [];
    for (let d = 0; d < offsets.length; d++) {
      const k = offsets[d];
      if (typeof k !== 'number' || !Number.isInteger(k)) {
        throw new TypeError(`DiaMatrix: offset at index ${d} must be an integer`);
      }
      if (seen.has(k)) {
        throw new RangeError(`DiaMatrix: duplicate diagonal offset ${k}`);
      }
      seen.add(k);
      off[d] = k;
      const row = data[d];
      const f64 = new Float64Array(row.length);
      for (let j = 0; j < row.length; j++) {
        const v = row[j];
        if (typeof v !== 'number') {
          throw new TypeError(`DiaMatrix: diagonal ${d} entry ${j} must be a number`);
        }
        f64[j] = v;
      }
      copiedData.push(f64);
    }
    this.rows = rows;
    this.cols = cols;
    this.data = copiedData;
    this.offsets = off;
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Number of non-zero stored entries lying within matrix bounds. */
  get nnz(): number {
    let count = 0;
    for (let d = 0; d < this.offsets.length; d++) {
      const k = this.offsets[d];
      const row = this.data[d];
      const jStart = Math.max(0, k);
      const jEnd = Math.min(this.cols, row.length, this.rows + k);
      for (let j = jStart; j < jEnd; j++) {
        if (row[j] !== 0) count++;
      }
    }
    return count;
  }

  /** Construct a `DiaMatrix` from CSR components. */
  static fromCSRComponents(csr: CsrComponents): DiaMatrix {
    const diagMap = new Map<number, Float64Array>();
    const L = Math.min(csr.cols, csr.rows > 0 ? csr.cols : 0);
    for (let i = 0; i < csr.rows; i++) {
      for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
        const v = csr.values[p];
        if (v === 0) continue;
        const j = csr.colIndices[p];
        const k = j - i;
        let arr = diagMap.get(k);
        if (!arr) {
          arr = new Float64Array(L);
          diagMap.set(k, arr);
        }
        arr[j] = v;
      }
    }
    const sortedOffsets = Array.from(diagMap.keys()).sort((a, b) => a - b);
    const data = sortedOffsets.map((k) => diagMap.get(k) ?? new Float64Array(L));
    return new DiaMatrix(csr.rows, csr.cols, data, sortedOffsets);
  }

  /** Construct a `DiaMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix): DiaMatrix {
    return DiaMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix));
  }

  /** Construct a `DiaMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, dropTolerance = 0): DiaMatrix {
    return DiaMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance));
  }

  /** Construct a `DiaMatrix` from a 2-D numeric array. */
  static fromArray(arr: ReadonlyArray<readonly number[]>, dropTolerance = 0): DiaMatrix {
    return DiaMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance));
  }

  /** Read entry `(row, col)`. */
  get(row: number, col: number): number {
    assertSparseBounds('DiaMatrix.get', row, col, this.rows, this.cols);
    const target = col - row;
    for (let d = 0; d < this.offsets.length; d++) {
      if (this.offsets[d] === target) {
        const arr = this.data[d];
        return col < arr.length ? arr[col] : 0;
      }
    }
    return 0;
  }

  /** Transpose this DIA matrix (offset `k` becomes `-k`). */
  transpose(): DiaMatrix {
    return DiaMatrix.fromSparseMatrix(this.toSparseMatrix().transpose());
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('DiaMatrix.matvec', x, this.cols);
    const y = new Array<number>(this.rows).fill(0);
    for (let d = 0; d < this.offsets.length; d++) {
      const k = this.offsets[d];
      const arr = this.data[d];
      const jStart = Math.max(0, k);
      const jEnd = Math.min(this.cols, arr.length, this.rows + k);
      for (let j = jStart; j < jEnd; j++) {
        y[j - k] += arr[j] * x[j];
      }
    }
    return y;
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('DiaMatrix.rmatvec', x, this.rows);
    const y = new Array<number>(this.cols).fill(0);
    for (let d = 0; d < this.offsets.length; d++) {
      const k = this.offsets[d];
      const arr = this.data[d];
      const jStart = Math.max(0, k);
      const jEnd = Math.min(this.cols, arr.length, this.rows + k);
      for (let j = jStart; j < jEnd; j++) {
        y[j] += arr[j] * x[j - k];
      }
    }
    return y;
  }

  /** Iterate over in-bounds non-zero entries across diagonals. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (let d = 0; d < this.offsets.length; d++) {
      const k = this.offsets[d];
      const arr = this.data[d];
      const jStart = Math.max(0, k);
      const jEnd = Math.min(this.cols, arr.length, this.rows + k);
      for (let j = jStart; j < jEnd; j++) {
        const value = arr[j];
        if (value !== 0) {
          yield { row: j - k, col: j, value };
        }
      }
    }
  }

  /** Extract canonical CSR components. */
  toCSRComponents(): CsrComponents {
    const r: number[] = [];
    const c: number[] = [];
    const v: number[] = [];
    for (const e of this.entries()) {
      r.push(e.row);
      c.push(e.col);
      v.push(e.value);
    }
    return tripletsToCsrComponents(this.rows, this.cols, r, c, v);
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to {@link CscMatrix}. */
  toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to {@link CooMatrix}. */
  toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to {@link DokMatrix}. */
  toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to {@link LilMatrix}. */
  toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Return a copy of this `DiaMatrix`. */
  toDIA(): DiaMatrix {
    return new DiaMatrix(this.rows, this.cols, this.data, this.offsets);
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Convert to {@link BsrMatrix}. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to nested `number[][]`. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Deep copy this `DiaMatrix`. */
  clone(): DiaMatrix {
    return this.toDIA();
  }
}

defineMatrixBrand(DiaMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// BsrMatrix (Block Sparse Row — SciPy bsr_matrix / bsr_array parity)
// ============================================================================

/**
 * Block Sparse Row (BSR) sparse matrix storing dense `R × C` sub-blocks in
 * compressed-row block order, matching `scipy.sparse.bsr_matrix`.
 *
 * `data` stores `numBlocks * R * C` doubles in block-major, row-major-within-block
 * order; `indices` stores the block-column index for each block; `indptr` has
 * length `rows / R + 1`.
 */
export class BsrMatrix implements BsrMatrixLike {
  /** Runtime type tag. */
  readonly type = 'BsrMatrix' as const;
  /** Storage format identifier (`'bsr'`). */
  readonly format = 'bsr' as const;
  /** Number of rows. */
  readonly rows: number;
  /** Number of columns. */
  readonly cols: number;
  /** Block dimensions `[R, C]` dividing `[rows, cols]`. */
  readonly blocksize: [number, number];
  /** Flat block data of length `numBlocks * R * C`. */
  readonly data: Float64Array;
  /** Block column indices of length `numBlocks`. */
  readonly indices: Int32Array;
  /** Block row pointers of length `rows / R + 1`. */
  readonly indptr: Int32Array;

  /**
   * Construct a BSR matrix from `(rows, cols, blocksize, data, indices, indptr)`.
   *
   * @param rows - Total number of scalar rows.
   * @param cols - Total number of scalar columns.
   * @param blocksize - `[R, C]` positive integer block shape dividing `[rows, cols]`.
   * @param data - Flat block entries (`numBlocks * R * C`) or 3-D array `[numBlocks][R][C]`.
   * @param indices - Block column index per stored block.
   * @param indptr - Block row pointers (length `rows / R + 1`).
   */
  constructor(
    rows: number,
    cols: number,
    blocksize: [number, number],
    data: Float64Array | number[] | ReadonlyArray<ReadonlyArray<readonly number[]>>,
    indices: Int32Array | number[],
    indptr: Int32Array | number[]
  ) {
    assertSparseShape('BsrMatrix', rows, cols);
    const [R, C] = blocksize;
    if (!Number.isInteger(R) || !Number.isInteger(C) || R < 1 || C < 1) {
      throw new RangeError(`BsrMatrix: blocksize must be positive integers, got [${R}, ${C}]`);
    }
    if (rows % R !== 0 || cols % C !== 0) {
      throw new RangeError(
        `BsrMatrix: shape (${rows}, ${cols}) must be divisible by blocksize (${R}, ${C})`
      );
    }
    const nBlockRows = rows / R;
    const nBlockCols = cols / C;
    this.rows = rows;
    this.cols = cols;
    this.blocksize = [R, C];
    this.indices =
      indices instanceof Int32Array ? new Int32Array(indices) : new Int32Array(indices);
    this.indptr = indptr instanceof Int32Array ? new Int32Array(indptr) : new Int32Array(indptr);

    if (this.indptr.length !== nBlockRows + 1) {
      throw new RangeError(
        `BsrMatrix: indptr length must be ${nBlockRows + 1}, got ${this.indptr.length}`
      );
    }
    if (this.indptr[0] !== 0 || this.indptr[nBlockRows] !== this.indices.length) {
      throw new RangeError('BsrMatrix: invalid indptr endpoints');
    }
    for (let bi = 0; bi < nBlockRows; bi++) {
      if (this.indptr[bi + 1] < this.indptr[bi]) {
        throw new RangeError(`BsrMatrix: indptr must be non-decreasing at block row ${bi}`);
      }
    }
    for (let k = 0; k < this.indices.length; k++) {
      if (this.indices[k] < 0 || this.indices[k] >= nBlockCols) {
        throw new RangeError(
          `BsrMatrix: block column index ${this.indices[k]} out of range for ${nBlockCols} block columns`
        );
      }
    }

    const is3DBlocks = (
      val: Float64Array | number[] | ReadonlyArray<ReadonlyArray<readonly number[]>>
    ): val is ReadonlyArray<ReadonlyArray<readonly number[]>> =>
      Array.isArray(val) && val.length > 0 && Array.isArray(val[0]);

    const expectedLen = this.indices.length * R * C;
    if (data instanceof Float64Array) {
      if (data.length !== expectedLen) {
        throw new RangeError(`BsrMatrix: data length ${data.length} does not match ${expectedLen}`);
      }
      this.data = new Float64Array(data);
    } else if (is3DBlocks(data)) {
      if (data.length !== this.indices.length) {
        throw new RangeError(
          `BsrMatrix: block count ${data.length} does not match indices length ${this.indices.length}`
        );
      }
      const flat = new Float64Array(expectedLen);
      let pos = 0;
      for (let b = 0; b < data.length; b++) {
        const blk = data[b];
        if (blk.length !== R) {
          throw new RangeError(`BsrMatrix: block ${b} has ${blk.length} rows, expected ${R}`);
        }
        for (let r = 0; r < R; r++) {
          if (blk[r].length !== C) {
            throw new RangeError(
              `BsrMatrix: block ${b} row ${r} has ${blk[r].length} cols, expected ${C}`
            );
          }
          for (let c = 0; c < C; c++) {
            flat[pos++] = blk[r][c];
          }
        }
      }
      this.data = flat;
    } else {
      if (data.length !== expectedLen) {
        throw new RangeError(`BsrMatrix: data length ${data.length} does not match ${expectedLen}`);
      }
      const flat = new Float64Array(expectedLen);
      for (let i = 0; i < expectedLen; i++) {
        const val = data[i];
        if (typeof val !== 'number') {
          throw new TypeError(`BsrMatrix: data entry ${i} must be a number`);
        }
        flat[i] = val;
      }
      this.data = flat;
    }
  }

  /** Matrix dimensions `[rows, cols]`. */
  get shape(): [number, number] {
    return [this.rows, this.cols];
  }

  /** Total stored scalar values across all stored blocks (`numBlocks * R * C`, matching SciPy `bsr_matrix.nnz`). */
  get nnz(): number {
    return this.data.length;
  }

  /** Number of stored non-zero blocks. */
  get numBlocks(): number {
    return this.indices.length;
  }

  /** Return stored blocks as a 3-D array `[numBlocks][R][C]`. */
  get blocks(): number[][][] {
    const [R, C] = this.blocksize;
    const out: number[][][] = [];
    for (let b = 0; b < this.indices.length; b++) {
      const base = b * R * C;
      const blk: number[][] = [];
      for (let r = 0; r < R; r++) {
        const row: number[] = [];
        for (let c = 0; c < C; c++) {
          row.push(this.data[base + r * C + c]);
        }
        blk.push(row);
      }
      out.push(blk);
    }
    return out;
  }

  /** Construct a `BsrMatrix` from CSR components with optional `blocksize` (default `[1, 1]`). */
  static fromCSRComponents(csr: CsrComponents, blocksize?: [number, number]): BsrMatrix {
    const [R, C] = blocksize ?? [1, 1];
    if (!Number.isInteger(R) || !Number.isInteger(C) || R < 1 || C < 1) {
      throw new RangeError(`BsrMatrix: blocksize must be positive integers, got [${R}, ${C}]`);
    }
    if (csr.rows % R !== 0 || csr.cols % C !== 0) {
      throw new RangeError(
        `BsrMatrix: shape (${csr.rows}, ${csr.cols}) is not divisible by blocksize (${R}, ${C})`
      );
    }
    const nBlockRows = csr.rows / R;
    const blockSizeProd = R * C;
    const indptr = new Int32Array(nBlockRows + 1);
    const indicesList: number[] = [];
    const dataChunks: Float64Array[] = [];

    for (let bi = 0; bi < nBlockRows; bi++) {
      const rowBlocks = new Map<number, Float64Array>();
      for (let lr = 0; lr < R; lr++) {
        const i = bi * R + lr;
        for (let p = csr.rowPointers[i]; p < csr.rowPointers[i + 1]; p++) {
          const v = csr.values[p];
          if (v === 0) continue;
          const j = csr.colIndices[p];
          const bj = Math.floor(j / C);
          const lc = j - bj * C;
          let blk = rowBlocks.get(bj);
          if (!blk) {
            blk = new Float64Array(blockSizeProd);
            rowBlocks.set(bj, blk);
          }
          blk[lr * C + lc] = v;
        }
      }
      const sortedBlockCols = Array.from(rowBlocks.keys()).sort((a, b) => a - b);
      for (const bj of sortedBlockCols) {
        indicesList.push(bj);
        dataChunks.push(rowBlocks.get(bj) ?? new Float64Array(blockSizeProd));
      }
      indptr[bi + 1] = indicesList.length;
    }

    const flat = new Float64Array(indicesList.length * blockSizeProd);
    for (let b = 0; b < dataChunks.length; b++) {
      flat.set(dataChunks[b], b * blockSizeProd);
    }
    return new BsrMatrix(csr.rows, csr.cols, [R, C], flat, new Int32Array(indicesList), indptr);
  }

  /** Construct a `BsrMatrix` from a {@link SparseMatrix}. */
  static fromSparseMatrix(matrix: SparseMatrix, blocksize?: [number, number]): BsrMatrix {
    return BsrMatrix.fromCSRComponents(csrComponentsFromSparseMatrix(matrix), blocksize);
  }

  /** Construct a `BsrMatrix` from a {@link DenseMatrix}. */
  static fromDense(dense: DenseMatrix, blocksize?: [number, number], dropTolerance = 0): BsrMatrix {
    return BsrMatrix.fromSparseMatrix(SparseMatrix.fromDense(dense, dropTolerance), blocksize);
  }

  /** Construct a `BsrMatrix` from a 2-D numeric array. */
  static fromArray(
    arr: ReadonlyArray<readonly number[]>,
    blocksize?: [number, number],
    dropTolerance = 0
  ): BsrMatrix {
    return BsrMatrix.fromCSRComponents(array2DToCsrComponents(arr, dropTolerance), blocksize);
  }

  /** Read entry `(row, col)`. */
  get(row: number, col: number): number {
    assertSparseBounds('BsrMatrix.get', row, col, this.rows, this.cols);
    const [R, C] = this.blocksize;
    const bi = Math.floor(row / R);
    const bj = Math.floor(col / C);
    const lr = row - bi * R;
    const lc = col - bj * C;
    let sum = 0;
    for (let b = this.indptr[bi]; b < this.indptr[bi + 1]; b++) {
      if (this.indices[b] === bj) {
        sum += this.data[b * R * C + lr * C + lc];
      }
    }
    return sum;
  }

  /** Transpose this BSR matrix (swapping block dimensions `[R, C]` to `[C, R]`). */
  transpose(): BsrMatrix {
    const [R, C] = this.blocksize;
    return BsrMatrix.fromSparseMatrix(this.toSparseMatrix().transpose(), [C, R]);
  }

  /** Matrix-vector product `A * x`. */
  matvec(x: readonly number[]): number[] {
    assertVectorInput('BsrMatrix.matvec', x, this.cols);
    const [R, C] = this.blocksize;
    const nBlockRows = this.rows / R;
    const y = new Array<number>(this.rows).fill(0);
    for (let bi = 0; bi < nBlockRows; bi++) {
      const rowBase = bi * R;
      for (let b = this.indptr[bi]; b < this.indptr[bi + 1]; b++) {
        const colBase = this.indices[b] * C;
        const dataBase = b * R * C;
        for (let r = 0; r < R; r++) {
          let sum = 0;
          const rOff = dataBase + r * C;
          for (let c = 0; c < C; c++) {
            sum += this.data[rOff + c] * x[colBase + c];
          }
          y[rowBase + r] += sum;
        }
      }
    }
    return y;
  }

  /** Transpose matrix-vector product `A^T * x`. */
  rmatvec(x: readonly number[]): number[] {
    assertVectorInput('BsrMatrix.rmatvec', x, this.rows);
    const [R, C] = this.blocksize;
    const nBlockRows = this.rows / R;
    const y = new Array<number>(this.cols).fill(0);
    for (let bi = 0; bi < nBlockRows; bi++) {
      const rowBase = bi * R;
      for (let b = this.indptr[bi]; b < this.indptr[bi + 1]; b++) {
        const colBase = this.indices[b] * C;
        const dataBase = b * R * C;
        for (let r = 0; r < R; r++) {
          const xr = x[rowBase + r];
          if (xr === 0) continue;
          const rOff = dataBase + r * C;
          for (let c = 0; c < C; c++) {
            y[colBase + c] += this.data[rOff + c] * xr;
          }
        }
      }
    }
    return y;
  }

  /** Iterate over all non-zero scalar entries across blocks. */
  *entries(): IterableIterator<MatrixEntry<number>> {
    const [R, C] = this.blocksize;
    const nBlockRows = this.rows / R;
    for (let bi = 0; bi < nBlockRows; bi++) {
      for (let b = this.indptr[bi]; b < this.indptr[bi + 1]; b++) {
        const bj = this.indices[b];
        const base = b * R * C;
        for (let r = 0; r < R; r++) {
          for (let c = 0; c < C; c++) {
            const value = this.data[base + r * C + c];
            if (value !== 0) {
              yield { row: bi * R + r, col: bj * C + c, value };
            }
          }
        }
      }
    }
  }

  /** Extract canonical CSR components. */
  toCSRComponents(): CsrComponents {
    const r: number[] = [];
    const c: number[] = [];
    const v: number[] = [];
    for (const e of this.entries()) {
      r.push(e.row);
      c.push(e.col);
      v.push(e.value);
    }
    return tripletsToCsrComponents(this.rows, this.cols, r, c, v);
  }

  /** Convert to a plain {@link SparseMatrix}. */
  toSparseMatrix(): SparseMatrix {
    return csrComponentsToSparseMatrix(this.toCSRComponents());
  }

  /** Convert to {@link CsrMatrix}. */
  toCSR(): CsrMatrix {
    return CsrMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSR}. */
  tocsr(): CsrMatrix {
    return this.toCSR();
  }

  /** Convert to {@link CscMatrix}. */
  toCSC(): CscMatrix {
    return CscMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCSC}. */
  tocsc(): CscMatrix {
    return this.toCSC();
  }

  /** Convert to {@link CooMatrix}. */
  toCOO(): CooMatrix {
    return CooMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toCOO}. */
  tocoo(): CooMatrix {
    return this.toCOO();
  }

  /** Convert to {@link DokMatrix}. */
  toDOK(): DokMatrix {
    return DokMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDOK}. */
  todok(): DokMatrix {
    return this.toDOK();
  }

  /** Convert to {@link LilMatrix}. */
  toLIL(): LilMatrix {
    return LilMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toLIL}. */
  tolil(): LilMatrix {
    return this.toLIL();
  }

  /** Convert to {@link DiaMatrix}. */
  toDIA(): DiaMatrix {
    return DiaMatrix.fromCSRComponents(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDIA}. */
  todia(): DiaMatrix {
    return this.toDIA();
  }

  /** Return a copy (or re-blocked copy if `blocksize` is specified) of this `BsrMatrix`. */
  toBSR(blocksize?: [number, number]): BsrMatrix {
    if (
      blocksize === undefined ||
      (blocksize[0] === this.blocksize[0] && blocksize[1] === this.blocksize[1])
    ) {
      return new BsrMatrix(
        this.rows,
        this.cols,
        [this.blocksize[0], this.blocksize[1]],
        this.data,
        this.indices,
        this.indptr
      );
    }
    return BsrMatrix.fromCSRComponents(this.toCSRComponents(), blocksize);
  }

  /** SciPy-style lowercase alias for {@link toBSR}. */
  tobsr(blocksize?: [number, number]): BsrMatrix {
    return this.toBSR(blocksize);
  }

  /** Convert to {@link DenseMatrix}. */
  toDense(): DenseMatrix {
    return csrComponentsToDense(this.toCSRComponents());
  }

  /** SciPy-style lowercase alias for {@link toDense}. */
  todense(): DenseMatrix {
    return this.toDense();
  }

  /** Convert to nested `number[][]`. */
  toArray(): number[][] {
    return this.toDense().toArray();
  }

  /** SciPy-style lowercase alias for {@link toArray}. */
  toarray(): number[][] {
    return this.toArray();
  }

  /** Deep copy this `BsrMatrix`. */
  clone(): BsrMatrix {
    return this.toBSR();
  }
}

defineMatrixBrand(BsrMatrix.prototype, SPARSE_FORMAT_BRAND);

// ============================================================================
// Register converters for SparseMatrix.prototype.toCSC() / .toCOO() / ...
// ============================================================================

registerSparseFormatConverters({
  toCSC: (csr) => CscMatrix.fromCSRComponents(csr),
  toCOO: (csr) => CooMatrix.fromCSRComponents(csr),
  toDOK: (csr) => DokMatrix.fromCSRComponents(csr),
  toLIL: (csr) => LilMatrix.fromCSRComponents(csr),
  toDIA: (csr) => DiaMatrix.fromCSRComponents(csr),
  toBSR: (csr, blocksize) => BsrMatrix.fromCSRComponents(csr, blocksize),
});

// ============================================================================
// Functional Format Converters & Type Guards (SciPy scipy.sparse parity)
// ============================================================================

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Compressed Sparse Row ({@link CsrMatrix}).
 *
 * @param input - Matrix to convert.
 * @returns A {@link CsrMatrix} instance (which is also a {@link SparseMatrix}).
 */
export function tocsr(input: SparseMatrixInput): CsrMatrix {
  return CsrMatrix.fromCSRComponents(inputToCsrComponents(input, 'tocsr'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Compressed Sparse Column ({@link CscMatrix}).
 *
 * @param input - Matrix to convert.
 * @returns A {@link CscMatrix} instance.
 */
export function tocsc(input: SparseMatrixInput): CscMatrix {
  if (input instanceof CscMatrix) return input.clone();
  return CscMatrix.fromCSRComponents(inputToCsrComponents(input, 'tocsc'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Coordinate ({@link CooMatrix}) format.
 *
 * @param input - Matrix to convert.
 * @returns A {@link CooMatrix} instance.
 */
export function tocoo(input: SparseMatrixInput): CooMatrix {
  if (input instanceof CooMatrix) return input.clone();
  return CooMatrix.fromCSRComponents(inputToCsrComponents(input, 'tocoo'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Dictionary-of-Keys ({@link DokMatrix}) format.
 *
 * @param input - Matrix to convert.
 * @returns A {@link DokMatrix} instance.
 */
export function todok(input: SparseMatrixInput): DokMatrix {
  if (input instanceof DokMatrix) return input.clone();
  return DokMatrix.fromCSRComponents(inputToCsrComponents(input, 'todok'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to List-of-Lists ({@link LilMatrix}) format.
 *
 * @param input - Matrix to convert.
 * @returns A {@link LilMatrix} instance.
 */
export function tolil(input: SparseMatrixInput): LilMatrix {
  if (input instanceof LilMatrix) return input.clone();
  return LilMatrix.fromCSRComponents(inputToCsrComponents(input, 'tolil'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Diagonal ({@link DiaMatrix}) format.
 *
 * @param input - Matrix to convert.
 * @returns A {@link DiaMatrix} instance.
 */
export function todia(input: SparseMatrixInput): DiaMatrix {
  if (input instanceof DiaMatrix) return input.clone();
  return DiaMatrix.fromCSRComponents(inputToCsrComponents(input, 'todia'));
}

/**
 * Convert a sparse matrix, dense matrix, or 2-D numeric array to Block Sparse Row ({@link BsrMatrix}) format.
 *
 * @param input - Matrix to convert.
 * @param blocksize - Optional `[R, C]` block dimensions dividing `[rows, cols]` (default `[1, 1]`).
 * @returns A {@link BsrMatrix} instance.
 */
export function tobsr(input: SparseMatrixInput, blocksize?: [number, number]): BsrMatrix {
  if (input instanceof BsrMatrix) return input.toBSR(blocksize);
  return BsrMatrix.fromCSRComponents(inputToCsrComponents(input, 'tobsr'), blocksize);
}

/**
 * Return `true` if `value` is any MathTS sparse matrix ({@link SparseMatrix}, {@link CsrMatrix},
 * {@link CscMatrix}, {@link CooMatrix}, {@link DokMatrix}, {@link LilMatrix}, {@link DiaMatrix},
 * or {@link BsrMatrix}). Matches `scipy.sparse.issparse`.
 *
 * @param value - Value to inspect.
 * @returns Whether `value` is a sparse matrix.
 */
export function issparse(value: unknown): value is AnySparseMatrix {
  return isSparseMatrix(value) || isSparseFormatObject(value);
}

/**
 * Return `true` if `value` is a sparse matrix (SciPy `scipy.sparse.isspmatrix` alias for {@link issparse}).
 *
 * @param value - Value to inspect.
 * @returns Whether `value` is a sparse matrix.
 */
export function isspmatrix(value: unknown): value is AnySparseMatrix {
  return issparse(value);
}
