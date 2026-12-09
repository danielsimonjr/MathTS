import { factory } from '../utils/factory.js';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../core/config.js';
import type { Complex } from '../type/complex/Complex.js';
import type { BigNumber } from '../type/bignumber/BigNumber.js';
import { acothNumber } from '../plain/number/index.js';

// Type definitions for acoth
interface ComplexConstructor {
  new (re: number, im: number): Complex;
}

interface BigNumberValue extends BigNumber {
  divide(n: BigNumberValue): BigNumberValue;
  atanh(): BigNumberValue;
}

interface BigNumberConstructor {
  new (value: number): BigNumberValue;
}

interface AcothDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  Complex: ComplexConstructor;
  BigNumber: BigNumberConstructor;
}

const name = 'acoth';
const dependencies = ['typed', 'config', 'Complex', 'BigNumber'];

export const createAcoth = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config, Complex, BigNumber }: AcothDependencies) => {
    /**
     * Calculate the inverse hyperbolic tangent of a value,
     * defined as `acoth(x) = atanh(1/x) = (ln((x+1)/x) + ln(x/(x-1))) / 2`.
     *
     * To avoid confusion with the matrix inverse hyperbolic tangent, this
     * function does not apply to matrices.
     *
     * Syntax:
     *
     *    math.acoth(x)
     *
     * Examples:
     *
     *    math.acoth(0.5)     // returns 0.5493061443340548 - 1.5707963267948966i
     *
     * See also:
     *
     *    acsch, asech
     *
     * @param {number | BigNumber | Complex} x  Function input
     * @return {number | BigNumber | Complex} Hyperbolic arccotangent of x
     */
    return typed(name, {
      number: function (x: number) {
        if (x === 0 && !config.predictable) {
          // acoth(0) = atanh(±∞) = ±0 + iπ/2 (C99 / cmath). `-0` keeps the signed real zero.
          // With `predictable`, a number argument gives a number: the real formula, NaN (#1789).
          return new Complex(1 / x, 0).atanh();
        }
        if (x >= 1 || x <= -1 || config.predictable) {
          return acothNumber(x);
        }
        // acoth(x) = atanh(1/x) = atanh(1/(x + 0i)), and 1/(x + 0i) = 1/x − 0i: the side below the
        // cut, as mathjs gives. The core Complex type has no acoth method.
        return new Complex(1 / x, x > 0 && 1 / x !== Infinity ? -0 : 0).atanh();
      },

      Complex: function (x: Complex) {
        // The Complex method stays finite where 1/x overflows (|x| < 2^-1000).
        return x.acoth();
      },

      BigNumber: function (x: BigNumberValue): BigNumberValue {
        // Use the instance methods (divide/atanh), not decimal.js `div`/`atanh` on a
        // cast. The published Decimal shell is not a decimal.js instance.
        return new BigNumber(1).divide(x).atanh();
      },
    }) as TypedFunction;
  }
);
