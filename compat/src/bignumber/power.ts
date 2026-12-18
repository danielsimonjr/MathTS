import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { integerSqrt, nativeDecimalPow } from '@danielsimonjr/mathts-core/internal';
import { integerNthRoot, runWithConfig } from '@danielsimonjr/mathts-functions';
import { BigNumber as CompatBigNumber, compatDecimalText } from './bignumber.js';
import { instanceConfigScope } from './compat-bignumber-instance.js';
import {
  type ConfigSlice,
  decimalClassAt,
  precisionOfOperand,
  ctorOfOperand,
} from './decimal-operand.js';

/** Highest precision at which Decimal's `pow` cannot reach its ln(10) table limit (1025 digits). */
const RATIONAL_POWER_PRECISION_LIMIT = 991;

/** Largest reduced exponent denominator (root degree) that the native power takes. */
const RATIONAL_POWER_MAX_DEGREE = 25;

/** Largest number of digits of `coefficient ** |numerator|`, and of a scaled radicand. */
const RATIONAL_POWER_MAX_DIGITS = 25_000;

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a;
}

/** Floor of the k-th root of a non-negative bigint, by Newton's method from above. */
function integerRoot(n: bigint, k: number): bigint {
  if (k === 2) return integerSqrt(n);
  if (n < 2n) return n;
  const degree = BigInt(k);
  // Start just above the root from a binary64 estimate of its leading bits, so Newton's method
  // converges quadratically at once. From above, each step stays at or above the floor of the root.
  const bits = n.toString(2).length;
  const shift = bits > 60 ? Math.floor((bits - 60) / k) * k : 0;
  const leading = Number(n >> BigInt(shift)) + 1;
  let x = (BigInt(Math.ceil(leading ** (1 / k) * (1 + 1e-9))) + 1n) << BigInt(shift / k);
  // Guard against an estimate below the root, which would make the first step jump far above it.
  while (x ** degree <= n) x <<= 1n;
  for (;;) {
    const y = ((degree - 1n) * x + n / x ** (degree - 1n)) / degree;
    if (y >= x) return x;
    x = y;
  }
}

/**
 * Round `base ** exponent` natively, for a terminating-decimal exponent `M / D` (in lowest terms,
 * `1 < D <= 25`; a higher degree measured slower than Decimal), where Decimal's `pow` provably returns the same value.
 *
 * Decimal evaluates a non-integer power as `exp(y * ln(x))` and truncates it to precision + 5
 * digits. It retries only when those five rounding digits are near a rounding boundary. This
 * function computes the exact integer D-th root of the scaled radicand to at least precision + 15
 * digits, and declines (returns `undefined`) when the root is exact or when its five rounding digits
 * lie within ten units of a boundary for the rounding mode. In every remaining case, an
 * approximation that is within ten units of the fifth rounding digit rounds the same way as the
 * true value, so the result equals Decimal's.
 *
 * @param base - Decimal text of a positive finite base other than one.
 * @param exponent - Decimal text of a non-integer exponent.
 * @param precision - Significant digits of the result.
 * @param rounding - Decimal rounding mode (0-8) of the result constructor.
 * @returns The rounded result as decimal text, or `undefined` when Decimal must decide.
 */
export function nativeRationalPower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number
): string | undefined {
  if (!Number.isInteger(precision) || precision < 1) return undefined;
  if (precision > RATIONAL_POWER_PRECISION_LIMIT) return undefined;
  if (!Number.isInteger(rounding) || rounding < 0 || rounding > 8) return undefined;
  const parsedBase = parseDecimalText(base);
  const parsedExponent = parseDecimalText(exponent);
  if (!parsedBase || parsedBase.negative || !parsedExponent) return undefined;
  // exponent = M / D in lowest terms
  if (parsedExponent.scale >= 0 || parsedExponent.scale < -3) return undefined;
  let numerator = parsedExponent.coefficient;
  let denominator = 10n ** BigInt(-parsedExponent.scale);
  const common = gcd(numerator, denominator);
  numerator /= common;
  denominator /= common;
  if (denominator === 1n || denominator > BigInt(RATIONAL_POWER_MAX_DEGREE)) return undefined;
  const degree = Number(denominator);
  const power = Number(numerator);
  const { coefficient, scale } = parsedBase;
  const width = coefficient.toString().length;
  if (width * power > RATIONAL_POWER_MAX_DIGITS) return undefined;
  if (degree * (precision + 17) > RATIONAL_POWER_MAX_DIGITS) return undefined;
  // base^(±M/D) = (coefficient^(±M) * 10^r)^(1/D) * 10^q, where ±scale * M = D * q + r, 0 <= r < D
  const signedPower = parsedExponent.negative ? -power : power;
  const product = BigInt(scale) * BigInt(signedPower);
  let q = product / denominator;
  let r = product % denominator;
  if (r < 0n) {
    r += denominator;
    q -= 1n;
  }
  if (q > BigInt(Number.MAX_SAFE_INTEGER) || q < BigInt(Number.MIN_SAFE_INTEGER)) return undefined;
  const raised = coefficient ** numerator;
  const raisedWidth = raised.toString().length;
  const wanted = precision + 17;
  let shift: number;
  let root: bigint;
  let exact: boolean;
  if (!parsedExponent.negative) {
    // root = floor((raised * 10^(r + D * shift))^(1/D)) = floor(base^y * 10^(shift - q))
    shift = Math.max(0, wanted - Math.floor(raisedWidth / degree));
    const radicand = raised * 10n ** (r + denominator * BigInt(shift));
    root = integerRoot(radicand, degree);
    exact = root ** denominator === radicand;
  } else {
    // root = floor((floor(10^(r + D * shift) / raised))^(1/D)) = floor(base^y * 10^(shift - q))
    shift = wanted + Math.ceil(raisedWidth / degree);
    const scaled = 10n ** (r + denominator * BigInt(shift));
    const quotient = scaled / raised;
    root = integerRoot(quotient, degree);
    exact = quotient * raised === scaled && root ** denominator === quotient;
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
  return `${lead}e${BigInt(dropped - shift) + q}`;
}

/** Split plain or exponential decimal text into sign, integer coefficient and power of ten. */
function parseDecimalText(
  text: string
): { negative: boolean; coefficient: bigint; scale: number } | undefined {
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) return undefined;
  const fraction = match[3] ?? '';
  const digits = (match[2] + fraction).replace(/^0+/, '');
  if (digits === '') return undefined;
  let scale = Number(match[4] ?? 0) - fraction.length;
  const trimmed = digits.replace(/0+$/, '');
  scale += digits.length - trimmed.length;
  if (!Number.isSafeInteger(scale)) return undefined;
  return { negative: match[1] === '-', coefficient: BigInt(trimmed), scale };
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
        if (!power.isFinite()) return new resultCtor((+base) ** +power);
        const shrinking = magnitude.lt(1) !== power.isNegative();
        const owner = resultCtor as typeof CompatBigNumber;
        const limit = shrinking ? -owner.minE : owner.maxE;
        // For magnitudes outside (0.1, 10), the absolute logarithm is at least one.
        // Outside (1/2, 2) it exceeds 1/4 since 2^4 > 10.
        const negative = value.isNegative() && !power.mod(2).isZero();
        if (
          magnitude.gte(10) ||
          magnitude.lte(0.1) ||
          ((magnitude.gte(2) || magnitude.lte(0.5)) && Math.abs(power.toNumber()) > 4 * (limit + 1))
        ) {
          return new resultCtor(shrinking ? 0 : negative ? -Infinity : Infinity);
        }
        const rm = owner.rounding ?? 4;
        const p = nativeDecimalPow(
          value.isNegative() ? base.slice(1) : base,
          exponent,
          precision,
          negative && (rm === 2 || rm === 3) ? 5 - rm : rm,
          true
        );
        if (p !== undefined) return new resultCtor(negative ? '-' + p : p);
      }
    } else {
      const owner = resultCtor as typeof CompatBigNumber;
      const { minE, maxE, rounding = 4 } = owner;
      const customBounds = minE !== -9e15 || maxE !== 9e15;
      let b = base;
      let e = exponent;
      if (customBounds) {
        const power = new resultCtor(exponent);
        if (!power.d?.[0]) return new resultCtor((+base) ** +power);
        b = new resultCtor(base).toString();
        e = power.toString();
      } else if (precision <= 64 && /^(?:-?(?:0\.5|5e-1)|0\.25|2\.5e-1)$/.test(exponent)) {
        const v = new resultCtor(base);
        const f4 = exponent === '0.25' || exponent === '2.5e-1';
        const frac = v.e < 0 && (f4 ? v.e >= -28 : v.e >= -14 && exponent[0] !== '-');
        if ((v.e >= 0 || frac) && v.e < 7 && v.d?.length === 1) {
          const w = v.d[0];
          const deg = f4 ? 4 : 2;
          const sh = frac ? v.e + 1 - String(w).length : 0;
          const rSh = Math.floor(sh / deg);
          const rem = sh - rSh * deg;
          const c = rem === 0 ? w : w * 10 ** rem;
          const r = frac || f4 ? Number(integerNthRoot(BigInt(c), deg)) : Math.sqrt(c);
          if (Number.isInteger(r) && r ** deg === c) {
            let exact: InstanceType<typeof resultCtor> | undefined;
            if (exponent[0] !== '-') exact = new resultCtor(sh === 0 ? r : r + 'e' + rSh);
            else if (1e11 % r === 0) exact = new resultCtor(String(1e11 / r) + 'e-11');
            if (exact && exact.significantDigits() <= precision) return exact;
          }
        }
      }
      const p =
        nativeRationalPower(b, e, precision, rounding) ??
        nativeDecimalPow(b, e, precision, rounding);
      if (p !== undefined) return new resultCtor(p);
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
