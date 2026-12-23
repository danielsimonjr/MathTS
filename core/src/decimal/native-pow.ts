/**
 * Native `base ** exponent` for positive BigNumber bases and non-integer exponents (#2416).
 *
 * Decimal.js evaluates such a power as `exp(y * ln(x))`, truncates the result to precision + 5
 * digits, and retries only when those five rounding digits sit at a rounding boundary. This
 * module evaluates the same power in binary fixed point with BigInt, to at least precision + 19
 * correct digits, and declines (returns `undefined`) whenever the five rounding digits lie within
 * ten units of any boundary (00000, 50000 or 99999). Everywhere else, every value within ten units
 * of the fifth rounding digit rounds the same way, so the result equals Decimal's.
 *
 * Error budget: every fixed-point operation truncates by at most one unit of 2^-W. The working
 * width W adds to the target bits one bit per halving of the logarithm argument (the square roots
 * multiply the series error by 2^r), one per squaring of the exponential (each squaring doubles the
 * relative error), the bits of |y|, of the binary and decimal exponents of the base and of the
 * decimal order of the result (they multiply the errors of ln(x), ln 2 and ln 10), and 48 bits for
 * the count of truncating operations (below 2^16 at every supported precision).
 */

import { trimTrailingZeros } from '../text-format/decimal-text.js';

/** Highest precision at which Decimal's `pow` cannot reach its ln(10) table limit (1025 digits). */
const PRECISION_LIMIT = 991;

/** Largest decimal order of a result that the native path returns (Decimal's maxE is 9e15). */
const ORDER_LIMIT = 1e15;

/** Largest number of base or exponent coefficient digits that the native path accepts. */
const MAX_COEFFICIENT_DIGITS = 20_000;

/** Correct digits computed beyond the precision; the five rounding digits come first. */
const EXTRA_DIGITS = 19;

const LOG2_10 = Math.log2(10);

interface ParsedDecimal {
  readonly negative: boolean;
  readonly coefficient: bigint;
  readonly digits: number;
  readonly scale: number;
}

/** Split plain or exponential decimal text into sign, integer coefficient and power of ten. */
function parseDecimal(text: string): ParsedDecimal | undefined {
  const match = /^([+-]?)(\d+)(?:\.(\d+))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) return undefined;
  const fraction = match[3] ?? '';
  const digits = (match[2] + fraction).replace(/^0+/, '');
  if (digits === '' || digits.length > MAX_COEFFICIENT_DIGITS) return undefined;
  const trimmed = trimTrailingZeros(digits);
  const scale = Number(match[4] ?? 0) - fraction.length + digits.length - trimmed.length;
  if (!Number.isSafeInteger(scale)) return undefined;
  return {
    negative: match[1] === '-',
    coefficient: BigInt(trimmed),
    digits: trimmed.length,
    scale,
  };
}

function bitLength(n: bigint): number {
  return n === 0n ? 0 : n.toString(2).length;
}

/** Floor of the square root of a non-negative bigint (Newton's method from above). */
function sqrtFloor(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(bitLength(n) / 2));
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

/** `atanh(1 / k) * 2^w`, truncated term by term. */
function atanhInverse(k: bigint, w: number): bigint {
  const k2 = k * k;
  let term = (1n << BigInt(w)) / k;
  let sum = term;
  for (let j = 3n; term !== 0n; j += 2n) {
    term /= k2;
    sum += term / j;
  }
  return sum;
}

interface LogConstants {
  readonly ln2: bigint;
  readonly ln10: bigint;
}

const constantCache = new Map<number, LogConstants>();

/** ln 2 and ln 10 at `w` fractional bits: ln 2 = 2 atanh(1/3), ln 10 = 3 ln 2 + 2 atanh(1/9). */
function logConstants(w: number): LogConstants {
  const cached = constantCache.get(w);
  if (cached) return cached;
  const ln2 = 2n * atanhInverse(3n, w);
  const ln10 = 3n * ln2 + 2n * atanhInverse(9n, w);
  if (constantCache.size >= 64) constantCache.clear();
  const constants = { ln2, ln10 };
  constantCache.set(w, constants);
  return constants;
}

/** Number of square roots taken before the ln series, for `w` working bits. */
function logHalvings(w: number): number {
  return Math.max(4, Math.round(Math.sqrt(w) / 1.5));
}

/** Number of halvings of the exp argument before its Taylor series, for `w` working bits. */
function expHalvings(w: number): number {
  return Math.max(4, Math.round(Math.sqrt(w) / 1.2));
}

/** `ln(X / 2^w) * 2^w` for `2^w <= X < 2^(w+1)`. */
function lnUnit(x: bigint, w: number, halvings: number): bigint {
  const shift = BigInt(w);
  const one = 1n << shift;
  for (let i = 0; i < halvings; i++) x = sqrtFloor(x << shift);
  // ln(x) = 2 atanh(u), u = (x - 1) / (x + 1)
  const u = ((x - one) << shift) / (x + one);
  const u2 = (u * u) >> shift;
  let term = u;
  let sum = u;
  for (let j = 3n; term !== 0n; j += 2n) {
    term = (term * u2) >> shift;
    sum += term / j;
  }
  return sum << BigInt(halvings + 1);
}

/** `exp(R / 2^w) * 2^w` for `0 <= R`. */
function expFixed(r: bigint, w: number, halvings: number): bigint {
  const shift = BigInt(w);
  const one = 1n << shift;
  const reduced = r >> BigInt(halvings);
  let term = one;
  let sum = one;
  for (let i = 1n; term !== 0n; i++) {
    term = (term * reduced) >> shift;
    term /= i;
    sum += term;
  }
  for (let i = 0; i < halvings; i++) sum = (sum * sum) >> shift;
  return sum;
}

/**
 * Round `base ** exponent` natively where Decimal's `pow` provably returns the same value.
 *
 * @param base - Decimal text of a positive finite base other than one.
 * @param exponent - Decimal text of a finite non-integer exponent.
 * @param precision - Significant digits of the result (1 to 991).
 * @param rounding - Decimal rounding mode (0-8) of the result constructor.
 * @returns The rounded result as decimal text, or `undefined` when Decimal must decide.
 */
export function nativeDecimalPow(
  base: string,
  exponent: string,
  precision: number,
  rounding: number,
  allowInt = false
): string | undefined {
  if (!Number.isInteger(precision) || precision < 1 || precision > PRECISION_LIMIT) {
    return undefined;
  }
  if (!Number.isInteger(rounding) || rounding < 0 || rounding > 8) return undefined;
  const x = parseDecimal(base);
  const y = parseDecimal(exponent);
  if (!x || x.negative || !y || (!allowInt && y.scale >= 0) || y.scale > 1000) return undefined;
  if (x.coefficient === 1n && x.scale === 0) return undefined;

  const xOrder = x.scale + x.digits;
  const yVal = Number(`${y.coefficient}e${y.scale}`);
  const yMag = Number.isFinite(yVal) ? yVal : Infinity;
  const xNum = Number(base);
  const ordEst =
    yMag *
    (Number.isFinite(xNum) && xNum > 0
      ? (xNum === 1 ? 0 : Math.abs(Math.log10(xNum))) + 1e-14
      : Math.abs(xOrder) + 1);
  if (!(ordEst <= ORDER_LIMIT)) return undefined;

  const base0 =
    Math.ceil((precision + EXTRA_DIGITS + 2) * LOG2_10) +
    48 +
    Math.ceil(Math.log2(yMag + 2)) +
    Math.ceil(Math.log2(Math.abs(x.scale) + x.digits * LOG2_10 + 2)) +
    Math.ceil(Math.log2(ordEst + 2));
  const lnH = logHalvings(base0);
  const exH = expHalvings(base0);
  const w = base0 + lnH + exH;
  const shift = BigInt(w);
  const { ln2, ln10 } = logConstants(w);

  const j = bitLength(x.coefficient) - 1;
  const unit = j <= w ? x.coefficient << BigInt(w - j) : x.coefficient >> BigInt(j - w);
  const lnX = BigInt(j) * ln2 + lnUnit(unit, w, lnH) + BigInt(x.scale) * ln10;

  const scaled = y.scale >= 0 ? y.coefficient * 10n ** BigInt(y.scale) * lnX : y.coefficient * lnX;
  let z = y.scale >= 0 ? scaled : scaled / 10n ** BigInt(-y.scale);
  if (y.negative) z = -z;
  let n = z / ln10;
  let r = z - n * ln10;
  if (r < 0n) {
    r += ln10;
    n -= 1n;
  }
  if (n > BigInt(ORDER_LIMIT) || n < -BigInt(ORDER_LIMIT)) return undefined;

  const e = expFixed(r, w, exH);
  const want = precision + EXTRA_DIGITS;
  const text = ((e * 10n ** BigInt(want)) >> shift).toString();
  const dropped = text.length - precision;
  if (dropped < 15) return undefined;
  const guard = Number(text.slice(precision, precision + 5));
  if (guard <= 10 || guard >= 99990 || (guard >= 49990 && guard <= 50010)) return undefined;
  let lead = BigInt(text.slice(0, precision));
  if (rounding >= 4 ? guard >= 50000 : rounding === 0 || rounding === 2) lead += 1n;
  return `${lead}e${BigInt(dropped - want) + n}`;
}
