import { reduce, containsCollections } from '../utils/collection.js';
import { reduceExtreme } from './extreme.js';
import { factory } from '../utils/factory.js';
import { findTypedImpl } from '../utils/typed-impl.js';
import { improveErrorMessage } from './utils/improveErrorMessage.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../shared/config.js';

// Type definitions for max
interface MatrixType {
  forEach(callback: (value: unknown) => void, skipZeros: boolean, recurse: boolean): void;
  map(callback: (value: unknown) => unknown, skipZeros: boolean, recurse: boolean): MatrixType;
  size(): number[];
  valueOf(): unknown[] | unknown[][];
  create(data: unknown[], datatype?: string): MatrixType;
  datatype(): string | undefined;
}

interface MaxDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  numeric: TypedFunction;
  larger: TypedFunction;
  isNaN: TypedFunction;
}

const name = 'max';
const dependencies = ['typed', 'config', 'numeric', 'larger', 'isNaN'];

export const createMax = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, numeric, larger, isNaN: mathIsNaN }: MaxDependencies) => {
    type NumberCmp = (a: number, b: number) => boolean;
    type NumberNan = (value: number) => boolean;
    type NumberOps = { nan: NumberNan; cmp: NumberCmp };

    /** Cached once per factory; `undefined` is unresolved, `null` means no number implementation. */
    let cachedNumberOps: NumberOps | null | undefined;

    function getMaxNumberOps(): NumberOps | null {
      if (cachedNumberOps === undefined) {
        const nan = findTypedImpl<[number], boolean>(typed, mathIsNaN, ['number']);
        const cmp = findTypedImpl<[number, number], boolean>(typed, larger, ['number', 'number']);
        cachedNumberOps = nan && cmp ? { nan, cmp } : null;
      }
      return cachedNumberOps;
    }

    /**
     * Compute the maximum value of a matrix or a  list with values.
     * In case of a multidimensional array, the maximum of the flattened array
     * will be calculated. When `dim` is provided, the maximum over the selected
     * dimension will be calculated. Parameter `dim` is zero-based.
     *
     * Syntax:
     *
     *     math.max(a, b, c, ...)
     *     math.max(A)
     *     math.max(A, dimension)
     *
     * Examples:
     *
     *     math.max(2, 1, 4, 3)                  // returns 4
     *     math.max([2, 1, 4, 3])                // returns 4
     *
     *     // maximum over a specified dimension (zero-based)
     *     math.max([[2, 5], [4, 3], [1, 7]], 0) // returns [4, 7]
     *     math.max([[2, 5], [4, 3], [1, 7]], 1) // returns [5, 4, 7]
     *
     *     math.max(2.7, 7.1, -4.5, 2.0, 4.1)    // returns 7.1
     *     math.min(2.7, 7.1, -4.5, 2.0, 4.1)    // returns -4.5
     *
     * See also:
     *
     *    mean, median, min, prod, std, sum, variance
     *
     * @param {... *} args  A single matrix or or multiple scalar values
     * @return {*} The maximum value
     */
    return typed(name, {
      // max([a, b, c, d, ...])
      'Array | Matrix': _max,

      // max([a, b, c, d, ...], dim)
      'Array | Matrix, number | BigNumber': function (
        array: unknown[] | MatrixType,
        dim: number | { valueOf(): number }
      ): unknown {
        const dimValue = typeof dim === 'number' ? dim : dim.valueOf();
        return reduce(array, dimValue, _largest);
      },

      // max(a, b, c, d, ...)
      '...': function (args: unknown[]): unknown {
        if (containsCollections(args)) {
          throw new TypeError('Scalar values expected in function max');
        }

        return _max(args);
      },
    });

    /**
     * Return the largest of two values
     * @param {unknown} x - First value
     * @param {unknown} y - Second value
     * @returns {unknown} Returns x when x is largest, or y when y is largest
     * @private
     */
    function _largest(x: unknown, y: unknown): unknown {
      try {
        return larger(x, y) ? x : y;
      } catch (err) {
        throw improveErrorMessage(err, 'max', y);
      }
    }

    /**
     * Recursively calculate the maximum value in an n-dimensional array
     * @param {Array | Matrix} array - Input array or matrix
     * @return {number | BigNumber | Complex | Unit} max
     * @private
     */
    function _max(array: unknown[] | MatrixType): unknown {
      const ops = getMaxNumberOps();
      return reduceExtreme(array, larger as (value: unknown, best: unknown) => unknown, 'max', {
        isNaN: mathIsNaN,
        numeric,
        config,
        nan: ops?.nan,
        cmp: ops?.cmp,
      });
    }
  }
);
