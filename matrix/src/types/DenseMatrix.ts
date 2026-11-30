/**
 * Dense Matrix Implementation
 *
 * Row-major dense matrix backed by Float64Array for efficient storage
 * and operations. Supports views (slices without copying) where possible.
 *
 * @packageDocumentation
 */

import { jsonTagged, typeOf, type JsonTagged } from '@danielsimonjr/mathts-core/internal';
import { Matrix, MatrixEntry, SliceSpec } from './Matrix.js';
import * as arithmetic from './dense/arithmetic.js';
import * as reduction from './dense/reduction.js';
import { assertDenseMatrixSize } from './dense/limits.js';
import { contiguousDenseData } from './dense/storage.js';
import { DENSE_MATRIX_BRAND, defineMatrixBrand } from './type-marker.js';
import {
  checkJsonTag,
  diagonalLayout,
  readJsonNumber,
  readJsonSize,
  type DenseMatrixJSON,
} from './matrix-json.js';

/**
 * Throw the TypeError of the constructor when an entry of row `i`, column `j` of a nested matrix
 * is not a number. Every reader that copies a nested array into Float64 storage calls it, so no
 * reader coerces a string, a null or an object to a number (#1003).
 */
export function assertNestedEntry(value: unknown, i: number, j: number): asserts value is number {
  if (typeof value !== 'number') {
    throw new TypeError(
      `DenseMatrix nested array must contain numbers; row ${i} column ${j} is ${typeOf(value)}`
    );
  }
}

/** Throw the TypeError of the constructor when entry `j` of a flat array is not a number. */
function assertFlatEntry(value: unknown, j: number): asserts value is number {
  if (typeof value !== 'number') {
    throw new TypeError(`DenseMatrix array must contain numbers; element ${j} is ${typeOf(value)}`);
  }
}

/**
 * Numeric matrix literal: reject empty, jagged, and non-numeric cells.
 * A 1-D array of numbers gives one row (a 1 x n matrix).
 */
function readNestedMatrix(nested: readonly unknown[]): {
  rows: number;
  cols: number;
  data: number[][];
  rank: 1 | 2;
} {
  if (nested.length === 0) {
    throw new TypeError(
      'DenseMatrix nested array must be a non-empty rectangular array of numbers'
    );
  }
  const rows = nested.length;
  const first = nested[0];
  if (!Array.isArray(first)) {
    const row: number[] = [];
    for (let j = 0; j < rows; j++) {
      const value = nested[j];
      if (Array.isArray(value)) {
        throw new TypeError(
          `DenseMatrix nested array must be rectangular; element ${j} is an array but element 0 is not`
        );
      }
      assertFlatEntry(value, j);
      row.push(value);
    }
    assertDenseMatrixSize(1, rows);
    return { rows: 1, cols: rows, data: [row], rank: 1 };
  }
  if (first.length === 0) {
    throw new TypeError(
      'DenseMatrix nested array must be a non-empty rectangular array of numbers'
    );
  }
  const cols = first.length;
  const data: number[][] = [];
  for (let i = 0; i < rows; i++) {
    const row = nested[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`DenseMatrix nested array must be rectangular; row ${i} is not an array`);
    }
    if (row.length !== cols) {
      throw new TypeError(
        `DenseMatrix nested array must be rectangular; row ${i} has length ${row.length}, expected ${cols}`
      );
    }
    const numeric: number[] = [];
    for (let j = 0; j < cols; j++) {
      const value: unknown = row[j];
      assertNestedEntry(value, i, j);
      numeric.push(value);
    }
    data.push(numeric);
  }
  assertDenseMatrixSize(rows, cols);
  return { rows, cols, data, rank: 2 };
}

/**
 * Dense matrix implementation using Float64Array
 *
 * Data is stored in row-major order for cache-friendly row access.
 * All operations return new matrices (immutable API).
 */
export class DenseMatrix extends Matrix<number> {
  readonly type = 'DenseMatrix' as const;
  readonly rows: number;
  readonly cols: number;
  readonly #rank: 1 | 2;

  /**
   * Logical dimensions. A flat input is rank 1 and uses one row internally.
   * An explicit row matrix such as `[[1, 2]]` remains rank 2.
   */
  get shape(): number[] {
    return this.#rank === 1 ? [this.cols] : [this.rows, this.cols];
  }

  /**
   * Internal data storage (row-major Float64Array)
   */
  private readonly data!: Float64Array;

  /**
   * Whether this matrix is a view into another matrix's data
   */
  private readonly isView: boolean;

  /**
   * Offset into data array (for views)
   */
  private readonly offset: number;

  /**
   * Stride between rows (for views)
   */
  private readonly rowStride: number;

  /**
   * Create a new DenseMatrix
   *
   * @param rows - Number of rows, or a nested array of numbers. A 1-D array gives a 1 x n row matrix.
   * @param cols - Number of columns
   * @param data - Optional initial data (row-major order)
   */
  constructor(
    rows: number | number[][] | number[],
    cols?: number,
    data?: Float64Array | number[] | number[][],
    viewConfig?: { isView: boolean; offset: number; rowStride: number; rank?: 1 | 2 }
  ) {
    super();

    let nRows: number;
    let nCols: number;
    let dataArg = data;
    let rank = viewConfig?.rank ?? 2;

    if (Array.isArray(rows)) {
      if (cols !== undefined || dataArg !== undefined) {
        throw new TypeError(
          'DenseMatrix(nested array) accepts one argument; use new DenseMatrix(rows, cols) for dimensions'
        );
      }
      const nested = readNestedMatrix(rows);
      nRows = nested.rows;
      nCols = nested.cols;
      dataArg = nested.data;
      rank = nested.rank;
      cols = nCols;
      rows = nRows;
    } else {
      if (cols === undefined) {
        throw new TypeError(
          'DenseMatrix constructor is (rows, cols). Use DenseMatrix.fromArray(number[][]) or new DenseMatrix([[...]])'
        );
      }
      nRows = rows;
      nCols = cols;
      assertDenseMatrixSize(nRows, nCols);
    }

    this.rows = nRows;
    this.cols = nCols;
    this.#rank = rank;

    if (viewConfig) {
      // View into existing data
      this.isView = viewConfig.isView;
      this.offset = viewConfig.offset;
      this.rowStride = viewConfig.rowStride;
      this.data = data as Float64Array;
    } else {
      this.isView = false;
      this.offset = 0;
      this.rowStride = nCols;

      const alloc = dataArg;
      if (alloc === undefined) {
        // Zero-initialized matrix
        this.data = new Float64Array(nRows * nCols);
      } else if (alloc instanceof Float64Array) {
        if (alloc.length !== nRows * nCols) {
          throw new Error(
            `Data length ${alloc.length} does not match dimensions ${nRows}×${nCols}`
          );
        }
        this.data = alloc;
      } else if (Array.isArray(alloc)) {
        if (Array.isArray(alloc[0])) {
          // Nested array
          const nested = alloc as number[][];
          if (nested.length !== nRows) {
            throw new Error(`Expected ${nRows} rows, got ${nested.length}`);
          }
          this.data = new Float64Array(nRows * nCols);
          for (let i = 0; i < nRows; i++) {
            if (nested[i].length !== nCols) {
              throw new Error(`Row ${i} has ${nested[i].length} elements, expected ${nCols}`);
            }
            const row = nested[i];
            for (let j = 0; j < nCols; j++) {
              const value: unknown = row[j];
              assertNestedEntry(value, i, j);
              this.data[i * nCols + j] = value;
            }
          }
        } else {
          // Flat array
          const flat = alloc as number[];
          if (flat.length !== nRows * nCols) {
            throw new Error(
              `Data length ${flat.length} does not match dimensions ${nRows}×${nCols}`
            );
          }
          this.data = new Float64Array(flat.length);
          for (let j = 0; j < flat.length; j++) {
            const value: unknown = flat[j];
            assertFlatEntry(value, j);
            this.data[j] = value;
          }
        }
      } else {
        throw new TypeError(
          `DenseMatrix data must be a Float64Array, number[] or number[][], got ${typeof alloc}`
        );
      }
    }
  }

  // =========================================================================
  // Static Factory Methods
  // =========================================================================

  /**
   * Create a matrix from a nested array. A 1-D array gives a 1 x n row matrix.
   */
  static fromArray(arr: number[][] | number[]): DenseMatrix {
    if (arr.length === 0) {
      return new DenseMatrix(1, 0, new Float64Array(0), {
        isView: false,
        offset: 0,
        rowStride: 0,
        rank: 1,
      });
    }
    return new DenseMatrix(arr);
  }

  /**
   * Create a matrix from a flat array with specified dimensions
   */
  static fromFlat(rows: number, cols: number, data: number[]): DenseMatrix {
    return new DenseMatrix(rows, cols, data);
  }

  /**
   * Create a zero matrix
   */
  static zeros(rows: number, cols: number): DenseMatrix {
    return new DenseMatrix(rows, cols);
  }

  /**
   * Create a matrix filled with ones
   */
  static ones(rows: number, cols: number): DenseMatrix {
    assertDenseMatrixSize(rows, cols);
    const data = new Float64Array(rows * cols).fill(1);
    return new DenseMatrix(rows, cols, data);
  }

  /**
   * Create an identity matrix
   */
  static identity(n: number): DenseMatrix {
    assertDenseMatrixSize(n, n);
    const data = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      data[i * n + i] = 1;
    }
    return new DenseMatrix(n, n, data);
  }

  /**
   * Create a diagonal matrix from values
   */
  static diag(values: number[]): DenseMatrix {
    const n = values.length;
    assertDenseMatrixSize(n, n);
    const data = new Float64Array(n * n);
    for (let i = 0; i < n; i++) {
      data[i * n + i] = values[i];
    }
    return new DenseMatrix(n, n, data);
  }

  /**
   * Create a matrix filled with a constant value
   */
  static fill(rows: number, cols: number, value: number): DenseMatrix {
    assertDenseMatrixSize(rows, cols);
    const data = new Float64Array(rows * cols).fill(value);
    return new DenseMatrix(rows, cols, data);
  }

  /**
   * Create a matrix with random values in [0, 1)
   */
  static random(rows: number, cols: number): DenseMatrix {
    assertDenseMatrixSize(rows, cols);
    const data = new Float64Array(rows * cols);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random();
    }
    return new DenseMatrix(rows, cols, data);
  }

  /**
   * An m x n matrix with `value` on the k-th diagonal and `defaultValue` elsewhere (mathjs
   * `DenseMatrix.diagonal`). k = 0 is the main diagonal, k > 0 above it, k < 0 below it.
   * The storage is Float64, so there is no `datatype` argument; `diagonal` of functions'
   * matrices takes any value type.
   * @param size - `[rows, cols]`
   * @param value - one number for every diagonal entry, or one number per entry (an array or a
   *   matrix whose length is the length of the diagonal)
   * @param k - the diagonal, an integer
   * @param defaultValue - the value off the diagonal
   * @throws TypeError for a bad size or a non-integer k
   * @throws RangeError when the values do not have the length of the diagonal
   */
  static diagonal(
    size: readonly number[],
    value: number | readonly number[] | DenseMatrix,
    k: number = 0,
    defaultValue: number = 0
  ): DenseMatrix {
    const values = value instanceof DenseMatrix ? value.toFlatArray() : value;
    const d = diagonalLayout('DenseMatrix', size, values, k);
    assertDenseMatrixSize(d.rows, d.cols);
    const data = new Float64Array(d.rows * d.cols);
    if (defaultValue !== 0) data.fill(defaultValue);
    for (let i = 0; i < d.length; i++) {
      data[(d.rowStart + i) * d.cols + d.colStart + i] = d.valueAt(i);
    }
    return new DenseMatrix(d.rows, d.cols, data);
  }

  /**
   * Read the JSON of a dense matrix (mathjs `DenseMatrix.fromJSON`): `{ data, size }` with the
   * `mathts` or `mathjs` type key or none, as {@link DenseMatrix.toJSON} and mathjs write it.
   * The entries must be numbers (or the `replacer` form of a non-finite number); `reviver` of
   * functions revives a matrix of any value type.
   * @throws TypeError for other data, a size that does not match it, or the JSON of another type
   */
  static fromJSON(json: DenseMatrixJSON): DenseMatrix {
    checkJsonTag(json, 'DenseMatrix');
    const size = readJsonSize(json.size, 'DenseMatrix', true);
    const data = json.data;
    const mismatch = (): TypeError =>
      new TypeError(`DenseMatrix.fromJSON: data does not have size ${JSON.stringify(size)}`);
    if (!Array.isArray(data) || data.length !== size[0]) throw mismatch();
    if (size.length === 1) {
      const flat = data.map((v: unknown) => readJsonNumber(v, 'DenseMatrix'));
      return DenseMatrix.fromArray(flat);
    }
    const [rows, cols] = size;
    assertDenseMatrixSize(rows, cols);
    const out = new Float64Array(rows * cols);
    for (let i = 0; i < rows; i++) {
      const row: unknown = data[i];
      if (!Array.isArray(row) || row.length !== cols) throw mismatch();
      for (let j = 0; j < cols; j++) out[i * cols + j] = readJsonNumber(row[j], 'DenseMatrix');
    }
    return new DenseMatrix(rows, cols, out);
  }

  // =========================================================================
  // Element Access
  // =========================================================================

  /**
   * Get element at (row, col)
   * O(1) access time
   */
  get(row: number, col: number): number {
    this.checkBounds(row, col);
    return this.data[this.offset + row * this.rowStride + col];
  }

  /**
   * Set element at (row, col) - returns new matrix
   */
  set(row: number, col: number, value: number): DenseMatrix {
    this.checkBounds(row, col);
    const newData = this.toFlatFloat64Array();
    newData[row * this.cols + col] = value;
    return this.withPackedStorage(newData);
  }

  /**
   * Get the raw Float64Array data (copy if view, reference otherwise)
   */
  private toFlatFloat64Array(): Float64Array {
    if (!this.isView && this.offset === 0 && this.rowStride === this.cols) {
      // Return a copy of the data
      return new Float64Array(this.data);
    }
    // Extract data from view
    const result = new Float64Array(this.rows * this.cols);
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        result[i * this.cols + j] = this.data[this.offset + i * this.rowStride + j];
      }
    }
    return result;
  }

  // =========================================================================
  // Row/Column/Slice Operations
  // =========================================================================

  /**
   * Get a row as a 1×n matrix (view, no copy)
   */
  row(index: number): DenseMatrix {
    if (index < 0 || index >= this.rows) {
      throw new RangeError(`Row index ${index} out of bounds for matrix with ${this.rows} rows`);
    }
    return new DenseMatrix(1, this.cols, this.data, {
      isView: true,
      offset: this.offset + index * this.rowStride,
      rowStride: this.rowStride,
    });
  }

  /**
   * Get a column as an m×1 matrix (copy, since data is row-major)
   */
  column(index: number): DenseMatrix {
    if (index < 0 || index >= this.cols) {
      throw new RangeError(
        `Column index ${index} out of bounds for matrix with ${this.cols} columns`
      );
    }
    const data = new Float64Array(this.rows);
    for (let i = 0; i < this.rows; i++) {
      data[i] = this.get(i, index);
    }
    return new DenseMatrix(this.rows, 1, data);
  }

  /**
   * Get a submatrix
   */
  slice(spec: SliceSpec): DenseMatrix {
    const rowStart = spec.rowStart ?? 0;
    const rowEnd = spec.rowEnd ?? this.rows;
    const colStart = spec.colStart ?? 0;
    const colEnd = spec.colEnd ?? this.cols;

    if (rowStart < 0 || rowEnd > this.rows || colStart < 0 || colEnd > this.cols) {
      throw new RangeError('Slice indices out of bounds');
    }
    if (rowStart >= rowEnd || colStart >= colEnd) {
      throw new Error('Invalid slice: start must be less than end');
    }

    const newRows = rowEnd - rowStart;
    const newCols = colEnd - colStart;

    // For contiguous columns, create a view
    if (colStart === 0 && colEnd === this.cols) {
      return new DenseMatrix(newRows, newCols, this.data, {
        isView: true,
        offset: this.offset + rowStart * this.rowStride,
        rowStride: this.rowStride,
      });
    }

    // Otherwise, copy the data
    const data = new Float64Array(newRows * newCols);
    for (let i = 0; i < newRows; i++) {
      for (let j = 0; j < newCols; j++) {
        data[i * newCols + j] = this.get(rowStart + i, colStart + j);
      }
    }
    return new DenseMatrix(newRows, newCols, data);
  }

  /**
   * Get the diagonal elements
   */
  diagonal(k: number = 0): DenseMatrix {
    const diagLength = Math.min(this.rows - Math.max(0, -k), this.cols - Math.max(0, k));

    if (diagLength <= 0) {
      return new DenseMatrix(0, 1);
    }

    const data = new Float64Array(diagLength);
    const rowOffset = Math.max(0, -k);
    const colOffset = Math.max(0, k);

    for (let i = 0; i < diagLength; i++) {
      data[i] = this.get(rowOffset + i, colOffset + i);
    }

    return new DenseMatrix(diagLength, 1, data);
  }

  // =========================================================================
  // Arithmetic Operations
  // =========================================================================

  /**
   * Matrix addition
   */
  add(other: Matrix<number>): DenseMatrix {
    this.checkDimensionsMatch(other);
    return new DenseMatrix(this.rows, this.cols, arithmetic.add(this, other));
  }

  /**
   * Matrix subtraction
   */
  subtract(other: Matrix<number>): DenseMatrix {
    this.checkDimensionsMatch(other);
    return new DenseMatrix(this.rows, this.cols, arithmetic.subtract(this, other));
  }

  /**
   * Element-wise multiplication (Hadamard product)
   */
  multiplyElementwise(other: Matrix<number>): DenseMatrix {
    this.checkDimensionsMatch(other);
    return new DenseMatrix(this.rows, this.cols, arithmetic.multiplyElementwise(this, other));
  }

  /**
   * Matrix multiplication
   */
  multiply(other: Matrix<number> | number): DenseMatrix {
    if (typeof other === 'number') {
      return this.scale(other);
    }
    if (other == null || typeof (other as Matrix<number>).rows !== 'number') {
      throw new TypeError(
        `DenseMatrix.multiply expects a matrix operand (matrix product). For a scalar, use .scale(k) or .multiply(scalar).`
      );
    }
    this.checkMultiplyDimensions(other);
    assertDenseMatrixSize(this.rows, other.cols);
    return new DenseMatrix(this.rows, other.cols, arithmetic.multiply(this, other));
  }

  /**
   * Scalar multiplication
   */
  scale(scalar: number): DenseMatrix {
    return this.withPackedStorage(arithmetic.scale(this, scalar));
  }

  /**
   * Matrix transpose
   */
  transpose(): DenseMatrix {
    return new DenseMatrix(this.cols, this.rows, arithmetic.transpose(this));
  }

  /**
   * Negate all elements
   */
  negate(): DenseMatrix {
    return this.scale(-1);
  }

  // =========================================================================
  // Reduction Operations
  // =========================================================================

  /**
   * Sum of all elements
   */
  sum(): number {
    return reduction.sum(this);
  }

  /**
   * Mean of all elements
   */
  mean(): number {
    return reduction.mean(this);
  }

  /**
   * Minimum element
   */
  min(): number {
    return reduction.min(this);
  }

  /**
   * Maximum element
   */
  max(): number {
    return reduction.max(this);
  }

  /**
   * Frobenius norm (sqrt of sum of squared elements)
   */
  norm(): number {
    return reduction.norm(this);
  }

  /**
   * Trace (sum of diagonal elements)
   */
  trace(): number {
    return reduction.trace(this);
  }

  // =========================================================================
  // Conversion Methods
  // =========================================================================

  /**
   * Convert to nested array. Each row is a new array, read straight from the
   * storage (a view honours its offset and row stride), so the result never
   * aliases the matrix.
   */
  toArray(): number[][] {
    const { rows, cols, data, offset, rowStride } = this;
    const result = new Array<number[]>(rows);
    for (let i = 0; i < rows; i++) {
      const base = offset + i * rowStride;
      const row = new Array<number>(cols);
      for (let j = 0; j < cols; j++) row[j] = data[base + j];
      result[i] = row;
    }
    return result;
  }

  /**
   * Convert to flat array (row-major)
   */
  toFlatArray(): number[] {
    return Array.from(this.toFlatFloat64Array());
  }

  /**
   * Get the underlying Float64Array (copy)
   */
  toFloat64Array(): Float64Array {
    return this.toFlatFloat64Array();
  }

  /**
   * The JSON form, the mathjs layout: `{ data, size }` under the type key, `data` nested by
   * `size` (a flat array for a 1-D matrix). {@link DenseMatrix.fromJSON} reads it back, and
   * `reviver` of functions revives it as a functions matrix.
   */
  toJSON(): JsonTagged<'DenseMatrix', { data: number[][] | number[]; size: number[] }> {
    const size = this.shape;
    const data = size.length === 1 ? this.toFlatArray() : this.toArray();
    return jsonTagged('DenseMatrix', { data, size });
  }

  /**
   * Clone the matrix
   */
  clone(): DenseMatrix {
    return this.withPackedStorage(this.toFlatFloat64Array());
  }

  private withPackedStorage(data: Float64Array): DenseMatrix {
    return new DenseMatrix(this.rows, this.cols, data, {
      isView: false,
      offset: 0,
      rowStride: this.cols,
      rank: this.#rank,
    });
  }

  /**
   * Convert to sparse matrix (CSR format)
   *
   * This is a synchronous conversion that creates a SparseMatrix
   * containing only the non-zero elements of this matrix.
   *
   * @param dropTolerance - Values below this threshold are treated as zero
   * @returns SparseMatrix representation (typed as the `Matrix` base — the
   *   `SparseMatrix` subtype is loaded lazily to avoid an import cycle)
   */
  toSparse(dropTolerance: number = 0): Matrix {
    // Build CSR components directly to avoid circular import issues
    const values: number[] = [];
    const colIndices: number[] = [];
    const rowPointers: number[] = [0];

    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        const val = this.get(i, j);
        if (Math.abs(val) > dropTolerance) {
          values.push(val);
          colIndices.push(j);
        }
      }
      rowPointers.push(values.length);
    }

    // SparseMatrix registers its constructor here when its module loads
    // (see `registerSparseMatrixFactory`), which avoids a static
    // DenseMatrix <-> SparseMatrix import cycle and works in pure ESM (no `require`).
    if (sparseMatrixFactory === undefined) {
      throw new Error(
        'DenseMatrix.toSparse: SparseMatrix is not loaded; import it from @danielsimonjr/mathts-matrix'
      );
    }
    return sparseMatrixFactory(
      this.rows,
      this.cols,
      new Float64Array(values),
      new Int32Array(colIndices),
      new Int32Array(rowPointers)
    );
  }

  // =========================================================================
  // Iteration
  // =========================================================================

  /**
   * Iterate over entries with indices
   */
  *entries(): IterableIterator<MatrixEntry<number>> {
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        yield { row: i, col: j, value: this.get(i, j) };
      }
    }
  }

  /**
   * Iterate over values (row-major)
   */
  *values(): IterableIterator<number> {
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        yield this.get(i, j);
      }
    }
  }

  /**
   * Support for...of iteration (iterates over values)
   */
  [Symbol.iterator](): IterableIterator<number> {
    return this.values();
  }

  // =========================================================================
  // Map/Apply Operations
  // =========================================================================

  /**
   * Apply a numeric callback as `fn(value, row, col)`.
   * Wrap unary callbacks with optional positional arguments before passing them.
   */
  map(fn: (value: number, row: number, col: number) => number): DenseMatrix {
    const result = new Float64Array(this.rows * this.cols);
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        result[i * this.cols + j] = fn(this.get(i, j), i, j);
      }
    }
    return this.withPackedStorage(result);
  }

  /**
   * Apply a function to each element (no return, for side effects)
   */
  forEach(fn: (value: number, row: number, col: number) => void): void {
    for (let i = 0; i < this.rows; i++) {
      for (let j = 0; j < this.cols; j++) {
        fn(this.get(i, j), i, j);
      }
    }
  }
}

// The brand that `isDenseMatrix` reads, so a DenseMatrix of a second copy of the package passes.
defineMatrixBrand(DenseMatrix.prototype, DENSE_MATRIX_BRAND);

/**
 * Type guard for DenseMatrix. The type guard reads the prototype brand, so a DenseMatrix of a
 * second copy of the package passes too (#1041).
 */
export function isDenseMatrix(value: unknown): value is DenseMatrix {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { [DENSE_MATRIX_BRAND]?: unknown })[DENSE_MATRIX_BRAND] === true
  );
}

type SparseFactory = (
  rows: number,
  cols: number,
  values: Float64Array,
  colIndices: Int32Array,
  rowPointers: Int32Array
) => Matrix;

let sparseMatrixFactory: SparseFactory | undefined;

/**
 * Internal: called by SparseMatrix.ts at module load so `DenseMatrix.toSparse`
 * can build a CSR matrix without importing it (no import cycle). Not re-exported
 * from the package index.
 */
export function registerSparseMatrixFactory(factory: SparseFactory): void {
  sparseMatrixFactory = factory;
}

/**
 * Row-major Float64 storage for in-package kernels (see `dense/storage.ts`).
 * Returns the backing array when the matrix is contiguous and a copy otherwise.
 * Not re-exported from `matrix/src/index.ts`.
 */
export function denseContiguousData(matrix: DenseMatrix): Float64Array {
  // A DenseMatrix always matches the storage shape; the fallback is a copy.
  return contiguousDenseData(matrix) ?? matrix.toFloat64Array();
}
