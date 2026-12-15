import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type AlgorithmFunction,
  createMatAlgo02xDS0,
  createMatAlgo03xDSf,
  createMatAlgo07xSSf,
  createMatAlgo12xSfs,
  createMatrixAlgorithmSuite,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for dotDivide
interface DotDivideDependencies {
  typed: TypedFunction;
  matrix: TypedFunction;

  divideScalar: TypedFunction;
  DenseMatrix: unknown;

  SparseMatrix: unknown;
}

const name = 'dotDivide';
const dependencies = ['typed', 'matrix', 'divideScalar', 'DenseMatrix', 'SparseMatrix'];

export const createDotDivide = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    matrix,
    divideScalar,
    DenseMatrix,
    SparseMatrix,
  }: DotDivideDependencies): TypedFunction => {
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo07xSSf = createMatAlgo07xSSf({ typed, SparseMatrix });
    const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Divide two matrices element wise. The function accepts both matrices and
     * scalar values.
     *
     * Syntax:
     *
     *    math.dotDivide(x, y)
     *
     * Examples:
     *
     *    math.dotDivide(2, 4)   // returns 0.5
     *
     *    a = [[9, 5], [6, 1]]
     *    b = [[3, 2], [5, 2]]
     *
     *    math.dotDivide(a, b)   // returns [[3, 2.5], [1.2, 0.5]]
     *    math.divide(a, b)      // returns [[1.75, 0.75], [-1.75, 2.25]]
     *
     * A sparse numerator over a dense denominator visits the stored entries of the sparse
     * matrix only. An entry that the sparse matrix does not store stays 0, also where the
     * denominator is 0, so `dotDivide(sparse([[0, 0], [0, 0]]), [[0, 1], [1, 1]])` is a sparse
     * zero matrix and not NaN at (0, 0). mathjs gives the same result. The call with an Array
     * numerator gives NaN there.
     *
     * See also:
     *
     *    divide, multiply, dotMultiply
     *
     * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} x Numerator
     * @param  {number | BigNumber | Fraction | Complex | Unit | Array | Matrix} y Denominator
     * @return {number | BigNumber | Fraction | Complex | Unit | Array | Matrix}                    Quotient, `x ./ y`
     */
    return typed(
      name,
      matrixAlgorithmSuite({
        elop: divideScalar,
        SS: matAlgo07xSSf as unknown as AlgorithmFunction,
        DS: matAlgo03xDSf as unknown as AlgorithmFunction,
        SD: matAlgo02xDS0 as unknown as AlgorithmFunction,
        Ss: matAlgo12xSfs as unknown as AlgorithmFunction,
        sS: matAlgo12xSfs as unknown as AlgorithmFunction,
      })
    ) as TypedFunction;
  }
);
