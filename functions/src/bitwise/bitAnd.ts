import type {
  MatrixDispatchAlgorithms,
  MatrixDispatchOptions,
} from '../matrix-functions/iteration/matrix-rows.js';
import { factory, bitAndNumber } from '@danielsimonjr/mathts-core/internal';
import {
  bitAndBigNumber,
  createMatAlgo02xDS0,
  createMatAlgo11xS0s,
  createMatAlgo06xS0S0,
  createMatrixAlgorithmSuite,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for bitAnd
interface BitAndDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => unknown;
}

const name = 'bitAnd';
const dependencies = ['typed', 'matrix'];

export const createBitAnd = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix }: BitAndDependencies) => {
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo06xS0S0 = createMatAlgo06xS0S0({ typed });
    const matAlgo11xS0s = createMatAlgo11xS0s({ typed });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Bitwise AND two values, `x & y`.
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.bitAnd(x, y)
     *
     * Examples:
     *
     *    math.bitAnd(53, 131)               // returns number 1
     *
     *    math.bitAnd([1, 12, 31], 42)       // returns Array [0, 8, 10]
     *
     * See also:
     *
     *    bitNot, bitOr, bitXor, leftShift, rightArithShift, rightLogShift
     *
     * @param  {number | BigNumber | bigint | Array | Matrix} x First value to and
     * @param  {number | BigNumber | bigint | Array | Matrix} y Second value to and
     * @return {number | BigNumber | bigint | Array | Matrix} AND of `x` and `y`
     */
    return typed(
      name,
      {
        'number, number': bitAndNumber,
        'BigNumber, BigNumber': bitAndBigNumber,
        'bigint, bigint': (x: bigint, y: bigint): bigint => x & y,
      },
      matrixAlgorithmSuite({
        SS: matAlgo06xS0S0,
        DS: matAlgo02xDS0,
        Ss: matAlgo11xS0s,
      } satisfies MatrixDispatchAlgorithms as MatrixDispatchOptions)
    );
  }
);
