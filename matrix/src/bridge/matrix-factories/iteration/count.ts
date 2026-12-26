import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import type { BridgeMatrix as Matrix } from '../../bridge-matrix.js';

interface CountDependencies {
  typed: TypedFunction;
  size: TypedFunction;
  prod: TypedFunction;
}

const name = 'count';
const dependencies = ['typed', 'size', 'prod'];

export const createCount = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, size, prod }: CountDependencies) => {
    /**
     * Count the number of elements of a matrix, array or string.
     *
     * Syntax:
     *
     *     math.count(x)
     *
     * Examples:
     *
     *     math.count('hello world')        // returns 11
     *     const A = [[1, 2, 3], [4, 5, 6]]
     *     math.count(A)                    // returns 6
     *     math.count(math.range(1,6))      // returns 5
     *
     * See also:
     *
     *     size
     *
     * @param {string | Array | Matrix} x  A matrix or string
     * @return {number} An integer with the elements in `x`.
     */
    return typed(name, {
      string: function (x: string): number {
        return x.length;
      },

      'Matrix | Array': function (x: unknown[] | Matrix): number {
        return prod(size(x)) as number;
      },
    });
  }
);
