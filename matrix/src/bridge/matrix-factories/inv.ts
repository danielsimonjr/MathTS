import {
  NumericError,
  arraySize,
  factory,
  formatGeneric as format,
  SQUARED,
  entryRange,
  ldexp,
  withPow2Scale,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import { isExactZero } from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isMatrix } = factoryChecks;

// Type definitions
import type { BigNumber } from '@danielsimonjr/mathts-core';
import type { Complex } from '@danielsimonjr/mathts-core';

/** Scalar types supported by inv */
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
  resize(size: number[]): Matrix;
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
  // It returns `unknown`, like every typed function, not `R`: `R` is the scalar
  // result of the dependencies typed here, while this function returns a matrix (or a scalar for scalar input).
  (
    name: string,
    signatures: Record<string, (...args: never[]) => unknown>,
    ...moreSignatures: Record<string, (...args: never[]) => unknown>[]
  ): (...args: unknown[]) => unknown;
  (...args: unknown[]): R;
  find(func: TypedFunction, signature: string[]): TypedFunction<R>;
}

/** Matrix constructor function */
interface MatrixConstructor {
  (data: Scalar[] | Scalar[][], storage?: 'dense' | 'sparse'): Matrix;
}

/** Identity matrix function */
interface IdentityFunction {
  (size: number | number[]): Matrix;
}

/** Dependencies for inv factory */
interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  divideScalar: TypedFunction<Scalar>;
  addScalar: TypedFunction<Scalar>;
  multiply: TypedFunction<Scalar>;
  unaryMinus: TypedFunction<Scalar>;
  det: TypedFunction<Scalar>;
  identity: IdentityFunction;
  abs: TypedFunction<number | BigNumber>;
}

const name = 'inv';
const dependencies = [
  'typed',
  'matrix',
  'divideScalar',
  'addScalar',
  'multiply',
  'unaryMinus',
  'det',
  'identity',
  'abs',
];

const buildInv =
  (host: 'native' | 'compat') =>
  ({
    typed,
    matrix,
    divideScalar,
    addScalar,
    multiply,
    unaryMinus,
    det,
    identity,
    abs,
  }: Dependencies) => {
    function failure(): Error {
      const message = 'Cannot calculate inverse, determinant is zero';
      return host === 'compat'
        ? new Error(message)
        : new NumericError({ reason: 'singular', fn: name, message });
    }

    /**
     * Calculate the inverse of a square matrix.
     *
     * Syntax:
     *
     *     math.inv(x)
     *
     * Examples:
     *
     *     math.inv([[1, 2], [3, 4]])  // returns [[-2, 1], [1.5, -0.5]]
     *     math.inv(4)                 // returns 0.25
     *     1 / 4                       // returns 0.25
     *
     * See also:
     *
     *     det, transpose
     *
     * @param {number | Complex | Array | Matrix} x     Matrix to be inversed
     * @return {number | Complex | Array | Matrix} The inverse of `x`.
     */
    return typed(name, {
      'Array | Matrix': function (
        x: Scalar[] | Scalar[][] | Matrix
      ): Scalar[] | Scalar[][] | Matrix {
        const size = isMatrix(x) ? (x as Matrix).size() : arraySize(x as Scalar[]);
        switch (size.length) {
          case 1:
            // vector
            if (size[0] === 1) {
              if (isMatrix(x)) {
                const matX = x as Matrix;
                return matrix([divideScalar(1, (matX.valueOf() as Scalar[])[0])]);
              } else {
                return [divideScalar(1, (x as Scalar[])[0])];
              }
            }
            if (size[0] === 0) {
              // the inverse of the empty matrix is the 0 x 0 matrix, as lup gives (#1229)
              return isMatrix(x) ? (x as Matrix).clone().resize([0, 0]) : [];
            }
            throw notSquareError('Matrix must be square ' + '(size: ' + format(size, {}) + ')');

          case 2: {
            // two dimensional array
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              if (rows === 0 && isMatrix(x)) {
                // the inverse of the 0 x 0 matrix is the 0 x 0 matrix, in the same kind
                return (x as Matrix).clone();
              }
              if (isMatrix(x)) {
                const matX = x as Matrix;
                const storage = matX.storage() as 'dense' | 'sparse';
                return matrix(_invScaled(matX.valueOf() as Scalar[][], rows, cols), storage);
              } else {
                // return an Array
                return _invScaled(x as Scalar[][], rows, cols);
              }
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size, {}) + ')');
            }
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
        return divideScalar(1, x); // FIXME: create a BigNumber one when configured for bignumbers
      },
    });

    /**
     * Plain-number flat `Float64Array` Gauss-Jordan matrix inverse with partial
     * pivoting. Bypasses per-element typed-function dispatch (`addScalar`,
     * `multiply`, `divideScalar`, `abs`) while preserving exact singularity errors
     * and IEEE arithmetic.
     */
    function _invPlainNumbers(nums: number[][], n: number): number[][] {
      // The compatibility factory accepts caller-supplied arithmetic, det and
      // identity. Its number matrices must dispatch those dependencies too.
      if (host === 'compat') return _inv(nums, n, n) as number[][];

      if (n === 1) {
        const v = nums[0][0];
        if (v === 0) throw failure();
        return [[1 / v]];
      }
      if (n === 2) {
        const a00 = nums[0][0];
        const a01 = nums[0][1];
        const a10 = nums[1][0];
        const a11 = nums[1][1];
        const d = a00 * a11 - a01 * a10;
        if (d === 0) throw failure();
        return [
          [a11 / d, -a01 / d],
          [-a10 / d, a00 / d],
        ];
      }

      const A = new Float64Array(n * n);
      const B = new Float64Array(n * n);
      for (let i = 0; i < n; i++) {
        const row = nums[i];
        const off = i * n;
        for (let j = 0; j < n; j++) A[off + j] = row[j];
        B[off + i] = 1;
      }

      for (let c = 0; c < n; c++) {
        let aBig = Math.abs(A[c * n + c]);
        let rBig = c;
        for (let r = c + 1; r < n; r++) {
          const v = Math.abs(A[r * n + c]);
          if (v > aBig) {
            aBig = v;
            rBig = r;
          }
        }
        if (aBig === 0) {
          throw failure();
        }

        const cOff = c * n;
        if (rBig !== c) {
          const rOff = rBig * n;
          for (let s = c; s < n; s++) {
            const tmp = A[cOff + s];
            A[cOff + s] = A[rOff + s];
            A[rOff + s] = tmp;
          }
          for (let s = 0; s < n; s++) {
            const tmp = B[cOff + s];
            B[cOff + s] = B[rOff + s];
            B[rOff + s] = tmp;
          }
        }

        // Normalize pivot row c first so elimination rows simply subtract f * row_c.
        const pivot = A[cOff + c];
        A[cOff + c] = 1;
        for (let s = c + 1; s < n; s++) A[cOff + s] /= pivot;
        for (let s = 0; s < n; s++) B[cOff + s] /= pivot;

        for (let r = 0; r < n; r++) {
          if (r === c) continue;
          const rOff = r * n;
          const f = A[rOff + c];
          if (f !== 0) {
            A[rOff + c] = 0;
            for (let s = c + 1; s < n; s++) A[rOff + s] -= f * A[cOff + s];
            for (let s = 0; s < n; s++) B[rOff + s] -= f * B[cOff + s];
          }
        }
      }

      const out = new Array<number[]>(n);
      for (let i = 0; i < n; i++) {
        const row = new Array<number>(n);
        const off = i * n;
        for (let j = 0; j < n; j++) row[j] = B[off + j];
        out[i] = row;
      }
      return out;
    }

    /**
     * `_inv` of a matrix of plain numbers, scaled by an exact power of 2 when the largest
     * entry is outside [2^-400, 2^400]: the 2 x 2 determinant forms products of entries,
     * which underflow or overflow there. inv(2^e A) = 2^-e inv(A) (#1122). An ordinary
     * matrix, and a matrix with another entry type, is not scaled.
     */
    function _invScaled(mat: Scalar[][], rows: number, cols: number): Scalar[][] {
      if (!mat.every((row) => row.every((v) => typeof v === 'number'))) {
        return _inv(mat, rows, cols);
      }
      const nums = mat as number[][];
      // When the entries span more than the double range, the scale flushes the small ones
      // to zero, and the scaled matrix can read as singular, while the unscaled run can
      // overflow to a finite zero matrix (#1162). The scaled run returns null on an error
      // and the unscaled result is kept in that case only.
      let scaledError: unknown;
      const result = withPow2Scale<Scalar[][] | null>(
        entryRange(nums),
        -SQUARED,
        SQUARED,
        (e) => {
          if (e === 0) return _invPlainNumbers(nums, rows);
          try {
            const scaled = nums.map((row) => row.map((v) => ldexp(v, e)));
            const inverse = _invPlainNumbers(scaled, rows);
            return inverse.map((row) => row.map((v) => ldexp(v, e)));
          } catch (err) {
            scaledError = err;
            return null;
          }
        },
        false,
        (_unscaled, scaled) =>
          scaled === null || !scaled.every((row) => row.every((v) => Number.isFinite(v)))
      );
      // A null result means no unscaled result was accepted: the scaled error is the error.
      if (result === null) throw scaledError;
      return result;
    }

    /**
     * Calculate the inverse of a square matrix
     * @param mat     A square matrix
     * @param rows    Number of rows
     * @param cols    Number of columns, must equal rows
     * @return inv    Inverse matrix
     * @private
     */
    function _inv(mat: Scalar[][], rows: number, cols: number): Scalar[][] {
      let r: number, s: number, f: Scalar, value: Scalar, temp: Scalar[];

      if (rows === 1) {
        // this is a 1 x 1 matrix
        value = mat[0][0];
        if (isExactZero(value)) {
          throw failure();
        }
        return [[divideScalar(1, value)]];
      } else if (rows === 2) {
        // this is a 2 x 2 matrix
        const d = det(mat);
        if (isExactZero(d)) {
          throw failure();
        }
        return [
          [divideScalar(mat[1][1], d), divideScalar(unaryMinus(mat[0][1]), d)],
          [divideScalar(unaryMinus(mat[1][0]), d), divideScalar(mat[0][0], d)],
        ];
      } else {
        // this is a matrix of 3 x 3 or larger
        // calculate inverse using gauss-jordan elimination
        //      https://en.wikipedia.org/wiki/Gaussian_elimination
        //      http://mathworld.wolfram.com/MatrixInverse.html
        //      http://math.uww.edu/~mcfarlat/inverse.htm

        // make a copy of the matrix (only the arrays, not of the elements)
        const A = mat.concat();
        for (r = 0; r < rows; r++) {
          A[r] = A[r].concat();
        }

        // create an identity matrix which in the end will contain the
        // matrix inverse
        const B = identity(rows).valueOf() as Scalar[][];

        // loop over all columns, and perform row reductions
        for (let c = 0; c < cols; c++) {
          // Pivoting: Swap row c with row r, where row r contains the largest element A[r][c]
          let ABig = abs(A[c][c]);
          let rBig = c;
          r = c + 1;
          while (r < rows) {
            if (abs(A[r][c]) > ABig) {
              ABig = abs(A[r][c]);
              rBig = r;
            }
            r++;
          }
          if (isExactZero(ABig)) {
            throw failure();
          }
          r = rBig;
          if (r !== c) {
            temp = A[c];
            A[c] = A[r];
            A[r] = temp;
            temp = B[c];
            B[c] = B[r];
            B[r] = temp;
          }

          // eliminate non-zero values on the other rows at column c
          const Ac = A[c];
          const Bc = B[c];
          for (r = 0; r < rows; r++) {
            const Ar = A[r];
            const Br = B[r];
            if (r !== c) {
              // eliminate value at column c and row r
              if (Ar[c] !== 0) {
                f = divideScalar(unaryMinus(Ar[c]), Ac[c]);

                // add (f * row c) to row r to eliminate the value
                // at column c
                for (s = c; s < cols; s++) {
                  Ar[s] = addScalar(Ar[s], multiply(f, Ac[s]));
                }
                for (s = 0; s < cols; s++) {
                  Br[s] = addScalar(Br[s], multiply(f, Bc[s]));
                }
              }
            } else {
              // normalize value at Acc to 1,
              // divide each value on row r with the value at Acc
              f = Ac[c];
              for (s = c; s < cols; s++) {
                Ar[s] = divideScalar(Ar[s], f);
              }
              for (s = 0; s < cols; s++) {
                Br[s] = divideScalar(Br[s], f);
              }
            }
          }
        }
        return B;
      }
    }
  };

export const createInv = /* #__PURE__ */ factory(name, dependencies, buildInv('native'));
/** Build the compatibility solver with caller-supplied dependencies and plain numerical errors. */
export const createInvForCompat = /* #__PURE__ */ factory(name, dependencies, buildInv('compat'));
