import { decimalPower } from '@danielsimonjr/mathts-numbers/internal';

import { runWithConfig } from '@danielsimonjr/mathts-functions';
import { BigNumber as CompatBigNumber, compatDecimalText } from './bignumber.js';
import { instanceConfigScope } from './compat-bignumber-instance.js';
import { type ConfigSlice, precisionOfOperand, ctorOfOperand } from './decimal-operand.js';

/**
 * Evaluate BigNumber powers at the base constructor's precision. Use native
 * MathTS for safe integer exponents and terminal values, and preserve Decimal
 * rounding in the remaining exponent cases.
 *
 * @param x - The base.
 * @param y - The exponent.
 * @param config - The active config slice (its `precision` applies to a classless operand).
 * @returns The power, a BigNumber of the class of `x`.
 */
export function compatDecimalPow(
  x: { toString(): string },
  y: { isInteger(): boolean; toString(): string },
  config: ConfigSlice
): unknown {
  const precision = precisionOfOperand(x, config.precision ?? 64);
  const resultCtor = ctorOfOperand(x, CompatBigNumber);
  const base = compatDecimalText(x);
  const exponent = compatDecimalText(y);
  const terminal = /^(?:NaN|[+-]?(?:Infinity|0))$/;
  const unitBase = /^-?1(?:e\+0)?$/.test(base);
  return runWithConfig({ ...config, precision }, () => {
    if (
      terminal.test(base) ||
      terminal.test(exponent) ||
      (y.isInteger() ? Number.isSafeInteger(Number(exponent)) : base[0] === '-' || unitBase)
    ) {
      instanceConfigScope.enter();
      try {
        return CompatBigNumber.pow.call(resultCtor as typeof CompatBigNumber, base, exponent);
      } finally {
        instanceConfigScope.exit();
      }
    }
    const owner = resultCtor as typeof CompatBigNumber;
    const power = new resultCtor(exponent);
    if (!power.d?.[0]) return new resultCtor((+base) ** +power);
    return new resultCtor(
      decimalPower(
        base,
        compatDecimalText(power),
        precision,
        owner.rounding ?? 4,
        owner.minE,
        owner.maxE
      )
    );
  });
}
