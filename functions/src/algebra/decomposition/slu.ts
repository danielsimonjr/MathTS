import { NumericError } from '@danielsimonjr/mathts-core/internal';
import { isInteger } from '../../utils/number.js';
import { factory } from '../../utils/factory.js';
import { createCsSqr } from '../sparse/csSqr.js';
import { createCsLu } from '../sparse/csLu.js';
import type { TypedFunction } from '../../core/function/typed.js';
import { notSquareError } from '@danielsimonjr/mathts-core/internal';

// Type definitions
interface SparseMatrix {
  type: 'SparseMatrix';
  isSparseMatrix: true;
  _values?: unknown[];
  _index: number[];
  _ptr: number[];
  _size: number[];
  _datatype?: string;
  toString(): string;
}

interface SparseMatrixConstructor {
  new (data: {
    values?: unknown[];
    index: number[];
    ptr: number[];
    size: number[];
    datatype?: string;
  }): SparseMatrix;
}

interface SymbolicAnalysis {
  q: number[] | null;
  lnz: number;
  unz: number;
  parent: number[];
  cp: number[];
  leftmost: number[];
  m2: number;
  pinv: number[];
}

interface LUDecomposition {
  L: SparseMatrix;
  U: SparseMatrix;
  pinv: number[];
}

interface SLUResult {
  L: SparseMatrix;
  U: SparseMatrix;
  p: number[];
  q: number[] | null;
  toString(): string;
}

interface CsSqrFunction {
  (order: number, A: SparseMatrix, qr: boolean): SymbolicAnalysis;
}

interface CsLuFunction {
  (A: SparseMatrix, S: SymbolicAnalysis, threshold: number): LUDecomposition | null;
}

interface Dependencies {
  typed: TypedFunction;
  abs: TypedFunction;
  add: TypedFunction;
  multiply: TypedFunction;
  transpose: TypedFunction;
  divideScalar: TypedFunction;
  subtract: TypedFunction;
  larger: TypedFunction;
  largerEq: TypedFunction;
  SparseMatrix: SparseMatrixConstructor;
}

const name = 'slu';
const dependencies = [
  'typed',
  'abs',
  'add',
  'multiply',
  'transpose',
  'divideScalar',
  'subtract',
  'larger',
  'largerEq',
  'SparseMatrix',
];

export const createSlu = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    abs,
    add,
    multiply,
    transpose,
    divideScalar,
    subtract,
    larger,
    largerEq,
    SparseMatrix,
  }: Dependencies) => {
    const csSqr = createCsSqr({ add, multiply, transpose }) as CsSqrFunction;
    const csLu = createCsLu({
      abs,
      divideScalar,
      multiply,
      subtract,
      larger,
      largerEq,
      SparseMatrix,
      // The CSparse port returns LuResult (L/U as internal SparseMatrixData),
      // which is the same runtime data the SparseMatrix-typed CsLuFunction
      // expects; the two declared shapes don't structurally overlap, so cast
      // through unknown.
    }) as unknown as CsLuFunction;

    /**
     * Calculate the Sparse Matrix LU decomposition with full pivoting. Sparse Matrix `A` is decomposed in two matrices (`L`, `U`) and two permutation vectors (`pinv`, `q`) where
     *
     * `P * A * Q = L * U`
     *
     * Syntax:
     *
     *    math.slu(A, order, threshold)
     *
     * Examples:
     *
     *    const A = math.sparse([[4,3], [6, 3]])
     *    math.slu(A, 1, 0.001)
     *    // returns:
     *    // {
     *    //   L: [[1, 0], [1.5, 1]]
     *    //   U: [[4, 3], [0, -1.5]]
     *    //   p: [0, 1]
     *    //   q: [0, 1]
     *    // }
     *
     * See also:
     *
     *    lup, lsolve, usolve, lusolve
     *
     * @param {SparseMatrix} A              A square two dimensional sparse matrix for which to get the LU decomposition.
     *                                       A non-square matrix throws a RangeError; use lup for a rectangular matrix.
     * @param {Number}       order          The Symbolic Ordering and Analysis order:
     *                                       0 - Natural ordering, no permutation vector q is returned
     *                                       1 - Matrix must be square, symbolic ordering and analisis is performed on M = A + A'
     *                                       2 - Symbolic ordering and analisis is performed on M = A' * A. Dense columns from A' are dropped, A recreated from A'.
     *                                           This is appropriatefor LU factorization of unsymmetric matrices.
     *                                       3 - Symbolic ordering and analisis is performed on M = A' * A. This is best used for LU factorization is matrix M has no dense rows.
     *                                           A dense row is a row with more than 10*sqr(columns) entries.
     * @param {Number}       threshold       Partial pivoting threshold (1 for partial pivoting)
     *
     * @throws {RangeError} When A is not square.
     * @throws {Error} When A is singular (no pivot found).
     * @return {Object} The lower triangular matrix, the upper triangular matrix and the permutation vectors.
     */
    return typed(name, {
      'SparseMatrix, number, number': function (
        a: SparseMatrix,
        order: number,
        threshold: number
      ): SLUResult {
        // verify order
        if (!isInteger(order) || order < 0 || order > 3) {
          throw new Error(
            'Symbolic Ordering and Analysis order must be an integer number in the interval [0, 3]'
          );
        }
        // verify threshold
        if (threshold < 0 || threshold > 1) {
          throw new Error('Partial pivoting threshold must be a number from 0 to 1');
        }

        // An empty matrix has nothing to eliminate, and the symbolic analysis cannot transpose
        // it. Return the empty factorization that lup returns: L is m x k and U is k x n
        // (k = min(m, n)), p is the identity on the m rows, q is the identity on the n columns
        // (null for order 0).
        const [rows, cols] = a._size;
        if (rows === 0 || cols === 0) {
          const k = Math.min(rows, cols);
          return result(
            emptySparse(rows, k),
            emptySparse(k, cols),
            identityPermutation(rows),
            order === 0 ? null : identityPermutation(cols)
          );
        }

        // The CSparse LU is square-only. A rectangular input gets a RangeError, not an
        // internal TypeError. lup factorizes a rectangular matrix.
        if (rows !== cols) {
          throw notSquareError(
            'Matrix must be square (size: [' +
              rows +
              ', ' +
              cols +
              ']); use lup for a rectangular matrix'
          );
        }

        // perform symbolic ordering and analysis
        const s = csSqr(order, a, false);

        // perform lu decomposition
        const f = csLu(a, s, threshold);

        // csLu returns null when a column has no usable pivot: the matrix is singular.
        if (!f) {
          throw new NumericError({
            reason: 'singular',
            fn: 'slu',
            message: 'Linear system cannot be solved since matrix is singular',
          });
        }

        return result(f.L, f.U, f.pinv, s.q);
      },
    });

    function emptySparse(rows: number, cols: number): SparseMatrix {
      return new SparseMatrix({
        values: [],
        index: [],
        ptr: new Array<number>(cols + 1).fill(0),
        size: [rows, cols],
      });
    }

    function identityPermutation(n: number): number[] {
      return Array.from({ length: n }, (_, i) => i);
    }

    function result(L: SparseMatrix, U: SparseMatrix, p: number[], q: number[] | null): SLUResult {
      return {
        L,
        U,
        p,
        q,
        toString: function (): string {
          return (
            'L: ' +
            this.L.toString() +
            '\nU: ' +
            this.U.toString() +
            '\np: ' +
            this.p.toString() +
            (this.q ? '\nq: ' + this.q.toString() : '') +
            '\n'
          );
        },
      };
    }
  }
);
