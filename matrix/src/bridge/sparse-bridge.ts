import {
  DimensionError,
  formatGeneric,
  getArrayDataType,
  isEmpty2DSize,
  arraySize,
  validateIndex,
  processSizesWildcard,
  unsqueeze,
  nearlyEqualBigNumber,
  DEFAULT_CONFIG,
  nearlyEqual,
  jsonTagged,
  type JsonTagged,
} from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsIndex as isIndex,
  factoryIsUnit as isUnit,
  factoryTypeOf as typeOf,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize, MAX_ALLOC_ELEMENTS } from './allocation.js';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import {
  validateRowSwap,
  type MatrixIndexLike,
  type IndexSelector,
  matrixIndexSelectors,
  validateIndexSelection,
  _adaptCallbackArity,
  diagonalIndex,
  acceptOwned,
  hasMatrixElement,
  unwrapNestedMatrices,
  copyAxes,
  sizeList,
  formatSize,
  registerBridgeCheck,
} from './bridge-helpers.js';
import { BridgeDenseMatrix } from './dense-bridge.js';

// SparseMatrix — real CSC (Compressed Sparse Column) implementation
// ---------------------------------------------------------------------------

/**
 * True when a map result is a zero that a sparse matrix does not store.
 * Matches mathjs `equalScalar(value, 0)` / the typed `isZero`: number/Complex use
 * `nearlyEqual` with `config.relTol`/`absTol`; BigNumber uses exact `eq` or
 * `nearlyEqualBigNumber` (not `toNumber()`); Fraction is exact (`equals(0)` /
 * `isZero()`); a Unit is zero when its value is a structural zero, as mathjs
 * `isZero` applies the test of the unit's value (`#1582`). Do not call
 * `Complex.isZero()` here: that is an exact (epsilon-0) test and would keep a
 * sub-`absTol` complex entry that mathjs drops.
 */
function isZeroScalar(value: unknown): boolean {
  const relTol = DEFAULT_CONFIG.relTol;
  const absTol = DEFAULT_CONFIG.absTol;
  if (typeof value === 'number') {
    return nearlyEqual(value, 0, relTol, absTol);
  }
  return isStructuralZero(value);
}

/**
 * True when a value is a structural zero that a sparse construction path does not
 * store (`#1582`). A number uses the exact `=== 0` the store sites used before, so
 * a number sparse matrix is unchanged — tiny values such as 1e-100 stay stored,
 * which `tests/dogfood-1169-*` pin and mathjs (whose `isZero` applies `absTol`)
 * would drop. Every other type follows mathjs `isZero`: BigNumber, Fraction, and
 * Unit zeros are objects that `!== 0` kept, so they are dropped here — a Unit is
 * zero when its value is a structural zero.
 */
export function isStructuralZero(value: unknown): boolean {
  if (typeof value === 'number') return value === 0;
  const relTol = DEFAULT_CONFIG.relTol;
  const absTol = DEFAULT_CONFIG.absTol;
  if (typeof value === 'boolean') return value === false;
  if (typeof value === 'bigint') return value === 0n;
  if (typeof value === 'string') return nearlyEqual(Number(value), 0, relTol, absTol);
  if (value !== null && typeof value === 'object') {
    if (isBigNumberLike(value)) {
      return value.isZero() || nearlyEqualBigNumber(value, new BigNumber(0), relTol, absTol);
    }
    if (isComplexParts(value)) {
      return nearlyEqual(value.re, 0, relTol, absTol) && nearlyEqual(value.im, 0, relTol, absTol);
    }
    if (value instanceof Fraction) return value.isZero();
    if (isUnit(value)) {
      const unit = value as { value: unknown };
      return unit.value !== null && unit.value !== undefined && isStructuralZero(unit.value);
    }
    const maybeZero = value as { isZero?: () => boolean; n?: unknown };
    if (typeof maybeZero.isZero === 'function') return maybeZero.isZero();
    if ('n' in maybeZero) return Number(maybeZero.n) === 0;
  }
  return false;
}

function isComplexParts(value: object): value is { re: number; im: number } {
  return (
    typeof (value as { re?: unknown }).re === 'number' &&
    typeof (value as { im?: unknown }).im === 'number'
  );
}

function isBigNumberLike(value: unknown): value is BigNumber {
  return value !== null && typeof value === 'object' && (value as BigNumber).isBigNumber === true;
}

/**
 * The zero value of a datatype, as mathjs `typed.convert(0, datatype)` produces for the
 * datatypes a sparse matrix stores (mathjs 15.3.0 exposes it as the matrix `zero`).
 */
export function sparseZeroFor(datatype: string | undefined): unknown {
  if (!datatype) return 0;
  switch (datatype) {
    case 'number':
      return 0;
    case 'BigNumber':
      return new BigNumber(0);
    case 'Fraction':
      return new Fraction(0);
    case 'Complex':
      return new Complex(0, 0);
    case 'boolean':
      return false;
    case 'bigint':
      return 0n;
    case 'string':
      return '0';
    default:
      return 0;
  }
}

/** Shared own `isZero` / `isZero_Full` so a clone compares equal to its source. */
function sparseOwnIsZero(value: unknown): boolean {
  return isZeroScalar(value);
}
function sparseOwnIsZeroFull(value: unknown): boolean {
  return isZeroScalar(value);
}

/**
 * mathjs-compatible sparse matrix using CSC format.
 *
 * Internal storage:
 *   _values: non-zero values (or null for pattern-only matrices)
 *   _index:  row indices for each non-zero
 *   _ptr:    column pointers (length = cols + 1)
 *   _size:   [rows, cols]
 *
 * This enables the algebra/sparse factories (csChol, csLu, slu, csPermute,
 * etc.) to operate directly on CSC data without conversion.
 */
export class BridgeSparseMatrix {
  /** The matrix flag. The prototype holds the value (see `Object.defineProperty` below). */
  declare readonly isMatrix: boolean;
  // `declare` keeps these off the constructor prologue. mathjs 15.3.0's own-key
  // order is the assignment order of each construction path (array vs CSC), and
  // a class field would create every key before the body ran.
  declare _values: unknown[] | null;
  declare _index: number[];
  declare _ptr: number[];
  declare _size: number[];
  declare _datatype: string | undefined;
  /** The zero value of the matrix datatype (mathjs 15.3.0 SparseMatrix API). */
  declare zero: unknown;
  declare isZero: (value: unknown) => boolean;
  declare isZero_Full: (value: unknown) => boolean;

  constructor(
    data?:
      | unknown[][]
      | BridgeDenseMatrix
      | {
          values?: unknown[] | null;
          index?: number[];
          ptr?: number[];
          _values?: unknown[] | null;
          _index?: number[];
          _ptr?: number[];
          size?: number[];
          _size?: number[];
          data?: unknown[][];
          datatype?: string;
          _datatype?: string;
        },
    datatype?: string
  ) {
    this._construct(data, datatype);
    // Array construction assigns `zero` and `isZero` before `_size`. CSC, clone,
    // and JSON assign `_size` and `_datatype` first, then these two, then
    // `isZero_Full` (mathjs `SparseMatrix` constructor).
    if (!Object.hasOwn(this, 'zero')) {
      this.zero = sparseZeroFor(this._datatype);
      this.isZero = sparseOwnIsZero;
    }
    this.isZero_Full = sparseOwnIsZeroFull;
  }

  private _construct(
    data?:
      | unknown[][]
      | BridgeDenseMatrix
      | {
          values?: unknown[] | null;
          index?: number[];
          ptr?: number[];
          _values?: unknown[] | null;
          _index?: number[];
          _ptr?: number[];
          size?: number[];
          _size?: number[];
          data?: unknown[][];
          datatype?: string;
          _datatype?: string;
        },
    datatype?: string
  ): void {
    // A string is a datatype in mathjs (`sparse('number')`): it builds the empty matrix
    if (data === undefined || data === null || typeof (data as unknown) === 'string') {
      // Empty matrix. Same own-key order as CSC: size, then datatype.
      this._values = [];
      this._index = [];
      this._ptr = [0];
      this._size = [0, 0];
      this._datatype = datatype;
      return;
    }

    // A dense matrix is built from its nested data, as an Array is. A non-object input has no axis.
    if (typeof data !== 'object') {
      throw new RangeError('Matrix must be two dimensional (size: [])');
    }
    if (data instanceof BridgeSparseMatrix) {
      // A sparse matrix is copied: its `size` is a method, not a field
      this._values = data._values ? [...data._values] : null;
      this._index = [...data._index];
      this._ptr = [...data._ptr];
      this._size = [...data._size];
      this._datatype = data._datatype;
      return;
    }
    if (data instanceof BridgeDenseMatrix) {
      this._fromSizedDense(data._data, data._size, datatype ?? data._datatype);
      return;
    }
    if ('_data' in data) {
      // A plain object that copies the dense fields is not a matrix, as in mathjs
      throw new TypeError('Unsupported type of data (Object)');
    }

    if (Array.isArray(data)) {
      // A matrix inside the data is replaced by its nested array first, as the dense
      // constructor does (mathjs `preprocess`); else the matrix would be one entry.
      this._fromDenseArray(
        (hasMatrixElement(data) ? unwrapNestedMatrices(data) : data) as unknown[][],
        datatype
      );
      return;
    }

    // Object input — CSC fields or dense data
    if (data.data) {
      // { data: number[][], size: [...] }
      this._fromSizedDense(data.data, data.size, datatype ?? data.datatype ?? data._datatype);
      return;
    }

    // CSC format: { values, index, ptr, size } or { _values, _index, _ptr, _size }
    const values = data.values !== undefined ? data.values : data._values;
    const index = data.index ?? data._index;
    const ptr = data.ptr ?? data._ptr;
    const size = data.size ?? data._size;

    // Store the CSC arrays BY REFERENCE (mathjs SparseMatrix semantics), not a
    // defensive copy. The CSparse algebra ports (csLu / csSqr / …) construct an
    // L/U SparseMatrix wrapping arrays they keep mutating and reading back
    // through the wrapper mid-build (csSpsolve reads `L._values`/`L._ptr`); a
    // copy freezes an empty snapshot, so those reads return `undefined`
    // (`divideScalar(x, undefined)`). Callers building a dense matrix go through
    // `_fromDenseArray` above, which allocates fresh arrays.
    this._values = values != null ? (values as unknown[]) : null;
    this._index = index ?? [];
    this._ptr = ptr ?? [0];
    this._size = size ?? [0, 0];
    if (
      typeof this._size[0] === 'number' &&
      typeof this._size[1] === 'number' &&
      (this._size[0] > MAX_ALLOC_ELEMENTS || this._size[1] > MAX_ALLOC_ELEMENTS)
    ) {
      throw new RangeError(
        `SparseMatrix: dimensions must be at most ${MAX_ALLOC_ELEMENTS}, got (${this._size[0]}, ${this._size[1]})`
      );
    }
    this._datatype = data.datatype ?? data._datatype;
  }

  /**
   * Convert nested dense data of a known size to CSC format. The nested data of a matrix with a
   * zero axis is `[]` for every 0 x n matrix, so the size decides that case, not the data (#1337).
   * Every other size takes the data (`_fromDenseArray`).
   */
  private _fromSizedDense(nested: unknown[][], size: unknown, datatype?: string): void {
    if (Array.isArray(size) && isEmpty2DSize(size)) {
      const [rows, cols] = size as [number, number];
      if (rows > MAX_ALLOC_ELEMENTS || cols > MAX_ALLOC_ELEMENTS) {
        throw new RangeError(
          `SparseMatrix: dimensions must be at most ${MAX_ALLOC_ELEMENTS}, got (${rows}, ${cols})`
        );
      }
      this._values = [];
      this._index = [];
      this._ptr = new Array<number>(cols + 1).fill(0);
      this._size = [rows, cols];
      this._datatype = datatype;
      return;
    }
    this._fromDenseArray(nested, datatype);
  }

  /**
   * Convert a dense 2D array to CSC format. A 1-D array becomes a column vector
   * of size [n, 1], as in mathjs. A ragged array has as many columns as its longest
   * row, and a short row is read as zero after its last entry.
   */
  private _fromDenseArray(input: unknown[][] | unknown[], datatype?: string): void {
    // A sparse matrix has two axes. A value that is not an Array has no axis.
    if (!Array.isArray(input)) {
      throw new RangeError('Matrix must be two dimensional (size: [])');
    }
    // A 1-D array is a column, so only 3 or more axes are refused.
    const inputSize = arraySize(input);
    if (inputSize.length > 2) {
      throw new RangeError('Matrix must be two dimensional (size: ' + formatSize(inputSize) + ')');
    }
    // As in mathjs, the column count is the length of the longest row, a value that is not an
    // Array is a row of one entry, and a short row is read as zero after its last entry.
    const rows = input.length;
    let cols = 0;
    for (let i = 0; i < rows; i++) {
      const row = input[i];
      const length = Array.isArray(row) ? row.length : 1;
      if (length > cols) cols = length;
    }
    // Fill fresh local arrays, then store them, so the loop does not read fields
    const values: unknown[] = [];
    const index: number[] = [];
    const ptr: number[] = [0];
    for (let j = 0; j < cols; j++) {
      for (let i = 0; i < rows; i++) {
        const row = input[i];
        const v = Array.isArray(row) ? row[j] : j === 0 ? row : undefined;
        // A number is the common case; only a non-number entry can be a deeper level
        if (typeof v !== 'number' && Array.isArray(v)) {
          // A deeper level below the first element: the input has 3 or more axes
          throw new RangeError(
            'Matrix must be two dimensional (size: ' +
              formatSize([rows, cols, ...arraySize(v)]) +
              ')'
          );
        }
        if (v != null && !isStructuralZero(v)) {
          values.push(v);
          index.push(i);
        }
      }
      ptr.push(values.length);
    }
    // Array path (mathjs `_createFromArray`): datatype, zero, and isZero land
    // before `_size`. `isZero_Full` is assigned by the constructor after this returns.
    this._values = values;
    this._index = index;
    this._ptr = ptr;
    this._datatype = datatype;
    this.zero = sparseZeroFor(datatype);
    this.isZero = sparseOwnIsZero;
    this._size = [rows, cols];
  }

  // ---- Required duck-type properties for @danielsimonjr/mathts-core isMatrix check ----

  get rows(): number {
    return this._size[0] ?? 0;
  }

  get cols(): number {
    return this._size[1] ?? 0;
  }

  /**
   * The rows of the matrix, each a 1 x n sparse matrix with the datatype of this one. The
   * getter `rows` is the row count.
   * @throws TypeError when the matrix is not 2-D
   */
  rowList(): BridgeSparseMatrix[] {
    if (this._size.length !== 2) {
      throw new TypeError('Rows can only be returned for a 2D matrix.');
    }
    const cols = this._size[1];
    const data = this.toArray() as unknown[][];
    return data.map(
      (row) => new BridgeSparseMatrix({ data: [row], size: [1, cols], datatype: this._datatype })
    );
  }

  /**
   * The columns of the matrix, each an n x 1 sparse matrix with the datatype of this one.
   * @throws TypeError when the matrix is not 2-D
   */
  columnList(): BridgeSparseMatrix[] {
    if (this._size.length !== 2) {
      throw new TypeError('Columns can only be returned for a 2D matrix.');
    }
    const [rows, cols] = this._size;
    const data = this.toArray() as unknown[][];
    const result: BridgeSparseMatrix[] = [];
    for (let j = 0; j < cols; j++) {
      result.push(
        new BridgeSparseMatrix({
          data: data.map((row) => [row[j]]),
          size: [rows, 1],
          datatype: this._datatype,
        })
      );
    }
    return result;
  }

  /** The columns of the matrix: the same list as {@link columnList}. */
  columns(): BridgeSparseMatrix[] {
    return this.columnList();
  }

  // ---- Interface methods used by mathjs factories ----

  storage(): string {
    return 'sparse';
  }

  /**
   * The k-th diagonal as a sparse column of size [n, 1], as in mathjs. k=0 is the main diagonal.
   * k>0 is above the main diagonal. k<0 is below the main diagonal. The column holds the stored entries of
   * the diagonal; a pattern matrix gives a pattern column.
   */
  diagonal(kArg: number = 0): BridgeSparseMatrix {
    const k = diagonalIndex(kArg);
    const [rows, cols] = this._size;
    const kRow = k < 0 ? -k : 0;
    const kCol = k > 0 ? k : 0;
    const n = Math.max(0, Math.min(rows - kRow, cols - kCol));
    const values: unknown[] = [];
    const index: number[] = [];
    for (let t = 0; t < n; t++) {
      const c = kCol + t;
      for (let p = this._ptr[c]; p < this._ptr[c + 1]; p++) {
        if (this._index[p] === kRow + t) {
          if (this._values !== null) values.push(this._values[p]);
          index.push(t);
          break;
        }
      }
    }
    return new BridgeSparseMatrix({
      values: this._values === null ? null : values,
      index,
      ptr: [0, index.length],
      size: [n, 1],
      datatype: this._datatype,
    });
  }

  /** Share of stored entries: stored count divided by rows times columns (0 for an empty matrix). */
  density(): number {
    const cells = this._size[0] * this._size[1];
    return cells === 0 ? 0 : this._ptr[this._ptr.length - 1] / cells;
  }

  datatype(): string | undefined {
    return this._datatype;
  }

  size(): number[] {
    return [...this._size];
  }

  /** The implicit entry for native bigint arithmetic and the default sparse representation. */
  get #implicitZero(): number | bigint {
    return this._datatype === 'bigint' ? 0n : 0;
  }

  /**
   * Get element at [row, col]. Returns 0 for structural zeros.
   */
  get(indexOrRow: number[] | number, col?: number): unknown {
    // `get` accepts `get([i, j])` and `get(i, j)`, as the dense matrix does. The core Matrix to
    // Array conversion can read a matrix with `get(i, j)`.
    const [i, j] = Array.isArray(indexOrRow) ? indexOrRow : [indexOrRow, col as number];
    if (j < 0 || j >= this._size[1] || i < 0 || i >= this._size[0]) {
      throw new RangeError(`Index out of range (${i}, ${j}) for matrix of size [${this._size}]`);
    }
    for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
      if (this._index[k] === i) {
        return this._values ? this._values[k] : 1; // pattern matrix returns 1
      }
    }
    return this.#implicitZero;
  }

  /**
   * Set element at [row, col]. Inserts, updates, or removes entries as needed.
   * Returns this for chaining (mathjs convention).
   */
  set(
    index: number[],
    value: unknown,
    _defaultValue?: unknown,
    prepend = false
  ): BridgeSparseMatrix {
    const [i, j] = index;

    // Expand matrix dimensions if needed
    if (i >= this._size[0]) this._size[0] = i + 1;
    if (j >= this._size[1]) {
      // Extend _ptr for new columns
      while (this._ptr.length <= j + 1) {
        this._ptr.push(this._ptr[this._ptr.length - 1]);
      }
      this._size[1] = j + 1;
    }

    const start = this._ptr[j];
    const end = this._ptr[j + 1];

    // Canonical columns can stop at the insertion point. A compatibility column
    // can have any row order, so look for an existing entry throughout the column.
    let pos = start;
    while (pos < end && (prepend ? this._index[pos] !== i : this._index[pos] < i)) {
      pos++;
    }
    const zero = isStructuralZero(value);
    let change: number;
    if (pos < end && this._index[pos] === i) {
      if (!zero) {
        if (this._values) this._values[pos] = value;
        return this;
      }
      this._index.splice(pos, 1);
      this._values?.splice(pos, 1);
      change = -1;
    } else {
      if (zero) return this;
      if (prepend) pos = start;
      this._index.splice(pos, 0, i);
      this._values?.splice(pos, 0, value);
      change = 1;
    }
    for (let c = j + 1; c < this._ptr.length; c++) {
      this._ptr[c] += change;
    }

    return this;
  }

  subset(index: unknown, replacement?: unknown, defaultValue?: unknown): unknown {
    if (this._values === null) throw new Error('Cannot invoke subset on a Pattern only matrix');
    if (arguments.length < 1 || arguments.length > 3) {
      throw new SyntaxError('Wrong number of arguments');
    }
    if (!isIndex(index)) throw new TypeError('Invalid index');
    const selector = index as typeof index & MatrixIndexLike;
    const dimensions = matrixIndexSelectors(selector);
    if (arguments.length === 1) return this._selectSubset(selector, dimensions);
    return this._replaceSubset(selector, dimensions, replacement, defaultValue);
  }

  private _selectSubset(selector: MatrixIndexLike, dimensions: IndexSelector[]): unknown {
    if (dimensions.length !== 2) throw new DimensionError(dimensions.length, 2);
    validateIndexSelection(dimensions, this._size);
    const [rows, columns] = dimensions.map(({ sel }) => sel);
    if (selector.isScalar()) return this.get([rows[0], columns[0]]);

    const rowPositions = new Map(rows.map((row, position) => [row, position]));
    const values: unknown[] = [];
    const index: number[] = [];
    const ptr = [0];
    for (const column of columns) {
      const entries: Array<{ row: number; value: unknown }> = [];
      for (let offset = this._ptr[column]; offset < this._ptr[column + 1]; offset++) {
        const row = rowPositions.get(this._index[offset]);
        if (row !== undefined) entries.push({ row, value: this._values![offset] });
      }
      entries.sort((a, b) => a.row - b.row);
      for (const { row, value } of entries) {
        index.push(row);
        values.push(value);
      }
      ptr.push(index.length);
    }
    return new BridgeSparseMatrix({
      values,
      index,
      ptr,
      size: [rows.length, columns.length],
      datatype: this._datatype,
    });
  }

  private _replaceSubset(
    selector: MatrixIndexLike,
    dimensions: IndexSelector[],
    replacement: unknown,
    defaultValue: unknown
  ): this {
    const data = (replacement as { toArray?: () => unknown } | null)?.toArray
      ? (replacement as { toArray(): unknown }).toArray()
      : replacement;
    const isScalar = selector.isScalar();
    if (dimensions.length !== 2 && (isScalar || dimensions.length !== 1)) {
      throw new DimensionError(dimensions.length, 2, isScalar ? undefined : '<');
    }
    const shape = dimensions.map(({ sel }) => sel.length);
    let size = arraySize(data);
    let values = data;
    if (isScalar) {
      if (size.length !== 0) throw new TypeError('Scalar expected');
    } else {
      if (size.length < shape.length) {
        let axis = 0;
        while (shape[axis] === 1 && size[axis] === 1) axis++;
        let outer = 0;
        for (; shape[axis] === 1; axis++) outer++;
        const own = values === replacement ? copyAxes(values, size.length) : values;
        values = unsqueeze(own as unknown[], shape.length, outer, size);
        size = arraySize(values);
      }
      if (size.length !== shape.length || size.some((length, axis) => length !== shape[axis])) {
        throw new DimensionError(shape, size, '>');
      }
    }

    const rows = dimensions[0].sel;
    const columns = dimensions[1]?.sel ?? [0];
    let [height, width] = this._size;
    for (const row of rows) {
      if (!(row < 0)) validateIndex(row);
      height = Math.max(height, row + 1);
    }
    for (const column of columns) {
      if (!(column < 0)) validateIndex(column);
      width = Math.max(width, column + 1);
    }
    // As mathjs: a scalar index goes through `set`, where a negative index is
    // `IndexError(index, length)` of its axis; any other index is checked without a length.
    const scalar = dimensions.every((dimension) => dimension.scalar);
    for (const row of rows) if (row < 0) validateIndex(row, scalar ? height : undefined);
    for (const column of columns) {
      if (column < 0) validateIndex(column, scalar ? width : undefined);
    }
    if (rows.length === 0 || columns.length === 0) return this;
    if (defaultValue && (height !== this._size[0] || width !== this._size[1])) {
      this.resize([height, width], defaultValue);
    }
    for (let row = 0; row < rows.length; row++) {
      for (let col = 0; col < columns.length; col++) {
        const value = isScalar
          ? values
          : dimensions.length === 1
            ? (values as unknown[])[row]
            : (values as unknown[][])[row][col];
        this.set([rows[row], columns[col]], value);
      }
    }
    return this;
  }

  /**
   * The data type of the stored values (see the dense `getDataType`).
   */
  getDataType(): string {
    return this._datatype ?? (getArrayDataType(this._values ?? [], typeOf) as string);
  }

  /**
   * Convert to dense nested array.
   */
  valueOf(): unknown[][] {
    const [rows, cols] = this._size;
    const result: unknown[][] = Array.from({ length: rows }, () =>
      new Array(cols).fill(this.#implicitZero)
    );
    for (let j = 0; j < cols; j++) {
      for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
        result[this._index[k]][j] = this._values ? this._values[k] : 1;
      }
    }
    return result;
  }

  toArray(): unknown[][] {
    return this.valueOf();
  }

  /**
   * Deep clone.
   */
  clone(): BridgeSparseMatrix {
    const m = new BridgeSparseMatrix({
      values: this._values ? [...this._values] : null,
      index: [...this._index],
      ptr: [...this._ptr],
      size: [...this._size],
    });
    m._datatype = this._datatype;
    return m;
  }

  /**
   * Create a new matrix of the same type from nested array data.
   * Used internally by mathjs factories (e.g., transpose calls x.create(...)).
   */
  create(data: unknown[][], datatype?: string): BridgeSparseMatrix {
    return new BridgeSparseMatrix(data, datatype);
  }

  /**
   * Instance-level createSparseMatrix — used by csPermute and other sparse
   * algebra factories that call a.createSparseMatrix({...}).
   */
  createSparseMatrix(opts: {
    values?: unknown[] | null;
    index?: number[];
    ptr?: number[];
    size: number[];
    datatype?: string;
  }): BridgeSparseMatrix {
    return new BridgeSparseMatrix(opts);
  }

  /**
   * Create a new sparse matrix from the callback results, as mathjs `SparseMatrix.map` does.
   * With `skipZeros` false (the default), the callback runs for every element, column by column.
   * An unstored element goes to the callback as 0.
   * With `skipZeros` true, the callback runs for the stored entries only.
   * A result that equals zero is not stored.
   * Callback signature: (value, index, matrix) => newValue. The callback gets as many arguments
   * as it has parameters (see `_adaptCallbackArity`), so a constructor such as `fraction` and a
   * function with a rest parameter work as they do on a dense matrix.
   */
  map(
    callback: (value: unknown, index: number[], matrix: BridgeSparseMatrix) => unknown,
    skipZeros = false,
    _isUnary?: boolean,
    valueAdapter?: { zero: unknown; convert: (value: unknown) => unknown }
  ): BridgeSparseMatrix {
    const [rows, cols] = this._size;
    const adapted = _adaptCallbackArity(callback as (...args: unknown[]) => unknown);
    const cb = valueAdapter
      ? (value: unknown, index: number[], matrix: BridgeSparseMatrix) =>
          valueAdapter.convert(adapted(value, index, matrix))
      : adapted;
    const newValues: unknown[] = [];
    const newIndex: number[] = [];
    const newPtr: number[] = [0];
    const store = (result: unknown, i: number): void => {
      if (!isZeroScalar(result)) {
        newValues.push(result);
        newIndex.push(i);
      }
    };

    for (let j = 0; j < cols; j++) {
      if (skipZeros) {
        for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
          const i = this._index[k];
          store(cb(this._values ? this._values[k] : 1, [i, j], this), i);
        }
      } else {
        // Row indexes can be unordered, so index the stored entries, then visit every row.
        const stored = new Map<number, unknown>();
        for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
          stored.set(this._index[k], this._values ? this._values[k] : 1);
        }
        for (let i = 0; i < rows; i++) {
          const value = stored.has(i) ? stored.get(i) : (valueAdapter?.zero ?? this.#implicitZero);
          store(cb(value, [i, j], this), i);
        }
      }
      newPtr.push(newValues.length);
    }

    const m = new BridgeSparseMatrix({
      values: newValues,
      index: newIndex,
      ptr: newPtr,
      size: [rows, cols],
    });
    m._datatype = this._datatype;
    return m;
  }

  /**
   * Iterate column by column, as mathjs `SparseMatrix.forEach` does.
   * With `skipZeros` false (the default) every element is visited, and an unstored element
   * is passed as 0. With `skipZeros` true only the stored entries are visited.
   * Callback signature: (value, index, matrix) => void
   */
  forEach(
    callback: (value: unknown, index: number[], matrix: BridgeSparseMatrix) => void,
    skipZeros = false
  ): void {
    const [rows, cols] = this._size;
    const cb = _adaptCallbackArity(callback as (...args: unknown[]) => unknown);
    for (let j = 0; j < cols; j++) {
      if (skipZeros) {
        for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
          const i = this._index[k];
          const v = this._values ? this._values[k] : 1;
          cb(v, [i, j], this);
        }
        continue;
      }
      // Index the stored entries of this column. Row indexes may be unordered, so visit every row.
      const stored = new Map<number, unknown>();
      for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
        stored.set(this._index[k], this._values ? this._values[k] : 1);
      }
      for (let i = 0; i < rows; i++) {
        cb(stored.has(i) ? stored.get(i) : this.#implicitZero, [i, j], this);
      }
    }
  }

  /**
   * Resize the matrix to two dimensions (mathjs `SparseMatrix.resize`). A new entry gets
   * `defaultValue` (0 when it is not given or falsy, which stores nothing). With `copy` the
   * matrix is not changed and the result is a new matrix; without `copy` the matrix is changed
   * and returned. The size is an Array or a matrix.
   * @throws Error when the size does not have two dimensions
   */
  resize(
    sizeArg: number[] | { valueOf(): unknown },
    defaultValue?: unknown,
    copy?: boolean
  ): BridgeSparseMatrix {
    const newSize = sizeList(sizeArg);
    if (newSize.length !== 2) throw new Error('Only two dimensions matrix are supported');
    if (newSize.some((n) => !Number.isInteger(n) || n < 0)) {
      throw new TypeError(
        `Invalid size, must contain positive integers (size: [${newSize.join(', ')}])`
      );
    }
    const [rows, cols] = newSize;
    const [oldRows, oldCols] = this._size;
    const value = defaultValue || 0;
    const fill = !isStructuralZero(value);
    // CSC stores a pointer per column, so a wide resize allocates even when the fill is zero.
    if (rows > MAX_ALLOC_ELEMENTS || cols > MAX_ALLOC_ELEMENTS) {
      throw new RangeError(
        `resize: dimensions must be at most ${MAX_ALLOC_ELEMENTS}, got (${rows}, ${cols})`
      );
    }
    if (fill) assertAllocSize('resize', newSize);
    // A pattern matrix (no values) gets values when a nonzero entry is added: its entries are 1.
    const hasValues = this._values !== null || fill;
    const values: unknown[] = [];
    const index: number[] = [];
    const ptr: number[] = [0];
    const keepCols = Math.min(cols, oldCols);
    for (let j = 0; j < cols; j++) {
      if (j < keepCols) {
        for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
          if (this._index[k] >= rows) continue;
          index.push(this._index[k]);
          if (hasValues) values.push(this._values ? this._values[k] : 1);
        }
        // The new rows of a kept column come after its stored rows, which are below oldRows.
        if (fill) {
          for (let i = oldRows; i < rows; i++) {
            index.push(i);
            values.push(value);
          }
        }
      } else if (fill) {
        for (let i = 0; i < rows; i++) {
          index.push(i);
          values.push(value);
        }
      }
      ptr.push(index.length);
    }
    if (copy) {
      const m = new BridgeSparseMatrix({
        values: hasValues ? values : null,
        index,
        ptr,
        size: [rows, cols],
      });
      m._datatype = this._datatype;
      return m;
    }
    this._values = hasValues ? values : null;
    this._index = index;
    this._ptr = ptr;
    this._size = [rows, cols];
    return this;
  }

  /**
   * Reshape the matrix to two dimensions in row-major order (mathjs `SparseMatrix.reshape`). The
   * size can hold one -1 for a length that follows from the other. Without `copy` this matrix is
   * changed and returned; with `copy` the result is a new matrix.
   * @throws TypeError when the size is not an Array of positive integers or -1
   * @throws Error when the size does not have two dimensions or has another number of entries
   */
  reshape(sizes: number[], copy?: boolean): BridgeSparseMatrix {
    if (!Array.isArray(sizes)) throw new TypeError('Array expected');
    if (sizes.length !== 2) {
      throw new Error('Sparse matrices can only be reshaped in two dimensions');
    }
    for (const n of sizes) {
      if (typeof n !== 'number' || !Number.isInteger(n) || n <= -2 || n === 0) {
        throw new TypeError(
          'Invalid size, must contain positive integers or -1 (size: ' + formatSize(sizes) + ')'
        );
      }
    }
    const count = this._size[0] * this._size[1];
    const [rows, cols] = processSizesWildcard(sizes, count);
    if (rows * cols !== count) {
      throw new Error('Reshaping sparse matrix will result in the wrong number of elements');
    }
    const m = copy ? this.clone() : this;
    if (rows === this._size[0] && cols === this._size[1]) return m;
    // Move each stored entry to its row-major position in the new size, then store the entries
    // column by column, each column in row order.
    const oldCols = this._size[1];
    const entries: Array<[number, number, unknown]> = [];
    for (let j = 0; j < oldCols; j++) {
      for (let k = this._ptr[j]; k < this._ptr[j + 1]; k++) {
        const flat = this._index[k] * oldCols + j;
        entries.push([Math.floor(flat / cols), flat % cols, this._values ? this._values[k] : 1]);
      }
    }
    entries.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const ptr: number[] = new Array(cols + 1).fill(0);
    for (const e of entries) ptr[e[1] + 1]++;
    for (let j = 0; j < cols; j++) ptr[j + 1] += ptr[j];
    m._index = entries.map((e) => e[0]);
    m._values = this._values ? entries.map((e) => e[2]) : null;
    m._ptr = ptr;
    m._size = [rows, cols];
    return m;
  }

  toJSON(): JsonTagged<
    string,
    {
      values: unknown[] | null;
      index: number[];
      ptr: number[];
      size: number[];
      datatype?: string;
    }
  > {
    const fields = {
      values: this._values,
      index: this._index,
      ptr: this._ptr,
      size: this._size,
    };
    // mathjs writes the datatype too; it is left out when the matrix declares none.
    return this._datatype === undefined
      ? jsonTagged('SparseMatrix', fields)
      : jsonTagged('SparseMatrix', { ...fields, datatype: this._datatype });
  }

  format(options?: unknown): string {
    const [rows, columns] = this._size;
    const dimensions = formatGeneric(rows, options) + ' x ' + formatGeneric(columns, options);
    let result = 'Sparse Matrix [' + dimensions + '] density: ';
    result += formatGeneric(this.density(), options) + '\n';

    for (let column = 0; column < columns; column++) {
      for (let offset = this._ptr[column]; offset < this._ptr[column + 1]; offset++) {
        const row = formatGeneric(this._index[offset], options);
        const col = formatGeneric(column, options);
        const value = this._values ? formatGeneric(this._values[offset], options) : 'X';
        result += '\n    (' + row + ', ' + col + ') ==> ' + value;
      }
    }
    return result;
  }

  swapRows(i: number, j: number): this {
    validateRowSwap(i, j, this._size);
    BridgeSparseMatrix._swapRows(i, j, this._size[1], this._values, this._index, this._ptr);
    return this;
  }

  /** mathjs prints a sparse matrix as its nested-array form. */
  toString(): string {
    return formatGeneric(this.toArray());
  }

  /**
   * Static diagonal constructor — creates a sparse diagonal matrix.
   */
  static diagonal(
    size: number[],
    value: unknown | unknown[],
    k: number = 0,
    defaultValue: number = 0,
    datatype?: string
  ): BridgeSparseMatrix {
    const [rows, cols] = size;
    if (rows > MAX_ALLOC_ELEMENTS || cols > MAX_ALLOC_ELEMENTS) {
      throw new RangeError(
        `SparseMatrix.diagonal: dimensions must be at most ${MAX_ALLOC_ELEMENTS}, got (${rows}, ${cols})`
      );
    }
    // A matrix of diagonal values gives its entries, as in mathjs.
    if (isBridgeMatrix(value)) value = value.valueOf();
    const kRow = k < 0 ? -k : 0;
    const kCol = k > 0 ? k : 0;
    const diagLen = Math.min(rows - kRow, cols - kCol);
    const values: unknown[] = [];
    const index: number[] = [];
    const ptr: number[] = [0];

    for (let j = 0; j < cols; j++) {
      const diagIdx = j - kCol;
      if (diagIdx >= 0 && diagIdx < diagLen) {
        const v = Array.isArray(value) ? value[diagIdx] : value;
        if (!isStructuralZero(v) && v !== defaultValue) {
          values.push(v);
          index.push(kRow + diagIdx);
        }
      }
      ptr.push(values.length);
    }

    return new BridgeSparseMatrix({
      values,
      index,
      ptr,
      size: [rows, cols],
      datatype,
    });
  }

  // ---- Static methods required by algebra/decomposition factories ----

  /**
   * Swap rows j and pi in CSC arrays. Used by LUP decomposition.
   */
  static _swapRows(
    j: number,
    pi: number,
    n: number,
    values: unknown[] | null,
    index: number[],
    ptr: number[]
  ): void {
    // Iterate over all columns
    for (let c = 0; c < n; c++) {
      let jPos = -1;
      let piPos = -1;
      // Find positions of rows j and pi in this column
      for (let k = ptr[c]; k < ptr[c + 1]; k++) {
        if (index[k] === j) jPos = k;
        if (index[k] === pi) piPos = k;
      }
      if (jPos !== -1 && piPos !== -1) {
        // Both rows have entries — swap values
        if (values) {
          const tmp = values[jPos];
          values[jPos] = values[piPos];
          values[piPos] = tmp;
        }
        // Row indices stay the same since both exist
      } else if (jPos !== -1) {
        const vj = values ? values[jPos] : undefined;
        // Remove old entry first
        index.splice(jPos, 1);
        if (values) values.splice(jPos, 1);
        // Insert at sorted position for row pi
        let insertPos = ptr[c];
        const endPos = ptr[c + 1] - 1; // exclusive end after removal
        while (insertPos < endPos && index[insertPos] < pi) insertPos++;
        index.splice(insertPos, 0, pi);
        if (values) values.splice(insertPos, 0, vj!);
      } else if (piPos !== -1) {
        const vpi = values ? values[piPos] : undefined;
        index.splice(piPos, 1);
        if (values) values.splice(piPos, 1);
        let insertPos = ptr[c];
        const endPos = ptr[c + 1] - 1;
        while (insertPos < endPos && index[insertPos] < j) insertPos++;
        index.splice(insertPos, 0, j);
        if (values) values.splice(insertPos, 0, vpi!);
      }
      // Neither row has entry — nothing to do
    }
  }

  /**
   * Walk CSC column `j`, invoking `callback(row, value)`.
   * The mathjs name is `_forEachRow`; `lup` uses it as a column scan
   * (`callback` is `(row, value)`). A row-wise scan makes sparse LU drop
   * the elimination and hide a singular pivot.
   */
  static _forEachRow(
    j: number,
    values: unknown[],
    index: number[],
    ptr: number[],
    callback: (row: number, value: unknown) => void
  ): void {
    const first = ptr[j];
    const last = ptr[j + 1];
    for (let k = first; k < last; k++) {
      callback(index[k], values ? values[k] : 1);
    }
  }
}

Object.defineProperty(BridgeSparseMatrix.prototype, 'isDenseMatrix', {
  value: false,
  writable: false,
  enumerable: false,
});
Object.defineProperty(BridgeSparseMatrix.prototype, 'isSparseMatrix', {
  value: true,
  writable: false,
  enumerable: false,
});
Object.defineProperty(BridgeSparseMatrix.prototype, 'isMatrix', {
  value: true,
  writable: false,
  enumerable: false,
});
Object.defineProperty(BridgeSparseMatrix.prototype, 'type', {
  value: 'SparseMatrix',
  writable: false,
  enumerable: false,
});

// ---------------------------------------------------------------------------
Object.defineProperty(BridgeSparseMatrix, Symbol.hasInstance, {
  configurable: true,
  value: acceptOwned('isSparseMatrix', '_ptr'),
});

/**
 * A sparse matrix (CSC) of the nested data of a result, with the size of that result. A result
 * with an empty axis holds no entry, so it is built from its size alone.
 *
 * @param data - The nested entries of the result.
 * @param size - The size of the result.
 * @returns A sparse matrix of that size.
 */
export function sparseOfSize(data: unknown[][], size: readonly number[]): BridgeSparseMatrix {
  return new BridgeSparseMatrix({ data, size: [...size] });
}

/** True for a dense or sparse bridge matrix. */
function isBridgeMatrix(x: unknown): x is BridgeDenseMatrix | BridgeSparseMatrix {
  return x instanceof BridgeDenseMatrix || x instanceof BridgeSparseMatrix;
}

registerBridgeCheck(isBridgeMatrix);
