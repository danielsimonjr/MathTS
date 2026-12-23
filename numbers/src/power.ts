import { BigNumber } from '@danielsimonjr/mathts-core';
import { integerSqrt, nativeDecimalPow } from '@danielsimonjr/mathts-core/internal';
import { guarded, precisionLimit } from './context.js';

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
 * @returns The rounded result as decimal text, or `undefined` when more guard digits are necessary.
 */
export function nativeRationalPower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number
): string | undefined {
  return rationalPower(base, exponent, precision, rounding, false);
}

function rationalPower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number,
  includeExact: boolean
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
  if (exact) {
    if (!includeExact) return undefined;
    return guarded(precision, rounding, () => BigNumber.from(root + 'e' + (q - BigInt(shift))));
  }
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
  let trimEnd = digits.length;
  while (trimEnd > 0 && digits.charCodeAt(trimEnd - 1) === 48) trimEnd--;
  const trimmed = trimEnd === digits.length ? digits : digits.slice(0, trimEnd);
  scale += digits.length - trimmed.length;
  if (!Number.isSafeInteger(scale)) return undefined;
  return { negative: match[1] === '-', coefficient: BigInt(trimmed), scale };
}

/** Compute a real power after the caller applies the operand constructors and terminal cases. */
export function decimalPower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number,
  minE = -9e15,
  maxE = 9e15
): string {
  const value = BigNumber.from(base);
  const power = BigNumber.from(exponent);
  if (!power.isInteger()) return positivePower(base, exponent, precision, rounding, minE, maxE);
  const magnitude = value.abs();
  const negative = value.isNegative() && !power.mod(2).isZero();
  if (magnitude.eq(1)) return negative ? '-1' : '1';
  const shrinking = magnitude.lt(1) !== power.isNegative();
  const limit = shrinking ? -minE : maxE;
  // For unsafe integer powers, |log10(x)| is at least one outside (0.1,10)
  // and exceeds one quarter outside (0.5,2).
  if (
    !Number.isSafeInteger(power.toNumber()) &&
    // Near one, the last significant place bounds the distance from unity.
    // Beyond this order even that distance forces a terminal result.
    (power.e > magnitude.significantDigits() + 17 ||
      magnitude.gte(10) ||
      magnitude.lte(0.1) ||
      ((magnitude.gte(2) || magnitude.lte(0.5)) && Math.abs(power.toNumber()) > 4 * (limit + 1)))
  ) {
    return shrinking ? '0' : negative ? '-Infinity' : 'Infinity';
  }
  const mode = negative && (rounding === 2 || rounding === 3) ? 5 - rounding : rounding;
  const result = positivePower(
    value.isNegative() ? base.slice(1) : base,
    exponent,
    precision,
    mode,
    minE,
    maxE
  );
  return negative ? '-' + result : result;
}

/** Compute a positive base power, including exact roots and ambiguous rounding digits. */
function positivePower(
  base: string,
  exponent: string,
  precision: number,
  rounding: number,
  minE = -9e15,
  maxE = 9e15
): string {
  const fast =
    rationalPower(base, exponent, precision, rounding, true) ??
    nativeDecimalPow(base, exponent, precision, rounding, true);
  if (fast !== undefined) return fast;
  const x = BigNumber.from(base);
  const y = BigNumber.from(exponent);
  if (x.eq(1)) return '1';
  const order = Math.floor(
    y.toNumber() *
      (Math.log10(Number('0.' + x.toExponential().split('e')[0].replace('.', ''))) + x.e + 1)
  );
  const estimate = Number(base) ** Number(exponent);
  if ((estimate === 0 || !Number.isFinite(estimate)) && (order > maxE + 1 || order < minE - 1))
    return order > 0 ? 'Infinity' : '0';
  // Base reduction in [0.7, 1.4) needs no ln(10) table.
  const logDigits = precision + Math.min(12, String(order).length) + 12;
  const needsLogTable = x.lt(0.7) || x.gte(1.4);
  if (needsLogTable && logDigits > 1025) precisionLimit();
  // A retry retains fifteen rounding digits. A tail of fourteen nines
  // denotes a value just below an exact digit or half-way boundary.
  return guarded(
    precision,
    rounding,
    () => {
      const result = x.pow(y);
      if (!result.isFinite() || result.isZero()) return result;
      const digits = result.toExponential().split('e')[0].replace('.', '');
      const guard = digits.slice(precision, precision + 5).padEnd(5, '0');
      if (
        needsLogTable &&
        logDigits + 10 > 1025 &&
        (guard === '49999' ||
          guard === '50000' ||
          (rounding < 4 && (guard === '00000' || guard === '99999')))
      )
        precisionLimit();
      const carry = digits.slice(precision + 1, precision + 15) === '99999999999999';
      return result.roundToPrecision(precision + (carry ? 1 : 15), carry ? 'up' : 'down');
    },
    Math.max(48, y.e + 24)
  );
}
