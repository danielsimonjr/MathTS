// Real polynomial and rational CAS engines for casExpand and casFactor.
import {
  expand as algebraExpand,
  factor as algebraFactor,
} from '../../../../functions/src/typed/algebra.js';
import { _casDerivativeOne } from './helpers.js';
import {
  type CasSimplifyOptions,
  simplifyExprAst,
} from '../../../../functions/src/typed/algebra/symbolic-simplify.js';
import { operatorName, parseTree } from './syntax-tree.js';
import { _evalNumeric, type ParsedNode as MathNode } from './helpers.js';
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
 * Self-contained simplify kernel.
 *
 * Applies algebraic, rational-GCD, trigonometric, exponential/logarithmic,
 * exact-rational, and assumption-aware simplification rules over the AST.
 *
 * @internal
 */
function _casSimplifyOne(expr: string, options?: CasSimplifyOptions): string {
  const original = expr.trim();
  if (original.length === 0) return original;
  const text = simplifyExprAst(original, options);
  // Keep pure integer/decimal arithmetic evaluation for expressions without rational fractions
  if (/^[\d\s+\-*().^]+$/.test(text)) return _evalNumeric(text) ?? text;

  // Keep constants before non-polynomial terms, but only move a complete
  // operand of the outermost addition. Never split a nested sum.
  if (
    !text.includes('(') ||
    options?.complexityFunction !== undefined ||
    options?.excludedForms !== undefined
  ) {
    return text || '0';
  }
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
 * Applies exact rational arithmetic, polynomial GCD cancellation (univariate
 * and multivariate), trigonometric/hyperbolic identities, exp/log inverses,
 * and assumption-aware simplification over the parsed AST.
 *
 * @param expr - Expression string or parsed MathNode
 * @param options - Optional CAS simplification options (`assumptions`, `complexityFunction`, `excludedForms`, `transformationFunctions`, `timeConstraint`)
 * @returns Simplified expression string
 *
 * @example
 * casSimplify('x + x')               // => '2*x'
 * casSimplify('(x^2 - 1)/(x - 1)')   // => 'x + 1'
 * casSimplify('sin(x)^2 + cos(x)^2') // => '1'
 */
export function casSimplify(expr: string | MathNode, options?: CasSimplifyOptions): string;
/**
 * Simplify an array of expressions (batch overload).
 *
 * Arrays are processed synchronously in-process.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @param options - Optional CAS simplification options
 * @returns Promise resolving to an array of simplified expression strings
 *
 * @example
 * await casSimplify(['x + x', '2 * 3']) // => ['2*x', '6']
 */
export function casSimplify(
  exprs: Array<string | MathNode>,
  options?: CasSimplifyOptions
): Promise<string[]>;
/**
 * Implementation of the `casSimplify` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casSimplify(
  input: string | MathNode | Array<string | MathNode>,
  options?: CasSimplifyOptions
): string | Promise<string[]> {
  if (!Array.isArray(input)) {
    // Single expression — synchronous path
    return _casSimplifyOne(_nodeToStr(input), options);
  }

  const strs = input.map(_nodeToStr);
  return Promise.resolve(strs.map((s) => _casSimplifyOne(s, options)));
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
