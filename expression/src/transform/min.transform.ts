import { factory } from '../factory/factory.js';
import { errorTransform } from './callbacks/errorTransform.js';
import { lastDimToZeroBase } from './callbacks/lastDimToZeroBase.js';

interface TypedFunction<T = unknown> {
  (...args: unknown[]): T;
}

interface Dependencies {
  min: (...args: unknown[]) => unknown;
  typed: TypedFunction;
}

const name = 'min';
const dependencies = ['typed', 'min'];

export const createMinTransform = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, min }: Dependencies) => {
    /**
     * Attach a transform function to math.min
     * Adds a property transform containing the transform function.
     *
     * This transform changed the last `dim` parameter of function min
     * from one-based to zero based
     */
    return typed('min', {
      '...any': function (args: unknown[]): unknown {
        args = lastDimToZeroBase(args);

        try {
          return min(...args);
        } catch (err) {
          throw errorTransform(err as Error);
        }
      },
    });
  },
  { isTransformFunction: true }
);
