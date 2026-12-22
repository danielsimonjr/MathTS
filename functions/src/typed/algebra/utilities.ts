import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
} from '../polynomial/ideal.js';
import { derivativeOfAdditiveTerms } from '../expression-adapters/string-derivative.js';
import { type AssumptionInput } from './assumptions-store.js';
import {
  COMBINE_TARGETS,
  type CasSimplifyOptions,
  type CombineOptions,
  type CombineTarget,
  combineAst,
  complexExpandAst,
  functionExpandAst,
  powerExpandAst,
  simplifyExprAst,
} from './symbolic-simplify.js';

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
 * Combine terms of a target function family (`'log'`, `'ln'`, `'exp'`,
 * `'power'`, `'sincos'`, `'sinhcosh'`, `'atan'`, `'gamma'`, `'trig'`, `'hyp'`,
 * `'all'`, or an array of targets) matching MATLAB `combine(expr, target)`.
 *
 * For backwards compatibility, passing two arbitrary non-target expression
 * strings `combine(a, b)` still returns `a.trim() + ' + ' + b.trim()`.
 *
 * @param expr - Expression string (or first summand for 2-expression addition)
 * @param targetOrExpr - MATLAB target keyword / target array, or second expression string
 * @param options - Optional MATLAB combine options (valid only with a target)
 * @returns Combined expression string
 */
export function combine(
  expr: string,
  target: CombineTarget | readonly CombineTarget[],
  options?: CombineOptions
): string;
/** Combine two expression strings by addition (legacy 2-expression form). */
export function combine(a: string, b: string): string;
/** Implementation of `combine`. */
export function combine(
  a: string,
  b: string | CombineTarget | readonly CombineTarget[],
  options?: CombineOptions
): string {
  const isTargetArray = Array.isArray(b);
  const isTargetString = typeof b === 'string' && COMBINE_TARGETS.has(b);
  const hasOptions = options !== undefined;

  if (typeof a !== 'string') {
    throw new TypeError('combine expects two string expressions');
  }
  if (isTargetArray) {
    if (arguments.length > 3 || (hasOptions && (typeof options !== 'object' || options === null))) {
      throw new TypeError('combine expects two string expressions');
    }
    return combineAst(a, b, options);
  }
  if (typeof b !== 'string') {
    throw new TypeError('combine expects two string expressions');
  }
  if (arguments.length === 3) {
    if (isTargetString && typeof options === 'object' && options !== null) {
      return combineAst(a, b as CombineTarget, options);
    }
    throw new TypeError('combine expects two string expressions');
  }
  if (arguments.length !== 2) {
    throw new TypeError('combine expects two string expressions');
  }
  if (isTargetString) {
    return combineAst(a, b as CombineTarget);
  }
  return a.trim() + ' + ' + b.trim();
}

/**
 * Expand complex-valued expressions into real and imaginary parts assuming
 * variables (other than `complexVars`) are real (Mathematica `ComplexExpand`).
 *
 * @param expr - Expression string
 * @param complexVars - Optional list of variables treated as complex rather than real
 * @returns Expanded expression
 */
export function complexExpand(expr: string, complexVars?: readonly string[]): string {
  return complexExpandAst(expr, complexVars);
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
 * Expand powers, roots, and logarithms over the parsed AST (Mathematica
 * `PowerExpand`), respecting active or passed assumptions.
 *
 * @param expr - Expression string
 * @param options - Optional local assumptions
 * @returns Expanded expression
 */
export function powerExpand(expr: string, options?: { assumptions?: AssumptionInput }): string {
  return powerExpandAst(expr, options);
}

/**
 * Full symbolic simplification — applies exact rational arithmetic, polynomial
 * canonicalization & GCD cancellation, trigonometric & hyperbolic identities,
 * exp/log/sqrt inverses, and assumption-aware rules over the parsed AST.
 *
 * @param expr - Expression string
 * @param options - Optional simplification options (assumptions, complexityFunction, etc.)
 * @returns Fully simplified expression
 */
export function fullSimplify(expr: string, options?: CasSimplifyOptions): string {
  if (typeof expr !== 'string') {
    throw new TypeError(`fullSimplify expects a string expression, got ${typeof expr}`);
  }
  const simplified = simplifyExprAst(expr, options);
  return simplified === expr.trim() ? reduce(expr) : simplified;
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
 * Eliminate a variable from a system of polynomial equations (`"lhs = rhs"`
 * strings) by computing the ELIMINATION IDEAL: a lex Gröbner basis with the
 * eliminated variable ordered first, keeping the basis elements free of it.
 * Returns the surviving relations as `"<poly> = 0"` strings.
 *
 * B-5: the former implementation returned decorative strings
 * (`"(A) - (B) [x eliminated]"`) — not equations — and echoed non-equation
 * input unchanged. It now performs real elimination and throws on input it
 * cannot parse as polynomial equations.
 *
 * @param system - Array of equation strings (`"lhs = rhs"` — the `=` is required)
 * @param variable - Variable to eliminate
 * @returns The eliminated system as `"<poly> = 0"` strings
 */
export function eliminate(system: string[], variable: string): string[] {
  // Discover the variable set from the equations themselves (AST symbols).
  const symbols = new Set<string>();
  const polysSrc: string[] = [];
  for (const eq of system) {
    const parts = eq.split('=');
    if (parts.length !== 2) {
      throw new Error(`eliminate: '${eq}' is not an equation (expected exactly one '=')`);
    }
    const polySrc = `(${parts[0]}) - (${parts[1]})`;
    polysSrc.push(polySrc);
    for (const m of polySrc.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) symbols.add(m[0]);
  }
  if (!symbols.has(variable)) {
    // Nothing to eliminate — the system is already free of the variable.
    return polysSrc.map((s) => `${s} = 0`);
  }
  // Lex order with the eliminated variable FIRST (most significant), so the
  // basis elements whose leading terms avoid it form the elimination ideal.
  const vars = [variable, ...[...symbols].filter((s) => s !== variable).sort()];
  const parsed = polysSrc.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed);
  const survived = basis.filter((b) => b.every((t) => t.powers[0] === 0));
  if (survived.length === 0) {
    throw new Error(
      `eliminate: no relations survive eliminating '${variable}' (system may be underdetermined)`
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
 * Expand elementary and special function expressions over the parsed AST
 * (Mathematica `FunctionExpand`).
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function functionExpand(expr: string): string {
  return functionExpandAst(expr);
}
