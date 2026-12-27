import { BigNumber, type UnitInstance } from '@danielsimonjr/mathts-core';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { isUnitValue, type NumericOrUnit } from '@danielsimonjr/mathts-matrix/internal';
import { quadValue } from '../../../../functions/src/numeric/quadrature/adaptive-quad.js';
import {
  type VectorField,
  numericJacobian,
} from '../../../../functions/src/numeric/root-finding/numeric-jacobian.js';
import { compileAt, compileAtValue, evalAt, numericalDerivative } from './helpers.js';
import { symbolicIntegral } from '../integration/symbolic-integral.js';
import {
  symbolicDivergence,
  symbolicJacobian,
  symbolicLaplacian,
} from '../vector-fields/symbolic-operators.js';
import { antiderivativeReciprocal } from '../integration/antiderivative.js';
import {
  type AstNode,
  parseTree,
  operatorName,
  callName,
  containsSymbol,
  polynomialCoefficients,
  constantValue,
} from './syntax-tree.js';
import { jetValueIsZero, jetCoefficients } from '../series/taylor-jet.js';
import { powerRuleText } from '../equation-solving/exact-roots.js';
import { _casDerivativeOne } from './helpers.js';
import { exactLimitNumber } from '../limits/exact-limit.js';
import { type SampledLimit, sampledLimit } from '../limits/sampled-limit.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

// =============================================================================
// CALCULUS (8 functions)
// =============================================================================

/**
 * Symbolic/numerical integration.
 *
 * Use symbolicIntegral for indefinite integrals. Preserve the compact power rule
 * notation and return integral(expr, var) when no rule applies.
 * Both definite forms use adaptive Gauss-Kronrod quadrature and accept plain
 * numbers or physical Units for bounds and integrand values. Bounds given as expression strings
 * select the exact definite integral of `symbolicIntegral`.
 *
 * @param expr - Expression string or integrand function (see overload)
 * @param varNameOrA - Integration variable (symbolic) or lower bound (numeric `integrate(fn, a, b)`)
 * @param a - Lower bound for definite integral, or upper bound when first argument is a function
 * @param b - Upper bound for definite integral
 * @returns Symbolic antiderivative string or numerical/Unit result
 * @throws RangeError for definite integrals when the integral does not converge or the result is not finite
 *
 * @example
 * integrate('x^2', 'x')          // => 'x^3/3'
 * integrate('sin(x)', 'x')       // => '-cos(x)'
 * integrate('x^2', 'x', 0, 1)   // => 0.3333...
 * integrate('x^2', 'x', '0', '1') // => '1 / 3', exact with bounds given as expressions
 */
export function integrate(expr: string, varName?: string): string;
export function integrate(expr: string, varName: string, a: string, b: string): string;
export function integrate(expr: string, varName: string, a: f64, b: f64): f64;
export function integrate(
  expr: string,
  varName: string,
  a: UnitInstance,
  b: UnitInstance
): NumericOrUnit;
export function integrate(
  expr: string,
  varName: string,
  a: NumericOrUnit,
  b: NumericOrUnit
): NumericOrUnit;
export function integrate(expr: (x: f64) => f64, a: f64, b: f64): f64;
export function integrate(
  expr: (x: UnitInstance) => NumericOrUnit,
  a: UnitInstance,
  b: UnitInstance
): NumericOrUnit;
export function integrate(expr: (x: f64) => UnitInstance, a: f64, b: f64): NumericOrUnit;
export function integrate(
  expr: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit
): NumericOrUnit;
export function integrate(
  expr: string | ((x: never) => unknown),
  varNameOrA?: string | NumericOrUnit,
  a?: string | NumericOrUnit,
  b?: string | NumericOrUnit
): string | NumericOrUnit {
  if (typeof expr === 'function') {
    if (!isNumericBound(varNameOrA) || !isNumericBound(a)) {
      throw new TypeError(
        'integrate(fn, a, b) requires numeric or Unit bounds; integrate(expr, var) is symbolic — use quad(fn, a, b) for numeric quadrature'
      );
    }
    return quadValue('integrate', expr as (x: NumericOrUnit) => NumericOrUnit, varNameOrA, a);
  }
  const varName = typeof varNameOrA === 'string' ? varNameOrA : 'x';
  const trimmed = expr.trim();
  if (typeof a === 'string' || typeof b === 'string') {
    if (!isSymbolicBound(a) || !isSymbolicBound(b)) {
      throw new TypeError(
        'integrate(expr, var, a, b) needs both bounds: numbers or Units for a numeric value, expressions for an exact one'
      );
    }
    return symbolicIntegral(trimmed, varName, a, b);
  }
  if (a !== undefined && b !== undefined) {
    if (typeof a === 'number' && typeof b === 'number') {
      // For f(x)/sqrt(c+m*x) use u=sqrt(c+m*x). The Jacobian cancels
      // the pole before an interior node can round onto a nonzero endpoint.
      const tree = parseTree(trimmed);
      const root = tree && unwrapParens(tree);
      if (root?.args && operatorName(root) === 'divide') {
        const den = unwrapParens(root.args[1]);
        if (den.args?.length === 1 && callName(den) === 'sqrt') {
          const poly = polynomialCoefficients(den.args[0], varName);
          if (poly?.length === 2 && poly[1] !== 0) {
            const [c, m] = poly;
            const lo = Math.sqrt(c + m * a);
            const hi = Math.sqrt(c + m * b);
            if ((lo === 0 || hi === 0) && lo >= 0 && hi >= 0) {
              const f = compileAt(root.args[0].toString(), varName);
              return quadValue('integrate', (u) => (2 * f((u * u - c) / m)) / m, lo, hi);
            }
          }
        }
      }
    }
    return quadValue(
      'integrate',
      compileAtValue(trimmed, varName) as (x: NumericOrUnit) => NumericOrUnit,
      a,
      b,
      { maxDepth: 80 }
    );
  }

  const result = symbolicIntegral(trimmed, varName);
  // Keep the canonical compact text for constants, monomials and reciprocals.
  if (/^-?[\d.]+$/.test(trimmed)) return `${trimmed}*${varName}`;
  const monomial = trimmed.match(new RegExp(`^(?:([\\d.]+)\\*?)?${varName}(?:\\^(\\d+))?$`));
  if (monomial) {
    const text = powerRuleText(monomial[1] ?? '1', Number(monomial[2] ?? 1) + 1, varName);
    if (text !== null) return text;
  }
  if (trimmed === `1/${varName}`) return antiderivativeReciprocal(varName);
  if (!result.startsWith('integral(')) return result;
  if (!trimmed.includes(varName)) return `${trimmed}*${varName}`;

  // sin(x) -> -cos(x)
  if (trimmed === `sin(${varName})`) return `-cos(${varName})`;

  // cos(x) -> sin(x)
  if (trimmed === `cos(${varName})`) return `sin(${varName})`;

  // exp(x) -> exp(x)
  if (trimmed === `exp(${varName})`) return `exp(${varName})`;

  return result;
}

function isNumericBound(v: unknown): v is NumericOrUnit {
  return typeof v === 'number' || isUnitValue(v);
}

function isSymbolicBound(v: unknown): v is string | number {
  return typeof v === 'number' || typeof v === 'string';
}

/** `quotientLimit` takes at most this many L'Hopital steps. */
const LIMIT_RULE_MAX_STEPS = 8;
/** `quotientLimit` stops when the text of the numerator or the denominator is longer than this. */
const LIMIT_RULE_TEXT_LIMIT = 200;
/**
 * A value of the numerator or the denominator is zero when it is at most this fraction of the
 * magnitude of its own evaluation (rounding noise, `sin(pi)`), or, for an expression with no
 * jet rule, of the values just beside the point.
 */
const LIMIT_ZERO_RATIO = 1e-14;
/** A direct value that a sample at this distance confirms is the limit. */
const LIMIT_DIRECT_OFFSET = 1e-7;
/** The part of `max(1, |value|)` by which that sample may differ from the direct value. */
const LIMIT_DIRECT_TOLERANCE = 1e-3;
/** The distance from the point at which `quotientLimit` reads the sign of a pole. */
const LIMIT_POLE_OFFSET = 1e-8;
/** The distances from the point at which a finite L'Hopital result is checked against a sample. */
const LIMIT_CHECK_OFFSETS = [1e-2, 1e-3, 1e-4];
/** A finite L'Hopital result must agree with a sample within this fraction of `max(1, |result|)`. */
const LIMIT_CHECK_TOLERANCE = 5e-2;

/** The node inside any number of parentheses. */
export function unwrapParens(node: AstNode): AstNode {
  return node.type === 'ParenthesisNode' && node.content ? unwrapParens(node.content) : node;
}

/** The sign of `v` as -1, 0 or 1; NaN gives 0. */
function signOf(v: f64): number {
  return v > 0 ? 1 : v < 0 ? -1 : 0;
}

/**
 * The limit of a quotient `N/D` at `value` by L'Hopital's rule, or `undefined` when the rule
 * does not apply and the caller must sample.
 *
 * Each step evaluates `N` and `D` at `value`. A pair of zeros (0/0) is replaced by the pair of
 * the symbolic derivatives, up to {@link LIMIT_RULE_MAX_STEPS} times. A finite quotient is the
 * limit. A zero denominator with a non-zero numerator (c/0) is a pole: the sign of the current
 * pair just beside `value` gives +Infinity or -Infinity for each side, and `NaN` when the two
 * sides disagree. The rule reads the limit of `N'/D'` as `N'(a)/D'(a)`, which holds only when
 * both derivatives are continuous at `a`; so a finite result must agree with a sample of the
 * original expression on each requested side that has a finite sample (otherwise the result is
 * discarded). The inf/inf form has no step here: a non-finite `N` or `D` gives `undefined`.
 */
function quotientLimit(
  expr: string,
  varName: string,
  value: f64,
  dir: 'left' | 'right' | undefined
): f64 | undefined {
  const parsed = parseTree(expr);
  if (parsed === null) return undefined;
  const root = unwrapParens(parsed);
  if (operatorName(root) !== 'divide' || root.args?.length !== 2) return undefined;
  let num = root.args[0].toString();
  let den = root.args[1].toString();

  const real = (text: string, x: f64): f64 | undefined => {
    try {
      const v: unknown = evalAt(text, varName, x);
      return typeof v === 'number' ? v : undefined;
    } catch {
      return undefined;
    }
  };
  const sides = dir === 'right' ? [1] : dir === 'left' ? [-1] : [1, -1];
  /**
   * The sign of the current quotient just beside `value`, on side `d` (0 when it has none), for
   * a pole: the numerator is not zero at `value`, so its sign there holds beside it too (a sample
   * of it at an offset can have the other sign: `x^3 - 1e-30` at 1e-8).
   */
  const sideSign = (d: number, nv: f64): number => {
    const b = real(den, value + d * LIMIT_POLE_OFFSET);
    return b === undefined ? 0 : signOf(nv) * signOf(b);
  };
  /** The result `L` when each requested side with a finite sample has a sample close to it. */
  const checked = (L: f64): f64 | undefined => {
    let sidesChecked = 0;
    for (const d of sides) {
      let finite = 0;
      let agrees = false;
      for (const h of LIMIT_CHECK_OFFSETS) {
        const sample = real(expr, value + d * h);
        if (sample === undefined || !Number.isFinite(sample)) continue;
        finite++;
        if (Math.abs(sample - L) <= LIMIT_CHECK_TOLERANCE * Math.max(1, Math.abs(L))) agrees = true;
      }
      if (finite === 0) continue;
      if (!agrees) return undefined;
      sidesChecked++;
    }
    return sidesChecked > 0 ? L : undefined;
  };

  /**
   * True when `v`, the value of `text` at `value`, is zero. The test is relative: a small
   * constant (`1e-15/x`) is not zero, and the rounding noise of `sin(pi)` is.
   */
  const isZero = (text: string, v: f64): boolean => {
    if (v === 0) return true;
    const tree = parseTree(text);
    const byJet = tree === null ? null : jetValueIsZero(tree, varName, value, LIMIT_ZERO_RATIO);
    if (byJet !== null) return byJet;
    let beside = 0;
    for (const h of LIMIT_CHECK_OFFSETS) {
      for (const d of [1, -1]) {
        const w = real(text, value + d * h);
        if (w !== undefined && Number.isFinite(w)) beside = Math.max(beside, Math.abs(w));
      }
    }
    return Math.abs(v) <= LIMIT_ZERO_RATIO * beside;
  };

  for (let step = 0; step <= LIMIT_RULE_MAX_STEPS; step++) {
    const nv = real(num, value);
    const dv = real(den, value);
    if (nv === undefined || dv === undefined || !Number.isFinite(nv) || !Number.isFinite(dv)) {
      return undefined;
    }
    if (!isZero(den, dv)) return checked(nv / dv);
    if (!isZero(num, nv)) {
      // c/0: a pole. The sign of each side comes from the current pair, not from the original
      // expression, which may round to 0 beside `value` (1 - cos(x) at 1e-8).
      const signs = sides.map((d) => sideSign(d, nv));
      if (signs.some((s) => s === 0)) return undefined;
      return signs.every((s) => s === signs[0]) ? signs[0] * Infinity : NaN;
    }
    // 0/0: take the derivative of both parts.
    if (step === LIMIT_RULE_MAX_STEPS) return undefined;
    if (num.length > LIMIT_RULE_TEXT_LIMIT || den.length > LIMIT_RULE_TEXT_LIMIT) return undefined;
    try {
      num = _casDerivativeOne(num, varName);
      den = _casDerivativeOne(den, varName);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

/** Read the side of a jump from the first nonconstant Taylor coefficient of the argument. */
function jumpLimit(
  tree: AstNode,
  variable: string,
  x: number,
  dir?: 'left' | 'right'
): number | undefined {
  const fn = callName(tree);
  if (!fn || !['floor', 'ceil', 'round', 'sign'].includes(fn) || tree.args?.length !== 1)
    return undefined;
  const jet = jetCoefficients(tree.args[0], variable, x, 8);
  if (!jet) return undefined;
  const y = jet[0];
  if (fn === 'sign' ? y !== 0 : !Number.isInteger(fn === 'round' ? y - 0.5 : y)) return undefined;
  const k = jet.findIndex((c, i) => i > 0 && c !== 0);
  if (k < 0) return undefined;
  if (!dir && k % 2) return NaN;
  const side = Math.sign(jet[k]) * (dir === 'left' && k % 2 ? -1 : 1);
  if (fn === 'sign') return side;
  if (fn === 'round') return y + side / 2;
  return fn === 'floor' ? y - (side < 0 ? 1 : 0) : y + (side > 0 ? 1 : 0);
}

/** Leading coefficient and degree of a polynomial or product/quotient of polynomials. */
function leadingTerm(node: AstNode, variable: string): { c: number; degree: number } | undefined {
  const tree = unwrapParens(node);
  const op = operatorName(tree);
  if ((op === 'divide' || op === 'multiply') && tree.args?.length === 2) {
    const a = leadingTerm(tree.args[0], variable);
    const b = leadingTerm(tree.args[1], variable);
    if (!a || !b || (op === 'divide' && b.c === 0)) return undefined;
    return op === 'divide'
      ? { c: a.c / b.c, degree: a.degree - b.degree }
      : { c: a.c * b.c, degree: a.degree + b.degree };
  }
  const poly = polynomialCoefficients(tree, variable);
  if (!poly) return undefined;
  while (poly.length > 1 && poly[poly.length - 1] === 0) poly.pop();
  return { c: poly[poly.length - 1], degree: poly.length - 1 };
}

/** Evaluate rational tails, logarithmic quotients and powers with base approaching one. */
function infinityLimit(tree: AstNode, variable: string, x: number): number | undefined {
  const atInfinity = (c: number, degree: number) => {
    if (degree < 0 || c === 0) return 0;
    if (degree === 0) return c;
    return Math.sign(c) * (x < 0 && degree % 2 ? -Infinity : Infinity);
  };
  const term = leadingTerm(tree, variable);
  if (term) return atInfinity(term.c, term.degree);
  if (tree.args?.length !== 2) return undefined;
  const [left, right] = tree.args.map(unwrapParens);
  const exponent = leadingTerm(right, variable);
  if (!exponent || exponent.degree <= 0 || exponent.c === 0) return undefined;
  if (operatorName(tree) === 'divide' && callName(left) === 'log' && left.args?.length === 1) {
    const arg = leadingTerm(left.args[0], variable);
    if (!arg || atInfinity(arg.c, arg.degree) !== Infinity) return undefined;
    // Both operands diverge. Differentiate separately to avoid evaluating infinity/infinity.
    const dNum = _casDerivativeOne(left.toString(), variable);
    const dDen = _casDerivativeOne(right.toString(), variable);
    const ratio = parseTree(`(${dNum})/(${dDen})`);
    const tail = ratio && leadingTerm(ratio, variable);
    if (tail) return atInfinity(tail.c, tail.degree);
  }
  if (operatorName(tree) === 'pow' && left.args?.length === 2) {
    // log(1+u)/u tends to one. Evaluate exp(lim exponent*u) without subtractive loss.
    const op = operatorName(left);
    const [a, b] = left.args;
    const delta =
      (op === 'add' || op === 'subtract') && constantValue(a) === 1
        ? b
        : op === 'add' && constantValue(b) === 1
          ? a
          : undefined;
    const u = delta && leadingTerm(delta, variable);
    if (u && u.degree < 0)
      return Math.exp(
        atInfinity((op === 'subtract' ? -1 : 1) * exponent.c * u.c, exponent.degree + u.degree)
      );
  }
  return undefined;
}

/** Functions with an algebraic or logarithmic tail (see {@link hasKnownTail}). */
const TAIL_FUNCTIONS: ReadonlySet<string> = new Set(['sqrt', 'cbrt', 'log', 'atan', 'abs']);

/**
 * True when `node` has only arithmetic, powers and {@link TAIL_FUNCTIONS}. A variable exponent,
 * and `exp`, are allowed with `exponential`, when the exponent grows no faster than the variable.
 */
function hasKnownTail(node: AstNode, variable: string, exponential: boolean): boolean {
  if (!containsSymbol(node, variable)) return constantValue(node) !== null;
  if (node.type === 'SymbolNode') return true;
  if (node.content !== undefined) return hasKnownTail(node.content, variable, exponential);
  const args = node.args ?? [];
  const isExp = callName(node) === 'exp';
  const power = operatorName(node) === 'pow' ? args[1] : isExp ? args[0] : undefined;
  if (power && containsSymbol(power, variable)) {
    const lead = exponential ? leadingTerm(power, variable) : undefined;
    if (lead === undefined || lead.degree > 1) return false;
  }
  if (operatorName(node) === null && !isExp && !TAIL_FUNCTIONS.has(callName(node) ?? '')) {
    return false;
  }
  return args.length > 0 && args.every((arg) => hasKnownTail(arg, variable, exponential));
}

/**
 * The limit at infinity from three samples with 80 digits, or `undefined` when they show none.
 * The error of an algebraic tail falls as a power of the distance and that of an exponential one
 * faster, so the last sample has all digits of a double.
 */
function sampledTail(tree: AstNode, variable: string, value: f64): f64 | undefined {
  const isAlgebraic = hasKnownTail(tree, variable, false);
  if (!isAlgebraic && !hasKnownTail(tree, variable, true)) return undefined;
  const text = tree.toString();
  const samples = (isAlgebraic ? ['1e12', '1e18', '1e24'] : ['200', '600', '1800']).map((size) => {
    try {
      const x = new BigNumber(value < 0 ? `-${size}` : size);
      return Number(evaluate(text, { [variable]: x }, { digits: 80 }));
    } catch {
      return NaN;
    }
  });
  const [first, middle, last] = samples as [f64, f64, f64];
  if (samples.every(Number.isFinite)) {
    if (Math.abs(last - middle) <= 1e-11 * Math.abs(last)) return last;
    const [a, b, c] = [Math.abs(first), Math.abs(middle), Math.abs(last)];
    if (c <= b / 10 && b <= a / 10) return 0;
    const growth = isAlgebraic ? 0.9 * (b - a) : 10 * b;
    if (c > b && b > a && c - b >= growth) return Math.sign(last) * Infinity;
  }
  if (!isAlgebraic) return undefined;
  // Without a variable exponent, arithmetic with infinity gives the limit or NaN.
  const direct: unknown = evalAt(text, variable, value);
  return typeof direct === 'number' && !Number.isNaN(direct) ? direct : undefined;
}

/**
 * Compute a limit of an expression at a finite point or at infinity.
 *
 * Check jumps and symbolic tails before direct evaluation. The value at the point is the limit when
 * the function is continuous there, which a sample beside the point must confirm. A quotient `N/D`
 * that is 0/0 or c/0 at the point then takes L'Hopital's rule with symbolic derivatives (see
 * {@link quotientLimit}): up to 8 steps, with a check of a finite result against a sample, and
 * `+-Infinity` for a pole. Every other form, and every other limit at infinity, goes to the exact
 * method of {@link Limit}. An expression that the exact method cannot decide is sampled at
 * distances 1e-2 to 1e-10 from the point (at 1e2 to 1e10 for an infinite point, where an algebraic
 * expression is sampled with 80 digits first, so a difference of two large values keeps its digits). The samples give
 * `+-Infinity` when they grow without bound and the value to which they converge. They give `NaN`
 * when they have not converged: the limit then does not exist (`sin(1/x)` at 0), or the function
 * is too slow for samples.
 *
 * @param expr - Expression string
 * @param varName - Variable approaching the limit
 * @param value - Value being approached (can be Infinity or -Infinity)
 * @param dir - Direction: 'left', 'right', or undefined for both. Two sides that disagree give NaN.
 * @returns The limit value: a number, `Infinity`, `-Infinity`, or `NaN` when it does not exist
 *
 * @example
 * limit('sin(x)/x', 'x', 0)               // => 1
 * limit('(1-cos(x))/x^2', 'x', 0)         // => 0.5
 * limit('1/x', 'x', 0, 'right')           // => Infinity
 * limit('(x^2-1)/(x-1)', 'x', 1)          // => 2
 * limit('sqrt(x^2+x) - x', 'x', Infinity) // => 0.5
 */
export function limit(expr: string, varName: string, value: f64, dir?: 'left' | 'right'): f64 {
  const parsed = parseTree(expr);
  const tree = parsed && unwrapParens(parsed);
  if (value === Infinity || value === -Infinity) {
    if (tree) {
      try {
        const result = infinityLimit(tree, varName, value);
        if (result !== undefined) return result;
      } catch {
        // A polynomial above the degree limit or an unsupported derivative falls back to sampling.
      }
    }
    const exact = exactLimitNumber(expr, varName, value);
    if (exact !== null) return exact;
    const tail = tree ? sampledTail(tree, varName, value) : undefined;
    if (tail !== undefined) return tail;
    return sampledLimit((h) => evalAt(expr, varName, Math.sign(value) / h)).value;
  }
  if (tree) {
    const jump = jumpLimit(tree, varName, value, dir);
    if (jump !== undefined) return jump;
  }

  // The value at the point, when the function is continuous there
  let direct: f64 = NaN;
  try {
    direct = evalAt(expr, varName, value);
  } catch {
    // Fall through to the rules
  }
  const sides = dir === 'right' ? [1] : dir === 'left' ? [-1] : [1, -1];
  if (Number.isFinite(direct) && isConfirmed(expr, varName, value, direct, sides)) return direct;

  // L'Hopital's rule for a 0/0 or c/0 quotient
  if (!Number.isFinite(direct)) {
    const byRule = quotientLimit(expr, varName, value, dir);
    if (byRule !== undefined) return byRule;
  }

  // The exact method (Gruntz's algorithm over series) decides most other forms.
  if (typeof expr === 'string') {
    const exact = exactLimitNumber(expr, varName, value, dir);
    if (exact !== null) return exact;
  }

  const found = sides
    .map((side): SampledLimit => sampledLimit((h) => evalAt(expr, varName, value + side * h)))
    .filter((side) => side.isDefined);
  if (found.length === 0) return Number.isFinite(direct) ? direct : NaN;
  const [first, second] = found;
  if (second === undefined || first.value === second.value) return first.value;
  // Two sides of a continuous function agree up to the error of the samples.
  const scale = Math.max(1, Math.abs(first.value));
  return Math.abs(first.value - second.value) <= 2e-6 * scale
    ? (first.value + second.value) / 2
    : NaN;
}

/**
 * Whether the samples beside the point are close to the value at the point, so that the value is
 * the limit. A side without a real value (`sqrt(x)` at 0-) does not count.
 */
function isConfirmed(
  expr: string,
  varName: string,
  value: f64,
  direct: f64,
  sides: readonly number[]
): boolean {
  const offset = LIMIT_DIRECT_OFFSET * Math.max(1, Math.abs(value));
  return sides.every((side) => {
    let beside: f64;
    try {
      beside = evalAt(expr, varName, value + side * offset);
    } catch {
      return true;
    }
    if (typeof beside !== 'number' || Number.isNaN(beside)) return true;
    return Math.abs(beside - direct) <= LIMIT_DIRECT_TOLERANCE * Math.max(1, Math.abs(direct));
  });
}

/**
 * Compute the partial derivative of an expression with respect to a variable.
 *
 * Uses numerical differentiation (4th-order central difference).
 * Returns the derivative as a function that can be evaluated at a point.
 *
 * @param expr - Expression string
 * @param varName - Variable to differentiate with respect to
 * @param scope - Variable values at which to evaluate
 * @returns Numerical value of the partial derivative
 * @throws TypeError when `scope` is not an object
 *
 * @example
 * partialDerivative('x^2 + y^2', 'x', { x: 3, y: 4 }) // => 6
 * partialDerivative('sin(x*y)', 'x', { x: 0, y: 1 })   // => 1
 */
export function partialDerivative(expr: string, varName: string, scope: Record<string, f64>): f64 {
  if (typeof scope !== 'object' || scope === null) {
    throw new TypeError(
      'partialDerivative(expr, varName, scope): scope must be an object that gives a value to each variable'
    );
  }
  const x0 = scope[varName];
  if (x0 === undefined) {
    throw new Error(`Variable '${varName}' not found in scope`);
  }
  return numericalDerivative(expr, varName, x0, 1, 1e-6, scope);
}

/**
 * Compute the directional derivative of an expression.
 *
 * The directional derivative is the dot product of the gradient with
 * the (normalized) direction vector.
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param direction - Direction vector (will be normalized)
 * @param scope - Variable values at which to evaluate
 * @returns Directional derivative value
 *
 * @example
 * directionalDerivative('x^2 + y^2', ['x', 'y'], [1, 0], { x: 3, y: 4 }) // => 6
 */
export function directionalDerivative(
  expr: string,
  vars: string[],
  direction: f64[],
  scope: Record<string, f64>
): f64 {
  if (vars.length !== direction.length) {
    throw new Error('vars and direction must have the same length');
  }

  // Normalize direction
  const mag = Math.sqrt(direction.reduce((s, d) => s + d * d, 0));
  if (mag === 0) throw new Error('Direction vector cannot be zero');
  const unitDir = direction.map((d) => d / mag);

  // Compute gradient dot direction
  let result: f64 = 0;
  for (let i = 0; i < vars.length; i++) {
    const pd = partialDerivative(expr, vars[i], scope);
    result += pd * unitDir[i];
  }
  return result;
}

/**
 * Compute the symbolic gradient vector of an expression.
 *
 * - Without `scope`: returns an array of symbolic partial derivative expression strings
 *   (matching MATLAB symbolic `gradient(f, vars)`).
 * - With `scope`: evaluates each partial derivative numerically at the given point.
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param scope - Optional variable values at which to evaluate
 * @returns Array of symbolic derivative strings (when `scope` is omitted) or numeric partial derivatives
 *
 * @example
 * gradientSymbolic('x^2 + y^2', ['x', 'y'])                  // => ['2 * x', '2 * y']
 * gradientSymbolic('x^2 + y^2', ['x', 'y'], { x: 3, y: 4 })  // => [6, 8]
 */
export function gradientSymbolic(expr: string, vars: string[]): string[];
export function gradientSymbolic(expr: string, vars: string[], scope: Record<string, f64>): f64[];
export function gradientSymbolic(
  expr: string,
  vars: string[],
  scope?: Record<string, f64>
): string[] | f64[] {
  if (typeof expr !== 'string') {
    throw new TypeError('gradientSymbolic: expr must be a string');
  }
  if (!Array.isArray(vars) || !vars.every((v) => typeof v === 'string')) {
    throw new TypeError('gradientSymbolic: vars must be an array of variable names');
  }
  if (scope === undefined) {
    return vars.map((v) => _casDerivativeOne(expr, v));
  }
  return vars.map((v) => partialDerivative(expr, v, scope));
}

/**
 * Compute the Jacobian matrix of a vector-valued function.
 *
 * Polymorphic: for an array of expression strings, J[i][j] is the partial derivative of
 * exprs[i] with respect to vars[j], as an expression text without `scope` and as a number at
 * `scope`;
 * numeric (central differences) when `exprs` is a plain function
 * `f: number[] => number[]` — dispatches to `numericJacobian(f, x0)`.
 *
 * @param exprs - Array of expression strings (vector field components), OR a
 *   numeric vector field `f: (x: number[]) => number[]`
 * @param vars - Variable names (symbolic), OR the numeric evaluation point `x0`
 * @param scope - Variable values at which to evaluate (expression strings only); without it the
 *   result is symbolic
 * @returns 2D array (matrix) of partial derivatives
 *
 * @example
 * jacobian(['x*y', 'x^2'], ['x', 'y']) // => [['y', 'x'], ['2 * x', '0']]
 * @example
 * jacobian(['x*y', 'x^2'], ['x', 'y'], { x: 2, y: 3 })
 * // => [[3, 2], [4, 0]]
 * @example
 * jacobian((v) => [v[0] * v[1], v[0] ** 2], [2, 3])
 * // => [[3, 2], [4, 0]] (numeric, central differences)
 */
export function jacobian(exprs: VectorField, vars: number[]): f64[][];
export function jacobian(exprs: string[], vars: string[]): string[][];
export function jacobian(exprs: string[], vars: string[], scope: Record<string, f64>): f64[][];
/**
 * Implementation of the `jacobian` overloads.
 *
 * A function input uses numeric central differences at the point `vars`. String
 * expressions use symbolic partial derivatives, evaluated at `scope` when it is given.
 */
export function jacobian(
  exprs: string[] | VectorField,
  vars: string[] | number[],
  scope?: Record<string, f64>
): f64[][] | string[][] {
  if (typeof exprs === 'function') {
    return numericJacobian(exprs, vars as number[]);
  }
  if (scope === undefined) return symbolicJacobian(exprs, vars as string[]);
  return exprs.map((expr) => (vars as string[]).map((v) => partialDerivative(expr, v, scope)));
}

/**
 * Compute the Laplacian of a scalar field.
 *
 * The Laplacian is the sum of all second partial derivatives:
 * nabla^2 f = sum_i d^2f/dx_i^2
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param scope - Variable values at which to evaluate; without it the result is an expression
 * @returns Laplacian value, or its expression text without `scope`
 *
 * @example
 * laplacian('x^2 + y^2 + z^2', ['x', 'y', 'z'], { x: 1, y: 2, z: 3 }) // => 6
 * laplacian('sin(x)*y^3', ['x', 'y']) // => 'y * (6 - y^2) * sin(x)'
 */
export function laplacian(expr: string, vars: string[]): string;
export function laplacian(expr: string, vars: string[], scope: Record<string, f64>): f64;
export function laplacian(expr: string, vars: string[], scope?: Record<string, f64>): f64 | string {
  // B-5 (upstream parity): validate the variables array — a silent 0 for an
  // empty/malformed list, or a crash on scope lookup, hides caller bugs.
  if (!Array.isArray(vars) || vars.length === 0) {
    throw new Error('laplacian: variables must be a non-empty array of variable names');
  }
  for (const v of vars) {
    if (typeof v !== 'string' || v.length === 0) {
      throw new Error('laplacian: variables must be non-empty strings');
    }
    if (scope !== undefined && !(v in scope)) {
      throw new Error(`laplacian: variables must have a value in scope (missing '${v}')`);
    }
  }
  if (scope === undefined) return symbolicLaplacian(expr, vars);
  let sum: f64 = 0;
  for (const v of vars) {
    const x0 = scope[v];
    sum += numericalDerivative(expr, v, x0, 2, 1e-4, scope);
  }
  return sum;
}

/**
 * Compute the divergence of a vector field.
 *
 * div(F) = df1/dx1 + df2/dx2 + ... + dfn/dxn
 *
 * @param exprs - Array of expression strings (vector field components)
 * @param vars - Variable names (must match length of exprs)
 * @param scope - Variable values at which to evaluate; without it the result is an expression
 * @returns Divergence value, or its expression text without `scope`
 *
 * @example
 * divergence(['x^2', 'y^2', 'z^2'], ['x', 'y', 'z'], { x: 1, y: 2, z: 3 })
 * // => 2 + 4 + 6 = 12
 * divergence(['x^2', 'x*y'], ['x', 'y']) // => '3 * x'
 */
export function divergence(exprs: string[], vars: string[]): string;
export function divergence(exprs: string[], vars: string[], scope: Record<string, f64>): f64;
export function divergence(
  exprs: string[],
  vars: string[],
  scope?: Record<string, f64>
): f64 | string {
  if (exprs.length !== vars.length) {
    throw new Error('exprs and vars must have the same length');
  }
  if (scope === undefined) return symbolicDivergence(exprs, vars);
  let sum: f64 = 0;
  for (let i = 0; i < exprs.length; i++) {
    sum += partialDerivative(exprs[i], vars[i], scope);
  }
  return sum;
}
