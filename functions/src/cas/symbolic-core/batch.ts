// Real polynomial and rational CAS engines for casExpand and casFactor.
import { expand as algebraExpand, factor as algebraFactor } from '../../typed/algebra.js';
import { derivative as factoryDerivative } from '../../factories/index.js';
import { tryPolynomialCanonicalForm } from '../../typed/polynomial/canonical-form.js';
import { _evalNumeric, type ParsedNode as MathNode } from './helpers.js';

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
 * Applies algebraic identity rules to a single expression string:
 * - Remove multiplication by 1
 * - Remove addition/subtraction of 0
 * - Collapse x^0 → 1, x^1 → x
 * - Evaluate pure-numeric sub-expressions
 * - Combine like-terms for simple polynomial patterns (2*x + x → 3*x)
 *
 * @internal
 */
function _casSimplifyOne(expr: string): string {
  let r = expr.trim();

  // x^0 → 1, x^1 → x  (must precede coefficient stripping)
  r = r.replace(/\b(\w+)\^0\b/g, '1');
  r = r.replace(/\b(\w+)\^1\b/g, '$1');

  // Remove multiplication by 1
  r = r.replace(/\b1\s*\*\s*/g, '');
  r = r.replace(/\s*\*\s*1\b/g, '');

  // Remove addition of 0
  r = r.replace(/\b0\s*\+\s*/g, '');
  r = r.replace(/\s*\+\s*0\b/g, '');

  // 0*anything → 0
  r = r.replace(/\b0\s*\*\s*[^+-]*/g, '0');

  // Evaluate pure-numeric expressions (digits, operators, parens)
  const numericPattern = /^[\d\s+\-*/().^]+$/;
  if (numericPattern.test(r)) {
    const val = _evalNumeric(r);
    if (val !== undefined) return val;
  }

  // Combine like terms: c1*x + c2*x → (c1+c2)*x, x + x → 2*x, etc.
  // Simple single-variable, single-power pass.
  r = _combineLikeTerms(r);

  const canonical = tryPolynomialCanonicalForm(r);
  if (canonical) r = canonical;

  return r || '0';
}

/**
 * Combine like terms in a sum of monomials.  Only handles additive
 * combinations of terms matching `c*var` or standalone `var`.
 *
 * @internal
 */
function _combineLikeTerms(expr: string): string {
  // Normalise minus signs so every term is joined by +
  const normalised = expr.replace(/\s*-\s*/g, ' + -');
  const rawTerms = normalised.split(/\s*\+\s*/);

  // Map from key (e.g. "x", "x^2") to summed coefficient
  const termMap = new Map<string, number>();
  const otherTerms: string[] = [];

  for (const raw of rawTerms) {
    const t = raw.trim();
    if (!t) continue;

    // Numeric literal
    if (/^-?\d+(\.\d+)?$/.test(t)) {
      termMap.set('__const__', (termMap.get('__const__') ?? 0) + Number(t));
      continue;
    }

    // c*var^n or -c*var^n
    const cvpMatch = t.match(/^(-?\d*\.?\d*)\s*\*?\s*(\w+)\^(\d+)$/);
    if (cvpMatch) {
      const c =
        cvpMatch[1] === '' || cvpMatch[1] === '+'
          ? 1
          : cvpMatch[1] === '-'
            ? -1
            : Number(cvpMatch[1]);
      const key = cvpMatch[2] + '^' + cvpMatch[3];
      termMap.set(key, (termMap.get(key) ?? 0) + c);
      continue;
    }

    // c*var or -c*var
    const cvMatch = t.match(/^(-?\d*\.?\d*)\s*\*?\s*(\w+)$/);
    if (cvMatch && !/^\d+$/.test(cvMatch[2])) {
      const c =
        cvMatch[1] === '' || cvMatch[1] === '+' ? 1 : cvMatch[1] === '-' ? -1 : Number(cvMatch[1]);
      termMap.set(cvMatch[2], (termMap.get(cvMatch[2]) ?? 0) + c);
      continue;
    }

    otherTerms.push(t);
  }

  const parts: string[] = [];

  for (const [key, c] of termMap) {
    if (Math.abs(c) < 1e-12) continue;
    if (key === '__const__') {
      parts.push(String(c));
    } else if (Math.abs(c - 1) < 1e-12) {
      parts.push(key);
    } else if (Math.abs(c + 1) < 1e-12) {
      parts.push('-' + key);
    } else {
      parts.push(c + '*' + key);
    }
  }

  parts.push(...otherTerms);

  if (parts.length === 0) return '0';
  return parts.join(' + ').replace(/\+\s*-/g, '- ');
}

/**
 * Self-contained derivative kernel.
 *
 * Computes a symbolic derivative using power rule, trig, exp, and log patterns.
 * Returns `d/d<var>(<term>)` as a placeholder for unrecognised forms.
 *
 * @internal
 */
export function _casDerivativeOne(expr: string, variable: string): string {
  const d: unknown = factoryDerivative(expr, variable);
  if (typeof d === 'string') return d;
  if (d != null && typeof (d as { toString: () => string }).toString === 'function') {
    return (d as { toString: () => string }).toString();
  }
  return String(d);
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
 * `algebra.ts`): polynomials in one OR MORE variables are expanded EXACTLY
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
 * `algebra.ts`): univariate polynomials are factored over ℚ via the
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
export function casFactor(expr: string | MathNode): string;
/**
 * Factor an array of expressions (batch overload).
 *
 * Each element is factored via the real engine {@link algebraFactor}. Kept
 * async (resolves to `string[]`) for API compatibility; runs in-process (the
 * engine cannot be serialised to a worker), so batch results are always
 * identical to the per-element single-expression call.
 *
 * @param exprs - Array of expression strings (or MathNodes)
 * @returns Promise resolving to an array of factored expression strings
 *
 * @example
 * await casFactor(['2*x + 4*y', '3*a + 6*b'])
 */
export function casFactor(exprs: Array<string | MathNode>): Promise<string[]>;
/**
 * Implementation of the `casFactor` overloads.
 *
 * One expression gives a string. An array gives a Promise of an array of strings.
 */
export function casFactor(
  input: string | MathNode | Array<string | MathNode>
): string | Promise<string[]> {
  if (!Array.isArray(input)) {
    return algebraFactor(_nodeToStr(input));
  }
  return Promise.resolve(input.map((e) => algebraFactor(_nodeToStr(e))));
}
