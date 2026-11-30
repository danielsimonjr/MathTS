/**
 * mathjs 15.3.0 `dot`, `kron` and `slu` (`function/matrix/{dot,kron}.js`,
 * `function/algebra/decomposition/slu.js`), ported statement for statement.
 *
 * `slu` runs the CSparse port of the functions package (`csSqr`, `csLu`) against the scalar
 * functions of the scope, and reads the result as mathjs does: a singular matrix makes `csLu`
 * return `null`, and mathjs then throws the TypeError of reading `L` of `null`.
 */
import { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { arraySize } from '@danielsimonjr/mathts-core/internal';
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
      const acol = adata as Scalar[][];
      const bcol = bdata as Scalar[][];

      // both vectors 1-dimensional
      if (!aIsColumn && !bIsColumn) {
        let c = mul(conj(adata[0]), bdata[0]);
        for (let i = 1; i < N; i++) {
          c = add(c, mul(conj(adata[i]), bdata[i]));
        }
        return c;
      }

      // a is 1-dim, b is column
      if (!aIsColumn && bIsColumn) {
        let c = mul(conj(adata[0]), bcol[0][0]);
        for (let i = 1; i < N; i++) {
          c = add(c, mul(conj(adata[i]), bcol[i][0]));
        }
        return c;
      }

      // a is column, b is 1-dim
      if (aIsColumn && !bIsColumn) {
        let c = mul(conj(acol[0][0]), bdata[0]);
        for (let i = 1; i < N; i++) {
          c = add(c, mul(conj(acol[i][0]), bdata[i]));
        }
        return c;
      }

      // both vectors are column
      let c = mul(conj(acol[0][0]), bcol[0][0]);
      for (let i = 1; i < N; i++) {
        c = add(c, mul(conj(acol[i][0]), bcol[i][0]));
      }
      return c;
    }

    function sparseDot(x: Sparse, y: Sparse): Scalar {
      validateDim(x, y);
      const xindex = x._index;
      const xvalues = x._values as Scalar[];
      const yindex = y._index;
      const yvalues = y._values as Scalar[];

      // TODO optimize add & mul using datatype
      let c: Scalar = 0;
      const add = addScalar;
      const mul = multiplyScalar;
      let i = 0;
      let j = 0;
      while (i < xindex.length && j < yindex.length) {
        const I = xindex[i];
        const J = yindex[j];
        if (I < J) {
          i++;
          continue;
        }
        if (I > J) {
          j++;
          continue;
        }
        if (I === J) {
          c = add(c, mul(xvalues[i], yvalues[j]));
          i++;
          j++;
        }
      }
      return c;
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
    function kron1d(a: Scalar[], b: Scalar[]): Scalar[] {
      return a.flatMap((x) => b.map((y) => multiplyScalar(x, y)));
    }

    function kron(aArg: unknown[], bArg: unknown[], dArg = -1): unknown[] {
      let a = aArg;
      let b = bArg;
      let d = dArg;
      if (d < 0) {
        let adim = arraySize(a).length;
        let bdim = arraySize(b).length;
        d = Math.max(adim, bdim);
        while (adim++ < d) a = [a];
        while (bdim++ < d) b = [b];
      }
      if (d === 1) return kron1d(a, b);
      return a.flatMap((aSlice) =>
        b.map((bSlice) => kron(aSlice as unknown[], bSlice as unknown[], d - 1))
      );
    }

    return typed('kron', {
      'Matrix, Matrix': function (x: Dense, y: Dense) {
        return matrix(kron(x.toArray(), y.toArray()));
      },
      'Matrix, Array': function (x: Dense, y: unknown[]) {
        return matrix(kron(x.toArray(), y));
      },
      'Array, Matrix': function (x: unknown[], y: Dense) {
        return matrix(kron(x, y.toArray()));
      },
      'Array, Array': function (x: unknown[], y: unknown[]) {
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

/** mathjs `isInteger` of a number (`utils/number.js`). */
function isInteger(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return true;
  }
  return isFinite(value as number) ? value === Math.round(value as number) : false;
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
