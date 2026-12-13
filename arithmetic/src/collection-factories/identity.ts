import { resize, isInteger, factory } from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import { dimensionNumber } from '../dimension-number.js';

// Type definitions
interface BigNumberConstructor {
  new (value: number | string): BigNumber;
  (value: number | string): BigNumber;
}

interface BigNumber {
  isBigNumber: boolean;
  toNumber(): number;
  constructor: BigNumberConstructor;
}

interface MatrixConstructor {
  (data?: unknown, storage?: string): Matrix;
}

interface Matrix {
  _size: number[];
  storage(): 'dense' | 'sparse';
  valueOf(): unknown[] | unknown[][];
}

interface DenseMatrixConstructor {
  diagonal(size: number[], value: unknown, k: number, defaultValue: unknown): Matrix;
}

interface SparseMatrixConstructor {
  diagonal(
    size: number[],
    value: unknown,
    k: number,
    defaultValue: unknown,
    datatype?: string
  ): Matrix;
}

interface Config {
  matrix: 'Array' | 'Matrix';
}

interface Dependencies {
  typed: TypedFunction;
  config: Config;
  matrix: MatrixConstructor;
  BigNumber: BigNumberConstructor;
  DenseMatrix: DenseMatrixConstructor;
  SparseMatrix: SparseMatrixConstructor;
}

const name = 'identity';
const dependencies = ['typed', 'config', 'matrix', 'BigNumber', 'DenseMatrix', 'SparseMatrix'];

export const createIdentity = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, matrix, BigNumber, DenseMatrix, SparseMatrix }: Dependencies) => {
    /**
     * Create a 2-dimensional identity matrix with size m x n or n x n.
     * The matrix has ones on the diagonal and zeros elsewhere.
     *
     * Syntax:
     *
     *    math.identity(n)
     *    math.identity(n, format)
     *    math.identity(m, n)
     *    math.identity(m, n, format)
     *    math.identity([m, n])
     *    math.identity([m, n], format)
     *
     * Examples:
     *
     *    math.identity(3)                    // returns [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
     *    math.identity(3, 2)                 // returns [[1, 0], [0, 1], [0, 0]]
     *
     *    const A = [[1, 2, 3], [4, 5, 6]]
     *    math.identity(math.size(A))         // returns [[1, 0, 0], [0, 1, 0]]
     *
     * See also:
     *
     *    diag, ones, zeros, size, range
     *
     * @param {...number | Matrix | Array} size   The size for the matrix
     * @param {string} [format]                   The Matrix storage format
     *
     * @return {Matrix | Array | number} A matrix with ones on the diagonal.
     */
    return typed(name, {
      '': function (): unknown[] | Matrix {
        return config.matrix === 'Matrix' ? matrix([]) : [];
      },

      string: function (format: string): Matrix {
        return matrix(format);
      },

      'number | bigint | BigNumber': function (
        rows: number | bigint | BigNumber
      ): unknown[][] | Matrix {
        return _identity(rows, rows, config.matrix === 'Matrix' ? 'dense' : undefined);
      },

      'number | bigint | BigNumber, string': function (
        rows: number | bigint | BigNumber,
        format: string
      ): Matrix {
        return _identity(rows, rows, format) as Matrix;
      },

      'number | bigint | BigNumber, number | bigint | BigNumber': function (
        rows: number | bigint | BigNumber,
        cols: number | bigint | BigNumber
      ): unknown[][] | Matrix {
        return _identity(rows, cols, config.matrix === 'Matrix' ? 'dense' : undefined);
      },

      'number | bigint | BigNumber, number | bigint | BigNumber, string': function (
        rows: number | bigint | BigNumber,
        cols: number | bigint | BigNumber,
        format: string
      ): Matrix {
        return _identity(rows, cols, format) as Matrix;
      },

      Array: function (size: number[]): unknown[] | unknown[][] | Matrix {
        return _identityVector(size);
      },

      'Array, string': function (size: number[], format: string): Matrix {
        return _identityVector(size, format) as Matrix;
      },

      Matrix: function (size: Matrix): Matrix {
        return _identityVector(size.valueOf() as number[], size.storage()) as Matrix;
      },

      'Matrix, string': function (size: Matrix, format: string): Matrix {
        return _identityVector(size.valueOf() as number[], format) as Matrix;
      },
    });

    function _identityVector(size: number[], format?: string): unknown[] | unknown[][] | Matrix {
      switch (size.length) {
        case 0:
          return format ? matrix(format) : [];
        case 1:
          return _identity(size[0], size[0], format);
        case 2:
          return _identity(size[0], size[1], format);
        default:
          throw new Error('Vector containing two values expected');
      }
    }

    /**
     * Create an identity matrix
     * @param {number | bigint | BigNumber} rows
     * @param {number | bigint | BigNumber} cols
     * @param {string} [format]
     * @returns {Matrix | Array}
     * @private
     */
    function _identity(
      rows: number | bigint | BigNumber,
      cols: number | bigint | BigNumber,
      format?: string
    ): unknown[][] | Matrix {
      // BigNumber constructor with the right precision
      const Big = isBigNumber(rows) || isBigNumber(cols) ? BigNumber : null;

      const usesBigint = !Big && (typeof rows === 'bigint' || typeof cols === 'bigint');
      if (typeof rows === 'bigint') rows = dimensionNumber(rows);
      if (typeof cols === 'bigint') cols = dimensionNumber(cols);
      if (isBigNumber(rows)) rows = (rows as BigNumber).toNumber();
      if (isBigNumber(cols)) cols = (cols as BigNumber).toNumber();

      if (!isInteger(rows as number) || (rows as number) < 0) {
        throw new Error('Parameters in function identity must be non-negative integers');
      }
      if (!isInteger(cols as number) || (cols as number) < 0) {
        throw new Error('Parameters in function identity must be non-negative integers');
      }

      const one = usesBigint ? 1n : Big ? new BigNumber(1) : 1;
      const defaultValue = usesBigint ? 0n : Big ? new Big(0) : 0;
      const size = [rows as number, cols as number];
      if (format !== 'sparse') assertAllocSize('identity', size);

      // check we need to return a matrix
      if (format) {
        // create diagonal matrix (use optimized implementation for storage format)
        if (format === 'sparse') {
          return SparseMatrix.diagonal(
            size,
            one,
            0,
            defaultValue,
            usesBigint ? 'bigint' : undefined
          );
        }
        if (format === 'dense') {
          return DenseMatrix.diagonal(size, one, 0, defaultValue);
        }
        throw new TypeError(`Unknown matrix type "${format}"`);
      }

      // create and resize array
      const res = resize([], size, defaultValue);
      // fill in ones on the diagonal
      const minimum = (rows as number) < (cols as number) ? (rows as number) : (cols as number);
      // fill diagonal
      for (let d = 0; d < minimum; d++) {
        (res as unknown[][])[d][d] = one;
      }
      return res as unknown[][];
    }
  }
);
