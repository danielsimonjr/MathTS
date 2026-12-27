/**
 * Wolfram-compatible front doors for Gröbner bases and variable elimination:
 * `GroebnerBasis` (supporting `monomialOrder` and `modulus`) and `Eliminate`
 * (accepting both `'lhs = rhs'` equations and bare polynomial expressions).
 *
 * @packageDocumentation
 */

import { eliminate } from '../../../../functions/src/typed/algebra/utilities.js';
import type {
  BuchbergerOptions,
  MonomialOrder,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { groebnerBasis } from '../symbolic-core/advanced.js';

export type { BuchbergerOptions, MonomialOrder };

/**
 * Compute the reduced Gröbner basis of a polynomial ideal.
 *
 * Mathematica-compatible alias of {@link groebnerBasis}, supporting monomial
 * orders (`'lex'`, `'grlex'`, `'grevlex'`) and optional prime `modulus`.
 *
 * @param polys - Array of polynomial expression strings
 * @param vars - Variable ordering array
 * @param options - Optional `{ monomialOrder?: 'lex' | 'grlex' | 'grevlex', modulus?: number }`
 * @returns Reduced Gröbner basis as expression strings
 */
export function GroebnerBasis(
  polys: string[],
  vars: string[],
  options?: BuchbergerOptions
): string[] {
  return groebnerBasis(polys, vars, options);
}

/**
 * Eliminate one or more variables from a system of polynomial equations.
 *
 * Mathematica-compatible alias of {@link eliminate}. Accepts both explicit
 * equations (`'x + y = 1'`) and bare polynomial expressions (`'x + y - 1'`,
 * treated as `= 0`), and either a single variable name or an array of variable
 * names to eliminate.
 *
 * @param system - Array of equation or polynomial expression strings
 * @param vars - Variable name or array of variable names to eliminate
 * @returns Surviving polynomial equations as `'<poly> = 0'` strings
 */
export function Eliminate(system: string[], vars: string | string[]): string[] {
  return eliminate(system, vars);
}
