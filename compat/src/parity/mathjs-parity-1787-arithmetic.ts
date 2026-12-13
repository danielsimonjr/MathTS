/**
 * mathjs 15.3.0 arithmetic / dispatch parity (#1787).
 * Instance wrappers and scalar routing that mirror mathjs typed conversions on the compat surface.
 */

import { isBigNumberLike, isComplexLike, isOwnBigNumber } from './mathjs-parity-g02.js';

/** Operand value that decimal.js accepts (number, string, or another Decimal). */
function decimalJsOtherOperand(value: unknown): string | number | unknown {
  if (typeof value === 'number' || typeof value === 'string' || typeof value === 'bigint') {
    return typeof value === 'bigint' ? value.toString() : value;
  }
  if (isOwnBigNumber(value)) {
    return (value as { toString(): string }).toString();
  }
  return value;
}

/** Run decimal.js arithmetic when either operand is a foreign `Decimal` instance. */
export function tryDecimalJsBinary(
  op: 'add' | 'sub' | 'mul' | 'div',
  a: unknown,
  b: unknown
): unknown | null {
  const aDec = isBigNumberLike(a);
  const bDec = isBigNumberLike(b);
  if (!aDec && !bDec) return null;
  const methods = { add: 'plus', sub: 'minus', mul: 'times', div: 'dividedBy' } as const;
  const name = methods[op];
  const left = a as { [key: string]: (x: unknown) => unknown };
  if (aDec && bDec) return left[name](b);
  if (aDec) return left[name](decimalJsOtherOperand(b));
  if (bDec) {
    const DecimalCtor = (b as { constructor: new (x: unknown) => unknown }).constructor;
    const promLeft = new DecimalCtor(decimalJsOtherOperand(a)) as {
      [key: string]: (x: unknown) => unknown;
    };
    return promLeft[name](b);
  }
  return null;
}

/** `zeta` passes Complex loop indices into `factorial`; mathjs factorial accepts their real part. */
export function createZetaFactorial(
  factorial: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return (value: unknown) => {
    if (isComplexLike(value)) {
      const im = (value as { im: unknown }).im;
      if (typeof im === 'number' && im === 0) {
        return factorial((value as { re: unknown }).re);
      }
    }
    return factorial(value);
  };
}

function componentNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (isComplexLike(value)) return (value as { re: number }).re;
  if (typeof value === 'object' && value !== null && 're' in value) {
    const re = (value as { re: unknown }).re;
    if (typeof re === 'number') return re;
  }
  return Number(value);
}

/** Relational compare used inside the mathjs 15.3.0 `zeta` kernel (Complex loop index). */
export function createZetaSmallerEq(
  smallerEq: (a: unknown, b: unknown) => boolean
): (a: unknown, b: unknown) => boolean {
  return (a, b) => {
    if (isComplexLike(a) || isComplexLike(b)) {
      const ar = componentNumber(a);
      const br = componentNumber(b);
      if (ar !== br) return ar < br;
      const ai =
        isComplexLike(a) && typeof (a as { im: unknown }).im === 'number'
          ? (a as { im: number }).im
          : 0;
      const bi =
        isComplexLike(b) && typeof (b as { im: unknown }).im === 'number'
          ? (b as { im: number }).im
          : 0;
      return ai <= bi;
    }
    return smallerEq(a, b);
  };
}
