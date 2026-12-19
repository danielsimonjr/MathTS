import type {
  MatrixDispatchAlgorithms,
  MatrixDispatchOptions,
} from '../matrix-functions/iteration/matrix-rows.js';
import { factory, bitOrNumber } from '@danielsimonjr/mathts-core/internal';
import {
  bitOrBigNumber,
  createMatAlgo10xSids,
  createMatAlgo04xSidSid,
  createMatAlgo01xDSid,
  createMatrixAlgorithmSuite,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for bitOr
interface BitOrDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => unknown;

  DenseMatrix: new (data: unknown) => unknown;
}

const name = 'bitOr';
const dependencies = ['typed', 'matrix', 'DenseMatrix'];

export const createBitOr = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, DenseMatrix }: BitOrDependencies) => {
    const matAlgo01xDSid = createMatAlgo01xDSid({ typed });
    const matAlgo04xSidSid = createMatAlgo04xSidSid({ typed });
    const matAlgo10xSids = createMatAlgo10xSids({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Bitwise OR two values, `x | y`.
     * For matrices, the function is evaluated element wise.
     * For units, the function is evaluated on the lowest print base.
     *
     * Syntax:
     *
     *    math.bitOr(x, y)
     *
     * Examples:
     *
     *    math.bitOr(1, 2)               // returns number 3
     *
     *    math.bitOr([1, 2, 3], 4)       // returns Array [5, 6, 7]
     *
     * See also:
     *
     *    bitAnd, bitNot, bitXor, leftShift, rightArithShift, rightLogShift
     *
     * @param  {number | BigNumber | bigint | Array | Matrix} x First value to or
     * @param  {number | BigNumber | bigint | Array | Matrix} y Second value to or
     * @return {number | BigNumber | bigint | Array | Matrix} OR of `x` and `y`
     */
    return typed(
      name,
      {
        'number, number': bitOrNumber,
        'BigNumber, BigNumber': bitOrBigNumber,
        'bigint, bigint': (x: bigint, y: bigint): bigint => x | y,
      },
      matrixAlgorithmSuite({
        SS: matAlgo04xSidSid,
        DS: matAlgo01xDSid,
        Ss: matAlgo10xSids,
      } satisfies MatrixDispatchAlgorithms as MatrixDispatchOptions)
    );
  }
);
