/**
 * Symbolic formula manipulation operations for `@danielsimonjr/mathts-functions` (#1618):
 * - `coeffs`, `coeffsWithTerms` (MATLAB `coeffs`)
 * - `compose` (MATLAB `compose`)
 * - `horner` (MATLAB `horner`)
 * - `numden` (MATLAB `numden`)
 * - `simplifyFraction` (MATLAB `simplifyFraction`)
 * - `subexpr` (MATLAB `subexpr` common subexpression elimination)
 * - `expandNumerator`, `expandDenominator` (Mathematica `ExpandNumerator` / `ExpandDenominator`)
 * - `partialFractions`, `partialFractionElements` (Mathematica `PartialFractions` / `PartialFractionElements`)
 * - `polynomialExpressionQ`, `rationalExpressionQ` (Mathematica `PolynomialExpressionQ` / `RationalExpressionQ`)
 *
 * @packageDocumentation
 */

import {
  polyFromExpression,
  polyToString as idealPolyToString,
  type Poly,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { expand, factor } from '../../../../functions/src/typed/algebra.js';
import { coefficientList as numericCoefficientList } from '../../../../functions/src/typed/algebra/polynomial-cas.js';
import {
  type Expr,
  addExpr,
  divExpr,
  exprContainsSymbol,
  exprEquals,
  exprSize,
  exprVars,
  extractInteger,
  isOneExpr,
  isZeroExpr,
  mapExprBottomUp,
  mulExpr,
  negExpr,
  numExpr,
  parseExpr,
  powExpr,
  renderExpr,
  substituteExpr,
  symExpr,
  tryParseExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type PartialFractionDecomposition,
  type PartialFractionTerm,
  cancelRationalExpr,
  exactPartialFractions,
  numdenRationalExpr,
} from '../../../../functions/src/typed/algebra/exact-rational.js';
import { simplifyExprAst } from '../../../../functions/src/typed/algebra/symbolic-simplify.js';

export type { PartialFractionDecomposition, PartialFractionTerm };

/** Result of {@link coeffsWithTerms} matching MATLAB `[c, t] = coeffs(p, vars)`. */
export interface CoeffsWithTermsResult {
  /** Extracted symbolic coefficient strings. */
  coeffs: string[];
  /** Corresponding monomial term strings. */
  terms: string[];
}

/** Ordering mode for {@link coeffs}. */
export type CoeffsMode = 'asc' | 'desc' | 'all' | 'All' | 'asc-all';

/** Options for {@link simplifyFraction}. */
export interface SimplifyFractionOptions {
  /** When `true`, expands numerator and denominator (MATLAB `'Expand', true`). */
  expand?: boolean;
}

/** One auxiliary replacement extracted by {@link subexpr}. */
export interface SubexprReplacement {
  /** Auxiliary variable name (e.g. `'sigma'`, `'sigma1'`). */
  symbol: string;
  /** Extracted subexpression string. */
  expression: string;
}

/** Result of {@link subexpr} common subexpression elimination. */
export interface SubexprResult {
  /** Rewritten expression referencing the extracted auxiliary variable(s). */
  expression: string;
  /** Primary extracted subexpression, or `null` if no subexpression was extracted. */
  subexpression: string | null;
  /** Primary auxiliary variable name (default `'sigma'`). */
  symbol: string;
  /** Ordered list of all extracted `(symbol, expression)` pairs. */
  replacements: SubexprReplacement[];
}

// =============================================================================
// Row 8: coeffs / coeffsWithTerms (MATLAB `coeffs`)
// =============================================================================

/** Pick default variable using MATLAB `symvar` rule: `'x'` if present, else first alphabetically. */
function defaultVariable(vars: string[]): string {
  if (vars.includes('x')) return 'x';
  return vars[0] ?? 'x';
}

/** Render a monomial `vars[0]^e[0] * ...` (empty/all-zero -> `'1'`). */
function renderMonomial(vars: readonly string[], powers: readonly number[]): string {
  const parts: string[] = [];
  for (let i = 0; i < vars.length; i += 1) {
    const p = powers[i];
    if (p === 1) parts.push(vars[i]);
    else if (p > 1) parts.push(`${vars[i]}^${p}`);
  }
  return parts.length === 0 ? '1' : parts.join('*');
}

/**
 * Extract symbolic coefficients and matching monomial terms of a polynomial
 * expression with respect to one or more variables (MATLAB `[c, t] = coeffs(p, var)`).
 *
 * Terms are returned in ascending degree order, omitting zero coefficients.
 * Other variables remain symbolic in the extracted coefficients.
 *
 * @param expr - Polynomial expression string
 * @param variable - Target variable or list of variables (inferred when omitted)
 * @returns `{ coeffs, terms }` pair of matching length
 */
export function coeffsWithTerms(
  expr: string,
  variable?: string | readonly string[]
): CoeffsWithTermsResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`coeffs expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const allVars = exprVars(ast);
  const targetVars: string[] =
    variable === undefined
      ? allVars.length === 0
        ? ['x']
        : allVars
      : Array.isArray(variable)
        ? [...variable]
        : [variable];

  if (targetVars.length === 0) {
    return { coeffs: [simplifyExprAst(expr)], terms: ['1'] };
  }

  const others = allVars.filter((v) => !targetVars.includes(v));
  const ordered = [...targetVars, ...others];

  let poly: Poly;
  try {
    poly = polyFromExpression(expr, ordered);
  } catch (err) {
    if (err instanceof RangeError) throw err;
    throw new Error(`coeffs: '${expr}' is not a polynomial in ${targetVars.join(', ')}`);
  }

  if (poly.length === 0) {
    return { coeffs: ['0'], terms: ['1'] };
  }

  const k = targetVars.length;
  const groups = new Map<string, { powers: number[]; poly: Poly }>();
  for (const t of poly) {
    const tPowers = t.powers.slice(0, k);
    const oPowers = t.powers.slice(k);
    const key = tPowers.join(',');
    const entry = groups.get(key) ?? { powers: tPowers, poly: [] };
    entry.poly.push({ coeff: t.coeff, powers: oPowers });
    groups.set(key, entry);
  }

  // Sort ascending by total degree, then lex ascending on powers (matches MATLAB `coeffs`)
  const sorted = [...groups.values()].sort((a, b) => {
    const da = a.powers.reduce((s, x) => s + x, 0);
    const db = b.powers.reduce((s, x) => s + x, 0);
    if (da !== db) return da - db;
    for (let i = 0; i < k; i += 1) {
      if (a.powers[i] !== b.powers[i]) return a.powers[i] - b.powers[i];
    }
    return 0;
  });

  const coeffsOut: string[] = [];
  const termsOut: string[] = [];
  for (const { powers, poly: coeffPoly } of sorted) {
    const cStr = idealPolyToString(coeffPoly, others);
    if (cStr !== '0') {
      coeffsOut.push(cStr);
      termsOut.push(renderMonomial(targetVars, powers));
    }
  }
  if (coeffsOut.length === 0) return { coeffs: ['0'], terms: ['1'] };
  return { coeffs: coeffsOut, terms: termsOut };
}

/**
 * Extract symbolic polynomial coefficients from an expression string or trimmed
 * numeric coefficients from a numeric coefficient array
 * (MATLAB `coeffs(expr, var)` / `coeffs(expr, var, 'All')` and Mathcad `coeffs`).
 *
 * - Given a numeric array or `Float64Array`, returns trimmed ascending numeric
 *   coefficients (`coeffs([1, 2, 0, 0])` → `[1, 2]`).
 * - Default (`'asc'`): non-zero coefficients in ascending degree order
 *   (`coeffs('3*x^2 + 2*x + 1', 'x')` → `['1', '2', '3']`,
 *   `coeffs('a*x^2 + b*x + c', 'x')` → `['c', 'b', 'a']`).
 * - `'all'` or `'All'`: all coefficients including zeros in descending degree
 *   order (`coeffs('x^2 + 1', 'x', 'All')` → `['1', '0', '1']`, matching MATLAB).
 * - `'asc-all'`: all coefficients including zeros in ascending degree order.
 * - `'desc'`: non-zero coefficients in descending degree order.
 *
 * @param exprOrCoeffs - Polynomial expression string or numeric coefficient vector
 * @param variable - Target variable or list of variables (inferred when omitted; expression strings only)
 * @param mode - Coefficient ordering mode (default `'asc'`)
 * @returns Array of coefficient strings (for expressions) or trimmed numbers (for numeric arrays)
 */
export function coeffs(exprOrCoeffs: readonly number[] | Float64Array): number[];
export function coeffs(
  expr: string,
  variable?: string | readonly string[],
  mode?: CoeffsMode
): string[];
export function coeffs(
  exprOrCoeffs: string | readonly number[] | Float64Array,
  variable?: string | readonly string[],
  mode: CoeffsMode = 'asc'
): number[] | string[] {
  if (Array.isArray(exprOrCoeffs) || exprOrCoeffs instanceof Float64Array) {
    if (variable !== undefined) {
      throw new TypeError('coeffs: variable argument applies only to expression strings');
    }
    return numericCoefficientList([...exprOrCoeffs]);
  }
  if (typeof exprOrCoeffs !== 'string') {
    throw new TypeError(
      `coeffs expects a string expression or numeric coefficient array, got ${typeof exprOrCoeffs}`
    );
  }
  const expr = exprOrCoeffs;
  const ast = parseExpr(expr);
  const allVars = exprVars(ast);

  if (mode === 'all' || mode === 'All' || mode === 'asc-all') {
    const targetVar =
      typeof variable === 'string'
        ? variable
        : Array.isArray(variable) && variable.length === 1
          ? variable[0]
          : defaultVariable(allVars);

    if (Array.isArray(variable) && variable.length > 1) {
      // Multivariate 'All': return descending degree-lex full grid up to each max degree
      const { coeffs: cs } = coeffsWithTerms(expr, variable);
      return mode === 'asc-all' ? cs : cs.reverse();
    }

    const others = allVars.filter((v) => v !== targetVar);
    let poly: Poly;
    try {
      poly = polyFromExpression(expr, [targetVar, ...others]);
    } catch (err) {
      if (err instanceof RangeError) throw err;
      throw new Error(`coeffs: '${expr}' is not a polynomial in '${targetVar}'`);
    }
    let maxDeg = 0;
    const byDeg = new Map<number, Poly>();
    for (const t of poly) {
      const d = t.powers[0];
      if (d > maxDeg) maxDeg = d;
      const g = byDeg.get(d) ?? [];
      g.push({ coeff: t.coeff, powers: t.powers.slice(1) });
      byDeg.set(d, g);
    }
    const denseAsc: string[] = [];
    for (let d = 0; d <= maxDeg; d += 1) {
      const g = byDeg.get(d);
      denseAsc.push(g === undefined || g.length === 0 ? '0' : idealPolyToString(g, others));
    }
    return mode === 'asc-all' ? denseAsc : denseAsc.reverse();
  }

  const { coeffs: cs } = coeffsWithTerms(expr, variable);
  return mode === 'desc' ? cs.reverse() : cs;
}

// =============================================================================
// Row 10: compose (MATLAB `compose`)
// =============================================================================

/**
 * Functional composition `f(g)` of symbolic expressions (MATLAB `compose`).
 *
 * Overloads:
 * - `compose(f, g)`: substitutes `g` for the default free variable of `f` (`'x'` if present, else first alphabetically).
 * - `compose(f, g, z)`: substitutes `g(y -> z)` into `f` (or if `z` is a variable of `f` and not `g`, substitutes `g` for `z` in `f`).
 * - `compose(f, g, x, z)`: replaces `x` in `f` with `g` after renaming `g`'s default variable to `z`.
 * - `compose(f, g, x, y, z)`: replaces `x` in `f` with `g` after renaming `y` in `g` to `z`.
 *
 * @param f - Outer expression string
 * @param g - Inner expression string
 * @param varArgs - Optional variable specification (`[z]`, `[x, z]`, or `[x, y, z]`)
 * @returns Composed expression string
 */
export function compose(f: string, g: string, ...varArgs: string[]): string {
  if (typeof f !== 'string' || typeof g !== 'string') {
    throw new TypeError('compose expects expression strings for f and g');
  }
  if (varArgs.length > 3 || varArgs.some((v) => typeof v !== 'string')) {
    throw new TypeError('compose expects optional variable name strings (at most 3)');
  }
  const fAst = parseExpr(f);
  const gAst = parseExpr(g);
  const fVars = exprVars(fAst);
  const gVars = exprVars(gAst);

  let targetInF = defaultVariable(fVars);
  let innerAst = gAst;

  if (varArgs.length === 1) {
    const z = varArgs[0];
    if (gVars.length > 0) {
      const gVar = defaultVariable(gVars);
      innerAst = substituteExpr(gAst, new Map([[gVar, symExpr(z)]]));
    }
  } else if (varArgs.length === 2) {
    const [x, z] = varArgs;
    targetInF = x;
    if (gVars.length > 0) {
      const gVar = defaultVariable(gVars);
      innerAst = substituteExpr(gAst, new Map([[gVar, symExpr(z)]]));
    }
  } else if (varArgs.length === 3) {
    const [x, y, z] = varArgs;
    targetInF = x;
    innerAst = substituteExpr(gAst, new Map([[y, symExpr(z)]]));
  }

  const composed = substituteExpr(fAst, new Map([[targetInF, innerAst]]));
  return renderExpr(composed);
}

// =============================================================================
// Row 13: horner (MATLAB `horner`)
// =============================================================================

/**
 * Convert a polynomial (symbolic string or ascending coefficient array) into
 * its nested Horner representation (MATLAB `horner(p)` / `horner(p, var)`).
 *
 * Examples:
 * - `horner('x^3 - 6*x^2 + 11*x - 6')` → `'x*(x*(x - 6) + 11) - 6'`
 * - `horner('a*x^2 + b*x + c', 'x')` → `'x*(a*x + b) + c'`
 * - `horner([5, 4, 3, 2], 'x')` → `'x*(x*(2*x + 3) + 4) + 5'`
 * - `horner('x^4 + 1')` → `'x^4 + 1'`
 *
 * @param poly - Polynomial expression string or ascending coefficient array (`coeffs[i]` = coeff of `x^i`)
 * @param variable - Variable name (inferred from string or `'x'` for coefficient array)
 * @returns Nested Horner form expression string
 */
export function horner(poly: string | readonly number[], variable?: string): string {
  if (Array.isArray(poly)) {
    if (poly.some((c) => typeof c !== 'number' || !Number.isFinite(c))) {
      throw new TypeError('horner expects finite numeric coefficients');
    }
    const v = variable ?? 'x';
    const coeffsAsc = poly.map((c) => numExpr(c));
    return renderHornerFromAstCoeffs(coeffsAsc, v);
  }
  if (typeof poly !== 'string') {
    throw new TypeError(`horner expects a polynomial string or number[], got ${typeof poly}`);
  }
  const ast = parseExpr(poly);
  const allVars = exprVars(ast);
  const v = variable ?? defaultVariable(allVars);
  const others = allVars.filter((name) => name !== v);

  let parsedPoly: Poly;
  try {
    parsedPoly = polyFromExpression(poly, [v, ...others]);
  } catch (err) {
    if (err instanceof RangeError) throw err;
    throw new Error(`horner: '${poly}' is not a polynomial in '${v}'`);
  }

  let maxDeg = 0;
  const byDeg = new Map<number, Poly>();
  for (const t of parsedPoly) {
    const d = t.powers[0];
    if (d > maxDeg) maxDeg = d;
    const g = byDeg.get(d) ?? [];
    g.push({ coeff: t.coeff, powers: t.powers.slice(1) });
    byDeg.set(d, g);
  }

  const coeffsAsc: Expr[] = [];
  for (let d = 0; d <= maxDeg; d += 1) {
    const g = byDeg.get(d);
    if (g === undefined || g.length === 0) {
      coeffsAsc.push(numExpr(0));
    } else {
      coeffsAsc.push(parseExpr(idealPolyToString(g, others)));
    }
  }
  return renderHornerFromAstCoeffs(coeffsAsc, v);
}

/** Build the compact Horner AST skipping consecutive zero gaps (matching SymPy `horner`: `x^4 + 1`). */
function renderHornerFromAstCoeffs(coeffsAsc: Expr[], v: string): string {
  // Trim trailing zeros
  let top = coeffsAsc.length - 1;
  while (top > 0 && isZeroExpr(coeffsAsc[top])) top -= 1;
  if (top <= 0) return renderExpr(coeffsAsc[0] ?? numExpr(0));

  const xNode = symExpr(v);
  let acc: Expr = coeffsAsc[top];
  let gap = 0;

  for (let d = top - 1; d >= 0; d -= 1) {
    gap += 1;
    const c = coeffsAsc[d];
    if (!isZeroExpr(c) || d === 0) {
      const xPow = gap === 1 ? xNode : powExpr(xNode, numExpr(gap));
      const scaled = isOneExpr(acc)
        ? xPow
        : acc.kind === 'num' &&
            acc.exact !== undefined &&
            acc.exact.num === -1n &&
            acc.exact.den === 1n
          ? negExpr(xPow)
          : acc.kind === 'add'
            ? mulExpr([xPow, acc])
            : mulExpr([acc, xPow]);
      acc = isZeroExpr(c) ? scaled : addExpr([scaled, c]);
      gap = 0;
    }
  }
  return renderExpr(acc);
}

// =============================================================================
// Row 15: numden (MATLAB `numden`)
// =============================================================================

/**
 * Extract the `[numerator, denominator]` of a symbolic expression after
 * combining over a common denominator and cancelling common factors
 * (MATLAB `[N, D] = numden(expr)`).
 *
 * @param expr - Expression string
 * @returns Tuple `[numerator, denominator]`
 */
export function numden(expr: string): [string, string] {
  return numdenRationalExpr(expr);
}

// =============================================================================
// Row 17: simplifyFraction (MATLAB `simplifyFraction`)
// =============================================================================

/**
 * Simplify a univariate or multivariate rational expression by combining
 * fractions and cancelling all common polynomial factors via exact GCD
 * (MATLAB `simplifyFraction(expr)` / `simplifyFraction(expr, { expand: true })`).
 *
 * @param expr - Rational expression string
 * @param options - Optional `{ expand?: boolean }` flag
 * @returns Simplified fraction string
 */
export function simplifyFraction(expr: string, options?: SimplifyFractionOptions): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`simplifyFraction expects a string expression, got ${typeof expr}`);
  }
  const cancelled = cancelRationalExpr(expr);
  if (cancelled !== null) {
    if (options?.expand === true) {
      return cancelled;
    }
    // Check if factored form is cleaner without introducing division
    const [nStr, dStr] = numdenRationalExpr(cancelled);
    if (dStr === '1') {
      return cancelled;
    }
    const nFac = factor(nStr);
    const dFac = factor(dStr);
    const nPart = nFac === nStr && /[+-]/.test(nStr.slice(1)) ? `(${nStr})` : nFac;
    const dPart = dFac === dStr && /[+-]/.test(dStr.slice(1)) ? `(${dStr})` : dFac;
    const factoredCandidate = `${nPart}/${dPart}`;
    return factoredCandidate.length < cancelled.length ? factoredCandidate : cancelled;
  }
  return simplifyExprAst(expr);
}

// =============================================================================
// Row 18: subexpr (MATLAB `subexpr` common subexpression elimination)
// =============================================================================

/**
 * Extract repeated compound subexpressions into auxiliary symbol(s) (`sigma`
 * by default) — common subexpression elimination (MATLAB `subexpr` / SymPy `cse`).
 *
 * @param expr - Expression string
 * @param symbol - Base name for the extracted auxiliary variable (default `'sigma'`)
 * @returns A {@link SubexprResult} containing rewritten expression and replacements
 */
export function subexpr(expr: string, symbol = 'sigma'): SubexprResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`subexpr expects a string expression, got ${typeof expr}`);
  }
  if (typeof symbol !== 'string' || !/^[A-Za-z_]\w*$/.test(symbol)) {
    throw new TypeError(`subexpr expects a valid identifier for symbol, got '${String(symbol)}'`);
  }

  let currentAst = parseExpr(expr);
  const usedNames = new Set(exprVars(currentAst));
  const replacements: SubexprReplacement[] = [];

  const nextSymbolName = (): string => {
    if (replacements.length === 0 && !usedNames.has(symbol)) {
      usedNames.add(symbol);
      return symbol;
    }
    let idx = replacements.length + 1;
    while (usedNames.has(`${symbol}${idx}`)) idx += 1;
    const name = `${symbol}${idx}`;
    usedNames.add(name);
    return name;
  };

  for (let round = 0; round < 8; round += 1) {
    const counts = new Map<string, { node: Expr; count: number; size: number }>();
    const visit = (node: Expr): void => {
      if (node.kind === 'num' || node.kind === 'sym') return;
      const sz = exprSize(node);
      if (sz >= 2 && node.kind !== 'neg') {
        const key = renderExpr(node);
        const entry = counts.get(key);
        if (entry !== undefined) {
          entry.count += 1;
        } else {
          counts.set(key, { node, count: 1, size: sz });
        }
      }
      switch (node.kind) {
        case 'neg':
          visit(node.arg);
          break;
        case 'call':
          for (const a of node.args) visit(a);
          break;
        case 'add':
          for (const t of node.terms) visit(t);
          break;
        case 'mul':
          for (const f of node.factors) visit(f);
          break;
        case 'div':
          visit(node.num);
          visit(node.den);
          break;
        case 'pow':
          visit(node.base);
          visit(node.exp);
          break;
      }
    };
    visit(currentAst);

    // Pick highest-savings repeated subexpression: (count - 1) * size
    let best: { key: string; node: Expr; savings: number } | null = null;
    for (const [key, info] of counts.entries()) {
      if (info.count < 2) continue;
      const savings = (info.count - 1) * info.size;
      if (
        best === null ||
        savings > best.savings ||
        (savings === best.savings && key.length > best.key.length)
      ) {
        best = { key, node: info.node, savings };
      }
    }
    if (best === null) break;

    const symName = nextSymbolName();
    const targetNode = best.node;
    currentAst = mapExprBottomUp(currentAst, (n) =>
      exprEquals(n, targetNode) ? symExpr(symName) : n
    );
    replacements.push({ symbol: symName, expression: best.key });
  }

  return {
    expression: renderExpr(currentAst),
    subexpression: replacements.length > 0 ? replacements[0].expression : null,
    symbol: replacements.length > 0 ? replacements[0].symbol : symbol,
    replacements,
  };
}

// =============================================================================
// Rows 29 & 30: expandDenominator / expandNumerator (Mathematica)
// =============================================================================

function expandPart(node: Expr): Expr {
  const expanded = expand(renderExpr(node));
  return tryParseExpr(expanded) ?? node;
}

/**
 * Expand only the numerator(s) of a rational expression while keeping
 * denominators intact (Mathematica `ExpandNumerator`).
 *
 * @param expr - Expression string
 * @returns Expression with expanded numerator(s)
 */
export function expandNumerator(expr: string): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`expandNumerator expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);

  const transformTerm = (node: Expr): Expr => {
    if (node.kind === 'div') {
      return divExpr(expandPart(node.num), node.den);
    }
    if (node.kind === 'neg') {
      return negExpr(transformTerm(node.arg));
    }
    if (node.kind === 'mul') {
      const nums: Expr[] = [];
      const dens: Expr[] = [];
      for (const f of node.factors) {
        if (f.kind === 'div') {
          nums.push(f.num);
          dens.push(f.den);
        } else {
          nums.push(f);
        }
      }
      if (dens.length > 0) {
        return divExpr(expandPart(mulExpr(nums)), mulExpr(dens));
      }
      return expandPart(node);
    }
    return expandPart(node);
  };

  if (ast.kind === 'add') {
    return renderExpr(addExpr(ast.terms.map(transformTerm)));
  }
  return renderExpr(transformTerm(ast));
}

/**
 * Expand only the denominator(s) of a rational expression while keeping
 * numerators intact (Mathematica `ExpandDenominator`).
 *
 * @param expr - Expression string
 * @returns Expression with expanded denominator(s)
 */
export function expandDenominator(expr: string): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`expandDenominator expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);

  const transformTerm = (node: Expr): Expr => {
    if (node.kind === 'div') {
      return divExpr(node.num, expandPart(node.den));
    }
    if (node.kind === 'neg') {
      return negExpr(transformTerm(node.arg));
    }
    if (node.kind === 'mul') {
      const nums: Expr[] = [];
      const dens: Expr[] = [];
      for (const f of node.factors) {
        if (f.kind === 'div') {
          nums.push(f.num);
          dens.push(f.den);
        } else {
          nums.push(f);
        }
      }
      if (dens.length > 0) {
        return divExpr(mulExpr(nums), expandPart(mulExpr(dens)));
      }
      return node;
    }
    return node;
  };

  if (ast.kind === 'add') {
    return renderExpr(addExpr(ast.terms.map(transformTerm)));
  }
  return renderExpr(transformTerm(ast));
}

// =============================================================================
// Rows 51 & 52: partialFractionElements / partialFractions
// =============================================================================

/**
 * Compute the exact-Q partial-fraction decomposition of a univariate rational
 * expression, returning the polynomial quotient part and exact `BigRat`
 * numerator coefficients for each irreducible factor power
 * (Mathematica `PartialFractions`).
 */
export { exactPartialFractions as partialFractions };

/**
 * Return the individual additive elements of the partial-fraction
 * decomposition of a univariate rational expression as an array of strings
 * (Mathematica `PartialFractionElements`).
 *
 * @param expr - Univariate rational expression string
 * @param variable - Optional variable name (inferred when omitted)
 * @returns Array of additive partial-fraction element strings whose sum equals `expr`
 */
export function partialFractionElements(expr: string, variable?: string): string[] {
  const pf = exactPartialFractions(expr, variable);
  const elements: string[] = [];
  if (pf.polynomialPart.length > 0 && pf.polynomialText !== '0') {
    elements.push(pf.polynomialText);
  }
  for (const term of pf.terms) {
    elements.push(term.text);
  }
  if (elements.length === 0) elements.push('0');
  return elements;
}

// =============================================================================
// Rows 53 & 57: polynomialExpressionQ / rationalExpressionQ (Mathematica)
// =============================================================================

function normalizeVarSet(ast: Expr, vars?: string | readonly string[]): Set<string> {
  if (vars === undefined) return new Set(exprVars(ast));
  if (typeof vars === 'string') return new Set([vars]);
  if (Array.isArray(vars)) return new Set(vars);
  throw new TypeError('vars must be a string or string[]');
}

function astDependsOnAny(node: Expr, targetVars: ReadonlySet<string>): boolean {
  for (const v of targetVars) {
    if (exprContainsSymbol(node, v)) return true;
  }
  return false;
}

function isPolyNode(node: Expr, targetVars: ReadonlySet<string>): boolean {
  if (!astDependsOnAny(node, targetVars)) {
    // Constant wrt targetVars — still reject explicit division by zero
    if (node.kind === 'div' && isZeroExpr(node.den)) return false;
    return true;
  }
  switch (node.kind) {
    case 'num':
    case 'sym':
      return true;
    case 'neg':
      return isPolyNode(node.arg, targetVars);
    case 'add':
      return node.terms.every((t) => isPolyNode(t, targetVars));
    case 'mul':
      return node.factors.every((f) => isPolyNode(f, targetVars));
    case 'div':
      return (
        isPolyNode(node.num, targetVars) &&
        !astDependsOnAny(node.den, targetVars) &&
        !isZeroExpr(node.den)
      );
    case 'pow': {
      if (astDependsOnAny(node.exp, targetVars)) return false;
      const e = extractInteger(node.exp);
      return e !== null && e >= 0 && isPolyNode(node.base, targetVars);
    }
    case 'call':
      return false;
  }
}

function isRationalNode(node: Expr, targetVars: ReadonlySet<string>): boolean {
  if (!astDependsOnAny(node, targetVars)) {
    if (node.kind === 'div' && isZeroExpr(node.den)) return false;
    return true;
  }
  switch (node.kind) {
    case 'num':
    case 'sym':
      return true;
    case 'neg':
      return isRationalNode(node.arg, targetVars);
    case 'add':
      return node.terms.every((t) => isRationalNode(t, targetVars));
    case 'mul':
      return node.factors.every((f) => isRationalNode(f, targetVars));
    case 'div':
      return (
        isRationalNode(node.num, targetVars) &&
        isRationalNode(node.den, targetVars) &&
        !isZeroExpr(node.den)
      );
    case 'pow': {
      if (astDependsOnAny(node.exp, targetVars)) return false;
      const e = extractInteger(node.exp);
      return e !== null && isRationalNode(node.base, targetVars);
    }
    case 'call':
      return false;
  }
}

/**
 * Test whether `expr` is a structural polynomial expression in `vars`
 * (Mathematica `PolynomialExpressionQ[expr, vars]`).
 *
 * Subexpressions free of `vars` (such as `sin(a)` when testing in `'x'`) are
 * treated as symbolic coefficients.
 *
 * @param expr - Expression string
 * @param vars - Variable name or array of variables (defaults to all free variables)
 * @returns `true` if `expr` is a polynomial in `vars`
 */
export function polynomialExpressionQ(expr: string, vars?: string | readonly string[]): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`polynomialExpressionQ expects a string expression, got ${typeof expr}`);
  }
  const ast = tryParseExpr(expr);
  if (ast === null) return false;
  return isPolyNode(ast, normalizeVarSet(ast, vars));
}

/**
 * Test whether `expr` is a structural rational expression in `vars`
 * (Mathematica `RationalExpressionQ[expr, vars]`).
 *
 * Allows addition, subtraction, multiplication, division by nonzero rational
 * expressions, and integer powers (positive, zero, or negative) of `vars`.
 *
 * @param expr - Expression string
 * @param vars - Variable name or array of variables (defaults to all free variables)
 * @returns `true` if `expr` is a rational expression in `vars`
 */
export function rationalExpressionQ(expr: string, vars?: string | readonly string[]): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`rationalExpressionQ expects a string expression, got ${typeof expr}`);
  }
  const ast = tryParseExpr(expr);
  if (ast === null) return false;
  return isRationalNode(ast, normalizeVarSet(ast, vars));
}
