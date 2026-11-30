import { factory } from '../utils/factory.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../core/config.js';
import type { Complex } from '../type/complex/Complex.js';
import type { BigNumber } from '../type/bignumber/BigNumber.js';
import { acoshNumber } from '../plain/number/index.js';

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
        if (x <= -1) {
          // Not `new Complex(x, 0).acosh()`, which is exact to an ulp: compat reproduces mathjs
          // through this factory, and its #1789 oracle sweep pins these values (this formula loses
          // half the digits near −1 and overflows below −1.3e154).
          return new Complex(Math.log(Math.sqrt(x * x - 1) - x), Math.PI);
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
