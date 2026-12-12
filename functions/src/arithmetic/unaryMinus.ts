import { factory } from '../utils/factory.js';
import { deepMap } from '../utils/collection.js';
import { unaryMinusNumber } from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '../core/function/typed.js';
import type { ConfigOptions } from '../shared/config.js';

// Type definitions for unaryMinus
interface HasNegMethod {
  neg(): unknown;
}

interface UnitType {
  clone(): UnitType;
  valueType(): string;
  value: unknown;
}

interface UnaryMinusDependencies {
  typed: TypedFunction;
  config?: ConfigOptions;
  bignumber?: (value: number) => unknown;
  fraction?: (value: number) => unknown;
}

const name = 'unaryMinus';
const dependencies = ['typed', 'config', '?bignumber', '?fraction'];

/** Native MathTS negation using the configured numeric type for Booleans. */
export const createUnaryMinus = /* #__PURE__ */ factory(name, dependencies, buildUnaryMinus);

/** MathJS negation always converts a Boolean operand to a number. */
export const createCompatUnaryMinus = /* #__PURE__ */ factory(
  name,
  ['typed'],
  ({ typed }: Pick<UnaryMinusDependencies, 'typed'>) => buildUnaryMinus({ typed })
);

function buildUnaryMinus({ typed, config, bignumber, fraction }: UnaryMinusDependencies) {
  /**
   * Inverse the sign of a value, apply a unary minus operation.
   *
   * For matrices, the function is evaluated element wise. Boolean values and
   * strings will be converted to a number. For complex numbers, both real and
   * complex value are inverted.
   *
   * Syntax:
   *
   *    math.unaryMinus(x)
   *
   * Examples:
   *
   *    math.unaryMinus(3.5)      // returns -3.5
   *    math.unaryMinus(-4.2)     // returns 4.2
   *
   * See also:
   *
   *    add, subtract, unaryPlus
   *
   * @param  {number | BigNumber | bigint | Fraction | Complex | Unit | Array | Matrix} x Number to be inverted.
   * @return {number | BigNumber | bigint | Fraction | Complex | Unit | Array | Matrix} Returns the value with inverted sign.
   */
  return typed(name, {
    number: unaryMinusNumber,

    'Complex | BigNumber | Fraction': (x: HasNegMethod): unknown => x.neg(),

    bigint: (x: bigint): bigint => -x,

    Unit: typed.referToSelf((self: TypedFunction) => (x: UnitType): UnitType => {
      const res = x.clone();
      res.value = typed.find(self, res.valueType())(x.value);
      return res;
    }),

    boolean: function (x: boolean): number | bigint | unknown {
      // Convert boolean to number: true→1, false→0
      const numValue = x ? 1 : 0;
      const negValue = -numValue;

      // Return in configured number type
      const numberType = config?.number || 'number';

      switch (numberType) {
        case 'BigNumber':
          if (!bignumber) {
            throw new Error('BigNumber not available. Configure MathTS with BigNumber support.');
          }
          return bignumber(negValue);

        case 'bigint':
          return BigInt(negValue);

        case 'Fraction':
          if (!fraction) {
            throw new Error('Fraction not available. Configure MathTS with Fraction support.');
          }
          return fraction(negValue);

        case 'number':
        default:
          return negValue;
      }
    },

    // deep map collection, skip zeros since unaryMinus(0) = 0
    'Array | Matrix': typed.referToSelf(
      (self: TypedFunction) =>
        (x: unknown): unknown =>
          deepMap(x, self, true)
    ),

    // TODO: add support for string
  });
}
