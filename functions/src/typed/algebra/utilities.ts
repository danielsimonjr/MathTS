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

/** Format a real number cleanly for symbolic inequality / algebraic output. */
function formatCleanNumber(v: number): string {
  const clean = Object.is(v, -0) ? 0 : v;
  const rounded = Math.round(clean);
  if (Math.abs(clean - rounded) <= 1e-12 * Math.max(1, Math.abs(rounded))) {
    return String(rounded);
  }
  return String(Number(clean.toPrecision(12)));
}

/** Flip a strict/non-strict comparison operator when multiplying an inequality by a negative number. */
function flipComparisonOp(op: '<' | '<=' | '>' | '>='): '<' | '<=' | '>' | '>=' {
  if (op === '<') return '>';
  if (op === '<=') return '>=';
  if (op === '>') return '<';
  return '<=';
}

/** First inequality operator. Whitespace beside it is not part of either side. */
function splitInequality(text: string): { lhs: string; op: string; rhs: string } | null {
  const ops = ['<=', '>=', '<', '>'] as const;
  for (let i = 0; i < text.length; i++) {
    let op = '';
    for (const candidate of ops) {
      if (text.startsWith(candidate, i)) {
        op = candidate;
        break;
      }
    }
    if (op === '') continue;
    let left = i;
    while (left > 0 && /\s/.test(text[left - 1]!)) left--;
    let right = i + op.length;
    while (right < text.length && /\s/.test(text[right]!)) right++;
    if (i === 0 || i + op.length === text.length) return null;
    const lhs = left === 0 ? text.slice(0, 1) : text.slice(0, left);
    const rhs = right === text.length ? text.slice(text.length - 1) : text.slice(right);
    return { lhs, op, rhs };
  }
  return null;
}

/** Split on `+`, dropping the whitespace that touches each plus. */
function splitOnPlus(text: string): string[] {
  const parts: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '+') continue;
    let left = i;
    while (left > start && /\s/.test(text[left - 1]!)) left--;
    let right = i + 1;
    while (right < text.length && /\s/.test(text[right]!)) right++;
    parts.push(text.slice(start, left));
    start = right;
    i = right - 1;
  }
  parts.push(text.slice(start));
  return parts;
}

/** Try to reduce a 1-variable linear or quadratic polynomial inequality (`lhs < rhs`, etc.). */
function tryReduceInequality(trimmed: string): string | null {
  const match = splitInequality(trimmed);
  if (!match) return null;
  const lhs = match.lhs.trim();
  const rawOp = match.op;
  const rhs = match.rhs.trim();
  if (rawOp !== '<' && rawOp !== '<=' && rawOp !== '>' && rawOp !== '>=') return null;
  // Reject chained inequalities (e.g. a < b < c) or non-single comparisons
  if (/[<>]/.test(lhs) || /[<>]/.test(rhs)) return null;
  const diffExpr = `(${lhs}) - (${rhs})`;
  const varMatches = diffExpr.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  const vars = [...new Set(varMatches)].sort();
  if (vars.length > 1) return null;

  let poly: ReturnType<typeof polyFromExpression>;
  try {
    poly = polyFromExpression(diffExpr, vars.length === 1 ? vars : ['x']);
  } catch {
    return null;
  }

  let deg = 0;
  for (const term of poly) {
    const p = term.powers[0] ?? 0;
    if (p > deg) deg = p;
  }
  if (deg > 2) return null;

  const coeffs = [0, 0, 0];
  for (const term of poly) {
    const p = term.powers[0] ?? 0;
    coeffs[p] += term.coeff;
  }
  const [c, b, a] = coeffs;
  const v = vars[0] ?? 'x';
  const tol = 1e-12;

  // Degree 0: c op 0
  if (Math.abs(a) <= tol && Math.abs(b) <= tol) {
    const holds = rawOp === '<' ? c < 0 : rawOp === '<=' ? c <= 0 : rawOp === '>' ? c > 0 : c >= 0;
    return holds ? 'true' : 'false';
  }

  // Degree 1: b*v + c op 0
  if (Math.abs(a) <= tol) {
    const op = b < 0 ? flipComparisonOp(rawOp) : rawOp;
    const root = -c / b;
    return `${v} ${op} ${formatCleanNumber(root)}`;
  }

  // Degree 2: a*v^2 + b*v + c op 0 -> normalize to a > 0
  const op = a < 0 ? flipComparisonOp(rawOp) : rawOp;
  const an = a < 0 ? -a : a;
  const bn = a < 0 ? -b : b;
  const cn = a < 0 ? -c : c;
  const disc = bn * bn - 4 * an * cn;

  if (disc < -tol) {
    return op === '>' || op === '>=' ? 'true' : 'false';
  }
  if (Math.abs(disc) <= tol) {
    const r = formatCleanNumber(-bn / (2 * an));
    if (op === '>') return `${v} != ${r}`;
    if (op === '>=') return 'true';
    if (op === '<') return 'false';
    return `${v} == ${r}`;
  }

  // Two distinct real roots r1 < r2
  const sqrtDisc = Math.sqrt(disc);
  const r1Num = (-bn - sqrtDisc) / (2 * an);
  const r2Num = (-bn + sqrtDisc) / (2 * an);
  let r1Str = formatCleanNumber(r1Num);
  let r2Str = formatCleanNumber(r2Num);
  // Preserve exact radicals for pure quadratics x^2 op k with positive non-square integer k
  if (Math.abs(bn) <= tol) {
    const k = -cn / an;
    const kInt = Math.round(k);
    if (kInt > 0 && Math.abs(k - kInt) <= tol) {
      const sq = Math.round(Math.sqrt(kInt));
      if (sq * sq !== kInt) {
        r1Str = `-sqrt(${kInt})`;
        r2Str = `sqrt(${kInt})`;
      }
    }
  }
  if (op === '<') return `${r1Str} < ${v} && ${v} < ${r2Str}`;
  if (op === '<=') return `${r1Str} <= ${v} && ${v} <= ${r2Str}`;
  if (op === '>') return `${v} < ${r1Str} || ${v} > ${r2Str}`;
  return `${v} <= ${r1Str} || ${v} >= ${r2Str}`;
}

/**
 * Reduce an expression or single-variable polynomial inequality to its simplest form.
 *
 * Evaluates pure numeric expressions and reduces 1-variable linear and quadratic
 * inequalities (`x^2 < 4` -> `'-2 < x && x < 2'`, `2*x + 1 > 5` -> `'x > 2'`).
 *
 * @param expr - Expression or inequality string
 * @returns Reduced expression
 */
export function reduce(expr: string): string {
  const trimmed = expr.trim();
  const ineq = tryReduceInequality(trimmed);
  if (ineq !== null) return ineq;
  try {
    if (/^[\d\s+\-*/().^]+$/.test(trimmed)) {
      const jsExpr = trimmed.replace(/\^/g, '**');
      const result: unknown = Function('"use strict"; return (' + jsExpr + ')')();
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
  const terms = splitOnPlus(expr)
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
  const simplified = simplifyExprAst(expr, options, options?.assumptions === undefined);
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
 * Expand elementary and special function expressions over the parsed AST
 * (Mathematica `FunctionExpand`).
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function functionExpand(expr: string): string {
  return functionExpandAst(expr);
}
