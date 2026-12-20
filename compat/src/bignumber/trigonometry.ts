import { decimalTrig, type TrigMethod } from '@danielsimonjr/mathts-numbers/internal';
import { BigNumber as NativeBigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import { decimalFieldDisplayValue } from '@danielsimonjr/mathts-core/internal/decimal-fields';
import { runWithConfig } from '@danielsimonjr/mathts-functions';
import {
  BigNumber as CompatBigNumber,
  compatDecimalText,
  type CompatDecimalBigNumberCtor,
} from './bignumber.js';

import { copyTrigFunctionSurface } from '../complex/compat-trig-complex.js';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';

import {
  type ConfigSlice,
  precisionOfClass,
  precisionOfOperand,
  ctorOfOperand,
} from './decimal-operand.js';
type UnaryFn = (...args: unknown[]) => unknown;

/** The position of the reciprocal determines which constructor rounds each step. */
export type TrigCompute = {
  method: TrigMethod;
  reciprocal?: 'before' | 'after';
  nativeAbove?: number;
};

/** Above this magnitude, preserve the existing direct hyperbolic dispatch. */
export const DECIMAL_HYPERBOLIC_LIMIT = 1e5;

const hyperbolic = (compute: TrigCompute): TrigCompute => ({
  ...compute,
  nativeAbove: DECIMAL_HYPERBOLIC_LIMIT,
});

/** The 24 unary trig functions that mathjs defines for a BigNumber. */
export type CompatTrigName =
  | 'sin'
  | 'cos'
  | 'tan'
  | 'cot'
  | 'sec'
  | 'csc'
  | 'asin'
  | 'acos'
  | 'atan'
  | 'acot'
  | 'asec'
  | 'acsc'
  | 'sinh'
  | 'cosh'
  | 'tanh'
  | 'coth'
  | 'sech'
  | 'csch'
  | 'asinh'
  | 'acosh'
  | 'atanh'
  | 'acoth'
  | 'asech'
  | 'acsch';

const onOperand = (method: TrigMethod): TrigCompute => ({ method });
const reciprocalOf = (method: TrigMethod): TrigCompute => ({ method, reciprocal: 'after' });
const ofReciprocal = (method: TrigMethod): TrigCompute => ({ method, reciprocal: 'before' });

/**
 * The BigNumber signature of each mathjs 15.3.0 trig function
 * (`mathjs/src/function/trigonometry/*.js`), formula for formula.
 */
export const COMPAT_BIGNUMBER_TRIG: Readonly<Record<CompatTrigName, TrigCompute>> = {
  sin: onOperand('sin'),
  cos: onOperand('cos'),
  tan: onOperand('tan'),
  cot: reciprocalOf('tan'),
  sec: reciprocalOf('cos'),
  csc: reciprocalOf('sin'),
  asin: onOperand('asin'),
  acos: onOperand('acos'),
  atan: onOperand('atan'),
  acot: ofReciprocal('atan'),
  asec: ofReciprocal('acos'),
  acsc: ofReciprocal('asin'),
  sinh: hyperbolic(onOperand('sinh')),
  cosh: hyperbolic(onOperand('cosh')),
  tanh: hyperbolic(onOperand('tanh')),
  coth: hyperbolic(reciprocalOf('tanh')),
  sech: hyperbolic(reciprocalOf('cosh')),
  csch: hyperbolic(reciprocalOf('sinh')),
  asinh: onOperand('asinh'),
  acosh: onOperand('acosh'),
  atanh: onOperand('atanh'),
  acoth: ofReciprocal('atanh'),
  asech: ofReciprocal('acosh'),
  acsch: ofReciprocal('asinh'),
};

function readCtorNumber(ctor: CompatDecimalBigNumberCtor, key: string, fallback: number): number {
  const value = Reflect.get(ctor, key);
  return typeof value === 'number' ? value : fallback;
}

function isCompatBigNumberArgument(x: unknown): x is { toString(): string } {
  if (isBigNumber(x)) return true;
  return (
    typeof x === 'object' && x !== null && (x as { isBigNumber?: boolean }).isBigNumber === true
  );
}
/**
 * Route single BigNumber arguments to the native kernels. Preserve the wrapped
 * function for the other signatures.
 *
 * @param getConfig - Active compat instance configuration slice.
 * @param getBigNumberCtor - The instance-scoped `BigNumber` class constructor.
 * @returns A helper that wraps a function with a {@link TrigCompute} formula.
 */
export function createCompatBigNumberTrigWrap(
  getConfig: () => ConfigSlice,
  getBigNumberCtor: () => CompatDecimalBigNumberCtor
) {
  const applyBigNumberUnary = (operand: { toString(): string }, compute: TrigCompute): unknown => {
    const configSlice = getConfig();
    const instanceCtor = getBigNumberCtor();
    const instancePrec = precisionOfClass(instanceCtor, configSlice.precision ?? 64);
    const operandPrec = precisionOfOperand(operand, instancePrec);
    const operandCtor = ctorOfOperand(operand, instanceCtor);
    const { method, reciprocal } = compute;
    const text = compatDecimalText(operand);
    const resultCtor = reciprocal ? instanceCtor : operandCtor;
    const precision = reciprocal ? instancePrec : operandPrec;
    const evaluate = (value: string, ctor: CompatDecimalBigNumberCtor, pr: number) =>
      decimalTrig(method, value, pr, readCtorNumber(ctor, 'rounding', 4));
    return runWithConfig({ ...configSlice, precision }, () => {
      if (reciprocal === 'before') {
        const inv = new instanceCtor(1).div(new instanceCtor(text));
        return new instanceCtor(evaluate(compatDecimalText(inv), instanceCtor, instancePrec));
      }
      const digits = evaluate(text, operandCtor, operandPrec);
      return reciprocal === 'after'
        ? new instanceCtor(1).div(new instanceCtor(digits))
        : new resultCtor(digits);
    });
  };

  return function wrapCompatBigNumberUnaryTrig(base: UnaryFn, compute: TrigCompute): UnaryFn {
    const wrapped: UnaryFn = (...args: unknown[]) => {
      const x = args[0];
      if (args.length === 1 && isCompatBigNumberArgument(x)) {
        if (compute.nativeAbove === undefined) return applyBigNumberUnary(x, compute);
        // Compare the full coefficient at the same exponent bounds as the Decimal
        // input. Edited compatibility fields can change the value shown by toString.
        const magnitude =
          x instanceof NativeBigNumber
            ? NativeBigNumber.prototype.abs.call(
                (decimalFieldDisplayValue(NativeBigNumber, x) ?? x).withExponentBounds(-9e15, 9e15)
              )
            : NativeBigNumber.from(x.toString()).abs();
        const tooLarge = magnitude.isFinite() && magnitude.greaterThan(compute.nativeAbove);
        if (!tooLarge) return applyBigNumberUnary(x, compute);
      }
      return base(...args);
    };
    copyTrigFunctionSurface(base, wrapped);
    return wrapped;
  };
}

/** Maximum precision for an atan2 quadrant that needs four guard digits of π. */
export const ATAN2_QUADRANT_PRECISION_LIMIT = 1021;

/** Resolve atan2 quadrants at signed zero and infinity before native decimals normalize zero. */
export function compatDecimalAtan2Boundary(
  y: string | number,
  x: string | number,
  instanceCtor: CompatDecimalBigNumberCtor,
  fallbackPrecision: number
): string {
  const precision = precisionOfClass(instanceCtor, fallbackPrecision);
  const ordinate = NativeBigNumber.from(y);
  let abscissa = NativeBigNumber.from(x);
  const negativeY = hasNegativeSign(y);
  const negativeX = hasNegativeSign(x);
  if (ordinate.isNaN() || abscissa.isNaN()) return 'NaN';
  if (ordinate.isFinite() && !negativeX && (ordinate.isZero() || abscissa.isInfinite())) {
    return negativeY ? '-0' : '0';
  }
  // The reference uses four guard digits for π/2, π/4, and 3π/4.
  const wholePi = ordinate.isFinite() && (ordinate.isZero() || abscissa.isInfinite());
  if (precision > (wholePi ? 1025 : ATAN2_QUADRANT_PRECISION_LIMIT)) {
    throw new Error('[DecimalError] Precision limit exceeded');
  }
  if (ordinate.isZero() && abscissa.isZero() && negativeX) {
    abscissa = NativeBigNumber.from(-1);
  }
  const magnitude = runWithConfig({ precision: precision + 8 }, () =>
    NativeBigNumber.atan2(ordinate.abs(), abscissa)
  );
  const rounding = decimalRoundingFromCode((instanceCtor as typeof CompatBigNumber).rounding);
  // At the table limit MathJS rounds the stored last digit with a sticky remainder.
  // Reproduce that boundary from native π, whose half-up rounding gives the stored digit.
  const angle =
    precision === 1025
      ? NativeBigNumber.from(magnitude.toFixed(precision - 1, 4) + '1')
      : magnitude;
  const text = angle.roundToPrecision(precision, rounding).toString();
  return negativeY ? '-' + text : text;
}

function hasNegativeSign(value: string | number): boolean {
  return typeof value === 'string' ? value.startsWith('-') : value < 0 || Object.is(value, -0);
}
