import {
  factory,
  cloneArray as clone,
  deepMapArray as deepMap,
  rightArithShiftNumber,
} from '@danielsimonjr/mathts-core/internal';
import {
  rightArithShiftBigNumber,
  createMatAlgo02xDS0,
  createMatAlgo11xS0s,
  createMatAlgo14xDs,
  createMatAlgo01xDSid,
  createMatAlgo10xSids,
  createMatAlgo08xS0Sid,
  createMatrixAlgorithmSuite,
  createMatAlgo15xAs,
  type BigNumberInstance as BigNumber,
  type TypedFunction,
  type AlgorithmFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for rightArithShift
interface Matrix {
  size(): number[];
  storage(): string;
  clone(): Matrix;
}

interface RightArithShiftDependencies {
  typed: TypedFunction;
  matrix: (data: unknown[]) => Matrix;

  zeros: (size: number[], storage?: string) => Matrix;
  DenseMatrix: new (data: unknown) => Matrix;

  isZero: TypedFunction;
}

const name = 'rightArithShift';
const dependencies = ['typed', 'matrix', 'isZero', 'zeros', 'DenseMatrix'];

export const createRightArithShift = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix, zeros, DenseMatrix, isZero }: RightArithShiftDependencies) => {
    const matAlgo01xDSid = createMatAlgo01xDSid({ typed });
    const matAlgo02xDS0 = createMatAlgo02xDS0({ typed });
    const matAlgo08xS0Sid = createMatAlgo08xS0Sid({ typed });
    const matAlgo10xSids = createMatAlgo10xSids({ typed, DenseMatrix });
    const matAlgo11xS0s = createMatAlgo11xS0s({ typed });
    const matAlgo14xDs = createMatAlgo14xDs({ typed });
    const matrixAlgorithmSuite = createMatrixAlgorithmSuite({
      typed,
      matrix,
    });
    const matAlgo15xAs = createMatAlgo15xAs({});

    /**
     * Bitwise right arithmetic shift of a value x by y number of bits, `x >> y`.
     * For matrices, the function is evaluated element wise.
     * For units, the function is evaluated on the best prefix base.
     *
     * Syntax:
     *
     *    math.rightArithShift(x, y)
     *
     * Examples:
     *
     *    math.rightArithShift(4, 2)               // returns number 1
     *
     *    math.rightArithShift([16, -32, 64], 4)   // returns Array [1, -2, 4]
     *
     * See also:
     *
     *    bitAnd, bitNot, bitOr, bitXor, rightArithShift, rightLogShift
     *
     * @param  {number | BigNumber | bigint | Array | Matrix} x Value to be shifted
     * @param  {number | BigNumber | bigint} y Amount of shifts
     * @return {number | BigNumber | bigint | Array | Matrix} `x` zero-filled shifted right `y` times
     */
    return typed(
      name,
      {
        'number, number': rightArithShiftNumber,

        'BigNumber, BigNumber': rightArithShiftBigNumber,

        'bigint, bigint': (x: bigint, y: bigint): bigint => x >> y,

        'SparseMatrix, number | BigNumber': typed.referToSelf(
          (self: TypedFunction) =>
            (x: Matrix, y: number | BigNumber): Matrix => {
              // check scalar
              if (isZero(y)) {
                return x.clone();
              }
              return matAlgo11xS0s(
                x as unknown as Parameters<typeof matAlgo11xS0s>[0],
                y,
                self,
                false
              ) as unknown as Matrix;
            }
        ),

        'DenseMatrix, number | BigNumber': typed.referToSelf(
          (self: TypedFunction) =>
            (x: Matrix, y: number | BigNumber): Matrix => {
              // check scalar
              if (isZero(y)) {
                return x.clone();
              }
              return matAlgo14xDs(
                x as unknown as Parameters<typeof matAlgo14xDs>[0],
                y,
                self,
                false
              ) as unknown as Matrix;
            }
        ),

        'number | BigNumber, SparseMatrix': typed.referToSelf(
          (self: TypedFunction) =>
            (x: number | BigNumber, y: Matrix): Matrix => {
              // check scalar
              if (isZero(x)) {
                return zeros(y.size(), y.storage());
              }
              return matAlgo10xSids(
                y as unknown as Parameters<typeof matAlgo10xSids>[0],
                x,
                self,
                true
              ) as unknown as Matrix;
            }
        ),

        'number | BigNumber, DenseMatrix': typed.referToSelf(
          (self: TypedFunction) =>
            (x: number | BigNumber, y: Matrix): Matrix => {
              // check scalar
              if (isZero(x)) {
                return zeros(y.size(), y.storage());
              }
              return matAlgo14xDs(
                y as unknown as Parameters<typeof matAlgo14xDs>[0],
                x,
                self,
                true
              ) as unknown as Matrix;
            }
        ),

        'Array, number | BigNumber': typed.referToSelf(
          (self: TypedFunction) =>
            (x: unknown[], y: number | BigNumber): unknown[] => {
              // check scalar
              if (isZero(y)) {
                return clone(x) as unknown as unknown[];
              }
              return matAlgo15xAs(x, y, self as never, false) as unknown[];
            }
        ),

        'number | BigNumber, Array': typed.referToSelf(
          (self: TypedFunction) =>
            (x: number | BigNumber, y: unknown[]): unknown[] => {
              // check scalar
              if (isZero(x)) {
                return deepMap(y, () => x) as unknown[];
              }
              return matAlgo15xAs(y, x, self as never, true) as unknown[];
            }
        ),
      },
      matrixAlgorithmSuite({
        SS: matAlgo08xS0Sid as unknown as AlgorithmFunction,
        DS: matAlgo01xDSid as unknown as AlgorithmFunction,
        SD: matAlgo02xDS0 as unknown as AlgorithmFunction,
      })
    );
  }
);
