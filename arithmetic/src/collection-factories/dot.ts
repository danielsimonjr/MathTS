import { orderedDenseDot, orderedSparseDot } from './dot-traversal.js';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isMatrix } = factoryChecks;
import { pairwiseDot } from '@danielsimonjr/mathts-core';

/** A scalar implementation resolved from a typed-function (e.g. via typed.find) */
type ScalarFn = (...args: unknown[]) => unknown;

/** True when every element is a plain JS number (so pairwiseDot's real arithmetic applies). */
function _isFlatNumbers(arr: unknown[]): arr is number[] {
  for (let i = 0; i < arr.length; i++) {
    if (typeof arr[i] !== 'number') return false;
  }
  return true;
}

interface DenseMatrix {
  _data: unknown[] | unknown[][];
  _size: number[];
  _datatype?: string;
  storage(): 'dense';
  size(): number[];
  getDataType(): string;
  valueOf(): unknown[] | unknown[][];
}

interface SparseMatrix {
  _values?: unknown[];
  _index?: number[];
  _ptr?: number[];
  _size: number[];
  _datatype?: string;
  _data?: unknown;
  storage(): 'sparse';
  size(): number[];
  getDataType(): string;
  valueOf(): unknown[] | unknown[][];
}

type Matrix = DenseMatrix | SparseMatrix;

interface Dependencies {
  typed: TypedFunction;
  addScalar: TypedFunction;
  multiplyScalar: TypedFunction;
  conj: TypedFunction;
  size: TypedFunction;
}

const name = 'dot';
const dependencies = ['typed', 'addScalar', 'multiplyScalar', 'conj', 'size'];

export const createDot = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, addScalar, multiplyScalar, conj, size }: Dependencies) => {
    /**
     * Calculate the dot product of two vectors. The dot product of
     * `A = [a1, a2, ..., an]` and `B = [b1, b2, ..., bn]` is defined as:
     *
     *    dot(A, B) = conj(a1) * b1 + conj(a2) * b2 + ... + conj(an) * bn
     *
     * Syntax:
     *
     *    math.dot(x, y)
     *
     * Examples:
     *
     *    math.dot([2, 4, 1], [2, 2, 3])       // returns number 15
     *    math.multiply([2, 4, 1], [2, 2, 3])  // returns number 15
     *
     * See also:
     *
     *    multiply, cross
     *
     * @param  {Array | Matrix} x     First vector
     * @param  {Array | Matrix} y     Second vector
     * @return {number}               Returns the dot product of `x` and `y`
     */
    return typed(name, {
      'Array | DenseMatrix, Array | DenseMatrix': _denseDot,
      'SparseMatrix, SparseMatrix': _sparseDot,
      'SparseMatrix, Array | DenseMatrix': (x: SparseMatrix, y: unknown[] | DenseMatrix) =>
        _mixedDot(x, y, true),
      'Array | DenseMatrix, SparseMatrix': (x: unknown[] | DenseMatrix, y: SparseMatrix) =>
        _mixedDot(y, x, false),
    });

    /**
     * Validate dimensions of vectors for dot product
     * @param x - First vector
     * @param y - Second vector
     * @returns Length of vectors
     */
    function _validateDim(x: unknown[] | Matrix, y: unknown[] | Matrix): number {
      const xSize = _size(x);
      const ySize = _size(y);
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

    /**
     * Calculate dot product for dense matrices/arrays
     * @param a - First dense matrix or array
     * @param b - Second dense matrix or array
     * @returns Dot product result
     */
    function _denseDot(a: unknown[] | DenseMatrix, b: unknown[] | DenseMatrix): unknown {
      const N = _validateDim(a, b);

      const adata = isMatrix(a) ? (a as DenseMatrix)._data : a;
      const adt = isMatrix(a)
        ? (a as DenseMatrix)._datatype || (a as DenseMatrix).getDataType()
        : undefined;

      const bdata = isMatrix(b) ? (b as DenseMatrix)._data : b;
      const bdt = isMatrix(b)
        ? (b as DenseMatrix)._datatype || (b as DenseMatrix).getDataType()
        : undefined;

      // are these 2-dimensional column vectors? (as opposed to 1-dimensional vectors)
      const aIsColumn = _size(a).length === 2;
      const bIsColumn = _size(b).length === 2;

      let add: ScalarFn = addScalar;
      let mul: ScalarFn = multiplyScalar;

      // process data types
      if (adt && bdt && adt === bdt && typeof adt === 'string' && adt !== 'mixed') {
        const dt = adt;
        // find signatures that matches (dt, dt)
        add = typed.find(addScalar, [dt, dt]);
        mul = typed.find(multiplyScalar, [dt, dt]);
      }

      // Plain 1-D numeric vectors with no datatype override: pairwise-accurate dot. conj/mul/add
      // are identity/×/+ on reals, so this equals the loop below but sums the products pairwise,
      // matching the typed `dot` (naive left-to-right was ~18× worse than np.dot).
      if (
        !aIsColumn &&
        !bIsColumn &&
        add === addScalar &&
        mul === multiplyScalar &&
        _isFlatNumbers(adata as unknown[]) &&
        _isFlatNumbers(bdata as unknown[])
      ) {
        return pairwiseDot(adata as number[], bdata as number[]);
      }

      return orderedDenseDot(adata, bdata, N, aIsColumn, bIsColumn, add, mul, conj);
    }

    /**
     * Calculate dot product for sparse matrices
     * @param x - First sparse matrix
     * @param y - Second sparse matrix
     * @returns Dot product result
     */
    function _sparseDot(x: SparseMatrix, y: SparseMatrix): unknown {
      _validateDim(x, y);

      return orderedSparseDot(x, y, addScalar, multiplyScalar, conj);
    }

    /**
     * Dot product of a sparse and a dense vector. mathjs converts the dense vector to sparse. Like
     * mathjs, the product runs over the stored entries of the sparse vector and skips the zeros of
     * the dense vector. Core has no DenseMatrix to SparseMatrix conversion, so the signature is
     * explicit.
     * @param sparse - The sparse vector
     * @param other - The dense vector or array
     * @param sparseFirst - True when the sparse vector is the first argument
     */
    function _mixedDot(
      sparse: SparseMatrix,
      other: unknown[] | DenseMatrix,
      sparseFirst: boolean
    ): unknown {
      if (sparseFirst) _validateDim(sparse, other);
      else _validateDim(other, sparse);

      const data = (isMatrix(other) ? (other as DenseMatrix)._data : other) as unknown[];
      const isColumn = _size(other).length === 2;
      const index = sparse._index!;
      const values = sparse._values!;

      // The first argument is conjugated, as in the dense path: dot(a, b) = sum(conj(a_i) * b_i).
      let c: unknown;
      for (let k = 0; k < index.length; k++) {
        const raw = data[index[k]];
        const y = isColumn ? (raw as unknown[])[0] : raw;
        if (y === 0 || (y as { isZero?: () => boolean } | null)?.isZero?.() === true) continue;
        const p = sparseFirst
          ? multiplyScalar(conj(values[k]), y)
          : multiplyScalar(conj(y), values[k]);
        c = c === undefined ? p : addScalar(c, p);
      }
      return c === undefined ? 0 : c;
    }

    // TODO remove this once #1771 is fixed
    /**
     * Get size of matrix or array
     * @param x - Matrix or array
     * @returns Size array
     */
    function _size(x: unknown[] | Matrix): number[] {
      return isMatrix(x) ? (x as Matrix).size() : (size(x) as number[]);
    }
  }
);
