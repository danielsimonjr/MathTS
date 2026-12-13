import { unorderedComplex } from './complex-order.js';
import {
  nearlyEqualBigNumber as bigNearlyEqual,
  nearlyEqual,
  factory,
  type ConfigOptions,
} from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { comparisonRows } from '@danielsimonjr/mathts-matrix/internal';
import { createCompareUnits } from './compareUnits.js';

// Type definitions for largerEq
interface BigNumberType {
  greaterThanOrEqual(n: BigNumberType): boolean;
}

interface FractionType {
  compare(n: FractionType): number;
}

interface MatrixFactory {
  (...args: unknown[]): unknown;
}

interface DenseMatrixConstructor {
  new (...args: unknown[]): unknown;
}

interface SparseMatrixConstructor {
  new (...args: unknown[]): unknown;
}

interface LargerEqDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  matrix: MatrixFactory;
  DenseMatrix: DenseMatrixConstructor;

  SparseMatrix: SparseMatrixConstructor;
}

interface LargerEqNumberDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
}

const name = 'largerEq';
const dependencies = ['typed', 'config', 'matrix', 'DenseMatrix', 'SparseMatrix'];

export const createLargerEq = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, matrix, DenseMatrix, SparseMatrix }: LargerEqDependencies) => {
    const compareUnits = createCompareUnits({ typed });

    /**
     * Test whether value x is larger or equal to y.
     *
     * The function returns true when x is larger than y or the relative
     * difference between x and y is smaller than the configured relTol and absTol. The
     * function cannot be used to compare values smaller than approximately 2.22e-16.
     *
     * For matrices, the function is evaluated element wise.
     * Strings are compared by their numerical value.
     *
     * Syntax:
     *
     *    math.largerEq(x, y)
     *
     * Examples:
     *
     *    math.larger(2, 1 + 1)         // returns false
     *    math.largerEq(2, 1 + 1)       // returns true
     *
     * See also:
     *
     *    equal, unequal, smaller, smallerEq, larger, compare
     *
     * @param  {number | BigNumber | bigint | Fraction | boolean | Unit | string | Array | Matrix} x First value to compare
     * @param  {number | BigNumber | bigint | Fraction | boolean | Unit | string | Array | Matrix} y Second value to compare
     * @return {boolean | Array | Matrix} Returns true when the x is larger or equal to y, else returns false
     */
    return typed(
      name,
      createLargerEqNumber({ typed, config }),
      {
        'boolean, boolean': (x: boolean, y: boolean): boolean => x >= y,

        'BigNumber, BigNumber': function (x: BigNumberType, y: BigNumberType): boolean {
          return x.greaterThanOrEqual(y) || bigNearlyEqual(x, y, config.relTol, config.absTol);
        },

        'bigint, bigint': function (x: bigint, y: bigint): boolean {
          return x >= y;
        },

        'Fraction, Fraction': (x: FractionType, y: FractionType): boolean => x.compare(y) !== -1,

        'Complex, Complex': unorderedComplex,
      },
      compareUnits,
      comparisonRows(typed, matrix, DenseMatrix, SparseMatrix)
    );
  }
);

export const createLargerEqNumber = /* #__PURE__ */ factory(
  name,
  ['typed', 'config'],
  ({ typed, config }: LargerEqNumberDependencies) => {
    return typed(name, {
      'number, number': function (x: number, y: number): boolean {
        return x >= y || nearlyEqual(x, y, config.relTol, config.absTol);
      },
    });
  }
);
