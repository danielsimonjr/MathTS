/**
 * Native evaluation of the finite BigNumber inverse functions `atan`, `asin`,
 * `acos` and `atanh` with the digits that decimal.js 10 (mathjs 15.3.0) returns
 * (#2416).
 *
 * decimal.js does not round these functions correctly. Each is a fixed chain of
 * steps, and most steps are correctly rounded at a working precision (`times`,
 * `plus`, `minus`, `div`, `sqrt` and `ln` round correctly in every mode):
 *
 *  - `atan(x)`: a series at `pr + 10` digits, every step truncated, then one
 *    rounding to `pr` digits in the class's mode. Its error is below 1e-7 of a
 *    unit in the last place (ulp) of the result.
 *  - `asin(x)`: at `pr + 6` digits, truncating, `y = x / (1 + sqrt(1 - x·x))`,
 *    then `A = atan(y)` at `pr + 6` digits truncated, then `2·A` rounded to `pr`.
 *  - `acos(x)`: at `pr + 6` digits, truncating, `y = sqrt((1 - x) / (x + 1))`,
 *    then `A` and `2·A` as for `asin`.
 *  - `atanh(x)`: a tiny `x` (`max(sd, pr) < -2e - 1`) is `x` rounded to `pr`.
 *    Otherwise `q = (1 + x) / (1 - x)` truncated to `sd - e + pr` digits, then
 *    `L = ln(q)` truncated to `pr + 4` digits, then `L / 2` rounded to `pr`.
 *
 * This module repeats every correctly rounded step exactly with bigint
 * arithmetic, so it also repeats the error of decimal.js (asin of an argument
 * near 1 loses digits in `1 - x·x`; atanh loses up to a tenth of an ulp in `q`).
 * Only the transcendental values (`atan`, `ln`) are approximations: the native
 * BigNumber computes them with {@link EXTRA_DIGITS} more digits than the step
 * keeps. A step that rounds or truncates such a value is taken only when the
 * value's discarded digits are at least {@link MARGIN} of an ulp away from every
 * rounding boundary (an ulp boundary and the half-way point, for every mode).
 * The decimal.js value for `atan` lies within 1e-7 ulp of the true value, and
 * the native value within 1e-20 ulp, so outside the margin both round to the
 * same digits. Inside it the function returns `undefined` and the caller keeps
 * decimal.js.
 */

import { BigNumber as NativeBigNumber } from '@danielsimonjr/mathts-core';
import { integerSqrt } from '@danielsimonjr/mathts-functions';

/** Exact decimal `s · c · 10^e` with `c >= 0`. */
type Exact = { s: 1 | -1; c: bigint; e: number };

/** The native transcendental functions that the chains above need. */
type NativeFn = 'atan' | 'ln' | 'sin' | 'cos' | 'tan' | 'sinh' | 'cosh' | 'tanh';

/** The inverse functions this module evaluates. */
export type NativeInverseTrigName = 'atan' | 'asin' | 'acos' | 'atanh' | 'asinh' | 'acosh';

/** The forward circular functions this module evaluates. */
export type NativeForwardCircularTrigName = 'sin' | 'cos' | 'tan';

/** The forward hyperbolic functions this module evaluates. */
export type NativeForwardHyperbolicTrigName = 'sinh' | 'cosh' | 'tanh';

/** Digits of the native approximation beyond the digits a step keeps. */
const EXTRA_DIGITS = 25;

/**
 * Distance, as a fraction of an ulp, that the discarded digits of an
 * approximation must keep from a rounding boundary. decimal.js `atan` errs by
 * less than 1e-7 ulp (twenty-eight truncated halvings and a series at ten guard
 * digits); 1e-4 leaves a factor of 1000 and declines about 1 call in 2,500.
 */
const MARGIN_NUMERATOR = 1n;
const MARGIN_DIGITS = 4;

/** The largest precision this module takes: decimal.js `ln` needs ln(10) digits above ~1000. */
export const NATIVE_INVERSE_TRIG_MAX_PRECISION = 1000;

/** Largest `max(0, order) + pr` for circular trig, staying below decimal.js's ~1025-digit pi table. */
export const NATIVE_CIRCULAR_TRIG_MAX_PRECISION = 980;

/** Largest precision this module takes for hyperbolic trig. */
export const NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION = 1000;

/** atanh evaluates `ln` at `pr + 4` (+ its own guard) digits; keep clear of the ln(10) table. */
const ATANH_MAX_PRECISION = 900;

/**
 * Smallest precisions where the native chain is not slower than decimal.js (per call through
 * compat vs mathjs 15.3.0, Node 22): atan at 16 digits measured 0.4-1.6x of mathjs, atanh 3.3x
 * at 16 and 1.2x at 64 but 0.65x at 200. asin and acos were faster at every precision measured.
 */
const ATAN_MIN_PRECISION = 21;
const ATANH_MIN_PRECISION = 100;

/** Largest number of significant digits of an argument this module takes. */
const MAX_ARGUMENT_DIGITS = 2000;

/** Largest |exponent| of an argument this module takes. */
const MAX_ARGUMENT_EXPONENT = 1000;

const POW10: bigint[] = [];
function pow10(n: number): bigint {
  if (n < 256) {
    let p = POW10[n];
    if (p === undefined) POW10[n] = p = 10n ** BigInt(n);
    return p;
  }
  return 10n ** BigInt(n);
}

function digitCount(c: bigint): number {
  return c === 0n ? 1 : c.toString().length;
}

function parseExact(text: string): Exact | undefined {
  const match = /^(-?)(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(text);
  if (!match) return undefined;
  const fraction = match[3] ?? '';
  const c = BigInt(match[2] + fraction);
  return { s: match[1] ? -1 : 1, c, e: Number(match[4] ?? 0) - fraction.length };
}

function toText(v: Exact): string {
  return (v.s < 0 ? '-' : '') + v.c.toString() + 'e' + v.e;
}

/** Truncate (toward zero) to `p` significant digits. */
function trunc(v: Exact, p: number): Exact {
  const n = digitCount(v.c);
  if (n <= p) return v;
  return { s: v.s, c: v.c / pow10(n - p), e: v.e + n - p };
}

function mul(a: Exact, b: Exact): Exact {
  return { s: a.s === b.s ? 1 : -1, c: a.c * b.c, e: a.e + b.e };
}

function add(a: Exact, b: Exact): Exact {
  const e = Math.min(a.e, b.e);
  const ca = BigInt(a.s) * a.c * pow10(a.e - e);
  const cb = BigInt(b.s) * b.c * pow10(b.e - e);
  const sum = ca + cb;
  return sum < 0n ? { s: -1, c: -sum, e } : { s: 1, c: sum, e };
}

const neg = (v: Exact): Exact => ({ s: v.s === 1 ? -1 : 1, c: v.c, e: v.e });
const ONE: Exact = { s: 1, c: 1n, e: 0 };

/** `a / b` truncated to `p` significant digits (`b` nonzero). */
function divTrunc(a: Exact, b: Exact, p: number): Exact {
  const shift = Math.max(0, p + 1 - digitCount(a.c) + digitCount(b.c));
  const q = (a.c * pow10(shift)) / b.c;
  return trunc({ s: a.s === b.s ? 1 : -1, c: q, e: a.e - shift - b.e }, p);
}

/** `sqrt(a)` truncated to `p` significant digits (`a` positive). */
function sqrtTrunc(a: Exact, p: number): Exact {
  let shift = Math.max(0, 2 * p + 2 - digitCount(a.c));
  if ((a.e - shift) % 2 !== 0) shift++;
  const r = integerSqrt(a.c * pow10(shift));
  return trunc({ s: 1, c: r, e: (a.e - shift) / 2 }, p);
}

/** Round an exact value to `p` significant digits in decimal.js mode `rm`. */
function roundExact(v: Exact, p: number, rm: number): Exact {
  const n = digitCount(v.c);
  if (n <= p) return v;
  const k = n - p;
  const unit = pow10(k);
  const q = v.c / unit;
  const r = v.c - q * unit;
  if (r === 0n) return { s: v.s, c: q, e: v.e + k };
  const twice = 2n * r;
  const half = unit;
  const up = roundsUp(rm, v.s, twice > half ? 1 : twice < half ? -1 : 0, q);
  return { s: v.s, c: up ? q + 1n : q, e: v.e + k };
}

/** Whether mode `rm` rounds a nonzero remainder away from zero; `cmp` compares it with a half. */
function roundsUp(rm: number, s: 1 | -1, cmp: number, q: bigint): boolean {
  switch (rm) {
    case 0:
      return true;
    case 1:
      return false;
    case 2:
      return s > 0;
    case 3:
      return s < 0;
    case 4:
      return cmp >= 0;
    case 5:
      return cmp > 0;
    case 6:
      return cmp > 0 || (cmp === 0 && q % 2n === 1n);
    case 7:
      return cmp > 0 || (cmp === 0 && s > 0);
    default:
      return cmp > 0 || (cmp === 0 && s < 0);
  }
}

/**
 * Round an approximation of an irrational value to `p` digits in mode `rm`, or
 * `undefined` when its discarded digits lie within the margin of a boundary
 * (zero, a half or a whole ulp), where the decimal.js value might round the
 * other way.
 */
function roundApprox(v: Exact, p: number, rm: number): Exact | undefined {
  const n = digitCount(v.c);
  const k = n - p;
  if (k < MARGIN_DIGITS + 8) return undefined;
  const unit = pow10(k);
  const q = v.c / unit;
  const r = v.c - q * unit;
  const margin = (MARGIN_NUMERATOR * unit) / pow10(MARGIN_DIGITS);
  const half = unit / 2n;
  if (r < margin || unit - r < margin || (r > half ? r - half : half - r) < margin) {
    return undefined;
  }
  const up = roundsUp(rm, v.s, r > half ? 1 : -1, q);
  return { s: v.s, c: up ? q + 1n : q, e: v.e + k };
}

/** The native value of `fn(v)` with at least `digits` significant digits. */
function nativeApprox(fn: NativeFn, v: Exact, digits: number): Exact | undefined {
  const saved = NativeBigNumber.config();
  try {
    NativeBigNumber.config({ precision: digits });
    const result = NativeBigNumber.from(toText(v))[fn]();
    if (!result.isFinite() || result.isZero()) return undefined;
    return parseExact(result.toExponential());
  } finally {
    NativeBigNumber.config({ precision: saved.precision });
  }
}

/** decimal.js `atan` of a finite, nonzero `y` with |y| != 1 at precision `p`, mode `rm`. */
function decimalAtan(y: Exact, p: number, rm: number): Exact | undefined {
  const approx = nativeApprox('atan', y, p + EXTRA_DIGITS);
  return approx && roundApprox(approx, p, rm);
}

function parseFiniteTrigInput(
  text: string,
  pr: number,
  rm: number,
  maxPr: number
): { x: Exact; sd: number; order: number } | undefined {
  if (!Number.isInteger(pr) || pr < 1 || pr > maxPr) return undefined;
  if (!Number.isInteger(rm) || rm < 0 || rm > 8) return undefined;
  const x = parseExact(text);
  if (!x || x.c === 0n) return undefined;
  const sd = digitCount(x.c);
  if (sd > MAX_ARGUMENT_DIGITS) return undefined;
  const order = x.e + sd - 1;
  if (Math.abs(order) > MAX_ARGUMENT_EXPONENT) return undefined;
  return { x, sd, order };
}

/**
 * The text of the decimal.js result of `name(x)` at precision `pr` and mode
 * `rm` for a finite argument `text`, or `undefined` when the native evaluation
 * cannot prove equal digits (or the argument is outside the domain this module
 * takes). The caller handles zero, infinities, NaN and domain errors first.
 */
export function nativeInverseTrig(
  name: NativeInverseTrigName,
  text: string,
  pr: number,
  rm: number
): string | undefined {
  const parsed = parseFiniteTrigInput(text, pr, rm, NATIVE_INVERSE_TRIG_MAX_PRECISION);
  if (!parsed) return undefined;
  const { x, sd, order } = parsed;
  const xsd = digitCount(trimZeros(x).c);
  let result: Exact | undefined;
  switch (name) {
    case 'atan':
      // |x| = 1 reads decimal.js's π table.
      if (isUnit(x) || pr < ATAN_MIN_PRECISION) return undefined;
      result = decimalAtan(x, pr, rm);
      break;
    case 'asin':
    case 'acos': {
      if (order >= 0) return undefined;
      const wp = pr + 6;
      const y =
        name === 'asin'
          ? // x.div(new Ctor(1).minus(x.times(x)).sqrt().plus(1)), each step truncated
            divTrunc(
              x,
              trunc(add(sqrtTrunc(trunc(add(ONE, neg(trunc(mul(x, x), wp))), wp), wp), ONE), wp),
              wp
            )
          : // new Ctor(1).minus(x).div(x.plus(1)).sqrt(), each step truncated
            sqrtTrunc(divTrunc(trunc(add(ONE, neg(x)), wp), trunc(add(x, ONE), wp), wp), wp);
      if (y.c === 0n || isUnit(y)) return undefined;
      const a = decimalAtan(y, wp, 1);
      result = a && roundExact(mul(a, { s: 1, c: 2n, e: 0 }), pr, rm);
      break;
    }
    case 'atanh': {
      if (order >= 0 || pr > ATANH_MAX_PRECISION || pr < ATANH_MIN_PRECISION) return undefined;
      if (Math.max(xsd, pr) < -2 * order - 1) {
        // decimal.js rounds `x` as inexact (`finalise(x, pr, rm, true)`): a sticky
        // digit below the last kept one, on the side that atanh(x) lies on.
        const shift = Math.max(1, pr + 1 - sd);
        result = roundExact({ s: x.s, c: x.c * pow10(shift) + 1n, e: x.e - shift }, pr, rm);
        break;
      }
      const wpr = xsd - order;
      const q = divTrunc(add(ONE, x), add(ONE, neg(x)), wpr + pr);
      const ln = nativeApprox('ln', q, pr + 4 + EXTRA_DIGITS);
      const l = ln && roundApprox(ln, pr + 4, 1);
      result = l && roundExact(mul(l, { s: 1, c: 5n, e: -1 }), pr, rm);
      break;
    }
    case 'asinh':
    case 'acosh': {
      if (pr > ATANH_MAX_PRECISION) return undefined;
      if (name === 'acosh' && (x.s < 0 || order < 0 || isUnit(x))) return undefined;
      const span = Math.max(Math.abs(order), xsd);
      const wp = name === 'asinh' ? pr + 2 * span + 6 : pr + span + 4;
      if (wp > 2500) return undefined;
      const rad = trunc(add(trunc(mul(x, x), wp), name === 'asinh' ? ONE : neg(ONE)), wp);
      if (rad.s < 0 || rad.c === 0n) return undefined;
      const y = trunc(add(sqrtTrunc(rad, wp), x), wp);
      if (y.s < 0 || y.c === 0n || isUnit(y)) return undefined;
      const ln = nativeApprox('ln', y, pr + EXTRA_DIGITS);
      result = ln && roundApprox(ln, pr, rm);
      break;
    }
  }
  return result && toText(result);
}

function trimZeros(v: Exact): Exact {
  let { c, e } = v;
  while (c !== 0n && c % 10n === 0n) {
    c /= 10n;
    e++;
  }
  return { s: v.s, c, e };
}

function isUnit(v: Exact): boolean {
  const t = trimZeros(v);
  return t.c === 1n && t.e === 0;
}

/**
 * The text of the decimal.js result of `name(x)` (`sin`, `cos`, `tan`) at
 * precision `pr` and mode `rm` for a finite nonzero argument `text`, or
 * `undefined` when the native evaluation cannot prove equal digits (or the
 * argument is outside the domain this module takes).
 */
export function nativeForwardCircularTrig(
  name: NativeForwardCircularTrigName,
  text: string,
  pr: number,
  rm: number
): string | undefined {
  const parsed = parseFiniteTrigInput(text, pr, rm, NATIVE_CIRCULAR_TRIG_MAX_PRECISION);
  if (!parsed) return undefined;
  const { x, sd, order } = parsed;
  const extraOrder = order > 0 ? order : 0;
  const cancelBudget = order >= 0 ? Math.max(extraOrder, sd) : 0;
  if (cancelBudget + pr > NATIVE_CIRCULAR_TRIG_MAX_PRECISION) return undefined;
  const approx = nativeApprox(name, x, pr + EXTRA_DIGITS + extraOrder);
  if (!approx) return undefined;
  // Decline when range reduction for |x| >= 1 lands near a zero or pole (cancellation).
  const approxOrder = approx.e + digitCount(approx.c) - 1;
  if (order >= 0 && Math.abs(approxOrder) > 3) return undefined;
  const rounded = roundApprox(approx, pr, rm);
  return rounded && toText(rounded);
}

/**
 * The text of the decimal.js result of `name(x)` (`sinh`, `cosh`, `tanh`) at
 * precision `pr` and mode `rm` for a finite nonzero argument `text`, or
 * `undefined` when the native evaluation cannot prove equal digits (or the
 * argument is outside the domain this module takes).
 */
export function nativeForwardHyperbolicTrig(
  name: NativeForwardHyperbolicTrigName,
  text: string,
  pr: number,
  rm: number
): string | undefined {
  const parsed = parseFiniteTrigInput(text, pr, rm, NATIVE_HYPERBOLIC_TRIG_MAX_PRECISION);
  if (!parsed || parsed.order > 5) return undefined;
  const approx = nativeApprox(name, parsed.x, pr + EXTRA_DIGITS);
  if (!approx) return undefined;
  const rounded = roundApprox(approx, pr, rm);
  return rounded && toText(rounded);
}
