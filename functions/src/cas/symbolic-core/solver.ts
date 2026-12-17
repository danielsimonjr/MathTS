import { polynomialGCD, polyder, polynomialQuotient } from '../../typed/algebra.js';
import { Complex } from '@danielsimonjr/mathts-core';
import { simplify as factorySimplify } from '../../factories/index.js';
import { realRoots } from '../../typed/polynomial/real-roots.js';
import { findRoot } from '../../typed/numeric.js';
import { compileAt, evalAt } from './helpers.js';
import { partialDerivative } from './calculus.js';
import { solveElementary } from '../equation-solving/elementary-solve.js';
import {
  parseTree,
  polynomialCoefficients,
  PolynomialDegreeError,
  MAX_POLYNOMIAL_DEGREE,
  containsSymbol,
} from './syntax-tree.js';
import { closedFormRoots, snapRoot } from '../equation-solving/closed-form-roots.js';
import {
  exactLinearRoot,
  exactLinearText,
  exactQuadraticRoots,
} from '../equation-solving/exact-roots.js';
import { formatCoeff } from './helpers.js';
import { _casDerivativeOne } from './helpers.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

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
export function readPolynomial(expr: string, varName: string): f64[] | null {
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
export function polishRoot(dense: readonly f64[], root: f64): f64 {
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
export function sturmRoots(dense: readonly f64[]): f64[] {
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
