/**
 * mathjs 15.3.0 `multiply` (`function/arithmetic/multiply.js`) with its two matrix-scalar
 * algorithms (`matAlgo11xS0s`, `matAlgo14xDs`), ported statement for statement.
 *
 * The digits of a matrix product follow from the summation order: mathjs starts each sum
 * with the first product and adds the others in index order (so `0 * -1` leaves a `-0`), and
 * a sparse product keeps the entries of a column in the order in which they were first
 * touched. The native product uses a different order, so the port keeps the mathjs loops,
 * including the datatype dispatch (`typed.find` on a declared datatype).
 */
import { arraySize, deepMapArray } from '@danielsimonjr/mathts-core/internal';
import { nativeNumberProduct } from './native-multiply.js';
import { newDense } from './structure.js';
import {
  factory,
  type LinalgFactory,
  isMatrixValue,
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

interface MultiplyDependencies {
  typed: Typed;
  matrix: MatrixFn;
  addScalar: Binary;
  multiplyScalar: Binary;
  isZero: Test;
  dot: Binary;
  DenseMatrix: DenseCtor;
}

type DenseWithFactory = Dense & {
  createDenseMatrix(init: { data: unknown[]; size: number[]; datatype?: string }): Dense;
};

type SparseWithZero = Sparse & { isZero?: Test; zero?: Scalar };

/** `a._datatype || a.getDataType()` of a DenseMatrix. */
function denseType(a: Dense): string | undefined {
  return a._datatype || a.getDataType();
}

/**
 * `a._datatype || a._data === undefined ? a._datatype : a.getDataType()` of a SparseMatrix:
 * the conditional binds looser than `||`, and a SparseMatrix has no `_data`, so the declared
 * datatype is what mathjs reads.
 */
function sparseType(a: Sparse): string | undefined {
  return a._datatype || Reflect.get(a, '_data') === undefined ? a._datatype : a.getDataType();
}

function bothTyped(adt: unknown, bdt: unknown): boolean {
  return typeof adt === 'string' && adt !== 'mixed' && typeof bdt === 'string' && bdt !== 'mixed';
}

/** mathjs `matAlgo14xDs`: a DenseMatrix and a scalar, entry by entry. */
export function createMatAlgo14xDs(typed: Typed, DenseMatrix: DenseCtor) {
  return function matAlgo14xDs(a: Dense, bArg: Scalar, callback: Fn, inverse: boolean): Dense {
    let b = bArg;
    // a arrays
    const adt = a._datatype;
    // callback signature to use
    let cf = callback;

    // process data types
    if (typeof adt === 'string') {
      // convert b to the same datatype
      b = typed.convert(b, adt);
      // callback
      cf = typed.find(callback, [adt, adt]);
    }

    // `a.map(callback, false, true)` of mathjs: the unary map calls the callback on every
    // entry and lets its error through unchanged.
    const data = deepMapArray(
      a._data,
      inverse ? (v: Scalar) => cf(b, v) : (v: Scalar) => cf(v, b),
      true
    ) as unknown[];
    return newDense(DenseMatrix, { data, size: a._size.slice(), datatype: adt });
  };
}

/** mathjs `matAlgo11xS0s`: a SparseMatrix and a scalar, where `f(Sij, b)` of a zero is zero. */
export function createMatAlgo11xS0s(typed: Typed, isZeroScalar: Test) {
  return function matAlgo11xS0s(
    s: SparseWithZero,
    b: Scalar,
    callback: Fn,
    inverse: boolean
  ): Sparse {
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
    // The native bridge tests exact zero. Untyped results use the live mathjs tolerances.
    const isZ: Test = adt && typeof s.isZero === 'function' ? s.isZero : isZeroScalar;
    // callback signature to use
    let cf = callback;

    // process data types
    if (typeof adt === 'string') {
      // datatype
      dt = adt;
      const zero = s.zero ?? typed.convert(0, adt);
      // callback
      if (inverse) {
        cf = typed.resolve(callback, [b, zero]).implementation;
      } else {
        cf = typed.resolve(callback, [zero, b]).implementation;
      }
    }

    // result arrays
    const cvalues: Scalar[] = [];
    const cindex: number[] = [];
    const cptr: number[] = [];

    // loop columns
    for (let j = 0; j < columns; j++) {
      // initialize ptr
      cptr[j] = cindex.length;
      // values in j
      for (let k0 = aptr[j], k1 = aptr[j + 1], k = k0; k < k1; k++) {
        // row
        const i = aindex[k];
        // invoke callback
        const v = inverse ? cf(b, avalues[k]) : cf(avalues[k], b);
        // check value is zero
        if (!isZ(v)) {
          // push index & value
          cindex.push(i);
          cvalues.push(v);
        }
      }
    }
    // update ptr
    cptr[columns] = cindex.length;

    // return sparse matrix
    return s.createSparseMatrix({
      values: cvalues,
      index: cindex,
      ptr: cptr,
      size: [rows, columns],
      datatype: dt,
    });
  };
}

export const createMultiply: LinalgFactory = /* #__PURE__ */ factory(
  'multiply',
  ['typed', 'matrix', 'addScalar', 'multiplyScalar', 'isZero', 'dot', 'DenseMatrix'],
  ({
    typed,
    matrix,
    addScalar,
    multiplyScalar,
    isZero,
    dot,
    DenseMatrix,
  }: MultiplyDependencies) => {
    const matAlgo11xS0s = createMatAlgo11xS0s(typed, isZero);
    const matAlgo14xDs = createMatAlgo14xDs(typed, DenseMatrix);

    function validateMatrixDimensions(size1: number[], size2: number[]): void {
      // check left operand dimensions
      switch (size1.length) {
        case 1:
          // check size2
          switch (size2.length) {
            case 1:
              // Vector x Vector
              if (size1[0] !== size2[0]) {
                // throw error
                throw new RangeError(
                  'Dimension mismatch in multiplication. Vectors must have the same length'
                );
              }
              break;
            case 2:
              // Vector x Matrix
              if (size1[0] !== size2[0]) {
                // throw error
                throw new RangeError(
                  'Dimension mismatch in multiplication. Vector length (' +
                    size1[0] +
                    ') must match Matrix rows (' +
                    size2[0] +
                    ')'
                );
              }
              break;
            default:
              throw new Error(
                'Can only multiply a 1 or 2 dimensional matrix (Matrix B has ' +
                  size2.length +
                  ' dimensions)'
              );
          }
          break;
        case 2:
          // check size2
          switch (size2.length) {
            case 1:
              // Matrix x Vector
              if (size1[1] !== size2[0]) {
                // throw error
                throw new RangeError(
                  'Dimension mismatch in multiplication. Matrix columns (' +
                    size1[1] +
                    ') must match Vector length (' +
                    size2[0] +
                    ')'
                );
              }
              break;
            case 2:
              // Matrix x Matrix
              if (size1[1] !== size2[0]) {
                // throw error
                throw new RangeError(
                  'Dimension mismatch in multiplication. Matrix A columns (' +
                    size1[1] +
                    ') must match Matrix B rows (' +
                    size2[0] +
                    ')'
                );
              }
              break;
            default:
              throw new Error(
                'Can only multiply a 1 or 2 dimensional matrix (Matrix B has ' +
                  size2.length +
                  ' dimensions)'
              );
          }
          break;
        default:
          throw new Error(
            'Can only multiply a 1 or 2 dimensional matrix (Matrix A has ' +
              size1.length +
              ' dimensions)'
          );
      }
    }

    /** C = A * B, two vectors. */
    function multiplyVectorVector(a: Dense, b: Dense, n: number): Scalar {
      // check empty vector
      if (n === 0) {
        throw new Error('Cannot multiply two empty vectors');
      }
      return dot(a, b);
    }

    /** C = A * B, a row vector and a DenseMatrix. */
    function multiplyVectorDenseMatrix(a: DenseWithFactory, b: Dense): Dense {
      // a dense
      const adata = a._data as Scalar[];
      const asize = a._size;
      const adt = denseType(a);
      // b dense
      const bdata = b._data as Scalar[][];
      const bsize = b._size;
      const bdt = denseType(b);
      // rows & columns
      const alength = asize[0];
      const bcolumns = bsize[1];

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [adt, bdt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          focusAddition = false;
        }
      }

      // result
      const c: Scalar[] = [];

      // loop matrix columns
      for (let j = 0; j < bcolumns; j++) {
        // sum (do not initialize it with zero)
        let sum = mf(adata[0], bdata[0][j]);
        // loop vector
        for (let i = 1; i < alength; i++) {
          // multiply & accumulate
          const prod = mf(adata[i], bdata[i][j]);
          if (focusAddition) {
            af = typed.resolve(addScalar, [sum, prod]).implementation;
            focusAddition = false;
          }
          sum = af(sum, prod);
        }
        c[j] = sum;
      }

      // return matrix
      return a.createDenseMatrix({
        data: c,
        size: [bcolumns],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });
    }

    /** C = A * B, a row vector and a Matrix. */
    function multiplyVectorMatrix(a: DenseWithFactory, b: Dense | Sparse): Dense {
      // process storage
      if (b.storage() !== 'dense') {
        throw new Error('Support for SparseMatrix not implemented');
      }
      return multiplyVectorDenseMatrix(a, b as Dense);
    }

    /** C = A * B, a DenseMatrix and a column vector. */
    function multiplyDenseMatrixVector(a: DenseWithFactory, b: Dense): Dense {
      // a dense
      const adata = a._data as Scalar[][];
      const asize = a._size;
      const adt = denseType(a);
      // b dense
      const bdata = b._data as Scalar[];
      const bdt = denseType(b);
      // rows & columns
      const arows = asize[0];
      const acolumns = asize[1];

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [adt, bdt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          focusAddition = false;
        }
      }

      // result
      const c: Scalar[] = [];

      // loop matrix a rows
      for (let i = 0; i < arows; i++) {
        // current row
        const row = adata[i];
        // sum (do not initialize it with zero)
        let sum = mf(row[0], bdata[0]);
        // loop matrix a columns
        for (let j = 1; j < acolumns; j++) {
          // multiply & accumulate
          const prod = mf(row[j], bdata[j]);
          if (focusAddition) {
            af = typed.resolve(addScalar, [sum, prod]).implementation;
            focusAddition = false;
          }
          sum = af(sum, prod);
        }
        c[i] = sum;
      }

      // return matrix
      return a.createDenseMatrix({
        data: c,
        size: [arows],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });
    }

    /** C = A * B, two DenseMatrix. */
    function multiplyDenseMatrixDenseMatrix(a: DenseWithFactory, b: Dense): Dense {
      // a dense
      const adata = a._data as Scalar[][];
      const asize = a._size;
      const adt = denseType(a);
      // b dense
      const bdata = b._data as Scalar[][];
      const bsize = b._size;
      const bdt = denseType(b);
      // rows & columns
      const arows = asize[0];
      const acolumns = asize[1];
      const bcolumns = bsize[1];

      // number entries: the native product (see native-multiply.ts)
      if ((adt === undefined || adt === 'number') && (bdt === undefined || bdt === 'number')) {
        const native = nativeNumberProduct(adata, bdata);
        if (native !== undefined) {
          return a.createDenseMatrix({
            data: native,
            size: [arows, bcolumns],
            datatype: adt === a._datatype && bdt === b._datatype && adt === bdt ? adt : undefined,
          });
        }
      }

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [adt, bdt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          focusAddition = false;
        }
      }

      // result
      const c: Scalar[][] = [];

      // loop matrix a rows
      for (let i = 0; i < arows; i++) {
        // current row
        const row = adata[i];
        // initialize row array
        c[i] = [];
        // loop matrix b columns
        for (let j = 0; j < bcolumns; j++) {
          // sum (avoid initializing sum to zero)
          let sum = mf(row[0], bdata[0][j]);
          // loop matrix a columns
          for (let x = 1; x < acolumns; x++) {
            // multiply & accumulate
            const prod = mf(row[x], bdata[x][j]);
            if (focusAddition) {
              af = typed.resolve(addScalar, [sum, prod]).implementation;
              focusAddition = false;
            }
            sum = af(sum, prod);
          }
          c[i][j] = sum;
        }
      }

      // return matrix
      return a.createDenseMatrix({
        data: c,
        size: [arows, bcolumns],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });
    }

    /** C = A * B, a DenseMatrix and a SparseMatrix. */
    function multiplyDenseMatrixSparseMatrix(a: Dense, b: Sparse): Sparse {
      // a dense
      const adata = a._data as Scalar[][];
      const asize = a._size;
      const adt = denseType(a);
      // b sparse
      const bvalues = b._values;
      const bindex = b._index;
      const bptr = b._ptr;
      const bsize = b._size;
      const bdt = sparseType(b);
      // validate b matrix
      if (!bvalues) {
        throw new Error('Cannot multiply Dense Matrix times Pattern only Matrix');
      }
      // rows & columns
      const arows = asize[0];
      const bcolumns = bsize[1];

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;
      // zero test
      let isZ: Fn = isZero;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [adt, bdt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          isZ = typed.find(isZero, [dt]);
          focusAddition = false;
        }
      }

      // result
      const cvalues: Scalar[] = [];
      const cindex: number[] = [];
      const cptr: number[] = [];
      // c matrix
      const c = b.createSparseMatrix({
        values: cvalues,
        index: cindex,
        ptr: cptr,
        size: [arows, bcolumns],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });

      // loop b columns
      for (let jb = 0; jb < bcolumns; jb++) {
        // update ptr
        cptr[jb] = cindex.length;
        // indeces in column jb
        const kb0 = bptr[jb];
        const kb1 = bptr[jb + 1];
        // do not process column jb if no data exists
        if (kb1 > kb0) {
          // last row mark processed
          let last = 0;
          // loop a rows
          for (let i = 0; i < arows; i++) {
            // column mark
            const mark = i + 1;
            // C[i, jb]
            let cij: Scalar;
            // loop b values in column jb
            for (let kb = kb0; kb < kb1; kb++) {
              // row
              const ib = bindex[kb];
              // check value has been initialized
              if (last !== mark) {
                // first value in column jb
                cij = mf(adata[i][ib], bvalues[kb]);
                // update mark
                last = mark;
              } else {
                // accumulate value
                const prod = mf(adata[i][ib], bvalues[kb]);
                if (focusAddition) {
                  af = typed.resolve(addScalar, [cij, prod]).implementation;
                  focusAddition = false;
                }
                cij = af(cij, prod);
              }
            }
            // check column has been processed and value != 0
            if (last === mark && !isZ(cij)) {
              // push row & value
              cindex.push(i);
              cvalues.push(cij);
            }
          }
        }
      }
      // update ptr
      cptr[bcolumns] = cindex.length;

      // return sparse matrix
      return c;
    }

    /** C = A * B, a SparseMatrix and a column vector. */
    function multiplySparseMatrixVector(a: Sparse, b: Dense): Sparse {
      // a sparse
      const avalues = a._values;
      const aindex = a._index;
      const aptr = a._ptr;
      const adt = sparseType(a);
      // validate a matrix
      if (!avalues) {
        throw new Error('Cannot multiply Pattern only Matrix times Dense Matrix');
      }
      // b dense
      const bdata = b._data as Scalar[];
      const bdt = denseType(b);
      // rows & columns
      const arows = a._size[0];
      const brows = b._size[0];
      // result
      const cvalues: Scalar[] = [];
      const cindex: number[] = [];
      const cptr: number[] = [];

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;
      // zero test
      let isZ: Fn = isZero;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [bdt, adt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          isZ = typed.find(isZero, [dt]);
          focusAddition = false;
        }
      }

      // workspace
      const x: Scalar[] = [];
      // vector with marks indicating a value x[i] exists in a given column
      const w: boolean[] = [];

      // update ptr
      cptr[0] = 0;
      // rows in b
      for (let ib = 0; ib < brows; ib++) {
        // b[ib]
        const vbi = bdata[ib];
        // check b[ib] != 0, avoid loops
        if (!isZ(vbi)) {
          // A values & index in ib column
          for (let ka0 = aptr[ib], ka1 = aptr[ib + 1], ka = ka0; ka < ka1; ka++) {
            // a row
            const ia = aindex[ka];
            // check value exists in current j
            if (!w[ia]) {
              // ia is new entry in j
              w[ia] = true;
              // add i to pattern of C
              cindex.push(ia);
              // x(ia) = A
              x[ia] = mf(vbi, avalues[ka]);
            } else {
              // i exists in C already
              const prod = mf(vbi, avalues[ka]);
              if (focusAddition) {
                af = typed.resolve(addScalar, [x[ia], prod]).implementation;
                focusAddition = false;
              }
              x[ia] = af(x[ia], prod);
            }
          }
        }
      }
      // copy values from x to column jb of c
      for (let p1 = cindex.length, p = 0; p < p1; p++) {
        // row
        const ic = cindex[p];
        // copy value
        cvalues[p] = x[ic];
      }
      // update ptr
      cptr[1] = cindex.length;

      // matrix to return
      return a.createSparseMatrix({
        values: cvalues,
        index: cindex,
        ptr: cptr,
        size: [arows, 1],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });
    }

    /** C = A * B, a SparseMatrix and a DenseMatrix. */
    function multiplySparseMatrixDenseMatrix(a: Sparse, b: Dense): Sparse {
      // a sparse
      const avalues = a._values;
      const aindex = a._index;
      const aptr = a._ptr;
      const adt = sparseType(a);
      // validate a matrix
      if (!avalues) {
        throw new Error('Cannot multiply Pattern only Matrix times Dense Matrix');
      }
      // b dense
      const bdata = b._data as Scalar[][];
      const bdt = denseType(b);
      // rows & columns
      const arows = a._size[0];
      const brows = b._size[0];
      const bcolumns = b._size[1];

      // process data types
      if (bothTyped(adt, bdt)) {
        // mathjs 15.3.0 looks the signature up before its `dt` has a value
        // (`typed.find(multiplyScalar, [dt, dt])` with `dt` undefined), and that lookup throws
        // for every typed pair. The rest of its datatype branch (the typed `addScalar`,
        // `isZero` and the result datatype) is never reached, so it is not ported: the product
        // below always runs on the generic scalar functions and has no datatype.
        typed.find(multiplyScalar, [undefined, undefined]);
      }

      // result
      const cvalues: Scalar[] = [];
      const cindex: number[] = [];
      const cptr: number[] = [];
      // c matrix
      const c = a.createSparseMatrix({
        values: cvalues,
        index: cindex,
        ptr: cptr,
        size: [arows, bcolumns],
        datatype: undefined,
      });

      // workspace
      const x: Scalar[] = [];
      // vector with marks indicating a value x[i] exists in a given column
      const w: number[] = [];

      // loop b columns
      for (let jb = 0; jb < bcolumns; jb++) {
        // update ptr
        cptr[jb] = cindex.length;
        // mark in workspace for current column
        const mark = jb + 1;
        // rows in jb
        for (let ib = 0; ib < brows; ib++) {
          // b[ib, jb]
          const vbij = bdata[ib][jb];
          // check b[ib, jb] != 0, avoid loops
          if (!isZero(vbij)) {
            // A values & index in ib column
            for (let ka0 = aptr[ib], ka1 = aptr[ib + 1], ka = ka0; ka < ka1; ka++) {
              // a row
              const ia = aindex[ka];
              // check value exists in current j
              if (w[ia] !== mark) {
                // ia is new entry in j
                w[ia] = mark;
                // add i to pattern of C
                cindex.push(ia);
                // x(ia) = A
                x[ia] = multiplyScalar(vbij, avalues[ka]);
              } else {
                // i exists in C already
                x[ia] = addScalar(x[ia], multiplyScalar(vbij, avalues[ka]));
              }
            }
          }
        }
        // copy values from x to column jb of c
        for (let p0 = cptr[jb], p1 = cindex.length, p = p0; p < p1; p++) {
          // row
          const ic = cindex[p];
          // copy value
          cvalues[p] = x[ic];
        }
      }
      // update ptr
      cptr[bcolumns] = cindex.length;

      // return sparse matrix
      return c;
    }

    /** C = A * B, two SparseMatrix. */
    function multiplySparseMatrixSparseMatrix(a: Sparse, b: Sparse): Sparse {
      // a sparse
      const avalues = a._values;
      const aindex = a._index;
      const aptr = a._ptr;
      const adt = sparseType(a);
      // b sparse
      const bvalues = b._values;
      const bindex = b._index;
      const bptr = b._ptr;
      const bdt = sparseType(b);

      // rows & columns
      const arows = a._size[0];
      const bcolumns = b._size[1];
      // flag indicating both matrices (a & b) contain data
      const values = avalues && bvalues;

      // datatype
      let dt: string | undefined;
      // addScalar signature to use
      let af: Fn = addScalar;
      let focusAddition = false;
      // multiplyScalar signature to use
      let mf: Fn = multiplyScalar;

      // process data types
      if (bothTyped(adt, bdt)) {
        // find signatures that matches (dt, dt)
        mf = typed.find(multiplyScalar, [bdt, adt]);
        focusAddition = true;
        if (adt === bdt) {
          // datatype
          dt = adt;
          af = typed.find(addScalar, [dt, dt]);
          focusAddition = false;
        }
      }

      // result
      const cvalues: Scalar[] | undefined = values ? [] : undefined;
      const cindex: number[] = [];
      const cptr: number[] = [];
      // c matrix
      const c = a.createSparseMatrix({
        values: cvalues,
        index: cindex,
        ptr: cptr,
        size: [arows, bcolumns],
        datatype: adt === a._datatype && bdt === b._datatype ? dt : undefined,
      });

      // workspace
      const x: Scalar[] = [];
      // vector with marks indicating a value x[i] exists in a given column
      const w: number[] = [];
      // variables
      let ka: number, ka0: number, ka1: number, kb: number, kb0: number, kb1: number;
      let ia: number, ib: number;
      // loop b columns
      for (let jb = 0; jb < bcolumns; jb++) {
        // update ptr
        cptr[jb] = cindex.length;
        // mark in workspace for current column
        const mark = jb + 1;
        // B values & index in j
        for (kb0 = bptr[jb], kb1 = bptr[jb + 1], kb = kb0; kb < kb1; kb++) {
          // b row
          ib = bindex[kb];
          // check we need to process values
          if (avalues && bvalues) {
            // loop values in a[:,ib]
            for (ka0 = aptr[ib], ka1 = aptr[ib + 1], ka = ka0; ka < ka1; ka++) {
              // row
              ia = aindex[ka];
              // check value exists in current j
              if (w[ia] !== mark) {
                // ia is new entry in j
                w[ia] = mark;
                // add i to pattern of C
                cindex.push(ia);
                // x(ia) = A
                x[ia] = mf(bvalues[kb], avalues[ka]);
              } else {
                // i exists in C already
                const prod = mf(bvalues[kb], avalues[ka]);
                if (focusAddition) {
                  af = typed.resolve(addScalar, [x[ia], prod]).implementation;
                  focusAddition = false;
                }
                x[ia] = af(x[ia], prod);
              }
            }
          } else {
            // loop values in a[:,ib]
            for (ka0 = aptr[ib], ka1 = aptr[ib + 1], ka = ka0; ka < ka1; ka++) {
              // row
              ia = aindex[ka];
              // check value exists in current j
              if (w[ia] !== mark) {
                // ia is new entry in j
                w[ia] = mark;
                // add i to pattern of C
                cindex.push(ia);
              }
            }
          }
        }
        // check we need to process matrix values (pattern matrix)
        if (cvalues) {
          // copy values from x to column jb of c
          for (let p0 = cptr[jb], p1 = cindex.length, p = p0; p < p1; p++) {
            // row
            const ic = cindex[p];
            // copy value
            cvalues[p] = x[ic];
          }
        }
      }
      // update ptr
      cptr[bcolumns] = cindex.length;

      // return sparse matrix
      return c;
    }

    const multiplyMatrixVector = typed('_multiplyMatrixVector', {
      'DenseMatrix, any': multiplyDenseMatrixVector,
      'SparseMatrix, any': multiplySparseMatrixVector,
    });

    const multiplyMatrixMatrix = typed('_multiplyMatrixMatrix', {
      'DenseMatrix, DenseMatrix': multiplyDenseMatrixDenseMatrix,
      'DenseMatrix, SparseMatrix': multiplyDenseMatrixSparseMatrix,
      'SparseMatrix, DenseMatrix': multiplySparseMatrixDenseMatrix,
      'SparseMatrix, SparseMatrix': multiplySparseMatrixSparseMatrix,
    });

    return typed('multiply', multiplyScalar, {
      // we extend the signatures of multiplyScalar with signatures dealing with matrices

      'Array, Array': typed.referTo(
        'Matrix, Matrix',
        (selfMM: Fn) => (x: unknown[], y: unknown[]) => {
          // check dimensions
          validateMatrixDimensions(arraySize(x), arraySize(y));

          // use dense matrix implementation
          const m = selfMM(matrix(x), matrix(y));
          // return array or scalar
          return isMatrixValue(m) ? m.valueOf() : m;
        }
      ),

      'Matrix, Matrix': function (x: Dense | Sparse, y: Dense | Sparse) {
        // dimensions
        const xsize = x.size();
        const ysize = y.size();

        // check dimensions
        validateMatrixDimensions(xsize, ysize);

        // process dimensions
        if (xsize.length === 1) {
          // process y dimensions
          if (ysize.length === 1) {
            // Vector * Vector
            return multiplyVectorVector(x as Dense, y as Dense, xsize[0]);
          }
          // Vector * Matrix
          return multiplyVectorMatrix(x as DenseWithFactory, y);
        }
        // process y dimensions
        if (ysize.length === 1) {
          // Matrix * Vector
          return multiplyMatrixVector(x, y);
        }
        // Matrix * Matrix
        return multiplyMatrixMatrix(x, y);
      },

      'Matrix, Array': typed.referTo(
        'Matrix,Matrix',
        (selfMM: Fn) => (x: Dense | Sparse, y: unknown[]) => selfMM(x, matrix(y))
      ),

      'Array, Matrix': typed.referToSelf((self) => (x: unknown[], y: Dense | Sparse) => {
        // use Matrix * Matrix implementation
        return self(matrix(x, y.storage()), y);
      }),

      'SparseMatrix, any': function (x: Sparse, y: Scalar) {
        return matAlgo11xS0s(x, y, multiplyScalar, false);
      },

      'DenseMatrix, any': function (x: Dense, y: Scalar) {
        return matAlgo14xDs(x, y, multiplyScalar, false);
      },

      'any, SparseMatrix': function (x: Scalar, y: Sparse) {
        return matAlgo11xS0s(y, x, multiplyScalar, true);
      },

      'any, DenseMatrix': function (x: Scalar, y: Dense) {
        return matAlgo14xDs(y, x, multiplyScalar, true);
      },

      'Array, any': function (x: unknown[], y: Scalar) {
        // use matrix implementation
        return matAlgo14xDs(matrix(x) as Dense, y, multiplyScalar, false).valueOf();
      },

      'any, Array': function (x: Scalar, y: unknown[]) {
        // use matrix implementation
        return matAlgo14xDs(matrix(y) as Dense, x, multiplyScalar, true).valueOf();
      },

      'any, any': multiplyScalar,

      'any, any, ...any': typed.referToSelf((self) => (x: unknown, y: unknown, rest: unknown[]) => {
        let result = self(x, y);

        for (let i = 0; i < rest.length; i++) {
          result = self(result, rest[i]);
        }

        return result;
      }),
    });
  }
);
