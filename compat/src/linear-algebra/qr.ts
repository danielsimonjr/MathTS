/**
 * mathjs 15.3.0 `qr` (`function/algebra/decomposition/qr.js`), ported statement for
 * statement: Householder reflections with the mathjs sign convention (`-sign(pivot)`), the
 * lower triangle of R zeroed afterwards, and no sparse implementation.
 *
 * Differs by design from native `@danielsimonjr/mathts-functions` (#2669, measured
 * 2026-12-11, 37 of 96 calls): native `qr` accepts SparseMatrix, empty and Fraction input
 * that mathjs rejects and drops a -0 imaginary part. Pinned by
 * `tests/linear-algebra/solvers-and-products/lup-qr-oracle-2669.test.ts`.
 */
import {
  factory,
  type LinalgFactory,
  type Binary,
  type Dense,
  type Fn,
  type MatrixFn,
  type Scalar,
  type Test,
  type Typed,
  type Unary,
} from './types.js';

interface Dependencies {
  typed: Typed;
  matrix: MatrixFn;
  zeros: Fn;
  identity: Fn;
  isZero: Test;
  sign: Unary;
  sqrt: Unary;
  conj: Unary;
  unaryMinus: Unary;
  addScalar: Binary;
  divideScalar: Binary;
  multiplyScalar: Binary;
  subtractScalar: Binary;
  complex: Fn;
}

interface QrResult {
  Q: Dense;
  R: Dense;
  toString(): string;
}

const name = 'qr';
const dependencies = [
  'typed',
  'matrix',
  'zeros',
  'identity',
  'isZero',
  'sign',
  'sqrt',
  'conj',
  'unaryMinus',
  'addScalar',
  'divideScalar',
  'multiplyScalar',
  'subtractScalar',
  'complex',
];

export const createQr: LinalgFactory = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    matrix,
    zeros,
    identity,
    isZero,
    sign,
    sqrt,
    conj,
    unaryMinus,
    addScalar,
    divideScalar,
    multiplyScalar,
    subtractScalar,
    complex,
  }: Dependencies) => {
    function denseQRimpl(m: Dense): QrResult {
      const rows = m._size[0];
      const cols = m._size[1];

      const Q = identity([rows], 'dense') as Dense;
      const Qdata = Q._data as Scalar[][];
      const R = m.clone();
      const Rdata = R._data as Scalar[][];

      let i: number, j: number, k: number;
      const w = zeros([rows], '') as Scalar[];
      for (k = 0; k < Math.min(cols, rows); ++k) {
        const pivot = Rdata[k][k];
        const sgn = unaryMinus(isZero(pivot) ? 1 : sign(pivot));
        const conjSgn = conj(sgn);
        let alphaSquared: Scalar = 0;
        for (i = k; i < rows; i++) {
          alphaSquared = addScalar(alphaSquared, multiplyScalar(Rdata[i][k], conj(Rdata[i][k])));
        }
        const alpha = multiplyScalar(sgn, sqrt(alphaSquared));
        if (!isZero(alpha)) {
          const u1 = subtractScalar(pivot, alpha);

          w[k] = 1;
          for (i = k + 1; i < rows; i++) {
            w[i] = divideScalar(Rdata[i][k], u1);
          }

          const tau = unaryMinus(conj(divideScalar(u1, alpha)));
          let s: Scalar;

          for (j = k; j < cols; j++) {
            s = 0.0;

            for (i = k; i < rows; i++) {
              s = addScalar(s, multiplyScalar(conj(w[i]), Rdata[i][j]));
            }

            s = multiplyScalar(s, tau);
            for (i = k; i < rows; i++) {
              Rdata[i][j] = multiplyScalar(
                subtractScalar(Rdata[i][j], multiplyScalar(w[i], s)),
                conjSgn
              );
            }
          }
          for (i = 0; i < rows; i++) {
            s = 0.0;

            for (j = k; j < rows; j++) {
              s = addScalar(s, multiplyScalar(Qdata[i][j], w[j]));
            }

            s = multiplyScalar(s, tau);
            for (j = k; j < rows; ++j) {
              Qdata[i][j] = divideScalar(
                subtractScalar(Qdata[i][j], multiplyScalar(s, conj(w[j]))),
                conjSgn
              );
            }
          }
        }
      }

      return {
        Q,
        R,
        toString: function (this: QrResult) {
          return 'Q: ' + this.Q.toString() + '\nR: ' + this.R.toString();
        },
      };
    }

    function denseQR(m: Dense): QrResult {
      const ret = denseQRimpl(m);
      const Rdata = ret.R._data as Scalar[][];
      if (m._data.length > 0) {
        // mathjs reads `Rdata[0][0].type`: a matrix with no first entry throws a TypeError.
        const zero = (Rdata[0][0] as { type?: unknown }).type === 'Complex' ? complex(0) : 0;
        for (let i = 0; i < Rdata.length; ++i) {
          for (let j = 0; j < i && j < (Rdata[0] || []).length; ++j) {
            Rdata[i][j] = zero;
          }
        }
      }
      return ret;
    }

    function sparseQR(_m: unknown): never {
      throw new Error('qr not implemented for sparse matrices yet');
    }

    return Object.assign(
      typed(name, {
        DenseMatrix: function (m: Dense) {
          return denseQR(m);
        },
        SparseMatrix: function (m: unknown) {
          return sparseQR(m);
        },
        Array: function (a: unknown[]) {
          const m = matrix(a) as Dense;
          const r = denseQR(m);
          return { Q: r.Q.valueOf(), R: r.R.valueOf() };
        },
      }),
      { _denseQRimpl: denseQRimpl }
    );
  }
);
