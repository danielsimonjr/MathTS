import type { BigNumber } from '../../types/bignumber/bignumber.js';

/** Native unary operations exposed by compatibility decimal constructors. */
export const unaryTranscendentals = [
  'sqrt',
  'cbrt',
  'exp',
  'ln',
  'log10',
  'log2',
  'acos',
  'acosh',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'cos',
  'cosh',
  'sin',
  'sinh',
  'tan',
  'tanh',
] as const;

type DecimalInput = ConstructorParameters<typeof BigNumber>[0];
type DecimalConstructor = new (value: DecimalInput) => BigNumber;

/** Add constructor-level native decimal operations while preserving the receiver's result type. */
export function installDecimalTranscendentals(constructor: DecimalConstructor): void {
  for (const name of unaryTranscendentals) {
    const methods = {
      [name](this: DecimalConstructor, value: DecimalInput): BigNumber {
        const operand = new this(value);
        const result = operand[name]();
        return new this(operand.isZero() && operand.isNegative() && result.isZero() ? -0 : result);
      },
    };
    Object.defineProperty(constructor, name, {
      value: methods[name],
      writable: true,
      configurable: true,
    });
  }
}
