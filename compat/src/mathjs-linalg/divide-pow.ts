/**
 * mathjs 15.3.0 `divide` and `pow` (`function/arithmetic/{divide,pow}.js`), ported statement
 * for statement.
 *
 * `divide(A, B)` with a matrix `B` is `multiply(A, inv(B))`, so a singular `B` throws what
 * `inv` throws. `pow(A, b)` of a matrix takes an integer `b`; a negative `b` inverts first,
 * and a singular matrix then gives the TypeError of mathjs, which has no `cause`.
 */
import { Complex as CoreComplex } from '@danielsimonjr/mathts-core';
import { arraySize } from '@danielsimonjr/mathts-core/internal';
import type { runWithConfig } from '@danielsimonjr/mathts-functions';
import { compatDecimalPow } from '../compat-bignumber-trig.js';
import { compatComplexPow } from '../mathjs-compat-pow.js';
import { jsGreaterOrEqual } from './js-operators.js';
import { createMatAlgo11xS0s, createMatAlgo14xDs } from './multiply.js';
import { newDense } from './structure.js';
import {
  factory,
  type LinalgFactory,
  type Binary,
  type Dense,
  type DenseCtor,
  type Fn,
  type MatrixFn,
  type Scalar,
  type Sparse,
  type Test,
  type Typed,
} from './types.js';

type SparseWithZero = Sparse & { isZero?: Test; zero?: Scalar };

/** mathjs `matAlgo12xSfs`: a SparseMatrix and a scalar, where `f(0, b)` may be nonzero. */
function createMatAlgo12xSfs(typed: Typed, DenseMatrix: DenseCtor, isZeroScalar: Test) {
  const matAlgo11xS0s = createMatAlgo11xS0s(typed, isZeroScalar);

  return function matAlgo12xSfs(
    s: SparseWithZero,
    b: Scalar,
    callback: Fn,
    inverse: boolean
  ): Dense | Sparse {
    // sparse matrix arrays
    const avalues = s._values;
    const aindex = s._index;
    const aptr = s._ptr;
    const asize = s._size;
    const adt = s._datatype;

    // sparse matrix cannot be a Pattern matrix
    if (!avalues) {
      throw new Error('Cannot perform operation on Pattern Sparse Matrix and Scalar value');
    }

    // rows & columns
    const rows = asize[0];
    const columns = asize[1];

    // datatype
    let dt: string | undefined;
    // callback signature to use
    let cf = callback;
    const zero = s.zero ?? (typeof adt === 'string' ? typed.convert(0, adt) : 0);
    const isZ: Test = typeof s.isZero === 'function' ? s.isZero : isZeroScalar;

    // process data types
    if (typeof adt === 'string') {
      // datatype
      dt = adt;
      // callback
      if (inverse) {
        cf = typed.resolve(callback, [b, zero]).implementation;
      } else {
        cf = typed.resolve(callback, [zero, b]).implementation;
      }
    }

    // callback result on a zero entry
    const fzero = inverse ? cf(b, zero) : cf(zero, b);
    if (typeof fzero !== 'boolean' && isZ(fzero)) {
      return matAlgo11xS0s(s, b, callback, inverse);
    }

    // result arrays
    const cdata: Scalar[][] = [];

    // workspaces
    const x: Scalar[] = [];
    // marks indicating we have a value in x for a given column
    const w: number[] = [];

    // loop columns
    for (let j = 0; j < columns; j++) {
      // columns mark
      const mark = j + 1;
      // values in j
      for (let k0 = aptr[j], k1 = aptr[j + 1], k = k0; k < k1; k++) {
        // row
        const r = aindex[k];
        // update workspace
        x[r] = avalues[k];
        w[r] = mark;
      }
      // loop rows
      for (let i = 0; i < rows; i++) {
        // initialize C on first column
        if (j === 0) {
          // create row array
          cdata[i] = [];
        }
        // check sparse matrix has a value @ i,j
        if (w[i] === mark) {
          // invoke callback, update C
          cdata[i][j] = inverse ? cf(b, x[i]) : cf(x[i], b);
        } else {
          // dense matrix value @ i, j
          cdata[i][j] = fzero;
        }
      }
    }

    // return dense matrix
    return newDense(DenseMatrix, { data: cdata, size: [rows, columns], datatype: dt });
  };
}

interface DivideDependencies {
  typed: Typed;
  matrix: MatrixFn;
  multiply: Binary;
  divideScalar: Binary & { signatures: Record<string, (...args: never[]) => unknown> };
  inv: Fn;
  DenseMatrix: DenseCtor;
  isZero: Test;
}

export const createDivide: LinalgFactory = /* #__PURE__ */ factory(
  'divide',
  ['typed', 'matrix', 'multiply', 'divideScalar', 'inv', 'DenseMatrix', 'isZero'],
  ({ typed, matrix, multiply, divideScalar, inv, DenseMatrix, isZero }: DivideDependencies) => {
    const matAlgo14xDs = createMatAlgo14xDs(typed, DenseMatrix);
    const matAlgo12xSfs = createMatAlgo12xSfs(typed, DenseMatrix, isZero);

    // we extend the signatures of divideScalar with signatures dealing with matrices
    return typed('divide', {
      'Array | Matrix, Array | Matrix': function (x: unknown, y: unknown) {
        // TODO: implement matrix right division using pseudo inverse
        // https://www.mathworks.nl/help/matlab/ref/mrdivide.html
        // https://www.gnu.org/software/octave/doc/interpreter/Arithmetic-Ops.html
        // https://stackoverflow.com/questions/12263932/how-does-gnu-octave-matrix-division-work-getting-unexpected-behaviour
        return multiply(x, inv(y));
      },

      'DenseMatrix, any': function (x: Dense, y: Scalar) {
        return matAlgo14xDs(x, y, divideScalar, false);
      },

      'SparseMatrix, any': function (x: Sparse, y: Scalar) {
        return matAlgo12xSfs(x, y, divideScalar, false);
      },

      'Array, any': function (x: unknown[], y: Scalar) {
        // use matrix implementation
        return matAlgo14xDs(matrix(x) as Dense, y, divideScalar, false).valueOf();
      },

      'any, Array | Matrix': function (x: Scalar, y: unknown) {
        return multiply(x, inv(y));
      },

      ...divideScalar.signatures,
    });
  }
);

interface ComplexLike {
  re: number;
  im: number;
}

interface DecimalLike {
  isInteger(): boolean;
  pow(y: unknown): unknown;
  toNumber(): number;
}

interface FractionLike {
  pow(y: unknown): unknown;
  valueOf(): number;
  n: bigint;
  d: bigint;
}

interface PowDependencies {
  typed: Typed;
  config: Parameters<typeof runWithConfig>[0] & { predictable: boolean };
  identity: Fn;
  multiply: Binary;
  matrix: MatrixFn;
  inv: Fn;
  fraction: (value: number) => FractionLike;
  number: (value: unknown) => number;
  Complex: new (re: number, im: number) => ComplexLike;
}

/**
 * A plain `Error`, as mathjs 15.3.0 `pow` throws for a matrix that is not square. The native
 * packages throw the `RangeError` of `notSquareError` for that rule; compat keeps the class
 * of mathjs.
 */
function mathjsPlainError(message: string): Error {
  return new Error(message);
}

/** mathjs `isInteger` of a number (`utils/number.js`). */
function isInteger(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return true;
  }
  return isFinite(value as number) ? value === Math.round(value as number) : false;
}

export const createPow: LinalgFactory = /* #__PURE__ */ factory(
  'pow',
  ['typed', 'config', 'identity', 'multiply', 'matrix', 'inv', 'fraction', 'number', 'Complex'],
  ({
    typed,
    config,
    identity,
    multiply,
    matrix,
    inv,
    number,
    fraction,
    Complex,
  }: PowDependencies) => {
    /**
     * `Complex.prototype.pow` of complex.js 2.4.3, the Complex class of mathjs. The Complex
     * class of the compat instance has its own `pow`, which differs at the infinities and
     * on the sign of a zero (`(-Infinity)^0.5`, `0^2`).
     */
    function complexPow(x: ComplexLike, y: ComplexLike): ComplexLike {
      const z = compatComplexPow(new CoreComplex(x.re, x.im), new CoreComplex(y.re, y.im));
      return new Complex(z.re, z.im);
    }

    /** Calculates the power of x to y, x^y, for two numbers. */
    function pow(x: number, y: number): unknown {
      // Alternatively could define a 'realmode' config option or something, but
      // 'predictable' will work for now
      if (config.predictable && !isInteger(y) && x < 0) {
        // Check to see if y can be represented as a fraction
        try {
          const yFrac = fraction(y);
          const yNum = number(yFrac);
          if (y === yNum || Math.abs((y - yNum) / y) < 1e-14) {
            if (yFrac.d % 2n === 1n) {
              return (yFrac.n % 2n === 0n ? 1 : -1) * Math.pow(-x, y);
            }
          }
        } catch {
          // if fraction() throws, y cannot be represented as a fraction: fall through
        }

        // Fraction() also falls back to a float if the fraction is too large
      }

      // **for predictable mode** x^Infinity === NaN if x < -1
      // N.B. this behavour is different from `Math.pow` which gives
      // (-2)^Infinity === Infinity
      if (
        config.predictable &&
        ((x < -1 && y === Infinity) || (x > -1 && x < 0 && y === -Infinity))
      ) {
        return NaN;
      }
      if (isInteger(y) || x >= 0 || config.predictable) {
        return Math.pow(x, y);
      } else {
        // TODO: the following infinity checks are duplicated from powNumber. Deduplicate this somehow

        // x^Infinity === 0 if -1 < x < 1
        // A real number 0 is returned instead of complex(0)
        if ((x * x < 1 && y === Infinity) || (x * x > 1 && y === -Infinity)) {
          return 0;
        }
        return complexPow(new Complex(x, 0), new Complex(y, 0));
      }
    }

    /** Calculate the power of a 2d array. */
    function powArray(x: unknown[], yArg: number): unknown {
      let y = yArg;
      if (!isInteger(y)) {
        throw new TypeError('For A^b, b must be an integer (value is ' + y + ')');
      }
      // verify that A is a 2 dimensional square matrix
      const s = arraySize(x);
      if (s.length !== 2) {
        throw new Error('For A^b, A must be 2 dimensional (A has ' + s.length + ' dimensions)');
      }
      if (s[0] !== s[1]) {
        throw mathjsPlainError('For A^b, A must be square (size is ' + s[0] + 'x' + s[1] + ')');
      }
      if (y < 0) {
        try {
          return powArray(inv(x) as unknown[], -y);
        } catch (error) {
          if (
            (error as { message?: unknown }).message ===
            'Cannot calculate inverse, determinant is zero'
          ) {
            throw new TypeError(
              'For A^b, when A is not invertible, b must be a positive integer (value is ' + y + ')'
            );
          }
          throw error;
        }
      }
      let res: unknown = (identity(s[0]) as Dense).valueOf();
      let px: unknown = x;
      while (y >= 1) {
        if ((y & 1) === 1) {
          res = multiply(px, res);
        }
        y >>= 1;
        px = multiply(px, px);
      }
      return res;
    }

    /** Calculate the power of a 2d matrix. */
    function powMatrix(x: Dense | Sparse, y: number): unknown {
      return matrix(powArray(x.valueOf(), y));
    }

    return typed('pow', {
      'number, number': pow,

      'Complex, Complex': function (x: ComplexLike, y: ComplexLike) {
        return complexPow(x, y);
      },

      'BigNumber, BigNumber': function (x: DecimalLike, y: DecimalLike) {
        // `x >= 0` of the mathjs source, a JavaScript comparison of a BigNumber and a number.
        if (y.isInteger() || jsGreaterOrEqual(x, 0) || config.predictable) {
          // `x.pow(y)` of decimal.js (the BigNumber class of the scope is the compat class).
          return compatDecimalPow(x, y, config);
        } else {
          return complexPow(new Complex(x.toNumber(), 0), new Complex(y.toNumber(), 0));
        }
      },

      'bigint, bigint': (x: bigint, y: bigint) => x ** y,

      'Fraction, Fraction': function (x: FractionLike, y: FractionLike) {
        const result = x.pow(y);

        if (result != null) {
          return result;
        }
        if (config.predictable) {
          throw new Error('Result of pow is non-rational and cannot be expressed as a fraction');
        } else {
          return pow(x.valueOf(), y.valueOf());
        }
      },

      'Array, number': powArray,

      'Array, BigNumber': function (x: unknown[], y: DecimalLike) {
        return powArray(x, y.toNumber());
      },

      'Matrix, number': powMatrix,

      'Matrix, BigNumber': function (x: Dense | Sparse, y: DecimalLike) {
        return powMatrix(x, y.toNumber());
      },

      'Unit, number | BigNumber': function (x: { pow(y: unknown): unknown }, y: unknown) {
        return x.pow(y);
      },
    });
  }
);
