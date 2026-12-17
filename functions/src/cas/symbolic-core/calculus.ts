import { renderPolynomial, coefficientTexts } from '../../typed/polynomial/render.js';
import { quadValue } from '../../numeric/quadrature/adaptive-quad.js';
import { type VectorField, numericJacobian } from '../../numeric/root-finding/numeric-jacobian.js';
import { compileAt, evalAt, numericalDerivative } from './helpers.js';
import { antiderivativeReciprocal } from '../integration/antiderivative.js';
import { type AstNode, parseTree, operatorName } from './syntax-tree.js';
import { jetValueIsZero } from '../series/taylor-jet.js';
import { powerRuleText } from '../equation-solving/exact-roots.js';
import { _casDerivativeOne } from './helpers.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

// =============================================================================
// CALCULUS (8 functions)
// =============================================================================

/**
 * Symbolic/numerical integration.
 *
 * For basic symbolic forms (polynomials, trig, exp), returns the symbolic
 * antiderivative. For definite integrals of a string (a, b provided), falls back to
 * numerical integration using Simpson's rule with 1000 intervals. The function form
 * `integrate(fn, a, b)` uses adaptive Gauss-Kronrod.
 *
 * @param expr - Expression string or integrand function (see overload)
 * @param varNameOrA - Integration variable (symbolic) or lower bound (numeric `integrate(fn, a, b)`)
 * @param a - Lower bound for definite integral, or upper bound when first argument is a function
 * @param b - Upper bound for definite integral
 * @returns Symbolic antiderivative string or numerical result
 * @throws RangeError for `integrate(fn, a, b)` when the integral does not converge or the result is not finite
 *
 * @example
 * integrate('x^2', 'x')          // => 'x^3/3'
 * integrate('sin(x)', 'x')       // => '-cos(x)'
 * integrate('x^2', 'x', 0, 1)   // => 0.3333...
 */
export function integrate(
  expr: string | ((x: f64) => f64),
  varNameOrA?: string | f64,
  a?: f64,
  b?: f64
): string | f64 {
  if (typeof expr === 'function') {
    if (typeof varNameOrA !== 'number' || typeof a !== 'number') {
      throw new TypeError(
        'integrate(fn, a, b) requires numeric bounds; integrate(expr, var) is symbolic — use quad(fn, a, b) for numeric quadrature'
      );
    }
    return quadValue('integrate', expr, varNameOrA, a);
  }
  const varName = varNameOrA as string;
  const trimmed = expr.trim();

  // Definite integral via numerical integration (Simpson's rule)
  if (a !== undefined && b !== undefined) {
    const n = 1000;
    const h = (b - a) / n;
    const f = compileAt(trimmed, varName);
    let sum = f(a) + f(b);
    for (let i = 1; i < n; i++) {
      const xi = a + i * h;
      sum += (i % 2 === 0 ? 2 : 4) * f(xi);
    }
    return (sum * h) / 3;
  }

  // Symbolic integration for basic forms
  // Constant
  if (!trimmed.includes(varName)) {
    return `${trimmed}*${varName}`;
  }

  // x^n pattern
  // The power rule has one canonical text: `x^n` and `c*x^n` give `p*x^(n+1)/q`, with `p/q` the
  // reduced fraction `c/(n+1)`, so `5*x^3` is `5*x^4/4` and `3*x^2` is `x^3`. The coefficient is
  // the decimal that was typed, so `0.5*x` is `x^2/4`.
  const powerMatch = trimmed.match(new RegExp(`^${varName}\\^(\\d+)$`));
  if (powerMatch) {
    const text = powerRuleText('1', parseInt(powerMatch[1]) + 1, varName);
    if (text !== null) return text;
  }

  // Just the variable: x -> x^2/2
  if (trimmed === varName) {
    return `${varName}^2/2`;
  }

  // c*x^n pattern
  const cPowerMatch = trimmed.match(new RegExp(`^([\\d.]+)\\*?${varName}\\^(\\d+)$`));
  if (cPowerMatch) {
    const text = powerRuleText(cPowerMatch[1], parseInt(cPowerMatch[2]) + 1, varName);
    if (text !== null) return text;
    const c = parseFloat(cPowerMatch[1]);
    const n = parseInt(cPowerMatch[2]);
    const newCoeff = c / (n + 1);
    return renderPolynomial([{ exps: [n + 1], coeff: coefficientTexts([newCoeff])[0] }], [varName]);
  }

  // c*x pattern
  const cxMatch = trimmed.match(new RegExp(`^([\\d.]+)\\*?${varName}$`));
  if (cxMatch) {
    const text = powerRuleText(cxMatch[1], 2, varName);
    if (text !== null) return text;
    const c = parseFloat(cxMatch[1]);
    const newCoeff = c / 2;
    return renderPolynomial([{ exps: [2], coeff: coefficientTexts([newCoeff])[0] }], [varName]);
  }

  // sin(x) -> -cos(x)
  if (trimmed === `sin(${varName})`) return `-cos(${varName})`;

  // cos(x) -> sin(x)
  if (trimmed === `cos(${varName})`) return `sin(${varName})`;

  // exp(x) -> exp(x)
  if (trimmed === `exp(${varName})`) return `exp(${varName})`;

  // 1/x -> log(abs(x)) (shared with symbolicIntegral)
  if (trimmed === `1/${varName}`) return antiderivativeReciprocal(varName);

  // Fall back: return integral notation
  return `integral(${trimmed}, ${varName})`;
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

/**
 * Compute a limit of an expression at a finite point or at infinity.
 *
 * Direct evaluation comes first. A quotient `N/D` that is 0/0 or c/0 at the point then takes
 * L'Hopital's rule with symbolic derivatives (see {@link quotientLimit}): up to 8 steps, with a
 * check of a finite result against a sample, and `+-Infinity` for a pole. Every other
 * expression (and the inf/inf form) is sampled at distances 1e-4 to 1e-10 from the point: the
 * sample sequence gives `+-Infinity` when its values grow without bound, 0 when they fall in size
 * by 2 times or more at each step (`x*log(x)` at 0+), `NaN` when they change sign twice or more
 * without falling in size (`sin(1/x)` at 0+), otherwise the value at which two successive samples
 * differ least. A limit at +-Infinity is sampled at 1e2 to 1e8.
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

  // For infinity limits
  if (value === Infinity) {
    const vals = [1e2, 1e4, 1e6, 1e8].map((v) => evalAt(expr, varName, v));
    if (vals.every((v) => isFinite(v)) && Math.abs(vals[3] - vals[2]) < 1e-6) {
      return vals[3];
    }
    if (vals[3] > 1e100) return Infinity;
    if (vals[3] < -1e100) return -Infinity;
    return vals[3];
  }

  if (value === -Infinity) {
    const vals = [-1e2, -1e4, -1e6, -1e8].map((v) => evalAt(expr, varName, v));
    if (vals.every((v) => isFinite(v)) && Math.abs(vals[3] - vals[2]) < 1e-6) {
      return vals[3];
    }
    if (vals[3] > 1e100) return Infinity;
    if (vals[3] < -1e100) return -Infinity;
    return vals[3];
  }

  // Try direct evaluation first
  try {
    const direct = evalAt(expr, varName, value);
    if (isFinite(direct) && !isNaN(direct)) return direct;
  } catch {
    // Fall through to numerical approach
  }

  // L'Hopital's rule for a 0/0 or c/0 quotient
  const byRule = quotientLimit(expr, varName, value, dir);
  if (byRule !== undefined) return byRule;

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
    const valid = vals.filter((v) => isFinite(v) && !isNaN(v));
    if (valid.length === 0) return NaN;
    if (valid.length === 1) return valid[0];
    const last = valid[valid.length - 1];
    // Values that fall in size by a factor of 2 or more at every step go to 0: the nearest
    // sample is only the size of the function at 1e-10 (x*log(x) gives -2.3e-9 there).
    if (
      valid.length >= 3 &&
      valid.every(
        (v, i) =>
          v !== 0 &&
          (i === 0 || LIMIT_VANISHING_STEP_FACTOR * Math.abs(v) <= Math.abs(valid[i - 1]))
      )
    ) {
      return 0;
    }
    // Values that change sign twice or more and do not fall in size oscillate: no limit.
    const largest = Math.max(...valid.map(Math.abs));
    let signChanges = 0;
    for (let i = 1; i < valid.length; i++) if (valid[i] * valid[i - 1] < 0) signChanges++;
    if (
      signChanges >= 2 &&
      Math.max(Math.abs(last), Math.abs(valid[valid.length - 2])) >=
        LIMIT_OSCILLATION_SIZE_RATIO * largest
    ) {
      return NaN;
    }
    // Values that grow at every step, by 100 times in all and at least 2 times in the last
    // step, diverge: the limit is infinite, and the last sample is only its size at 1e-10.
    if (
      valid.length >= 3 &&
      valid.every((v, i) => i === 0 || Math.abs(v) > Math.abs(valid[i - 1])) &&
      Math.abs(last) >= 100 * Math.abs(valid[0]) &&
      Math.abs(last) >= 2 * Math.abs(valid[valid.length - 2])
    ) {
      return last > 0 ? Infinity : -Infinity;
    }
    // Values that move by one sign at every step, with steps that do not shrink, diverge
    // (log(x) moves by -4.6 for each factor of 100). A convergent sequence has shrinking steps.
    if (valid.length >= 3) {
      const d = valid.slice(1).map((v, i) => v - valid[i]);
      const oneSign = d.every((s) => s > 0) || d.every((s) => s < 0);
      const notShrinking = d.every(
        (s, i) => i === 0 || Math.abs(s) >= LIMIT_DIVERGENT_STEP_RATIO * Math.abs(d[i - 1])
      );
      const large = Math.abs(d[d.length - 1]) >= LIMIT_DIVERGENT_STEP_SIZE * Math.abs(last);
      if (oneSign && notShrinking && large) return d[0] > 0 ? Infinity : -Infinity;
    }
    // Converged values: take the sample that differs least from the one before it. The last
    // sample is not safe, because a difference of two close values (1 - cos(h)) rounds to 0.
    let best = valid.length - 1;
    let bestDiff = Math.abs(valid[best] - valid[best - 1]);
    for (let i = valid.length - 2; i >= 1; i--) {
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
 * Returns an array of partial derivative values at the given point.
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param scope - Variable values at which to evaluate
 * @returns Array of partial derivative values
 *
 * @example
 * gradientSymbolic('x^2 + y^2', ['x', 'y'], { x: 3, y: 4 }) // => [6, 8]
 */
export function gradientSymbolic(expr: string, vars: string[], scope: Record<string, f64>): f64[] {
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
