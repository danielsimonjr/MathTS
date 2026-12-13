import { factory, type ConfigOptions, acoshNumber } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type FactoryComplex as Complex,
  type BigNumberInstance as BigNumber,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for acosh
interface ComplexConstructor {
  new (re: number, im: number): Complex;
}

interface AcoshDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  Complex: ComplexConstructor;
}

const name = 'acosh';
const dependencies = ['typed', 'config', 'Complex'];

export const createAcosh = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, Complex }: AcoshDependencies) => {
    /**
     * Calculate the hyperbolic arccos of a value,
     * defined as `acosh(x) = ln(sqrt(x^2 - 1) + x)`.
     *
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.acosh(x)
     *
     * Examples:
     *
     *    math.acosh(1.5)       // returns 0.9624236501192069
     *
     * See also:
     *
     *    cosh, asinh, atanh
     *
     * @param {number | BigNumber | Complex} x  Function input
     * @return {number | BigNumber | Complex} Hyperbolic arccosine of x
     */
    return typed(name, {
      number: function (x: number) {
        if (x >= 1 || config.predictable) {
          return acoshNumber(x);
        }
        return new Complex(x, 0).acosh();
      },

      Complex: function (x: Complex) {
        return x.acosh();
      },

      BigNumber: function (x: BigNumber): BigNumber {
        return (x as unknown as { acosh(): BigNumber }).acosh();
      },
    }) as TypedFunction;
  }
);
