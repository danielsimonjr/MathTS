import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  createMatAlgo02xDS0,
  createMatAlgo03xDSf,
  createMatAlgo09xS0Sf,
  createMatAlgo11xS0s,
  createMatAlgo12xSfs,
  createMatrixAlgorithmSuite,
  type TypedFunction,
  type BigNumberInstance as BigNumber,
} from '@danielsimonjr/mathts-core/factory-substrate';
import type { Matrix } from '@danielsimonjr/mathts-core/internal';
type Suite = ReturnType<typeof createMatrixAlgorithmSuite>;
type Options = Parameters<Suite>[0];
type AtanOptions = Omit<Options, 'SS' | 'DS' | 'SD' | 'Ss' | 'sS'> & {
  SS: ReturnType<typeof createMatAlgo09xS0Sf>;
  DS: ReturnType<typeof createMatAlgo03xDSf>;
  SD: ReturnType<typeof createMatAlgo02xDS0>;
  Ss: ReturnType<typeof createMatAlgo11xS0s>;
  sS: ReturnType<typeof createMatAlgo12xSfs>;
};
type MatrixSuite = (options: Options | AtanOptions) => ReturnType<Suite>;

// Type definitions for atan2
interface BigNumberConstructor {
  atan2(y: BigNumber, x: BigNumber): BigNumber;
}

interface MatrixConstructor {
  (data: unknown[] | unknown[][], storage?: 'dense' | 'sparse'): Matrix;
}

interface Atan2Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;

  BigNumber: BigNumberConstructor;
  DenseMatrix: new (data: unknown) => unknown;
}

const name = 'atan2';
const dependencies = ['typed', 'matrix', 'BigNumber', 'DenseMatrix'];

export const createAtan2 = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, BigNumber, DenseMatrix }: Atan2Dependencies) => {
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo03xDSf = createMatAlgo03xDSf({ typed });
    const matAlgo09xS0Sf = createMatAlgo09xS0Sf({ typed });
    const matAlgo11xS0s = createMatAlgo11xS0s({ typed });
    const matAlgo12xSfs = createMatAlgo12xSfs({ typed, DenseMatrix });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    }) as MatrixSuite;

    /**
     * Calculate the inverse tangent function with two arguments, y/x.
     * By providing two arguments, the right quadrant of the computed angle can be
     * determined.
     *
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.atan2(y, x)
     *
     * Examples:
     *
     *    math.atan2(2, 2) / math.pi       // returns number 0.25
     *
     *    const angle = math.unit(60, 'deg')
     *    const x = math.cos(angle)
     *    const y = math.sin(angle)
     *    math.atan2(y, x) * 180 / math.pi  // returns 60
     *
     *    math.atan(2)             // returns number 1.1071487177940904
     *
     * See also:
     *
     *    tan, atan, sin, cos
     *
     * @param {number | Array | Matrix} y  Second dimension
     * @param {number | Array | Matrix} x  First dimension
     * @return {number | Array | Matrix} Four-quadrant inverse tangent
     */
    return typed(
      name,
      {
        'number, number': Math.atan2,

        // Complex numbers doesn't seem to have a reasonable implementation of
        // atan2(). Even Matlab removed the support, after they only calculated
        // the atan only on base of the real part of the numbers and ignored
        // the imaginary.

        'BigNumber, BigNumber': (y: BigNumber, x: BigNumber): BigNumber => BigNumber.atan2(y, x),
      },
      matrixAlgorithmSuite({
        scalar: 'number | BigNumber',
        SS: matAlgo09xS0Sf,
        DS: matAlgo03xDSf,
        SD: matAlgo02xDS0,
        Ss: matAlgo11xS0s,
        sS: matAlgo12xSfs,
      })
    );
  }
);
