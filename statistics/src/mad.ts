import { isFraction } from '@danielsimonjr/mathts-core';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { flattenForStatistics } from './numeric-data.js';
import { madWithOptions, type MadOptions } from './descriptive-measures/reduction-extensions.js';
import {
  type FloatTyped,
  type VectorMatrix,
  reductionError as improveErrorMessage,
} from '@danielsimonjr/mathts-matrix/internal';

// Type definitions for mad
interface MatrixType {
  valueOf(): unknown[] | unknown[][];
}

interface MadDependencies {
  typed: TypedFunction;
  abs: TypedFunction;
  map: TypedFunction;
  median: TypedFunction;
  subtract: TypedFunction;
}

const name = 'mad';
const dependencies = ['typed', 'abs', 'map', 'median', 'subtract'];

export const createMad = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, abs, map, median, subtract }: MadDependencies) => {
    /**
     * Compute the median absolute deviation (or mean absolute deviation via `{ center: 'mean' }`)
     * of a matrix or list of values. Pass `{ scale: 'normal' }` for SciPy normal-consistent scaling.
     *
     * @param {Array | Matrix} array A single matrix or multiple scalar values.
     * @return {*} The median (or mean) absolute deviation.
     */
    return typed(name, {
      'Array | Matrix': (array: unknown[] | MatrixType): number => _mad(array) as number,
      'Float64Array | Float32Array': (array: FloatTyped): number => _mad(array) as number,
      'Array | Matrix, Object': (array: unknown[] | MatrixType, opts: MadOptions): number =>
        madWithOptions(array as readonly number[] | VectorMatrix, opts),
      'Float64Array | Float32Array, Object': (array: FloatTyped, opts: MadOptions): number =>
        madWithOptions(array as Float64Array, opts),

      // mad(a, b, c, d, ...)
      '...': function (args: unknown[]): unknown {
        return _mad(args);
      },
    });

    /**
     * Calculate the median absolute deviation
     * @param {Array | Matrix} array - Input array or matrix
     * @return {number | BigNumber | Complex | Unit} The median absolute deviation
     * @private
     */
    function _mad(array: unknown[] | MatrixType | FloatTyped): unknown {
      const flat = flattenForStatistics(array);

      if (flat.length === 0) {
        return NaN;
      }

      try {
        const med = median(flat);
        const result = median(
          map(flat, function (value: unknown): unknown {
            return abs(subtract(value, med));
          })
        );
        return isFraction(result) &&
          result.denominator === 1n &&
          flat.every((v) => typeof v === 'bigint')
          ? result.numerator
          : result;
      } catch (err) {
        if (err instanceof TypeError && err.message.includes('median')) {
          throw new TypeError(err.message.replace('median', 'mad'), { cause: err });
        } else {
          throw improveErrorMessage(err, 'mad', undefined);
        }
      }
    }
  }
);
