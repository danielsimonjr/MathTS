/**
 * MathJS 15.3.0 compatibility factories for `dot`, `kron` and `slu`.
 *
 * `dot` and `kron` delegate to native kernels of `@danielsimonjr/mathts-functions`
 * (`orderedDenseDot`, `orderedSparseDot`, `createKronArrayKernel`); these factories keep only
 * the mathjs signatures and dimension errors. #2669 part 1 measured them identical to mathjs
 * 15.3.0 (values, types, -0 and errors), pinned by `tests/linear-algebra/solvers-and-products/kron-dot-oracle-2669.test.ts`.
 *
 * `slu` runs the CSparse port of the functions package (`csSqr`, `csLu`) against the scalar
 * functions of the scope, and reads the result as mathjs does: a singular matrix makes `csLu`
 * return `null`, and mathjs then throws the TypeError of reading `L` of `null`.
 *
 * `slu` differs by design from native `@danielsimonjr/mathts-functions` `slu` (#2669, measured
 * 2026-12-11, 24 of 104 calls over 13 inputs x 8 order/threshold pairs): native throws a
 * `NumericError` for a singular matrix and a `RangeError` for a rectangular one where mathjs
 * throws the TypeError above, and rejects Fraction entries. Pinned by
 * `tests/linear-algebra/solvers-and-products/slu-oracle-2669.test.ts`.
 */
import { arraySize, isInteger } from '@danielsimonjr/mathts-core/internal';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { orderedDenseDot, orderedSparseDot } from '@danielsimonjr/mathts-functions/internal/dot';
import { createKronArrayKernel } from '@danielsimonjr/mathts-functions/internal/kron-arrays';
import {
  factory,
  type LinalgFactory,
  isMatrixValue,
  type Binary,
  type Dense,
  type MatrixFn,
  type Relation,
  type Scalar,
  type Sparse,
  type SparseCtor,
  type Typed,
  type Unary,
} from './types.js';

// ---------------------------------------------------------------------------------------
// dot
// ---------------------------------------------------------------------------------------

interface DotDependencies {
  typed: Typed;
  addScalar: Binary;
  multiplyScalar: Binary;
  conj: Unary;
  size: (x: unknown) => number[];
}

export const createDot: LinalgFactory = /* #__PURE__ */ factory(
  'dot',
  ['typed', 'addScalar', 'multiplyScalar', 'conj', 'size'],
  ({ typed, addScalar, multiplyScalar, conj, size }: DotDependencies) => {
    function validateDim(x: unknown, y: unknown): number {
      const xSize = size(x);
      const ySize = size(y);
      let xLen: number, yLen: number;
      if (xSize.length === 1) {
        xLen = xSize[0];
      } else if (xSize.length === 2 && xSize[1] === 1) {
        xLen = xSize[0];
      } else {
        throw new RangeError(
          'Expected a column vector, instead got a matrix of size (' + xSize.join(', ') + ')'
        );
      }
      if (ySize.length === 1) {
        yLen = ySize[0];
      } else if (ySize.length === 2 && ySize[1] === 1) {
        yLen = ySize[0];
      } else {
        throw new RangeError(
          'Expected a column vector, instead got a matrix of size (' + ySize.join(', ') + ')'
        );
      }
      if (xLen !== yLen)
        throw new RangeError('Vectors must have equal length (' + xLen + ' != ' + yLen + ')');
      if (xLen === 0) throw new RangeError('Cannot calculate the dot product of empty vectors');
      return xLen;
    }

    function denseDot(a: unknown[] | Dense, b: unknown[] | Dense): Scalar {
      const N = validateDim(a, b);
      const adata = isMatrixValue(a) ? a._data : a;
      const adt = isMatrixValue(a) ? a._datatype || a.getDataType() : undefined;
      const bdata = isMatrixValue(b) ? b._data : b;
      const bdt = isMatrixValue(b) ? b._datatype || b.getDataType() : undefined;

      // are these 2-dimensional column vectors? (as opposed to 1-dimensional vectors)
      const aIsColumn = size(a).length === 2;
      const bIsColumn = size(b).length === 2;
      let add = addScalar;
      let mul = multiplyScalar;

      // process data types
      if (adt && bdt && adt === bdt && typeof adt === 'string' && adt !== 'mixed') {
        const dt = adt;
        // find signatures that matches (dt, dt)
        add = typed.find(addScalar, [dt, dt]);
        mul = typed.find(multiplyScalar, [dt, dt]);
      }
      return orderedDenseDot(adata, bdata, N, aIsColumn, bIsColumn, add, mul, conj);
    }

    function sparseDot(x: Sparse, y: Sparse): Scalar {
      validateDim(x, y);
      return orderedSparseDot(x, y, addScalar, multiplyScalar);
    }

    return typed('dot', {
      'Array | DenseMatrix, Array | DenseMatrix': denseDot,
      'SparseMatrix, SparseMatrix': sparseDot,
    });
  }
);

// ---------------------------------------------------------------------------------------
// kron
// ---------------------------------------------------------------------------------------

interface KronDependencies {
  typed: Typed;
  matrix: MatrixFn;
  multiplyScalar: Binary;
}

export const createKron: LinalgFactory = /* #__PURE__ */ factory(
  'kron',
  ['typed', 'matrix', 'multiplyScalar'],
  ({ typed, matrix, multiplyScalar }: KronDependencies) => {
    const kron = createKronArrayKernel(multiplyScalar);

    const assertKronSize = (sx: readonly number[], sy: readonly number[]): void => {
      const rank = Math.max(sx.length, sy.length);
      const px = [...Array<number>(rank - sx.length).fill(1), ...sx];
      const py = [...Array<number>(rank - sy.length).fill(1), ...sy];
      assertAllocSize(
        'kron',
        px.map((n, i) => n * (py[i] as number))
      );
    };

    return typed('kron', {
      'Matrix, Matrix': function (x: Dense, y: Dense) {
        assertKronSize(x.size(), y.size());
        return matrix(kron(x.toArray(), y.toArray()));
      },
      'Matrix, Array': function (x: Dense, y: unknown[]) {
        assertKronSize(x.size(), arraySize(y));
        return matrix(kron(x.toArray(), y));
      },
      'Array, Matrix': function (x: unknown[], y: Dense) {
        assertKronSize(arraySize(x), y.size());
        return matrix(kron(x, y.toArray()));
      },
      'Array, Array': function (x: unknown[], y: unknown[]) {
        assertKronSize(arraySize(x), arraySize(y));
        return kron(x, y);
      },
    });
  }
);

// ---------------------------------------------------------------------------------------
// slu
// ---------------------------------------------------------------------------------------

interface SluDependencies {
  typed: Typed;
  abs: Unary;
  add: Binary;
  multiply: Binary;
  transpose: Unary;
  divideScalar: Binary;
  subtract: Binary;
  larger: Relation;
  largerEq: Relation;
  SparseMatrix: SparseCtor;
}

interface Symbolic {
  q: number[] | null;
}

interface Numeric {
  L: Sparse;
  U: Sparse;
  pinv: number[];
}

interface SluResult {
  L: Sparse;
  U: Sparse;
  p: number[];
  q: number[] | null;
  toString(): string;
}

export const createSlu: LinalgFactory = /* #__PURE__ */ factory(
  'slu',
  [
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
  ],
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
  }: SluDependencies) => {
    const { createCsSqr, createCsLu } = factory_compatBridge.sparseFactories;
    const csSqr = createCsSqr({ add, multiply, transpose });
    const csLu = createCsLu({
      abs,
      divideScalar,
      multiply,
      subtract,
      larger,
      largerEq,
      SparseMatrix,
    });

    return typed('slu', {
      'SparseMatrix, number, number': function (a: Sparse, order: number, threshold: number) {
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

        // perform symbolic ordering and analysis
        const s = csSqr(order, a, false) as Symbolic;

        // perform lu decomposition; mathjs reads `f.L` unguarded, and `csLu` gives `null`
        // for a singular matrix.
        const f = csLu(a, s, threshold) as Numeric;

        const result: SluResult = {
          L: f.L,
          U: f.U,
          p: f.pinv,
          q: s.q,
          toString: function (this: SluResult) {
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
        return result;
      },
    });
  }
);
