import {
  rewriteCalls,
  topLevelFactors,
  isParenthesised,
  hasTopLevelComma,
} from '../expression-adapters/call-rewrite.js';
import { trigExpandAst, trigFactorAst, trigReduceAst } from './trig-ast.js';

/**
 * Expand trigonometric and hyperbolic expressions using angle-addition,
 * angle-subtraction, and integer multiple-angle formulas over the AST.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function trigExpand(expr: string): string {
  return trigExpandAst(expr);
}

/**
 * Reduce trigonometric and hyperbolic products and integer powers into linear
 * combinations of multiple-angle expressions (Mathematica `TrigReduce`).
 *
 * @param expr - Expression string
 * @returns Reduced expression
 */
export function trigReduce(expr: string): string {
  return trigReduceAst(expr);
}

/**
 * Factor trigonometric and hyperbolic expressions using sum-to-product
 * identities and polynomial factorization over trigonometric atoms
 * (Mathematica `TrigFactor`).
 *
 * @param expr - Expression string
 * @returns Factored trigonometric expression
 */
export function trigFactor(expr: string): string {
  return trigFactorAst(expr);
}

/**
 * Convert trigonometric functions to exponential form using Euler's formula.
 *
 * Each sin, cos and tan call is rewritten from the innermost argument outward. An
 * argument that is not a bare name or number gets parentheses, and each result is
 * parenthesised, so the output has the same value as the input at every operator
 * precedence. Other functions (`asin`, `sinh`) pass through unchanged. A call that is
 * the right side of an implicit product after a name or an index (`x sin(y)`,
 * `x[1] sin(y)`) stays as written; write the product with `*` to get the rewrite.
 * A method call (`x.sin(y)`), a call with no argument or with two or more (`sin()`, `sin(x, y)`) and text in a string
 * literal or a comment also stay as written.
 *
 * @param expr - Expression string
 * @returns Expression with trig replaced by exponentials
 */
export function trigToExp(expr: string): string {
  const group = (arg: string): string => (/^[A-Za-z0-9_.]+$/.test(arg) ? arg : `(${arg})`);
  const rules: Record<string, (w: string) => string> = {
    sin: (w) => `((exp(i*${w}) - exp(-i*${w}))/(2*i))`,
    cos: (w) => `((exp(i*${w}) + exp(-i*${w}))/2)`,
    tan: (w) => `((exp(i*${w}) - exp(-i*${w}))/(i*(exp(i*${w}) + exp(-i*${w}))))`,
  };
  return rewriteCalls(expr, ['sin', 'cos', 'tan'], (name, raw, groupEnd) =>
    raw.trim() === '' || hasTopLevelComma(raw, groupEnd)
      ? undefined
      : rules[name](group(trigToExp(raw).trim()))
  );
}

/**
 * Convert exponential expressions to trigonometric form.
 *
 * An `exp` call is rewritten when its argument is a product with a factor `i` or `-i`
 * (`exp(i*x)`, `exp(-i*(x+1))`, `exp(2*i*x)`, `exp(x*i)`). The other factors are the
 * angle. A factor can be an implicit product (`exp(i*2 x)`). Any other call stays as
 * written: a sum (`exp(i*x+1)`), an argument with an operator other than `*`, `/`,
 * `^`, `!` and `'`, a word operator (`exp(i*x mod 2)`), a matrix or a string in the
 * product, a second argument (`exp(i*x, y)`), unbalanced input, a method call
 * (`x.exp(i*y)`), text in a string literal or a comment, and a call that is the right
 * side of an implicit product after a name or an index (`x exp(i*y)`). The angle is
 * parenthesised when it is not a bare name, a number or already in parentheses, and
 * each result is parenthesised, so the output has the value of the input.
 *
 * @param expr - Expression string
 * @returns Expression with exponentials replaced by trig
 */
export function expToTrig(expr: string): string {
  return rewriteCalls(expr, ['exp'], (_name, raw, groupEnd) => {
    const factors = topLevelFactors(raw, groupEnd);
    const at = factors?.findIndex((factor) => /^[+-]?\s*i$/.test(factor)) ?? -1;
    if (factors === undefined || at < 0 || factors.length < 2) return undefined;
    const sign = factors[at].startsWith('-') ? '-' : '+';
    factors.splice(at, 1);
    // Only the angle is scanned again. A call that stays as written is not scanned again.
    // A factor that ends with a dot (`2.`) gets a space, because `2.*x` reads as `2 .* x`.
    const product = factors.reduce(
      (left, right) => `${left}${left.endsWith('.') ? ' ' : ''}*${right}`
    );
    const angle = expToTrig(product);
    const w = /^[A-Za-z0-9_.]+$/.test(angle) || isParenthesised(angle) ? angle : `(${angle})`;
    return `(cos(${w}) ${sign} i*sin(${w}))`;
  });
}
