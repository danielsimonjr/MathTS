import { flatten as flattenArray } from '../utils/array.js';
import { factory } from '../utils/factory.js';
import type { TypedFunction } from '../core/function/typed.js';

// Type definitions

interface FlattenDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[], format: string, datatype?: string) => unknown;
}

const name = 'flatten';
const dependencies = ['typed', 'matrix'];

export const createFlatten = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix }: FlattenDependencies) => {
    /**
     * Flatten a multidimensional matrix into a single dimensional matrix.
     * A new matrix is returned, the original matrix is left untouched.
     *
     * Syntax:
     *
     *    math.flatten(x)
     *
     * Examples:
     *
     *    math.flatten([[1,2], [3,4]])   // returns [1, 2, 3, 4]
     *
     * See also:
     *
     *    concat, resize, size, squeeze
     *
     * Sparse matrices are returned as dense matrices because sparse storage is two-dimensional.
     *
     * @param {DenseMatrix | SparseMatrix | Array} x   Matrix to be flattened
     * @return {DenseMatrix | Array} Returns the flattened matrix
     */
    return typed(name, {
      Array: function (x: unknown[]): unknown[] {
        return flattenArray(x);
      },

      DenseMatrix: function (x: {
        create(data: unknown, datatype?: string): unknown;
        valueOf(): unknown[];
        datatype(): string;
      }): unknown {
        // Return the same matrix type as x (Dense or Sparse Matrix)
        // Return the same data type as x
        return x.create(flattenArray(x.valueOf(), true), x.datatype());
      },

      SparseMatrix: function (x: {
        toArray(): unknown[];
        datatype?: () => string | undefined;
      }): unknown {
        // Sparse storage is two-dimensional, so a rank-one result must be dense.
        return matrix(flattenArray(x.toArray(), true), 'dense', x.datatype?.());
      },
    });
  }
);
