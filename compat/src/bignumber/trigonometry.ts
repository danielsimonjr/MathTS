/**
 * BigNumber unary trig for mathjs 15.3.0 (#1780, #1789).
 *
 * mathjs evaluates every BigNumber trig function with decimal.js, and the
 * precision is a property of a BigNumber class, not of the call:
 *
 *  - a method of the operand (`x.sin()`) runs at the precision of the class of
 *    `x`, and its result belongs to that class;
 *  - `new BigNumber(1).div(...)` runs at the precision of the instance that
 *    owns the function, and its result belongs to that instance.
 *
 * So `cos` of a 238-digit BigNumber on a 15-digit instance has 238 digits, and
 * `cot` of the same operand has 15. This module evaluates the mathjs formula of
 * each function with decimal.js itself, on a class of each of the two
 * precisions, so every digit, every pole and every out-of-range NaN is the one
 * mathjs returns. The native BigNumber keeps guard digits and rounds correctly,
 * which is a different (and for most arguments more accurate) last digit.
 */

import { Decimal } from 'decimal.js';
import { BigNumber as NativeBigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import { decimalFieldDisplayValue } from '@danielsimonjr/mathts-core/internal/decimal-fields';
import { runWithConfig } from '@danielsimonjr/mathts-functions';
import {
  BigNumber as CompatBigNumber,
  compatDecimalText,
  type CompatDecimalBigNumberCtor,
} from './bignumber.js';
import { isValidInstancePrecision } from './compat-bignumber-instance.js';
import { copyTrigFunctionSurface } from '../complex/compat-trig-complex.js';
import {
  decimalRoundingFromCode,
  nativeForwardCircularTrig,
  nativeForwardHyperbolicTrig,
  nativeInverseTrig,
  type NativeForwardCircularTrigName,
  type NativeForwardHyperbolicTrigName,
  type NativeInverseTrigName,
} from '@danielsimonjr/mathts-core/internal';

import {
  type ConfigSlice,
  type DecimalCtor,
  decimalClassAt,
  precisionOfClass,
  precisionOfOperand,
  ctorOfOperand,
} from './decimal-operand.js';
type UnaryFn = (...args: unknown[]) => unknown;

type NativeDirectFn = (text: string, pr: number, rm: number) => string | undefined;

/**
 * One mathjs BigNumber trig formula.
 *
 * `run` receives the operand as a decimal.js value of the operand's class, and
 * `Instance`, the decimal.js class at the precision of the owning instance.
 * `owner` names the class the result belongs to. Above `nativeAbove` (in
 * absolute value) the argument goes to the wrapped native function instead.
 */
export type TrigCompute = {
  owner: 'operand' | 'instance';
  run: (
    x: Decimal,
    Instance: DecimalCtor,
    owner: CompatDecimalBigNumberCtor,
    operandOwner: CompatDecimalBigNumberCtor
  ) => Decimal;
  nativeAbove?: number;
  propagateNaN?: true;
  terminalMethod?:
    'sin' | 'cos' | 'tan' | 'asin' | 'sinh' | 'cosh' | 'tanh' | 'asinh' | 'acosh' | 'atanh';
  nativeFn?: NativeDirectFn;
  nativeKind?: 1 | 2 | 3;
};

/**
 * The largest |x| the decimal.js hyperbolic functions get.
 *
 * decimal.js reduces the argument of `sinh` / `cosh` / `tanh` by repeated
 * division and takes time in proportion to |x|: about 0.7 s at 1e5 and no
 * answer within 30 s from 1e6 (measured with mathjs 15.3.0, precision 64), so
 * `mathjs.tanh(bignumber('1e50'))` does not return. There is no mathjs value to
 * match above this bound, and the native BigNumber answers at once (`tanh` is
 * 1, `sinh` overflows to Infinity), as it did before #1789.
 */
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

type NativeTrigName =
  NativeInverseTrigName | NativeForwardCircularTrigName | NativeForwardHyperbolicTrigName;

type NativeEvalFn<M extends string> = (
  name: M,
  text: string,
  pr: number,
  rm: number
) => string | undefined;

const onOperand = <M extends NativeTrigName>(
  method: M,
  evalFn: NativeEvalFn<M>,
  terminal?: true
): TrigCompute => ({
  owner: 'operand',
  run: (x) => x[method](),
  terminalMethod: terminal && method !== 'acos' && method !== 'atan' ? method : undefined,
  propagateNaN: true,
  nativeFn: (t, p, r) => evalFn(method, t, p, r),
  nativeKind: 1,
});
function divideReciprocal(
  denominator: Decimal,
  Destination: DecimalCtor,
  owner: CompatDecimalBigNumberCtor
): Decimal {
  const { minE, maxE } = Destination;
  const native = NativeBigNumber.config();
  // Limit the scaled numerator to the native small-power cache. Decimal
  // can finish an exact reciprocal without constructing 10^precision.
  if (
    native.minExponent <= minE &&
    native.maxExponent >= maxE &&
    (!denominator.isFinite() || Destination.precision + denominator.sd() + 10 <= 2048)
  ) {
    const inverse = new owner(1).div(new owner(denominator.valueOf()));
    return new Destination(inverse.valueOf());
  }
  return new Destination(1).div(denominator);
}

/** `new BigNumber(1).div(f(x))`: the method at the operand's precision, the division at the instance's. */
const reciprocalOf = <M extends NativeForwardCircularTrigName | NativeForwardHyperbolicTrigName>(
  method: M,
  evalFn: NativeEvalFn<M>
): TrigCompute => ({
  owner: 'instance',
  propagateNaN: true,
  nativeFn: (t, p, r) => evalFn(method, t, p, r),
  nativeKind: 2,
  run: (x, Instance, owner, operandOwner) => {
    const trig = x[method]();
    const operand = operandOwner as typeof CompatBigNumber;
    const destination = owner as typeof CompatBigNumber;
    if (
      operand.minE !== Instance.minE ||
      operand.maxE !== Instance.maxE ||
      destination.minE !== Instance.minE ||
      destination.maxE !== Instance.maxE
    ) {
      return new Instance(1).div(trig);
    }
    return divideReciprocal(trig, Instance, owner);
  },
});
/** `g(new BigNumber(1).div(x))`: both steps at the instance's precision. */
const ofReciprocal = (method: NativeInverseTrigName): TrigCompute => ({
  owner: 'instance',
  propagateNaN: true,
  nativeFn: (t, p, r) => nativeInverseTrig(method, t, p, r),
  nativeKind: 3,
  run: (x, Instance, owner) => {
    const { minE, maxE } = owner as typeof CompatBigNumber;
    const customBounds = minE !== Instance.minE || maxE !== Instance.maxE;
    // With tight bounds Decimal's inverse trig iterations can stop converging.
    // Only use a custom range when the divisor coerces to zero or infinity
    // and the terminal angle is within Decimal's four-guard-digit π table.
    if (
      customBounds &&
      (Instance.precision > ATAN2_QUADRANT_PRECISION_LIMIT ||
        (x.isFinite() && !x.isZero() && x.e >= minE && x.e <= maxE))
    ) {
      return new Instance(1).div(x)[method]();
    }
    const Destination = customBounds
      ? decimalClassAt(Instance.precision, owner, { minE, maxE })
      : Instance;
    const denominator = new Destination(x);
    return divideReciprocal(denominator, Destination, owner)[method]();
  },
});

const inv = nativeInverseTrig;
const circ = nativeForwardCircularTrig;
const hyp = nativeForwardHyperbolicTrig;

/**
 * The BigNumber signature of each mathjs 15.3.0 trig function
 * (`mathjs/src/function/trigonometry/*.js`), formula for formula.
 */
export const COMPAT_BIGNUMBER_TRIG: Readonly<Record<CompatTrigName, TrigCompute>> = {
  sin: onOperand('sin', circ, true),
  cos: onOperand('cos', circ, true),
  tan: onOperand('tan', circ, true),
  cot: reciprocalOf('tan', circ),
  sec: reciprocalOf('cos', circ),
  csc: reciprocalOf('sin', circ),
  asin: onOperand('asin', inv, true),
  acos: onOperand('acos', inv),
  atan: onOperand('atan', inv),
  acot: ofReciprocal('atan'),
  asec: ofReciprocal('acos'),
  acsc: ofReciprocal('asin'),
  sinh: hyperbolic(onOperand('sinh', hyp, true)),
  cosh: hyperbolic(onOperand('cosh', hyp, true)),
  tanh: hyperbolic(onOperand('tanh', hyp, true)),
  coth: hyperbolic(reciprocalOf('tanh', hyp)),
  sech: hyperbolic(reciprocalOf('cosh', hyp)),
  csch: hyperbolic(reciprocalOf('sinh', hyp)),
  asinh: onOperand('asinh', inv, true),
  acosh: onOperand('acosh', inv, true),
  atanh: onOperand('atanh', inv, true),
  acoth: ofReciprocal('atanh'),
  asech: ofReciprocal('acosh'),
  acsch: ofReciprocal('asinh'),
};

function readCtorNumber(ctor: CompatDecimalBigNumberCtor, key: string, fallback: number): number {
  const value = Reflect.get(ctor, key);
  return typeof value === 'number' ? value : fallback;
}

function hasDefaultBounds(ctor: CompatDecimalBigNumberCtor): boolean {
  return (
    readCtorNumber(ctor, 'minE', -9e15) === -9e15 && readCtorNumber(ctor, 'maxE', 9e15) === 9e15
  );
}

function isCompatBigNumberArgument(x: unknown): x is { toString(): string } {
  if (isBigNumber(x)) return true;
  return (
    typeof x === 'object' && x !== null && (x as { isBigNumber?: boolean }).isBigNumber === true
  );
}
function parseFiniteDomainValue(text: string): NativeBigNumber | undefined {
  try {
    const value = NativeBigNumber.from(text);
    return value.isFinite() ? value : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Build the wrapper that sends a single BigNumber argument through a mathjs
 * decimal.js formula and every other call to the wrapped function.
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
    const ownedByOperand = compute.owner === 'operand';
    const resultCtor = ownedByOperand ? operandCtor : instanceCtor;
    const text = compatDecimalText(operand);
    if (text === 'NaN' && compute.propagateNaN) return new resultCtor(NaN);
    const trig = COMPAT_BIGNUMBER_TRIG;
    const needsDomainCheck =
      compute === trig.asin ||
      compute === trig.acos ||
      compute === trig.atanh ||
      compute === trig.acosh;
    const domainValue = needsDomainCheck ? parseFiniteDomainValue(text) : undefined;
    const magnitude = domainValue?.abs();
    if (
      magnitude &&
      (((compute === trig.asin || compute === trig.acos || compute === trig.atanh) &&
        magnitude.greaterThan(1)) ||
        (compute === trig.acosh && domainValue?.greaterThan(0) && domainValue.lessThan(1)))
    ) {
      return new resultCtor(NaN);
    }
    const method = compute.terminalMethod;
    if (
      method &&
      (/^(?:-?0|-?Infinity)$/.test(text) ||
        (method === 'acosh' && (text.startsWith('-') || /^1(?:e\+0)?$/.test(text))) ||
        (method === 'atanh' && /^-?1(?:e\+0)?$/.test(text)))
    ) {
      const result = NativeBigNumber.from(text)[method]();
      // Native decimals canonicalize zero. Odd functions preserve its sign.
      return new resultCtor(text === '-0' && result.isZero() ? '-0' : result);
    }
    const withPrec = <T>(precision: number, fn: () => T) =>
      runWithConfig({ ...configSlice, precision }, fn);
    const validPrec = isValidInstancePrecision;
    const nativeFn = compute.nativeFn;
    if (nativeFn !== undefined) {
      const rmOf = (ctor: CompatDecimalBigNumberCtor) =>
        readCtorNumber(ctor, 'rounding', Decimal.ROUND_HALF_UP);
      const kind = compute.nativeKind;
      if (kind === 1) {
        if (hasDefaultBounds(operandCtor) && validPrec(operandPrec)) {
          const digits = nativeFn(text, operandPrec, rmOf(operandCtor));
          if (digits !== undefined) return withPrec(operandPrec, () => new resultCtor(digits));
        }
      } else {
        const b = NativeBigNumber.config();
        if (
          hasDefaultBounds(instanceCtor) &&
          b.minExponent <= -9e15 &&
          b.maxExponent >= 9e15 &&
          validPrec(instancePrec)
        ) {
          if (
            kind === 2 &&
            hasDefaultBounds(operandCtor) &&
            validPrec(operandPrec) &&
            instancePrec + operandPrec + 10 <= 2048
          ) {
            const d = nativeFn(text, operandPrec, rmOf(operandCtor));
            if (d !== undefined) {
              return withPrec(instancePrec, () => new resultCtor(1).div(new resultCtor(d)));
            }
          } else if (kind === 3 && instancePrec + text.length <= 2000) {
            const inv = withPrec(instancePrec, () => new resultCtor(1).div(new resultCtor(text)));
            const d = nativeFn(compatDecimalText(inv), instancePrec, rmOf(instanceCtor));
            if (d !== undefined) return withPrec(instancePrec, () => new resultCtor(d));
          }
        }
      }
    }
    const cos = compute === trig.cos;
    const cosh = compute === trig.cosh;
    const sin = compute === trig.sin;
    const tan = compute === trig.tan;
    const sinh = compute === trig.sinh;
    const shrinks = cos || sin || compute === trig.atan;
    if (
      // asin and asinh are not here: decimal.js evaluates them via truncated intermediate formulas
      // (e.g., ln(x + sqrt(x^2 + 1)) for asinh, where x^2 can truncate to 0 for tiny negative x,
      // making |ln(1 - |x|)| > |x|), which can differ from the interval below.
      (shrinks || cosh || sinh || tan || compute === trig.atanh) &&
      operand instanceof CompatBigNumber &&
      operand.e < 0
    ) {
      const { rounding, minE, maxE } = operandCtor as typeof CompatBigNumber;
      // For |x| < 1, 0 < cosh(x) - 1 < x² and 0 < 1 - cos(x) < x²/2.
      // For odd functions here, |f(x) - x| < |x|³/3 (or 0.58|x|³ for asin).
      // Under 2(e+1) <= -precision, x² < 10^-precision, well below half an ulp.
      if (
        minE === -9e15 &&
        maxE === 9e15 &&
        // Keep the reduced argument and its first two even powers inside Decimal's range.
        4 * (operand.e - 10) > minE &&
        operandPrec + operand.significantDigits() + 4 <= 1e9 &&
        // Decimal's sin/cos/tan reduce via its pi table and throw above its precision limit.
        (!(cos || sin) || operandPrec <= 1000) &&
        (!tan || operandPrec <= 990) &&
        validPrec(operandPrec) &&
        validPrec(instancePrec) &&
        Number.isInteger(rounding) &&
        rounding >= 0 &&
        rounding <= 8 &&
        Number.isFinite(Number(text)) &&
        2 * (NativeBigNumber.from(text).e + 1) <= -operandPrec
      ) {
        const center = new resultCtor(cos || cosh ? 1 : text);
        // Decimal evaluates sinh/tan with at most two coefficient words without argument reduction.
        if (
          cos ||
          cosh ||
          (center.significantDigits() <= operandPrec &&
            (!(sinh || tan) || (center.d && center.d.length <= 2)))
        ) {
          const stepNegative = shrinks !== center.isNegative();
          if (rounding !== (shrinks ? 1 : 0) && rounding !== (stepNegative ? 3 : 2)) return center;
          const downUnit = shrinks && (cos || center.abs().eq(new resultCtor('1e' + center.e)));
          const ulp = new resultCtor(
            (stepNegative ? '-1e' : '1e') + (center.e + (downUnit ? 0 : 1) - operandPrec)
          );
          if (!ulp.isZero()) return center.add(ulp);
        }
      }
    }
    const Operand = decimalClassAt(operandPrec, operandCtor);
    const result = compute.run(
      new Operand(text),
      decimalClassAt(instancePrec, instanceCtor),
      instanceCtor,
      operandCtor
    );
    // The text of a decimal.js value is exact, and the result already has the
    // digits of its class; the overlay only keeps the constructor from reading
    // another instance's precision.
    return withPrec(
      ownedByOperand ? operandPrec : instancePrec,
      () => new resultCtor(result.valueOf())
    );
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
                (decimalFieldDisplayValue(NativeBigNumber, x) ?? x).withExponentBounds(
                  Decimal.minE,
                  Decimal.maxE
                )
              )
            : new Decimal(x.toString()).abs();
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
