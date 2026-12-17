import { validate } from '@danielsimonjr/mathts-core/internal';
import { mathTyped } from '@danielsimonjr/mathts-core';
import { isNativeMatrix, isSparseMatrix as isNativeSparseMatrix } from '../index.js';
import { typeName } from './bridge-helpers.js';
import { BridgeDenseMatrix, denseOfSize } from './dense-bridge.js';
import { BridgeSparseMatrix, sparseOfSize, sparseZeroFor } from './sparse-bridge.js';

/**
 * The boxed matrix (the class of `matrix()` results) with the entries and the size of a
 * `@danielsimonjr/mathts-matrix` matrix: a `DenseMatrix` gives a boxed dense matrix, a
 * `SparseMatrix` a boxed sparse one. Any other value is returned as it is. The function layer
 * converts a matrix-package argument with it where an implementation reads the boxed layout
 * (`matrix()`, the factory signatures of the public functions, #1878).
 *
 * @param value - Any value.
 * @returns The boxed matrix, or `value` unchanged.
 */
export function boxedOfNative(value: unknown): unknown {
  if (!isNativeMatrix(value)) return value;
  const native = value as unknown as { rows: number; cols: number; toArray(): number[][] };
  const size = [native.rows, native.cols];
  const data = native.rows === 0 || native.cols === 0 ? [] : native.toArray();
  return isNativeSparseMatrix(value) ? sparseOfSize(data, size) : denseOfSize(data, size);
}

// ---------------------------------------------------------------------------
// matrix() factory function — creates matrices from data
// ---------------------------------------------------------------------------

/**
 * The storage format of a `matrix(data, format)` call: `'sparse'`, `'dense'` (for `'dense'` and
 * `'default'`) or `undefined` (no format). As in mathjs, a boolean is converted to a string and
 * any string except the three formats throws.
 * @throws TypeError for an unknown format, or for a format that is not a string or a boolean
 */
function matrixFormat(format: unknown): 'sparse' | 'dense' | undefined {
  if (format === undefined) return undefined;
  if (typeof format !== 'string' && typeof format !== 'boolean') {
    throw new TypeError(
      'Unexpected type of argument in function matrix (expected: string or boolean, actual: ' +
        typeName(format) +
        ', index: 1)'
    );
  }
  const name = String(format);
  if (name === 'sparse') return 'sparse';
  if (name === 'dense' || name === 'default') return 'dense';
  throw new TypeError('Unknown matrix type ' + JSON.stringify(name) + '.');
}

/**
 * Creates the `matrix` factory function that mathjs factories call as:
 *   matrix()           — empty dense matrix
 *   matrix(data)       — dense matrix from nested array
 *   matrix('sparse')   — empty sparse matrix (format-only arg)
 *   matrix('default')  — empty dense matrix (format-only arg)
 *   matrix(data, 'sparse') — sparse matrix from data
 *   matrix(sparse, 'dense') — dense matrix with the entries of a sparse matrix
 * The format is 'dense', 'default' or 'sparse'; any other value throws (see `matrixFormat`).
 * A matrix argument is copied, as in mathjs: the result never shares data with it. An explicit `undefined` data
 * argument throws a TypeError, as in mathjs; a call with no argument is an empty matrix.
 */
export function createMatrixBridge(
  DenseMatrix = BridgeDenseMatrix,
  SparseMatrix = BridgeSparseMatrix
) {
  /**
   * Set the datatype of a new matrix, as the mathjs constructors take it: a datatype argument
   * wins, else the source matrix's datatype is kept. A sparse matrix also takes the zero of the
   * datatype, and its stored entries are converted to the datatype (mathjs `SparseMatrix` converts
   * them; a sparse source keeps its entries when the datatype does not change). A dense matrix
   * keeps its entries, as the mathjs `DenseMatrix` does. Returns the matrix.
   */
  function withDatatype<M extends BridgeDenseMatrix | BridgeSparseMatrix>(
    m: M,
    datatype: string | undefined,
    source?: BridgeDenseMatrix | BridgeSparseMatrix
  ): M {
    const declared = datatype ?? source?._datatype;
    if (declared === undefined) return m;
    m._datatype = declared;
    if (m instanceof SparseMatrix) {
      m.zero = sparseZeroFor(declared);
      const unchanged = source instanceof SparseMatrix && source._datatype === declared;
      if (!unchanged && m._values) m._values = m._values.map((v) => convertEntry(v, declared));
    }
    return m;
  }

  return function matrix(
    data?: unknown[][] | BridgeDenseMatrix | BridgeSparseMatrix | string,
    storageType?: string,
    datatype?: string
  ): BridgeDenseMatrix | BridgeSparseMatrix {
    // matrix('sparse'), matrix('dense') or matrix('default'): the format alone. As in mathjs, a
    // boolean is converted to a format string, and any other format string throws. The second
    // argument of this form is the datatype of the empty matrix. The parameter type does not
    // list boolean, because a boolean never gives a matrix.
    if (typeof data === 'string' || typeof (data as unknown) === 'boolean') {
      const format = String(data);
      const emptyDatatype = checkDatatype(storageType);
      if (format === 'sparse') return withDatatype(new SparseMatrix(), emptyDatatype);
      if (format === 'dense' || format === 'default')
        return withDatatype(new DenseMatrix(), emptyDatatype);
      throw new TypeError('Unknown matrix type ' + JSON.stringify(format) + '.');
    }
    // A matrix of `@danielsimonjr/mathts-matrix` is copied into this class (#1878), and then
    // takes the matrix route below (a storage format converts it, a datatype is set).
    if (isNativeMatrix(data)) {
      data = boxedOfNative(data) as BridgeDenseMatrix | BridgeSparseMatrix;
    }
    const declared = checkDatatype(datatype);
    const isMatrix = data instanceof SparseMatrix || data instanceof DenseMatrix;
    // An explicit undefined data argument is not 'no argument': only a call with no argument
    // gives an empty matrix.
    const hasData = data !== undefined || arguments.length > 0;
    if (hasData && !Array.isArray(data) && !isMatrix && !isPlainObject(data)) {
      // as in mathjs, only an Array, a Matrix, a format string or no argument is accepted
      throw new TypeError(
        'Unexpected type of argument in function matrix (expected: string or Array or Matrix or boolean, actual: ' +
          typeName(data) +
          ', index: 0)'
      );
    }
    const format = matrixFormat(storageType);
    const sparse = format === 'sparse';
    if (data === undefined) {
      return withDatatype(sparse ? new SparseMatrix() : new DenseMatrix(), declared);
    }
    if (Array.isArray(data)) {
      return withDatatype(
        sparse ? new SparseMatrix(data) : new DenseMatrix(data as number[][]),
        declared
      );
    }
    if (data instanceof SparseMatrix) {
      return withDatatype(
        format === 'dense'
          ? new DenseMatrix({ data: data.toArray() as number[][], size: data.size() })
          : data.clone(),
        declared,
        data
      );
    }
    if (data instanceof DenseMatrix) {
      return withDatatype(sparse ? new SparseMatrix(data) : data.clone(), declared, data);
    }
    // A storage object from a caller: the constructor trusts { data, size } (internal producers
    // pass it), so check here that the data has the size, as mathjs does.
    if (!sparse) {
      const o = data as { data?: unknown; size?: unknown };
      if (Array.isArray(o.data) && Array.isArray(o.size)) validate(o.data, o.size as number[]);
      return withDatatype(new DenseMatrix(data as never), declared);
    }
    if (!isStorageObject(data)) {
      throw new TypeError(
        'Unsupported type of data: expected Array data and size, or CSC values, index, ptr and size'
      );
    }
    return withDatatype(new SparseMatrix(data), declared);
  };
}

/**
 * An entry converted to a datatype with the typed-function conversions (a BigNumber or a numeric
 * string to `'number'`, a number to `'BigNumber'`, ...). An entry that has no conversion to the
 * datatype, or a datatype that names no type, keeps the entry.
 */
function convertEntry(value: unknown, datatype: string): unknown {
  try {
    return mathTyped.convert(value, datatype);
  } catch {
    return value;
  }
}

/**
 * A datatype argument of `matrix`: undefined, or a string. As in the mathjs constructors, any
 * other value that is set throws (a falsy value such as `''` or `null` means no datatype).
 * @throws TypeError `Invalid datatype: <value>` for a set value that is not a string
 */
function checkDatatype(datatype: unknown): string | undefined {
  if (!datatype) return undefined;
  if (typeof datatype === 'string') return datatype;
  throw new TypeError('Invalid datatype: ' + String(datatype));
}

/** CSC and { data, size } storage objects are internal matrix data; BigNumber and Complex are not. */
function isPlainObject(x: unknown): boolean {
  return typeof x === 'object' && x !== null && Object.getPrototypeOf(x) === Object.prototype;
}

/**
 * True for a storage object that the sparse constructor reads: `{ data, size }` with Array data
 * and size, or CSC `{ values, index, ptr, size }` with Array index, ptr and size (the values may
 * be null for a pattern matrix).
 */
function isStorageObject(x: object): boolean {
  const o = x as Record<string, unknown>;
  if (Array.isArray(o.data) && Array.isArray(o.size)) return true;
  return (
    Array.isArray(o.index ?? o._index) &&
    Array.isArray(o.ptr ?? o._ptr) &&
    Array.isArray(o.size ?? o._size)
  );
}

/** Shared default matrix constructor for factory operations. */
export const factoryMatrix = createMatrixBridge();
