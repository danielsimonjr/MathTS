// Real polynomial and rational CAS engines for casExpand and casFactor.
import { expand as algebraExpand, factor as algebraFactor } from '../../typed/algebra.js';
import { _casDerivativeOne } from './helpers.js';
import { simplifyPolynomialText } from '../../typed/polynomial/canonical-form.js';
import { hasAssumption } from './assumptions.js';
import { operatorName, parseTree } from './syntax-tree.js';
import { _evalNumeric, assumptions, type ParsedNode as MathNode } from './helpers.js';
import { Factor, type FactorOptions } from '../symbolic-polynomial/poly-factor-ext.js';

// =============================================================================
// BATCH CAS — Slice 5.14
// =============================================================================

/**
 * CAS batch size threshold (deprecated).
 * Formerly used to trigger worker pool fan-out. Kept for API compatibility.
 *
 * @deprecated No longer read by any code path; scheduled for removal in the next major version.
 */
export const CAS_BATCH_THRESHOLD = 16;

/**
 * Apply variable assumptions registered via `assume(...)` to simplify radical,
 * absolute-value, sign, conjugate, exponential/log, and integer-multiple trig
 * subexpressions. Runs only when at least one assumption is active so the
 * zero-assumption fast path stays untouched.
 */
function applyAssumptionRewrites(expr: string): string {
  if (assumptions.size === 0) return expr;
  let cur = expr;
  for (let pass = 0; pass < 4; pass++) {
    const prev = cur;
    // sqrt(x^2) and sqrt(x^(2k))
    cur = cur.replace(
      /sqrt\(\s*([A-Za-z_]\w*)\s*\^\s*(\d+)\s*\)/g,
      (m, v: string, pStr: string) => {
        const p = Number(pStr);
        if (p % 2 !== 0 || p < 2) return m;
        const half = p / 2;
        const powText = half === 1 ? v : `${v}^${half}`;
        if (hasAssumption(v, 'positive') || hasAssumption(v, 'nonnegative')) return powText;
        if (hasAssumption(v, 'negative')) return half % 2 === 1 ? `(-${powText})` : powText;
        if (hasAssumption(v, 'real')) return half % 2 === 0 ? powText : `abs(${powText})`;
        return m;
      }
    );
    // abs(x^2k) -> x^(2k) for real x; abs(x) -> x or -x
    cur = cur.replace(/abs\(\s*([A-Za-z_]\w*)\s*\^\s*(\d+)\s*\)/g, (m, v: string, pStr: string) => {
      const p = Number(pStr);
      if (p % 2 === 0 && hasAssumption(v, 'real')) return `${v}^${p}`;
      if (hasAssumption(v, 'positive') || hasAssumption(v, 'nonnegative')) return `${v}^${p}`;
      if (hasAssumption(v, 'negative')) return p % 2 === 1 ? `(-${v}^${p})` : `${v}^${p}`;
      return m;
    });
    cur = cur.replace(/abs\(\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) => {
      if (hasAssumption(v, 'positive') || hasAssumption(v, 'nonnegative')) return v;
      if (hasAssumption(v, 'negative')) return `(-${v})`;
      return m;
    });
    // sign(x) -> 1 or -1
    cur = cur.replace(/sign\(\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) => {
      if (hasAssumption(v, 'positive')) return '1';
      if (hasAssumption(v, 'negative')) return '(-1)';
      return m;
    });
    // conj(x) -> x, re(x) -> x, im(x) -> 0 for real x
    cur = cur.replace(/conj\(\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'real') ? v : m
    );
    cur = cur.replace(/re\(\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'real') ? v : m
    );
    cur = cur.replace(/im\(\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'real') ? '0' : m
    );
    // log(exp(x)) -> x for real x; exp(log(x)) -> x for positive x
    cur = cur.replace(/(?:log|ln)\(\s*exp\(\s*([A-Za-z_]\w*)\s*\)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'real') ? v : m
    );
    cur = cur.replace(/exp\(\s*(?:log|ln)\(\s*([A-Za-z_]\w*)\s*\)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'positive') ? v : m
    );
    // sin(n*pi) -> 0, cos(n*pi) -> (-1)^n (or 1/-1 for even/odd), (-1)^(2*n) -> 1
    cur = cur.replace(
      /sin\(\s*(?:([A-Za-z_]\w*)\s*\*\s*pi|pi\s*\*\s*([A-Za-z_]\w*))\s*\)/g,
      (m, v1: string | undefined, v2: string | undefined) => {
        const v = v1 ?? v2 ?? '';
        return hasAssumption(v, 'integer') ? '0' : m;
      }
    );
    cur = cur.replace(
      /cos\(\s*(?:([A-Za-z_]\w*)\s*\*\s*pi|pi\s*\*\s*([A-Za-z_]\w*))\s*\)/g,
      (m, v1: string | undefined, v2: string | undefined) => {
        const v = v1 ?? v2 ?? '';
        if (hasAssumption(v, 'even')) return '1';
        if (hasAssumption(v, 'odd')) return '(-1)';
        return hasAssumption(v, 'integer') ? `(-1)^${v}` : m;
      }
    );
    cur = cur.replace(/\(\s*-1\s*\)\s*\^\s*\(\s*2\s*\*\s*([A-Za-z_]\w*)\s*\)/g, (m, v: string) =>
      hasAssumption(v, 'integer') ? '1' : m
    );
    if (cur === prev) break;
  }
  // Unwrap trivial outer parentheses around a signed/simple result like '(-x)' -> '-x'
  const unwrapped = cur.match(/^\(\s*(-?[A-Za-z0-9_^]+)\s*\)$/);
  if (unwrapped) cur = unwrapped[1];
  return cur;
}

/**
 * Self-contained simplify kernel.
 *
 * Applies algebraic identity rules and active variable assumptions (`assume`)
 * to a single expression string:
 * - Remove multiplication by 1
 * - Remove addition/subtraction of 0
 * - Collapse x^0 → 1, x^1 → x
 * - Evaluate pure-numeric sub-expressions
 * - Combine like-terms for simple polynomial patterns (2*x + x → 3*x)
 * - Apply assumption-backed rewrites (`sqrt(x^2) → x` when `x` is positive)
 *
 * @internal
 */
function _casSimplifyOne(expr: string): string {
  const original = applyAssumptionRewrites(expr.trim());
  const text = applyAssumptionRewrites(simplifyPolynomialText(original) ?? original);
  if (/^[\d\s+\-*/().^]+$/.test(text)) return _evalNumeric(text) ?? text;

  // Keep constants before non-polynomial terms, but only move a complete
  // operand of the outermost addition. Never split a nested sum.
  if (!text.includes('(')) return text || '0';
  const tree = parseTree(text);
  if (tree && operatorName(tree) === 'add' && tree.args?.[1]?.type === 'ConstantNode') {
    const right = tree.args[1];
    if (typeof right.value === 'number') {
      const operand = text.replace(/\s*\+\s*[\d.]+(?:[eE][+-]?\d+)?$/, '');
      if (operand !== text) return right.value === 0 ? operand : right.value + ' + ' + operand;
    }
  }
  return text;
}

// ---------------------------------------------------------------------------
// Normalise input: string | MathNode → string
// ---------------------------------------------------------------------------

/** Convert a MathNode (or string) to its canonical string form. */
function _nodeToStr(expr: string | MathNode): string {
  return typeof expr === 'string' ? expr : expr.toString();
}

// ---------------------------------------------------------------------------
// Batch processing helpers
//
// Arrays of expressions are processed in-process. Worker fan-out via string
// serialization and eval() was removed for security reasons.
// ---------------------------------------------------------------------------

/**
 * Simplify a single expression (CAS batch-capable variant).
 *
 * Named `casSimplify` to avoid ambiguity with the factory-generated
 * `simplify` from the mathjs compatibility layer.  Both perform algebraic
 * simplification; this one uses string-level pattern matching and supports
 * a batch-array overload for array inputs.
 *
 * @param expr - Expression string or parsed MathNode
 * @returns Simplified expression string
 *
 * @example
 * casSimplify('x + x')   // => '2*x'
 * casSimplify('1*y')     // => 'y'
 * casSimplify('2 * 3')   // => '6'
 */
export function casSimplify(expr: string | MathNode): string;
/**
 * Simplify an array of expressions (batch overload).
 *
 * Arrays are processed synchronously in-process.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @returns Promise resolving to an array of simplified expression strings
 *
 * @example
 * await casSimplify(['x + x', '2 * 3']) // => ['2*x', '6']
 */
export function casSimplify(exprs: Array<string | MathNode>): Promise<string[]>;
/**
 * Implementation of the `casSimplify` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casSimplify(
  input: string | MathNode | Array<string | MathNode>
): string | Promise<string[]> {
  if (!Array.isArray(input)) {
    // Single expression — synchronous path
    return _casSimplifyOne(_nodeToStr(input));
  }

  const strs = input.map(_nodeToStr);
  return Promise.resolve(strs.map(_casSimplifyOne));
}

/**
 * Compute the symbolic derivative of a single expression (CAS batch-capable variant).
 *
 * Named `casDerivative` to avoid ambiguity with the factory-generated
 * `derivative` from the mathjs compatibility layer.
 *
 * Uses power rule, trig (sin/cos), exp, and ln patterns.  Unrecognised terms
 * are left as `d/d<variable>(<term>)` placeholders.
 *
 * @param expr - Expression string or parsed MathNode
 * @param variable - Variable to differentiate with respect to
 * @returns Derivative expression string
 *
 * @example
 * casDerivative('x^2', 'x')   // => '2*x^1'
 * casDerivative('sin(x)', 'x') // => 'cos(x)'
 * casDerivative('exp(x)', 'x') // => 'exp(x)'
 */
export function casDerivative(expr: string | MathNode, variable: string): string;
/**
 * Compute the symbolic derivative of an array of expressions (batch overload).
 *
 * Arrays are processed synchronously in-process.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @param variable - Variable to differentiate with respect to
 * @returns Promise resolving to an array of derivative expression strings
 *
 * @example
 * await casDerivative(['x^2', 'sin(x)', 'exp(x)'], 'x')
 * // => ['2*x^1', 'cos(x)', 'exp(x)']
 */
export function casDerivative(exprs: Array<string | MathNode>, variable: string): Promise<string[]>;
/**
 * Implementation of the `casDerivative` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casDerivative(
  input: string | MathNode | Array<string | MathNode>,
  variable: string
): string | Promise<string[]> {
  if (!Array.isArray(input)) {
    return _casDerivativeOne(_nodeToStr(input), variable);
  }

  const strs = input.map(_nodeToStr);
  return Promise.resolve(strs.map((s) => _casDerivativeOne(s, variable)));
}

/**
 * Expand an expression, distributing products over sums and collecting like
 * terms (CAS batch-capable variant).
 *
 * Delegates to the real polynomial engine {@link algebraExpand} (`expand` from
 * `typed/algebra/expressions.ts`): polynomials in one OR MORE variables are expanded EXACTLY
 * (`'(x+1)^2'` → `'x^2 + 2*x + 1'`, `'(x+y)^2'` → `'x^2 + 2*x*y + y^2'`).
 * Non-polynomial pieces fall back to that engine's regex distributor.
 *
 * (Formerly a crude string stub that emitted uncollected products like
 * `'x*x + x*1 + 1*x + 1*1'`; now wired to the maintained engine.)
 *
 * @param expr - Expression string or parsed MathNode
 * @returns Expanded expression string
 *
 * @example
 * casExpand('(x+1)^2')     // => 'x^2 + 2*x + 1'
 * casExpand('(x+y)*(x-y)') // => 'x^2 - y^2'
 */
export function casExpand(expr: string | MathNode): string;
/**
 * Expand an array of expressions (batch overload).
 *
 * Each element is expanded via the real engine {@link algebraExpand}. Kept
 * async (resolves to `string[]`) for API compatibility; because the engine
 * relies on the polynomial parser it runs in-process rather than fanning out
 * to workers (a worker cannot import it), so batch results are always
 * identical to the per-element single-expression call.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @returns Promise resolving to an array of expanded expression strings
 *
 * @example
 * await casExpand(['(x+1)^2', '(a+b)^3'])
 */
export function casExpand(exprs: Array<string | MathNode>): Promise<string[]>;
/**
 * Implementation of the `casExpand` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casExpand(
  input: string | MathNode | Array<string | MathNode>
): string | Promise<string[]> {
  if (!Array.isArray(input)) {
    return algebraExpand(_nodeToStr(input));
  }
  return Promise.resolve(input.map((e) => algebraExpand(_nodeToStr(e))));
}

/**
 * Factor an expression (CAS batch-capable variant).
 *
 * Delegates to the real factoring engine {@link algebraFactor} (`factor` from
 * `typed/algebra/polynomial-cas.ts`): univariate polynomials are factored over ℚ via the
 * rational-root theorem (`'x^2 - 1'` → `'(x - 1)*(x + 1)'`), multivariate
 * polynomials get integer-content / common-monomial / difference-of-squares
 * extraction (`'x^2*y + x*y^2'` → `'x*y*(x + y)'`), and anything else falls
 * back to integer-GCD extraction (`'2*x + 4*y'` → `'2*(x + 2*y)'`).
 *
 * (Formerly a crude integer-GCD-only stub; now wired to the maintained engine.)
 *
 * @param expr - Expression string or parsed MathNode
 * @returns Factored expression string
 *
 * @example
 * casFactor('2*x + 4*y')  // => '2*(x + 2*y)'
 * casFactor('x^2 - 1')    // => '(x - 1)*(x + 1)'
 */
export function casFactor(expr: string | MathNode, options?: FactorOptions): string;
/**
 * Factor an array of expressions (batch overload).
 *
 * Each element is factored via the real engine {@link algebraFactor} (or
 * {@link Factor} when extended options are supplied). Kept async (resolves to
 * `string[]`) for API compatibility; runs in-process (the engine cannot be
 * serialised to a worker), so batch results are always identical to the
 * per-element single-expression call.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @param options - Optional extended factorization options (`modulus`, `gaussianIntegers`, `extension`)
 * @returns Promise resolving to an array of factored expression strings
 *
 * @example
 * await casFactor(['2*x + 4*y', '3*a + 6*b'])
 */
export function casFactor(
  exprs: Array<string | MathNode>,
  options?: FactorOptions
): Promise<string[]>;
/**
 * Implementation of the `casFactor` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casFactor(
  input: string | MathNode | Array<string | MathNode>,
  options?: FactorOptions
): string | Promise<string[]> {
  const hasExtended =
    options !== undefined &&
    (options.modulus !== undefined ||
      options.gaussianIntegers === true ||
      options.extension !== undefined);
  if (!Array.isArray(input)) {
    const s = _nodeToStr(input);
    return hasExtended ? Factor(s, options) : algebraFactor(s);
  }
  return Promise.resolve(
    input.map((e) => {
      const s = _nodeToStr(e);
      return hasExtended ? Factor(s, options) : algebraFactor(s);
    })
  );
}
