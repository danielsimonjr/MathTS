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
import { integerNthRoot, integerSqrt, runWithConfig } from '@danielsimonjr/mathts-functions';
import {
  BigNumber as CompatBigNumber,
  compatDecimalText,
  type CompatDecimalBigNumberCtor,
} from './bignumber.js';
import {
  INSTANCE_PRECISION_GETTER,
  instanceConfigScope,
  isValidInstancePrecision,
} from './compat-bignumber-instance.js';
import { copyTrigFunctionSurface } from './compat-trig-complex.js';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';

type ConfigSlice = Parameters<typeof runWithConfig>[0];
type UnaryFn = (...args: unknown[]) => unknown;
type DecimalCtor = typeof Decimal;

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

const onOperand = (
  run: (x: Decimal) => Decimal,
  terminalMethod?: TrigCompute['terminalMethod']
): TrigCompute => ({ owner: 'operand', run, terminalMethod, propagateNaN: true });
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
const reciprocalOf = (run: (x: Decimal) => Decimal): TrigCompute => ({
  owner: 'instance',
  propagateNaN: true,
  run: (x, Instance, owner, operandOwner) => {
    const trig = run(x);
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
const ofReciprocal = (run: (inverse: Decimal) => Decimal): TrigCompute => ({
  owner: 'instance',
  propagateNaN: true,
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
      return run(new Instance(1).div(x));
    }
    const Destination = customBounds
      ? decimalClassAt(Instance.precision, owner, { minE, maxE })
      : Instance;
    const denominator = new Destination(x);
    return run(divideReciprocal(denominator, Destination, owner));
  },
});

/**
 * The BigNumber signature of each mathjs 15.3.0 trig function
 * (`mathjs/src/function/trigonometry/*.js`), formula for formula.
 */
export const COMPAT_BIGNUMBER_TRIG: Readonly<Record<CompatTrigName, TrigCompute>> = {
  sin: onOperand((x) => x.sin(), 'sin'),
  cos: onOperand((x) => x.cos(), 'cos'),
  tan: onOperand((x) => x.tan(), 'tan'),
  cot: reciprocalOf((x) => x.tan()),
  sec: reciprocalOf((x) => x.cos()),
  csc: reciprocalOf((x) => x.sin()),
  asin: onOperand((x) => x.asin(), 'asin'),
  acos: onOperand((x) => x.acos()),
  atan: onOperand((x) => x.atan()),
  acot: ofReciprocal((inverse) => inverse.atan()),
  asec: ofReciprocal((inverse) => inverse.acos()),
  acsc: ofReciprocal((inverse) => inverse.asin()),
  sinh: hyperbolic(onOperand((x) => x.sinh(), 'sinh')),
  cosh: hyperbolic(onOperand((x) => x.cosh(), 'cosh')),
  tanh: hyperbolic(onOperand((x) => x.tanh(), 'tanh')),
  coth: hyperbolic(reciprocalOf((x) => x.tanh())),
  sech: hyperbolic(reciprocalOf((x) => x.cosh())),
  csch: hyperbolic(reciprocalOf((x) => x.sinh())),
  asinh: onOperand((x) => x.asinh(), 'asinh'),
  acosh: onOperand((x) => x.acosh(), 'acosh'),
  atanh: onOperand((x) => x.atanh(), 'atanh'),
  acoth: ofReciprocal((inverse) => inverse.atanh()),
  asech: ofReciprocal((inverse) => inverse.acosh()),
  acsch: ofReciprocal((inverse) => inverse.asinh()),
};

/** Decimal fallback classes scoped to the precision and rounding mode of the owner. */
const decimalClasses = new Map<string, DecimalCtor>();

function decimalClassAt(
  precision: number,
  owner: CompatDecimalBigNumberCtor,
  bounds?: Pick<DecimalCtor, 'minE' | 'maxE'>
): DecimalCtor {
  const { rounding = Decimal.ROUND_HALF_UP } = owner as typeof CompatBigNumber;
  const key = `${precision}/${rounding}` + (bounds ? `/${bounds.minE}/${bounds.maxE}` : '');
  let cls = decimalClasses.get(key);
  if (cls === undefined) {
    cls = Decimal.clone({
      precision,
      rounding: rounding as Decimal.Rounding,
      modulo: Decimal.EUCLID,
      ...bounds,
    });
    decimalClasses.set(key, cls);
  }
  return cls;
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

/** The precision a compat instance BigNumber class carries, or `fallback` for another class. */
function precisionOfClass(ctor: unknown, fallback: number): number {
  const getter =
    typeof ctor === 'function'
      ? (ctor as unknown as Record<symbol, unknown>)[INSTANCE_PRECISION_GETTER]
      : undefined;
  return typeof getter === 'function' ? (getter as () => number)() : fallback;
}

/** The precision of the class of `operand`: its own instance's, or `fallback` for a classless value. */
function precisionOfOperand(operand: unknown, fallback: number): number {
  if (!(operand instanceof CompatBigNumber)) return fallback;
  return precisionOfClass(operand.constructor, fallback);
}

function ctorOfOperand(
  operand: unknown,
  instanceCtor: CompatDecimalBigNumberCtor
): CompatDecimalBigNumberCtor {
  if (!(operand instanceof CompatBigNumber)) return instanceCtor;
  const operandCtor = operand.constructor as CompatDecimalBigNumberCtor;
  return operandCtor === CompatBigNumber ? instanceCtor : operandCtor;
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
    const cos = compute === trig.cos;
    const cosh = compute === trig.cosh;
    const sin = compute === trig.sin;
    const tan = compute === trig.tan;
    const sinh = compute === trig.sinh;
    const shrinks =
      cos || sin || compute === trig.tanh || compute === trig.atan || compute === trig.asinh;
    if (
      (shrinks || cosh || sinh || tan || compute === trig.atanh || compute === trig.asin) &&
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
        isValidInstancePrecision(operandPrec) &&
        isValidInstancePrecision(instancePrec) &&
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
    return runWithConfig(
      { ...configSlice, precision: ownedByOperand ? operandPrec : instancePrec },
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

/** Highest precision at which Decimal's `pow` cannot reach its ln(10) table limit (1025 digits). */
const SQUARE_ROOT_POWER_PRECISION_LIMIT = 991;

/**
 * Round `base ** ±0.5` natively where Decimal's `pow` provably returns the correctly rounded value.
 *
 * Decimal evaluates a non-integer power as `exp(y * ln(x))` and truncates it to precision + 5
 * digits. It retries only when those five rounding digits are near a rounding boundary. This
 * function computes the exact integer root to precision + 15 digits, and declines (returns
 * `undefined`) when the root is exact or when its five rounding digits lie within ten units of a
 * boundary for the rounding mode. In every remaining case, an approximation that is within ten units
 * of the fifth rounding digit rounds the same way as the true value, so the result equals Decimal's.
 *
 * @param base - Decimal text of a positive finite base other than one.
 * @param exponent - Decimal text of the exponent.
 * @param precision - Significant digits of the result.
 * @param rounding - Decimal rounding mode (0-8) of the result constructor.
 * @returns The rounded result as decimal text, or `undefined` when Decimal must decide.
 */
export function nativeSquareRootPower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number
): string | undefined {
  const reciprocal = /^-(?:0\.5|5e-1)$/.test(exponent);
  if (!reciprocal && !/^(?:0\.5|5e-1)$/.test(exponent)) return undefined;
  if (!Number.isInteger(precision) || precision < 1) return undefined;
  if (precision > SQUARE_ROOT_POWER_PRECISION_LIMIT) return undefined;
  if (!Number.isInteger(rounding) || rounding < 0 || rounding > 8) return undefined;
  const match = /^(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/.exec(base);
  if (!match) return undefined;
  const fraction = match[2] ?? '';
  const digits = (match[1] + fraction).replace(/^0+/, '');
  if (digits === '') return undefined;
  const coefficient = BigInt(digits);
  // base = coefficient * 10^scale
  const scale = Number(match[3] ?? 0) - fraction.length;
  if (!Number.isSafeInteger(scale)) return undefined;
  const width = digits.length;
  const wanted = precision + 16;
  let shift: number;
  let root: bigint;
  let exact: boolean;
  if (!reciprocal) {
    // root = floor(sqrt(coefficient * 10^(scale + 2 * shift))) = floor(base^0.5 * 10^shift)
    shift = Math.max(Math.ceil((2 * wanted - width - scale) / 2), Math.ceil(-scale / 2));
    const radicand = coefficient * 10n ** BigInt(scale + 2 * shift);
    root = integerSqrt(radicand);
    exact = root * root === radicand;
  } else {
    // root = floor(sqrt(floor(10^(2 * shift - scale) / coefficient))) = floor(base^-0.5 * 10^shift)
    shift = Math.max(Math.ceil((2 * wanted + width + scale) / 2), Math.ceil(scale / 2));
    const numerator = 10n ** BigInt(2 * shift - scale);
    const quotient = numerator / coefficient;
    root = integerSqrt(quotient);
    exact = quotient * coefficient === numerator && root * root === quotient;
  }
  if (exact) return undefined;
  const rootText = root.toString();
  const dropped = rootText.length - precision;
  if (dropped < 15) return undefined;
  let lead = BigInt(rootText.slice(0, precision));
  const guard = Number(rootText.slice(precision, precision + 5));
  const half = rounding >= 4;
  if (half ? guard >= 49990 && guard <= 50010 : guard <= 10 || guard >= 99990) return undefined;
  // The value is positive, so CEIL rounds as UP and FLOOR as DOWN. The root is inexact and the
  // guard digits are clear of the boundary, so no half-way tie can occur.
  const up = half ? guard >= 50000 : rounding === 0 || rounding === 2;
  if (up) lead += 1n;
  return `${lead}e${dropped - shift}`;
}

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
    if (y.isInteger()) {
      if (unitBase) {
        return new resultCtor(NativeBigNumber.from(base).pow(new resultCtor(exponent).mod(2)));
      }
      const value = new resultCtor(base);
      const magnitude = value.abs();
      if (magnitude.isFinite() && !magnitude.isZero()) {
        const power = new resultCtor(exponent);
        const shrinking = magnitude.lt(1) !== power.isNegative();
        const owner = resultCtor as typeof CompatBigNumber;
        const limit = shrinking ? -owner.minE : owner.maxE;
        // For magnitudes outside (0.1, 10), the absolute logarithm is at least one.
        // Outside (1/2, 2) it exceeds 1/4 since 2^4 > 10.
        if (
          magnitude.gte(10) ||
          magnitude.lte(0.1) ||
          ((magnitude.gte(2) || magnitude.lte(0.5)) && Math.abs(power.toNumber()) > 4 * (limit + 1))
        ) {
          if (shrinking) return new resultCtor(0);
          const negative = value.isNegative() && power.isFinite() && !power.mod(2).isZero();
          return new resultCtor(negative ? -Infinity : Infinity);
        }
      }
    } else {
      const { minE, maxE } = resultCtor as typeof CompatBigNumber;
      // Clamp a foreign exponent before handling Decimal's terminal power cases.
      if (minE !== -9e15 || maxE !== 9e15) {
        const power = new resultCtor(exponent);
        if (!power.d?.[0]) return new resultCtor((+base) ** +power);
      } else if (precision <= 64 && /^(?:-?(?:0\.5|5e-1)|0\.25|2\.5e-1)$/.test(exponent)) {
        const value = new resultCtor(base);
        // The exact path covers one-word integer powers and positive square and fourth roots
        // of one-word fractions through precision 64.
        const fourth = exponent === '0.25' || exponent === '2.5e-1';
        const fractionalSquare = value.e >= -14 && value.e < 0 && !fourth && exponent[0] !== '-';
        const fractionalFourth = value.e >= -28 && value.e < 0 && fourth;
        const fractionalRoot = fractionalSquare || fractionalFourth;
        if ((value.e >= 0 || fractionalRoot) && value.e < 7 && value.d?.length === 1) {
          const word = value.d[0];
          const degree = fourth ? 4 : 2;
          const shift = fractionalRoot ? value.e + 1 - String(word).length : 0;
          const rootShift = Math.floor(shift / degree);
          const remainder = shift - rootShift * degree;
          const coefficient = remainder === 0 ? word : word * 10 ** remainder;
          const root =
            fractionalRoot || fourth
              ? Number(integerNthRoot(BigInt(coefficient), degree))
              : Math.sqrt(coefficient);
          if (Number.isInteger(root) && root ** degree === coefficient) {
            let exact: InstanceType<typeof resultCtor> | undefined;
            if (exponent[0] !== '-') {
              exact = new resultCtor(shift === 0 ? root : root + 'e' + rootShift);
            }
            // root <= 3162 < 2^12. Every terminating reciprocal has a denominator dividing 10^11.
            else if (1e11 % root === 0) exact = new resultCtor(String(1e11 / root) + 'e-11');
            if (exact && exact.significantDigits() <= precision) return exact;
          }
        }
      }
      if (minE === -9e15 && maxE === 9e15) {
        const { rounding = Decimal.ROUND_HALF_UP } = resultCtor as typeof CompatBigNumber;
        const root = nativeSquareRootPower(base, exponent, precision, rounding);
        if (root !== undefined) return new resultCtor(root);
      }
      // Decimal estimates the decimal order without invoking logarithms only after
      // the binary64 power underflows or overflows. A finite estimate can still
      // enter its precision-limited logarithm, even for an out-of-range result.
      const estimate = Number(base) ** Number(exponent);
      if (estimate === 0 || estimate === Infinity) {
        const order = new resultCtor(base).e;
        // |log10(base)| >= order for order >= 1, and >= -order-1 below 0.1.
        const decades = order < 0 ? -order - 1 : order;
        const limit = estimate === 0 ? -minE : maxE;
        if (
          decades > 0 &&
          decades * Math.abs(new resultCtor(exponent).toNumber()) > 2 * (limit + 1)
        ) {
          return new resultCtor(estimate);
        }
      }
    }
    const Operand = decimalClassAt(precision, resultCtor);
    return new resultCtor(new Operand(base).pow(new Operand(exponent)).valueOf());
  });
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
