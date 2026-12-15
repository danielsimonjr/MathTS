import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type AlgorithmFunction,
  createMatAlgo02xDS0,
  createMatAlgo09xS0Sf,
  createMatAlgo11xS0s,
  createMatrixAlgorithmSuite,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for dotMultiply
interface DotMultiplyDependencies {
  typed: TypedFunction;
  matrix: TypedFunction;

  multiplyScalar: TypedFunction;
}

const name = 'dotMultiply';
const dependencies = ['typed', 'matrix', 'multiplyScalar'];

export const createDotMultiply = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, multiplyScalar }: DotMultiplyDependencies): TypedFunction => {
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo09xS0Sf = createMatAlgo09xS0Sf({ typed });
    const matAlgo11xS0s = createMatAlgo11xS0s({ typed });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Multiply two matrices element wise. The function accepts both matrices and
     * scalar values.
     *
     * Syntax:
     *
     *    math.dotMultiply(x, y)
     *
     * Examples:
     *
     *    math.dotMultiply(2, 4) // returns 8
     *
     *    a = [[9, 5], [6, 1]]
     *    b = [[3, 2], [5, 2]]
     *
     *    math.dotMultiply(a, b) // returns [[27, 10], [30, 2]]
     *    math.multiply(a, b)    // returns [[52, 28], [23, 14]]
     *
     * See also:
     *
     *    multiply, divide, dotDivide
     *
     * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} x Left hand value
     * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} y Right hand value
     * @return {number | BigNumber | Fraction | Complex | Unit | Array | Matrix}                    Multiplication of `x` and `y`
     */
    return typed(
      name,
      matrixAlgorithmSuite({
        elop: multiplyScalar,
        SS: matAlgo09xS0Sf as unknown as AlgorithmFunction,
        DS: matAlgo02xDS0 as unknown as AlgorithmFunction,
        Ss: matAlgo11xS0s as unknown as AlgorithmFunction,
      })
    ) as TypedFunction;
  }
);
