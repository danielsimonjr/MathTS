/**
 * mathjs 15.3.0 `schur`, `sylvester` and `lyap` (`function/algebra/decomposition/schur.js`,
 * `function/algebra/{sylvester,lyap}.js`), ported statement for statement.
 *
 * `schur` of mathjs is the unshifted QR iteration, stopped when the 2-norm of the step
 * falls below 1e-4 or after 102 steps; `sylvester` solves column by column on the
 * two Schur forms with `lusolve`. The digits follow from that iteration, so the port keeps it.
 */
import { jsGreater } from './js-operators.js';
import {
  factory,
  type LinalgFactory,
  type Binary,
  type Dense,
  type Fn,
  type MatrixFn,
  type Sparse,
  type Typed,
  type Unary,
} from './types.js';

type M = Dense | Sparse;

interface SchurDependencies {
  typed: Typed;
  matrix: MatrixFn;
  identity: Fn;
  multiply: Binary;
  qr: Fn;
  norm: Fn;
  subtract: Binary;
}

interface SchurResult {
  U: unknown;
  T: unknown;
}

export const createSchur: LinalgFactory = /* #__PURE__ */ factory(
  'schur',
  ['typed', 'matrix', 'identity', 'multiply', 'qr', 'norm', 'subtract'],
  ({ typed, matrix, identity, multiply, qr, norm, subtract }: SchurDependencies) => {
    function schur(X: M): SchurResult {
      const n = X.size()[0];
      let A: unknown = X;
      let U = identity(n);
      let k = 0;
      let A0: unknown;
      do {
        A0 = A;
        const QR = qr(A) as { Q: unknown; R: unknown };
        const Q = QR.Q;
        const R = QR.R;
        A = multiply(R, Q);
        U = multiply(U, Q);
        if (k++ > 100) {
          break;
        }
      } while (jsGreater(norm(subtract(A, A0)), 1e-4));
      return { U, T: A };
    }

    return typed('schur', {
      Array: function (X: unknown[]) {
        const r = schur(matrix(X));
        return {
          U: (r.U as M).valueOf(),
          T: (r.T as M).valueOf(),
        };
      },

      Matrix: function (X: M) {
        return schur(X);
      },
    });
  }
);

interface SylvesterDependencies {
  typed: Typed;
  schur: Fn;
  matrixFromColumns: Fn;
  matrix: MatrixFn;
  multiply: Binary;
  range: Fn;
  concat: Fn;
  transpose: Unary;
  index: Fn;
  subset: Fn;
  add: Binary;
  subtract: Binary;
  identity: Fn;
  lusolve: Fn;
  abs: Unary;
}

export const createSylvester: LinalgFactory = /* #__PURE__ */ factory(
  'sylvester',
  [
    'typed',
    'schur',
    'matrixFromColumns',
    'matrix',
    'multiply',
    'range',
    'concat',
    'transpose',
    'index',
    'subset',
    'add',
    'subtract',
    'identity',
    'lusolve',
    'abs',
  ],
  ({
    typed,
    schur,
    matrixFromColumns,
    matrix,
    multiply,
    range,
    concat,
    transpose,
    index,
    subset,
    add,
    subtract,
    identity,
    lusolve,
    abs,
  }: SylvesterDependencies) => {
    function sylvester(A: M, B: M, C: M): M {
      const n = B.size()[0];
      const m = A.size()[0];

      const sA = schur(A) as SchurResult;
      const F = sA.T;
      const U = sA.U;
      const sB = schur(multiply(-1, B)) as SchurResult;
      const G = sB.T;
      const V = sB.U;
      const D = multiply(multiply(transpose(U), C), V);
      const all = range(0, m);

      const y: unknown[] = [];

      const hc = (a: unknown, b: unknown): unknown => concat(a, b, 1);
      const vc = (a: unknown, b: unknown): unknown => concat(a, b, 0);

      for (let k = 0; k < n; k++) {
        if (k < n - 1 && jsGreater(abs(subset(G, index(k + 1, k))), 1e-5)) {
          let RHS = vc(subset(D, index(all, [k])), subset(D, index(all, [k + 1])));
          for (let j = 0; j < k; j++) {
            RHS = add(
              RHS,
              vc(multiply(y[j], subset(G, index(j, k))), multiply(y[j], subset(G, index(j, k + 1))))
            );
          }
          const gkk = multiply(identity(m), multiply(-1, subset(G, index(k, k))));
          const gmk = multiply(identity(m), multiply(-1, subset(G, index(k + 1, k))));
          const gkm = multiply(identity(m), multiply(-1, subset(G, index(k, k + 1))));
          const gmm = multiply(identity(m), multiply(-1, subset(G, index(k + 1, k + 1))));
          const LHS = vc(hc(add(F, gkk), gmk), hc(gkm, add(F, gmm)));
          const yAux = lusolve(LHS, RHS) as M;
          y[k] = yAux.subset(index(range(0, m), [0]));
          y[k + 1] = yAux.subset(index(range(m, 2 * m), [0]));
          k++;
        } else {
          let RHS = subset(D, index(all, [k]));
          for (let j = 0; j < k; j++) {
            RHS = add(RHS, multiply(y[j], subset(G, index(j, k))));
          }
          const gkk = subset(G, index(k, k));
          const LHS = subtract(F, multiply(gkk, identity(m)));

          y[k] = lusolve(LHS, RHS);
        }
      }
      const Y = matrix(matrixFromColumns(...y));
      const X = multiply(U, multiply(Y, transpose(V)));
      return X as M;
    }

    return typed('sylvester', {
      'Matrix, Matrix, Matrix': sylvester,

      'Array, Matrix, Matrix': function (A: unknown[], B: M, C: M) {
        return sylvester(matrix(A), B, C);
      },

      'Array, Array, Matrix': function (A: unknown[], B: unknown[], C: M) {
        return sylvester(matrix(A), matrix(B), C);
      },

      'Array, Matrix, Array': function (A: unknown[], B: M, C: unknown[]) {
        return sylvester(matrix(A), B, matrix(C));
      },

      'Matrix, Array, Matrix': function (A: M, B: unknown[], C: M) {
        return sylvester(A, matrix(B), C);
      },

      'Matrix, Array, Array': function (A: M, B: unknown[], C: unknown[]) {
        return sylvester(A, matrix(B), matrix(C));
      },

      'Matrix, Matrix, Array': function (A: M, B: M, C: unknown[]) {
        return sylvester(A, B, matrix(C));
      },

      'Array, Array, Array': function (A: unknown[], B: unknown[], C: unknown[]) {
        return sylvester(matrix(A), matrix(B), matrix(C)).toArray();
      },
    });
  }
);

interface LyapDependencies {
  typed: Typed;
  matrix: MatrixFn;
  sylvester: Fn;
  multiply: Binary;
  transpose: Unary;
}

export const createLyap: LinalgFactory = /* #__PURE__ */ factory(
  'lyap',
  ['typed', 'matrix', 'sylvester', 'multiply', 'transpose'],
  ({ typed, matrix, sylvester, multiply, transpose }: LyapDependencies) => {
    return typed('lyap', {
      'Matrix, Matrix': function (A: M, Q: M) {
        return sylvester(A, transpose(A), multiply(-1, Q));
      },
      'Array, Matrix': function (A: unknown[], Q: M) {
        return sylvester(matrix(A), transpose(matrix(A)), multiply(-1, Q));
      },
      'Matrix, Array': function (A: M, Q: unknown[]) {
        return sylvester(A, transpose(matrix(A)), matrix(multiply(-1, Q)));
      },
      'Array, Array': function (A: unknown[], Q: unknown[]) {
        return (sylvester(matrix(A), transpose(matrix(A)), matrix(multiply(-1, Q))) as M).toArray();
      },
    });
  }
);
