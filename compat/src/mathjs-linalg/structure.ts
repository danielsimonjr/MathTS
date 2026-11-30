/**
 * The matrix constructors of the scope where the classes of the functions package differ
 * from the mathjs 15.3.0 classes:
 *
 * - `matrix(data, 'sparse')` of mathjs builds a SparseMatrix with its `isZero`, which applies
 *   the configured tolerances, so an entry such as `7e-18` is not stored. The sparse class
 *   of the functions package stores every entry that is not an exact zero;
 * - `identity` of mathjs rejects a size below one (`function/matrix/identity.js`);
 * - the DenseMatrix constructor of mathjs validates the data against the size.
 *
 * The matrix classes of the scope are the classes of a compat instance (`instance-symbols.ts`),
 * so a result is a matrix of the same class as `math.matrix(...)` returns.
 */
import { resize, validate } from '@danielsimonjr/mathts-core/internal';
import * as allFactories from '../all-factories.js';
import { compatMatrixConstructors } from '../instance-symbols.js';
import {
  factory,
  hasFlag,
  isSparse,
  type Dense,
  type DenseCtor,
  type DenseInit,
  type Fn,
  type LinalgFactory,
  type MatrixFn,
  type Scalar,
  type Sparse,
  type SparseCtor,
  type Test,
  type Typed,
} from './types.js';

/** `new DenseMatrix({ data, size, datatype })` of mathjs, which validates the dimensions. */
export function newDense(DenseMatrix: DenseCtor, init: DenseInit): Dense {
  (validate as (array: unknown[], size: number[]) => void)(init.data, init.size);
  return new DenseMatrix(init);
}

/** Removes the entries of a SparseMatrix that the mathjs `isZero` of its datatype rejects. */
function dropNearZeros(m: Sparse, typed: Typed, isZero: Test): void {
  const values = m._values;
  if (!values) return;
  const datatype = m._datatype;
  const isZ: Fn = typeof datatype === 'string' ? typed.find(isZero, [datatype]) : isZero;
  const index = m._index;
  const ptr = m._ptr;
  const columns = ptr.length - 1;
  const keptValues: Scalar[] = [];
  const keptIndex: number[] = [];
  const keptPtr: number[] = [];
  for (let j = 0; j < columns; j++) {
    keptPtr.push(keptIndex.length);
    for (let k = ptr[j]; k < ptr[j + 1]; k++) {
      if (!isZ(values[k])) {
        keptValues.push(values[k]);
        keptIndex.push(index[k]);
      }
    }
  }
  if (keptValues.length === values.length) return;
  keptPtr.push(keptIndex.length);
  m._values = keptValues;
  m._index = keptIndex;
  m._ptr = keptPtr;
}

/** The DenseMatrix class of the compat instance, as the `DenseMatrix` of the scope. */
export const createDenseMatrixClass: LinalgFactory = /* #__PURE__ */ factory(
  'DenseMatrix',
  ['Matrix'],
  () => compatMatrixConstructors.DenseMatrix,
  { isClass: true }
);

/**
 * The SparseMatrix class of the compat instance, as the `SparseMatrix` of the scope.
 *
 * mathjs builds a SparseMatrix from an Array or a DenseMatrix with the `isZero` of its
 * datatype, which applies the configured tolerances (`rotationMatrix(pi / 2, 'sparse')`
 * stores no `6.1e-17`). The class of the compat instance stores every entry that is not an
 * exact zero, so `new SparseMatrix(data)` of the scope drops the entries that the mathjs
 * test rejects. `instanceof` and the static members are those of the compat class.
 */
export const createSparseMatrixClass: LinalgFactory = /* #__PURE__ */ factory(
  'SparseMatrix',
  ['Matrix', 'typed', 'isZero'],
  ({ typed, isZero }: { typed: Typed; isZero: Test }) =>
    new Proxy(compatMatrixConstructors.SparseMatrix, {
      /** Builds the compat SparseMatrix and drops the entries that mathjs rejects. */
      construct(target, args: unknown[], newTarget) {
        const result = Reflect.construct(target, args, newTarget) as Sparse;
        const data = args[0];
        if (Array.isArray(data) || (hasFlag(data, 'isMatrix') && !isSparse(data))) {
          dropNearZeros(result, typed, isZero);
        }
        return result;
      },
    }),
  { isClass: true }
);

/**
 * The ImmutableDenseMatrix class of the compat instance, as the `ImmutableDenseMatrix` of the
 * scope (the `Index` of `subset` and `index` builds one). The compat DenseMatrix constructor
 * returns its instance, so the factory port of the functions package, a subclass of the
 * DenseMatrix of the scope, cannot be built on it.
 */
export const createImmutableDenseMatrixClass: LinalgFactory = /* #__PURE__ */ factory(
  'ImmutableDenseMatrix',
  ['DenseMatrix'],
  () => compatMatrixConstructors.ImmutableDenseMatrix,
  { isClass: true }
);

interface MatrixDependencies {
  typed: Typed;
  isZero: Test;
}

const nativeCreateMatrix = allFactories.createMatrix as unknown as LinalgFactory;

/**
 * mathjs 15.3.0 `matrix`: the factory port of the functions package, and for a SparseMatrix
 * built from an Array or a DenseMatrix the mathjs zero test.
 */
export const createMatrix: LinalgFactory = /* #__PURE__ */ factory(
  'matrix',
  [...nativeCreateMatrix.dependencies, 'isZero'],
  (deps: MatrixDependencies & Record<string, unknown>) => {
    const native = nativeCreateMatrix(deps) as Fn;
    const { typed, isZero } = deps;
    const matrix = function (this: unknown, ...args: unknown[]): unknown {
      const result = native.apply(this, args);
      if (isSparse(result) && !isSparse(args[0])) dropNearZeros(result, typed, isZero);
      return result;
    };
    return matrix as MatrixFn;
  }
);

interface IdentityDependencies {
  typed: Typed;
  config: { matrix: string };
  matrix: MatrixFn;
  BigNumber: new (value: number) => Scalar;
  DenseMatrix: DenseCtor & DiagonalCtor;
  SparseMatrix: SparseCtor & DiagonalCtor;
}

interface DiagonalCtor {
  diagonal(size: number[], value: Scalar, k: number, defaultValue: Scalar): unknown;
}

interface NumberLike {
  toNumber(): number;
}

/** mathjs `isInteger` of a number (`utils/number.js`). */
function isInteger(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return true;
  }
  return isFinite(value as number) ? value === Math.round(value as number) : false;
}

/** mathjs 15.3.0 `identity` (`function/matrix/identity.js`). */
export const createIdentity: LinalgFactory = /* #__PURE__ */ factory(
  'identity',
  ['typed', 'config', 'matrix', 'BigNumber', 'DenseMatrix', 'SparseMatrix'],
  ({ typed, config, matrix, BigNumber, DenseMatrix, SparseMatrix }: IdentityDependencies) => {
    function identity(rowsArg: unknown, colsArg: unknown, format?: string): unknown {
      // BigNumber constructor with the right precision
      const big = hasFlag(rowsArg, 'isBigNumber') || hasFlag(colsArg, 'isBigNumber');
      const rows = hasFlag(rowsArg, 'isBigNumber') ? (rowsArg as NumberLike).toNumber() : rowsArg;
      const cols = hasFlag(colsArg, 'isBigNumber') ? (colsArg as NumberLike).toNumber() : colsArg;
      if (!isInteger(rows) || (rows as number) < 1) {
        throw new Error('Parameters in function identity must be positive integers');
      }
      if (!isInteger(cols) || (cols as number) < 1) {
        throw new Error('Parameters in function identity must be positive integers');
      }
      const one = big ? new BigNumber(1) : 1;
      const defaultValue = big ? new BigNumber(0) : 0;
      const size = [rows as number, cols as number];

      // check we need to return a matrix
      if (format) {
        // create diagonal matrix (use optimized implementation for storage format)
        if (format === 'sparse') {
          return SparseMatrix.diagonal(size, one, 0, defaultValue);
        }
        if (format === 'dense') {
          return DenseMatrix.diagonal(size, one, 0, defaultValue);
        }
        throw new TypeError(`Unknown matrix type "${format}"`);
      }

      // create and resize array
      const res = (
        resize as (array: unknown[], size: number[], defaultValue: Scalar) => Scalar[][]
      )([], size, defaultValue);
      // fill in ones on the diagonal
      const minimum = size[0] < size[1] ? size[0] : size[1];
      // fill diagonal
      for (let d = 0; d < minimum; d++) {
        res[d][d] = one;
      }
      return res;
    }

    function identityVector(size: unknown[], format?: string): unknown {
      switch (size.length) {
        case 0:
          return format ? matrix(format) : [];
        case 1:
          return identity(size[0], size[0], format);
        case 2:
          return identity(size[0], size[1], format);
        default:
          throw new Error('Vector containing two values expected');
      }
    }

    return typed('identity', {
      '': function () {
        return config.matrix === 'Matrix' ? matrix([]) : [];
      },
      string: function (format: string) {
        return matrix(format);
      },
      'number | BigNumber': function (rows: unknown) {
        return identity(rows, rows, config.matrix === 'Matrix' ? 'dense' : undefined);
      },
      'number | BigNumber, string': function (rows: unknown, format: string) {
        return identity(rows, rows, format);
      },
      'number | BigNumber, number | BigNumber': function (rows: unknown, cols: unknown) {
        return identity(rows, cols, config.matrix === 'Matrix' ? 'dense' : undefined);
      },
      'number | BigNumber, number | BigNumber, string': function (
        rows: unknown,
        cols: unknown,
        format: string
      ) {
        return identity(rows, cols, format);
      },
      Array: function (size: unknown[]) {
        return identityVector(size);
      },
      'Array, string': function (size: unknown[], format: string) {
        return identityVector(size, format);
      },
      Matrix: function (size: Dense) {
        return identityVector(size.valueOf(), size.storage());
      },
      'Matrix, string': function (size: Dense, format: string) {
        return identityVector(size.valueOf(), format);
      },
    });
  }
);
