import { laurentQuotient, jetCoefficients } from '../series/taylor-jet.js';
import {
  type AstNode,
  callName,
  constantValue,
  operatorName,
  parseTree,
  polynomialCoefficients,
} from './syntax-tree.js';
import { Complex, Fraction } from '@danielsimonjr/mathts-core';
import {
  taylorCoefficients,
  buildTerm,
  evalWith,
  formatCoeff,
  numericalDerivative,
} from './helpers.js';
import { partialDerivative, unwrapParens } from './calculus.js';
import {
  exactExpansion,
  exactSeriesText,
  type SeriesCenter,
  SeriesCoefficient,
} from '../series/series-data.js';
/** Double-precision numeric value used by the CAS. */
type f64 = number;

// =============================================================================
// SERIES (4 functions)
// =============================================================================

/** Options of {@link taylor}, {@link series} and {@link seriesCoefficient}. */
export interface SeriesTextOptions {
  /**
   * Give exact coefficients: rational numbers and constants such as `sqrt(2)` or `exp(1)`. The
   * center can then be a text such as `'pi'`, and {@link series} also expands at an infinite
   * center and in fractional powers. Default false.
   */
  exact?: boolean;
}

/**
 * The center of an expansion as a finite real number: a BigNumber or a Fraction is its value,
 * and a Complex with a zero imaginary part is its real part.
 *
 * @throws TypeError for a Complex off the real line or a value that is not a finite number
 */
function realCenter(fnName: string, x0: unknown): f64 {
  let v: unknown = x0;
  if (v instanceof Complex) {
    if (v.im !== 0) throw new TypeError(`${fnName}: the center must be real, got ${v.toString()}`);
    v = v.re;
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw new TypeError(`${fnName}: the center must be a finite number`);
  return n;
}

/**
 * Compute the Taylor series expansion of an expression around a point.
 *
 * The coefficients come from three tiers (see {@link taylorCoefficients}). First, power-series
 * arithmetic on the syntax tree handles + - * / ^ and exp, log, sqrt, sin, cos, tan, sinh,
 * cosh, tanh, asin, acos and atan, so `1/(1-x)` has the coefficients 1, 1, 1, ... at any
 * order. Next, symbolic derivatives evaluated at x0 (f^(k)(x0) / k!) give the coefficients of
 * other functions up to order 24. Last, the Cauchy integral on a complex contour around x0
 * fills the remaining orders; it doubles its points until the sum converges. A coefficient
 * that is rounding noise is left out; a small true coefficient (1/15!) stays.
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion (default 0, i.e., Maclaurin series)
 * @param n - Order of expansion (default 5)
 * @param options - `{ exact: true }` gives exact coefficients in place of 10-digit decimals
 * @returns Taylor polynomial as an expression string
 * @throws TypeError when `x0` is not a finite real number (a BigNumber or Fraction is accepted)
 * @throws RangeError for `exact` when the expression has no Taylor series at `x0`
 *
 * @example
 * taylor('sin(x)', 'x', 0, 5, { exact: true })  // => 'x - x^3/6 + x^5/120'
 * taylor('sin(x)', 'x', 0, 5)  // => 'x - 0.1666666667*x^3 + 0.008333333333*x^5'
 * taylor('exp(x)', 'x', 0, 4)  // => '1 + x + 0.5*x^2 + 0.1666666667*x^3 + 0.04166666667*x^4'
 */
export function taylor(
  expr: string,
  varName: string,
  x0: f64 | SeriesCenter = 0,
  n: number = 5,
  options: SeriesTextOptions = {}
): string {
  if (options.exact === true) {
    const at = typeof x0 === 'string' ? x0 : realCenter('taylor', x0);
    const { terms } = exactExpansion(expr, varName, at, n, 'taylor');
    if (terms.some(({ e }) => e.num < 0n || e.den !== 1n)) {
      throw new RangeError('taylor: the expression has no Taylor series at the center');
    }
    return exactSeriesText(expr, varName, at, n, 'taylor');
  }
  x0 = realCenter('taylor', x0);
  const coeffs = taylorCoefficients(expr, varName, x0, n);

  const terms = coeffs.map((c, k) => buildTerm(c, varName, x0, k)).filter(Boolean);

  return terms.join(' + ').replace(/\+ -/g, '- ') || '0';
}

/**
 * Compute a multivariate Taylor expansion.
 *
 * Returns first-order (linear) approximation for multiple variables:
 * f(x0) + sum_i df/dx_i * (x_i - x0_i) + ...
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param x0 - Center point values
 * @param n - Order (currently supports order 1)
 * @returns Taylor approximation as expression string
 *
 * @example
 * multivariateTaylor('x*y', ['x', 'y'], [1, 1], 1) // => '1 + (x - 1)*y0 + (y - 1)*x0'
 */
export function multivariateTaylor(expr: string, vars: string[], x0: f64[], n: number = 1): string {
  if (vars.length !== x0.length) {
    throw new Error('vars and x0 must have the same length');
  }

  const scope: Record<string, f64> = {};
  for (let i = 0; i < vars.length; i++) {
    scope[vars[i]] = x0[i];
  }

  // f(x0)
  const f0 = evalWith(expr, scope);
  const terms: string[] = [formatCoeff(f0)];

  if (n >= 1) {
    // First-order terms
    for (let i = 0; i < vars.length; i++) {
      const pd = partialDerivative(expr, vars[i], scope);
      if (Math.abs(pd) < 1e-12) continue;
      const xPart = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
      terms.push(`${formatCoeff(pd)}*${xPart}`);
    }
  }

  if (n >= 2) {
    // Second-order terms (Hessian diagonal + cross terms)
    for (let i = 0; i < vars.length; i++) {
      // Diagonal: d^2f/dx_i^2
      const d2 = numericalDerivative(expr, vars[i], x0[i], 2, 1e-4, scope);
      const coeff = d2 / 2;
      if (Math.abs(coeff) < 1e-12) continue;
      const xPart = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
      terms.push(`${formatCoeff(coeff)}*${xPart}^2`);
    }

    // Cross terms
    for (let i = 0; i < vars.length; i++) {
      for (let j = i + 1; j < vars.length; j++) {
        // d^2f/(dx_i dx_j) via finite differences
        const h = 1e-4;
        const s = { ...scope };
        s[vars[i]] = x0[i] + h;
        s[vars[j]] = x0[j] + h;
        const fpp = evalWith(expr, s);
        s[vars[j]] = x0[j] - h;
        const fpm = evalWith(expr, s);
        s[vars[i]] = x0[i] - h;
        s[vars[j]] = x0[j] + h;
        const fmp = evalWith(expr, s);
        s[vars[j]] = x0[j] - h;
        const fmm = evalWith(expr, s);
        const cross = (fpp - fpm - fmp + fmm) / (4 * h * h);
        if (Math.abs(cross) < 1e-12) continue;
        const xi = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
        const xj = x0[j] === 0 ? vars[j] : `(${vars[j]} - ${formatCoeff(x0[j])})`;
        terms.push(`${formatCoeff(cross)}*${xi}*${xj}`);
      }
    }
  }

  return terms.join(' + ').replace(/\+ -/g, '- ') || '0';
}

/** Render a simple fraction only if it reproduces the jet to rounding accuracy. */
function seriesTerm(c: number, base: string, power: number): string {
  if (c === 0) return '';
  const abs = Math.abs(c);
  const f = Fraction.fromNumber(abs);
  const rational = Math.abs(Number(f) - abs) <= 8 * Number.EPSILON * abs;
  const numerator = rational ? String(f.numerator) : String(abs);
  const denominator = rational && f.denominator !== 1n ? String(f.denominator) : '';
  const term = Math.abs(power) === 1 ? base : `${base}^${Math.abs(power)}`;
  const sign = c < 0 ? '-' : '';
  if (power < 0) return sign + numerator + '/' + (denominator ? `(${denominator}*${term})` : term);
  const product = power === 0 ? numerator : numerator === '1' ? term : numerator + '*' + term;
  return sign + product + (denominator ? '/' + denominator : '');
}

/** A nonintegral power of a base that vanishes at the center. */
function branchBase(tree: AstNode, variable: string, center: number): AstNode | undefined {
  const args = tree.args;
  if (!args?.length) return undefined;
  const p =
    callName(tree) === 'sqrt' ? 0.5 : operatorName(tree) === 'pow' ? constantValue(args[1]) : null;
  return p !== null &&
    !Number.isInteger(p) &&
    jetCoefficients(args[0], variable, center, 0)?.[0] === 0
    ? args[0]
    : undefined;
}

/** Align powers before adding two principal parts, including cancellation. */
function expansion(
  node: AstNode,
  variable: string,
  center: number,
  n: number
): { order: number; coeffs: number[] } {
  const tree = unwrapParens(node);
  const op = operatorName(tree);
  if ((op === 'add' || op === 'subtract') && tree.args?.length === 2) {
    const [a, b] = tree.args.map((arg) => expansion(arg, variable, center, n));
    const order = Math.max(a.order, b.order);
    const coeffs = Array.from(
      { length: order + n + 1 },
      (_, k) =>
        (a.coeffs[k - order + a.order] ?? 0) +
        (op === 'add' ? 1 : -1) * (b.coeffs[k - order + b.order] ?? 0)
    );
    return { order, coeffs };
  }
  const pole = laurentQuotient(tree, variable, center, n);
  if (pole) return pole;
  const coeffs = jetCoefficients(tree, variable, center, n);
  if (coeffs) return { order: 0, coeffs };
  // Contour fitting assumes analyticity. Do not fit across an unsupported branch.
  const singular = (node: AstNode): boolean => {
    const t = unwrapParens(node);
    return Boolean(
      branchBase(t, variable, center) ||
      (operatorName(t) === 'divide' &&
        t.args &&
        jetCoefficients(t.args[1], variable, center, 0)?.[0] === 0) ||
      t.args?.some(singular)
    );
  };
  if (singular(tree)) {
    throw new RangeError(
      'series: unsupported singularity at expansion point (use { exact: true } for a Puiseux series)'
    );
  }
  return { order: 0, coeffs: taylorCoefficients(tree.toString(), variable, center, n) };
}

/**
 * Expand through order n, including the principal part of a Laurent quotient.
 * Preserve fractional powers at a branch point instead of fitting a Taylor polynomial.
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion (default 0)
 * @param n - Order (default 5)
 * @param options - `{ exact: true }` gives exact coefficients, Puiseux series and expansions at
 *   an infinite center; see {@link SeriesTextOptions}
 * @returns Power series as expression string
 *
 * @example
 * series('1/sin(x)', 'x', 0, 3)                          // => '1/x + x/6 + 7*x^3/360'
 * series('sqrt(x)*exp(x)', 'x', 0, 2, { exact: true })   // => 'sqrt(x) + x^(3/2)'
 */
export function series(
  expr: string,
  varName: string,
  x0: f64 | SeriesCenter = 0,
  n: number = 5,
  options: SeriesTextOptions = {}
): string {
  if (options.exact === true) return exactSeriesText(expr, varName, x0, n, 'series');
  x0 = realCenter('series', x0);
  const parsed = parseTree(expr);
  if (!parsed) throw new TypeError('series: invalid expression');
  const tree = unwrapParens(parsed);
  const branch = branchBase(tree, varName, x0);
  if (branch && polynomialCoefficients(branch, varName)?.length === 2) return expr.trim();
  const { order, coeffs } = expansion(tree, varName, x0, n);
  const base = x0 === 0 ? varName : `(${varName} - ${x0})`;
  return (
    coeffs
      .map((c, i) => seriesTerm(c, base, i - order))
      .filter(Boolean)
      .join(' + ')
      .replace(/\+ -/g, '- ') || '0'
  );
}

/**
 * Extract the kth coefficient of the Taylor series expansion.
 *
 * Returns c_k where f(x) = sum c_k * (x - x0)^k.
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion
 * @param k - Index of coefficient to extract (it can be negative or fractional with `exact`)
 * @param options - `{ exact: true }` returns the exact coefficient as text (`'1/6'`)
 * @returns The kth Taylor coefficient
 *
 * @example
 * seriesCoefficient('exp(x)', 'x', 0, 3) // => 1/6 = 0.1667
 * seriesCoefficient('sin(x)', 'x', 0, 1) // => 1
 */
export function seriesCoefficient(expr: string, varName: string, x0: f64, k: number): f64;
export function seriesCoefficient(
  expr: string,
  varName: string,
  x0: f64 | SeriesCenter,
  k: number | string,
  options: SeriesTextOptions & { exact: true }
): string;
export function seriesCoefficient(
  expr: string,
  varName: string,
  x0: f64 | SeriesCenter,
  k: number | string,
  options: SeriesTextOptions = {}
): f64 | string {
  if (options.exact === true) return SeriesCoefficient(expr, [varName, x0, k]);
  if (typeof k !== 'number') throw new TypeError('seriesCoefficient: k must be a number');
  x0 = realCenter('seriesCoefficient', x0);
  return taylorCoefficients(expr, varName, x0, k)[k];
}
