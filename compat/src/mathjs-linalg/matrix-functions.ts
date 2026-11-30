/**
 * mathjs 15.3.0 `expm`, `sqrtm`, `pinv` and `norm` (`function/matrix/{expm,sqrtm,pinv}.js`,
 * `function/arithmetic/norm.js`), ported statement for statement.
 *
 * Where the mathjs source applies a JavaScript operator to a value of any type (`rowSum +=
 * abs(...)`, `error > tolerance`, `c[j] || 0`), the port applies the same operator, because
 * the result on a BigNumber or a Fraction (a string concatenation, a `valueOf` comparison) is
 * part of what mathjs returns or throws.
 */
import {
  arraySize,
  clone,
  formatGeneric as format,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import { jsAdd, jsGreater } from './js-operators.js';
import {
  factory,
  type LinalgFactory,
  isMatrixValue,
  isSparse,
  type Binary,
  type Dense,
  type Fn,
  type MatrixFn,
  type Relation,
  type Scalar,
  type Sparse,
  type Test,
  type Typed,
  type Unary,
} from './types.js';

// ---------------------------------------------------------------------------------------
// expm
// ---------------------------------------------------------------------------------------

interface ExpmDependencies {
  typed: Typed;
  abs: Unary;
  add: Binary;
  identity: Fn;
  inv: Fn;
  multiply: Binary;
  matrix: MatrixFn;
}

export const createExpm: LinalgFactory = /* #__PURE__ */ factory(
  'expm',
  ['typed', 'abs', 'add', 'identity', 'inv', 'multiply', 'matrix'],
  ({ typed, abs, add, identity, inv, multiply, matrix }: ExpmDependencies) => {
    function infinityNorm(A: Dense | Sparse): number {
      const n = A.size()[0];
      let infNorm = 0;
      for (let i = 0; i < n; i++) {
        let rowSum: unknown = 0;
        for (let j = 0; j < n; j++) {
          rowSum = jsAdd(rowSum, abs(A.get([i, j])));
        }
        infNorm = Math.max(rowSum as number, infNorm);
      }
      return infNorm;
    }

    function errorEstimate(infNorm: number, q: number, j: number): number {
      let qfac = 1;
      for (let i = 2; i <= q; i++) {
        qfac *= i;
      }
      let twoqfac = qfac;
      for (let i = q + 1; i <= 2 * q; i++) {
        twoqfac *= i;
      }
      const twoqp1fac = twoqfac * (2 * q + 1);
      return (
        (8.0 * Math.pow(infNorm / Math.pow(2, j), 2 * q) * qfac * qfac) / (twoqfac * twoqp1fac)
      );
    }

    function findParams(infNorm: number, eps: number): { q: number; j: number } {
      const maxSearchSize = 30;
      for (let k = 0; k < maxSearchSize; k++) {
        for (let q = 0; q <= k; q++) {
          const j = k - q;
          if (errorEstimate(infNorm, q, j) < eps) {
            return { q, j };
          }
        }
      }
      throw new Error(
        'Could not find acceptable parameters to compute the matrix exponential (try increasing maxSearchSize in expm.js)'
      );
    }

    return typed('expm', {
      Matrix: function (A: Dense | Sparse) {
        const size = A.size();
        if (size.length !== 2 || size[0] !== size[1]) {
          throw notSquareError('Matrix must be square ' + '(size: ' + format(size) + ')');
        }
        const n = size[0];
        const eps = 1e-15;
        const infNorm = infinityNorm(A);
        const params = findParams(infNorm, eps);
        const q = params.q;
        const j = params.j;
        const Apos = multiply(A, Math.pow(2, -j));
        let N = identity(n);
        let D = identity(n);
        let factor = 1;
        let AposToI = Apos;
        let alternate = -1;
        for (let i = 1; i <= q; i++) {
          if (i > 1) {
            AposToI = multiply(AposToI, Apos);
            alternate = -alternate;
          }
          factor = (factor * (q - i + 1)) / ((2 * q - i + 1) * i);
          N = add(N, multiply(factor, AposToI));
          D = add(D, multiply(factor * alternate, AposToI));
        }
        let R = multiply(inv(D), N);
        for (let i = 0; i < j; i++) {
          R = multiply(R, R);
        }
        // `A.createSparseMatrix(R)` of mathjs: a SparseMatrix built from the dense result.
        return isSparse(A) ? matrix(R, 'sparse') : R;
      },
    });
  }
);

// ---------------------------------------------------------------------------------------
// sqrtm
// ---------------------------------------------------------------------------------------

interface SqrtmDependencies {
  typed: Typed;
  abs: Unary;
  add: Binary;
  multiply: Binary;
  sqrt: Unary;
  subtract: Binary;
  inv: Fn;
  size: Fn;
  max: Fn;
  identity: Fn;
}

export const createSqrtm: LinalgFactory = /* #__PURE__ */ factory(
  'sqrtm',
  ['typed', 'abs', 'add', 'multiply', 'sqrt', 'subtract', 'inv', 'size', 'max', 'identity'],
  ({ typed, abs, add, multiply, sqrt, subtract, inv, size, max, identity }: SqrtmDependencies) => {
    const maxIterations = 1e3;
    const tolerance = 1e-6;

    function denmanBeavers(A: unknown): unknown {
      let error: unknown;
      let iterations = 0;
      let Y = A;
      let Z = identity(size(A));
      do {
        const Yk = Y;
        Y = multiply(0.5, add(Yk, inv(Z)));
        Z = multiply(0.5, add(Z, inv(Yk)));
        error = max(abs(subtract(Y, Yk)));
        if (jsGreater(error, tolerance) && ++iterations > maxIterations) {
          throw new Error('computing square root of matrix: iterative method could not converge');
        }
      } while (jsGreater(error, tolerance));
      return Y;
    }

    return typed('sqrtm', {
      'Array | Matrix': function (A: unknown[] | Dense | Sparse) {
        const sizeA = isMatrixValue(A) ? A.size() : arraySize(A);
        switch (sizeA.length) {
          case 1:
            if (sizeA[0] === 1) {
              // `map(A, sqrt)` of mathjs: the square root of the one entry.
              return isMatrixValue(A)
                ? A.map((value) => sqrt(value))
                : A.map((value) => sqrt(value));
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(sizeA) + ')');
            }
          case 2: {
            const rows = sizeA[0];
            const cols = sizeA[1];
            if (rows === cols) {
              return denmanBeavers(A);
            } else {
              throw notSquareError('Matrix must be square ' + '(size: ' + format(sizeA) + ')');
            }
          }
          default:
            throw new RangeError(
              'Matrix must be at most two dimensional ' + '(size: ' + format(sizeA) + ')'
            );
        }
      },
    });
  }
);

// ---------------------------------------------------------------------------------------
// pinv
// ---------------------------------------------------------------------------------------

interface PinvDependencies {
  typed: Typed;
  matrix: MatrixFn;
  inv: Fn;
  deepEqual: Relation;
  equal: Relation;
  dotDivide: Binary;
  dot: Binary;
  ctranspose: Unary;
  divideScalar: Binary;
  multiply: Binary;
  add: Binary;
  Complex: new (re: number, im: number) => Scalar;
}

export const createPinv: LinalgFactory = /* #__PURE__ */ factory(
  'pinv',
  [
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
  ],
  ({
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
  }: PinvDependencies) => {
    function isZero(x: Scalar): boolean {
      return equal(add(x, new Complex(1, 1)), add(0, new Complex(1, 1)));
    }

    function isZeros(arr: unknown): boolean {
      return deepEqual(add(arr, new Complex(1, 1)), add(multiply(arr, 0), new Complex(1, 1)));
    }

    function rref(mat: Scalar[][], rows: number, cols: number): Scalar[][] {
      const M = clone(mat);
      let lead = 0;
      for (let r = 0; r < rows; r++) {
        if (cols <= lead) {
          return M;
        }
        let i = r;
        while (isZero(M[i][lead])) {
          i++;
          if (rows === i) {
            i = r;
            lead++;
            if (cols === lead) {
              return M;
            }
          }
        }
        [M[i], M[r]] = [M[r], M[i]];
        let val = M[r][lead];
        for (let j = 0; j < cols; j++) {
          M[r][j] = dotDivide(M[r][j], val);
        }
        for (let k = 0; k < rows; k++) {
          if (k === r) continue;
          val = M[k][lead];
          for (let j = 0; j < cols; j++) {
            M[k][j] = add(M[k][j], multiply(-1, multiply(val, M[r][j])));
          }
        }
        lead++;
      }
      return M;
    }

    function rankFact(
      mat: Scalar[][],
      rows: number,
      cols: number
    ): { C: Scalar[][]; F: Scalar[][] } {
      const reduced = rref(mat, rows, cols);
      const C = mat.map((row) =>
        row.filter((_, j) => j < rows && !isZero(dot(reduced[j], reduced[j])))
      );
      const F = reduced.filter((_, i) => !isZero(dot(reduced[i], reduced[i])));
      return { C, F };
    }

    function pinv(mat: Scalar[][], rows: number, cols: number): unknown {
      const { C, F } = rankFact(mat, rows, cols);
      const Cpinv = multiply(inv(multiply(ctranspose(C), C)), ctranspose(C));
      const Fpinv = multiply(ctranspose(F), inv(multiply(F, ctranspose(F))));
      return multiply(Fpinv, Cpinv);
    }

    return typed('pinv', {
      'Array | Matrix': function (x: unknown[] | Dense | Sparse) {
        const size = isMatrixValue(x) ? x.size() : arraySize(x);
        switch (size.length) {
          case 1:
            if (isZeros(x)) return ctranspose(x);
            if (size[0] === 1) {
              return inv(x);
            } else {
              return dotDivide(ctranspose(x), dot(x, x));
            }
          case 2: {
            if (isZeros(x)) return ctranspose(x);
            const rows = size[0];
            const cols = size[1];
            if (rows === cols) {
              try {
                return inv(x);
              } catch (err) {
                if (
                  err instanceof Error &&
                  err.message.match(/Cannot calculate inverse, determinant is zero/)
                ) {
                  // Expected: fall through to the rank factorization.
                } else {
                  throw err;
                }
              }
            }
            if (isMatrixValue(x)) {
              return matrix(pinv(x.valueOf() as Scalar[][], rows, cols), x.storage());
            } else {
              return pinv(x as Scalar[][], rows, cols);
            }
          }
          default:
            throw new RangeError(
              'Matrix must be two dimensional ' + '(size: ' + format(size) + ')'
            );
        }
      },
      any: function (x: unknown) {
        if (equal(x, 0)) return clone(x);
        return divideScalar(1, x);
      },
    });
  }
);

// ---------------------------------------------------------------------------------------
// norm
// ---------------------------------------------------------------------------------------

interface NormDependencies {
  typed: Typed;
  abs: Unary;
  add: Binary;
  pow: Binary;
  conj: Unary;
  sqrt: Unary;
  multiply: Binary;
  isZero: Test;
  larger: Relation;
  smaller: Relation;
  matrix: MatrixFn;
  ctranspose: Unary;
  eigs: Fn;
}

export const createNorm: LinalgFactory = /* #__PURE__ */ factory(
  'norm',
  [
    'typed',
    'abs',
    'add',
    'pow',
    'conj',
    'sqrt',
    'multiply',
    'isZero',
    'larger',
    'smaller',
    'matrix',
    'ctranspose',
    'eigs',
  ],
  ({
    typed,
    abs,
    add,
    pow,
    conj,
    sqrt,
    multiply,
    isZero,
    larger,
    smaller,
    matrix,
    ctranspose,
    eigs,
  }: NormDependencies) => {
    type M = Dense | Sparse;

    function vectorNormPlusInfinity(x: M): Scalar {
      let pinf: Scalar = 0;
      x.forEach(function (value) {
        const v = abs(value);
        if (larger(v, pinf)) {
          pinf = v;
        }
      }, true);
      return pinf;
    }

    function vectorNormMinusInfinity(x: M): Scalar {
      let ninf: Scalar;
      x.forEach(function (value) {
        const v = abs(value);
        if (!ninf || smaller(v, ninf)) {
          ninf = v;
        }
      }, true);
      return ninf || 0;
    }

    function vectorNorm(x: M, p: unknown): Scalar {
      if (p === Number.POSITIVE_INFINITY || p === 'inf') {
        return vectorNormPlusInfinity(x);
      }
      if (p === Number.NEGATIVE_INFINITY || p === '-inf') {
        return vectorNormMinusInfinity(x);
      }
      if (p === 'fro') {
        return norm(x, 2);
      }
      if (typeof p === 'number' && !isNaN(p)) {
        if (!isZero(p)) {
          let n: Scalar = 0;
          x.forEach(function (value) {
            n = add(pow(abs(value), p), n);
          }, true);
          return pow(n, 1 / p);
        }
        return Number.POSITIVE_INFINITY;
      }
      throw new Error('Unsupported parameter value');
    }

    function matrixNormFrobenius(x: M): Scalar {
      let fro: Scalar = 0;
      x.forEach(function (value) {
        fro = add(fro, multiply(value, conj(value)));
      });
      return abs(sqrt(fro));
    }

    function matrixNormOne(x: M): Scalar {
      const c: Scalar[] = [];
      let maxc: Scalar = 0;
      x.forEach(function (value, index) {
        const j = index[1];
        const cj = add(c[j] || 0, abs(value));
        if (larger(cj, maxc)) {
          maxc = cj;
        }
        c[j] = cj;
      }, true);
      return maxc;
    }

    function matrixNormTwo(x: M): Scalar {
      const sizeX = x.size();
      if (sizeX[0] !== sizeX[1]) {
        throw new RangeError('Invalid matrix dimensions');
      }
      const tx = ctranspose(x);
      const squaredX = multiply(tx, x);
      const eigenVals = (eigs(squaredX) as { values: M }).values.toArray();
      const rho = eigenVals[eigenVals.length - 1];
      return abs(sqrt(rho));
    }

    function matrixNormInfinity(x: M): Scalar {
      const r: Scalar[] = [];
      let maxr: Scalar = 0;
      x.forEach(function (value, index) {
        const i = index[0];
        const ri = add(r[i] || 0, abs(value));
        if (larger(ri, maxr)) {
          maxr = ri;
        }
        r[i] = ri;
      }, true);
      return maxr;
    }

    function matrixNorm(x: M, p: unknown): Scalar {
      if (p === 1) {
        return matrixNormOne(x);
      }
      if (p === Number.POSITIVE_INFINITY || p === 'inf') {
        return matrixNormInfinity(x);
      }
      if (p === 'fro') {
        return matrixNormFrobenius(x);
      }
      if (p === 2) {
        return matrixNormTwo(x);
      }
      throw new Error('Unsupported parameter value ' + String(p));
    }

    function norm(x: M, p: unknown): Scalar {
      const sizeX = x.size();
      if (sizeX.length === 1) {
        return vectorNorm(x, p);
      }
      if (sizeX.length === 2) {
        if (sizeX[0] && sizeX[1]) {
          return matrixNorm(x, p);
        } else {
          throw new RangeError('Invalid matrix dimensions');
        }
      }
      return undefined;
    }

    return typed('norm', {
      number: Math.abs,
      Complex: function (x: { abs(): unknown }) {
        return x.abs();
      },
      BigNumber: function (x: { abs(): unknown }) {
        return x.abs();
      },
      boolean: function (x: boolean) {
        return Math.abs(Number(x));
      },
      Array: function (x: unknown[]) {
        return norm(matrix(x), 2);
      },
      Matrix: function (x: M) {
        return norm(x, 2);
      },
      'Array, number | BigNumber | string': function (x: unknown[], p: unknown) {
        return norm(matrix(x), p);
      },
      'Matrix, number | BigNumber | string': function (x: M, p: unknown) {
        return norm(x, p);
      },
    });
  }
);
