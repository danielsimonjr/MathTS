import type { UnitInstance } from '@danielsimonjr/mathts-core';
import { isUnitValue, type NumericOrUnit } from '@danielsimonjr/mathts-matrix/internal';
import { quadValue } from '../../numeric/quadrature/adaptive-quad.js';
import { type VectorField, numericJacobian } from '../../numeric/root-finding/numeric-jacobian.js';
import { compileAt, compileAtValue, evalAt, numericalDerivative } from './helpers.js';
import { symbolicIntegral } from '../integration/symbolic-integral.js';
import { antiderivativeReciprocal } from '../integration/antiderivative.js';
import {
  type AstNode,
  parseTree,
  operatorName,
  callName,
  polynomialCoefficients,
  constantValue,
} from './syntax-tree.js';
import { jetValueIsZero, jetCoefficients } from '../series/taylor-jet.js';
import { powerRuleText } from '../equation-solving/exact-roots.js';
import { _casDerivativeOne } from './helpers.js';
import { exactLimitNumber } from '../limits/exact-limit.js';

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
 * numbers or physical Units for bounds and integrand values.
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
 */
export function integrate(expr: string, varName?: string): string;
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
  a?: NumericOrUnit,
  b?: NumericOrUnit
): string | NumericOrUnit {
  if (typeof expr === 'function') {
    const loValid = typeof varNameOrA === 'number' || isUnitValue(varNameOrA);
    const hiValid = typeof a === 'number' || isUnitValue(a);
    if (!loValid || !hiValid) {
      throw new TypeError(
        'integrate(fn, a, b) requires numeric or Unit bounds; integrate(expr, var) is symbolic — use quad(fn, a, b) for numeric quadrature'
      );
    }
    return quadValue('integrate', expr as (x: NumericOrUnit) => NumericOrUnit, varNameOrA, a);
  }
  const varName = typeof varNameOrA === 'string' ? varNameOrA : 'x';
  const trimmed = expr.trim();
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
/**
 * In the sampling path of `limit`, steps of one sign where each is at least this fraction of the
 * step before diverge (a convergent sequence has steps that shrink by much more per sample).
 */
const LIMIT_DIVERGENT_STEP_RATIO = 0.9;
/**
 * In the sampling path of `limit`, samples whose size falls by at least this factor at every step
 * (the steps of the distance are factors of 100) go to 0: `x*log(x)` falls by about 67 per step,
 * `sqrt(x)*log(x)` by about 7. A sequence that falls by a factor of 2 at each of three steps
 * cannot converge to a value other than 0.
 */
const LIMIT_VANISHING_STEP_FACTOR = 2;
/**
 * In the sampling path of `limit`, a divergent one-sign sequence moves by at least this fraction
 * of its last value at each step: `log(x)` moves by 4.6 at -23, but `x^0.001` (converging to 1)
 * moves by 0.0045 at 0.98.
 */
const LIMIT_DIVERGENT_STEP_SIZE = 0.1;
/**
 * In the sampling path of `limit`, samples that change sign at least twice, while the two nearest
 * the point are at least this fraction of the largest sample, oscillate: the limit does not
 * exist (`sin(1/x)` at 0).
 */
const LIMIT_OSCILLATION_SIZE_RATIO = 1e-3;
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

/**
 * Compute a limit of an expression at a finite point or at infinity.
 *
 * Check jumps and symbolic tails before direct evaluation. A quotient `N/D` that is 0/0 or c/0 at the point then takes
 * L'Hopital's rule with symbolic derivatives (see {@link quotientLimit}): up to 8 steps, with a
 * check of a finite result against a sample, and `+-Infinity` for a pole. Every other form, and
 * every other limit at infinity, goes to the exact method of {@link Limit}. An expression that the
 * exact method cannot decide is sampled at distances 1e-4 to 1e-10 from the point: the
 * sample sequence gives `+-Infinity` when its values grow without bound, 0 when they fall in size
 * by 2 times or more at each step (`x*log(x)` at 0+), `NaN` when they change sign twice or more
 * without falling in size (`sin(1/x)` at 0+), otherwise the value at which two successive samples
 * differ least. The last resort at infinity is a sample at the signed value of 1e8.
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
 */
export function limit(expr: string, varName: string, value: f64, dir?: 'left' | 'right'): f64 {
  const eps = 1e-10;
  const steps = [1e-4, 1e-6, 1e-8, 1e-10];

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
    const sample = evalAt(expr, varName, Math.sign(value) * 1e8);
    return Math.abs(sample) > 1e100 ? Math.sign(sample) * Infinity : sample;
  }
  if (tree) {
    const jump = jumpLimit(tree, varName, value, dir);
    if (jump !== undefined) return jump;
  }

  // Try direct evaluation first
  try {
    const direct = evalAt(expr, varName, value);
    if (isFinite(direct)) return direct;
  } catch {
    // Fall through to numerical approach
  }

  // L'Hopital's rule for a 0/0 or c/0 quotient
  const byRule = quotientLimit(expr, varName, value, dir);
  if (byRule !== undefined) return byRule;

  // The exact method (Gruntz's algorithm over series) decides most other forms.
  if (typeof expr === 'string') {
    const exact = exactLimitNumber(expr, varName, value, dir);
    if (exact !== null) return exact;
  }

  // Numerical approach from the specified direction
  const approach = (direction: number): f64 => {
    const vals: f64[] = [];
    for (const h of steps) {
      try {
        vals.push(evalAt(expr, varName, value + direction * h));
      } catch {
        vals.push(NaN);
      }
    }
    // The two samples nearest the point overflow to one infinity (exp(1/x)): the limit is it.
    const [nearA, nearB] = vals.slice(-2);
    if (nearA === nearB && (nearA === Infinity || nearA === -Infinity)) return nearA;
    const valid = vals.filter(isFinite);
    const count = valid.length;
    if (count === 0) return NaN;
    if (count === 1) return valid[0];
    const sizes = valid.map(Math.abs);
    const lastSize = sizes[count - 1];
    const previousSize = sizes[count - 2];
    // Values that fall in size by a factor of 2 or more at every step go to 0: the nearest
    // sample is only the size of the function at 1e-10 (x*log(x) gives -2.3e-9 there).
    if (
      count >= 3 &&
      sizes.every((v, i) => v !== 0 && (i === 0 || LIMIT_VANISHING_STEP_FACTOR * v <= sizes[i - 1]))
    ) {
      return 0;
    }
    // Values that change sign twice or more and do not fall in size oscillate: no limit.
    const largest = Math.max(...sizes);
    let signChanges = 0;
    for (let i = 1; i < count; i++) if (valid[i] * valid[i - 1] < 0) signChanges++;
    if (
      signChanges >= 2 &&
      Math.max(lastSize, previousSize) >= LIMIT_OSCILLATION_SIZE_RATIO * largest
    ) {
      return NaN;
    }
    // Values that grow at every step, by 100 times in all and at least 2 times in the last
    // step, diverge: the limit is infinite, and the last sample is only its size at 1e-10.
    if (
      count >= 3 &&
      sizes.every((v, i) => i === 0 || v > sizes[i - 1]) &&
      lastSize >= 100 * sizes[0] &&
      lastSize >= 2 * previousSize
    ) {
      return valid[count - 1] > 0 ? Infinity : -Infinity;
    }
    // Values that move by one sign at every step, with steps that do not shrink, diverge
    // (log(x) moves by -4.6 for each factor of 100). A convergent sequence has shrinking steps.
    if (count >= 3) {
      const d = valid.slice(1).map((v, i) => v - valid[i]);
      const oneSign = d.every((s) => s > 0) || d.every((s) => s < 0);
      const notShrinking = d.every(
        (s, i) => i === 0 || Math.abs(s) >= LIMIT_DIVERGENT_STEP_RATIO * Math.abs(d[i - 1])
      );
      const large = Math.abs(d[d.length - 1]) >= LIMIT_DIVERGENT_STEP_SIZE * lastSize;
      if (oneSign && notShrinking && large) return d[0] > 0 ? Infinity : -Infinity;
    }
    // Converged values: take the sample that differs least from the one before it. The last
    // sample is not safe, because a difference of two close values (1 - cos(h)) rounds to 0.
    let best = count - 1;
    let bestDiff = Math.abs(valid[best] - valid[best - 1]);
    for (let i = count - 2; i >= 1; i--) {
      const diff = Math.abs(valid[i] - valid[i - 1]);
      if (diff < bestDiff) {
        best = i;
        bestDiff = diff;
      }
    }
    return valid[best];
  };

  if (dir === 'right') return approach(1);
  if (dir === 'left') return approach(-1);

  // Both sides
  const fromRight = approach(1);
  const fromLeft = approach(-1);

  if (isNaN(fromRight) && isNaN(fromLeft)) return NaN;
  if (isNaN(fromRight)) return fromLeft;
  if (isNaN(fromLeft)) return fromRight;

  // Two infinities of one sign agree (their difference is NaN)
  if (fromRight === fromLeft) return fromRight;

  // Check if limits agree
  if (Math.abs(fromRight - fromLeft) < Math.max(1e-6, eps * Math.abs(fromRight))) {
    return (fromRight + fromLeft) / 2;
  }

  // Limits disagree
  return NaN;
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
 * Polymorphic: symbolic when `exprs` is an array of expression strings
 * (J[i][j] = partial derivative of exprs[i] with respect to vars[j]);
 * numeric (central differences) when `exprs` is a plain function
 * `f: number[] => number[]` — dispatches to `numericJacobian(f, x0)`.
 *
 * @param exprs - Array of expression strings (vector field components), OR a
 *   numeric vector field `f: (x: number[]) => number[]`
 * @param vars - Variable names (symbolic), OR the numeric evaluation point `x0`
 * @param scope - Variable values at which to evaluate (symbolic path only)
 * @returns 2D array (matrix) of partial derivatives
 *
 * @example
 * jacobian(['x*y', 'x^2'], ['x', 'y'], { x: 2, y: 3 })
 * // => [[3, 2], [4, 0]]
 * @example
 * jacobian((v) => [v[0] * v[1], v[0] ** 2], [2, 3])
 * // => [[3, 2], [4, 0]] (numeric, central differences)
 */
export function jacobian(exprs: VectorField, vars: number[]): f64[][];
export function jacobian(exprs: string[], vars: string[], scope: Record<string, f64>): f64[][];
/**
 * Implementation of the `jacobian` overloads.
 *
 * A function input uses numeric central differences at the point `vars`. String
 * expressions use symbolic partial derivatives, evaluated at `scope`.
 */
export function jacobian(
  exprs: string[] | VectorField,
  vars: string[] | number[],
  scope?: Record<string, f64>
): f64[][] {
  if (typeof exprs === 'function') {
    return numericJacobian(exprs, vars as number[]);
  }
  return exprs.map((expr) => (vars as string[]).map((v) => partialDerivative(expr, v, scope!)));
}

/**
 * Compute the Laplacian of a scalar field.
 *
 * The Laplacian is the sum of all second partial derivatives:
 * nabla^2 f = sum_i d^2f/dx_i^2
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param scope - Variable values at which to evaluate
 * @returns Laplacian value
 *
 * @example
 * laplacian('x^2 + y^2 + z^2', ['x', 'y', 'z'], { x: 1, y: 2, z: 3 }) // => 6
 */
export function laplacian(expr: string, vars: string[], scope: Record<string, f64>): f64 {
  // B-5 (upstream parity): validate the variables array — a silent 0 for an
  // empty/malformed list, or a crash on scope lookup, hides caller bugs.
  if (!Array.isArray(vars) || vars.length === 0) {
    throw new Error('laplacian: variables must be a non-empty array of variable names');
  }
  for (const v of vars) {
    if (typeof v !== 'string' || v.length === 0) {
      throw new Error('laplacian: variables must be non-empty strings');
    }
    if (!(v in scope)) {
      throw new Error(`laplacian: variables must have a value in scope (missing '${v}')`);
    }
  }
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
 * @param scope - Variable values at which to evaluate
 * @returns Divergence value
 *
 * @example
 * divergence(['x^2', 'y^2', 'z^2'], ['x', 'y', 'z'], { x: 1, y: 2, z: 3 })
 * // => 2 + 4 + 6 = 12
 */
export function divergence(exprs: string[], vars: string[], scope: Record<string, f64>): f64 {
  if (exprs.length !== vars.length) {
    throw new Error('exprs and vars must have the same length');
  }
  let sum: f64 = 0;
  for (let i = 0; i < exprs.length; i++) {
    sum += partialDerivative(exprs[i], vars[i], scope);
  }
  return sum;
}
