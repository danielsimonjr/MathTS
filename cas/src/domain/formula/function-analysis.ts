/**
 * Symbolic and analytical function property predicates for
 * `@danielsimonjr/mathts-functions` (#1618):
 * - `functionDiscontinuities` (Mathematica `FunctionDiscontinuities`)
 * - `functionContinuous` (Mathematica `FunctionContinuous`)
 * - `functionAnalytic` (Mathematica `FunctionAnalytic`)
 * - `functionMeromorphic` (Mathematica `FunctionMeromorphic`)
 * - `functionConvexity` (Mathematica `FunctionConvexity`)
 * - `functionSurjective` (Mathematica `FunctionSurjective`)
 * - `functionBijective` (Mathematica `FunctionBijective`)
 *
 * Combines structural AST analysis, exact polynomial root-finding (`realRoots`,
 * `solveExact`), symbolic differentiation (`derivative`), and interval bounds
 * analysis over `reals`, `complexes`, or finite real intervals `[a, b]`.
 *
 * @packageDocumentation
 */

import { realRoots } from '../../../../functions/src/typed/polynomial/real-roots.js';
import {
  type Expr,
  evalExprReal,
  exprContainsSymbol,
  exprVars,
  extractExactRat,
  extractInteger,
  parseExpr,
  renderExpr,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { polynomialCoefficients, parseTree } from '../symbolic-core/syntax-tree.js';
import { _casDerivativeOne } from '../symbolic-core/helpers.js';

/** Domain over which function properties are analyzed. */
export type AnalysisDomain = 'reals' | 'complexes' | readonly [number, number];

/** Structured result of {@link functionDiscontinuities}. */
export interface FunctionDiscontinuitiesResult {
  /** Variable analyzed. */
  variable: string;
  /** Isolated numeric discontinuity points found within the domain (sorted ascending). */
  points: number[];
  /** Symbolic discontinuity / domain-exclusion conditions (e.g. `'x = 1'`, `'cos(x) = 0'`, `'x <= 0'`). */
  conditions: string[];
  /** `true` when no discontinuity exists anywhere on the specified domain. */
  isEverywhereContinuous: boolean;
}

/** Return value of {@link functionConvexity}: `1` convex, `-1` concave, `0` affine (both), `null` neither. */
export type FunctionConvexityResult = 1 | -1 | 0 | null;

// =============================================================================
// Internal Helpers
// =============================================================================

function resolveVar(ast: Expr, variable?: string): string {
  if (variable !== undefined) {
    if (typeof variable !== 'string' || variable.trim().length === 0) {
      throw new TypeError('variable must be a non-empty string');
    }
    return variable.trim();
  }
  const vars = exprVars(ast);
  return vars.includes('x') ? 'x' : (vars[0] ?? 'x');
}

function validateDomain(domain: AnalysisDomain): {
  kind: 'reals' | 'complexes' | 'interval';
  lo: number;
  hi: number;
} {
  if (domain === 'reals') return { kind: 'reals', lo: -Infinity, hi: Infinity };
  if (domain === 'complexes') return { kind: 'complexes', lo: -Infinity, hi: Infinity };
  if (
    Array.isArray(domain) &&
    domain.length === 2 &&
    typeof domain[0] === 'number' &&
    typeof domain[1] === 'number' &&
    !Number.isNaN(domain[0]) &&
    !Number.isNaN(domain[1]) &&
    domain[0] <= domain[1]
  ) {
    return { kind: 'interval', lo: domain[0], hi: domain[1] };
  }
  throw new TypeError("domain must be 'reals', 'complexes', or a valid [a, b] interval");
}

/** Try to find exact/isolated real roots of `exprStr` in `v` inside `[lo, hi]`. */
function findRealZerosIn(exprStr: string, v: string, lo: number, hi: number): number[] | null {
  const tree = parseTree(exprStr);
  if (tree !== null) {
    try {
      const coeffs = polynomialCoefficients(tree, v);
      if (coeffs !== null) {
        // Trim trailing zeros
        let n = coeffs.length;
        while (n > 1 && Math.abs(coeffs[n - 1]) < 1e-13) n -= 1;
        const p = coeffs.slice(0, n);
        if (p.length === 1) {
          return Math.abs(p[0]) < 1e-13 ? [0] : [];
        }
        const roots = realRoots(p);
        return roots.filter((r) => r >= lo - 1e-12 && r <= hi + 1e-12);
      }
    } catch {
      // Non-polynomial or degree limit
    }
  }
  return null;
}

/** Check if an expression is identically zero or hits zero on `[lo, hi]` by numeric probing. */
function probeZerosOn(ast: Expr, v: string, lo: number, hi: number): number[] {
  const a = Number.isFinite(lo) ? lo : -10;
  const b = Number.isFinite(hi) ? hi : 10;
  const N = 200;
  const found: number[] = [];
  let prevX = a;
  let prevY = evalExprReal(ast, { [v]: prevX });
  if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-11) found.push(prevX);
  for (let i = 1; i <= N; i += 1) {
    const x = a + ((b - a) * i) / N;
    const y = evalExprReal(ast, { [v]: x });
    if (Number.isFinite(y) && Math.abs(y) < 1e-11) {
      if (found.every((p) => Math.abs(p - x) > 1e-6)) found.push(x);
    } else if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
      // Bisection refinement
      let xl = prevX;
      let xr = x;
      let yl = prevY;
      for (let it = 0; it < 40; it += 1) {
        const xm = 0.5 * (xl + xr);
        const ym = evalExprReal(ast, { [v]: xm });
        if (!Number.isFinite(ym)) break;
        if (yl * ym <= 0) {
          xr = xm;
        } else {
          xl = xm;
          yl = ym;
        }
      }
      const root = 0.5 * (xl + xr);
      if (found.every((p) => Math.abs(p - root) > 1e-6)) found.push(root);
    }
    prevX = x;
    prevY = y;
  }
  return found;
}

/** Probe min and max values of `ast` over `[lo, hi]`. */
function probeRange(ast: Expr, v: string, lo: number, hi: number): { min: number; max: number } {
  const a = Number.isFinite(lo) ? lo : -20;
  const b = Number.isFinite(hi) ? hi : 20;
  const N = 240;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i <= N; i += 1) {
    const x = a + ((b - a) * i) / N;
    const y = evalExprReal(ast, { [v]: x });
    if (Number.isFinite(y)) {
      if (y < min) min = y;
      if (y > max) max = y;
    }
  }
  return { min, max };
}

function deduplicateSortedNumbers(nums: number[]): number[] {
  const sorted = [...nums].sort((a, b) => a - b);
  const out: number[] = [];
  for (const x of sorted) {
    const snapped = Math.abs(x - Math.round(x)) < 1e-10 ? Math.round(x) : x;
    if (out.length === 0 || Math.abs(out[out.length - 1] - snapped) > 1e-7) {
      out.push(snapped);
    }
  }
  return out;
}

// =============================================================================
// Row 36: functionDiscontinuities
// =============================================================================

/**
 * Find real (or interval-restricted) discontinuities, poles, jump points, and
 * real-domain boundary exclusions of a symbolic expression `expr` with respect
 * to `variable` (Mathematica `FunctionDiscontinuities`).
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default), `'complexes'`, or a closed interval `[a, b]`
 * @returns A {@link FunctionDiscontinuitiesResult} with isolated points and symbolic conditions
 */
export function functionDiscontinuities(
  expr: string,
  variable?: string,
  domain: AnalysisDomain = 'reals'
): FunctionDiscontinuitiesResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionDiscontinuities expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);
  const dom = validateDomain(domain);
  const points: number[] = [];
  const conditions = new Set<string>();

  const checkDenominator = (denNode: Expr): void => {
    if (!exprContainsSymbol(denNode, v)) {
      const val = evalExprReal(denNode);
      if (val === 0) conditions.add('division by zero');
      return;
    }
    const denStr = renderExpr(denNode);
    const polyZeros = findRealZerosIn(denStr, v, dom.lo, dom.hi);
    if (polyZeros !== null) {
      if (dom.kind === 'complexes') {
        const tree = parseTree(denStr);
        const coeffs = tree !== null ? polynomialCoefficients(tree, v) : null;
        if (coeffs !== null && coeffs.length > 1) {
          conditions.add(`${denStr} = 0`);
        }
      }
      for (const r of polyZeros) {
        points.push(r);
        conditions.add(`${v} = ${Number.isInteger(r) ? r : Number(r.toPrecision(10))}`);
      }
      return;
    }
    // Non-polynomial denominator: probe for zeros
    const probed = probeZerosOn(denNode, v, dom.lo, dom.hi);
    for (const r of probed) points.push(r);
    if (probed.length > 0 || dom.kind !== 'interval') {
      conditions.add(`${denStr} = 0`);
    }
  };

  function visit(node: Expr): void {
    switch (node.kind) {
      case 'num':
      case 'sym':
        return;
      case 'neg':
        visit(node.arg);
        return;
      case 'add':
        for (const t of node.terms) visit(t);
        return;
      case 'mul':
        for (const f of node.factors) visit(f);
        return;
      case 'div':
        visit(node.num);
        visit(node.den);
        checkDenominator(node.den);
        return;
      case 'pow': {
        visit(node.base);
        visit(node.exp);
        if (!exprContainsSymbol(node.base, v)) return;
        const expInt = extractInteger(node.exp);
        if (expInt !== null) {
          if (expInt < 0) checkDenominator(node.base);
          return;
        }
        const expRat = extractExactRat(node.exp);
        if (expRat !== null && expRat.num < 0n) {
          checkDenominator(node.base);
        }
        if (dom.kind !== 'complexes') {
          const { min } = probeRange(node.base, v, dom.lo, dom.hi);
          if (min < -1e-12 || (expRat !== null && expRat.num <= 0n && min <= 1e-12)) {
            conditions.add(`${renderExpr(node.base)} < 0`);
          }
        } else {
          conditions.add(`${renderExpr(node.base)} <= 0`);
        }
        return;
      }
      case 'call': {
        for (const a of node.args) visit(a);
        if (node.args.length !== 1 || !exprContainsSymbol(node.args[0], v)) return;
        const arg = node.args[0];
        const argStr = renderExpr(arg);

        switch (node.fn) {
          case 'tan':
          case 'sec': {
            if (dom.kind === 'interval') {
              const { min, max } = probeRange(arg, v, dom.lo, dom.hi);
              const kMin = Math.ceil(min / Math.PI - 0.5 - 1e-12);
              const kMax = Math.floor(max / Math.PI - 0.5 + 1e-12);
              if (kMin <= kMax) {
                conditions.add(`cos(${argStr}) = 0`);
                const zeros = probeZerosOn(
                  { kind: 'call', fn: 'cos', args: [arg] },
                  v,
                  dom.lo,
                  dom.hi
                );
                points.push(...zeros);
              }
            } else {
              conditions.add(`cos(${argStr}) = 0`);
            }
            break;
          }
          case 'cot':
          case 'csc': {
            if (dom.kind === 'interval') {
              const { min, max } = probeRange(arg, v, dom.lo, dom.hi);
              const kMin = Math.ceil(min / Math.PI - 1e-12);
              const kMax = Math.floor(max / Math.PI + 1e-12);
              if (kMin <= kMax) {
                conditions.add(`sin(${argStr}) = 0`);
                const zeros = probeZerosOn(
                  { kind: 'call', fn: 'sin', args: [arg] },
                  v,
                  dom.lo,
                  dom.hi
                );
                points.push(...zeros);
              }
            } else {
              conditions.add(`sin(${argStr}) = 0`);
            }
            break;
          }
          case 'coth':
          case 'csch':
            checkDenominator(arg);
            break;
          case 'log':
          case 'ln':
          case 'log2':
          case 'log10': {
            if (dom.kind === 'interval') {
              const { min } = probeRange(arg, v, dom.lo, dom.hi);
              if (min <= 1e-12) {
                conditions.add(`${argStr} <= 0`);
                const z = findRealZerosIn(argStr, v, dom.lo, dom.hi);
                if (z !== null) points.push(...z);
              }
            } else {
              const z = findRealZerosIn(argStr, v, dom.lo, dom.hi);
              if (z !== null) points.push(...z);
              // Check if argument is strictly positive on R (e.g. x^2 + 1)
              const { min } = probeRange(arg, v, -50, 50);
              if (dom.kind === 'complexes' || min <= 1e-12 || (z !== null && z.length > 0)) {
                conditions.add(`${argStr} <= 0`);
              }
            }
            break;
          }
          case 'sqrt': {
            if (dom.kind === 'interval') {
              const { min } = probeRange(arg, v, dom.lo, dom.hi);
              if (min < -1e-12) conditions.add(`${argStr} < 0`);
            } else {
              const { min } = probeRange(arg, v, -50, 50);
              if (dom.kind === 'complexes' || min < -1e-12) {
                conditions.add(`${argStr} < 0`);
              }
            }
            break;
          }
          case 'floor':
          case 'ceil':
          case 'round':
          case 'fix':
          case 'frac': {
            if (dom.kind === 'interval') {
              const { min, max } = probeRange(arg, v, dom.lo, dom.hi);
              const shift = node.fn === 'round' ? 0.5 : 0;
              const kMin = Math.ceil(min - shift + 1e-12);
              const kMax = Math.floor(max - shift - 1e-12);
              if (kMin <= kMax) {
                conditions.add(`${argStr} in Integers`);
                if (argStr === v) {
                  for (let k = kMin; k <= kMax && points.length < 50; k += 1) {
                    points.push(k + shift);
                  }
                }
              }
            } else {
              conditions.add(`${argStr} in Integers`);
            }
            break;
          }
          case 'sign': {
            const z =
              findRealZerosIn(argStr, v, dom.lo, dom.hi) ?? probeZerosOn(arg, v, dom.lo, dom.hi);
            for (const r of z) {
              points.push(r);
              conditions.add(`${v} = ${Number.isInteger(r) ? r : Number(r.toPrecision(10))}`);
            }
            break;
          }
          case 'asin':
          case 'acos': {
            const { min, max } = probeRange(arg, v, dom.lo, dom.hi);
            if (dom.kind === 'complexes' || min < -1 - 1e-12 || max > 1 + 1e-12) {
              conditions.add(`abs(${argStr}) > 1`);
            }
            break;
          }
          case 'atanh': {
            const { min, max } = probeRange(arg, v, dom.lo, dom.hi);
            if (dom.kind === 'complexes' || min <= -1 + 1e-12 || max >= 1 - 1e-12) {
              conditions.add(`abs(${argStr}) >= 1`);
            }
            break;
          }
          case 'acosh': {
            const { min } = probeRange(arg, v, dom.lo, dom.hi);
            if (dom.kind === 'complexes' || min < 1 - 1e-12) {
              conditions.add(`${argStr} < 1`);
            }
            break;
          }
          case 'gamma': {
            if (dom.kind === 'interval') {
              const { min } = probeRange(arg, v, dom.lo, dom.hi);
              if (min <= 1e-12) conditions.add(`${argStr} in NonPositiveIntegers`);
            } else {
              conditions.add(`${argStr} in NonPositiveIntegers`);
            }
            break;
          }
          default:
            break;
        }
      }
    }
  }

  visit(ast);
  const uniqPts = deduplicateSortedNumbers(points);
  const condList = [...conditions].sort();
  return {
    variable: v,
    points: uniqPts,
    conditions: condList,
    isEverywhereContinuous: uniqPts.length === 0 && condList.length === 0,
  };
}

// =============================================================================
// Row 34: functionContinuous
// =============================================================================

/**
 * Test whether `expr` is continuous with respect to `variable` over `domain`
 * (Mathematica `FunctionContinuous`).
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default), `'complexes'`, or a closed interval `[a, b]`
 * @returns `true` if continuous throughout `domain`, `false` otherwise
 */
export function functionContinuous(
  expr: string,
  variable?: string,
  domain: AnalysisDomain = 'reals'
): boolean {
  return functionDiscontinuities(expr, variable, domain).isEverywhereContinuous;
}

// =============================================================================
// Row 32: functionAnalytic
// =============================================================================

/**
 * Test whether `expr` is analytic (real-analytic on `reals` / `[a, b]`, or
 * holomorphic / entire on `complexes`) with respect to `variable`
 * (Mathematica `FunctionAnalytic`).
 *
 * Unlike {@link functionContinuous}, non-differentiable corners such as `abs(x)`
 * at `x = 0`, `sqrt(x)` at `x = 0`, and non-holomorphic complex functions
 * (`conj(z)`, `re(z)`, `im(z)`) are NOT analytic.
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default), `'complexes'`, or a closed interval `[a, b]`
 * @returns `true` if analytic throughout `domain`, `false` otherwise
 */
export function functionAnalytic(
  expr: string,
  variable?: string,
  domain: AnalysisDomain = 'reals'
): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionAnalytic expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);
  const dom = validateDomain(domain);

  if (!functionContinuous(expr, v, domain)) return false;

  const NON_HOLOMORPHIC = new Set([
    'abs',
    'conj',
    're',
    'im',
    'arg',
    'floor',
    'ceil',
    'round',
    'fix',
    'frac',
    'sign',
    'min',
    'max',
  ]);
  const ENTIRE = new Set(['exp', 'sin', 'cos', 'sinh', 'cosh']);

  let analytic = true;
  function check(node: Expr): void {
    if (!analytic) return;
    switch (node.kind) {
      case 'num':
      case 'sym':
        return;
      case 'neg':
        check(node.arg);
        return;
      case 'add':
        for (const t of node.terms) check(t);
        return;
      case 'mul':
        for (const f of node.factors) check(f);
        return;
      case 'div':
        check(node.num);
        check(node.den);
        if (dom.kind === 'complexes' && exprContainsSymbol(node.den, v)) {
          // Non-constant polynomial/elementary denominator has complex zeros (FTA)
          const tree = parseTree(renderExpr(node.den));
          const coeffs = tree !== null ? polynomialCoefficients(tree, v) : null;
          if (coeffs !== null && coeffs.length > 1) {
            analytic = false;
          }
        }
        return;
      case 'pow': {
        check(node.base);
        check(node.exp);
        if (!exprContainsSymbol(node.base, v)) return;
        const expInt = extractInteger(node.exp);
        if (expInt !== null && expInt >= 0) return;
        if (dom.kind === 'complexes') {
          analytic = false;
          return;
        }
        // Non-integer real power: non-analytic where base hits 0
        const z =
          findRealZerosIn(renderExpr(node.base), v, dom.lo, dom.hi) ??
          probeZerosOn(node.base, v, dom.lo, dom.hi);
        if (z.length > 0) analytic = false;
        return;
      }
      case 'call': {
        for (const a of node.args) check(a);
        if (node.args.length === 0 || !node.args.some((a) => exprContainsSymbol(a, v))) return;
        const arg = node.args[0];

        if (dom.kind === 'complexes') {
          if (!ENTIRE.has(node.fn)) {
            analytic = false;
          }
          return;
        }

        if (node.fn === 'abs') {
          // Real-analytic on interval iff arg never hits 0 on the interval
          const z =
            findRealZerosIn(renderExpr(arg), v, dom.lo, dom.hi) ??
            probeZerosOn(arg, v, dom.lo, dom.hi);
          if (z.length > 0) analytic = false;
          return;
        }
        if (node.fn === 'sqrt' || node.fn === 'cbrt') {
          const z =
            findRealZerosIn(renderExpr(arg), v, dom.lo, dom.hi) ??
            probeZerosOn(arg, v, dom.lo, dom.hi);
          if (z.length > 0) analytic = false;
          return;
        }
        if (NON_HOLOMORPHIC.has(node.fn)) {
          analytic = false;
          return;
        }
      }
    }
  }

  check(ast);
  return analytic;
}

// =============================================================================
// Row 37: functionMeromorphic
// =============================================================================

/**
 * Test whether `expr` is meromorphic on the complex plane (holomorphic
 * everywhere except possibly at isolated poles; no essential singularities,
 * branch cuts, or non-holomorphic conjugates) (Mathematica `FunctionMeromorphic`).
 *
 * Examples:
 * - `functionMeromorphic('1/x', 'x')` → `true`
 * - `functionMeromorphic('tan(x)', 'x')` → `true`
 * - `functionMeromorphic('gamma(x)', 'x')` → `true`
 * - `functionMeromorphic('exp(1/x)', 'x')` → `false` (essential singularity)
 * - `functionMeromorphic('log(x)', 'x')` → `false` (branch point)
 * - `functionMeromorphic('sqrt(x)', 'x')` → `false` (branch point)
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @returns `true` if meromorphic on C, `false` otherwise
 */
export function functionMeromorphic(expr: string, variable?: string): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionMeromorphic expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);

  const ENTIRE_FNS = new Set(['exp', 'sin', 'cos', 'sinh', 'cosh']);
  const MEROMORPHIC_OF_ENTIRE = new Set([
    'tan',
    'cot',
    'sec',
    'csc',
    'tanh',
    'coth',
    'sech',
    'csch',
  ]);

  function isEntire(node: Expr): boolean {
    if (!exprContainsSymbol(node, v)) return true;
    switch (node.kind) {
      case 'num':
      case 'sym':
        return true;
      case 'neg':
        return isEntire(node.arg);
      case 'add':
        return node.terms.every(isEntire);
      case 'mul':
        return node.factors.every(isEntire);
      case 'div':
        return (
          isEntire(node.num) && !exprContainsSymbol(node.den, v) && evalExprReal(node.den) !== 0
        );
      case 'pow': {
        const e = extractInteger(node.exp);
        if (e !== null && e >= 0) return isEntire(node.base);
        // Constant base ^ entire exponent: a^z = exp(z*log(a)) is entire!
        if (!exprContainsSymbol(node.base, v) && isEntire(node.exp)) return true;
        return false;
      }
      case 'call':
        return node.args.length === 1 && ENTIRE_FNS.has(node.fn) && isEntire(node.args[0]);
    }
  }

  function isLinearInV(node: Expr): boolean {
    const tree = parseTree(renderExpr(node));
    if (tree === null) return false;
    try {
      const coeffs = polynomialCoefficients(tree, v);
      return coeffs !== null && coeffs.length <= 2;
    } catch {
      return false;
    }
  }

  function isMero(node: Expr): boolean {
    if (!exprContainsSymbol(node, v)) return true;
    switch (node.kind) {
      case 'num':
      case 'sym':
        return true;
      case 'neg':
        return isMero(node.arg);
      case 'add':
        return node.terms.every(isMero);
      case 'mul':
        return node.factors.every(isMero);
      case 'div': {
        if (!isMero(node.num) || !isMero(node.den)) return false;
        // Reject identically zero denominator
        if (!exprContainsSymbol(node.den, v) && evalExprReal(node.den) === 0) return false;
        return true;
      }
      case 'pow': {
        const e = extractInteger(node.exp);
        if (e !== null) return isMero(node.base);
        // Constant base ^ entire exponent is entire (hence meromorphic);
        // constant base ^ pole produces an essential singularity!
        if (!exprContainsSymbol(node.base, v)) return isEntire(node.exp);
        return false;
      }
      case 'call': {
        if (node.args.length !== 1) return false;
        const arg = node.args[0];
        if (ENTIRE_FNS.has(node.fn) || MEROMORPHIC_OF_ENTIRE.has(node.fn)) {
          // f(g(z)) where f has an essential singularity at infinity is meromorphic iff g is entire
          return isEntire(arg);
        }
        if (node.fn === 'gamma') {
          // Gamma(linear) is meromorphic; Gamma(g) for non-linear entire g has accumulation of poles unless polynomial? Actually Gamma(entire) is meromorphic on C!
          return isLinearInV(arg) || isEntire(arg);
        }
        return false;
      }
    }
  }

  return isMero(ast);
}

// =============================================================================
// Row 35: functionConvexity
// =============================================================================

/**
 * Determine the convexity of a real-valued expression `expr` with respect to
 * `variable` over `domain` (Mathematica `FunctionConvexity`).
 *
 * Returns:
 * - `1`: convex (and not concave), e.g. `x^2`, `exp(x)`, `abs(x)`, `cosh(x)`
 * - `-1`: concave (and not convex), e.g. `-x^2`, `log(x)` on `[1, 10]`, `sqrt(x)` on `[0, 10]`
 * - `0`: affine (both convex and concave, `f'' ≡ 0`), e.g. `2*x + 3`, `5`
 * - `null`: neither convex nor concave on `domain`, e.g. `x^3` on `reals`, `sin(x)` on `reals`
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default) or closed interval `[a, b]`
 * @returns `1 | -1 | 0 | null`
 */
export function functionConvexity(
  expr: string,
  variable?: string,
  domain: 'reals' | readonly [number, number] = 'reals'
): FunctionConvexityResult {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionConvexity expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);
  const dom = validateDomain(domain);
  if (dom.kind === 'complexes') {
    throw new TypeError('functionConvexity is defined only over real domains');
  }

  // Must be continuous on the interior of the domain
  if (!functionContinuous(expr, v, domain)) return null;

  // Special non-smooth convex/concave cases: c*abs(a*x + b)
  if (ast.kind === 'call' && ast.fn === 'abs' && ast.args.length === 1) {
    const innerTree = parseTree(renderExpr(ast.args[0]));
    const coeffs = innerTree !== null ? polynomialCoefficients(innerTree, v) : null;
    if (coeffs !== null && coeffs.length <= 2) {
      return coeffs.length === 2 && coeffs[1] !== 0 ? 1 : 0;
    }
  }
  if (
    ast.kind === 'neg' &&
    ast.arg.kind === 'call' &&
    ast.arg.fn === 'abs' &&
    ast.arg.args.length === 1
  ) {
    const innerTree = parseTree(renderExpr(ast.arg.args[0]));
    const coeffs = innerTree !== null ? polynomialCoefficients(innerTree, v) : null;
    if (coeffs !== null && coeffs.length <= 2) {
      return coeffs.length === 2 && coeffs[1] !== 0 ? -1 : 0;
    }
  }

  // Exact polynomial path using polynomialCoefficients of f and f''
  const tree = parseTree(expr);
  if (tree !== null) {
    try {
      const coeffs = polynomialCoefficients(tree, v);
      if (coeffs !== null) {
        let deg = coeffs.length - 1;
        while (deg > 0 && Math.abs(coeffs[deg]) < 1e-13) deg -= 1;
        if (deg <= 1) return 0; // constant or linear -> affine
        // f''(x) = sum_{k=2..deg} k*(k-1)*c_k*x^(k-2)
        const d2: number[] = [];
        for (let k = 2; k <= deg; k += 1) {
          d2.push(k * (k - 1) * coeffs[k]);
        }
        const roots = realRoots(d2).filter((r) => r > dom.lo + 1e-10 && r < dom.hi - 1e-10);
        // Check sign of d2 between roots (if d2 changes sign at any odd-multiplicity root -> neither)
        const testPts: number[] = [];
        const loTest = Number.isFinite(dom.lo) ? dom.lo : (roots[0] ?? 0) - 5;
        const hiTest = Number.isFinite(dom.hi) ? dom.hi : (roots[roots.length - 1] ?? 0) + 5;
        const knots = [loTest, ...roots, hiTest];
        for (let i = 0; i < knots.length - 1; i += 1) {
          testPts.push(0.5 * (knots[i] + knots[i + 1]));
        }
        const evalPoly = (p: number[], x: number): number => {
          let acc = 0;
          for (let i = p.length - 1; i >= 0; i -= 1) acc = acc * x + p[i];
          return acc;
        };
        let hasPos = false;
        let hasNeg = false;
        for (const pt of testPts) {
          const val = evalPoly(d2, pt);
          if (val > 1e-12) hasPos = true;
          else if (val < -1e-12) hasNeg = true;
        }
        if (hasPos && !hasNeg) return 1;
        if (hasNeg && !hasPos) return -1;
        if (!hasPos && !hasNeg) return 0;
        return null;
      }
    } catch {
      // Fall through to symbolic derivative + numerical curvature check
    }
  }

  // General smooth expression: compute symbolic 2nd derivative and check sign on domain
  let d2Ast: Expr | null = null;
  try {
    const d1Str = _casDerivativeOne(expr, v);
    const d2Str = _casDerivativeOne(d1Str, v);
    if (!d2Str.includes(`d/d${v}(`)) {
      d2Ast = parseExpr(d2Str);
    }
  } catch {
    d2Ast = null;
  }

  const evalSecondDeriv = (x: number): number => {
    if (d2Ast !== null) {
      const val = evalExprReal(d2Ast, { [v]: x });
      if (Number.isFinite(val)) return val;
    }
    const h = 1e-4 * Math.max(1, Math.abs(x));
    const fm = evalExprReal(ast, { [v]: x - h });
    const f0 = evalExprReal(ast, { [v]: x });
    const fp = evalExprReal(ast, { [v]: x + h });
    return (fp - 2 * f0 + fm) / (h * h);
  };

  // Multi-scale sample points on ℝ or dense interior samples on [a, b]
  const samples: number[] = [];
  if (dom.kind === 'interval') {
    const span = dom.hi - dom.lo;
    if (span === 0) return 0;
    const N = 128;
    for (let i = 1; i < N; i += 1) {
      samples.push(dom.lo + (span * i) / N);
    }
  } else {
    for (const scale of [1, 5, 25]) {
      for (let i = -20; i <= 20; i += 1) {
        samples.push((i / 20) * scale);
      }
    }
  }

  let hasPos = false;
  let hasNeg = false;
  for (const x of samples) {
    const d2v = evalSecondDeriv(x);
    if (!Number.isFinite(d2v)) continue;
    if (d2v > 1e-8) hasPos = true;
    else if (d2v < -1e-8) hasNeg = true;
    if (hasPos && hasNeg) return null;
  }
  if (hasPos && !hasNeg) return 1;
  if (hasNeg && !hasPos) return -1;
  return 0;
}

// =============================================================================
// Rows 38 & 33: functionSurjective / functionBijective
// =============================================================================

/**
 * Test whether `expr` is surjective (onto `codomain`, default `'reals'`) as a
 * real function on `domain` (default `'reals'`) (Mathematica `FunctionSurjective`).
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default) or closed/open interval `[a, b]`
 * @param codomain - Target codomain: `'reals'` (default), `'positiveReals'`, `'nonNegativeReals'`, or `[yMin, yMax]`
 * @returns `true` if surjective onto `codomain`, `false` otherwise
 */
export function functionSurjective(
  expr: string,
  variable?: string,
  domain: 'reals' | readonly [number, number] = 'reals',
  codomain: 'reals' | 'positiveReals' | 'nonNegativeReals' | readonly [number, number] = 'reals'
): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionSurjective expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);
  const dom = validateDomain(domain);
  if (dom.kind === 'complexes') {
    throw new TypeError('functionSurjective supports real domains');
  }

  // Exact polynomial case over R -> R: surjective iff degree is odd!
  const tree = parseTree(expr);
  if (tree !== null && dom.kind === 'reals' && codomain === 'reals') {
    try {
      const coeffs = polynomialCoefficients(tree, v);
      if (coeffs !== null) {
        let deg = coeffs.length - 1;
        while (deg > 0 && Math.abs(coeffs[deg]) < 1e-13) deg -= 1;
        return deg % 2 === 1;
      }
    } catch {
      // Fall through
    }
  }

  // Exact known elementary shapes on standard domains
  if (
    ast.kind === 'call' &&
    ast.args.length === 1 &&
    ast.args[0].kind === 'sym' &&
    ast.args[0].name === v
  ) {
    if (dom.kind === 'reals') {
      switch (ast.fn) {
        case 'sinh':
        case 'asinh':
        case 'cbrt':
        case 'tan':
        case 'cot':
          return codomain === 'reals';
        case 'exp':
          return codomain === 'positiveReals';
        case 'abs':
          return codomain === 'nonNegativeReals';
        case 'sin':
        case 'cos':
          return Array.isArray(codomain) && codomain[0] >= -1 && codomain[1] <= 1;
        case 'cosh':
          return Array.isArray(codomain) && codomain[0] >= 1;
        case 'tanh':
          return Array.isArray(codomain) && codomain[0] > -1 && codomain[1] < 1;
        case 'atan':
          return Array.isArray(codomain) && codomain[0] > -Math.PI / 2 && codomain[1] < Math.PI / 2;
        case 'log':
        case 'ln':
          // Over reals, log(x) has domain (0, inf) and image R!
          return codomain === 'reals';
        case 'sqrt':
          return codomain === 'nonNegativeReals';
        default:
          break;
      }
    }
    if (dom.kind === 'interval') {
      if ((ast.fn === 'log' || ast.fn === 'ln') && dom.lo === 0 && dom.hi === Infinity) {
        return codomain === 'reals';
      }
      if (
        ast.fn === 'tan' &&
        Math.abs(dom.lo + Math.PI / 2) < 1e-9 &&
        Math.abs(dom.hi - Math.PI / 2) < 1e-9
      ) {
        return codomain === 'reals';
      }
    }
  }

  // Exact 1/x check (misses 0!)
  if (
    ast.kind === 'div' &&
    !exprContainsSymbol(ast.num, v) &&
    ast.den.kind === 'sym' &&
    ast.den.name === v
  ) {
    if (codomain === 'reals') return false;
  }

  // General real range check
  const samplePoints: number[] = [];
  if (dom.kind === 'interval') {
    const a = Number.isFinite(dom.lo) ? dom.lo : -50;
    const b = Number.isFinite(dom.hi) ? dom.hi : 50;
    const N = 256;
    for (let i = 0; i <= N; i += 1) {
      samplePoints.push(a + ((b - a) * i) / N);
    }
  } else {
    for (const s of [0.1, 1, 10, 100, 1000]) {
      for (let k = -10; k <= 10; k += 1) {
        samplePoints.push((k / 10) * s);
      }
    }
  }

  let minY = Infinity;
  let maxY = -Infinity;
  for (const x of samplePoints) {
    const y = evalExprReal(ast, { [v]: x });
    if (Number.isFinite(y)) {
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }

  if (Array.isArray(codomain)) {
    return minY <= codomain[0] + 1e-6 && maxY >= codomain[1] - 1e-6;
  }
  if (codomain === 'positiveReals') {
    return minY > 0 && minY < 1e-2 && maxY > 1e2 && functionContinuous(expr, v, domain);
  }
  if (codomain === 'nonNegativeReals') {
    return minY >= -1e-9 && minY <= 1e-6 && maxY > 1e2 && functionContinuous(expr, v, domain);
  }
  // codomain === 'reals': must be continuous (or have continuous unbounded branches covering R) and attain arbitrarily large +/- values
  return minY < -1e2 && maxY > 1e2 && functionContinuous(expr, v, domain);
}

/**
 * Test whether `expr` is bijective (both injective and surjective onto
 * `codomain`) on `domain` (Mathematica `FunctionBijective`).
 *
 * @param expr - Symbolic expression string
 * @param variable - Independent variable (inferred when omitted)
 * @param domain - `'reals'` (default) or interval `[a, b]`
 * @param codomain - Target codomain (default `'reals'`)
 * @returns `true` if bijective, `false` otherwise
 */
export function functionBijective(
  expr: string,
  variable?: string,
  domain: 'reals' | readonly [number, number] = 'reals',
  codomain: 'reals' | 'positiveReals' | 'nonNegativeReals' | readonly [number, number] = 'reals'
): boolean {
  if (typeof expr !== 'string') {
    throw new TypeError(`functionBijective expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const v = resolveVar(ast, variable);
  const dom = validateDomain(domain);
  if (dom.kind === 'complexes') {
    throw new TypeError('functionBijective supports real domains');
  }

  // Must first be surjective
  if (!functionSurjective(expr, v, domain, codomain)) return false;

  // Periodic functions on R (e.g. tan(x), cot(x)) are NOT injective on R!
  if (
    dom.kind === 'reals' &&
    ast.kind === 'call' &&
    (ast.fn === 'tan' || ast.fn === 'cot' || ast.fn === 'sin' || ast.fn === 'cos')
  ) {
    return false;
  }

  // Exact polynomial injectivity on R: f is strictly monotonic iff deg is odd and f' never changes sign!
  const tree = parseTree(expr);
  if (tree !== null) {
    try {
      const coeffs = polynomialCoefficients(tree, v);
      if (coeffs !== null) {
        let deg = coeffs.length - 1;
        while (deg > 0 && Math.abs(coeffs[deg]) < 1e-13) deg -= 1;
        if (deg === 0) return false;
        if (deg === 1) return true;
        // f'(x) = sum_{k=1..deg} k*c_k*x^(k-1)
        const d1: number[] = [];
        for (let k = 1; k <= deg; k += 1) d1.push(k * coeffs[k]);
        const roots = realRoots(d1).filter((r) => r > dom.lo + 1e-10 && r < dom.hi - 1e-10);
        const evalPoly = (p: number[], x: number): number => {
          let acc = 0;
          for (let i = p.length - 1; i >= 0; i -= 1) acc = acc * x + p[i];
          return acc;
        };
        const loTest = Number.isFinite(dom.lo) ? dom.lo : (roots[0] ?? 0) - 5;
        const hiTest = Number.isFinite(dom.hi) ? dom.hi : (roots[roots.length - 1] ?? 0) + 5;
        const knots = [loTest, ...roots, hiTest];
        let hasPos = false;
        let hasNeg = false;
        for (let i = 0; i < knots.length - 1; i += 1) {
          const val = evalPoly(d1, 0.5 * (knots[i] + knots[i + 1]));
          if (val > 1e-12) hasPos = true;
          else if (val < -1e-12) hasNeg = true;
        }
        return !(hasPos && hasNeg);
      }
    } catch {
      // Fall through
    }
  }

  // Known strictly monotonic elementary functions on standard domains
  if (
    ast.kind === 'call' &&
    ast.args.length === 1 &&
    ast.args[0].kind === 'sym' &&
    ast.args[0].name === v
  ) {
    if (ast.fn === 'exp' || ast.fn === 'sinh' || ast.fn === 'asinh' || ast.fn === 'cbrt')
      return true;
    if ((ast.fn === 'log' || ast.fn === 'ln') && (dom.kind === 'reals' || dom.lo >= 0)) return true;
    if (ast.fn === 'tan' && dom.kind === 'interval' && dom.hi - dom.lo <= Math.PI + 1e-9)
      return true;
  }

  // General injectivity check via strict monotonicity of f' on sampled domain
  const a = dom.kind === 'interval' && Number.isFinite(dom.lo) ? dom.lo : -10;
  const b = dom.kind === 'interval' && Number.isFinite(dom.hi) ? dom.hi : 10;
  const N = 200;
  let prevY = evalExprReal(ast, { [v]: a + (b - a) / (N + 1) });
  let inc = 0;
  let dec = 0;
  for (let i = 2; i < N; i += 1) {
    const x = a + ((b - a) * i) / (N + 1);
    const y = evalExprReal(ast, { [v]: x });
    if (Number.isFinite(prevY) && Number.isFinite(y)) {
      if (y - prevY > 1e-10) inc += 1;
      else if (y - prevY < -1e-10) dec += 1;
    }
    prevY = y;
  }
  return (inc > 0 && dec === 0) || (dec > 0 && inc === 0);
}
