import { isFraction } from '@danielsimonjr/mathts-core';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { flattenForStatistics } from './numeric-data.js';
import { improveErrorMessage } from './improveErrorMessage.js';
import { type FloatTyped } from '@danielsimonjr/mathts-matrix/internal';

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
     * Compute the median absolute deviation of a matrix or a list with values.
     * The median absolute deviation is defined as the median of the absolute
     * deviations from the median.
     *
     * Syntax:
     *
     *     math.mad(a, b, c, ...)
     *     math.mad(A)
     *
     * Examples:
     *
     *     math.mad(10, 20, 30)             // returns 10
     *     math.mad([1, 2, 3])              // returns 1
     *     math.mad([[1, 2, 3], [4, 5, 6]]) // returns 1.5
     *
     * `mad` takes no dimension argument: as in mathjs, an extra argument is one more value of the
     * list, so `mad([1, 2, 3], 0)` reads 0 as a fourth value. A Matrix with another argument
     * throws a TypeError.
     *
     * See also:
     *
     *     median, mean, std, abs
     *
     * @param {Array | Matrix} array
     *                        A single matrix or multiple scalar values.
     * @return {*} The median absolute deviation.
     */
    return typed(name, {
      // mad([a, b, c, d, ...])
      // A number for a numeric input (NaN when empty). `gen-public-overloads` copies this
      // annotation into the published `.d.ts` for `number[]`, `number[][]`, `Float64Array` and
      // the public `Matrix` (numbers only). A BigNumber or Unit input, or a compat matrix
      // (typed `unknown`), also reaches this signature and returns a BigNumber or a Unit; the
      // public types send those inputs to the `unknown` rest overload.
      'Array | Matrix': (array: unknown[] | MatrixType): number => _mad(array) as number,
      'Float64Array | Float32Array': (array: FloatTyped): number => _mad(array) as number,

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
