import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
} from '../polynomial/ideal.js';
import { derivativeOfAdditiveTerms } from '../expression-adapters/string-derivative.js';
import { simplifyPolynomialText } from '../polynomial/canonical-form.js';

type f64 = number;

/**
 * Compute the tangent line to a function at a given point.
 *
 * @param f - Function to differentiate
 * @param x0 - Point at which to compute tangent
 * @returns Tuple [slope, intercept]
 *
 * @example
 * ```typescript
 * tangentLine(x => x**2, 3); // [6, -9] => y = 6x - 9
 * ```
 */
export function tangentLine(f: (x: number) => number, x0: f64): [f64, f64] {
  const h = 1e-8;
  const slope: f64 = (f(x0 + h) - f(x0 - h)) / (2 * h);
  const y0: f64 = f(x0);
  const intercept: f64 = y0 - slope * x0;
  return [slope, intercept];
}

/**
 * Reduce an expression to its simplest form.
 *
 * @param expr - Expression string
 * @returns Reduced expression
 */
export function reduce(expr: string): string {
  const trimmed = expr.trim();
  try {
    if (/^[\d\s+\-*/().^]+$/.test(trimmed)) {
      const jsExpr = trimmed.replace(/\^/g, '**');
      const result = Function('"use strict"; return (' + jsExpr + ')')();
      if (typeof result === 'number' && isFinite(result)) {
        return String(result);
      }
    }
  } catch {
    // Fall through
  }
  return trimmed;
}

/**
 * Combine two expressions by addition.
 *
 * @param a - First expression
 * @param b - Second expression
 * @returns Combined expression string
 */
export function combine(a: string, b: string): string {
  if (arguments.length !== 2 || typeof a !== 'string' || typeof b !== 'string') {
    throw new TypeError('combine expects two string expressions');
  }
  return a.trim() + ' + ' + b.trim();
}

/**
 * Expand complex-valued expressions using i^2 = -1.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function complexExpand(expr: string): string {
  let result = expr;
  result = result.replace(/i\^2/g, '(-1)');
  result = result.replace(/i\s*\*\s*i/g, '(-1)');
  return result;
}

/**
 * Convert expression to a canonical normal form.
 *
 * @param expr - Expression string
 * @returns Normal form expression
 */
export function normalForm(expr: string): string {
  const terms = expr
    .split(/\s*\+\s*/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  terms.sort();
  return terms.join(' + ') || '0';
}

/**
 * Expand powers in an expression.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function powerExpand(expr: string): string {
  let result = expr;
  result = result.replace(/\((\w+)\s*\*\s*(\w+)\)\^(\d+)/g, '$1^$3 * $2^$3');
  result = result.replace(
    /\((\w+)\^(\d+)\)\^(\d+)/g,
    (_: string, base: string, m: string, n: string) => base + '^' + parseInt(m) * parseInt(n)
  );
  return result;
}

/**
 * Full simplification -- more aggressive than basic simplify.
 *
 * @param expr - Expression string
 * @returns Fully simplified expression
 */
export function fullSimplify(expr: string): string {
  return simplifyPolynomialText(expr.trim()) ?? reduce(expr);
}

/**
 * Extract an element from an array at the specified index.
 *
 * @param arr - Input array
 * @param index - Zero-based index
 * @returns The element at the given index
 */
export function element<T>(arr: T[], index: number): T {
  if (index < 0 || index >= arr.length) {
    throw new Error('Index ' + index + ' out of bounds for array of length ' + arr.length);
  }
  return arr[index];
}

/**
 * Eliminate one or more variables from a system of polynomial equations
 * (`"lhs = rhs"` or bare polynomial `"expr"` treated as `"expr = 0"`) by
 * computing the elimination ideal: a lex Gröbner basis with the eliminated
 * variable(s) ordered first, keeping the basis elements free of them.
 * Returns the surviving relations as `"<poly> = 0"` strings.
 *
 * @param system - Array of equation or polynomial strings
 * @param variable - Variable name or array of variable names to eliminate
 * @returns The eliminated system as `"<poly> = 0"` strings
 */
export function eliminate(system: string[], variable: string | string[]): string[] {
  if (!Array.isArray(system) || system.length === 0) {
    throw new TypeError('eliminate: system must be a non-empty array of equation strings');
  }
  const elimVars = Array.isArray(variable) ? variable : [variable];
  if (elimVars.length === 0 || elimVars.some((v) => typeof v !== 'string' || v.trim() === '')) {
    throw new TypeError('eliminate: variable must be a non-empty string or string array');
  }
  const elimSet = new Set(elimVars);
  // Discover the variable set from the equations themselves (AST symbols).
  const symbols = new Set<string>();
  const polysSrc: string[] = [];
  for (const eq of system) {
    if (typeof eq !== 'string' || eq.trim() === '') {
      throw new TypeError('eliminate: every equation in system must be a non-empty string');
    }
    let polySrc: string;
    if (eq.includes('=')) {
      const parts = eq.split('=');
      if (parts.length !== 2) {
        throw new Error(`eliminate: '${eq}' is not an equation (expected at most one '=')`);
      }
      polySrc = `(${parts[0]}) - (${parts[1]})`;
    } else {
      polySrc = eq.trim();
    }
    polysSrc.push(polySrc);
    for (const m of polySrc.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) symbols.add(m[0]);
  }
  const activeElim = elimVars.filter((v) => symbols.has(v));
  const otherVars = [...symbols].filter((s) => !elimSet.has(s)).sort();
  const vars = [...activeElim, ...otherVars];
  // Parse all polynomials up front so invalid syntax (e.g. 'not an equation') always throws.
  const parsed = polysSrc.map((s) => polyFromExpression(s, vars.length > 0 ? vars : ['_']));
  if (activeElim.length === 0) {
    return parsed.map((p) => `${idealPolyToString(p, vars.length > 0 ? vars : ['_'])} = 0`);
  }
  const basis = buchberger(parsed);
  const survived = basis.filter((b) =>
    b.every((t) => {
      for (let i = 0; i < activeElim.length; i++) {
        if (t.powers[i] !== 0) return false;
      }
      return true;
    })
  );
  if (survived.length === 0) {
    throw new Error(
      `eliminate: no relations survive eliminating '${elimVars.join(', ')}' (system may be underdetermined)`
    );
  }
  return survived.map((b) => `${idealPolyToString(b, vars)} = 0`);
}

/**
 * Compute a partial derivative of an expression string with respect
 * to a variable using basic symbolic differentiation rules.
 *
 * @param expr - Expression string
 * @param variable - Variable to differentiate with respect to
 * @returns Derivative expression string
 */
export function symbolicPartialDerivative(expr: string, variable: string): string {
  const termwise = derivativeOfAdditiveTerms(expr, variable);
  // The term reader cannot read a term such as `x^2*y` (a power of the variable and another
  // symbol): it leaves a `d/dx(...)` placeholder in the text. The expression derivative reads
  // the whole tree, so use it for that input. It is read at call time from the factory scope,
  // which `factories/index.ts` fills: a static import of that module closes an import cycle.
  if (!termwise.includes(`d/d${variable}(`)) return termwise;
  const treeDerivative = factoryScope.derivative as
    ((expression: string, variable: string) => { toString(): string }) | undefined;
  if (treeDerivative === undefined) return termwise;
  try {
    return treeDerivative(expr, variable).toString();
  } catch {
    return termwise;
  }
}

/**
 * Expand special function expressions.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function functionExpand(expr: string): string {
  let result = expr;
  result = result.replace(/exp\((\w+)\s*\+\s*(\w+)\)/g, 'exp($1)*exp($2)');
  result = result.replace(/ln\((\w+)\s*\*\s*(\w+)\)/g, 'ln($1) + ln($2)');
  result = result.replace(/ln\((\w+)\s*\/\s*(\w+)\)/g, 'ln($1) - ln($2)');
  result = result.replace(/ln\((\w+)\^(\d+)\)/g, '$2*ln($1)');
  return result;
}
