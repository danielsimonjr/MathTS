import { parse, evaluate, compileExpr } from '../../../../functions/src/support/evaluate.js';
import { Complex } from '@danielsimonjr/mathts-core';
import { parseTree } from './syntax-tree.js';
import { jetCoefficients } from '../series/taylor-jet.js';
import { derivative as factoryDerivative } from '../../../../functions/src/factories/index.js';

// =============================================================================
// Type Aliases
// =============================================================================

/** Double-precision numeric value used by the CAS. */
type f64 = number;
/** Expression node returned by the parser. */
type MathNode = ReturnType<typeof parse>;

// =============================================================================
// Internal Helpers
// =============================================================================

/**
 * Helper to safely evaluate a pure numeric expression string.
 * This function avoids `new Function` and uses a simple recursive-descent
 * parser to compute the result of basic arithmetic safely.
 */
export function _evalNumeric(exprStr: string): string | undefined {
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
export function evalAt(expr: string, varName: string, value: f64): f64 {
  return evaluate(expr, { [varName]: value }) as f64;
}

/**
 * Compile `expr` once and return a single-variable evaluator.
 *
 * Compilation is lazy (first call) so syntax errors surface at evaluation time,
 * exactly as with {@link evalAt}; callers that wrap evaluation in try/catch keep
 * their behaviour. Uses the same engine and scope as `evaluate`.
 */
export function compileAt(expr: string, varName: string): (x: f64) => f64 {
  let compiled: ReturnType<typeof compileExpr> | undefined;
  return (x: f64): f64 => {
    compiled ??= compileExpr(expr);
    return compiled.evaluate({ [varName]: x }) as f64;
  };
}

/**
 * Compile `expr` once and return a single-variable evaluator preserving Units and numbers.
 */
export function compileAtValue(expr: string, varName: string): (x: unknown) => unknown {
  let compiled: ReturnType<typeof compileExpr> | undefined;
  return (x: unknown): unknown => {
    compiled ??= compileExpr(expr);
    return compiled.evaluate({ [varName]: x });
  };
}

/**
 * Evaluate an expression with a scope of variable bindings.
 */
export function evalWith(expr: string, scope: Record<string, f64>): f64 {
  return evaluate(expr, scope) as f64;
}

/**
 * Compute the kth numerical derivative of expr at x0 using finite differences.
 * Uses central differences with Richardson extrapolation for accuracy.
 */
export function numericalDerivative(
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
export function taylorCoefficients(expr: string, varName: string, x0: f64, n: number): f64[] {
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
export function formatCoeff(c: f64): string {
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
  let digits = mantissa;
  if (mantissa.includes('.')) {
    let end = mantissa.length;
    while (end > 0 && mantissa.charCodeAt(end - 1) === 48) end--;
    if (end > 0 && mantissa.charCodeAt(end - 1) === 46) end--;
    digits = end === mantissa.length ? mantissa : mantissa.slice(0, end);
  }
  return exponent === undefined ? digits : `${digits}e${exponent}`;
}

/**
 * Build a polynomial term string.
 */
export function buildTerm(c: f64, varName: string, x0: f64, power: number): string {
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
// Variable assumptions store (module-level state shared with typed/algebra)
// =============================================================================

export { assumptions } from '../../../../functions/src/typed/algebra/assumptions-store.js';

export { factorial as casFactorial, type MathNode as ParsedNode };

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
