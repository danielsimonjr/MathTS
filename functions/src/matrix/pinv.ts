import { isMatrix } from '../utils/is.js';
import { arraySize } from '../utils/array.js';
import { factory } from '../utils/factory.js';
import { format } from '../utils/string.js';
import { clone } from '../utils/object.js';

// Type definitions
import type BigNumber from 'bignumber.js';
import type { Complex } from 'complex.js';

/** Scalar types supported by pinv */
type Scalar = number | BigNumber | Complex;

/** Nested array of scalar values */
type NestedArray<T = Scalar> = T | NestedArray<T>[];

/** Matrix data can be nested arrays of scalars */
type MatrixData = NestedArray<Scalar>;

/** Typed function interface for math.js functions */
interface TypedFunction<R = Scalar> {
  (...args: unknown[]): R;
  find(func: TypedFunction, signature: string[]): TypedFunction<R>;
}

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

/** Matrix constructor function */
interface MatrixConstructor {
  (data: Scalar[] | Scalar[][], storage?: 'dense' | 'sparse'): Matrix;
}

/** Complex number constructor */
interface ComplexConstructor {
  new (re: number, im: number): Complex;
}

/** Dependencies for pinv factory */
interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  inv: TypedFunction<Scalar[][] | Matrix>;
  deepEqual: TypedFunction<boolean>;
  equal: TypedFunction<boolean>;
  dotDivide: TypedFunction<Scalar | Scalar[]>;
  dot: TypedFunction<Scalar>;
  ctranspose: TypedFunction<Scalar[][] | Matrix>;
  divideScalar: TypedFunction<Scalar>;
  multiply: TypedFunction<Scalar | Scalar[][] | Matrix>;
  add: TypedFunction<Scalar>;
  Complex: ComplexConstructor;
}

const name = 'pinv';
const dependencies = [
  'typed',
  'matrix',
  'inv',
  'deepEqual',
  'equal',
  'dotDivide',
  'dot',
  'ctranspose',
  'divideScalar',
  'multiply',
  'add',
  'Complex',
];

export const createPinv = /* #__PURE__ */ factory(
  name,
  dependencies,
  (operations: Dependencies) => {
    const {
      typed,
      matrix,
      inv,
      deepEqual,
      equal,
      dotDivide,
      dot,
      ctranspose,
      divideScalar,
      multiply,
      add,
      Complex,
    } = operations;
    /**
     * Calculate the Moore–Penrose inverse of a matrix.
     *
     * Syntax:
     *
     *     math.pinv(x)
     *
     * Examples:
     *
     *     math.pinv([[1, 2], [3, 4]])          // returns [[-2, 1], [1.5, -0.5]]
     *     math.pinv([[1, 0], [0, 1], [0, 1]])  // returns [[1, 0, 0], [0, 0.5, 0.5]]
     *     math.pinv(4)                         // returns 0.25
     *
     * See also:
     *
     *     inv
     *
     * @param {number | Complex | Array | Matrix} x     Matrix to be inversed
     * @return {number | Complex | Array | Matrix} The inverse of `x`.
     */
    return typed(name, {
      'Array | Matrix': function (
        x: Scalar[] | Scalar[][] | Matrix
      ): Scalar[] | Scalar[][] | Matrix {
        const size = isMatrix(x) ? (x as Matrix).size() : arraySize(x as Scalar[] | Scalar[][]);
        switch (size.length) {
          case 1:
            // vector
            if (_isZeros(x)) return ctranspose(x); // null vector
            if (size[0] === 1) {
              return inv(x); // invertible matrix
            } else {
              return dotDivide(ctranspose(x), dot(x, x)) as Scalar[];
            }

          case 2: {
            // two dimensional array
            if (_isZeros(x)) return ctranspose(x); // zero matrix
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              try {
                return inv(x); // invertible matrix
              } catch (err) {
                if (
                  err instanceof Error &&
                  err.message.match(/Cannot calculate inverse, determinant is zero/)
                ) {
                  // Expected
                } else {
                  throw err;
                }
              }
            }
            const source = isMatrix(x) ? (x as Matrix) : undefined;
            const data = (source ? source.valueOf() : x) as Scalar[][];
            const result = rankFactorizationPinv(
              data,
              rows,
              cols,
              operations,
              _isZero
            ) as Scalar[][];
            return source ? matrix(result, source.storage() as 'dense' | 'sparse') : result;
          }

          default:
            // multi dimensional array
            throw new RangeError(
              'Matrix must be two dimensional ' + '(size: ' + format(size, {}) + ')'
            );
        }
      },

      any: function (x: Scalar): Scalar {
        // scalar
        if (equal(x, 0)) return clone(x) as Scalar; // zero
        return divideScalar(1, x);
      },
    });

    function shiftComplex(value: unknown): Scalar {
      return add(value, new Complex(1, 1));
    }

    /** Check if a scalar value is zero (handles complex numbers) */
    function _isZero(x: Scalar): boolean {
      return equal(shiftComplex(x), shiftComplex(0));
    }

    /** Check if an array/matrix contains only zeros */
    function _isZeros(arr: Scalar[] | Scalar[][] | Matrix): boolean {
      return deepEqual(shiftComplex(arr), shiftComplex(multiply(arr, 0)));
    }
  }
);

interface RankFactorizationOperations<T> {
  dotDivide(a: T, b: T): unknown;
  add(a: T, b: T): unknown;
  multiply(...args: unknown[]): unknown;
  dot(a: T[], b: T[]): T;
  inv(value: unknown): unknown;
  ctranspose(value: T[][]): unknown;
}

/** Compute a pseudoinverse from a reduced row echelon rank factorization. */
export function rankFactorizationPinv<T>(
  matrix: T[][],
  rows: number,
  cols: number,
  { dotDivide, add, multiply, dot, inv, ctranspose }: RankFactorizationOperations<T>,
  isZero: (value: T) => boolean
): unknown {
  const reduced = clone(matrix) as T[][];
  let lead = 0;
  reduceRows: for (let row = 0; row < rows && lead < cols; row++) {
    let pivot = row;
    while (isZero(reduced[pivot][lead])) {
      if (++pivot === rows) {
        pivot = row;
        if (++lead === cols) break reduceRows;
      }
    }
    [reduced[pivot], reduced[row]] = [reduced[row], reduced[pivot]];
    const divisor = reduced[row][lead];
    for (let col = 0; col < cols; col++) {
      reduced[row][col] = dotDivide(reduced[row][col], divisor) as T;
    }
    for (let i = 0; i < rows; i++) {
      if (i === row) continue;
      const factor = reduced[i][lead];
      for (let col = 0; col < cols; col++) {
        reduced[i][col] = add(
          reduced[i][col],
          multiply(-1, multiply(factor, reduced[row][col])) as T
        ) as T;
      }
    }
    lead++;
  }
  const hasNonzeroNorm = (row: T[]) => !isZero(dot(row, row));
  const C = matrix.map((row) => row.filter((_, j) => j < rows && hasNonzeroNorm(reduced[j])));
  const F = reduced.filter(hasNonzeroNorm);
  const Cpinv = multiply(inv(multiply(ctranspose(C), C)), ctranspose(C));
  const Fpinv = multiply(ctranspose(F), inv(multiply(F, ctranspose(F))));
  return multiply(Fpinv, Cpinv);
}
