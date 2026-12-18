import { errorTransform } from './callbacks/errorTransform.js';
import { factory } from '../factory/factory.js';
import { isNumber } from '../guards/is.js';

interface TypedFunction<T = unknown> {
  (...args: unknown[]): T;
}

interface Dependencies {
  column: (...args: unknown[]) => unknown;
  typed: TypedFunction;
}

const name = 'column';
const dependencies = ['typed', 'column'];

/**
 * Attach a transform function to matrix.column
 * Adds a property transform containing the transform function.
 *
 * This transform changed the last `index` parameter of function column
 * from zero-based to one-based
 */
export const createColumnTransform = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, column }: Dependencies) => {
    // @see: comment of column itself
    return typed('column', {
      '...any': function (args: unknown[]): unknown {
        // change last argument from zero-based to one-based
        const lastIndex = args.length - 1;
        const last = args[lastIndex];
        if (isNumber(last)) {
          args[lastIndex] = last - 1;
        }

        try {
          return column(...args);
        } catch (err) {
          throw errorTransform(err as Error);
        }
      },
    });
  },
  { isTransformFunction: true }
);
