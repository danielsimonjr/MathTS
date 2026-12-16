import { factory, cscNumber } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type BigNumberInstance as BigNumber,
  type FactoryComplex as Complex,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { createTrigUnit } from '../trigUnit.js';

// Type definitions for csc
interface BigNumberConstructor {
  new (value: number): BigNumber;
}

interface CscDependencies {
  typed: TypedFunction;
  BigNumber: BigNumberConstructor;
}

const name = 'csc';
const dependencies = ['typed', 'BigNumber'];

export const createCsc = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, BigNumber }: CscDependencies) => {
    const trigUnit = createTrigUnit({ typed });

    /**
     * Calculate the cosecant of a value, defined as `csc(x) = 1/sin(x)`.
     *
     * To avoid confusion with the matrix cosecant, this function does not
     * apply to matrices.
     *
     * Syntax:
     *
     *    math.csc(x)
     *
     * Examples:
     *
     *    math.csc(2)      // returns number 1.099750170294617
     *    1 / math.sin(2)  // returns number 1.099750170294617
     *
     * See also:
     *
     *    sin, sec, cot
     *
     * @param {number | BigNumber | Complex | Unit} x  Function input
     * @return {number | BigNumber | Complex} Cosecant of x
     */
    return typed(
      name,
      {
        number: cscNumber,
        Complex: (x: Complex) => x.csc(),
        BigNumber: (x: BigNumber): BigNumber =>
          new BigNumber(1).div(x.sin()) as unknown as BigNumber,
      },
      trigUnit
    ) as TypedFunction;
  }
);
