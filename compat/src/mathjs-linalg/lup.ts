/**
 * mathjs 15.3.0 `lup` (`function/algebra/decomposition/lup.js`), ported statement for
 * statement: partial pivoting on the largest `abs` in the column, the first one on a tie.
 */
import { clone } from '@danielsimonjr/mathts-core/internal';
import { newDense } from './structure.js';
import {
  factory,
  type LinalgFactory,
  type Binary,
  type Dense,
  type DenseCtor,
  type MatrixFn,
  type Relation,
  type Scalar,
  type SpaLike,
  type Sparse,
  type SparseCtor,
  type Test,
  type Typed,
  type Unary,
} from './types.js';

interface Dependencies {
  typed: Typed;
  matrix: MatrixFn;
  abs: Unary;
  addScalar: Binary;
  divideScalar: Binary;
  multiplyScalar: Binary;
  subtractScalar: Binary;
  larger: Relation;
  isZero: Test;
  unaryMinus: Unary;
  DenseMatrix: DenseCtor;
  SparseMatrix: SparseCtor;
  Spa: new () => SpaLike;
}

/** The result of `lup`. */
export interface LupResult<M> {
  L: M;
  U: M;
  p: number[];
  toString(): string;
}

/** `_getValueIndex` of the mathjs SparseMatrix. */
function getValueIndex(i: number, top: number, bottom: number, index: number[]): number {
  // check row is on the bottom side
  if (bottom - top === 0) {
    return bottom;
  }
  // loop rows [top, bottom[
  for (let r = top; r < bottom; r++) {
    // check we found value index
    if (index[r] === i) {
      return r;
    }
  }
  // we did not find row
  return top;
}

/**
 * `SparseMatrix._swapRows` of mathjs 15.3.0. A row that moves into a column where the other
 * row has no entry is inserted at the index that `_getValueIndex` returns, which is the top
 * of the column, so the entries of a column of L are not sorted by row. The sparse class of
 * the functions package keeps them sorted; the factors of mathjs come out of this order.
 */
function sparseSwapRows(
  x: number,
  y: number,
  columns: number,
  values: Scalar[],
  index: number[],
  ptr: number[]
): void {
  // loop columns
  for (let j = 0; j < columns; j++) {
    // k0 <= k < k1 where k0 = _ptr[j] && k1 = _ptr[j+1]
    const k0 = ptr[j];
    const k1 = ptr[j + 1];
    // find value index @ x
    const kx = getValueIndex(x, k0, k1, index);
    // find value index @ x
    const ky = getValueIndex(y, k0, k1, index);
    // check both rows exist in matrix
    if (kx < k1 && ky < k1 && index[kx] === x && index[ky] === y) {
      // swap values
      const v = values[kx];
      values[kx] = values[ky];
      values[ky] = v;
      // next column
      continue;
    }
    // check x row exist & no y row
    if (kx < k1 && index[kx] === x && (ky >= k1 || index[ky] !== y)) {
      // value @ x
      const vx = values[kx];
      // insert value @ y
      index.splice(ky, 0, y);
      values.splice(ky, 0, vx);
      // remove value @ x (adjust array index if needed)
      index.splice(ky <= kx ? kx + 1 : kx, 1);
      values.splice(ky <= kx ? kx + 1 : kx, 1);
      // next column
      continue;
    }
    // check y row exist & no x row
    if (ky < k1 && index[ky] === y && (kx >= k1 || index[kx] !== x)) {
      // value @ y
      const vy = values[ky];
      // insert value @ x
      index.splice(kx, 0, x);
      values.splice(kx, 0, vy);
      // remove value @ y (adjust array index if needed)
      index.splice(kx <= ky ? ky + 1 : ky, 1);
      values.splice(kx <= ky ? ky + 1 : ky, 1);
    }
  }
}

const name = 'lup';
const dependencies = [
  'typed',
  'matrix',
  'abs',
  'addScalar',
  'divideScalar',
  'multiplyScalar',
  'subtractScalar',
  'larger',
  'isZero',
  'unaryMinus',
  'DenseMatrix',
  'SparseMatrix',
  'Spa',
];

export const createLup: LinalgFactory = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    matrix,
    abs,
    addScalar,
    divideScalar,
    multiplyScalar,
    subtractScalar,
    larger,
    isZero,
    unaryMinus,
    DenseMatrix,
    SparseMatrix,
    Spa,
  }: Dependencies) => {
    function describe(this: LupResult<Dense | Sparse>): string {
      return 'L: ' + this.L.toString() + '\nU: ' + this.U.toString() + '\nP: ' + this.p;
    }

    function denseLUP(m: Dense): LupResult<Dense> {
      const rows = m._size[0];
      const columns = m._size[1];
      let n = Math.min(rows, columns);
      const data = clone(m._data) as Scalar[][];
      const ldata: Scalar[][] = [];
      const lsize = [rows, n];
      const udata: Scalar[][] = [];
      const usize = [n, columns];
      let i: number, j: number, k: number;
      const p: number[] = [];
      for (i = 0; i < rows; i++) {
        p[i] = i;
      }
      for (j = 0; j < columns; j++) {
        if (j > 0) {
          for (i = 0; i < rows; i++) {
            const min = Math.min(i, j);
            let s: Scalar = 0;
            for (k = 0; k < min; k++) {
              s = addScalar(s, multiplyScalar(data[i][k], data[k][j]));
            }
            data[i][j] = subtractScalar(data[i][j], s);
          }
        }
        let pi = j;
        let pabsv: Scalar = 0;
        let vjj: Scalar = 0;
        for (i = j; i < rows; i++) {
          const v = data[i][j];
          const absv = abs(v);
          if (larger(absv, pabsv)) {
            pi = i;
            pabsv = absv;
            vjj = v;
          }
        }
        if (j !== pi) {
          p[j] = [p[pi], (p[pi] = p[j])][0];
          DenseMatrix._swapRows(j, pi, data);
        }
        if (j < rows) {
          for (i = j + 1; i < rows; i++) {
            const vij = data[i][j];
            if (!isZero(vij)) {
              data[i][j] = divideScalar(data[i][j], vjj);
            }
          }
        }
      }
      for (j = 0; j < columns; j++) {
        for (i = 0; i < rows; i++) {
          if (j === 0) {
            if (i < columns) {
              udata[i] = [];
            }
            ldata[i] = [];
          }
          if (i < j) {
            if (i < columns) {
              udata[i][j] = data[i][j];
            }
            if (j < rows) {
              ldata[i][j] = 0;
            }
            continue;
          }
          if (i === j) {
            if (i < columns) {
              udata[i][j] = data[i][j];
            }
            if (j < rows) {
              ldata[i][j] = 1;
            }
            continue;
          }
          if (i < columns) {
            udata[i][j] = 0;
          }
          if (j < rows) {
            ldata[i][j] = data[i][j];
          }
        }
      }
      const l = newDense(DenseMatrix, { data: ldata, size: lsize });
      const u = newDense(DenseMatrix, { data: udata, size: usize });
      const pv: number[] = [];
      for (i = 0, n = p.length; i < n; i++) {
        pv[p[i]] = i;
      }
      return { L: l, U: u, p: pv, toString: describe };
    }

    function sparseLUP(m: Sparse): LupResult<Sparse> {
      const rows = m._size[0];
      const columns = m._size[1];
      const n = Math.min(rows, columns);
      const values = m._values as Scalar[];
      const index = m._index;
      const ptr = m._ptr;
      const lvalues: Scalar[] = [];
      const lindex: number[] = [];
      const lptr: number[] = [];
      const lsize = [rows, n];
      const uvalues: Scalar[] = [];
      const uindex: number[] = [];
      const uptr: number[] = [];
      const usize = [n, columns];
      let i: number, j: number, k: number;
      const pvCo: number[] = [];
      const pvOc: number[] = [];
      for (i = 0; i < rows; i++) {
        pvCo[i] = i;
        pvOc[i] = i;
      }
      const swapIndeces = function (x: number, y: number): void {
        const kx = pvOc[x];
        const ky = pvOc[y];
        pvCo[kx] = y;
        pvCo[ky] = x;
        pvOc[x] = ky;
        pvOc[y] = kx;
      };
      const loop = function (): void {
        const spa = new Spa();
        if (j < rows) {
          lptr.push(lvalues.length);
          lvalues.push(1);
          lindex.push(j);
        }
        uptr.push(uvalues.length);
        const k0 = ptr[j];
        const k1 = ptr[j + 1];
        for (k = k0; k < k1; k++) {
          i = index[k];
          spa.set(pvCo[i], values[k]);
        }
        if (j > 0) {
          spa.forEach(0, j - 1, function (k, vkj) {
            SparseMatrix._forEachRow(k, lvalues, lindex, lptr, function (i, vik) {
              if (i > k) {
                spa.accumulate(i, unaryMinus(multiplyScalar(vik, vkj)));
              }
            });
          });
        }
        let pi = j;
        let vjj = spa.get(j);
        let pabsv = abs(vjj);
        spa.forEach(j + 1, rows - 1, function (x, v) {
          const absv = abs(v);
          if (larger(absv, pabsv)) {
            pi = x;
            pabsv = absv;
            vjj = v;
          }
        });
        if (j !== pi) {
          sparseSwapRows(j, pi, lsize[1], lvalues, lindex, lptr);
          sparseSwapRows(j, pi, usize[1], uvalues, uindex, uptr);
          spa.swap(j, pi);
          swapIndeces(j, pi);
        }
        spa.forEach(0, rows - 1, function (x, v) {
          if (x <= j) {
            uvalues.push(v);
            uindex.push(x);
          } else {
            v = divideScalar(v, vjj);
            if (!isZero(v)) {
              lvalues.push(v);
              lindex.push(x);
            }
          }
        });
      };
      for (j = 0; j < columns; j++) {
        loop();
      }
      uptr.push(uvalues.length);
      lptr.push(lvalues.length);
      return {
        L: new SparseMatrix({ values: lvalues, index: lindex, ptr: lptr, size: lsize }),
        U: new SparseMatrix({ values: uvalues, index: uindex, ptr: uptr, size: usize }),
        p: pvCo,
        toString: describe,
      };
    }

    return typed(name, {
      DenseMatrix: function (m: Dense) {
        return denseLUP(m);
      },
      SparseMatrix: function (m: Sparse) {
        return sparseLUP(m);
      },
      Array: function (a: unknown[]) {
        const m = matrix(a) as Dense;
        const r = denseLUP(m);
        return { L: r.L.valueOf(), U: r.U.valueOf(), p: r.p };
      },
    });
  }
);
