/**
 * mathjs 15.3.0 `det` and `inv` (`function/matrix/det.js`, `function/matrix/inv.js`), ported
 * statement for statement.
 *
 * `det` is the fraction-free Bareiss elimination of mathjs: it pivots only on an exact zero,
 * so an integer, Fraction or BigNumber matrix keeps an exact determinant. `inv` is the
 * Gauss-Jordan elimination of mathjs with its JavaScript `>` pivot comparison and its
 * `=== 0` singularity tests, so a singular BigNumber or Fraction matrix divides by zero
 * instead of throwing, exactly as in mathjs.
 */
import {
  arraySize,
  clone,
  formatGeneric as format,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import { jsGreater } from './js-operators.js';
import {
  factory,
  type LinalgFactory,
  isMatrixValue,
  type Binary,
  type Dense,
  type Fn,
  type MatrixFn,
  type Scalar,
  type Sparse,
  type Test,
  type Typed,
  type Unary,
} from './types.js';

interface DetDependencies {
  typed: Typed;
  matrix: MatrixFn;
  subtractScalar: Binary;
  multiply: Binary;
  divideScalar: Binary;
  isZero: Test;
  unaryMinus: Unary;
}

export const createDet: LinalgFactory = /* #__PURE__ */ factory(
  'det',
  ['typed', 'matrix', 'subtractScalar', 'multiply', 'divideScalar', 'isZero', 'unaryMinus'],
  ({
    typed,
    matrix,
    subtractScalar,
    multiply,
    divideScalar,
    isZero,
    unaryMinus,
  }: DetDependencies) => {
    // The parameter has the name of the mathjs source: an engine that names the expression in
    // a TypeError (JavaScriptCore) gives the text of mathjs for an empty sparse matrix.
    function det(matrix: Scalar[][], rows: number): Scalar {
      if (rows === 1) {
        return clone(matrix[0][0]);
      } else if (rows === 2) {
        return subtractScalar(
          multiply(matrix[0][0], matrix[1][1]),
          multiply(matrix[1][0], matrix[0][1])
        );
      } else {
        let negated = false;
        const rowIndices = new Array<number>(rows).fill(0).map((_, i) => i);
        for (let k = 0; k < rows; k++) {
          let k_ = rowIndices[k];
          if (isZero(matrix[k_][k])) {
            let _k: number;
            for (_k = k + 1; _k < rows; _k++) {
              if (!isZero(matrix[rowIndices[_k]][k])) {
                k_ = rowIndices[_k];
                rowIndices[_k] = rowIndices[k];
                rowIndices[k] = k_;
                negated = !negated;
                break;
              }
            }
            if (_k === rows) return matrix[k_][k];
          }
          const piv = matrix[k_][k];
          const piv_ = k === 0 ? 1 : matrix[rowIndices[k - 1]][k - 1];
          for (let i = k + 1; i < rows; i++) {
            const i_ = rowIndices[i];
            for (let j = k + 1; j < rows; j++) {
              matrix[i_][j] = divideScalar(
                subtractScalar(
                  multiply(matrix[i_][j], piv),
                  multiply(matrix[i_][k], matrix[k_][j])
                ),
                piv_
              );
            }
          }
        }
        const d = matrix[rowIndices[rows - 1]][rows - 1];
        return negated ? unaryMinus(d) : d;
      }
    }

    return typed('det', {
      any: function (x: unknown) {
        return clone(x);
      },
      'Array | Matrix': function (arg: unknown) {
        let x: unknown = arg;
        let size: number[];
        if (isMatrixValue(x)) {
          size = x.size();
        } else if (Array.isArray(x)) {
          x = matrix(x);
          size = (x as Dense).size();
        } else {
          size = [];
        }
        const m = x as Dense | Sparse;
        switch (size.length) {
          case 0:
            return clone(x);
          case 1:
            if (size[0] === 1) {
              return clone(m.valueOf()[0]);
            }
            if (size[0] === 0) {
              return 1;
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size) + ')');
            }
          case 2: {
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              return det(m.clone().valueOf() as Scalar[][], rows);
            }
            if (cols === 0) {
              return 1;
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size) + ')');
            }
          }
          default:
            throw new RangeError(
              'Matrix must be two dimensional ' + '(size: ' + format(size) + ')'
            );
        }
      },
    });
  }
);

interface InvDependencies {
  typed: Typed;
  matrix: MatrixFn;
  divideScalar: Binary;
  addScalar: Binary;
  multiply: Binary;
  unaryMinus: Unary;
  det: Fn;
  identity: Fn;
  abs: Unary;
}

export const createInv: LinalgFactory = /* #__PURE__ */ factory(
  'inv',
  [
    'typed',
    'matrix',
    'divideScalar',
    'addScalar',
    'multiply',
    'unaryMinus',
    'det',
    'identity',
    'abs',
  ],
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
  }: InvDependencies) => {
    function inv(mat: Scalar[][], rows: number, cols: number): Scalar[][] {
      let r: number, s: number, f: Scalar, value: Scalar, temp: Scalar[];
      if (rows === 1) {
        value = mat[0][0];
        if (value === 0) {
          throw Error('Cannot calculate inverse, determinant is zero');
        }
        return [[divideScalar(1, value)]];
      } else if (rows === 2) {
        const d = det(mat);
        if (d === 0) {
          throw Error('Cannot calculate inverse, determinant is zero');
        }
        return [
          [divideScalar(mat[1][1], d), divideScalar(unaryMinus(mat[0][1]), d)],
          [divideScalar(unaryMinus(mat[1][0]), d), divideScalar(mat[0][0], d)],
        ];
      } else {
        const A = mat.concat();
        for (r = 0; r < rows; r++) {
          A[r] = A[r].concat();
        }

        const B = (identity(rows) as Dense).valueOf() as Scalar[][];

        for (let c = 0; c < cols; c++) {
          let ABig = abs(A[c][c]);
          let rBig = c;
          r = c + 1;
          while (r < rows) {
            if (jsGreater(abs(A[r][c]), ABig)) {
              ABig = abs(A[r][c]);
              rBig = r;
            }
            r++;
          }
          if (ABig === 0) {
            throw Error('Cannot calculate inverse, determinant is zero');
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

          const Ac = A[c];
          const Bc = B[c];
          for (r = 0; r < rows; r++) {
            const Ar = A[r];
            const Br = B[r];
            if (r !== c) {
              if (Ar[c] !== 0) {
                f = divideScalar(unaryMinus(Ar[c]), Ac[c]);

                for (s = c; s < cols; s++) {
                  Ar[s] = addScalar(Ar[s], multiply(f, Ac[s]));
                }
                for (s = 0; s < cols; s++) {
                  Br[s] = addScalar(Br[s], multiply(f, Bc[s]));
                }
              }
            } else {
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

    return typed('inv', {
      'Array | Matrix': function (x: unknown[] | Dense | Sparse) {
        const size = isMatrixValue(x) ? x.size() : arraySize(x);
        switch (size.length) {
          case 1:
            if (size[0] === 1) {
              if (isMatrixValue(x)) {
                return matrix([divideScalar(1, x.valueOf()[0])]);
              } else {
                return [divideScalar(1, x[0])];
              }
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size) + ')');
            }
          case 2: {
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              if (isMatrixValue(x)) {
                return matrix(inv(x.valueOf() as Scalar[][], rows, cols), x.storage());
              } else {
                return inv(x as Scalar[][], rows, cols);
              }
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(size) + ')');
            }
          }
          default:
            throw new RangeError(
              'Matrix must be two dimensional ' + '(size: ' + format(size) + ')'
            );
        }
      },
      any: function (x: unknown) {
        return divideScalar(1, x);
      },
    });
  }
);
