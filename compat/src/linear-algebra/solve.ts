/**
 * mathjs 15.3.0 triangular and LU solvers (`function/algebra/solver/*.js`), ported statement
 * for statement: `lsolve`, `usolve`, `lsolveAll`, `usolveAll` and `lusolve`.
 *
 * mathjs skips a zero right-hand entry before it looks at the pivot, so a singular system
 * whose matching right-hand entries are zero has a solution; `lusolve` inherits that.
 *
 * #2669 measurement (2026-12-11, `tests/linear-algebra/solvers-and-products/solvers-oracle-2669.test.ts`): the native
 * `lsolve`/`usolve`/`lsolveAll`/`usolveAll`/`lusolve` of `@danielsimonjr/mathts-functions`
 * differ from mathjs 15.3.0 (a near-zero pivot such as 1e-300 counts as singular, `lusolve`
 * returns -0, rejects NaN entries, throws `NumericError` for a singular matrix whose zero
 * right-hand side mathjs solves, and words square/dimension errors differently), so this port
 * stays (differs by design).
 */
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import {
  arraySize,
  formatGeneric as format,
  notSquareError,
} from '@danielsimonjr/mathts-core/internal';
import {
  factory,
  newDense,
  type LinalgFactory,
  isDense,
  isMatrixValue,
  isSparse,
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

const VECTOR_LENGTH_MISMATCH = 'Dimension mismatch. Matrix columns must match vector length.';
const RIGHT_SIDE_DIMENSION_MISMATCH =
  'Dimension mismatch. The right side has to be either 1- or 2-dimensional vector.';

/** Returns the right-hand side as a column DenseMatrix, as mathjs `solveValidation` does. */
function createSolveValidation(DenseMatrix: DenseCtor) {
  return function solveValidation(m: Dense | Sparse, b: unknown, copy: boolean): Dense {
    const mSize = m.size();
    if (mSize.length !== 2) {
      throw new RangeError('Matrix must be two dimensional (size: ' + format(mSize) + ')');
    }
    const rows = mSize[0];
    const columns = mSize[1];
    if (rows !== columns) {
      throw notSquareError('Matrix must be square (size: ' + format(mSize) + ')');
    }
    let data: Scalar[][] = [];
    if (isMatrixValue(b)) {
      const bSize = b.size();
      const bdata = (b as Dense)._data as Scalar[];
      if (bSize.length === 1) {
        if (bSize[0] !== rows) {
          throw new RangeError(VECTOR_LENGTH_MISMATCH);
        }
        for (let i = 0; i < rows; i++) {
          data[i] = [bdata[i]];
        }
        return newDense(DenseMatrix, { data, size: [rows, 1], datatype: b._datatype });
      }
      if (bSize.length === 2) {
        if (bSize[0] !== rows || bSize[1] !== 1) {
          throw new RangeError(VECTOR_LENGTH_MISMATCH);
        }
        if (isDense(b)) {
          if (copy) {
            data = [];
            for (let i = 0; i < rows; i++) {
              data[i] = [(bdata[i] as Scalar[])[0]];
            }
            return newDense(DenseMatrix, { data, size: [rows, 1], datatype: b._datatype });
          }
          return b;
        }
        if (isSparse(b)) {
          for (let i = 0; i < rows; i++) {
            data[i] = [0];
          }
          const values = b._values as Scalar[];
          const index = b._index;
          const ptr = b._ptr;
          for (let k1 = ptr[1], k = ptr[0]; k < k1; k++) {
            const i = index[k];
            data[i][0] = values[k];
          }
          return newDense(DenseMatrix, { data, size: [rows, 1], datatype: b._datatype });
        }
      }
      throw new RangeError(RIGHT_SIDE_DIMENSION_MISMATCH);
    }
    if (Array.isArray(b)) {
      const bsize = arraySize(b);
      if (bsize.length === 1) {
        if (bsize[0] !== rows) {
          throw new RangeError(VECTOR_LENGTH_MISMATCH);
        }
        for (let i = 0; i < rows; i++) {
          data[i] = [b[i]];
        }
        return newDense(DenseMatrix, { data, size: [rows, 1] });
      }
      if (bsize.length === 2) {
        if (bsize[0] !== rows || bsize[1] !== 1) {
          throw new RangeError(VECTOR_LENGTH_MISMATCH);
        }
        for (let i = 0; i < rows; i++) {
          data[i] = [(b[i] as Scalar[])[0]];
        }
        return newDense(DenseMatrix, { data, size: [rows, 1] });
      }
      throw new RangeError(RIGHT_SIDE_DIMENSION_MISMATCH);
    }
    // mathjs falls off the end here; the typed signatures admit no other right-hand side.
    return undefined as unknown as Dense;
  };
}

interface TriangularDependencies {
  typed: Typed;
  matrix: MatrixFn;
  divideScalar: Binary;
  multiplyScalar: Binary;
  subtractScalar: Binary;
  isZero: Test;
  DenseMatrix: DenseCtor;
}

const triangularDependencies = [
  'typed',
  'matrix',
  'divideScalar',
  'multiplyScalar',
  'subtractScalar',
  'isZero',
  'DenseMatrix',
];

const SINGULAR = 'Linear system cannot be solved since matrix is singular';

/** `x || 0` of the mathjs source: a falsy entry (a hole, a 0) reads as the number 0. */
function orZero(value: Scalar): Scalar {
  return value || 0;
}

export const createLsolve: LinalgFactory = /* #__PURE__ */ factory(
  'lsolve',
  triangularDependencies,
  ({
    typed,
    matrix,
    divideScalar,
    multiplyScalar,
    subtractScalar,
    isZero,
    DenseMatrix,
  }: TriangularDependencies) => {
    const solveValidation = createSolveValidation(DenseMatrix);

    function denseForwardSubstitution(m: Dense, b: unknown): Dense {
      const bdata = solveValidation(m, b, true)._data as Scalar[][];
      const rows = m._size[0];
      const columns = m._size[1];
      const x: Scalar[][] = [];
      const mdata = m._data as Scalar[][];
      for (let j = 0; j < columns; j++) {
        const bj = orZero(bdata[j][0]);
        let xj: Scalar;
        if (!isZero(bj)) {
          const vjj = mdata[j][j];
          if (isZero(vjj)) {
            throw new Error(SINGULAR);
          }
          xj = divideScalar(bj, vjj);
          for (let i = j + 1; i < rows; i++) {
            bdata[i] = [subtractScalar(orZero(bdata[i][0]), multiplyScalar(xj, mdata[i][j]))];
          }
        } else {
          xj = 0;
        }
        x[j] = [xj];
      }
      return newDense(DenseMatrix, { data: x, size: [rows, 1] });
    }

    function sparseForwardSubstitution(m: Sparse, b: unknown): Dense {
      const bdata = solveValidation(m, b, true)._data as Scalar[][];
      const rows = m._size[0];
      const columns = m._size[1];
      const values = m._values as Scalar[];
      const index = m._index;
      const ptr = m._ptr;
      const x: Scalar[][] = [];
      for (let j = 0; j < columns; j++) {
        const bj = orZero(bdata[j][0]);
        if (!isZero(bj)) {
          let vjj: Scalar = 0;
          const jValues: Scalar[] = [];
          const jIndices: number[] = [];
          const firstIndex = ptr[j];
          const lastIndex = ptr[j + 1];
          for (let k = firstIndex; k < lastIndex; k++) {
            const i = index[k];
            if (i === j) {
              vjj = values[k];
            } else if (i > j) {
              jValues.push(values[k]);
              jIndices.push(i);
            }
          }
          if (isZero(vjj)) {
            throw new Error(SINGULAR);
          }
          const xj = divideScalar(bj, vjj);
          for (let k = 0, l = jIndices.length; k < l; k++) {
            const i = jIndices[k];
            bdata[i] = [subtractScalar(orZero(bdata[i][0]), multiplyScalar(xj, jValues[k]))];
          }
          x[j] = [xj];
        } else {
          x[j] = [0];
        }
      }
      return newDense(DenseMatrix, { data: x, size: [rows, 1] });
    }

    return typed('lsolve', {
      'SparseMatrix, Array | Matrix': function (m: Sparse, b: unknown) {
        return sparseForwardSubstitution(m, b);
      },
      'DenseMatrix, Array | Matrix': function (m: Dense, b: unknown) {
        return denseForwardSubstitution(m, b);
      },
      'Array, Array | Matrix': function (a: unknown[], b: unknown) {
        const m = matrix(a) as Dense;
        const r = denseForwardSubstitution(m, b);
        return r.valueOf();
      },
    });
  }
);

export const createUsolve: LinalgFactory = /* #__PURE__ */ factory(
  'usolve',
  triangularDependencies,
  ({
    typed,
    matrix,
    divideScalar,
    multiplyScalar,
    subtractScalar,
    isZero,
    DenseMatrix,
  }: TriangularDependencies) => {
    const solveValidation = createSolveValidation(DenseMatrix);

    function denseBackwardSubstitution(m: Dense, b: unknown): Dense {
      const bdata = solveValidation(m, b, true)._data as Scalar[][];
      const rows = m._size[0];
      const columns = m._size[1];
      const x: Scalar[][] = [];
      const mdata = m._data as Scalar[][];
      for (let j = columns - 1; j >= 0; j--) {
        const bj = orZero(bdata[j][0]);
        let xj: Scalar;
        if (!isZero(bj)) {
          const vjj = mdata[j][j];
          if (isZero(vjj)) {
            throw new Error(SINGULAR);
          }
          xj = divideScalar(bj, vjj);
          for (let i = j - 1; i >= 0; i--) {
            bdata[i] = [subtractScalar(orZero(bdata[i][0]), multiplyScalar(xj, mdata[i][j]))];
          }
        } else {
          xj = 0;
        }
        x[j] = [xj];
      }
      return newDense(DenseMatrix, { data: x, size: [rows, 1] });
    }

    function sparseBackwardSubstitution(m: Sparse, b: unknown): Dense {
      const bdata = solveValidation(m, b, true)._data as Scalar[][];
      const rows = m._size[0];
      const columns = m._size[1];
      const values = m._values as Scalar[];
      const index = m._index;
      const ptr = m._ptr;
      const x: Scalar[][] = [];
      for (let j = columns - 1; j >= 0; j--) {
        const bj = orZero(bdata[j][0]);
        if (!isZero(bj)) {
          let vjj: Scalar = 0;
          const jValues: Scalar[] = [];
          const jIndices: number[] = [];
          const firstIndex = ptr[j];
          const lastIndex = ptr[j + 1];
          for (let k = lastIndex - 1; k >= firstIndex; k--) {
            const i = index[k];
            if (i === j) {
              vjj = values[k];
            } else if (i < j) {
              jValues.push(values[k]);
              jIndices.push(i);
            }
          }
          if (isZero(vjj)) {
            throw new Error(SINGULAR);
          }
          const xj = divideScalar(bj, vjj);
          for (let k = 0, l = jIndices.length; k < l; k++) {
            const i = jIndices[k];
            // The sparse backward substitution of mathjs has no `|| 0` here.
            bdata[i] = [subtractScalar(bdata[i][0], multiplyScalar(xj, jValues[k]))];
          }
          x[j] = [xj];
        } else {
          x[j] = [0];
        }
      }
      return newDense(DenseMatrix, { data: x, size: [rows, 1] });
    }

    return typed('usolve', {
      'SparseMatrix, Array | Matrix': function (m: Sparse, b: unknown) {
        return sparseBackwardSubstitution(m, b);
      },
      'DenseMatrix, Array | Matrix': function (m: Dense, b: unknown) {
        return denseBackwardSubstitution(m, b);
      },
      'Array, Array | Matrix': function (a: unknown[], b: unknown) {
        const m = matrix(a) as Dense;
        const r = denseBackwardSubstitution(m, b);
        return r.valueOf();
      },
    });
  }
);

/** The column entries of a sparse column on one side of the diagonal, and the diagonal. */
function sparseColumn(
  m: Sparse,
  i: number,
  forward: boolean
): { Mii: Scalar; iValues: Scalar[]; iIndices: number[] } {
  const values = m._values as Scalar[];
  const index = m._index;
  const ptr = m._ptr;
  const iValues: Scalar[] = [];
  const iIndices: number[] = [];
  const firstIndex = ptr[i];
  const lastIndex = ptr[i + 1];
  let Mii: Scalar = 0;
  if (forward) {
    for (let j = firstIndex; j < lastIndex; j++) {
      const J = index[j];
      if (J === i) {
        Mii = values[j];
      } else if (J > i) {
        iValues.push(values[j]);
        iIndices.push(J);
      }
    }
  } else {
    for (let j = lastIndex - 1; j >= firstIndex; j--) {
      const J = index[j];
      if (J === i) {
        Mii = values[j];
      } else if (J < i) {
        iValues.push(values[j]);
        iIndices.push(J);
      }
    }
  }
  return { Mii, iValues, iIndices };
}

/** Builds `lsolveAll` (forward) or `usolveAll` (backward); the two differ in direction only. */
function createSolveAll(fnName: 'lsolveAll' | 'usolveAll', forward: boolean): LinalgFactory {
  return factory(
    fnName,
    triangularDependencies,
    ({
      typed,
      matrix,
      divideScalar,
      multiplyScalar,
      subtractScalar,
      isZero,
      DenseMatrix,
    }: TriangularDependencies) => {
      const solveValidation = createSolveValidation(DenseMatrix);

      const toColumns = (B: Scalar[][], rows: number): Dense[] =>
        B.map((x) => newDense(DenseMatrix, { data: x.map((e) => [e]), size: [rows, 1] }));

      function denseSubstitution(m: Dense, b_: unknown): Dense[] {
        const B = [(solveValidation(m, b_, true)._data as Scalar[][]).map((e) => e[0])];
        const M = m._data as Scalar[][];
        const rows = m._size[0];
        const columns = m._size[1];
        const step = forward ? 1 : -1;
        for (let i = forward ? 0 : columns - 1; forward ? i < columns : i >= 0; i += step) {
          let L = B.length;
          for (let k = 0; k < L; k++) {
            const b = B[k];
            if (!isZero(M[i][i])) {
              b[i] = divideScalar(b[i], M[i][i]);
              for (let j = i + step; forward ? j < columns : j >= 0; j += step) {
                b[j] = subtractScalar(b[j], multiplyScalar(b[i], M[j][i]));
              }
            } else if (!isZero(b[i])) {
              if (k === 0) {
                return [];
              } else {
                B.splice(k, 1);
                k -= 1;
                L -= 1;
              }
            } else if (k === 0) {
              const bNew = [...b];
              bNew[i] = 1;
              for (let j = i + step; forward ? j < columns : j >= 0; j += step) {
                bNew[j] = subtractScalar(bNew[j], M[j][i]);
              }
              B.push(bNew);
            }
          }
        }
        return toColumns(B, rows);
      }

      function sparseSubstitution(m: Sparse, b_: unknown): Dense[] {
        const B = [(solveValidation(m, b_, true)._data as Scalar[][]).map((e) => e[0])];
        const rows = m._size[0];
        const columns = m._size[1];
        const step = forward ? 1 : -1;
        for (let i = forward ? 0 : columns - 1; forward ? i < columns : i >= 0; i += step) {
          let L = B.length;
          for (let k = 0; k < L; k++) {
            const b = B[k];
            const { Mii, iValues, iIndices } = sparseColumn(m, i, forward);
            if (!isZero(Mii)) {
              b[i] = divideScalar(b[i], Mii);
              for (let j = 0, lastIndex = iIndices.length; j < lastIndex; j++) {
                const J = iIndices[j];
                b[J] = subtractScalar(b[J], multiplyScalar(b[i], iValues[j]));
              }
            } else if (!isZero(b[i])) {
              if (k === 0) {
                return [];
              } else {
                B.splice(k, 1);
                k -= 1;
                L -= 1;
              }
            } else if (k === 0) {
              const bNew = [...b];
              bNew[i] = 1;
              for (let j = 0, lastIndex = iIndices.length; j < lastIndex; j++) {
                const J = iIndices[j];
                bNew[J] = subtractScalar(bNew[J], iValues[j]);
              }
              B.push(bNew);
            }
          }
        }
        return toColumns(B, rows);
      }

      return typed(fnName, {
        'SparseMatrix, Array | Matrix': function (m: Sparse, b: unknown) {
          return sparseSubstitution(m, b);
        },
        'DenseMatrix, Array | Matrix': function (m: Dense, b: unknown) {
          return denseSubstitution(m, b);
        },
        'Array, Array | Matrix': function (a: unknown[], b: unknown) {
          const m = matrix(a) as Dense;
          const R = denseSubstitution(m, b);
          return R.map((r) => r.valueOf());
        },
      });
    }
  );
}

export const createLsolveAll: LinalgFactory = /* #__PURE__ */ createSolveAll('lsolveAll', true);
export const createUsolveAll: LinalgFactory = /* #__PURE__ */ createSolveAll('usolveAll', false);

interface LusolveDependencies {
  typed: Typed;
  matrix: MatrixFn;
  lup: Fn;
  slu: Fn;
  usolve: Fn;
  lsolve: Fn;
  DenseMatrix: DenseCtor;
}

interface Decomposition {
  L: unknown;
  U: unknown;
  p?: number[] | null;
  q?: number[] | null;
}

export const createLusolve: LinalgFactory = /* #__PURE__ */ factory(
  'lusolve',
  ['typed', 'matrix', 'lup', 'slu', 'usolve', 'lsolve', 'DenseMatrix'],
  ({ typed, matrix, lup, slu, usolve, lsolve, DenseMatrix }: LusolveDependencies) => {
    const { csIpvec } = factory_compatBridge.sparseFactories;
    const solveValidation = createSolveValidation(DenseMatrix);

    function toMatrix(a: unknown): Dense | Sparse {
      if (isMatrixValue(a)) {
        return a;
      }
      if (Array.isArray(a)) {
        return matrix(a);
      }
      throw new TypeError('Invalid Matrix LU decomposition');
    }

    function lusolve(
      lArg: unknown,
      uArg: unknown,
      p: number[] | null | undefined,
      q: number[] | null | undefined,
      b: unknown
    ): Dense {
      const l = toMatrix(lArg);
      const u = toMatrix(uArg);
      if (p) {
        const column = solveValidation(l, b, true);
        column._data = csIpvec(p, column._data);
        b = column;
      }
      const y = lsolve(l, b);
      const x = usolve(u, y) as Dense;
      if (q) {
        x._data = csIpvec(q, x._data);
      }
      return x;
    }

    return typed('lusolve', {
      'Array, Array | Matrix': function (a: unknown[], b: unknown) {
        const d = lup(matrix(a)) as Decomposition;
        const x = lusolve(d.L, d.U, d.p, null, b);
        return x.valueOf();
      },
      'DenseMatrix, Array | Matrix': function (a: Dense, b: unknown) {
        const d = lup(a) as Decomposition;
        return lusolve(d.L, d.U, d.p, null, b);
      },
      'SparseMatrix, Array | Matrix': function (a: Sparse, b: unknown) {
        const d = lup(a) as Decomposition;
        return lusolve(d.L, d.U, d.p, null, b);
      },
      'SparseMatrix, Array | Matrix, number, number': function (
        a: Sparse,
        b: unknown,
        order: number,
        threshold: number
      ) {
        const d = slu(a, order, threshold) as Decomposition;
        return lusolve(d.L, d.U, d.p, d.q, b);
      },
      'Object, Array | Matrix': function (d: Decomposition, b: unknown) {
        return lusolve(d.L, d.U, d.p, d.q, b);
      },
    });
  }
);
