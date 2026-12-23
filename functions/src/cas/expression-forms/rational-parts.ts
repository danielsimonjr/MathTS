/**
 * The numerator and denominator of an expression (`numer`, `denom`).
 *
 * @packageDocumentation
 */

import { sxNumerDenom } from '../exact-expression/sx-rational.js';
import { printSx, sxIsZero } from '../exact-expression/sx-text.js';
import { readEntry } from '../symbolic-matrix/exact-rows.js';
import type { SymInput } from '../symbolic-toolbox/sym-core.js';

function part(expr: SymInput, caller: string, which: 'num' | 'den'): string {
  const parts = sxNumerDenom(readEntry(expr, caller, 'expression'));
  if (sxIsZero(parts.den)) throw new RangeError(`${caller}: the denominator is zero`);
  return printSx(parts[which]);
}

/**
 * The numerator of an expression over its common denominator, in lowest terms (Mathcad `numer`).
 * (`num` reads the parts of a `Fraction` value.)
 *
 * @example
 * numer('1/x + 1/y')       // => 'x + y'
 * numer('(x^2 - 1)/(2*x - 2)') // => 'x + 1'
 */
export function numer(expr: SymInput): string {
  return part(expr, 'numer', 'num');
}

/**
 * The common denominator of an expression in lowest terms (Mathcad `denom`). (`den` reads the parts of
 * a `Fraction` value.)
 *
 * @example
 * denom('1/x + 1/y')       // => 'x*y'
 * denom('(x^2 - 1)/(2*x - 2)') // => '2'
 */
export function denom(expr: SymInput): string {
  return part(expr, 'denom', 'den');
}
