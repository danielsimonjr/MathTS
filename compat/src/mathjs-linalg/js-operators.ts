/**
 * The JavaScript operators that the mathjs 15.3.0 sources apply to a value of any numeric
 * type (`abs(A[r][c]) > ABig` in `inv`, `rowSum += abs(...)` in `expm`, `error > tolerance`
 * in `sqrtm`).
 *
 * On a number they are the numeric operators. On an object JavaScript first takes its
 * primitive, and that is where the mathjs classes matter: a decimal.js BigNumber gives its
 * decimal string (so two BigNumbers compare as strings and `number + BigNumber` concatenates),
 * a Fraction gives a number. The compat BigNumber converts to a primitive differently, so the
 * ports call these functions, which use the primitive that mathjs would see.
 */
import { hasFlag } from './types.js';

interface DecimalLike {
  isNegative(): boolean;
  isZero(): boolean;
  toString(): string;
}

/** The primitive that JavaScript gets from a mathjs value. */
function primitive(value: unknown): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (hasFlag(value, 'isBigNumber')) {
    // decimal.js `valueOf`: the string of `toString`, and '-0' for a negative zero.
    const big = value as DecimalLike;
    const text = big.toString();
    return big.isNegative() && big.isZero() && !text.startsWith('-') ? '-' + text : text;
  }
  return (value as { valueOf(): unknown }).valueOf();
}

/** `a > b` of JavaScript on mathjs values. */
export function jsGreater(a: unknown, b: unknown): boolean {
  const pa = primitive(a);
  const pb = primitive(b);
  if (typeof pa === 'string' && typeof pb === 'string') return pa > pb;
  return Number(pa) > Number(pb);
}

/** `a < b` of JavaScript on mathjs values. */
export function jsLess(a: unknown, b: unknown): boolean {
  return jsGreater(b, a);
}

/** `a >= b` of JavaScript on mathjs values. */
export function jsGreaterOrEqual(a: unknown, b: unknown): boolean {
  const pa = primitive(a);
  const pb = primitive(b);
  if (typeof pa === 'string' && typeof pb === 'string') return pa >= pb;
  return Number(pa) >= Number(pb);
}

/** `a <= b` of JavaScript on mathjs values. */
export function jsLessOrEqual(a: unknown, b: unknown): boolean {
  return jsGreaterOrEqual(b, a);
}

/** `+a` of JavaScript on a mathjs value: the number that an arithmetic operator sees. */
export function jsNumber(a: unknown): number {
  return Number(primitive(a));
}

/** `a + b` of JavaScript on mathjs values. */
export function jsAdd(a: unknown, b: unknown): unknown {
  const pa = primitive(a);
  const pb = primitive(b);
  if (typeof pa === 'string' || typeof pb === 'string') return String(pa) + String(pb);
  return Number(pa) + Number(pb);
}
