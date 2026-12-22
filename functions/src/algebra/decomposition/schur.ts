import { isPlainNumberMatrix } from '../../shared/is.js';
import { decimalSchur } from './decimal-schur.js';
import { Complex, type BigNumber } from '@danielsimonjr/mathts-core';
import { factory, notSquareError } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { matrixSchur, DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';

// Type definitions
type NestedArray<T = unknown> = T | NestedArray<T>[];
type MatrixData = NestedArray;

interface Matrix {
  type: string;
  storage(): string;
  size(): number[];
  toArray(): MatrixData;
  valueOf(): MatrixData;
  toString(): string;
  _data?: MatrixData;
}

interface MatrixConstructor {
  (data: unknown[] | unknown[][], storage?: 'dense' | 'sparse'): Matrix;
}

interface SchurResult {
  U: Matrix;
  T: Matrix;
  toString(): string;
}

interface SchurArrayResult {
  U: unknown[][];
  T: unknown[][];
}

interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  qr: (data: BigNumber[][]) => { Q: BigNumber[][] };
  multiply: (a: BigNumber[][], b: BigNumber[][]) => BigNumber[][];
}

const name = 'schur';
const dependencies = ['typed', 'matrix', 'qr', 'multiply'];

function makeSchurFactory(forCompat: boolean) {
  return factory(name, dependencies, ({ typed, matrix, qr, multiply }: Dependencies) => {
    /**
     *
     * Performs a real Schur decomposition of the real matrix A = UTU' where U is orthogonal
     * and T is upper quasi-triangular.
     * https://en.wikipedia.org/wiki/Schur_decomposition
     *
     * Number inputs use the maintained, oracle-pinned real-Schur primitive
     * `matrixSchur` in `@danielsimonjr/mathts-matrix` (Francis QR with double
     * shifts + real-2×2 standardization). This is the `native-accel` pattern
     * already used for `eigs`/`det`/`inv`. BigNumber, Fraction and bigint inputs use
     * native decimal QR and return BigNumber factors. The previous in-package
     * unshifted-QR-iteration fallback was broken — its convergence check
     * `norm(subtract(A, A0))` routed through the L2 matrix norm's
     * `eigs(...).values.toArray()`, which crashed because the factory
     * `subtract`/`multiply` don't round-trip bridge matrices as `Matrix`es.
     *
     * Syntax:
     *
     *     math.schur(A)
     *
     * Examples:
     *
     *     const A = [[1, 0], [-4, 3]]
     *     math.schur(A) // returns {U, T} with A = U·T·U' and eigenvalues on diag(T)
     *
     * See also:
     *
     *     sylvester, lyap, qr
     *
     * @param {Array | Matrix} A  Real square matrix A
     * @return {{U: Array | Matrix, T: Array | Matrix}} Object containing both matrix U and T of the Schur Decomposition A=UTU'
     */
    const arraySchurSig = function (X: unknown[][]): SchurArrayResult {
      const r = _schur(X);
      return {
        U: r.U.valueOf() as unknown[][],
        T: r.T.valueOf() as unknown[][],
      };
    };
    const matrixSchurSig = function (X: Matrix): SchurResult {
      return _schur(X.valueOf() as unknown[][]);
    };
    return typed(
      name,
      forCompat
        ? {
            Array: arraySchurSig,
            Matrix: matrixSchurSig,
          }
        : {
            Array: arraySchurSig,
            Matrix: matrixSchurSig,
            'Array, string': function (X: unknown[][], mode: string): SchurArrayResult {
              if (mode === 'real') {
                const r = _schur(X);
                return {
                  U: r.U.valueOf() as unknown[][],
                  T: r.T.valueOf() as unknown[][],
                };
              }
              if (mode === 'complex') {
                const r = _schurComplex(X);
                return {
                  U: r.U.valueOf() as unknown[][],
                  T: r.T.valueOf() as unknown[][],
                };
              }
              throw new TypeError(`schur: mode must be 'real' or 'complex' (got "${mode}")`);
            },
            'Matrix, string': function (X: Matrix, mode: string): SchurResult {
              if (mode === 'real') return _schur(X.valueOf() as unknown[][]);
              if (mode === 'complex') return _schurComplex(X.valueOf() as unknown[][]);
              throw new TypeError(`schur: mode must be 'real' or 'complex' (got "${mode}")`);
            },
          }
    );

    /**
     * Compute the complex Schur decomposition of a real square matrix:
     * `A = U * T * U^H` with unitary `U` and upper-triangular `T` holding `Complex` entries.
     */
    function _schurComplex(data: unknown[][]): SchurResult {
      const n = data.length;
      if (n === 0 || data.some((row) => !Array.isArray(row) || row.length !== n)) {
        throw notSquareError('schur: matrix must be square (complex Schur decomposition)');
      }
      if (!isPlainNumberMatrix(data)) {
        throw new TypeError("schur: 'complex' mode requires a real numeric matrix");
      }
      const { Q, QIm, T, TIm } = matrixSchur(
        NativeDenseMatrix.fromArray(data as number[][]),
        'complex'
      );
      const qRe = Q.toArray();
      const qIm = QIm.toArray();
      const tRe = T.toArray();
      const tIm = TIm.toArray();
      const uData = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => new Complex(qRe[i][j], qIm[i][j]))
      );
      const tData = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => new Complex(tRe[i][j], tIm[i][j]))
      );
      const U = matrix(uData);
      const Tmatrix = matrix(tData);
      return {
        U,
        T: Tmatrix,
        toString: function () {
          return 'U: ' + this.U.toString() + '\nT: ' + this.T.toString();
        },
      };
    }

    /**
     * Compute the real Schur decomposition of a real square matrix given as a
     * plain 2-D array. Returns U and T wrapped in the factory `matrix` type.
     */
    function _schur(data: unknown[][]): SchurResult {
      const n = data.length;
      if (n === 0 || data.some((row) => !Array.isArray(row) || row.length !== n)) {
        throw notSquareError('schur: matrix must be square (real Schur decomposition)');
      }

      let U: Matrix, Tmatrix: Matrix;
      if (isPlainNumberMatrix(data)) {
        const { Q, T } = matrixSchur(NativeDenseMatrix.fromArray(data as number[][]));
        U = matrix(Q.toArray());
        Tmatrix = matrix(T.toArray());
      } else {
        const factors = decimalSchur(data, (x) => qr(x).Q, multiply);
        U = matrix(factors.U);
        Tmatrix = matrix(factors.T);
      }

      return {
        U,
        T: Tmatrix,
        toString: function () {
          return 'U: ' + this.U.toString() + '\nT: ' + this.T.toString();
        },
      };
    }
  });
}

/** Native Schur decomposition factory including real/complex mode overloads. */
export const createSchur = /* #__PURE__ */ makeSchurFactory(false);

/** Compat-facing Schur decomposition factory matching mathjs 15.3.0 signatures. */
export const createSchurForCompat = /* #__PURE__ */ makeSchurFactory(true);
