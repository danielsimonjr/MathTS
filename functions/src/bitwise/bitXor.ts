import type {
  MatrixDispatchAlgorithms,
  MatrixDispatchOptions,
} from '../matrix-functions/iteration/matrix-rows.js';
import { factory, bitXorNumber } from '@danielsimonjr/mathts-core/internal';
import {
  bitXor as bigBitXor,
  createMatAlgo03xDSf,
  createMatAlgo07xSSf,
  createMatAlgo12xSfs,
  createMatrixAlgorithmSuite,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for bitXor
interface BitXorDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => unknown;
  DenseMatrix: new (data: unknown) => unknown;

  SparseMatrix: new (data: unknown) => unknown;
}

const name = 'bitXor';
const dependencies = ['typed', 'matrix', 'DenseMatrix', 'SparseMatrix'];

export const createBitXor = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, DenseMatrix, SparseMatrix }: BitXorDependencies) => {
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo07xSSf = createMatAlgo07xSSf({ typed, SparseMatrix });
    const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Bitwise XOR two values, `x ^ y`.
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.bitXor(x, y)
     *
     * Examples:
     *
     *    math.bitXor(1, 2)               // returns number 3
     *
     *    math.bitXor([2, 3, 4], 4)       // returns Array [6, 7, 0]
     *
     * See also:
     *
     *    bitAnd, bitNot, bitOr, leftShift, rightArithShift, rightLogShift
     *
     * @param  {number | BigNumber | bigint | Array | Matrix} x First value to xor
     * @param  {number | BigNumber | bigint | Array | Matrix} y Second value to xor
     * @return {number | BigNumber | bigint | Array | Matrix} XOR of `x` and `y`
     */
    return typed(
      name,
      {
        'number, number': bitXorNumber,
        'BigNumber, BigNumber': bigBitXor,
        'bigint, bigint': (x: bigint, y: bigint): bigint => x ^ y,
      },
      matrixAlgorithmSuite({
        SS: matAlgo07xSSf,
        DS: matAlgo03xDSf,
        Ss: matAlgo12xSfs,
      } satisfies MatrixDispatchAlgorithms as MatrixDispatchOptions)
    );
  }
);
