import { factory, DimensionError } from '@danielsimonjr/mathts-core/internal';
import {
  createMatAlgo03xDSf,
  createMatAlgo14xDs,
  createMatAlgo13xDD,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

import type { Matrix, SparseMatrix, Complex, BigNumber, Fraction, Unit } from '../shared/types.js';

// Type definitions for nullish operation
type DenseMatrix = Parameters<ReturnType<typeof createMatAlgo13xDD>>[0] &
  Parameters<ReturnType<typeof createMatAlgo14xDs>>[0] &
  Parameters<ReturnType<typeof createMatAlgo03xDSf>>[0];

interface NullishDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => DenseMatrix;
  size: TypedFunction;
  flatten: TypedFunction;
  deepEqual: TypedFunction;
}

type NullishScalarType =
  number | bigint | Complex | BigNumber | Fraction | Unit | string | boolean | SparseMatrix;

const name = 'nullish';
const dependencies = ['typed', 'matrix', 'size', 'flatten', 'deepEqual'];

export const createNullish = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, size, flatten: _flatten, deepEqual }: NullishDependencies): TypedFunction => {
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo14xDs = createMatAlgo14xDs({ typed });
    const matAlgo13xDD = createMatAlgo13xDD({ typed });

    /**
     * Nullish coalescing operator (??). Returns the right-hand side operand
     * when the left-hand side operand is null or undefined, and otherwise
     * returns the left-hand side operand.
     *
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.nullish(x, y)
     *
     * Examples:
     *
     *    math.nullish(null, 42)        // returns 42
     *    math.nullish(undefined, 42)   // returns 42
     *    math.nullish(0, 42)           // returns 0
     *    math.nullish(false, 42)       // returns false
     *    math.nullish('', 42)          // returns ''
     *
     *    // Object property access with fallback
     *    const obj = {foo: 7, bar: 3}
     *    math.nullish(obj.baz, 0)      // returns 0
     *
     * See also:
     *
     *    and, or, not
     *
     * @param  {*} x First value to check
     * @param  {*} y Fallback value
     * @return {*} Returns y when x is null or undefined, otherwise returns x
     */

    return typed(name, {
      // Scalar and SparseMatrix-first short-circuit handlers
      'number|bigint|Complex|BigNumber|Fraction|Unit|string|boolean|SparseMatrix, any': (
        x: NullishScalarType,
        _y: unknown
      ): NullishScalarType => x,
      'null, any': (_x: null, y: unknown): unknown => y,
      'undefined, any': (_x: undefined, y: unknown): unknown => y,

      // SparseMatrix-first with collection RHS: enforce exact shape match
      'SparseMatrix, Array | Matrix': (x: SparseMatrix, y: unknown[] | Matrix): SparseMatrix => {
        const sx = size(x) as string | number | number[];
        const sy = size(y) as string | number | number[];
        if (deepEqual(sx, sy)) return x;
        throw new DimensionError(sx, sy as number | number[]);
      },

      // DenseMatrix-first handlers (no broadcasting between collections)
      'DenseMatrix, DenseMatrix': typed.referToSelf(
        (self: TypedFunction) => (x: DenseMatrix, y: DenseMatrix) => matAlgo13xDD(x, y, self)
      ),
      'DenseMatrix, SparseMatrix': typed.referToSelf(
        (self: TypedFunction) => (x: DenseMatrix, y: Parameters<typeof matAlgo03xDSf>[1]) =>
          matAlgo03xDSf(x, y, self, false)
      ),
      'DenseMatrix, Array': typed.referToSelf(
        (self: TypedFunction) => (x: DenseMatrix, y: unknown[]) => matAlgo13xDD(x, matrix(y), self)
      ),
      'DenseMatrix, any': typed.referToSelf(
        (self: TypedFunction) => (x: DenseMatrix, y: unknown) => matAlgo14xDs(x, y, self, false)
      ),

      // Array-first handlers (bridge via matrix() where needed)
      'Array, Array': typed.referToSelf(
        (self: TypedFunction) =>
          (x: unknown[], y: unknown[]): unknown[][] =>
            matAlgo13xDD(matrix(x), matrix(y), self).valueOf() as unknown[][]
      ),
      'Array, DenseMatrix': typed.referToSelf(
        (self: TypedFunction) => (x: unknown[], y: DenseMatrix) => matAlgo13xDD(matrix(x), y, self)
      ),
      'Array, SparseMatrix': typed.referToSelf(
        (self: TypedFunction) => (x: unknown[], y: Parameters<typeof matAlgo03xDSf>[1]) =>
          matAlgo03xDSf(matrix(x), y, self, false)
      ),
      'Array, any': typed.referToSelf(
        (self: TypedFunction) =>
          (x: unknown[], y: unknown): unknown[][] =>
            matAlgo14xDs(matrix(x), y, self, false).valueOf() as unknown[][]
      ),
    });
  }
);
