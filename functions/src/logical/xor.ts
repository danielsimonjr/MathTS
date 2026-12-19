import type {
  MatrixDispatchAlgorithms,
  MatrixDispatchOptions,
} from '../matrix-functions/iteration/matrix-rows.js';
import { factory, xorNumber } from '@danielsimonjr/mathts-core/internal';
import {
  createMatAlgo03xDSf,
  createMatAlgo07xSSf,
  createMatAlgo12xSfs,
  createMatrixAlgorithmSuite,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for logical xor operation
interface Complex {
  re: number;
  im: number;
}

interface BigNumber {
  isZero(): boolean;
  isNaN(): boolean;
}

interface Unit {
  value: number | BigNumber | Complex | null;
}

interface Matrix {
  size(): number[];
  storage(): string;
}

interface XorDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => Matrix;
  DenseMatrix: new (data: unknown) => Matrix;

  SparseMatrix: new (data: unknown) => Matrix;
}

const name = 'xor';
const dependencies = ['typed', 'matrix', 'DenseMatrix', 'SparseMatrix'];

export const createXor = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, DenseMatrix, SparseMatrix }: XorDependencies) => {
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo07xSSf = createMatAlgo07xSSf({ typed, SparseMatrix });
    const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });

    /**
     * Logical `xor`. Test whether one and only one value is defined with a nonzero/nonempty value.
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.xor(x, y)
     *
     * Examples:
     *
     *    math.xor(2, 4)   // returns false
     *
     *    a = [2, 0, 0]
     *    b = [2, 7, 0]
     *    c = 0
     *
     *    math.xor(a, b)   // returns [false, true, false]
     *    math.xor(a, c)   // returns [true, false, false]
     *
     * See also:
     *
     *    and, not, or
     *
     * @param  {number | BigNumber | bigint | Complex | Unit | Array | Matrix} x First value to check
     * @param  {number | BigNumber | bigint | Complex | Unit | Array | Matrix} y Second value to check
     * @return {boolean | Array | Matrix}
     *            Returns true when one and only one input is defined with a nonzero/nonempty value.
     */
    return typed(
      name,
      {
        'number, number': xorNumber,

        'Complex, Complex': function (x: Complex, y: Complex): boolean {
          return (x.re !== 0 || x.im !== 0) !== (y.re !== 0 || y.im !== 0);
        },

        'bigint, bigint': xorNumber,

        'BigNumber, BigNumber': function (x: BigNumber, y: BigNumber): boolean {
          return (!x.isZero() && !x.isNaN()) !== (!y.isZero() && !y.isNaN());
        },

        'Unit, Unit': typed.referToSelf(
          (self: TypedFunction) =>
            (x: Unit, y: Unit): boolean =>
              self(x.value || 0, y.value || 0) as boolean
        ),
      },
      matrixAlgorithmSuite({
        SS: matAlgo07xSSf,
        DS: matAlgo03xDSf,
        Ss: matAlgo12xSfs,
      } satisfies MatrixDispatchAlgorithms as MatrixDispatchOptions)
    );
  }
);
