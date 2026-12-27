/**
 * The text of a symbolic input. It is apart from {@link SymExpr}, so that the exact kernels can read
 * an input without the symbolic toolbox.
 *
 * @packageDocumentation
 */

import { BigNumber, Fraction, isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { isSymValue, type SymValue } from '../../../../functions/src/shared/sym-brand.js';

/** Accepted symbolic input (expression string, `SymExpr`, or number). */
export type SymInput = string | number | bigint | Fraction | BigNumber | SymValue;

/** Normalize a symbolic input to its expression text. */
export function toExprString(input: SymInput): string {
  if (typeof input === 'string') return input.trim();
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return String(input);
    return Object.is(input, -0) ? '0' : String(input);
  }
  if (typeof input === 'bigint') return input.toString();
  if (isSymValue(input)) return input.expr;
  if (isFraction(input)) {
    return input.denominator === 1n
      ? input.numerator.toString()
      : `${input.numerator.toString()}/${input.denominator.toString()}`;
  }
  if (isBigNumber(input)) return input.toString();
  throw new TypeError(`Expected symbolic expression, number, or SymExpr`);
}
