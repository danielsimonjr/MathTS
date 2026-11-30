import { factory } from '../utils/factory.js';
import { Decimal } from 'decimal.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../core/config.js';
import type { Complex } from '../type/complex/Complex.js';
import type { BigNumber } from '../type/bignumber/BigNumber.js';
import { asechNumber } from '../plain/number/index.js';

// Type definitions for asech
interface ComplexConstructor {
  new (re: number, im: number): Complex;
}

interface BigNumberConstructor {
  new (value: number): BigNumber;
}

interface AsechDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  Complex: ComplexConstructor;
  BigNumber: BigNumberConstructor;
}

const name = 'asech';
const dependencies = ['typed', 'config', 'Complex', 'BigNumber'];

export const createAsech = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, Complex, BigNumber }: AsechDependencies) => {
    /**
     * Calculate the hyperbolic arcsecant of a value,
     * defined as `asech(x) = acosh(1/x) = ln(sqrt(1/x^2 - 1) + 1/x)`.
     *
     * To avoid confusion with the matrix hyperbolic arcsecant, this function
     * does not apply to matrices.
     *
     * Syntax:
     *
     *    math.asech(x)
     *
     * Examples:
     *
     *    math.asech(0.5)       // returns 1.3169578969248166
     *
     * See also:
     *
     *    acsch, acoth
     *
     * @param {number | BigNumber | Complex} x  Function input
     * @return {number | BigNumber | Complex} Hyperbolic arcsecant of x
     */
    return typed(name, {
      number: function (x: number) {
        if ((x <= 1 && x >= -1) || config.predictable) {
          const xInv = 1 / x;
          if (xInv > 0 || config.predictable) {
            return asechNumber(x);
          }

          // Not `new Complex(xInv, 0).acosh()`: compat reproduces mathjs through this factory, and
          // its #1789 oracle sweep pins these values (see acosh.ts).
          const ret = Math.sqrt(xInv * xInv - 1);
          return new Complex(Math.log(ret - xInv), Math.PI);
        }

        // asech(x) = acosh(1/x). The core Complex type has no asech method.
        return new Complex(1 / x, 0).acosh();
      },

      Complex: function (x: Complex) {
        // The Complex method stays finite where 1/x overflows (|x| < 2^-1000).
        return x.asech();
      },

      BigNumber: function (x: BigNumber): BigNumber {
        return new BigNumber(1).div(x as unknown as Decimal).acosh() as unknown as BigNumber;
      },
    }) as TypedFunction;
  }
);
