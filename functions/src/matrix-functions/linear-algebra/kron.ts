import { arraySize as size, factory } from '@danielsimonjr/mathts-core/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { createKronArrayKernel } from '../kron-arrays.js';

/** Reject a Kronecker result larger than the dense allocation cap. */
function assertKronSize(sx: readonly number[], sy: readonly number[]): void {
  const rank = Math.max(sx.length, sy.length);
  const px = [...Array<number>(rank - sx.length).fill(1), ...sx];
  const py = [...Array<number>(rank - sy.length).fill(1), ...sy];
  assertAllocSize(
    'kron',
    px.map((n, i) => n * (py[i] as number))
  );
}

// Type definitions
interface Matrix {
  toArray(): unknown[];
  size(): number[];
  resize(size: number[]): Matrix;
}

interface TypedFunction<T = unknown> {
  // `typed(name, signatures, ...)` creates a typed function; without this overload
  // the factory's result was typed as a value and the public export was uncallable.
  (
    name: string,
    signatures: Record<string, (...args: never[]) => unknown>,
    ...moreSignatures: Record<string, (...args: never[]) => unknown>[]
  ): (...args: unknown[]) => T;
  (...args: unknown[]): T;
}

interface MatrixConstructor {
  (data: unknown[]): Matrix;
}

interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  multiplyScalar: TypedFunction;
}

const name = 'kron';
const dependencies = ['typed', 'matrix', 'multiplyScalar'];

export const createKron = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, multiplyScalar }: Dependencies) => {
    const _kron = createKronArrayKernel(multiplyScalar);

    /**
     * Calculates the Kronecker product of 2 matrices or vectors.
     *
     * NOTE: If a one dimensional vector / matrix is given, it will be
     * wrapped so its two dimensions.
     * See the examples.
     *
     * Syntax:
     *
     *    math.kron(x, y)
     *
     * Examples:
     *
     *    math.kron([[1, 0], [0, 1]], [[1, 2], [3, 4]])
     *    // returns [ [ 1, 2, 0, 0 ], [ 3, 4, 0, 0 ], [ 0, 0, 1, 2 ], [ 0, 0, 3, 4 ] ]
     *
     *    math.kron([1,1], [2,3,4])
     *    // returns [2, 3, 4, 2, 3, 4]
     *
     * See also:
     *
     *    multiply, dot, cross
     *
     * @param  {Array | Matrix} x     First vector
     * @param  {Array | Matrix} y     Second vector
     * @return {Array | Matrix}       Returns the Kronecker product of `x` and `y`
     */
    return typed(name, {
      'Matrix, Matrix': function (x: Matrix, y: Matrix): Matrix {
        const sx = x.size();
        const sy = y.size();
        assertKronSize(sx, sy);
        return _kronMatrix(x, sx, y, sy);
      },

      'Matrix, Array': function (x: Matrix, y: unknown[]): Matrix {
        const sx = x.size();
        const sy = size(y);
        assertKronSize(sx, sy);
        return _kronMatrix(x, sx, y, sy);
      },

      'Array, Matrix': function (x: unknown[], y: Matrix): Matrix {
        const sx = size(x);
        const sy = y.size();
        assertKronSize(sx, sy);
        return _kronMatrix(x, sx, y, sy);
      },

      'Array, Array': function (x: unknown[], y: unknown[]): unknown[] {
        assertKronSize(size(x), size(y));
        return _kron(x, y);
      },
    });

    /**
     * Kronecker product with a Matrix operand. A Matrix with a zero dimension has no
     * entries, and toArray() drops its shape (a 0 x n matrix gives []), so the result
     * size is the product of the operand sizes and the result is built empty (#1233).
     */
    function _kronMatrix(
      x: Matrix | unknown[],
      sx: number[],
      y: Matrix | unknown[],
      sy: number[]
    ): Matrix {
      const d = Math.max(sx.length, sy.length);
      if (d <= 2 && (sx.includes(0) || sy.includes(0))) {
        const px = [...Array<number>(d - sx.length).fill(1), ...sx];
        const py = [...Array<number>(d - sy.length).fill(1), ...sy];
        return matrix([]).resize(px.map((n, i) => n * (py[i] as number)));
      }
      const a = Array.isArray(x) ? x : x.toArray();
      const b = Array.isArray(y) ? y : y.toArray();
      return matrix(_kron(a, b));
    }
  }
);
