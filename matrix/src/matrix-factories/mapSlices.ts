import {
  IndexError,
  _switch,
  validateDimension,
  factory,
  arraySize,
} from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { factoryChecks } from '@danielsimonjr/mathts-core/factory-substrate';
const { isMatrix } = factoryChecks;

import type { BridgeMatrix as Matrix } from '../bridge-matrix.js';
import type { BigNumber } from '@danielsimonjr/mathts-core';

/** Callback applied to each slice (an array), returning a scalar. */
type SliceCallback = (...args: unknown[]) => unknown;

const name = 'mapSlices';
const dependencies = ['typed'];

export const createMapSlices = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed }: { typed: TypedFunction }): TypedFunction =>
    buildMapSlices(typed, (_dim, dimension, rank) => validateDimension(dimension, rank)),
  { formerly: 'apply' }
);

interface CompatMapSlicesDependencies {
  typed: TypedFunction;
  isInteger: (value: number | BigNumber) => boolean;
}

export const createCompatMapSlices = /* #__PURE__ */ factory(
  name,
  ['typed', 'isInteger'],
  ({ typed, isInteger }: CompatMapSlicesDependencies): TypedFunction =>
    buildMapSlices(typed, (dim, dimension, rank) => {
      if (!isInteger(dim)) {
        throw new TypeError('Integer number expected for dimension');
      }
      if (dimension < 0 || dimension >= rank) {
        throw new IndexError(dimension, rank);
      }
    }),
  { formerly: 'apply' }
);

function buildMapSlices(
  typed: TypedFunction,
  validate: (dim: number | BigNumber, dimension: number, rank: number) => void
): TypedFunction {
  /**
   * Apply a function that maps an array to a scalar
   * along a given axis of a matrix or array.
   * Returns a new matrix or array with one less dimension than the input.
   *
   * Syntax:
   *
   *     math.mapSlices(A, dim, callback)
   *
   * Where:
   *
   * - `dim: number` is a zero-based dimension over which to concatenate the matrices.
   *
   * Examples:
   *
   *    const A = [[1, 2], [3, 4]]
   *    const sum = math.sum
   *
   *    math.mapSlices(A, 0, sum)             // returns [4, 6]
   *    math.mapSlices(A, 1, sum)             // returns [3, 7]
   *
   * See also:
   *
   *    map, filter, forEach
   *
   * Note:
   *
   *    `mapSlices()` is also currently available via its deprecated
   *    synonym `apply()`.
   *
   * @param {Array | Matrix} array   The input Matrix
   * @param {number} dim             The dimension along which the callback is applied
   * @param {Function} callback      The callback function that is applied. This Function
   *                                 should take an array or 1-d matrix as an input and
   *                                 return a number.
   * @return {Array | Matrix} res    The residual matrix with the function mapped on the slices over some dimension.
   */
  return typed(name, {
    'Array | Matrix, number | BigNumber, function': function (
      mat: unknown[] | Matrix,
      dim: number | BigNumber,
      callback: SliceCallback
    ) {
      const dimNum = typeof dim === 'number' ? dim : dim.toNumber();
      const size = Array.isArray(mat) ? arraySize(mat) : mat.size();
      validate(dim, dimNum, size.length);

      if (isMatrix(mat)) {
        const m = mat as Matrix & {
          create(data: unknown, datatype?: string): unknown;
          datatype(): string | undefined;
        };
        const res = _mapSlices(m.valueOf() as unknown[], dimNum, callback);
        // The callback result for a one-dimensional matrix need not be an Array (mathjs
        // 15.3.0): a scalar is returned as it is. `create` rejects a scalar of a type it
        // does not store (a BigNumber, `undefined`), which made `variance(matrix, 0)` of a
        // BigNumber vector throw (#1788).
        return Array.isArray(res) ? m.create(res, m.datatype()) : res;
      } else {
        return _mapSlices(mat, dimNum, callback);
      }
    },
  }) as unknown as TypedFunction;
}

/**
 * Recursively reduce a matrix
 * @param {Array} mat
 * @param {number} dim
 * @param {Function} callback
 * @returns {Array} ret
 * @private
 */
function _mapSlices(mat: unknown[], dim: number, callback: SliceCallback): unknown {
  let i: number;
  let ret: unknown[];
  let tran: unknown[][];

  if (dim <= 0) {
    if (!Array.isArray(mat[0])) {
      return callback(mat);
    } else {
      tran = _switch(mat as unknown[][]);
      ret = [];
      for (i = 0; i < tran.length; i++) {
        ret[i] = _mapSlices(tran[i], dim - 1, callback);
      }
      return ret;
    }
  } else {
    ret = [];
    for (i = 0; i < mat.length; i++) {
      ret[i] = _mapSlices(mat[i] as unknown[], dim - 1, callback);
    }
    return ret;
  }
}
