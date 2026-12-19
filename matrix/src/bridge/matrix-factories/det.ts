import { determinantWithScaledRows } from './determinant-scale.js';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isMatrix } = factoryChecks;
import {
  clone,
  formatGeneric as format,
  factory,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';

// Type definitions
import type { BigNumber } from '@danielsimonjr/mathts-core';
import type { Complex } from '@danielsimonjr/mathts-core';

/** Scalar types supported by det */
type Scalar = number | BigNumber | Complex;

/** Nested array of scalar values */
type NestedArray<T = Scalar> = T | NestedArray<T>[];

/** Matrix data can be nested arrays of scalars */
type MatrixData = NestedArray<Scalar>;

/** Matrix interface */
interface Matrix {
  type: string;
  storage(): string;
  datatype(): string | undefined;
  size(): number[];
  clone(): Matrix;
  toArray(): MatrixData;
  valueOf(): MatrixData;
  _data?: MatrixData;
  _size?: number[];
  _datatype?: string;
}

/** Typed function interface for math.js functions */
interface TypedFunction<R = Scalar> {
  // `typed(name, signatures, ...)` creates a typed function; without this overload
  // the factory's result was typed as a value and the public export was uncallable.
  (
    name: string,
    signatures: Record<string, (...args: never[]) => unknown>,
    ...moreSignatures: Record<string, (...args: never[]) => unknown>[]
  ): (...args: unknown[]) => R;
  (...args: unknown[]): R;
  find(func: TypedFunction, signature: string[]): TypedFunction<R>;
}

/** Matrix constructor function */
interface MatrixConstructor {
  (data: Scalar[] | Scalar[][], storage?: 'dense' | 'sparse'): Matrix;
}

/** Dependencies for det factory */
interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  subtractScalar: TypedFunction<Scalar>;
  multiply: TypedFunction<Scalar>;
  divideScalar: TypedFunction<Scalar>;
  isZero: TypedFunction<boolean>;
  unaryMinus: TypedFunction<Scalar>;
}

/**
 * Check if a 2D array contains only plain numbers
 */
function isPlainNumberMatrix(matrix: unknown[][]): boolean {
  for (let i = 0; i < matrix.length; i++) {
    const row = matrix[i];
    for (let j = 0; j < row.length; j++) {
      if (typeof row[j] !== 'number') {
        return false;
      }
    }
  }
  return true;
}

const name = 'det';
const dependencies = [
  'typed',
  'matrix',
  'subtractScalar',
  'multiply',
  'divideScalar',
  'isZero',
  'unaryMinus',
];

export const createDet = /* #__PURE__ */ factory(
  name,
  dependencies,
  // Pass the injected scalar operations through to the unscaled determinant.
  (operations: Dependencies) => {
    const { typed, matrix } = operations;
    /**
     * Calculate the determinant of a matrix.
     *
     * Syntax:
     *
     *    math.det(x)
     *
     * Examples:
     *
     *    math.det([[1, 2], [3, 4]]) // returns -2
     *
     *    const A = [
     *      [-2, 2, 3],
     *      [-1, 1, 3],
     *      [2, 0, -1]
     *    ]
     *    math.det(A) // returns 6
     *
     * See also:
     *
     *    inv
     *
     * @param {Array | Matrix} x  A matrix
     * @return {number} The determinant of `x`
     */
    return typed(name, {
      any: function (x: Scalar): Scalar {
        return clone(x);
      },

      'Array | Matrix': function det(x: Scalar[] | Matrix): Scalar {
        let size: number[];
        let matrixValue: Matrix;

        if (isMatrix(x)) {
          matrixValue = x as Matrix;
          size = matrixValue.size();
        } else if (Array.isArray(x)) {
          matrixValue = matrix(x);
          size = matrixValue.size();
        } else {
          // a scalar
          return clone(x);
        }

        switch (size.length) {
          case 0:
            // Rank zero has scalar data.
            return clone<MatrixData | Matrix>(x) as Scalar;

          case 1:
            // vector
            if (size[0] === 1) {
              return clone((matrixValue.valueOf() as Scalar[])[0]) as Scalar;
            }
            if (size[0] === 0) {
              return 1; // det of an empty matrix is per definition 1
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size, {}) + ')');
            }

          case 2: {
            // two-dimensional array
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              if (rows === 0) {
                return 1; // det of the 0 x 0 matrix is per definition 1
              }
              const data = matrixValue.clone().valueOf() as Scalar[][];
              if (rows > 1 && isPlainNumberMatrix(data)) {
                return determinantWithScaledRows(
                  data as number[][],
                  (scaled) => _det(scaled, rows) as number
                );
              }
              return _det(data, rows);
            }
            throw notSquareError('Matrix must be square ' + '(size: ' + format(size, {}) + ')');
          }

          default:
            // multi dimensional array
            throw new RangeError(
              'Matrix must be two dimensional ' + '(size: ' + format(size, {}) + ')'
            );
        }
      },
    });

    /**
     * Calculate the determinant of a matrix
     * @param matrix  A square, two dimensional matrix
     * @param rows    Number of rows of the matrix
     * @returns det   The determinant
     * @private
     */
    function _det(matrix: Scalar[][], rows: number): Scalar {
      if (rows === 3 && isPlainNumberMatrix(matrix)) {
        // Explicit 3x3 determinant for plain numbers — avoids Bareiss loop overhead
        // det = a(ei-fh) - b(di-fg) + c(dh-eg)
        const a = matrix[0][0] as number,
          b = matrix[0][1] as number,
          c = matrix[0][2] as number;
        const d = matrix[1][0] as number,
          e = matrix[1][1] as number,
          f = matrix[1][2] as number;
        const g = matrix[2][0] as number,
          h = matrix[2][1] as number,
          i = matrix[2][2] as number;
        return (a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)) as Scalar;
      } else if (rows === 4 && isPlainNumberMatrix(matrix as number[][])) {
        // Explicit 4x4 determinant for plain numbers via cofactor expansion
        const a00 = matrix[0][0] as number,
          a01 = matrix[0][1] as number;
        const a02 = matrix[0][2] as number,
          a03 = matrix[0][3] as number;
        const a10 = matrix[1][0] as number,
          a11 = matrix[1][1] as number;
        const a12 = matrix[1][2] as number,
          a13 = matrix[1][3] as number;
        const a20 = matrix[2][0] as number,
          a21 = matrix[2][1] as number;
        const a22 = matrix[2][2] as number,
          a23 = matrix[2][3] as number;
        const a30 = matrix[3][0] as number,
          a31 = matrix[3][1] as number;
        const a32 = matrix[3][2] as number,
          a33 = matrix[3][3] as number;

        return (a00 *
          (a11 * (a22 * a33 - a23 * a32) -
            a12 * (a21 * a33 - a23 * a31) +
            a13 * (a21 * a32 - a22 * a31)) -
          a01 *
            (a10 * (a22 * a33 - a23 * a32) -
              a12 * (a20 * a33 - a23 * a30) +
              a13 * (a20 * a32 - a22 * a30)) +
          a02 *
            (a10 * (a21 * a33 - a23 * a31) -
              a11 * (a20 * a33 - a23 * a30) +
              a13 * (a20 * a31 - a21 * a30)) -
          a03 *
            (a10 * (a21 * a32 - a22 * a31) -
              a11 * (a20 * a32 - a22 * a30) +
              a12 * (a20 * a31 - a21 * a30))) as Scalar;
      } else {
        return unscaledDet<Scalar>(matrix, rows, operations);
      }
    }
  }
);

interface BareissOperations<T> {
  subtractScalar(a: T, b: T): T;
  multiply(a: T, b: T): T;
  divideScalar(a: T, b: T | number): T;
  isZero(value: T): boolean;
  unaryMinus(value: T): T;
}

/** Determinant of a writable square matrix, using fraction-free elimination beyond 2×2. */
export function unscaledDet<T>(
  matrix: T[][],
  rows: number,
  { subtractScalar, multiply, divideScalar, isZero, unaryMinus }: BareissOperations<T>
): T {
  if (rows === 1) {
    return clone(matrix[0][0]) as T;
  }
  if (rows === 2) {
    return subtractScalar(
      multiply(matrix[0][0], matrix[1][1]),
      multiply(matrix[1][0], matrix[0][1])
    );
  }

  let negated = false;
  const rowIndices: number[] = [];
  for (let i = 0; i < rows; i++) {
    rowIndices[i] = i;
  }
  for (let k = 0; k < rows; k++) {
    let pivot = k;
    while (isZero(matrix[rowIndices[pivot]][k])) {
      // Preserve the singular pivot’s scalar type and zero sign.
      if (++pivot === rows) return matrix[rowIndices[k]][k];
    }
    const k_ = rowIndices[pivot];
    if (pivot !== k) {
      rowIndices[pivot] = rowIndices[k];
      rowIndices[k] = k_;
      negated = !negated;
    }
    const piv = matrix[k_][k];
    const piv_ = k === 0 ? 1 : matrix[rowIndices[k - 1]][k - 1];
    for (let i = k + 1; i < rows; i++) {
      const i_ = rowIndices[i];
      for (let j = k + 1; j < rows; j++) {
        matrix[i_][j] = divideScalar(
          subtractScalar(multiply(matrix[i_][j], piv), multiply(matrix[i_][k], matrix[k_][j])),
          piv_
        );
      }
    }
  }
  const det = matrix[rowIndices[rows - 1]][rows - 1];
  return negated ? unaryMinus(det) : det;
}
