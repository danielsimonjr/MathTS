/**
 * Symbolic CAS (Computer Algebra System) Functions
 *
 * Provides 28 symbolic/semi-symbolic math functions for calculus, transforms,
 * series expansions, equation solving, and advanced algebra. Functions work
 * with expression strings and use numerical evaluation via the expression
 * evaluator when symbolic approaches are not feasible.
 *
 * Categories:
 * - Calculus (8): integrate, limit, partialDerivative, directionalDerivative,
 *   gradientSymbolic, jacobian, laplacian, divergence
 * - Transforms (4): laplace, inverseLaplace, fourierSeries, zTransform
 * - Series (4): taylor, multivariateTaylor, series, seriesCoefficient
 * - Solver (4): solve, implicitDiff, summation, symbolicProduct
 * - Advanced (8): assume, asymptotic, groebnerBasis, minimalPolynomial,
 *   toRadicals, piecewise, odeGeneral, curl
 * - Batch CAS (4): simplify, derivative, expand, factor — with worker fan-out
 *   for arrays of length ≥ 16 (Slice 5.14).
 *
 * @packageDocumentation
 */

import { parse, evaluate, compileExpr } from '../../factories/evaluate.js';
import { euclidSnap } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
} from '../../typed/polynomial/ideal.js';
// Real polynomial/rational CAS engines — casExpand/casFactor delegate to these
// (they were formerly crude string-manipulation stubs).
import {
  expand as algebraExpand,
  factor as algebraFactor,
  polyder,
  polynomialGCD,
  polynomialQuotient,
} from '../../typed/algebra.js';

import { Complex } from '@danielsimonjr/mathts-core';
import {
  derivative as factoryDerivative,
  simplify as factorySimplify,
} from '../../factories/index.js';
import { antiderivativeReciprocal } from '../integration/antiderivative.js';
import { tryPolynomialCanonicalForm } from '../../typed/polynomial/canonical-form.js';
import { solveElementary } from '../equation-solving/elementary-solve.js';
import { PolynomialSizeError } from '../../typed/polynomial/size-limits.js';
import {
  type AstNode,
  MAX_POLYNOMIAL_DEGREE,
  PolynomialDegreeError,
  callName,
  constantValue,
  containsSymbol,
  operatorName,
  parseTree,
  polynomialCoefficients,
} from './syntax-tree.js';
import { closedFormRoots, snapRoot } from '../equation-solving/closed-form-roots.js';
import { coefficientTexts, renderPolynomial } from '../../typed/polynomial/render.js';
import { gcdNumber } from '@danielsimonjr/mathts-core/internal';
import { realRoots } from '../../typed/polynomial/real-roots.js';
import { jetCoefficients, jetValueIsZero } from '../series/taylor-jet.js';
import {
  exactLinearRoot,
  exactLinearText,
  exactQuadraticRoots,
  powerRuleText,
} from '../equation-solving/exact-roots.js';
import { quadValue } from '../../numeric/quadrature/adaptive-quad.js';
import { numericJacobian, type VectorField } from '../../numeric/root-finding/numeric-jacobian.js';
import { findRoot } from '../../typed/numeric.js';
import { NoClosedFormError } from './no-closed-form.js';

/**
 * The errors that a CAS function throws for a polynomial of a degree above 1000
 * (`PolynomialDegreeError`) or with more than 10000 terms (`PolynomialSizeError`). Both are a
 * `RangeError`.
 */
export { PolynomialDegreeError, PolynomialSizeError };

/** The error that `laplace` and `inverseLaplace` throw for an input outside their rules. */
export { NoClosedFormError };

// =============================================================================
// Type Aliases
// =============================================================================

type f64 = number;
type MathNode = ReturnType<typeof parse>;

// =============================================================================
// Internal Helpers
// =============================================================================

/**
 * Helper to safely evaluate a pure numeric expression string.
 * This function avoids `new Function` and uses a simple recursive-descent
 * parser to compute the result of basic arithmetic safely.
 */
function _evalNumeric(exprStr: string): string | undefined {
  let pos = 0;
  const s = exprStr.replace(/\s+/g, '');
  const parseExpr = (): number => {
    let val = parseTerm();
    while (pos < s.length) {
      if (s[pos] === '+') {
        pos++;
        val += parseTerm();
      } else if (s[pos] === '-') {
        pos++;
        val -= parseTerm();
      } else break;
    }
    return val;
  };
  const parseTerm = (): number => {
    let val = parseFactor();
    while (pos < s.length) {
      if (s[pos] === '*') {
        pos++;
        val *= parseFactor();
      } else if (s[pos] === '/') {
        pos++;
        val /= parseFactor();
      } else break;
    }
    return val;
  };
  const parseFactor = (): number => {
    let val = parseBase();
    if (pos < s.length && s[pos] === '^') {
      pos++;
      val = Math.pow(val, parseFactor());
    }
    return val;
  };
  const parseBase = (): number => {
    if (s[pos] === '+') {
      pos++;
      return parseBase();
    }
    if (s[pos] === '-') {
      pos++;
      return -parseBase();
    }
    if (s[pos] === '(') {
      pos++;
      const val = parseExpr();
      if (s[pos] === ')') pos++;
      return val;
    }
    const start = pos;
    while (pos < s.length && /[\d.]/.test(s[pos])) pos++;
    if (start === pos) throw new Error();
    return parseFloat(s.substring(start, pos));
  };
  try {
    const val = parseExpr();
    if (pos === s.length && typeof val === 'number' && isFinite(val)) {
      return String(val);
    }
  } catch {
    // ignore parse errors
  }
  return undefined;
}

/**
 * Evaluate an expression with a single variable binding.
 */
function evalAt(expr: string, varName: string, value: f64): f64 {
  return evaluate(expr, { [varName]: value }) as f64;
}

/**
 * Compile `expr` once and return a single-variable evaluator.
 *
 * Compilation is lazy (first call) so syntax errors surface at evaluation time,
 * exactly as with {@link evalAt}; callers that wrap evaluation in try/catch keep
 * their behaviour. Uses the same engine and scope as `evaluate`.
 */
function compileAt(expr: string, varName: string): (x: f64) => f64 {
  let compiled: ReturnType<typeof compileExpr> | undefined;
  return (x: f64): f64 => {
    compiled ??= compileExpr(expr);
    return compiled.evaluate({ [varName]: x }) as f64;
  };
}

/**
 * Evaluate an expression with a scope of variable bindings.
 */
function evalWith(expr: string, scope: Record<string, f64>): f64 {
  return evaluate(expr, scope) as f64;
}

/**
 * Compute the kth numerical derivative of expr at x0 using finite differences.
 * Uses central differences with Richardson extrapolation for accuracy.
 */
function numericalDerivative(
  expr: string,
  varName: string,
  x0: f64,
  k: number,
  h: f64 = 1e-4,
  scope?: Record<string, f64>
): f64 {
  if (k === 0) {
    const s = scope ? { ...scope, [varName]: x0 } : { [varName]: x0 };
    return evalWith(expr, s);
  }

  // Central difference for 1st derivative, then recurse
  const baseScope = scope ? { ...scope } : {};
  const compiled = compileExpr(expr);
  const evalPoint = (x: f64): f64 => {
    return compiled.evaluate({ ...baseScope, [varName]: x }) as f64;
  };

  if (k === 1) {
    // 4th-order central difference
    const fp2 = evalPoint(x0 + 2 * h);
    const fp1 = evalPoint(x0 + h);
    const fm1 = evalPoint(x0 - h);
    const fm2 = evalPoint(x0 - 2 * h);
    return (-fp2 + 8 * fp1 - 8 * fm1 + fm2) / (12 * h);
  }

  // Higher derivatives: recurse
  const deriv1 = numericalDerivative(expr, varName, x0 + h, k - 1, h, scope);
  const deriv2 = numericalDerivative(expr, varName, x0 - h, k - 1, h, scope);
  return (deriv1 - deriv2) / (2 * h);
}

/** The contour sum starts with at least this many points. */
const CONTOUR_MIN_POINTS = 64;
/** The contour sum doubles its points up to this many. */
const CONTOUR_MAX_POINTS = 4096;
/** Two successive contour sums agree when they differ by at most this fraction of max|f|. */
const CONTOUR_TOLERANCE = 1e-13;
/** The contour radii, tried in order while the sum does not converge. */
const CONTOUR_RADII = [0.5, 0.25, 0.125];

/**
 * Taylor coefficients a_0..a_n of expr around x0 via the Cauchy integral on the circle
 * |z - x0| = r, discretized at N roots of unity:
 *
 *   a_k = (1 / (N * r^k)) * sum_{j=0}^{N-1} Re[ f(z_j) * e^{-2*pi*i*j*k/N} ]
 *   where z_j = x0 + r * e^{2*pi*i*j/N}
 *
 * The sum aliases: a_k also receives a_(k+N) * r^N + .... So N doubles (from
 * {@link CONTOUR_MIN_POINTS}) until two successive sums agree to {@link CONTOUR_TOLERANCE}
 * times max|f| on the contour. At {@link CONTOUR_MAX_POINTS} the radius halves (a
 * singularity is near the contour). A coefficient below its rounding size,
 * CONTOUR_TOLERANCE * max|f| / r^k, is 0. The last tier of {@link taylorCoefficients}.
 */
function contourTaylorCoefficients(expr: string, varName: string, x0: f64, n: number): f64[] {
  const compiled = compileExpr(expr);
  const sum = (N: number, r: f64): { a: f64[]; fmax: f64 } => {
    const fRe = new Array<f64>(N);
    const fIm = new Array<f64>(N);
    let fmax = 0;
    for (let j = 0; j < N; j++) {
      const ang = (2 * Math.PI * j) / N;
      const z = new Complex(x0 + r * Math.cos(ang), r * Math.sin(ang));
      const val = compiled.evaluate({ [varName]: z }) as Complex | f64;
      fRe[j] = typeof val === 'number' ? val : val.re;
      fIm[j] = typeof val === 'number' ? 0 : val.im;
      fmax = Math.max(fmax, Math.hypot(fRe[j], fIm[j]));
    }
    const a: f64[] = new Array(n + 1);
    for (let k = 0; k <= n; k++) {
      let sRe = 0;
      for (let j = 0; j < N; j++) {
        const ang = (-2 * Math.PI * ((j * k) % N)) / N;
        sRe += fRe[j] * Math.cos(ang) - fIm[j] * Math.sin(ang);
      }
      a[k] = sRe / (N * Math.pow(r, k));
    }
    return { a, fmax };
  };
  const clean = (a: f64[], fmax: f64, r: f64): f64[] =>
    a.map((c, k) => (Math.abs(c) <= (CONTOUR_TOLERANCE * fmax) / Math.pow(r, k) ? 0 : c));
  const start = Math.max(CONTOUR_MIN_POINTS, 1 << Math.ceil(Math.log2(4 * (n + 1))));
  let last: { a: f64[]; fmax: f64; r: f64 } | null = null;
  for (const r of CONTOUR_RADII) {
    let prev = sum(start, r);
    for (let N = 2 * start; N <= Math.max(CONTOUR_MAX_POINTS, 2 * start); N *= 2) {
      const next = sum(N, r);
      const bound = CONTOUR_TOLERANCE * Math.max(next.fmax, Number.MIN_VALUE);
      const agree = next.a.every((c, k) => Math.abs(c - prev.a[k]) * Math.pow(r, k) <= bound);
      prev = next;
      if (agree) return clean(next.a, next.fmax, r);
    }
    last = { ...prev, r };
  }
  return clean(last!.a, last!.fmax, last!.r);
}

/** The symbolic Taylor pass stops when the text of the current derivative is longer than this. */
const TAYLOR_DERIVATIVE_TEXT_LIMIT = 200;
/** The symbolic Taylor pass gives at most this many orders above zero. */
const TAYLOR_SYMBOLIC_MAX_ORDER = 24;

/**
 * Taylor coefficients a_0..a_k of expr around x0 from symbolic derivatives:
 * a_k = f^(k)(x0) / k!, where f^(k) is the k-th symbolic derivative evaluated at x0.
 *
 * The pass stops early (and returns the coefficients found so far) when a derivative
 * cannot be built or evaluated, when a value is not finite, when the text of the current
 * derivative is longer than {@link TAYLOR_DERIVATIVE_TEXT_LIMIT} characters (the cost of
 * a derivative grows fast with the text, for example exp(sin(x))), or after
 * {@link TAYLOR_SYMBOLIC_MAX_ORDER} orders.
 */
function symbolicTaylorCoefficients(expr: string, varName: string, x0: f64, n: number): f64[] {
  const out: f64[] = [];
  let d = expr;
  for (let k = 0; k <= n && k <= TAYLOR_SYMBOLIC_MAX_ORDER; k++) {
    let v: unknown;
    try {
      v = evalAt(d, varName, x0);
    } catch {
      break;
    }
    if (typeof v !== 'number' || !Number.isFinite(v)) break;
    out.push(v / factorial(k));
    if (k === n || d.length > TAYLOR_DERIVATIVE_TEXT_LIMIT) break;
    try {
      d = _casDerivativeOne(d, varName);
    } catch {
      break;
    }
  }
  return out;
}

/**
 * Taylor coefficients a_0..a_n of expr around x0. a[k] IS the coefficient f^(k)(x0)/k!.
 * Three tiers, in order: jet arithmetic on the syntax tree ({@link jetCoefficients}, exact
 * to rounding, for + - * / ^ and the elementary functions); the symbolic derivatives
 * ({@link symbolicTaylorCoefficients}) for the orders that they give; the contour sum
 * ({@link contourTaylorCoefficients}) for the orders above them.
 */
function taylorCoefficients(expr: string, varName: string, x0: f64, n: number): f64[] {
  const tree = parseTree(expr);
  const jets = tree === null ? null : jetCoefficients(tree, varName, x0, n);
  if (jets !== null) return jets;
  const exact = symbolicTaylorCoefficients(expr, varName, x0, n);
  if (exact.length === n + 1) return exact;
  const contour = contourTaylorCoefficients(expr, varName, x0, n);
  return contour.map((c, k) => (k < exact.length ? exact[k] : c));
}

/**
 * Factorial function for internal use.
 */
function factorial(n: number): f64 {
  if (n <= 1) return 1;
  let r: f64 = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/**
 * Format a number for expression output, handling near-integer and near-zero values.
 */
function formatCoeff(c: f64): string {
  if (Math.abs(c) < 1e-12) return '0';
  return formatCoeffDigits(c);
}

/**
 * The text of a non-zero coefficient, with no floor near 0: a value within 1e-10 of a non-zero
 * integer is that integer, and a small value keeps its digits (`7.647163732e-13`).
 */
function formatCoeffDigits(c: f64): string {
  const nearest = Math.round(c);
  if (nearest !== 0 && Math.abs(c - nearest) < 1e-10) return String(nearest);
  // Show up to 10 significant digits. Only the mantissa loses its trailing zeros: the exponent
  // of `1.605904384e-10` ends in 0 too, and `e-1` is a different number.
  const [mantissa, exponent] = c.toPrecision(10).split('e');
  const digits = mantissa.includes('.') ? mantissa.replace(/\.?0+$/, '') : mantissa;
  return exponent === undefined ? digits : `${digits}e${exponent}`;
}

/**
 * Build a polynomial term string.
 */
function buildTerm(c: f64, varName: string, x0: f64, power: number): string {
  // Each tier of `taylorCoefficients` gives exactly 0 for a coefficient that is rounding noise.
  if (c === 0) return '';
  const cs = formatCoeffDigits(c);
  if (power === 0) return cs;

  const xPart = x0 === 0 ? varName : `(${varName} - ${formatCoeff(x0)})`;
  const xTerm = power === 1 ? xPart : `${xPart}^${power}`;

  if (cs === '1') return xTerm;
  if (cs === '-1') return `-${xTerm}`;
  return `${cs}*${xTerm}`;
}

// =============================================================================
// Variable assumptions store (module-level state)
// =============================================================================

const assumptions: Map<string, Set<string>> = new Map();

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
function unwrapParens(node: AstNode): AstNode {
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

// =============================================================================
// TRANSFORMS (4 functions)
// =============================================================================

/**
 * Laplace transform lookup table.
 * Maps time-domain patterns to s-domain expressions.
 */
interface LaplaceEntry {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, t: string, s: string) => string;
}

const laplaceTable: LaplaceEntry[] = [
  // 1 -> 1/s
  {
    pattern: /^1$/,
    transform: (_m, _t, s) => `1/${s}`,
  },
  // t -> 1/s^2
  {
    pattern: /^__VAR__$/,
    transform: (_m, _t, s) => `1/${s}^2`,
  },
  // t^n -> n!/s^(n+1)
  {
    pattern: /^__VAR__\^(\d+)$/,
    transform: (m, _t, s) => {
      const n = parseInt(m[1]);
      return `${factorial(n)}/${s}^${n + 1}`;
    },
  },
  // exp(-a*t) or exp(a*t)
  {
    pattern: /^exp\((-?[\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `1/(${s} - ${formatCoeff(a)})`;
    },
  },
  // sin(a*t)
  {
    pattern: /^sin\(([\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `${formatCoeff(a)}/(${s}^2 + ${formatCoeff(a * a)})`;
    },
  },
  // cos(a*t)
  {
    pattern: /^cos\(([\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `${s}/(${s}^2 + ${formatCoeff(a * a)})`;
    },
  },
  // sin(t)
  {
    pattern: /^sin\(__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s}^2 + 1)`,
  },
  // cos(t)
  {
    pattern: /^cos\(__VAR__\)$/,
    transform: (_m, _t, s) => `${s}/(${s}^2 + 1)`,
  },
  // exp(t) or exp(-t)
  {
    pattern: /^exp\(__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s} - 1)`,
  },
  {
    pattern: /^exp\(-__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s} + 1)`,
  },
];

type TransformTableEntry = {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, a: string, b: string) => string;
};

/**
 * Walk a transform lookup table: substitute {@code patternVar} into each
 * anchored pattern and return the first matching transform result.
 */
function firstTransformHit(
  trimmed: string,
  patternVar: string,
  table: TransformTableEntry[],
  argA: string,
  argB: string
): string | undefined {
  const escapedVar = patternVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const entry of table) {
    const patternStr = entry.pattern.source.replace(/__VAR__/g, escapedVar);
    const regex = new RegExp(`^${patternStr}$`);
    const match = trimmed.match(regex);
    if (match) {
      return entry.transform(match, argA, argB);
    }
  }
  return undefined;
}

/** One term `c * t^n * exp(alpha*t) * [sin|cos](b*t)` of a time-domain sum. */
interface LaplaceTerm {
  c: f64;
  n: number;
  alpha: f64;
  trig: { fn: 'sin' | 'cos'; b: f64 } | null;
}

/** The highest power of `t` that {@link laplace} reads in one term (its factorial stays finite). */
const LAPLACE_MAX_POWER = 170;

/** `u = a*t + q`: the slope and the offset of the text `u` as a linear function of `t`, or null. */
function linearIn(u: string, t: string): { a: f64; q: f64 } | null {
  try {
    const q = evalAt(u, t, 0);
    const a = evalAt(u, t, 1) - q;
    const scale = Math.max(1, Math.abs(a), Math.abs(q));
    for (const x of [2, 5]) {
      if (!(Math.abs(evalAt(u, t, x) - q - x * a) <= 1e-9 * scale)) return null;
    }
    return Number.isFinite(a) && Number.isFinite(q) ? { a, q } : null;
  } catch {
    return null;
  }
}

/** Multiply `term` by the factor in `node`; false when the factor is outside the supported forms. */
function readLaplaceFactor(node: AstNode, t: string, term: LaplaceTerm): boolean {
  if (!containsSymbol(node, t)) {
    const v = constantValue(node);
    if (v === null) return false;
    term.c *= v;
    return true;
  }
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && readLaplaceFactor(node.content, t, term);
  }
  if (node.type === 'SymbolNode') {
    term.n += 1; // the node holds `t`, and no other symbol (see the test above)
    return true;
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'multiply' && args.length === 2) {
    return readLaplaceFactor(args[0], t, term) && readLaplaceFactor(args[1], t, term);
  }
  if (op === 'divide' && args.length === 2 && !containsSymbol(args[1], t)) {
    const divisor = constantValue(args[1]);
    if (divisor === null || divisor === 0) return false;
    term.c /= divisor;
    return readLaplaceFactor(args[0], t, term);
  }
  if ((op === 'unaryMinus' || op === 'unaryPlus') && args.length === 1) {
    if (op === 'unaryMinus') term.c = -term.c;
    return readLaplaceFactor(args[0], t, term);
  }
  if (op === 'pow' && args.length === 2 && !containsSymbol(args[1], t)) {
    const base = unwrapParens(args[0]);
    const e = constantValue(args[1]);
    if (base.type !== 'SymbolNode' || base.name !== t || e === null) return false;
    if (!Number.isInteger(e) || e < 0) return false;
    term.n += e;
    return true;
  }
  const name = callName(node);
  if (name !== null && node.args?.length === 1) {
    const lin = linearIn(node.args[0].toString(), t);
    if (lin === null) return false;
    if (name === 'exp') {
      term.alpha += lin.a;
      term.c *= Math.exp(lin.q);
      return true;
    }
    if ((name === 'sin' || name === 'cos') && term.trig === null && lin.q === 0 && lin.a !== 0) {
      if (name === 'sin' && lin.a < 0) term.c = -term.c;
      term.trig = { fn: name, b: Math.abs(lin.a) };
      return true;
    }
  }
  return false;
}

/** Split `node` over `+` and `-` into terms (with the sign) and read each; false on any miss. */
function readLaplaceTerms(node: AstNode, t: string, sign: number, out: LaplaceTerm[]): boolean {
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && readLaplaceTerms(node.content, t, sign, out);
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'add' && args.length === 2) {
    return readLaplaceTerms(args[0], t, sign, out) && readLaplaceTerms(args[1], t, sign, out);
  }
  if (op === 'subtract' && args.length === 2) {
    return readLaplaceTerms(args[0], t, sign, out) && readLaplaceTerms(args[1], t, -sign, out);
  }
  if (op === 'unaryMinus' && args.length === 1) {
    return readLaplaceTerms(args[0], t, -sign, out);
  }
  const term: LaplaceTerm = { c: sign, n: 0, alpha: 0, trig: null };
  if (!readLaplaceFactor(node, t, term) || term.n > LAPLACE_MAX_POWER) return false;
  out.push(term);
  return true;
}

/**
 * The text of the Laplace transform of one term, or `''` for a zero term, or null when the term
 * has no rule. With `a = alpha`: `c*n!/(s - a)^(n+1)`, `c*b/((s - a)^2 + b^2)` for `sin(b*t)` and
 * `c*(s - a)/((s - a)^2 + b^2)` for `cos(b*t)`; a power of `t` with a `sin` or `cos` has no rule.
 */
function laplaceTermText(term: LaplaceTerm, s: string): string | null {
  const shift =
    term.alpha === 0
      ? s
      : term.alpha < 0
        ? `(${s} + ${formatPrecise(-term.alpha)})`
        : `(${s} - ${formatPrecise(term.alpha)})`;
  if (term.trig === null) {
    const coeff = formatPrecise(term.c * factorial(term.n));
    if (coeff === '0') return '';
    return `${coeff}/${term.n === 0 ? shift : `${shift}^${term.n + 1}`}`;
  }
  if (term.n !== 0) return null;
  const { fn, b } = term.trig;
  const den = `(${term.alpha === 0 ? `${s}^2` : `${shift}^2`} + ${formatPrecise(b * b)})`;
  if (fn === 'sin') {
    const coeff = formatPrecise(term.c * b);
    return coeff === '0' ? '' : `${coeff}/${den}`;
  }
  const coeff = formatPrecise(term.c);
  if (coeff === '0') return '';
  return `${coeff === '1' ? '' : coeff === '-1' ? '-' : `${coeff}*`}${shift}/${den}`;
}

/** Join the texts of the terms of a sum: skip the empty ones, and write `+ -` as `-`. */
function joinTerms(texts: string[]): string {
  const kept = texts.filter((text) => text !== '');
  return kept.length === 0 ? '0' : kept.join(' + ').replace(/\+ -/g, '- ');
}

/**
 * The Laplace transform of a sum of terms `c * t^n * exp(alpha*t) * [sin|cos](b*t)`, by linearity,
 * the shift theorem and `L{t^n} = n!/s^(n+1)`. Null when any term is outside these forms.
 */
function laplaceOfTerms(trimmed: string, t: string, s: string): string | null {
  const tree = parseTree(trimmed);
  if (tree === null) return null;
  const terms: LaplaceTerm[] = [];
  if (!readLaplaceTerms(tree, t, 1, terms)) return null;
  const texts: string[] = [];
  for (const term of terms) {
    const text = laplaceTermText(term, s);
    if (text === null) return null;
    texts.push(text);
  }
  return joinTerms(texts);
}

/**
 * Compute the Laplace transform of an expression.
 *
 * A table gives the common single forms (constants, `t^n`, `exp(a*t)`, `sin(a*t)`, `cos(a*t)`) in
 * a fixed text. Any other sum of terms `c * t^n * exp(alpha*t)`, `c * exp(alpha*t) * sin(b*t)` and
 * `c * exp(alpha*t) * cos(b*t)` has its transform by linearity and the shift theorem (`n` an integer
 * of 0 or more; `n` must be 0 for `sin` and `cos`). Any other input, such as `t*sin(t)` or
 * `1/t`, throws a {@link NoClosedFormError}.
 *
 * @param expr - Time-domain expression string
 * @param t - Time variable name
 * @param s - Frequency variable name
 * @returns Laplace transform as an expression string
 * @throws NoClosedFormError When the input is outside these forms
 *
 * @example
 * laplace('1', 't', 's')           // => '1/s'
 * laplace('t^2', 't', 's')         // => '2/s^3'
 * laplace('sin(t)', 't', 's')      // => '1/(s^2 + 1)'
 * laplace('exp(-t)', 't', 's')     // => '1/(s + 1)'
 * laplace('t*exp(-t)', 't', 's')   // => '1/(s + 1)^2'
 * laplace('exp(-2*t)*sin(3*t)', 't', 's') // => '3/((s + 2)^2 + 9)'
 */
export function laplace(expr: string, t: string, s: string): string {
  const trimmed = expr.trim();

  const hit = firstTransformHit(trimmed, t, laplaceTable, t, s);
  if (hit !== undefined) {
    return hit;
  }

  // Constant (no t variable)
  if (!trimmed.includes(t)) {
    return `${trimmed}/${s}`;
  }

  const text = laplaceOfTerms(trimmed, t, s);
  if (text === null) throw new NoClosedFormError(`laplace: no closed form for ${trimmed}`);
  return text;
}

/**
 * Inverse Laplace transform lookup table.
 */
interface InverseLaplaceEntry {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, s: string, t: string) => string;
}

const inverseLaplaceTable: InverseLaplaceEntry[] = [
  // 1/s -> 1
  {
    pattern: /^1\/__VAR__$/,
    transform: (_m, _s, _t) => '1',
  },
  // 1/s^2 -> t
  {
    pattern: /^1\/__VAR__\^2$/,
    transform: (_m, _s, t) => t,
  },
  // 1/s^n -> t^(n-1)/(n-1)!
  {
    pattern: /^1\/__VAR__\^(\d+)$/,
    transform: (m, _s, t) => {
      const n = parseInt(m[1]);
      return `${t}^${n - 1}/${factorial(n - 1)}`;
    },
  },
  // 1/(s + a) -> exp(-a*t)
  {
    pattern: /^1\/\(__VAR__ \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => `exp(-${m[1]}*${t})`,
  },
  // 1/(s - a) -> exp(a*t)
  {
    pattern: /^1\/\(__VAR__ - ([\d.]+)\)$/,
    transform: (m, _s, t) => `exp(${m[1]}*${t})`,
  },
  // s/(s^2 + a) -> cos(sqrt(a)*t)
  {
    pattern: /^__VAR__\/\(__VAR__\^2 \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => {
      const a = parseFloat(m[1]);
      const w = Math.sqrt(a);
      return `cos(${formatCoeff(w)}*${t})`;
    },
  },
  // a/(s^2 + a^2) form -> sin(w*t) where a = w
  {
    pattern: /^([\d.]+)\/\(__VAR__\^2 \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => {
      const num = parseFloat(m[1]);
      const den = parseFloat(m[2]);
      const w = Math.sqrt(den);
      // If num == w, this is sin(w*t)
      if (Math.abs(num - w) < 1e-10) {
        return `sin(${formatCoeff(w)}*${t})`;
      }
      return `${formatCoeff(num / w)}*sin(${formatCoeff(w)}*${t})`;
    },
  },
];

/** The highest degree of the denominator that {@link inverseLaplace} inverts as a rational function. */
const INVERSE_LAPLACE_MAX_DEGREE = 4;

/**
 * A number as text with 15 significant digits (an integer without a decimal point), `'0'` for a
 * value that is rounding noise. {@link formatCoeff} keeps 10 digits, which is too few for a pole or
 * a frequency inside `exp(...)` and `cos(...)`: an error of 1e-10 in the argument shows at once.
 */
function formatPrecise(c: f64): string {
  if (Math.abs(c) < 1e-12) return '0';
  if (Math.abs(c - Math.round(c)) <= 1e-13 * Math.max(1, Math.abs(c))) return String(Math.round(c));
  return String(Number(c.toPrecision(15)));
}

/** Divide the dense ascending polynomial `p` by `(s - r)`: the quotient and the remainder `p(r)`. */
function divideByRoot(p: readonly f64[], r: f64): { quotient: f64[]; remainder: f64 } {
  const quotient: f64[] = new Array(Math.max(p.length - 1, 0));
  let carry = 0;
  for (let i = p.length - 1; i >= 1; i--) {
    carry = p[i] + carry * r;
    quotient[i - 1] = carry;
  }
  return { quotient, remainder: p[0] + carry * r };
}

/** The first `count` Taylor coefficients `p^(j)(r)/j!` of the dense ascending polynomial `p`. */
function taylorAt(p: readonly f64[], r: f64, count: number): f64[] {
  const out: f64[] = [];
  let rest: f64[] = [...p];
  for (let j = 0; j < count; j++) {
    if (rest.length === 0) {
      out.push(0);
      continue;
    }
    const { quotient, remainder } = divideByRoot(rest, r);
    out.push(remainder);
    rest = quotient;
  }
  return out;
}

/** `sum |p_i| |r|^i`: the size of the terms that Horner's rule adds for `p(r)`. */
function termMagnitude(p: readonly f64[], r: f64): f64 {
  let total = 0;
  for (let i = p.length - 1; i >= 0; i--) total = total * Math.abs(r) + Math.abs(p[i]);
  return total;
}

/** The value of the dense ascending polynomial `p` at the complex point `re + im*i`. */
function complexHorner(p: readonly f64[], re: f64, im: f64): [f64, f64] {
  let vr = 0;
  let vi = 0;
  for (let i = p.length - 1; i >= 0; i--) {
    const nextRe = vr * re - vi * im + p[i];
    vi = vr * im + vi * re;
    vr = nextRe;
  }
  return [vr, vi];
}

/** The dense ascending coefficients of `node` as a polynomial in `s`, or null. */
function densePolynomialIn(node: AstNode, s: string): f64[] | null {
  try {
    return readPolynomial(node.toString(), s);
  } catch {
    return null;
  }
}

/** A coefficient times a product of factors, as text; `''` when the coefficient is noise. */
function productText(c: f64, factors: string[]): string {
  const coeff = formatPrecise(c);
  if (coeff === '0') return '';
  if (factors.length === 0) return coeff;
  const product = factors.join('*');
  return coeff === '1' ? product : coeff === '-1' ? `-${product}` : `${coeff}*${product}`;
}

/** One term `coef/(s - pole)^k` of a partial fraction. */
interface PoleTerm {
  pole: f64;
  k: number;
  coef: f64;
}

/**
 * The inverse Laplace transform of `sign * N(s)/D(s)`, for polynomials `N` and `D` in `s` with
 * `deg N < deg D <= 4`, as the text of a function of `t`; null when the fraction is outside that
 * form (see {@link inverseLaplace}).
 *
 * `D` splits into its real roots with their multiplicities and at most one conjugate pair of simple
 * complex roots. A real root `r` of multiplicity `m` gives `sum_k A_k t^(k-1)/(k-1)! e^(r t)`,
 * where `A_k` is the `(m - k)`-th Taylor coefficient at `r` of `N/Q` and `Q = D/(s - r)^m` (dense
 * polynomial arithmetic, no sampling). A simple pair `a +- b*i` with residue `R` at `a + b*i` gives
 * `2 e^(a t) (Re R cos(b t) - Im R sin(b t))`. The partial fractions are checked against `N/D`
 * at three points, so a multiplicity that the root finder got wrong gives null, never a wrong text.
 */
/** True when `node` is `N/D` with `N` and `D` polynomials in `s` (finite real coefficients). */
function isPolynomialQuotient(node: AstNode, s: string): boolean {
  const root = unwrapParens(node);
  if (operatorName(root) !== 'divide' || root.args?.length !== 2) return false;
  return densePolynomialIn(root.args[0], s) !== null && densePolynomialIn(root.args[1], s) !== null;
}

/** Two real poles closer than this fraction of max(1, |pole|) are too close to separate. */
const INVERSE_LAPLACE_ROOT_SEPARATION = 1e-6;

/**
 * The distinct real roots of the polynomial `coefficients` (constant first), or null when the
 * Sturm sequence fails or two roots are closer than {@link INVERSE_LAPLACE_ROOT_SEPARATION}.
 */
function separatedRealRoots(coefficients: f64[]): f64[] | null {
  let distinct: f64[];
  try {
    distinct = sturmRoots(coefficients);
  } catch {
    return null;
  }
  const sorted = [...distinct].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) {
    const size = Math.max(Math.abs(sorted[i]), Math.abs(sorted[i - 1]), 1);
    if (sorted[i] - sorted[i - 1] <= INVERSE_LAPLACE_ROOT_SEPARATION * size) return null;
  }
  return distinct;
}

/**
 * True when `node` is a quotient of two polynomials in `s` whose denominator has two real poles
 * too close to separate. The sampled table of {@link inverseLaplaceTransform} cannot see such a
 * pair: at its sample points `1/(s^2-1e-14)` equals `1/s^2` to 15 digits.
 */
function hasInseparablePoles(node: AstNode, s: string): boolean {
  if (!isPolynomialQuotient(node, s)) return false;
  const denominator = densePolynomialIn(unwrapParens(node).args![1], s);
  return denominator !== null && denominator.length > 2 && separatedRealRoots(denominator) === null;
}

function inverseLaplaceRational(node: AstNode, s: string, t: string, sign: number): string | null {
  const root = unwrapParens(node);
  if (operatorName(root) !== 'divide' || root.args?.length !== 2) return null;
  const numerator = densePolynomialIn(root.args[0], s);
  const denominator = densePolynomialIn(root.args[1], s);
  if (numerator === null || denominator === null) return null;
  const degree = denominator.length - 1;
  if (degree < 1 || degree > INVERSE_LAPLACE_MAX_DEGREE || numerator.length - 1 >= degree) {
    return null;
  }
  if (numerator.every((c) => c === 0)) return '0';
  const lead = denominator[degree];
  const D = denominator.map((c) => c / lead);
  const N = numerator.map((c) => (sign * c) / lead);

  // The real roots that the Sturm sequence separates, each with its multiplicity. Two of them
  // closer than INVERSE_LAPLACE_ROOT_SEPARATION (relative to their size) are past the accuracy of
  // the multiplicity test, so the transform keeps its marker: merging them read the two poles
  // +-1e-7 of 1/(s^2-1e-14) as one.
  const distinct = separatedRealRoots(denominator);
  if (distinct === null) return null;
  let probe: f64[] = [...D];
  const real: Array<{ r: f64; m: number }> = [];
  for (const found of distinct) {
    let m = 0;
    for (;;) {
      const { quotient, remainder } = divideByRoot(probe, found);
      if (probe.length < 2 || !(Math.abs(remainder) <= 1e-9 * termMagnitude(probe, found))) break;
      probe = quotient;
      m++;
    }
    if (m === 0) return null;
    // A root of multiplicity m is only good to about eps^(1/m) in D, but it is a simple root of the
    // (m-1)-th derivative of D: polish it there.
    let flat: f64[] = D;
    for (let i = 1; i < m; i++) flat = flat.slice(1).map((c, j) => c * (j + 1));
    real.push({ r: m === 1 ? found : polishRoot(flat, found), m });
  }
  let rest: f64[] = [...D];
  for (const { r, m } of real) {
    for (let i = 0; i < m; i++) rest = divideByRoot(rest, r).quotient;
  }
  // What is left after the real roots: a constant, or one quadratic with a negative discriminant.
  let pair: { re: f64; im: f64 } | null = null;
  if (rest.length === 3) {
    const discriminant = rest[1] * rest[1] - 4 * rest[2] * rest[0];
    if (!(discriminant < -1e-12 * (rest[1] * rest[1] + Math.abs(4 * rest[2] * rest[0]))))
      return null;
    pair = { re: -rest[1] / (2 * rest[2]), im: Math.sqrt(-discriminant) / (2 * rest[2]) };
  } else if (rest.length !== 1) {
    return null;
  }

  // Partial fractions.
  const terms: PoleTerm[] = [];
  for (const { r, m } of real) {
    let Q: f64[] = [...D];
    for (let i = 0; i < m; i++) Q = divideByRoot(Q, r).quotient;
    const nT = taylorAt(N, r, m);
    const qT = taylorAt(Q, r, m);
    if (!(Math.abs(qT[0]) > 1e-12 * termMagnitude(Q, r))) return null;
    const g: f64[] = [];
    for (let j = 0; j < m; j++) {
      let acc = nT[j];
      for (let i = 1; i <= j; i++) acc -= qT[i] * g[j - i];
      g.push(acc / qT[0]);
    }
    for (let k = 1; k <= m; k++) terms.push({ pole: r, k, coef: g[m - k] });
  }
  let residue: [f64, f64] | null = null;
  if (pair !== null) {
    const slope = D.slice(1).map((c, i) => c * (i + 1));
    const [nr, ni] = complexHorner(N, pair.re, pair.im);
    const [dr, di] = complexHorner(slope, pair.re, pair.im);
    if (!(dr * dr + di * di > 0)) return null;
    const q = new Complex(nr, ni).divide(new Complex(dr, di));
    residue = [q.re, q.im];
  }

  // Check: the partial fractions must equal N/D at three real points to the right of every pole.
  const rightmost = Math.max(pair?.re ?? -Infinity, ...real.map((p) => p.r));
  for (const offset of [1.5, 2.5, 4.1]) {
    const x = rightmost + offset;
    const want = polynomialValue(N, x) / polynomialValue(D, x);
    let got = 0;
    let size = Math.abs(want);
    for (const { pole, k, coef } of terms) {
      const term = coef / (x - pole) ** k;
      got += term;
      size += Math.abs(term);
    }
    if (pair !== null && residue !== null) {
      const dx = x - pair.re;
      const term = (2 * (residue[0] * dx - residue[1] * pair.im)) / (dx * dx + pair.im * pair.im);
      got += term;
      size += Math.abs(term);
    }
    if (!(Math.abs(got - want) <= 1e-8 * size)) return null;
  }

  // The time-domain text.
  const texts: string[] = [];
  for (const { pole, k, coef } of terms) {
    const factors: string[] = [];
    if (k === 2) factors.push(t);
    else if (k > 2) factors.push(`${t}^${k - 1}`);
    if (pole !== 0) factors.push(`exp(${formatPrecise(pole)}*${t})`);
    texts.push(productText(coef / factorial(k - 1), factors));
  }
  if (pair !== null && residue !== null) {
    const grow = pair.re === 0 ? [] : [`exp(${formatPrecise(pair.re)}*${t})`];
    const angle = formatPrecise(pair.im);
    texts.push(productText(2 * residue[0], [...grow, `cos(${angle}*${t})`]));
    texts.push(productText(-2 * residue[1], [...grow, `sin(${angle}*${t})`]));
  }
  return joinTerms(texts);
}

/** The value of the dense ascending polynomial `p` at `x`. */
function polynomialValue(p: readonly f64[], x: f64): f64 {
  let v = 0;
  for (let i = p.length - 1; i >= 0; i--) v = v * x + p[i];
  return v;
}

/** Split `node` over `+` and `-`, and invert each fraction; false when one is outside the form. */
function inverseLaplaceSum(
  node: AstNode,
  s: string,
  t: string,
  sign: number,
  out: string[]
): boolean {
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && inverseLaplaceSum(node.content, s, t, sign, out);
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'add' && args.length === 2) {
    return (
      inverseLaplaceSum(args[0], s, t, sign, out) && inverseLaplaceSum(args[1], s, t, sign, out)
    );
  }
  if (op === 'subtract' && args.length === 2) {
    return (
      inverseLaplaceSum(args[0], s, t, sign, out) && inverseLaplaceSum(args[1], s, t, -sign, out)
    );
  }
  if (op === 'unaryMinus' && args.length === 1) return inverseLaplaceSum(args[0], s, t, -sign, out);
  const text = inverseLaplaceRational(node, s, t, sign);
  if (text === null) return false;
  out.push(text);
  return true;
}

/**
 * Compute the inverse Laplace transform of an expression.
 *
 * Three steps, in this order. (1) A table gives the common fractions in a fixed text (`1/s`,
 * `1/(s + a)`, `1/(s - a)`, `s/(s^2 + a)`, ...), written with the spacing shown. (2) A sum of
 * fractions `N(s)/D(s)` with polynomials `N` and `D` of `deg N < deg D <= 4` is inverted by partial
 * fractions: `D` may have any real roots, repeated ones included, and one simple pair of complex
 * roots (`1/(s+1)^2` gives `t*exp(-1*t)`, `1/(s^2 + 2*s + 5)` gives `0.5*exp(-1*t)*sin(2*t)`). A
 * repeated complex pair (`1/(s^2+1)^2`) is outside this step. (3) The lookup table of
 * {@link inverseLaplaceTransform} gives the other forms it knows. Any other input throws a
 * {@link NoClosedFormError}.
 *
 * @param expr - Frequency-domain expression string
 * @param s - Frequency variable name
 * @param t - Time variable name
 * @returns Inverse Laplace transform as an expression string
 * @throws NoClosedFormError When no step gives a closed form
 *
 * @example
 * inverseLaplace('1/s', 's', 't')         // => '1'
 * inverseLaplace('1/(s + 1)', 's', 't')   // => 'exp(-1*t)'
 * inverseLaplace('1/(s+1)^2', 's', 't')   // => 't*exp(-1*t)'
 */
export function inverseLaplace(expr: string, s: string, t: string): string {
  const trimmed = expr.trim();

  const hit = firstTransformHit(trimmed, s, inverseLaplaceTable, s, t);
  if (hit !== undefined) {
    return hit;
  }

  const tree = parseTree(trimmed);
  if (tree !== null) {
    const texts: string[] = [];
    if (inverseLaplaceSum(tree, s, t, 1, texts)) return joinTerms(texts);
    // A quotient of two polynomials in `s` belongs to the exact reader. When it refuses (poles
    // too close to separate), the sampled table must not answer: it reads 1/(s^2-1e-14) as 1/s^2.
    if (isPolynomialQuotient(tree, s)) throw noInverse(trimmed);
  }

  try {
    return inverseLaplaceTransform(trimmed, s, t);
  } catch {
    // Not in the lookup table either.
  }

  throw noInverse(trimmed);
}

/** The error of `inverseLaplace` for an input that no step inverts. */
function noInverse(expr: string): NoClosedFormError {
  return new NoClosedFormError(`inverseLaplace: no closed form for ${expr}`);
}

/**
 * Compute Fourier series coefficients of a periodic function.
 *
 * Computes a0, an, bn coefficients for the Fourier series representation:
 * f(x) ~ a0/2 + sum_{k=1}^{n} [a_k cos(k*x) + b_k sin(k*x)]
 *
 * Assumes period 2*pi. Coefficients computed numerically.
 *
 * @param expr - Expression string (function of varName)
 * @param varName - Variable name
 * @param n - Number of harmonics
 * @returns Object with a0, an[], bn[] coefficients
 *
 * @example
 * fourierSeries('x', 'x', 3)
 * // => { a0: 0, an: [0, 0, 0], bn: [-2, 1, -0.667] } (approx)
 */
export function fourierSeries(
  expr: string,
  varName: string,
  n: number
): { a0: f64; an: f64[]; bn: f64[] } {
  const N = 1000; // integration points
  const dx = (2 * Math.PI) / N;

  // Sample f once; every harmonic reuses the same N values.
  const f = compileAt(expr, varName);
  const xs = new Float64Array(N);
  const fs = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    xs[i] = -Math.PI + i * dx;
    fs[i] = f(xs[i]);
  }

  // a0 = (1/pi) * integral from -pi to pi of f(x) dx
  let a0Sum: f64 = 0;
  for (let i = 0; i < N; i++) a0Sum += fs[i];
  const a0 = (a0Sum * dx) / Math.PI;

  const an: f64[] = [];
  const bn: f64[] = [];

  for (let k = 1; k <= n; k++) {
    let akSum: f64 = 0;
    let bkSum: f64 = 0;
    for (let i = 0; i < N; i++) {
      akSum += fs[i] * Math.cos(k * xs[i]);
      bkSum += fs[i] * Math.sin(k * xs[i]);
    }
    an.push((akSum * dx) / Math.PI);
    bn.push((bkSum * dx) / Math.PI);
  }

  return { a0, an, bn };
}

/**
 * Compute the Z-transform of a sequence expression.
 *
 * Uses table-based lookup for common sequences.
 *
 * @param expr - Expression in terms of n (sequence element)
 * @param n - Sequence index variable
 * @param z - Z-domain variable
 * @returns Z-transform as an expression string
 *
 * @example
 * zTransform('1', 'n', 'z')       // => 'z/(z - 1)'
 * zTransform('n', 'n', 'z')       // => 'z/(z - 1)^2'
 */
export function zTransform(expr: string, n: string, z: string): string {
  const trimmed = expr.trim();

  // delta[n] or 1 when considered as unit step conceptually
  if (trimmed === '1') return `${z}/(${z} - 1)`;

  // n -> z/(z-1)^2
  if (trimmed === n) return `${z}/(${z} - 1)^2`;

  // a^n
  const anMatch = trimmed.match(
    new RegExp(`^([\\d.]+)\\^${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`)
  );
  if (anMatch) {
    const a = anMatch[1];
    return `${z}/(${z} - ${a})`;
  }

  return `Z{${trimmed}}(${z})`;
}

// =============================================================================
// SERIES (4 functions)
// =============================================================================

/**
 * The center of an expansion as a finite real number: a BigNumber or a Fraction is its value,
 * and a Complex with a zero imaginary part is its real part.
 *
 * @throws TypeError for a Complex off the real line or a value that is not a finite number
 */
function realCenter(fnName: string, x0: unknown): f64 {
  let v: unknown = x0;
  if (v instanceof Complex) {
    if (v.im !== 0) throw new TypeError(`${fnName}: the center must be real, got ${v.toString()}`);
    v = v.re;
  }
  const n = Number(v);
  if (!Number.isFinite(n)) throw new TypeError(`${fnName}: the center must be a finite number`);
  return n;
}

/**
 * Compute the Taylor series expansion of an expression around a point.
 *
 * The coefficients come from three tiers (see {@link taylorCoefficients}). First, power-series
 * arithmetic on the syntax tree handles + - * / ^ and exp, log, sqrt, sin, cos, tan, sinh,
 * cosh, tanh, asin, acos and atan, so `1/(1-x)` has the coefficients 1, 1, 1, ... at any
 * order. Next, symbolic derivatives evaluated at x0 (f^(k)(x0) / k!) give the coefficients of
 * other functions up to order 24. Last, the Cauchy integral on a complex contour around x0
 * fills the remaining orders; it doubles its points until the sum converges. A coefficient
 * that is rounding noise is left out; a small true coefficient (1/15!) stays.
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion (default 0, i.e., Maclaurin series)
 * @param n - Order of expansion (default 5)
 * @returns Taylor polynomial as an expression string
 * @throws TypeError when `x0` is not a finite real number (a BigNumber or Fraction is accepted)
 *
 * @example
 * taylor('sin(x)', 'x', 0, 5)  // => 'x - 0.1666666667*x^3 + 0.008333333333*x^5'
 * taylor('exp(x)', 'x', 0, 4)  // => '1 + x + 0.5*x^2 + 0.1666666667*x^3 + 0.04166666667*x^4'
 */
export function taylor(expr: string, varName: string, x0: f64 = 0, n: number = 5): string {
  x0 = realCenter('taylor', x0);
  const coeffs = taylorCoefficients(expr, varName, x0, n);

  const terms = coeffs.map((c, k) => buildTerm(c, varName, x0, k)).filter(Boolean);

  return terms.join(' + ').replace(/\+ -/g, '- ') || '0';
}

/**
 * Compute a multivariate Taylor expansion.
 *
 * Returns first-order (linear) approximation for multiple variables:
 * f(x0) + sum_i df/dx_i * (x_i - x0_i) + ...
 *
 * @param expr - Expression string
 * @param vars - Variable names
 * @param x0 - Center point values
 * @param n - Order (currently supports order 1)
 * @returns Taylor approximation as expression string
 *
 * @example
 * multivariateTaylor('x*y', ['x', 'y'], [1, 1], 1) // => '1 + (x - 1)*y0 + (y - 1)*x0'
 */
export function multivariateTaylor(expr: string, vars: string[], x0: f64[], n: number = 1): string {
  if (vars.length !== x0.length) {
    throw new Error('vars and x0 must have the same length');
  }

  const scope: Record<string, f64> = {};
  for (let i = 0; i < vars.length; i++) {
    scope[vars[i]] = x0[i];
  }

  // f(x0)
  const f0 = evalWith(expr, scope);
  const terms: string[] = [formatCoeff(f0)];

  if (n >= 1) {
    // First-order terms
    for (let i = 0; i < vars.length; i++) {
      const pd = partialDerivative(expr, vars[i], scope);
      if (Math.abs(pd) < 1e-12) continue;
      const xPart = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
      terms.push(`${formatCoeff(pd)}*${xPart}`);
    }
  }

  if (n >= 2) {
    // Second-order terms (Hessian diagonal + cross terms)
    for (let i = 0; i < vars.length; i++) {
      // Diagonal: d^2f/dx_i^2
      const d2 = numericalDerivative(expr, vars[i], x0[i], 2, 1e-4, scope);
      const coeff = d2 / 2;
      if (Math.abs(coeff) < 1e-12) continue;
      const xPart = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
      terms.push(`${formatCoeff(coeff)}*${xPart}^2`);
    }

    // Cross terms
    for (let i = 0; i < vars.length; i++) {
      for (let j = i + 1; j < vars.length; j++) {
        // d^2f/(dx_i dx_j) via finite differences
        const h = 1e-4;
        const s = { ...scope };
        s[vars[i]] = x0[i] + h;
        s[vars[j]] = x0[j] + h;
        const fpp = evalWith(expr, s);
        s[vars[j]] = x0[j] - h;
        const fpm = evalWith(expr, s);
        s[vars[i]] = x0[i] - h;
        s[vars[j]] = x0[j] + h;
        const fmp = evalWith(expr, s);
        s[vars[j]] = x0[j] - h;
        const fmm = evalWith(expr, s);
        const cross = (fpp - fpm - fmp + fmm) / (4 * h * h);
        if (Math.abs(cross) < 1e-12) continue;
        const xi = x0[i] === 0 ? vars[i] : `(${vars[i]} - ${formatCoeff(x0[i])})`;
        const xj = x0[j] === 0 ? vars[j] : `(${vars[j]} - ${formatCoeff(x0[j])})`;
        terms.push(`${formatCoeff(cross)}*${xi}*${xj}`);
      }
    }
  }

  return terms.join(' + ').replace(/\+ -/g, '- ') || '0';
}

/**
 * Power series expansion (alias for taylor).
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion (default 0)
 * @param n - Order (default 5)
 * @returns Power series as expression string
 */
export function series(expr: string, varName: string, x0: f64 = 0, n: number = 5): string {
  return taylor(expr, varName, x0, n);
}

/**
 * Extract the kth coefficient of the Taylor series expansion.
 *
 * Returns c_k where f(x) = sum c_k * (x - x0)^k.
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param x0 - Center of expansion
 * @param k - Index of coefficient to extract
 * @returns The kth Taylor coefficient
 *
 * @example
 * seriesCoefficient('exp(x)', 'x', 0, 3) // => 1/6 = 0.1667
 * seriesCoefficient('sin(x)', 'x', 0, 1) // => 1
 */
export function seriesCoefficient(expr: string, varName: string, x0: f64, k: number): f64 {
  x0 = realCenter('seriesCoefficient', x0);
  return taylorCoefficients(expr, varName, x0, k)[k];
}

// =============================================================================
// SOLVER (4 functions)
// =============================================================================

/**
 * The coefficients of `expr` as a polynomial in `varName`, lowest degree first, read from the
 * syntax tree (see `polynomialCoefficients`); trailing zero coefficients are dropped. Returns
 * `null` when `expr` is not a polynomial with finite real coefficients.
 *
 * @throws PolynomialDegreeError when `expr` is a polynomial of a degree above the limit.
 */
function readPolynomial(expr: string, varName: string): f64[] | null {
  const tree = parseTree(expr);
  if (tree === null) return null;
  const dense = polynomialCoefficients(tree, varName);
  if (dense === null || !dense.every(Number.isFinite)) return null;
  while (dense.length > 1 && dense[dense.length - 1] === 0) dense.pop();
  return dense;
}

/**
 * Snap a root of the numeric scan to an integer when it is that integer within the accuracy of
 * the scan (`1.0000000000000002` is `1`), and turn `-0` into `0`. The scan knows `f` only at
 * points, so the limit is the accuracy of the refinement, not a coefficient: a root that is
 * `1e-10` or `1.000000001` away from an integer keeps its value.
 */
function snapScanRoot(r: f64): f64 {
  const rounded = Math.round(r);
  return (Math.abs(r - rounded) <= 1e-13 * Math.max(1, Math.abs(rounded)) ? rounded : r) + 0;
}

/**
 * Polish a root of the dense ascending polynomial with a few Newton steps. Sturm isolation
 * bisects on signs, and at a large `|x|` the rounding error of the polynomial value moves the
 * root by about 1e-8; a Newton step on the same polynomial recovers the digits. A step is kept
 * only when it stays near the root and lowers `|p|`, so a multiple root (where `p'` is about
 * zero) keeps the value that the isolation gave.
 */
function polishRoot(dense: readonly f64[], root: f64): f64 {
  const evaluateAt = (x: f64): [value: f64, slope: f64] => {
    let value = 0;
    let slope = 0;
    for (let i = dense.length - 1; i >= 0; i--) {
      slope = slope * x + value;
      value = value * x + dense[i];
    }
    return [value, slope];
  };
  // Sturm isolation ends at a width of about 1e-10 (absolute), so a root of size 1e-10 may start
  // with a relative error of one: allow the iteration to run until the step is at rounding size.
  const reach = Math.max(1e-6 * Math.max(1, Math.abs(root)), 2 * Math.abs(root));
  let best = root;
  for (let i = 0; i < 60; i++) {
    const [value, slope] = evaluateAt(best);
    if (value === 0 || slope === 0 || !Number.isFinite(slope)) break;
    const next = best - value / slope;
    if (Math.abs(next - root) > reach || !(Math.abs(evaluateAt(next)[0]) < Math.abs(value))) break;
    const converged = Math.abs(next - best) <= 4 * Number.EPSILON * Math.abs(next);
    best = next;
    if (converged) break;
  }
  return best;
}

/**
 * Target grid step of the numeric scan. The scan places one interval per this much of the
 * range, but never fewer than {@link SCAN_MIN_INTERVALS} and never more than
 * {@link SCAN_MAX_INTERVALS}.
 */
const SCAN_TARGET_STEP = 0.1;
/** Fewest intervals of the numeric scan, so a short range still has a fine grid. */
const SCAN_MIN_INTERVALS = 1_000;
/** Most intervals of the numeric scan; a wider range gets a coarser grid. */
const SCAN_MAX_INTERVALS = 1_000_000;
/** A grid point with `|f|` below this and no sign change beside it counts as a touching root. */
const SCAN_TOUCH_LIMIT = 1e-10;

/**
 * Refine a root in the bracket `[a, b]` (a sign change of `f`) with Brent's method. The stop
 * rule is the width of the bracket, relative to its size, and never the size of `|f|`: a limit
 * on `|f|` stops at the end of the bracket for `x^2 - 1e-20` (where `|f|` is about `1e-20`
 * everywhere near the root). A bracket that holds or touches zero may hold a tiny root, so it
 * runs to rounding size.
 */
function refineBracket(f: (x: f64) => f64, a: f64, b: f64): f64 {
  const nearZero = Math.min(Math.abs(a), Math.abs(b)) < 1e-3 || a * b <= 0;
  return findRoot(f, a, b, {
    tol: Number.MIN_VALUE,
    xtol: nearZero ? Number.MIN_VALUE : 1e-14 * Math.max(Math.abs(a), Math.abs(b)),
    maxIter: nearZero ? 400 : 100,
  });
}

/**
 * Numeric real-root scan (sign change + Brent refinement) over the closed interval `range`.
 *
 * The scan samples `range` on an even grid (see {@link SCAN_TARGET_STEP}) and refines every
 * sign change with Brent's method, so it finds a root of any size, such as the `+-1e-10` of
 * `x^2 - 1e-20`. It never looks outside `range`. A grid point where `f` is exactly zero is a
 * root. A grid point that is a local minimum of `|f|` with no sign change on either side may sit
 * beside a root that touches zero, such as the double root of `(x - 1)^2`. The root is the point
 * where the slope of `f` changes sign inside the two intervals beside that grid point (slope from
 * the symbolic derivative, or a 5-point stencil, refined with Brent's method), and it counts when `|f|` there is below
 * {@link SCAN_TOUCH_LIMIT}. The scan does not detect a pair of roots that are closer than one grid
 * step (no sign change). A sign change at a pole (`tan(x)` at `pi/2`) is not a root: the refined
 * point is kept only when `|f|` there is not above the larger `|f|` at the bracket ends.
 */
function numericRealRoots(expr: string, varName: string, range: readonly [number, number]): f64[] {
  const [lo, hi] = range;
  const roots: f64[] = [];
  const addRoot = (r: f64) => {
    const clean = snapScanRoot(r);
    // A root repeats one found before when the two agree to 9 digits of their own size.
    if (!roots.some((v) => Math.abs(v - clean) <= 1e-9 * Math.max(Math.abs(v), Math.abs(clean)))) {
      roots.push(clean);
    }
  };
  const f = compileAt(expr, varName);
  const sample = (x: f64): f64 => {
    try {
      return f(x);
    } catch {
      return NaN;
    }
  };
  const width = hi - lo;
  const intervals = Math.min(
    SCAN_MAX_INTERVALS,
    Math.max(SCAN_MIN_INTERVALS, Math.ceil(width / SCAN_TARGET_STEP))
  );
  const xs = new Float64Array(intervals + 1);
  const fs = new Float64Array(intervals + 1);
  for (let i = 0; i <= intervals; i++) {
    xs[i] = i === 0 ? lo : i === intervals ? hi : lo + (width * i) / intervals;
    fs[i] = sample(xs[i]);
  }
  // The step of the difference for the slope of `f`: far below the grid step.
  const slopeWidth = (width / intervals) * 1e-3;
  /**
   * The slope of `f` at `x`: the symbolic derivative when it can be built, so the zero of the
   * slope (a touching root) is exact to rounding. Otherwise the 5-point stencil
   * (f(x-2h) - 8f(x-h) + 8f(x+h) - f(x+2h))/(12h), with an O(h^4) error; the 3-point difference
   * had an O(h^2) error that moved the touching root of `(x^2-1)^2` by 1.8e-11. Near an end of
   * the range, the stencil moves inside it.
   */
  let derivative: ((x: f64) => f64) | null | undefined;
  const slopeAt = (x: f64): f64 => {
    if (derivative === undefined) {
      try {
        derivative = compileAt(_casDerivativeOne(expr, varName), varName);
      } catch {
        derivative = null;
      }
    }
    if (derivative !== null) {
      try {
        const v: unknown = derivative(x);
        if (typeof v === 'number' && Number.isFinite(v)) return v;
      } catch {
        // the stencil below
      }
    }
    const c = Math.min(hi - 2 * slopeWidth, Math.max(lo + 2 * slopeWidth, x));
    const h = slopeWidth;
    return (
      (sample(c - 2 * h) - 8 * sample(c - h) + 8 * sample(c + h) - sample(c + 2 * h)) / (12 * h)
    );
  };
  /**
   * The root that touches zero beside grid point `i` (a local minimum of `|f|` with no sign
   * change beside it), or null. At the ends of the range there is no bracket for the slope, so the
   * grid point itself counts when `|f|` there is below the limit.
   */
  const touchingRoot = (i: number): f64 | null => {
    if (i > 0 && i < intervals) {
      const slopeLeft = slopeAt(xs[i - 1]);
      const slopeRight = slopeAt(xs[i + 1]);
      if (Number.isFinite(slopeLeft) && Number.isFinite(slopeRight) && slopeLeft * slopeRight < 0) {
        const root = refineBracket(slopeAt, xs[i - 1], xs[i + 1]);
        return Math.abs(sample(root)) < SCAN_TOUCH_LIMIT ? root : null;
      }
    }
    return Math.abs(fs[i]) < SCAN_TOUCH_LIMIT ? xs[i] : null;
  };
  /** True when the samples `i` and `j` are finite and have opposite signs. */
  const changesSign = (i: number, j: number): boolean =>
    i >= 0 &&
    j <= intervals &&
    Number.isFinite(fs[i]) &&
    Number.isFinite(fs[j]) &&
    fs[i] * fs[j] < 0;
  for (let i = 0; i <= intervals; i++) {
    const fx = fs[i];
    if (!Number.isFinite(fx)) continue;
    if (fx === 0) {
      addRoot(xs[i]);
      continue;
    }
    if (changesSign(i, i + 1)) {
      const root = refineBracket(f, xs[i], xs[i + 1]);
      if (Math.abs(sample(root)) <= Math.max(Math.abs(fx), Math.abs(fs[i + 1]))) addRoot(root);
    } else if (
      !changesSign(i - 1, i) &&
      (i === 0 || !(Math.abs(fs[i - 1]) < Math.abs(fx))) &&
      (i === intervals || !(Math.abs(fs[i + 1]) < Math.abs(fx)))
    ) {
      const touch = touchingRoot(i);
      if (touch !== null) addRoot(touch);
    }
  }
  roots.sort((a, b) => a - b);
  return roots;
}

/**
 * All distinct real roots of a polynomial of degree 4 or more (dense ascending coefficients), by
 * Sturm isolation over the whole real line (`realRoots`).
 */
function sturmRoots(dense: readonly f64[]): f64[] {
  // A multiple root is ill-conditioned in floating point: a double root is only good to about
  // 1e-8. With integer coefficients the gcd is exact, so isolate on the square-free part, whose
  // roots are the same and all simple.
  let squareFree: readonly f64[] = dense;
  if (dense.every(Number.isSafeInteger)) {
    const common = polynomialGCD([...dense], polyder([...dense]));
    if (common.length > 1) squareFree = polynomialQuotient([...dense], common);
  }
  const found = realRoots([...squareFree])
    .map((r) => snapRoot(dense, polishRoot(squareFree, r)))
    .sort((a, b) => a - b);
  // Sturm isolation gives distinct roots; a polish step can still bring two onto one value.
  return found.filter(
    (r, i) =>
      i === 0 || Math.abs(r - found[i - 1]) > 1e-12 * Math.max(Math.abs(r), Math.abs(found[i - 1]))
  );
}

/** Rename the variable of a polynomial text to `x`, the name that `toRadicals` reads. */
function renameVariableToX(expr: string, varName: string): string {
  if (varName === 'x') return expr;
  const escaped = varName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return expr.replace(new RegExp(`\\b${escaped}\\b`, 'g'), 'x');
}

/**
 * The exact radical text of the two real roots of a quadratic, such as `['-sqrt(2)', 'sqrt(2)']`,
 * or `null` when there is none. `toRadicals` reads sampled values and rounds a decimal to ten
 * digits, so its text counts only when it holds no decimal and agrees with the roots that the
 * polynomial gives: the text of a root is exact or absent, never a different number.
 */
function quadraticRadicals(
  expr: string,
  varName: string,
  reals: readonly number[]
): string[] | null {
  if (reals.length !== 2) return null;
  let radicals: string[];
  try {
    radicals = toRadicals(renameVariableToX(expr, varName));
  } catch {
    return null;
  }
  if (
    radicals.length !== 2 ||
    !radicals.some((r) => r.includes('sqrt')) ||
    radicals.some((r) => /\d\.\d/.test(r))
  ) {
    return null;
  }
  const values = radicals.map((r) => evalAt(r, 'x', 0)).sort((a, b) => a - b);
  const agrees = values.every((v, i) => Math.abs(v - reals[i]) <= 1e-9 * Math.abs(reals[i]));
  return agrees ? radicals : null;
}

/** Exact roots of a polynomial of degree 1 to 3: closed form, real and complex. */
function lowDegreeRoots(
  dense: readonly f64[],
  expr: string,
  varName: string
): Array<f64 | Complex | string> {
  if (dense.length === 2) {
    // The root of `c0 + c1*x` is the correctly rounded quotient of the two coefficients as typed:
    // `1e-20*x - 1e-30` gives `1e-10`, and not the quotient of two rounded doubles.
    const exact = exactLinearRoot(dense[0], dense[1]);
    if (exact !== null) return [exact];
  }
  const roots = closedFormRoots(dense);
  if (dense.length === 3) {
    // Irrational roots of a quadratic are one canonical text: `x^2 - 2` gives `-sqrt(2)` and
    // `sqrt(2)`, and `x^2 - x - 1` gives `1/2 - sqrt(5)/2` and `1/2 + sqrt(5)/2`.
    const exact = exactQuadraticRoots(dense);
    if (exact !== null && exact.irrational) return exact.texts;
    // A coefficient with no exact reading (such as `pi`): the radical text that `toRadicals` reads.
    if (exact === null) {
      const radicals = quadraticRadicals(
        expr,
        varName,
        roots.filter((r): r is number => typeof r === 'number')
      );
      if (radicals !== null) return radicals;
    }
  }
  return roots;
}

/** Options of {@link solve}. */
export interface SolveOptions {
  /**
   * Scan `range` numerically for real roots. The scan is the only way `solve` returns
   * floating-point roots for an equation with no closed form. It needs `range`.
   */
  numeric?: boolean;
  /** The closed interval `[a, b]` of the numeric scan, with finite `a < b`. Needs `numeric: true`. */
  range?: readonly [number, number];
}

/**
 * The roots that {@link solve} returns: a finite list. The real roots come first, in ascending
 * order (numbers, or the text of an exact root such as `'sqrt(2)'`), then the complex roots.
 */
export type SolveResult = Array<f64 | Complex | string>;

/**
 * The exact solution set of an equation, as {@link solveExact} returns it. The object holds
 * plain data (strings and `null`), so `JSON.stringify` and `structuredClone` keep every field.
 */
export interface ExactSolution {
  /** The principal real roots, as exact text (`'pi/6'`, `'asin(1/3)'`, `'log(2)'`). */
  roots: string[];
  /**
   * The period of the solution set as text (`'2*pi'`), or `null` when the set is finite. For a
   * periodic set, every root plus `k * period`, for any integer `k`, is a solution.
   */
  period: string | null;
}

/** Read and check the numeric-scan options. Returns the range, or null when no scan is asked for. */
function readScanRange(options: SolveOptions | undefined): readonly [number, number] | null {
  if (options === undefined) return null;
  if (typeof options !== 'object' || options === null) {
    throw new TypeError(
      'solve: options must be an object such as { numeric: true, range: [a, b] }'
    );
  }
  const { numeric, range } = options;
  if (!numeric) {
    if (range !== undefined) {
      throw new TypeError('solve: `range` applies only with `numeric: true`');
    }
    return null;
  }
  if (
    !Array.isArray(range) ||
    range.length !== 2 ||
    !Number.isFinite(range[0]) ||
    !Number.isFinite(range[1]) ||
    !(range[0] < range[1])
  ) {
    throw new RangeError('solve: `numeric: true` needs `range: [a, b]` with finite a < b');
  }
  return [range[0], range[1]];
}

/** Turn `lhs = rhs` into the expression `lhs - (rhs)` whose roots are the solutions. */
function normalizeEquation(equation: string, caller: string): string {
  if (!equation.includes('=')) return equation;
  const parts = equation.split('=');
  if (parts.length !== 2) {
    throw new SyntaxError(`${caller}: equation must contain at most one '=' sign`);
  }
  return `${parts[0].trim()} - (${parts[1].trim()})`;
}

/** The error for an equation that every value of the variable solves, so that no finite list holds its solutions. */
function identityError(caller: string, varName: string, equation: string): Error {
  return new Error(
    `${caller}: every value of ${varName} is a solution of "${equation}" ` +
      '(the equation is an identity), so no finite list holds its solutions.'
  );
}

/** True when the simplifier reduces `expr` to 0, so that `expr = 0` holds for every value of the variable. */
function simplifiesToZero(expr: string): boolean {
  try {
    return String(factorySimplify(expr)) === '0';
  } catch {
    return false;
  }
}

/** Throw a `SyntaxError` when `expr` is not an expression, so that no other message hides that. */
function requireExpression(expr: string, equation: string, caller: string) {
  const tree = parseTree(expr);
  if (tree === null) {
    throw new SyntaxError(`${caller}: cannot read "${equation}" as an expression`);
  }
  return tree;
}

/**
 * Solve an equation or expression for a variable. The result is the finite set of its real
 * roots (and, for a polynomial of degree 1 to 3, its complex roots). `solve` scans for roots
 * numerically only when you pass `{ numeric: true, range: [a, b] }`.
 *
 * Accepts either an expression (treated as `expr = 0`) or a full equation with a single `=`
 * sign. What it returns, by form of the equation:
 *
 * - **Polynomial, degree 1 to 3:** exact closed-form roots, real and complex: numbers,
 *   `sqrt(n)` radicals (`x^2 - 2` gives `['-sqrt(2)', 'sqrt(2)']`, `x^2 - x - 1` gives
 *   `['1/2 - sqrt(5)/2', '1/2 + sqrt(5)/2']`) and complex conjugates. The
 *   root of a linear polynomial is the correctly rounded quotient of the coefficients as typed
 *   (`1e-20*x - 1e-30` gives `1e-10`).
 * - **Polynomial, degree 4 or more:** all distinct real roots, found by Sturm isolation over
 *   the whole real line, sorted ascending. These are floating-point numbers.
 *   A coefficient may be any real constant (`pi*x^4 - 1`). `solve` reads the polynomial from
 *   the syntax tree of the equation, not from sample values.
 * - **Polynomial with every coefficient zero** (`x^2 - x^2`, `(x - x)^1000000000`, `0*x = 0`),
 *   or any expression that the simplifier reduces to 0 (`sin(x) - sin(x)`): every value is a
 *   solution, so no finite list holds the set. `solve` throws an `Error`. It never returns `[]`
 *   for an identity, because `[]` means that the equation has no real roots (`1 = 2`).
 * - **Polynomial of degree above 1000:** `solve` throws a `PolynomialDegreeError` (a
 *   `RangeError`) that names the limit.
 * - **`a*F(p*x + q) = b`, with `F` one of `exp`, `log`, `sqrt`, `abs`:** exact roots as text,
 *   real roots only: a value that `F` never takes (`exp(x) = -1`, `sqrt(x) = -1`) gives `[]`.
 *   `solve('exp(x) = 2', 'x')` is `['log(2)']`.
 * - **`a*F(p*x + q) = b`, with `F` one of `sin`, `cos`, `tan`:** the solutions repeat with a
 *   period, so no finite list holds them, and `solve` throws an `Error` that names
 *   {@link solveExact}. A value that `F` never takes (`sin(x) = 2`) gives `[]`.
 * - **Any other form** (`sin(x) = x`, `sin(x)^2 = 1/4`, `sinh(x) = 1`, `1/x = 2`): `solve`
 *   throws an `Error` that names the numeric option. It never returns `[]` for such an equation.
 *
 * With `{ numeric: true, range: [a, b] }`, `solve` skips every exact method and scans `[a, b]`
 * for real roots (sign change on an even grid, refined by Brent's method), sorted ascending.
 * The scan does not look outside the range and can miss two roots that are closer than one
 * grid step.
 *
 * @example
 * solve('x^2 - 4', 'x')       // => [-2, 2]
 * solve('x^2 - 2', 'x')       // => ['-sqrt(2)', 'sqrt(2)']
 * solve('x^2 + 1 = 0', 'x')   // => [Complex(0, 1), Complex(0, -1)]
 * solve('x^3 - 8', 'x')       // => [2, Complex(-1, 1.732…), Complex(-1, -1.732…)]
 * solve('x^2 - 1e12', 'x')    // => [-1000000, 1000000]
 * solve('exp(x) = 2', 'x')    // => ['log(2)']
 * solve('cos(x) - x', 'x', { numeric: true, range: [0, 1] }) // => [0.7390851332151607]
 * solve('sin(x) = 0', 'x')    // throws: the solutions repeat; use solveExact
 *
 * @param equation - Expression (`expr = 0`) or equation with one `=` sign.
 * @param varName  - Variable to solve for.
 * @param options  - `{ numeric: true, range: [a, b] }` to scan a range numerically.
 * @returns The distinct roots: real numbers (sorted) then Complex for a low-degree polynomial,
 *   or exact text roots.
 * @throws An `Error` when every value is a solution, when the solutions repeat with a period
 *   ({@link solveExact} returns them), or when the equation has no closed form and no numeric
 *   scan was asked for.
 * @throws A `PolynomialDegreeError` when the polynomial has a degree above 1000.
 * @throws A `RangeError` when `numeric: true` has no valid `range`.
 */
export function solve(equation: unknown, varName: string, options?: SolveOptions): SolveResult {
  if (typeof equation !== 'string') {
    throw new TypeError(
      'solve(equation, variable) is symbolic; for linear systems A x = b use linsolve or lusolve'
    );
  }
  const scanRange = readScanRange(options);
  const expr = normalizeEquation(equation, 'solve');
  const tree = requireExpression(expr, equation, 'solve');

  if (scanRange !== null) return numericRealRoots(expr, varName, scanRange);

  let dense: f64[] | null;
  try {
    dense = readPolynomial(expr, varName);
  } catch (error) {
    if (!(error instanceof PolynomialDegreeError)) throw error;
    throw new PolynomialDegreeError(
      `solve: "${equation}" is a polynomial of degree above ${MAX_POLYNOMIAL_DEGREE}, ` +
        'and the exact solver builds no polynomial of that degree. ' +
        'Pass { numeric: true, range: [a, b] } to scan that range for real roots.'
    );
  }
  if (dense !== null) {
    if (dense.length === 1) {
      // A constant. Zero is zero at every value of the variable; any other constant never is.
      if (dense[0] !== 0) return [];
      throw identityError('solve', varName, equation);
    }
    return dense.length <= 4 ? lowDegreeRoots(dense, expr, varName) : sturmRoots(dense);
  }

  const outcome = solveElementary(expr, varName);
  if (outcome === null) {
    // A difference that the simplifier reduces to 0 (`sin(x) - sin(x)`) is an identity, not a
    // form that has no solution.
    if (simplifiesToZero(expr)) throw identityError('solve', varName, equation);
    if (!containsSymbol(tree, varName)) {
      throw new Error(`solve: the equation does not contain the requested variable "${varName}"`);
    }
    throw new Error(
      `solve: no closed-form solution found for "${equation}". ` +
        'Pass { numeric: true, range: [a, b] } to scan that range for real roots.'
    );
  }
  if ('declined' in outcome) {
    throw new Error(
      `solve: ${outcome.declined}. ` +
        'Pass { numeric: true, range: [a, b] } to scan that range for real roots.'
    );
  }
  if (outcome.period !== undefined) {
    throw new Error(
      `solve: the solutions of "${equation}" repeat with period ${outcome.period}, ` +
        'so no finite list holds them. ' +
        `solveExact("${equation}", "${varName}") returns the principal roots and the period, ` +
        'or pass { numeric: true, range: [a, b] } to scan one range.'
    );
  }
  return [...outcome.roots];
}

/**
 * The exact solution set of a polynomial equation of degree 1 or 2, or null when `expr` is no
 * polynomial in `varName`. Throws for an identity, and for a polynomial that has no exact text
 * (a coefficient such as `pi`, or a degree above 2).
 */
function polynomialExactSolution(
  expr: string,
  equation: string,
  varName: string
): ExactSolution | null {
  let dense: f64[] | null;
  try {
    dense = readPolynomial(expr, varName);
  } catch (error) {
    if (!(error instanceof PolynomialDegreeError)) throw error;
    throw new PolynomialDegreeError(
      `solveExact: "${equation}" is a polynomial of degree above ${MAX_POLYNOMIAL_DEGREE}. ` +
        'solveExact reads a polynomial of degree 1 or 2.'
    );
  }
  if (dense === null) return null;
  if (dense.length === 1) {
    if (dense[0] !== 0) return { roots: [], period: null };
    throw identityError('solveExact', varName, equation);
  }
  if (dense.length > 3) {
    throw new Error(
      `solveExact: "${equation}" is a polynomial of degree ${dense.length - 1}. ` +
        'solveExact reads a polynomial of degree 1 or 2, or an equation of the form ' +
        `a*F(p*${varName} + q) = b. Use solve for a polynomial of a higher degree.`
    );
  }
  let texts: string[] | null;
  if (dense.length === 2) {
    const text = exactLinearText(dense[0], dense[1]);
    texts = text === null ? null : [text];
  } else {
    texts = exactQuadraticRoots(dense)?.texts ?? null;
  }
  if (texts === null) {
    throw new Error(
      `solveExact: a coefficient of "${equation}" has no exact text. ` +
        'A coefficient must be an integer, a decimal, or a small fraction. Use solve for the roots as numbers.'
    );
  }
  return { roots: texts, period: null };
}

/**
 * Solve an equation of the form `a*F(p*x + q) = b`, or a polynomial equation of degree 1 or 2,
 * exactly, and return its solution set as plain data: the principal real roots as text and the
 * period of the set.
 *
 * `F` is one of `sin`, `cos`, `tan`, `exp`, `log`, `sqrt` or `abs`. Use `solveExact` where
 * {@link solve} throws because the solutions repeat with a period. The result is a plain object
 * of strings, so it survives `JSON.stringify`, `structuredClone` and a worker boundary.
 *
 * - A polynomial of degree 1 or 2 gives its real roots as exact text: `2*x - 1` gives `['1/2']`,
 *   and `x^2 + x - 1` gives `['-1/2 - sqrt(5)/2', '-1/2 + sqrt(5)/2']`. The period is `null`.
 *   Every coefficient must be an integer, a decimal or a small fraction.
 * - The value `b` may be built from integers, `pi`, `sqrt(...)` and `+ - * / ^`:
 *   `sin(x) = sqrt(2)/3` gives `['asin(sqrt(2)/3)', 'pi - asin(sqrt(2)/3)']`.
 * - A special value gives a multiple of `pi`: `sin(x) = 1/2` gives `['pi/6', '5*pi/6']`.
 * - Another value gives a symbolic inverse: `sin(x) = 1/3` gives `['asin(1/3)', 'pi - asin(1/3)']`.
 * - `p` is a fraction or a fraction of `pi`, and `q` is a number with exact text or a fraction of
 *   `pi`: `sin(2*pi*x) = 0` gives `['0', '1/2']`, and `2*sin(3*x + pi/4) = 1` gives
 *   `['-pi/36', '7*pi/36']`.
 * - The roots are real roots. A value that `F` never takes (`sin(x) = 2`) gives `roots: []`.
 * - No digit of the text is a rounded result. A constant is exact when it is an integer, a
 *   fraction with a denominator up to 100000, or a decimal of at most 12 digits, or a value of
 *   the form above. A constant with no exact text (`cos(1)`) makes `solveExact` throw an `Error`
 *   that names the constant.
 *
 * @example
 * solveExact('sin(x) = 0', 'x');   // => { roots: ['0', 'pi'], period: '2*pi' }
 * solveExact('cos(x) = 1/2', 'x'); // => { roots: ['pi/3', '5*pi/3'], period: '2*pi' }
 * solveExact('tan(x) = 1', 'x');   // => { roots: ['pi/4'], period: 'pi' }
 * solveExact('exp(x) = 2', 'x');   // => { roots: ['log(2)'], period: null }
 * solveExact('sin(x) = 2', 'x');   // => { roots: [], period: null }
 *
 * @param equation - Expression (`expr = 0`) or equation with one `=` sign.
 * @param varName  - Variable to solve for.
 * @returns The principal roots as text, and the period as text or `null`.
 * @throws An `Error` when the equation is not of the form `a*F(p*x + q) = b` or a polynomial of
 *   degree 1 or 2 (use {@link solve} for a polynomial of a higher degree), when every value is a
 *   solution, or when a constant of it has no exact text.
 */
export function solveExact(equation: unknown, varName: string): ExactSolution {
  if (typeof equation !== 'string') {
    throw new TypeError('solveExact(equation, variable) takes the equation as a string');
  }
  const expr = normalizeEquation(equation, 'solveExact');
  requireExpression(expr, equation, 'solveExact');
  const polynomial = polynomialExactSolution(expr, equation, varName);
  if (polynomial !== null) return polynomial;
  const outcome = solveElementary(expr, varName);
  if (outcome === null) {
    if (simplifiesToZero(expr)) throw identityError('solveExact', varName, equation);
    throw new Error(
      `solveExact: "${equation}" is not of the form a*F(p*${varName} + q) = b with F one of ` +
        'sin, cos, tan, exp, log, sqrt or abs, or a polynomial of degree 1 or 2. Use solve for a ' +
        'polynomial of a higher degree, or solve with { numeric: true, range: [a, b] } for any ' +
        'other equation.'
    );
  }
  if ('declined' in outcome) throw new Error(`solveExact: ${outcome.declined}.`);
  return { roots: [...outcome.roots], period: outcome.period ?? null };
}

/**
 * Compute dy/dx from an implicit equation F(x, y) = 0.
 *
 * Uses the implicit function theorem: dy/dx = -(dF/dx) / (dF/dy)
 *
 * @param expr - Expression F(x, y)
 * @param x - x-variable name
 * @param y - y-variable name
 * @param scope - Point at which to evaluate
 * @returns dy/dx at the given point
 *
 * @example
 * // Circle: x^2 + y^2 - 25 = 0 at (3, 4)
 * implicitDiff('x^2 + y^2 - 25', 'x', 'y', { x: 3, y: 4 }) // => -0.75
 */
export function implicitDiff(expr: string, x: string, y: string, scope: Record<string, f64>): f64 {
  const dFdx = partialDerivative(expr, x, scope);
  const dFdy = partialDerivative(expr, y, scope);

  if (Math.abs(dFdy) < 1e-15) {
    throw new Error('dF/dy is zero; implicit function theorem does not apply');
  }

  return -dFdx / dFdy;
}

/**
 * Fold {@code evalAt(expr, varName, k)} for {@code k = a, a+1, …, b}.
 *
 * Both bounds must be finite integers. Finite-bound checks run first, so
 * {@code NaN} and {@code Infinity} throw an {@code Error}. A non-integer
 * bound throws a {@code RangeError} before any range check, so it never
 * sums a fractional index (#1000). A bound beyond 2^53 - 1 in magnitude also
 * throws a {@code RangeError}, because the index cannot step there.
 *
 * {@code a > b} returns {@code identity} without calling {@code evalAt}.
 *
 * @param identity - Left identity of {@code op} (0 for sum, 1 for product)
 * @param op - Combining operator; applied once per visited k
 * @param fnName - Prefix for the bounds errors
 */
function foldIntegerRange(
  expr: string,
  varName: string,
  a: number,
  b: number,
  identity: number,
  op: (acc: number, term: number) => number,
  fnName: string
): f64 {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new Error(
      `${fnName}: bounds must be finite numbers (symbolic bounds are not supported; got lower bound ${JSON.stringify(a)}, upper bound ${JSON.stringify(b)})`
    );
  }
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new RangeError(
      `${fnName}: bounds must be integers (got lower bound ${a}, upper bound ${b})`
    );
  }
  // Above 2^53 - 1, k++ no longer changes k, so the loop below would never end.
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) {
    throw new RangeError(
      `${fnName}: bounds must be at most ${Number.MAX_SAFE_INTEGER} in magnitude (got lower bound ${a}, upper bound ${b})`
    );
  }
  if (a > b) {
    return identity;
  }
  const f = compileAt(expr, varName);
  let acc = identity;
  for (let k = a; k <= b; k++) {
    acc = op(acc, f(k));
  }
  return acc;
}

/**
 * Compute a finite numerical summation.
 *
 * Evaluates expr at each integer k from a to b (inclusive) and accumulates
 * the sum. Both bounds must be integers of magnitude at most 2^53 - 1; there is no symbolic or
 * closed-form (e.g. Faulhaber) path — a non-numeric bound throws rather
 * than silently returning 0.
 *
 * @param expr - Expression to sum (function of varName)
 * @param varName - Summation index variable
 * @param a - Lower bound (finite integer)
 * @param b - Upper bound (finite integer)
 * @returns Sum value
 * @throws RangeError when a or b is not an integer or exceeds 2^53 - 1 in magnitude (#1000)
 *
 * @example
 * summation('k', 'k', 1, 100)     // => 5050
 * summation('k^2', 'k', 1, 10)    // => 385
 * summation('1', 'k', 1, 50)      // => 50
 */
export function summation(expr: string, varName: string, a: number, b: number): f64 {
  return foldIntegerRange(expr, varName, a, b, 0, (acc, v) => acc + v, 'summation');
}

/**
 * Compute a symbolic product.
 *
 * Computes the product of expr for varName from a to b.
 *
 * @param expr - Expression to multiply (function of varName)
 * @param varName - Product index variable
 * @param a - Lower bound (integer)
 * @param b - Upper bound (integer)
 * @returns Product value
 * @throws RangeError when a or b is not an integer or exceeds 2^53 - 1 in magnitude (#1000)
 *
 * @example
 * symbolicProduct('k', 'k', 1, 5)    // => 120 (= 5!)
 * symbolicProduct('2*k', 'k', 1, 4)  // => 384
 */
export function symbolicProduct(expr: string, varName: string, a: number, b: number): f64 {
  return foldIntegerRange(expr, varName, a, b, 1, (acc, v) => acc * v, 'symbolicProduct');
}

// =============================================================================
// ADVANCED (8 functions)
// =============================================================================

/**
 * Declare an assumption about a variable's properties.
 *
 * Stores assumptions that can be queried by other CAS functions
 * (e.g., simplification, integration).
 *
 * @param varName - Variable name
 * @param property - Property to assume ('real', 'positive', 'negative', 'integer', 'nonzero')
 *
 * @example
 * assume('x', 'positive')
 * assume('n', 'integer')
 */
export function assume(varName: string, property: string): void {
  const validProperties = ['real', 'positive', 'negative', 'integer', 'nonzero', 'nonnegative'];
  if (!validProperties.includes(property)) {
    throw new Error(`Unknown property '${property}'. Valid: ${validProperties.join(', ')}`);
  }
  if (!assumptions.has(varName)) {
    assumptions.set(varName, new Set());
  }
  assumptions.get(varName)!.add(property);
}

/**
 * Query assumptions about a variable.
 *
 * @param varName - Variable name
 * @returns Set of assumed properties, or empty set if none
 */
export function getAssumptions(varName: string): Set<string> {
  return assumptions.get(varName) ?? new Set();
}

/**
 * Clear all assumptions about a variable (or all variables).
 *
 * @param varName - Variable name, or undefined to clear all
 */
export function clearAssumptions(varName?: string): void {
  if (varName) {
    assumptions.delete(varName);
  } else {
    assumptions.clear();
  }
}

/**
 * Compute the asymptotic expansion of an expression.
 *
 * Finds the leading-order behavior as the variable approaches
 * the specified limit (typically infinity).
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param towards - Limit point (default: Infinity)
 * @returns Object with leadingTerm and order
 *
 * @example
 * asymptotic('(x^2 + 1) / x', 'x', Infinity)
 * // => { leadingTerm: 'x', order: 1 }
 */
export function asymptotic(
  expr: string,
  varName: string,
  towards: f64 = Infinity
): { leadingTerm: string; order: f64; coefficient: f64 } {
  if (towards === Infinity || towards === -Infinity) {
    // Find the growth rate by evaluating at large values
    const x1 = 100;
    const x2 = 1000;
    const x3 = 10000;

    const f1 = evalAt(expr, varName, x1);
    const f2 = evalAt(expr, varName, x2);
    const f3 = evalAt(expr, varName, x3);

    // Estimate order: f(x) ~ c * x^n => log(f) ~ log(c) + n*log(x)
    // n ~ (log(f2) - log(f1)) / (log(x2) - log(x1))
    if (Math.abs(f1) < 1e-15 || Math.abs(f2) < 1e-15) {
      return { leadingTerm: '0', order: -Infinity, coefficient: 0 };
    }

    const logRatio1 = Math.log(Math.abs(f2) / Math.abs(f1)) / Math.log(x2 / x1);
    const logRatio2 = Math.log(Math.abs(f3) / Math.abs(f2)) / Math.log(x3 / x2);

    // Average and round to nearest half-integer
    const avgOrder = (logRatio1 + logRatio2) / 2;
    const roundedOrder = Math.round(avgOrder * 2) / 2;
    const coefficient = f3 / Math.pow(x3, roundedOrder);

    let leadingTerm: string;
    if (roundedOrder === 0) {
      leadingTerm = formatCoeff(coefficient);
    } else if (roundedOrder === 1) {
      leadingTerm = `${formatCoeff(coefficient)}*${varName}`;
    } else {
      leadingTerm = `${formatCoeff(coefficient)}*${varName}^${roundedOrder}`;
    }

    return { leadingTerm, order: roundedOrder, coefficient };
  }

  // Near a finite point: compute the limit
  const lim = limit(expr, varName, towards);
  return { leadingTerm: formatCoeff(lim), order: 0, coefficient: lim };
}

/**
 * Compute a Groebner basis for a system of polynomial equations.
 *
 * Implements Buchberger's algorithm for small systems (up to 3 variables,
 * low degree). Polynomials are represented as expression strings set to 0.
 *
 * This is a simplified implementation that works with monomials represented
 * internally as coefficient maps.
 *
 * @param polys - Array of polynomial expression strings
 * @param vars - Variable names
 * @returns Array of Groebner basis polynomial strings
 *
 * @example
 * groebnerBasis(['x^2 + y - 1', 'x + y^2 - 1'], ['x', 'y'])
 */
export function groebnerBasis(polys: string[], vars: string[]): string[] {
  // B-5: real Buchberger over an EXACT AST-parsed representation. The former
  // implementation returned the inputs "normalized" (no S-polynomials at all)
  // through an evaluation-based coefficient extractor that could not tell x
  // from x² — ⟨x²+y²−1, x−y⟩ came back containing x+y−1, which does not even
  // vanish on the system's solutions. See typed/polynomial/ideal.ts.
  const parsed = polys.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed);
  return basis.map((b) => idealPolyToString(b, vars));
}

/**
 * Compute the minimal polynomial of a numerical algebraic expression.
 *
 * Given a numerical value (expressed as a string that evaluates to a number),
 * attempts to find a polynomial with integer coefficients that has this
 * value as a root.
 *
 * Uses the LLL-like approach of checking polynomials of increasing degree.
 *
 * @param expr - Expression string that evaluates to a number
 * @param varName - Variable name for the resulting polynomial
 * @returns Minimal polynomial as a string, or null if not found
 *
 * @example
 * minimalPolynomial('sqrt(2)', 'x')  // => 'x^2 - 2'
 * minimalPolynomial('1.618033988749895', 'x') // => 'x^2 - x - 1' (golden ratio)
 */
export function minimalPolynomial(expr: string, varName: string): string | null {
  const alpha = evaluate(expr) as f64;
  if (!isFinite(alpha)) return null;

  // Check if alpha is rational (integer or simple fraction)
  for (let den = 1; den <= 100; den++) {
    const num = Math.round(alpha * den);
    if (Math.abs(alpha - num / den) < 1e-12) {
      // alpha = num/den, so den*x - num = 0
      return renderPolynomial(
        [
          { exps: [1], coeff: String(den) },
          { exps: [0], coeff: String(-num) },
        ],
        [varName]
      );
    }
  }

  // Try degree 2: a*x^2 + b*x + c = 0
  // alpha^2, alpha, 1 should be linearly dependent over Q
  const powers = [1, alpha, alpha * alpha, alpha * alpha * alpha, alpha ** 4];

  // Integer relation detection (simplified PSLQ-like)
  for (let deg = 2; deg <= 6; deg++) {
    const maxCoeff = 20;
    // Brute force search for small integer coefficients
    const found = findIntegerRelation(powers.slice(0, deg + 1), maxCoeff);
    if (found) {
      // The search returns the first relation it meets, a multiple of the minimal polynomial
      // (`10*x^2 - 20` for sqrt(2)). Divide by the content: the minimal polynomial is primitive.
      const content = found.reduce((g, c) => gcdNumber(g, c), 0) || 1;
      return renderPolynomial(
        found.map((c, k) => ({ exps: [k], coeff: String(c / content) })),
        [varName]
      );
    }
  }

  return null;
}

/**
 * Find an integer relation among the given real numbers.
 * Returns coefficients [a0, a1, ..., an] such that a0*vals[0] + ... + an*vals[n] ~ 0.
 */
function findIntegerRelation(vals: f64[], maxCoeff: number): number[] | null {
  const n = vals.length;
  if (n <= 1) return null;

  // For degree 2 (3 values: 1, alpha, alpha^2)
  if (n <= 3 && maxCoeff <= 20) {
    for (let a = -maxCoeff; a <= maxCoeff; a++) {
      for (let b = -maxCoeff; b <= maxCoeff; b++) {
        for (let c = n > 2 ? -maxCoeff : 0; c <= (n > 2 ? maxCoeff : 0); c++) {
          if (a === 0 && b === 0 && c === 0) continue;
          if (n === 2 && c !== 0) continue;
          const sum = a * vals[0] + b * vals[1] + (n > 2 ? c * vals[2] : 0);
          if (Math.abs(sum) < 1e-9) {
            const coeffs = [a, b];
            if (n > 2) coeffs.push(c);
            // Ensure leading coefficient is positive
            const leading = coeffs[coeffs.length - 1];
            if (leading < 0) return coeffs.map((x) => -x);
            return coeffs;
          }
        }
      }
    }
  }

  // General case: try small coefficients
  if (n > 3) {
    // Simplified search for small coefficients
    const limit = Math.min(maxCoeff, 10);
    const coeffs = new Array(n).fill(0);

    function search(idx: number): number[] | null {
      if (idx === n) {
        if (coeffs.every((c: number) => c === 0)) return null;
        let sum = 0;
        for (let i = 0; i < n; i++) sum += coeffs[i] * vals[i];
        if (Math.abs(sum) < 1e-9) {
          const result = [...coeffs];
          const lastNonZero = result.findLastIndex((c: number) => c !== 0);
          if (lastNonZero >= 0 && result[lastNonZero] < 0) {
            return result.map((c: number) => -c);
          }
          return result;
        }
        return null;
      }
      for (let c = -limit; c <= limit; c++) {
        coeffs[idx] = c;
        const found = search(idx + 1);
        if (found) return found;
      }
      coeffs[idx] = 0;
      return null;
    }

    return search(0);
  }

  return null;
}

// =============================================================================
// Cubic and Quartic radical-form solvers (internal helpers for toRadicals)
// =============================================================================

/**
 * Solve the depressed cubic t³ + pt + q = 0 and return real roots.
 * Uses Cardano's formula when Δ < 0 (one real root) and the trigonometric
 * (Viète) method when Δ > 0 (three distinct real roots).
 *
 * Returns roots sorted ascending.
 */
function depressedCubicRoots(p: f64, q: f64): f64[] {
  // Discriminant: Δ = -4p³ - 27q² (positive → 3 real roots)
  const Delta = -4 * p * p * p - 27 * q * q;

  if (Math.abs(Delta) < 1e-10) {
    // Repeated-root case
    if (Math.abs(q) < 1e-12) {
      // Triple root at 0
      return [0];
    }
    // Double root: t = 3q/p  and simple root: t = -6q/p
    const t1 = (3 * q) / p;
    const t2 = (-6 * q) / p;
    return [t1, t2].sort((a, b) => a - b);
  }

  if (Delta > 0) {
    // Three distinct real roots — trigonometric form (Viète / Cardano-trig)
    // t_k = 2√(-p/3) · cos(⅓ · arccos((3q)/(2p) · √(-3/p)) − 2πk/3)
    const m = 2 * Math.sqrt(-p / 3);
    // clamp to [-1, 1] to guard against tiny floating-point overshoot
    const acosArg = Math.max(-1, Math.min(1, ((3 * q) / (2 * p)) * Math.sqrt(-3 / p)));
    const theta = Math.acos(acosArg) / 3;
    const roots: f64[] = [
      m * Math.cos(theta),
      m * Math.cos(theta - (2 * Math.PI) / 3),
      m * Math.cos(theta - (4 * Math.PI) / 3),
    ];
    return roots.sort((a, b) => a - b);
  }

  // Delta < 0: one real root, two complex conjugates — Cardano's formula
  const sqrtArg = (q / 2) * (q / 2) + (p / 3) * (p / 3) * (p / 3);
  const sqrtVal = Math.sqrt(Math.abs(sqrtArg));
  const u = Math.cbrt(-q / 2 + sqrtVal);
  const v = Math.cbrt(-q / 2 - sqrtVal);
  return [u + v];
}

/**
 * Solve cubic Ax³ + Bx² + Cx + D = 0 and return real roots as radical strings.
 * The five pre-evaluated samples fm2…f2 are used for a fast integer-root
 * short-circuit (rational-roots check on {-2,-1,0,1,2}) before calling the
 * closed-form solver.
 */
function solveCubicRadicals(
  A: f64,
  B: f64,
  C: f64,
  D: f64,
  fm2: f64,
  fm1: f64,
  f0: f64,
  f1: f64,
  f2: f64
): string[] {
  // Fast rational-root short-circuit: if a sample point is an exact root,
  // factor it out and solve the resulting quadratic.
  const candidates: [f64, f64][] = [
    [-2, fm2],
    [-1, fm1],
    [0, f0],
    [1, f1],
    [2, f2],
  ];

  for (const [r, fr] of candidates) {
    if (Math.abs(fr) < 1e-8) {
      // r is a root; divide out (x - r) via synthetic division
      // Ax³ + Bx² + Cx + D = (x - r)(Ax² + (B + rA)x + (C + r(B + rA)))
      const qa = A;
      const qb = B + r * A;
      const qc = C + r * qb;
      // Solve quadratic qa*x² + qb*x + qc = 0
      const disc = qb * qb - 4 * qa * qc;
      const roots: string[] = [formatCoeff(r)];
      if (Math.abs(disc) < 1e-10) {
        roots.push(formatCoeff(-qb / (2 * qa)));
      } else if (disc > 0) {
        const s = Math.sqrt(disc);
        roots.push(formatCoeff((-qb + s) / (2 * qa)));
        roots.push(formatCoeff((-qb - s) / (2 * qa)));
      }
      // disc < 0: complex conjugate pair — omit
      return roots;
    }
  }

  // Depress: x = t - B/(3A)
  const shift = B / (3 * A);
  const p = C / A - (B * B) / (3 * A * A);
  const q = D / A - (B * C) / (3 * A * A) + (2 * B * B * B) / (27 * A * A * A);

  const tRoots = depressedCubicRoots(p, q);
  return tRoots.map((t) => formatCoeff(t - shift));
}

/**
 * Solve quartic Ax⁴ + Bx³ + Cx² + Dx + E = 0 and return real roots as
 * radical strings.
 * Uses Ferrari's method (resolvent cubic) after depressing the quartic.
 * The five pre-evaluated samples fm2…f2 provide a fast integer-root
 * short-circuit before the closed-form path.
 */
function solveQuarticRadicals(
  A: f64,
  B: f64,
  C: f64,
  D: f64,
  E: f64,
  fm2: f64,
  fm1: f64,
  f0: f64,
  f1: f64,
  f2: f64
): string[] {
  // Fast rational-root short-circuit (same set as cubic)
  const candidates: [f64, f64][] = [
    [-2, fm2],
    [-1, fm1],
    [0, f0],
    [1, f1],
    [2, f2],
  ];

  for (const [r, fr] of candidates) {
    if (Math.abs(fr) < 1e-8) {
      // Factor out (x - r) via synthetic division: quartic → cubic
      const c1 = B + r * A;
      const c2 = C + r * c1;
      const c3 = D + r * c2;
      // Resulting cubic: A·x³ + c1·x² + c2·x + c3
      // Use depressed-cubic path (we don't have the cubic evaluations here
      // so we can't use the short-circuit; just call the closed-form directly)
      const shift2 = c1 / (3 * A);
      const p2 = c2 / A - (c1 * c1) / (3 * A * A);
      const q2 = c3 / A - (c1 * c2) / (3 * A * A) + (2 * c1 * c1 * c1) / (27 * A * A * A);
      const tRoots2 = depressedCubicRoots(p2, q2);
      const cubicRoots = tRoots2.map((t) => t - shift2);

      // Combine integer root with cubic roots
      const allRoots = [r, ...cubicRoots];
      return allRoots.map(formatCoeff);
    }
  }

  // Depress the quartic: x = t - B/(4A)
  // Depressed form: t⁴ + p4·t² + q4·t + r4  (no cubic term, leading coeff 1)
  const shift4 = B / (4 * A);
  const p4 = C / A - (6 * B * B) / (16 * A * A);
  const q4 = D / A - (3 * B * C) / (8 * A * A) + (B * B * B) / (8 * A * A * A);
  const r4 =
    E / A -
    (B * D) / (4 * A * A) +
    (B * B * C) / (16 * A * A * A) -
    (3 * B * B * B * B) / (256 * A * A * A * A);

  // Ferrari's method: resolve via the resolvent cubic
  // t⁴ + p4·t² + q4·t + r4 = 0
  // Resolvent cubic: 8m³ + 8p4·m² + (2p4² - 8r4)·m - q4² = 0
  const rA = 8;
  const rB = 8 * p4;
  const rC = 2 * p4 * p4 - 8 * r4;
  const rD = -(q4 * q4);

  // Solve resolvent cubic for m (we need any real root; take the first one)
  const rShift = rB / (3 * rA);
  const rp = rC / rA - (rB * rB) / (3 * rA * rA);
  const rq = rD / rA - (rB * rC) / (3 * rA * rA) + (2 * rB * rB * rB) / (27 * rA * rA * rA);
  const mRoots = depressedCubicRoots(rp, rq);
  const m = mRoots[mRoots.length - 1] - rShift; // pick largest for stability

  // With m known, factor the depressed quartic into two quadratics:
  // (t² + sqrt(2m + p4)·t + (m - q4/(2*sqrt(2m+p4))))
  // (t² - sqrt(2m + p4)·t + (m + q4/(2*sqrt(2m+p4))))
  const inner = 2 * m + p4;
  if (inner < -1e-10) {
    // No real factorisation found from this m; fall back to numerical
    return realRootCoefficients(solve(`${A}*x^4 + ${B}*x^3 + ${C}*x^2 + ${D}*x + ${E}`, 'x'));
  }

  const sqrtInner = Math.sqrt(Math.max(0, inner));
  const real: f64[] = [];

  // Quadratic 1: t² + sqrtInner·t + (m - q4/(2*sqrtInner))
  const offset1 = Math.abs(sqrtInner) < 1e-12 ? 0 : -q4 / (2 * sqrtInner);
  const disc1 = sqrtInner * sqrtInner - 4 * (m + offset1);
  if (disc1 >= -1e-10) {
    const s1 = Math.sqrt(Math.max(0, disc1));
    real.push(-sqrtInner / 2 + s1 / 2 - shift4);
    if (Math.abs(disc1) > 1e-10) real.push(-sqrtInner / 2 - s1 / 2 - shift4);
  }

  // Quadratic 2: t² - sqrtInner·t + (m + q4/(2*sqrtInner))
  const offset2 = Math.abs(sqrtInner) < 1e-12 ? 0 : q4 / (2 * sqrtInner);
  const disc2 = sqrtInner * sqrtInner - 4 * (m + offset2);
  if (disc2 >= -1e-10) {
    const s2 = Math.sqrt(Math.max(0, disc2));
    real.push(sqrtInner / 2 + s2 / 2 - shift4);
    if (Math.abs(disc2) > 1e-10) real.push(sqrtInner / 2 - s2 / 2 - shift4);
  }

  real.sort((a, b) => a - b);
  return real.map(formatCoeff);
}

/**
 * Express a polynomial solution in radical form.
 *
 * Applies the quadratic formula, Cardano's formula (cubic), and
 * Ferrari's method (quartic) to express roots using radicals.
 *
 * @param expr - Polynomial expression string (set equal to 0)
 * @returns Array of root expressions in radical form
 *
 * @example
 * toRadicals('x^2 - 2')  // => ['sqrt(2)', '-sqrt(2)']
 * toRadicals('x^2 + x - 1') // => ['(-1 + sqrt(5))/2', '(-1 - sqrt(5))/2']
 */
export function toRadicals(expr: string): string[] {
  // Only a polynomial has roots in radical form. The fits below read sampled values, and a
  // function such as `sin(x)` also passes a polynomial fit at five points and gets wrong roots.
  try {
    if (readPolynomial(expr, 'x') === null) return [];
  } catch {
    return []; // a degree above the limit
  }
  // Parse polynomial coefficients by evaluating at specific points
  // For ax^2 + bx + c: evaluate at x=0, 1, -1, 2
  const f = (x: f64) => evalAt(expr, 'x', x);

  // Detect degree by testing
  const f0 = f(0);
  const f1 = f(1);
  const fm1 = f(-1);
  const f2 = f(2);
  const fm2 = f(-2);

  // ── Coefficient extraction helpers ──────────────────────────────────────────
  // For a polynomial p(x) = a_n x^n + … evaluated at x ∈ {-2,-1,0,1,2}:
  //
  // Even-part sums cancel odd-degree terms:
  //   f(1)+f(-1) = 2*(a_2 + a_0)          [for quad] or 2*(a_3-terms cancel)
  //   f(2)+f(-2) = 2*(16*a_4 + 4*a_2 + a_0)
  //
  // Odd-part differences cancel even-degree terms:
  //   f(1)-f(-1) = 2*(a_1)                [for linear] or 2*(a_3 + a_1)
  //   f(2)-f(-2) = 2*(8*a_3 + 2*a_1)

  const sumP1 = (f1 + fm1) / 2; // even part at ±1  (cancels odd-degree)
  const sumP2 = (f2 + fm2) / 2; // even part at ±2
  const difP1 = (f1 - fm1) / 2; // odd part at ±1   (cancels even-degree)
  const difP2 = (f2 - fm2) / 2; // odd part at ±2

  // Check if linear: ax + b
  // f(0)=b, f(1)=a+b => a = f(1)-f(0)
  const b_lin = f0;
  const a_lin = f1 - f0;
  if (Math.abs(a_lin * 2 + b_lin - f2) < 1e-8 && Math.abs(-a_lin + b_lin - fm1) < 1e-8) {
    if (Math.abs(a_lin) < 1e-12) return [];
    const root = -b_lin / a_lin;
    return [formatCoeff(root)];
  }

  // Check if quadratic: ax^2 + bx + c
  // f(0)=c, f(1)=a+b+c, f(-1)=a-b+c
  const c = f0;
  const a_plus_b = f1 - c;
  const a_minus_b = fm1 - c;
  const a = (a_plus_b + a_minus_b) / 2;
  const b = (a_plus_b - a_minus_b) / 2;

  // Verify it's quadratic
  if (Math.abs(a * 4 + b * 2 + c - f2) < 1e-6) {
    const disc = b * b - 4 * a * c;
    if (disc < 0) return []; // Complex roots — caller uses polynomialRoot

    if (Math.abs(disc) < 1e-12) {
      return [formatCoeff(-b / (2 * a))];
    }

    if (Math.abs(b) < 1e-12 && Math.abs(a - 1) < 1e-12 && c < 0) {
      const n = -c;
      if (Number.isInteger(n) && n > 0) {
        const sr = Math.sqrt(n);
        if (sr !== Math.floor(sr)) {
          return [`-sqrt(${n})`, `sqrt(${n})`];
        }
      }
    }

    const sqrtDisc = Math.sqrt(disc);
    if (Number.isInteger(disc)) {
      const sdisc = Math.sqrt(disc);
      if (sdisc === Math.floor(sdisc)) {
        const r1 = (-b + sdisc) / (2 * a);
        const r2 = (-b - sdisc) / (2 * a);
        return [formatCoeff(r1), formatCoeff(r2)].sort((x, y) => Number(x) - Number(y));
      }
    }
    const sqrtDiscStr = Number.isInteger(disc) ? `sqrt(${disc})` : formatCoeff(sqrtDisc);

    if (Math.abs(disc) < 1e-12) {
      // Double root
      return [formatCoeff(-b / (2 * a))];
    }

    const denom = 2 * a;
    if (Math.abs(denom - 2) < 1e-12) {
      return [`(${formatCoeff(-b)} + ${sqrtDiscStr})/2`, `(${formatCoeff(-b)} - ${sqrtDiscStr})/2`];
    }
    return [
      `(${formatCoeff(-b)} + ${sqrtDiscStr})/${formatCoeff(denom)}`,
      `(${formatCoeff(-b)} - ${sqrtDiscStr})/${formatCoeff(denom)}`,
    ];
  }

  // ── Cubic: Ax³ + Bx² + Cx + D ──────────────────────────────────────────────
  // Extract coefficients using the 5 evaluation points.
  // Even parts: sumP1 = B + D,  sumP2 = 4B + D  =>  B = (sumP2 - D)/4 - ...
  //   sumP2 - sumP1 = 3B  =>  B = (sumP2 - sumP1) / 3
  //   D = sumP1 - B
  // Odd parts:  difP1 = A + C,  difP2 = 8A + 2C
  //   difP2 - 2*difP1 = 6A  =>  A = (difP2 - 2*difP1) / 6
  //   C = difP1 - A
  const cub_B = (sumP2 - sumP1) / 3;
  const cub_D = sumP1 - cub_B;
  const cub_A = (difP2 - 2 * difP1) / 6;
  const cub_C = difP1 - cub_A;

  // Verify it's cubic: check f(0)=D and that f(2) matches (already encoded in
  // the extraction, but we also ensure it's not actually quartic+).
  // A quartic would show a residual when we subtract our cubic fit.
  const cubicFit2 = cub_A * 8 + cub_B * 4 + cub_C * 2 + cub_D;
  const cubicFitM2 = -cub_A * 8 + cub_B * 4 - cub_C * 2 + cub_D;

  if (
    Math.abs(cub_D - f0) < 1e-6 &&
    Math.abs(cubicFit2 - f2) < 1e-6 &&
    Math.abs(cubicFitM2 - fm2) < 1e-6 &&
    Math.abs(cub_A) > 1e-8
  ) {
    return solveCubicRadicals(cub_A, cub_B, cub_C, cub_D, fm2, fm1, f0, f1, f2);
  }

  // ── Quartic: Ax⁴ + Bx³ + Cx² + Dx + E ─────────────────────────────────────
  // Extract coefficients using all 5 evaluation points.
  // Even parts: sumP1 = A + C + E,   sumP2 = 16A + 4C + E
  //   sumP2 - 4*sumP1 = 12A  =>  A = (sumP2 - 4*sumP1 + 3*E) / 12
  // Odd parts:  difP1 = B + D,        difP2 = 8B + 2D
  //   difP2 - 2*difP1 = 6B  =>  B = (difP2 - 2*difP1) / 6
  const qrt_E = f0;
  const qrt_A = (sumP2 - 4 * sumP1 + 3 * qrt_E) / 12;
  const qrt_C = sumP1 - qrt_A - qrt_E;
  const qrt_B = (difP2 - 2 * difP1) / 6;
  const qrt_D = difP1 - qrt_B;

  const quarticFit2 = qrt_A * 16 + qrt_B * 8 + qrt_C * 4 + qrt_D * 2 + qrt_E;
  const quarticFitM2 = qrt_A * 16 - qrt_B * 8 + qrt_C * 4 - qrt_D * 2 + qrt_E;

  if (
    Math.abs(quarticFit2 - f2) < 1e-6 &&
    Math.abs(quarticFitM2 - fm2) < 1e-6 &&
    Math.abs(qrt_A) > 1e-8
  ) {
    return solveQuarticRadicals(qrt_A, qrt_B, qrt_C, qrt_D, qrt_E, fm2, fm1, f0, f1, f2);
  }

  // Higher degree: the real roots of the polynomial, as numbers. An input that is no polynomial
  // has no radical form, and `solve` throws for it: the answer is then no roots.
  try {
    return realRootCoefficients(solve(expr, 'x'));
  } catch {
    return [];
  }
}

/** The real numeric roots of a `solve` result, written as coefficients. */
function realRootCoefficients(roots: ReadonlyArray<f64 | Complex | string>): string[] {
  return roots.filter((r): r is f64 => typeof r === 'number').map(formatCoeff);
}

/**
 * Construct a piecewise function.
 *
 * Returns a function that evaluates the appropriate expression based
 * on the condition that is satisfied.
 *
 * @param conditions - Array of condition expression strings
 * @param values - Array of value expression strings (one more than conditions for default)
 * @returns A function that evaluates the piecewise expression
 *
 * @example
 * const f = piecewise(
 *   ['x < 0', 'x >= 0'],
 *   ['-x', 'x']
 * );
 * f({ x: -3 }); // => 3
 * f({ x: 5 });  // => 5
 */
export function piecewise(
  conditions: string[],
  values: string[]
): (scope: Record<string, f64>) => f64 {
  if (values.length < conditions.length) {
    throw new Error('values must have at least as many entries as conditions');
  }

  return (scope: Record<string, f64>): f64 => {
    for (let i = 0; i < conditions.length; i++) {
      // Evaluate condition
      const condResult = evalWith(conditions[i], scope);
      if (condResult) {
        return evalWith(values[i], scope);
      }
    }
    // Default value (last in values if more than conditions)
    if (values.length > conditions.length) {
      return evalWith(values[values.length - 1], scope);
    }
    return NaN;
  };
}

/**
 * Solve an ordinary differential equation.
 *
 * Handles separable and linear first/second-order ODEs numerically
 * using the Runge-Kutta 4th order method.
 *
 * For an ODE dy/dx = f(x, y), returns solution values at specified points.
 *
 * @param ode - Right-hand side expression f(x, y) where dy/dx = f(x, y)
 * @param y - Dependent variable name
 * @param x - Independent variable name
 * @param x0 - Initial x value
 * @param y0 - Initial y value (or [y0, dy0] for 2nd order)
 * @param xEnd - End x value
 * @param steps - Number of steps (default 100)
 * @returns Array of {x, y} points
 *
 * @example
 * odeGeneral('y', 'y', 'x', 0, 1, 1, 100) // dy/dx = y, y(0)=1 => e^x
 */
export function odeGeneral(
  ode: string,
  y: string,
  x: string,
  x0: f64,
  y0: f64,
  xEnd: f64,
  steps: number = 100
): Array<{ x: f64; y: f64 }> {
  const h = (xEnd - x0) / steps;
  const result: Array<{ x: f64; y: f64 }> = [];

  let xCurr = x0;
  let yCurr = y0;

  result.push({ x: xCurr, y: yCurr });

  for (let i = 0; i < steps; i++) {
    // RK4
    const scope = { [x]: xCurr, [y]: yCurr };
    const k1 = evalWith(ode, scope);

    const k2 = evalWith(ode, { [x]: xCurr + h / 2, [y]: yCurr + (h * k1) / 2 });
    const k3 = evalWith(ode, { [x]: xCurr + h / 2, [y]: yCurr + (h * k2) / 2 });
    const k4 = evalWith(ode, { [x]: xCurr + h, [y]: yCurr + h * k3 });

    yCurr += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    xCurr += h;
    result.push({ x: xCurr, y: yCurr });
  }

  return result;
}

/**
 * Compute the curl of a 3D vector field.
 *
 * curl(F) = (dF3/dy - dF2/dz, dF1/dz - dF3/dx, dF2/dx - dF1/dy)
 *
 * @param exprs - Three expression strings [F1, F2, F3]
 * @param vars - Three variable names [x, y, z]
 * @param scope - Point at which to evaluate
 * @returns Three-element array [curl_x, curl_y, curl_z]
 *
 * @example
 * // F = (y, -x, 0), curl = (0, 0, -2)
 * curl(['y', '-x', '0'], ['x', 'y', 'z'], { x: 0, y: 0, z: 0 })
 * // => [0, 0, -2]
 */
export function curl(exprs: string[], vars: string[], scope: Record<string, f64>): [f64, f64, f64] {
  if (exprs.length !== 3 || vars.length !== 3) {
    throw new Error('curl requires exactly 3 expressions and 3 variables');
  }

  const [F1, F2, F3] = exprs;
  const [x, y, z] = vars;

  // curl = (dF3/dy - dF2/dz, dF1/dz - dF3/dx, dF2/dx - dF1/dy)
  const dF3dy = partialDerivative(F3, y, scope);
  const dF2dz = partialDerivative(F2, z, scope);
  const dF1dz = partialDerivative(F1, z, scope);
  const dF3dx = partialDerivative(F3, x, scope);
  const dF2dx = partialDerivative(F2, x, scope);
  const dF1dy = partialDerivative(F1, y, scope);

  return [dF3dy - dF2dz, dF1dz - dF3dx, dF2dx - dF1dy];
}

// =============================================================================
// inverseLaplaceTransform — ported from mathjs v15.2.0 (commit 6f4171662)
// Numerical pattern-matching against known Laplace transform pairs.
// =============================================================================

function iltEvalAt(node: MathNode, sVar: string, val: f64): f64 | null {
  try {
    const result = node.evaluate({ [sVar]: val });
    if (typeof result === 'number' && isFinite(result)) return result;
    return null;
  } catch {
    return null;
  }
}

function iltMatchPattern(node: MathNode, sVar: string, pattern: string): boolean {
  const checkNode = parse(pattern.replace(/s/g, sVar));
  const testPoints = [2, 3, 5, 7, 11];
  for (const p of testPoints) {
    const v1 = iltEvalAt(node, sVar, p);
    const v2 = iltEvalAt(checkNode, sVar, p);
    if (v1 === null || v2 === null) return false;
    // Relative to the values: an absolute 1e-9 read 1/(s - 1e-9) as 1/s.
    if (Math.abs(v1 - v2) > 1e-12 * Math.max(Math.abs(v1), Math.abs(v2))) return false;
  }
  return true;
}

function iltGcd(a: number, b: number): number {
  return euclidSnap(a, b, Math.round);
}

function iltNiceNumber(val: f64): string {
  const rounded = Math.round(val);
  if (Math.abs(val - rounded) < 1e-8) return String(rounded);
  for (let den = 2; den <= 12; den++) {
    const num = Math.round(val * den);
    if (Math.abs(val - num / den) < 1e-8) {
      const g = iltGcd(Math.abs(num), den);
      const n = num / g;
      const d = den / g;
      return d === 1 ? String(n) : n + '/' + d;
    }
  }
  return val.toPrecision(6);
}

function iltFactorial(n: number): f64 {
  if (n <= 1) return 1;
  let result: f64 = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function iltMatchQuadratic(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  if (v2 === null || v3 === null || v5 === null) return null;

  if (Math.abs(v2) > 1e-12 && Math.abs(v3) > 1e-12) {
    const b2fromV2 = 2 / v2 - 4;
    const b2fromV3 = 3 / v3 - 9;

    if (b2fromV2 > 0 && Math.abs(b2fromV2 - b2fromV3) < 1e-6) {
      const b = Math.sqrt(b2fromV2);
      const expected = 5 / (25 + b2fromV2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const bStr = iltNiceNumber(b);
        return 'cos(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2fromV2 = 4 - 2 / v2;
    const a2fromV3 = 9 - 3 / v3;
    if (a2fromV2 > 0 && Math.abs(a2fromV2 - a2fromV3) < 1e-6) {
      const a = Math.sqrt(a2fromV2);
      const expected = 5 / (25 - a2fromV2);
      if (isFinite(expected) && Math.abs(v5 - expected) < 1e-8) {
        const aStr = iltNiceNumber(a);
        return 'cosh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  if (Math.abs(v2 - v3) > 1e-12) {
    const b2 = (9 * v3 - 4 * v2) / (v2 - v3);
    if (b2 > 0) {
      const c = v2 * (4 + b2);
      const b = Math.sqrt(b2);
      const expected = c / (25 + b2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const coeff = c / b;
        const bStr = iltNiceNumber(b);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sin(' + bStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sin(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2sinh = (9 * v3 - 4 * v2) / (v3 - v2);
    if (a2sinh > 0) {
      const c2 = v2 * (4 - a2sinh);
      const a = Math.sqrt(a2sinh);
      const expected2 = c2 / (25 - a2sinh);
      if (isFinite(expected2) && Math.abs(v5 - expected2) < 1e-8) {
        const coeff = c2 / a;
        const aStr = iltNiceNumber(a);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sinh(' + aStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sinh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  return null;
}

function iltMatchPower(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  if (v2 === null || Math.abs(v2) < 1e-15) return null;

  for (let n = 1; n <= 10; n++) {
    const testVal = Math.pow(2, n) * v2;
    const v3 = iltEvalAt(node, sVar, 3);
    const v5 = iltEvalAt(node, sVar, 5);
    if (v3 === null || v5 === null) return null;

    const c3 = Math.pow(3, n) * v3;
    const c5 = Math.pow(5, n) * v5;

    if (Math.abs(testVal - c3) < 1e-8 && Math.abs(testVal - c5) < 1e-8) {
      const c = testVal;
      const fact = iltFactorial(n - 1);
      const coeff = c / fact;
      if (n === 1) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? '1' : coeffStr;
      }
      if (n === 2) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? tVar : coeffStr + ' * ' + tVar;
      }
      const power = n - 1;
      const coeffStr = iltNiceNumber(coeff);
      const term = tVar + '^' + power;
      return Math.abs(coeff - 1) < 1e-8 ? term : coeffStr + ' * ' + term;
    }
  }

  return null;
}

function iltMatchExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  const v7 = iltEvalAt(node, sVar, 7);
  if (v3 === null || v5 === null || v7 === null) return null;
  if (Math.abs(v3) < 1e-15) return null;

  const aFromV3 = 3 - 1 / v3;
  const aFromV5 = 5 - 1 / v5;
  const aFromV7 = 7 - 1 / v7;

  if (Math.abs(aFromV3 - aFromV5) < 1e-8 && Math.abs(aFromV3 - aFromV7) < 1e-8) {
    const a = aFromV3;
    const aStr = iltNiceNumber(a);
    if (Math.abs(a) < 1e-8) {
      return 'e^(0)';
    }
    if (a > 0) {
      return 'e^(' + aStr + ' * ' + tVar + ')';
    } else {
      const absA = iltNiceNumber(-a);
      return 'e^(-' + absA + ' * ' + tVar + ')';
    }
  }

  return null;
}

function iltMatchScaledExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const s1 = 3;
  const s2 = 5;
  const s3 = 7;
  const v1 = iltEvalAt(node, sVar, s1);
  const v2 = iltEvalAt(node, sVar, s2);
  const v3 = iltEvalAt(node, sVar, s3);
  if (v1 === null || v2 === null || v3 === null) return null;
  if (Math.abs(v2 - v1) < 1e-12) return null;

  const a = (s2 * v2 - s1 * v1) / (v2 - v1);
  const c = v1 * (s1 - a);

  const expected = c / (s3 - a);
  if (!isFinite(expected) || Math.abs(v3 - expected) > 1e-8) return null;
  if (Math.abs(c) < 1e-12) return null;

  const aStr = iltNiceNumber(a);
  const cStr = iltNiceNumber(c);

  let expPart: string;
  if (Math.abs(a) < 1e-8) {
    expPart = '1';
  } else if (a > 0) {
    expPart = 'e^(' + aStr + ' * ' + tVar + ')';
  } else {
    const absA = iltNiceNumber(-a);
    expPart = 'e^(-' + absA + ' * ' + tVar + ')';
  }

  if (Math.abs(c - 1) < 1e-8) {
    return expPart;
  }
  if (Math.abs(a) < 1e-8) {
    return cStr;
  }
  return cStr + ' * ' + expPart;
}

function iltTableLookup(node: MathNode, sVar: string, tVar: string): string | null {
  if (iltMatchPattern(node, sVar, '1/s')) return '1';
  if (iltMatchPattern(node, sVar, '1/s^2')) return tVar;

  const quadResult = iltMatchQuadratic(node, sVar, tVar);
  if (quadResult !== null) return quadResult;

  const powerResult = iltMatchPower(node, sVar, tVar);
  if (powerResult !== null) return powerResult;

  const expResult = iltMatchExponential(node, sVar, tVar);
  if (expResult !== null) return expResult;

  const scaledExpResult = iltMatchScaledExponential(node, sVar, tVar);
  if (scaledExpResult !== null) return scaledExpResult;

  return null;
}

function iltSimplifyNode(node: MathNode): MathNode {
  return node;
}

function _inverseLaplaceNode(node: MathNode, sVar: string, tVar: string): string {
  let simplified: MathNode;
  try {
    simplified = iltSimplifyNode(node);
  } catch {
    simplified = node;
  }

  // Dynamic AST inspection: narrow by `type`/`op` then read operator args.
  const nodeAny = simplified as unknown as {
    type: string;
    op?: string;
    args: MathNode[];
  };

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '+') {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' + ' + right;
  }

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '-' && nodeAny.args.length === 2) {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' - ' + right;
  }

  const result = iltTableLookup(simplified, sVar, tVar);
  if (result !== null) return result;

  const exprStr = simplified.toString();
  throw new Error(
    'inverseLaplaceTransform: could not find inverse Laplace transform for "' +
      exprStr +
      '". Pattern not recognized in lookup table.'
  );
}

/**
 * Compute the inverse Laplace transform using a lookup table of known transform pairs.
 *
 * Given an expression F(s) in the s-domain, returns the time-domain
 * function f(t) by matching known Laplace transform pairs numerically.
 *
 * Supported patterns:
 *   - 1/s               → 1          (unit step)
 *   - 1/s^2             → t          (ramp)
 *   - c/s^n             → c * t^(n-1) / (n-1)!  (power)
 *   - 1/(s - a)         → e^(at)     (exponential)
 *   - c/(s - a)         → c * e^(at) (scaled exponential)
 *   - s/(s^2 + b^2)     → cos(b*t)
 *   - b/(s^2 + b^2)     → sin(b*t)
 *   - s/(s^2 - a^2)     → cosh(a*t)
 *   - a/(s^2 - a^2)     → sinh(a*t)
 *
 * For sums/differences, each term is transformed independently.
 *
 * @param expr - Expression in the s-domain (string or parsed Node)
 * @param sVar - Name of the s-domain variable (default: 's')
 * @param tVar - Name of the time variable (default: 't')
 * @returns Time-domain expression as a string
 *
 * @example
 * inverseLaplaceTransform('1/s', 's', 't')          // => '1'
 * inverseLaplaceTransform('1/s^2', 's', 't')        // => 't'
 * inverseLaplaceTransform('1/(s - 2)', 's', 't')    // => 'e^(2 * t)'
 * inverseLaplaceTransform('s/(s^2 + 4)', 's', 't')  // => 'cos(2 * t)'
 * inverseLaplaceTransform('2/(s^2 + 4)', 's', 't')  // => 'sin(2 * t)'
 */
export function inverseLaplaceTransform(
  expr: string | MathNode,
  sVar: string = 's',
  tVar: string = 't'
): string {
  let node: MathNode;
  if (typeof expr === 'string') {
    node = parse(expr);
  } else {
    node = expr;
  }
  const tree = parseTree(node.toString());
  if (tree !== null && hasInseparablePoles(tree, sVar)) {
    throw new Error(
      'inverseLaplaceTransform: the poles of "' +
        node.toString() +
        '" are too close to separate; the lookup table cannot match it.'
    );
  }
  return _inverseLaplaceNode(node, sVar, tVar);
}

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
function _casDerivativeOne(expr: string, variable: string): string {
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
