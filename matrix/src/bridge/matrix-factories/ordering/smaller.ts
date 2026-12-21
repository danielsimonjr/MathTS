import { unorderedComplex } from './complex-order.js';
import {
  nearlyEqualBigNumber as bigNearlyEqual,
  nearlyEqual,
  factory,
  type ConfigOptions,
} from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { comparisonRows } from '../../collection-binary.js';
import { mixedOrderRows } from '../../live-tolerance.js';
import { createCompareUnits } from './compareUnits.js';

// Type definitions for smaller
interface BigNumberType {
  lessThan(n: BigNumberType): boolean;
}

interface FractionType {
  compare(n: FractionType): number;
}

interface BigNumberFactory {
  (value: unknown): BigNumberType;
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

interface SmallerDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  bignumber: BigNumberFactory;
  matrix: MatrixFactory;
  DenseMatrix: DenseMatrixConstructor;

  SparseMatrix: SparseMatrixConstructor;
}

interface SmallerNumberDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
}

const name = 'smaller';
const dependencies = ['typed', 'config', 'bignumber', 'matrix', 'DenseMatrix', 'SparseMatrix'];

export const createSmaller = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, bignumber, matrix, DenseMatrix, SparseMatrix }: SmallerDependencies) => {
    const compareUnits = createCompareUnits({ typed });

    /**
     * Test whether value x is smaller than y.
     *
     * The function returns true when x is smaller than y and the relative
     * difference between x and y is smaller than the configured relTol and absTol. The
     * function cannot be used to compare values smaller than approximately 2.22e-16.
     *
     * For matrices, the function is evaluated element wise.
     * Strings are compared by their numerical value.
     *
     * Syntax:
     *
     *    math.smaller(x, y)
     *
     * Examples:
     *
     *    math.smaller(2, 3)            // returns true
     *    math.smaller(5, 2 * 2)        // returns false
     *
     *    const a = math.unit('5 cm')
     *    const b = math.unit('2 inch')
     *    math.smaller(a, b)            // returns true
     *
     * See also:
     *
     *    equal, unequal, smallerEq, smaller, smallerEq, compare
     *
     * @param  {number | BigNumber | bigint | Fraction | boolean | Unit | string | Array | Matrix} x First value to compare
     * @param  {number | BigNumber | bigint | Fraction | boolean | Unit | string | Array | Matrix} y Second value to compare
     * @return {boolean | Array | Matrix} Returns true when the x is smaller than y, else returns false
     */
    function bignumSmaller(x: BigNumberType, y: BigNumberType): boolean {
      return x.lessThan(y) && !bigNearlyEqual(x, y, config.relTol, config.absTol);
    }

    return typed(
      name,
      createSmallerNumber({ typed, config }),
      {
        'boolean, boolean': (x: boolean, y: boolean): boolean => x < y,

        'BigNumber, BigNumber': bignumSmaller,

        'bigint, bigint': (x: bigint, y: bigint): boolean => x < y,

        'Fraction, Fraction': (x: FractionType, y: FractionType): boolean => x.compare(y) === -1,

        ...mixedOrderRows(bignumber, bignumSmaller),
        'Complex, Complex': unorderedComplex,
      },
      compareUnits,
      comparisonRows(typed, matrix, DenseMatrix, SparseMatrix)
    );
  }
);

export const createSmallerNumber = /* #__PURE__ */ factory(
  name,
  ['typed', 'config'],
  ({ typed, config }: SmallerNumberDependencies) => {
    return typed(name, {
      'number, number': function (x: number, y: number): boolean {
        return x < y && !nearlyEqual(x, y, config.relTol, config.absTol);
      },
    });
  }
);
