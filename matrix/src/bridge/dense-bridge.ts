/**
 * mathjs-compatible dense matrix adapter.
 *
 * Stores data as nested number[][] (what mathjs factories expect) while
 * providing conversion to/from the native Float64Array-backed DenseMatrix.
 */

import {
  DimensionError,
  formatGeneric,
  getArrayDataType,
  arraySize,
  validate,
  validateIndex,
  resize as resizeArray,
  reshape as reshapeArray,
  processSizesWildcard,
  unsqueeze,
  broadcastTo,
  jsonTagged,
  type JsonTagged,
} from '@danielsimonjr/mathts-core/internal';
import { factoryTypeOf as typeOf } from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from './allocation.js';
import { backendManager, DenseMatrix } from '../index.js';
import {
  validateRowSwap,
  type MatrixIndexLike,
  type IndexSelector,
  matrixIndexSelectors,
  validateIndexSelection,
  _adaptCallbackArity,
  diagonalIndex,
  acceptOwned,
  validateFindMatrix,
  unwrapNestedMatrices,
  typeName,
  copyAxes,
  walkAxes,
  eachAxes,
  isBridgeMatrix,
  sizeList,
  inferSize,
} from './bridge-helpers.js';

// Do not call `backendManager.initialize()` at import time. That compiles and
// instantiates the AssemblyScript module on every process that loads the
// factory graph, including each `bun test --isolate` worker. On Bun 1.4.2 the
// instantiate callback races the test runner (`JSWebAssemblyInstance::finalizeCreation`
// null unwrap, SIGSEGV, reported as exit 137) while peak RSS stays ~0.37 GB.
// `multiply` / `transpose` stay on the synchronous JS backend until a caller
// initializes the manager explicitly.

/**
 * Dense matrix of numbers with the mathjs `DenseMatrix` interface that the activated
 * factory functions expect.
 *
 * The matrix keeps its data as a nested array in `_data`. Use `toNative` and `fromNative`
 * to convert to and from the MathTS `DenseMatrix`.
 */
export class BridgeDenseMatrix {
  /** The matrix flag. The prototype holds the value (see `Object.defineProperty` below). */
  declare readonly isMatrix: boolean;
  _data: number[][];
  _size: number[];
  _datatype: string | undefined;

  constructor(data?: number[][] | { data: number[][]; size: number[]; datatype?: string }) {
    if (!data) {
      // An empty dense matrix has one axis of length 0, as in mathjs.
      this._data = [];
      this._size = [0];
    } else if (Array.isArray(data)) {
      // Untrusted nested data: every row must match the size of the first one (mathjs `validate`).
      // A producer that knows the size passes `{ data, size }`, which is not validated or copied.
      // As in mathjs, the matrix holds a copy, so a write to the matrix does not change `data`.
      const { rows, size } = BridgeDenseMatrix._validateRows(data);
      this._size = size;
      this._data = copyAxes(rows, size.length) as number[][];
    } else if (
      typeof data !== 'object' ||
      !Array.isArray((data as { data?: unknown }).data) ||
      !Array.isArray((data as { size?: unknown }).size)
    ) {
      // A scalar or a storage object without Array data and size is not matrix data.
      throw new TypeError('Unsupported type of data (' + typeName(data) + ')');
    } else {
      this._data = data.data;
      this._size = data.size;
      // A storage object may declare the datatype, as the mathjs constructor reads it.
      if (typeof data.datatype === 'string') this._datatype = data.datatype;
    }
  }

  /**
   * Row count — required by @danielsimonjr/mathts-core isMatrix duck-type check.
   */
  get rows(): number {
    return this._size[0] ?? 0;
  }

  /**
   * Column count — required by @danielsimonjr/mathts-core isMatrix duck-type check.
   */
  get cols(): number {
    return this._size[1] ?? 0;
  }

  storage(): string {
    return 'dense';
  }

  datatype(): string | undefined {
    return this._datatype;
  }

  valueOf(): number[][] {
    return this._data;
  }

  size(): number[] {
    return [...this._size];
  }

  toArray(): number[][] | number[] {
    // A copy of every axis: a 1-D matrix (e.g. cbrt(x, true) returning the 3 cube roots)
    // stores a flat _data array, and a 3-D matrix has one more level than its rows.
    return copyAxes(this._data, this._size.length) as number[][] | number[];
  }

  /**
   * The JSON form, as mathjs writes it: `{ data, size }` under the type key, and `datatype`
   * when the matrix declares one.
   */
  toJSON(): JsonTagged<string, { data: number[][]; size: number[]; datatype?: string }> {
    return this._datatype === undefined
      ? jsonTagged('DenseMatrix', { data: this._data, size: this._size })
      : jsonTagged('DenseMatrix', {
          data: this._data,
          size: this._size,
          datatype: this._datatype,
        });
  }

  /**
   * The rows of a 2-D matrix, each a 1 x n matrix with the datatype of this one (mathjs
   * `DenseMatrix.rows()`). The getter `rows` is the row count (core's `isMatrix` duck typing
   * reads it), so the list has this name.
   * @throws TypeError when the matrix is not 2-D
   */
  rowList(): BridgeDenseMatrix[] {
    if (this._size.length !== 2) {
      throw new TypeError('Rows can only be returned for a 2D matrix.');
    }
    const cols = this._size[1];
    return this._data.map((row) => {
      const m = new BridgeDenseMatrix({ data: [[...row]], size: [1, cols] });
      m._datatype = this._datatype;
      return m;
    });
  }

  /**
   * The columns of a 2-D matrix, each an n x 1 matrix with the datatype of this one (mathjs
   * `DenseMatrix.columns()`). {@link rowList} gives the rows.
   * @throws TypeError when the matrix is not 2-D
   */
  columnList(): BridgeDenseMatrix[] {
    if (this._size.length !== 2) {
      throw new TypeError('Columns can only be returned for a 2D matrix.');
    }
    const [rows, cols] = this._size;
    const result: BridgeDenseMatrix[] = [];
    for (let j = 0; j < cols; j++) {
      const data = this._data.map((row) => [row[j]]);
      const m = new BridgeDenseMatrix({ data, size: [rows, 1] });
      m._datatype = this._datatype;
      result.push(m);
    }
    return result;
  }

  /** The columns of a 2-D matrix: the same list as {@link columnList} (mathjs name). */
  columns(): BridgeDenseMatrix[] {
    return this.columnList();
  }

  format(options?: unknown): string {
    return formatGeneric(this._data, options);
  }

  toString(): string {
    return formatGeneric(this._data);
  }

  swapRows(i: number, j: number): this {
    validateRowSwap(i, j, this._size);
    BridgeDenseMatrix._swapRows(i, j, this._data);
    return this;
  }

  /**
   * Create a new matrix of the same type from nested array data.
   * Used internally by mathjs factories (e.g. transpose calls x.create(...)).
   */
  create(data: number[][], datatype?: string): BridgeDenseMatrix {
    const m = new BridgeDenseMatrix(data);
    m._datatype = datatype;
    return m;
  }

  /**
   * Same as create() but named createDenseMatrix for factories that call it
   * on the matrix instance (e.g. transpose).
   */
  createDenseMatrix(opts: {
    data: number[][];
    size: number[];
    datatype?: string;
  }): BridgeDenseMatrix {
    const m = new BridgeDenseMatrix({ data: opts.data, size: opts.size });
    m._datatype = opts.datatype;
    return m;
  }

  /**
   * Map over all elements, producing a new matrix.
   *
   * Callbacks are invoked ARITY-APPROPRIATELY (mathjs contract): a typed or
   * fixed-arity callback declared as `(value)` or `(value, index)` must not be
   * force-fed 3 arguments — a typed 2-arg expression lambda (`f(x, i) = …`)
   * previously threw "Too many arguments" out of the expression language.
   */
  map(
    callback: (value: number, index: number[], matrix: BridgeDenseMatrix) => number
  ): BridgeDenseMatrix {
    const cb = _adaptCallbackArity(callback as (...args: unknown[]) => unknown);
    // The result keeps the size of this matrix, as in mathjs. Inferring the size from the
    // result would add an axis when the callback returns an array, and would re-shape a
    // vector of arrays as a matrix.
    return new BridgeDenseMatrix({
      data: walkAxes(this._data, this._size.length, [], (val, index) =>
        cb(val, index, this)
      ) as number[][],
      size: [...this._size],
    });
  }

  /**
   * Iterate over all elements (callback invoked arity-appropriately; see map).
   */
  forEach(callback: (value: number, index: number[], matrix: BridgeDenseMatrix) => void): void {
    const cb = _adaptCallbackArity(callback as (...args: unknown[]) => unknown);
    eachAxes(this._data, this._size.length, [], (val, index) => cb(val, index, this));
  }

  /**
   * Get element at [row, col].
   *
   * Accepts BOTH index conventions in the monorepo: the mathjs factory form
   * `get([row, col])` (single array arg) and the `@danielsimonjr/mathts-core`
   * form `get(row, col)` (two scalar args) used by core's `Matrix~>Array`
   * typed-function conversion. Supporting only the array form silently broke
   * that conversion — e.g. `multiply(R, Q)` inside the `schur` factory, where
   * the two DenseMatrix operands have no direct `Matrix,Matrix` signature and
   * fall back to Array conversion (core calls `matrix.get(i, j)`).
   */
  get(indexOrRow: number[] | number, col?: number): number {
    // As the mathjs `get`: one index per axis, each an integer inside its axis.
    const index = Array.isArray(indexOrRow)
      ? indexOrRow
      : col === undefined
        ? [indexOrRow]
        : [indexOrRow, col];
    if (index.length !== this._size.length) {
      throw new DimensionError(index.length, this._size.length);
    }
    for (let k = 0; k < index.length; k++) validateIndex(index[k], this._size[k]);
    if (Array.isArray(indexOrRow) && this._size.length > 2) {
      // One index per axis.
      let level: unknown = this._data;
      for (const i of indexOrRow) level = (level as unknown[])[i];
      return level as number;
    }
    const row = Array.isArray(indexOrRow) ? indexOrRow[0] : indexOrRow;
    if (this._size.length === 1) {
      const vector: (number | number[])[] = this._data;
      return vector[row] as number;
    }
    const j = Array.isArray(indexOrRow) ? indexOrRow[1] : (col as number);
    return this._data[row][j];
  }

  /**
   * Set the entry at `index` (one index per axis) in place and return this, as the mathjs
   * `DenseMatrix.set`. An index at or after the end of its axis grows the matrix; each new entry
   * gets `defaultValue` (0 when it is not given).
   * @throws DimensionError when `index` has fewer entries than the matrix has axes
   * @throws TypeError or IndexError when an index is not a non-negative integer
   */
  set(index: number[], value: number, defaultValue?: number): BridgeDenseMatrix {
    if (!Array.isArray(index)) throw new TypeError('Array expected');
    if (index.length < this._size.length) {
      throw new DimensionError(index.length, this._size.length, '<');
    }
    let grow = index.length > this._size.length;
    for (let k = 0; k < index.length; k++) {
      if (!(index[k] < 0)) validateIndex(index[k]);
      if (index[k] >= this._size[k]) grow = true;
    }
    if (grow) {
      this._fit(
        index.map((i) => i + 1),
        defaultValue
      );
    }
    // As mathjs `set`: after the fit, a negative index is `IndexError(index, length)`.
    for (let k = 0; k < index.length; k++) {
      if (index[k] < 0) validateIndex(index[k], this._size[k]);
    }
    if (this._size.length === 1) {
      const vector: (number | number[])[] = this._data;
      vector[index[0]] = value;
    } else if (this._size.length === 2) {
      this._data[index[0]][index[1]] = value;
    } else {
      // One index per axis.
      let level: unknown[] = this._data;
      for (let k = 0; k < index.length - 1; k++) level = level[index[k]] as unknown[];
      level[index[index.length - 1]] = value;
    }
    return this;
  }

  /**
   * Subset access. Accepts either a plain coordinate `number[]` (internal
   * callers) or a mathjs `Index` object (what the factory `subset(value, index)`
   * passes — `value.subset(index)`). Index support was missing, so scalar
   * extraction like `subset(M, index(k, k))` — used throughout `sylvester` /
   * `lyap` — passed the whole Index object to `get`, reading `_data[Index]` =
   * undefined.
   */
  subset(
    index: number[] | MatrixIndexLike,
    replacement?: unknown,
    defaultValue?: number
  ): number | BridgeDenseMatrix {
    if (Array.isArray(index)) {
      return replacement === undefined
        ? this.get(index)
        : this.set(index, replacement as number, defaultValue);
    }
    const dims = matrixIndexSelectors(index);
    return replacement === undefined
      ? this._getSubset(index, dims)
      : this._setSubset(index, dims, replacement, defaultValue);
  }

  /**
   * Read a scalar (Index.isScalar) or a sub-matrix from selected indices, one selector per axis.
   * A dimension that the Index gives as a number adds no axis to the result, as in mathjs.
   */
  private _getSubset(index: MatrixIndexLike, dims: IndexSelector[]): number | BridgeDenseMatrix {
    if (dims.length !== this._size.length) {
      throw new DimensionError(dims.length, this._size.length);
    }
    validateIndexSelection(dims, this._size);
    if (index.isScalar()) return this.get(dims.map((d) => d.sel[0]));
    const last = dims.length - 1;
    const read = (data: unknown, depth: number): unknown => {
      const { sel, scalar } = dims[depth];
      const pick = (i: number): unknown =>
        depth === last ? (data as unknown[])[i] : read((data as unknown[])[i], depth + 1);
      return scalar ? pick(sel[0]) : sel.map(pick);
    };
    const result = new BridgeDenseMatrix({
      data: read(this._data, 0) as number[][],
      size: dims.filter((d) => !d.scalar).map((d) => d.sel.length),
    });
    result._datatype = this._datatype;
    return result;
  }

  /**
   * Write a scalar or a sub-matrix at the selected indices; returns this.
   * The replacement is one value, or an Array / matrix that gets the size of the selection by
   * the rule of the mathjs `_set`: it broadcasts to the selection, or it has fewer axes and
   * gets axes of length 1. One selected entry takes one value only.
   * @throws TypeError when the index selects one entry and the replacement is an Array or matrix
   * @throws DimensionError when the replacement does not get the size of the selection
   */
  private _setSubset(
    index: MatrixIndexLike,
    dims: IndexSelector[],
    replacement: unknown,
    defaultValue?: number
  ): BridgeDenseMatrix {
    if (dims.length < this._size.length) {
      throw new DimensionError(dims.length, this._size.length, '<');
    }
    let rep: unknown = (replacement as { toArray?: () => unknown } | null)?.toArray
      ? (replacement as { toArray(): unknown }).toArray()
      : replacement;
    if (index.isScalar()) {
      // One entry: the replacement is one value, never an Array or a matrix.
      if (Array.isArray(rep)) throw new TypeError('Scalar expected');
      return this.set(
        dims.map((d) => d.sel[0]),
        rep as number,
        defaultValue
      );
    }
    const selection = dims.map((d) => d.sel.length);
    const sameSize = (size: number[]): boolean =>
      size.length === selection.length && size.every((n, k) => n === selection[k]);
    if (Array.isArray(rep)) {
      // The rule of the mathjs `_set`. Step 1: broadcast the replacement to the selection (a
      // failure is not an error yet). Step 2: when the replacement has fewer axes, add axes of
      // length 1: one outer axis for each leading axis of length 1 that only the selection has,
      // and the others as inner axes. Step 3: compare the sizes.
      let repSize = arraySize(rep as unknown[]);
      if (!sameSize(repSize)) {
        try {
          rep = broadcastTo(rep, selection);
          repSize = arraySize(rep as unknown[]);
        } catch {
          // The size check below reports the mismatch.
        }
      }
      if (repSize.length < selection.length) {
        let k = 0;
        while (selection[k] === 1 && repSize[k] === 1) k++;
        let outer = 0;
        for (; selection[k] === 1; k++) outer++;
        // `unsqueeze` changes its Array in place: give it a copy, so the Array of the caller
        // keeps its shape (mathjs changes the caller's Array here).
        const own = rep === replacement ? copyAxes(rep, repSize.length) : rep;
        rep = unsqueeze(own as unknown[], selection.length, outer, repSize);
        repSize = arraySize(rep as unknown[]);
      }
      if (!sameSize(repSize)) throw new DimensionError(selection, repSize, '>');
    }
    // Grow the matrix when a selected index is at or after the end of its axis (mathjs `_fit`).
    const fit = dims.map(({ sel }) => {
      let max = -1;
      for (const i of sel) {
        if (!(i < 0)) validateIndex(i);
        if (i > max) max = i;
      }
      return max + 1;
    });
    this._fit(fit, defaultValue);
    // mathjs validates after the fit, with the length of the axis: a negative index is
    // `IndexError(index, length)`.
    dims.forEach(({ sel }, axis) => {
      for (const i of sel) if (i < 0) validateIndex(i, this._size[axis]);
    });
    // Write one axis at a time. An Array replacement has the size of the selection here; any
    // other replacement is one value for every selected entry.
    const nested = Array.isArray(rep);
    const last = dims.length - 1;
    const write = (target: unknown[], source: unknown, depth: number): void => {
      const { sel } = dims[depth];
      for (let i = 0; i < sel.length; i++) {
        const value = nested ? (source as unknown[])[i] : source;
        if (depth === last) target[sel[i]] = value;
        else write(target[sel[i]] as unknown[], value, depth + 1);
      }
    };
    write(this._data, rep, 0);
    return this;
  }

  /**
   * Grow the matrix in place to at least `size` (mathjs `_fit`): add axes, and lengthen each axis
   * that is shorter than `size`. A new entry gets `defaultValue` (0 when it is not given).
   * Nothing changes when the matrix is large enough.
   */
  private _fit(size: number[], defaultValue?: number): void {
    const newSize = [...this._size];
    let changed = false;
    while (newSize.length < size.length) {
      newSize.push(0);
      changed = true;
    }
    for (let k = 0; k < size.length; k++) {
      if (size[k] > newSize[k]) {
        newSize[k] = size[k];
        changed = true;
      }
    }
    if (changed) this.resize(newSize, defaultValue);
  }

  /**
   * Deep clone.
   */
  clone(): BridgeDenseMatrix {
    const m = new BridgeDenseMatrix({
      data: copyAxes(this._data, this._size.length) as number[][],
      size: [...this._size],
    });
    m._datatype = this._datatype;
    return m;
  }

  /**
   * Resize the matrix to the given size, keeping every axis (mathjs `DenseMatrix.resize`).
   * A new entry gets `defaultValue` (0 when it is not given). With `copy` the matrix is not
   * changed and the result is a new matrix; without `copy` the matrix is changed and returned
   * (mathjs factory code does `m.resize(size)` and continues using `m`). The size is an Array or
   * a matrix. An empty size gives the first entry of the matrix (not a matrix), as in mathjs.
   */
  resize(sizeArg: [], defaultValue?: number, copy?: boolean): number;
  resize(
    sizeArg: number[] | { valueOf(): unknown },
    defaultValue?: number,
    copy?: boolean
  ): BridgeDenseMatrix;
  resize(
    sizeArg: number[] | { valueOf(): unknown },
    defaultValue?: number,
    copy?: boolean
  ): BridgeDenseMatrix | number {
    const newSize = sizeList(sizeArg);
    if (newSize.length === 0) {
      // An empty size gives the first entry, as in mathjs.
      let v: unknown = this._data;
      while (Array.isArray(v)) v = v[0];
      return v as number;
    }
    assertAllocSize('resize', newSize);
    // Resize a copy of the nested data: the arrays of this matrix, and the arrays that the
    // caller passed to `matrix(data)`, are never changed in place.
    const data = resizeArray(
      copyAxes(this._data, this._size.length) as number[][],
      newSize,
      defaultValue ?? 0
    ) as number[][];
    if (copy) {
      const m = new BridgeDenseMatrix({ data, size: [...newSize] });
      m._datatype = this._datatype;
      return m;
    }
    this._data = data;
    this._size = [...newSize];
    return this;
  }

  /**
   * Reshape the matrix to the given size, which can hold one -1 for a length that follows from
   * the others (mathjs `DenseMatrix.reshape`). Without `copy` this matrix is changed and
   * returned; with `copy` the result is a new matrix and this matrix is not changed.
   * @throws DimensionError when the new size has another number of entries
   */
  reshape(newSize: number[], copy?: boolean): BridgeDenseMatrix {
    const count = this._size.reduce((p, n) => p * n, 1);
    const size = processSizesWildcard(newSize, count);
    const data = reshapeArray(this._data as number[][], newSize) as number[][];
    const m = copy ? this.clone() : this;
    m._data = data;
    m._size = size;
    return m;
  }

  /**
   * Extract the k-th diagonal as a new column vector matrix.
   * k=0 is main diagonal, k>0 is above, k<0 is below.
   */
  diagonal(kArg: number = 0): BridgeDenseMatrix {
    const k = diagonalIndex(kArg);
    const [rows, cols] = this._size;
    const kRow = k < 0 ? -k : 0;
    const kCol = k > 0 ? k : 0;
    const diagLen = Math.max(0, Math.min(rows - kRow, cols - kCol));
    const values: number[] = [];
    for (let i = 0; i < diagLen; i++) {
      values.push(this._data[kRow + i][kCol + i]);
    }
    // Return as a 1D matrix (column vector)
    const m = new BridgeDenseMatrix();
    const storage: { _data: number[] | number[][] } = m;
    storage._data = values;
    m._size = [diagLen];
    return m;
  }

  /**
   * Get the data type of elements (used by getMatrixDataType).
   */
  getDataType(): string {
    // Like mathjs, the type comes from the elements: 'Complex' for a matrix of Complex values,
    // 'mixed' for more than one type. A declared `_datatype` wins.
    return this._datatype ?? (getArrayDataType(this._data, typeOf) as string);
  }

  // ---------------------------------------------------------------------------
  // Accelerated operations — routed through the native matrix BackendManager
  // (JS / WASM / GPU selected by size). Additive: the activated factory
  // `multiply`/`transpose` functions are unaffected.
  // ---------------------------------------------------------------------------

  /**
   * Matrix product `this · other` via the native backend.
   */
  multiply(other: BridgeDenseMatrix): BridgeDenseMatrix {
    const result = backendManager.multiply(this.toNative(), other.toNative());
    return BridgeDenseMatrix.fromNative(result);
  }

  /**
   * Matrix transpose via the native backend.
   */
  transpose(): BridgeDenseMatrix {
    const result = backendManager.transpose(this.toNative());
    return BridgeDenseMatrix.fromNative(result);
  }

  // ---------------------------------------------------------------------------
  // Native DenseMatrix interop
  // ---------------------------------------------------------------------------

  /** Convert to native Float64Array-backed DenseMatrix. */
  toNative(): DenseMatrix {
    return DenseMatrix.fromArray(this._data);
  }

  /** Create from native DenseMatrix. */
  static fromNative(dm: DenseMatrix): BridgeDenseMatrix {
    const size = dm.shape;
    const data = size.length === 1 ? dm.toFlatArray() : dm.toArray();
    return denseOfSize(data, size);
  }

  /**
   * The one validation step of the constructor for untrusted nested data: every row has the size
   * of the first one, and a matrix inside the data is replaced by its nested array (mathjs
   * `preprocess`). One pass checks the dimensions and looks for a matrix, so plain numeric data
   * costs no second pass. The `{ data, size }` form never calls it; a test counts its calls to
   * prove that an operation does not validate the result that it built itself.
   * @throws DimensionError when the rows do not have the size of the first one
   */
  static _validateRows(data: number[][]): { rows: number[][]; size: number[] } {
    let rows = data;
    let size = inferSize(rows);
    if (validateFindMatrix(rows, size)) {
      rows = unwrapNestedMatrices(rows) as number[][];
      size = inferSize(rows);
      validate(rows, size);
    }
    return { rows, size };
  }

  /**
   * Swap rows i and j (by reference) in a raw 2-D data array. Required by the
   * dense `lup` factory's partial-pivoting step (`DenseMatrix._swapRows(j, pi,
   * data)`); its absence made any LU decomposition that needed a pivot swap
   * throw `_swapRows is not a function`. Mirrors mathjs's static of the same
   * name and the sibling `BridgeSparseMatrix._swapRows`.
   */
  static _swapRows(i: number, j: number, data: unknown[][]): void {
    const vi = data[i];
    data[i] = data[j];
    data[j] = vi;
  }

  /**
   * Create a diagonal matrix. Used by identity(), diag(), and other factories.
   *
   * @param size - [rows, cols]
   * @param value - scalar value to place on the diagonal
   * @param k - diagonal offset (0 = main, >0 = above, <0 = below)
   * @param defaultValue - fill value for non-diagonal elements
   */
  static diagonal(
    size: number[],
    value: number | number[],
    k: number = 0,
    defaultValue: number = 0
  ): BridgeDenseMatrix {
    const [rows, cols] = size;
    // A matrix of diagonal values gives its entries, as in mathjs.
    if (isBridgeMatrix(value)) value = value.valueOf() as number[];
    const data: number[][] = Array.from({ length: rows }, () => new Array(cols).fill(defaultValue));
    // Determine diagonal length
    const kRow = k < 0 ? -k : 0;
    const kCol = k > 0 ? k : 0;
    const diagLen = Math.min(rows - kRow, cols - kCol);
    for (let i = 0; i < diagLen; i++) {
      const val = Array.isArray(value) ? value[i] : value;
      data[kRow + i][kCol + i] = val;
    }
    return new BridgeDenseMatrix({ data, size: [rows, cols] });
  }
}

// Duck-typing markers that mathjs uses to identify matrix types
Object.defineProperty(BridgeDenseMatrix.prototype, 'isDenseMatrix', {
  value: true,
  writable: false,
  enumerable: false,
});
Object.defineProperty(BridgeDenseMatrix.prototype, 'isMatrix', {
  value: true,
  writable: false,
  enumerable: false,
});
Object.defineProperty(BridgeDenseMatrix.prototype, 'type', {
  value: 'DenseMatrix',
  writable: true,
  configurable: true,
  enumerable: false,
});

// ---------------------------------------------------------------------------
Object.defineProperty(BridgeDenseMatrix, Symbol.hasInstance, {
  configurable: true,
  value: acceptOwned('isDenseMatrix', '_data'),
});

// Matrices of a stated size
// ---------------------------------------------------------------------------

/**
 * A dense matrix of the nested data of a result, with the size of that result.
 *
 * Nested data does not show the size of an empty matrix: `[]` is the Array form of a 0 x 0 matrix
 * and of every 0 x n matrix, and `arraySize([])` is `[0]`. A function that builds a matrix from the
 * data of its result therefore states the size from the sizes of its operands (the rule of its
 * operation: the broadcast size, the product size, the transposed size). It never reads the size
 * from the result data. This is the one constructor for that case.
 *
 * @param data - The nested entries of the result. The data is not validated.
 * @param size - The size of the result.
 * @returns A dense matrix of that size.
 */
export function denseOfSize(data: unknown[], size: readonly number[]): BridgeDenseMatrix {
  return new BridgeDenseMatrix({ data: data as number[][], size: [...size] });
}
