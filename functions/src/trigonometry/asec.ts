import { factory } from '../utils/factory.js';
import { Decimal } from 'decimal.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../shared/config.js';
import type { Complex } from '../type/complex/Complex.js';
import type { BigNumber } from '../type/bignumber/BigNumber.js';
import { asecNumber } from '../plain/number/index.js';

// Type definitions for asec
interface ComplexConstructor {
  new (re: number, im: number): Complex;
}

interface BigNumberConstructor {
  new (value: number): BigNumber;
}

interface AsecDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  Complex: ComplexConstructor;
  BigNumber: BigNumberConstructor;
}

const name = 'asec';
const dependencies = ['typed', 'config', 'Complex', 'BigNumber'];

export const createAsec = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, Complex, BigNumber }: AsecDependencies) => {
    /**
     * Calculate the inverse secant of a value. Defined as `asec(x) = acos(1/x)`.
     *
     * To avoid confusion with the matrix arcsecant, this function does not
     * apply to matrices.
     *
     * Syntax:
     *
     *    math.asec(x)
     *
     * Examples:
     *
     *    math.asec(2)             // returns 1.0471975511965979
     *    math.asec(math.sec(1.5)) // returns 1.5
     *
     *    math.asec(0.5)           // returns Complex 0 + 1.3169578969248166i
     *
     * See also:
     *
     *    acos, acot, acsc
     *
     * @param {number | BigNumber | Complex} x  Function input
     * @return {number | BigNumber | Complex} The arc secant of x
     */
    return typed(name, {
      number: function (x: number) {
        if (x <= -1 || x >= 1 || config.predictable) {
          return asecNumber(x);
        }
        // asec(x) = acos(1/x). The core Complex type has no asec method.
        return new Complex(1 / x, x > 0 && 1 / x !== Infinity ? -0 : 0).acos();
      },

      Complex: function (x: Complex) {
        // At 0 this stays acos(1/0) = acos(∞ + ∞i); elsewhere the Complex method stays finite
        // where 1/x overflows (|x| < 2^-1000).
        return x.re === 0 && x.im === 0 ? x.inverse().acos() : x.asec();
      },

      BigNumber: function (x: BigNumber): BigNumber {
        return new BigNumber(1).div(x as unknown as Decimal).acos() as unknown as BigNumber;
      },
    }) as TypedFunction;
  }
);
