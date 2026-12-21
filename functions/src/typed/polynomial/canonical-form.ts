/**
 * Canonical polynomial forms for CAS simplify / factor (G21).
 *
 * Collapses repeated identical factors to powers and attempts full factorization
 * of univariate integer-coefficient polynomials.
 */

import { expand, factor, variables } from '../algebra/operations.js';
import { abstractCalls } from '../algebra/expressions.js';
import { collapseIdenticalFactors } from '../algebra/repeated-factors.js';
import { polyFromExpression, polyToDenseCoefficients } from './ideal.js';
import { renderPolynomial } from './render.js';

export { collapseIdenticalFactors };

/**
 * `factor` enumerates every divisor of each integer coefficient (`divisorsOf`).
 * A long expression or a coefficient past this bound makes that walk dominate
 * `simplify`, so the canonical-form pass declines and leaves the input alone.
 */
const MAX_POLY_CHARS = 2_000;
const MAX_ABS_COEFF = 4_096;
const MAX_DEGREE = 8;

function smallIntegerPolynomial(expr: string, variable: string): boolean {
  let dense: number[];
  try {
    dense = polyToDenseCoefficients(polyFromExpression(expr, [variable]));
  } catch {
    return false;
  }
  while (dense.length > 1 && dense[dense.length - 1] === 0) dense.pop();
  const degree = dense.length - 1;
  if (degree < 2 || degree > MAX_DEGREE) return false;
  return dense.every(
    (c) => Number.isFinite(c) && Number.isInteger(c) && Math.abs(c) <= MAX_ABS_COEFF
  );
}

/**
 * If `expr` is a univariate polynomial, expand → factor → collapse powers.
 * Returns null when the input is not a recognizable polynomial.
 */
export function tryPolynomialCanonicalForm(expr: string): string | null {
  const trimmed = expr.trim();
  // Skip trivial monomials / scalars so identity rules (e.g. 1*y → y) stay intact.
  if (!/[+-]/.test(trimmed) && !/\^/.test(trimmed)) return null;
  if (trimmed.length > MAX_POLY_CHARS) return null;
  const vars = variables(trimmed);
  if (vars.length !== 1) return null;
  try {
    if (!/\^\s*2\b/.test(trimmed)) return null;
    // Function calls and other non-polynomials parse as one variable (`sin` is a
    // keyword) but are not integer polynomials. Declining here keeps simplify's
    // result and avoids factor's content-extraction rewrite.
    const variable = vars[0];
    if (variable === undefined || !smallIntegerPolynomial(trimmed, variable)) return null;
    const expanded = expand(trimmed);
    const factored = factor(expanded);
    if (factored === expr.trim()) {
      const collapsedOnly = collapseIdenticalFactors(factored);
      return collapsedOnly === expr.trim() ? null : collapsedOnly;
    }
    return collapseIdenticalFactors(factored);
  } catch {
    return null;
  }
}

/**
 * Apply identities to whole polynomial terms. A sign inside a group and a
 * digit inside a decimal or exponent must stay with their operands.
 * Return null for expressions outside the polynomial grammar.
 */
export function simplifyPolynomialText(expr: string): string | null {
  const canonical = tryPolynomialCanonicalForm(expr);
  if (canonical !== null) return canonical;
  if (expr.length > MAX_POLY_CHARS) return null;
  const { text: source, atoms, placeholder } = abstractCalls(expr, true);
  const vars = variables(source).sort((a, b) => source.indexOf(a) - source.indexOf(b));
  if (!vars.length) return null;
  try {
    // Canonical factoring declines constants and linear results, including
    // exact cancellation of the higher powers in a difference.
    const poly = polyFromExpression(source, vars);
    const text = renderPolynomial(
      poly.map(({ powers, coeff }) => ({ exps: powers, coeff: String(coeff) })),
      vars
    ).replace(placeholder, (name) => atoms.get(name) ?? name);
    // Keep a compact factored form when expansion would only make it longer.
    return expr.includes('(') && text.length > expr.length ? expr : text;
  } catch {
    return null;
  }
}
