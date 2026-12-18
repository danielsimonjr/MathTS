/**
 * mathjs 15.3.0 `eigs` (`function/matrix/eigs.js`), ported statement for statement.
 *
 * A real symmetric matrix goes to the Jacobi solver (`eigs-real-symmetric.ts`), every other
 * matrix to the QR solver (`eigs-complex.ts`). The result is `{ values, eigenvectors }` with
 * `eigenvectors` a list of `{ value, vector }`; a Matrix argument gives Matrix `values` and
 * Matrix `vector`s. The removed property `vectors` throws when it is read.
 */
import {
  formatGeneric as format,
  isBigNumber,
  isComplex,
  isFraction,
  isNumber,
  typeOf,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import { createComplexEigs } from './eigs-complex.js';
import { createRealSymmetric } from './eigs-real-symmetric.js';
import {
  factory,
  type LinalgFactory,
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

interface Dependencies {
  config: { relTol: number };
  typed: Typed;
  matrix: MatrixFn;
  addScalar: Binary;
  equalScalar: Relation;
  isZero: Test;
  subtract: Binary;
  abs: Unary;
  atan: Unary;
  cos: Unary;
  sin: Unary;
  multiplyScalar: Binary;
  divideScalar: Binary;
  inv: Unary;
  bignumber: Fn;
  multiply: Fn;
  add: Fn;
  larger: Relation;
  column: Fn;
  flatten: Fn;
  number: Fn;
  complex: Fn;
  sqrt: Unary;
  diag: Fn;
  size: Fn;
  reshape: Fn;
  qr: Fn;
  usolve: Fn;
  usolveAll: Fn;
  im: Unary;
  re: Unary;
  smaller: Relation;
  matrixFromColumns: Fn;
  dot: Binary;
}

interface EigsOptions {
  precision?: unknown;
  eigenvectors?: boolean;
  matricize?: boolean;
}

interface EigsResult {
  values: unknown;
  eigenvectors?: { value: Scalar; vector: unknown }[];
}

type M = Dense | Sparse;

const name = 'eigs';

// The absolute state of math.js's dependency system:
const dependencies = [
  'config',
  'typed',
  'matrix',
  'addScalar',
  'equalScalar',
  'isZero',
  'subtract',
  'abs',
  'atan',
  'cos',
  'sin',
  'multiplyScalar',
  'divideScalar',
  'inv',
  'bignumber',
  'multiply',
  'add',
  'larger',
  'column',
  'flatten',
  'number',
  'complex',
  'sqrt',
  'diag',
  'size',
  'reshape',
  'qr',
  'usolve',
  'usolveAll',
  'im',
  're',
  'smaller',
  'matrixFromColumns',
  'dot',
];

export const createEigs: LinalgFactory = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    config,
    typed,
    matrix,
    addScalar,
    subtract,
    equalScalar,
    abs,
    atan,
    cos,
    sin,
    multiplyScalar,
    divideScalar,
    inv,
    bignumber,
    multiply,
    add,
    larger,
    flatten,
    number,
    complex,
    sqrt,
    diag,
    size,
    reshape,
    qr,
    usolve,
    usolveAll,
    im,
    re,
    smaller,
    isZero,
    dot,
  }: Dependencies) => {
    const doRealSymmetric = createRealSymmetric({
      config,
      addScalar,
      subtract,
      abs,
      atan,
      cos,
      sin,
      multiplyScalar,
      inv,
      bignumber,
      multiply,
      add,
    });
    const doComplexEigs = createComplexEigs({
      addScalar,
      subtract,
      multiply,
      multiplyScalar,
      flatten,
      divideScalar,
      sqrt,
      abs,
      bignumber,
      diag,
      size,
      reshape,
      qr,
      inv,
      usolve,
      usolveAll,
      equalScalar,
      isZero,
      complex,
      larger,
      smaller,
      dot,
    });

    function doEigs(mat: M, opts: EigsOptions = {}): EigsResult {
      const computeVectors = 'eigenvectors' in opts ? opts.eigenvectors : true;
      const prec = opts.precision ?? config.relTol;
      const result: EigsResult = computeValuesAndVectors(mat, prec, computeVectors);
      if (opts.matricize) {
        result.values = matrix(result.values);
        if (computeVectors) {
          result.eigenvectors = (result.eigenvectors as { value: Scalar; vector: unknown }[]).map(
            ({ value, vector }) => ({ value, vector: matrix(vector) })
          );
        }
      }
      if (computeVectors) {
        Object.defineProperty(result, 'vectors', {
          enumerable: false, // to make sure that the eigenvectors can still be
          // converted to string.
          get: () => {
            throw new Error('eigs(M).vectors replaced with eigs(M).eigenvectors');
          },
        });
      }
      return result;
    }

    function computeValuesAndVectors(
      mat: M,
      prec: unknown,
      computeVectors: boolean | undefined
    ): EigsResult {
      const arr = mat.toArray() as Scalar[][]; // NOTE: arr is guaranteed to be unaliased
      // and so safe to modify in place
      const asize = mat.size();

      if (asize.length !== 2 || asize[0] !== asize[1]) {
        throw notSquareError(`Matrix must be square (size: ${format(asize)})`);
      }

      const N = asize[0];

      if (isReal(arr, N, prec)) {
        coerceReal(arr, N); // modifies arr by side effect

        if (isSymmetric(arr, N, prec)) {
          const type = coerceTypes(mat, arr, N); // modifies arr by side effect
          return doRealSymmetric(arr, N, prec, type, computeVectors);
        }
      }

      const type = coerceTypes(mat, arr, N); // modifies arr by side effect
      return doComplexEigs(arr, N, prec, type, computeVectors);
    }

    function isSymmetric(arr: Scalar[][], N: number, prec: unknown): boolean {
      for (let i = 0; i < N; i++) {
        for (let j = i; j < N; j++) {
          // TODO proper comparison of bignum and frac
          if (larger(bignumber(abs(subtract(arr[i][j], arr[j][i]))), prec)) {
            return false;
          }
        }
      }

      return true;
    }

    function isReal(arr: Scalar[][], N: number, prec: unknown): boolean {
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          // TODO proper comparison of bignum and frac
          if (larger(bignumber(abs(im(arr[i][j]))), prec)) {
            return false;
          }
        }
      }

      return true;
    }

    function coerceReal(arr: Scalar[][], N: number): void {
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          arr[i][j] = re(arr[i][j]);
        }
      }
    }

    /**
     * Converts the entries to one type, as mathjs does before the iteration.
     *
     * @returns the type of the entries: 'number', 'BigNumber' or 'Complex'
     */
    function coerceTypes(mat: M, arr: Scalar[][], N: number): string {
      const type = mat.datatype();

      if (type === 'number' || type === 'BigNumber' || type === 'Complex') {
        return type;
      }

      let hasNumber = false;
      let hasBig = false;
      let hasComplex = false;

      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const el = arr[i][j];

          if (isNumber(el) || isFraction(el)) {
            hasNumber = true;
          } else if (isBigNumber(el)) {
            hasBig = true;
          } else if (isComplex(el)) {
            hasComplex = true;
          } else {
            throw TypeError('Unsupported type in Matrix: ' + typeOf(el));
          }
        }
      }

      if (hasBig && hasComplex) {
        console.warn('Complex BigNumbers not supported, this operation will lose precission.');
      }

      if (hasComplex) {
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            arr[i][j] = complex(arr[i][j]);
          }
        }

        return 'Complex';
      }

      if (hasBig) {
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            arr[i][j] = bignumber(arr[i][j]);
          }
        }

        return 'BigNumber';
      }

      if (hasNumber) {
        for (let i = 0; i < N; i++) {
          for (let j = 0; j < N; j++) {
            arr[i][j] = number(arr[i][j]);
          }
        }

        return 'number';
      } else {
        throw TypeError('Matrix contains unsupported types only.');
      }
    }

    /**
     * Calculate the eigenvalues and optionally eigenvectors of a matrix.
     */
    return typed('eigs', {
      // The conversion to matrix in the first two implementations,
      // just to convert back to an array right away in
      // computeValuesAndVectors, is unfortunate, but is necessary:
      // otherwise, the first three implementations in the type
      // would have to be `Array`, `'Array, number|BigNumber'`, and
      // `'Array, Object'`; the middle one would be ambiguous with the last.
      Array: function (x: unknown[]) {
        return doEigs(matrix(x));
      },
      'Array, number|BigNumber': function (x: unknown[], prec: unknown) {
        return doEigs(matrix(x), { precision: prec });
      },
      'Array, Object'(x: unknown[], opts: EigsOptions) {
        return doEigs(matrix(x), opts);
      },
      Matrix: function (mat: M) {
        return doEigs(mat, { matricize: true });
      },
      'Matrix, number|BigNumber': function (mat: M, prec: unknown) {
        return doEigs(mat, { precision: prec, matricize: true });
      },
      'Matrix, Object': function (mat: M, opts: EigsOptions) {
        const useOpts: EigsOptions = { matricize: true };
        Object.assign(useOpts, opts);
        return doEigs(mat, useOpts);
      },
    });
  }
);
