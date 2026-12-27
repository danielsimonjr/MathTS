import {
  polynomialGCD,
  polyder,
  polynomialQuotient,
} from '../../../../functions/src/typed/algebra.js';
import { parseEquationSx, printSx, requireVariable } from '../exact-expression/sx-text.js';
import {
  NoExactSolutionError,
  type SolutionSet,
  solveEquation,
} from '../equation-solving/exact-solve.js';
import { solveSystem, type SystemSolution } from '../equation-solving/exact-system.js';
import { orderConstants } from '../equation-solving/polynomial-radicals.js';
import { isInequality, pieceText, reducePieces } from '../function-properties/reduce-conditions.js';
import { scaleToSafeIntegers } from '../../../../functions/src/typed/algebra/polynomial-cas.js';
import { eig } from '@danielsimonjr/mathts-matrix';
import { companion } from '../../../../functions/src/numeric/linalg-extra.js';
import { Complex } from '@danielsimonjr/mathts-core';
import { simplify as factorySimplify } from '../../../../functions/src/factories/index.js';
import { realRoots } from '../../../../functions/src/typed/polynomial/real-roots.js';
import { findRoot } from '../../../../functions/src/typed/numeric.js';
import { compileAt } from './helpers.js';
import { partialDerivative } from './calculus.js';
import { solveElementary } from '../equation-solving/elementary-solve.js';
import {
  parseTree,
  polynomialCoefficients,
  PolynomialDegreeError,
  MAX_POLYNOMIAL_DEGREE,
  containsSymbol,
} from './syntax-tree.js';
import {
  closedFormRoots,
  snapRoot,
  refineComplexRoot,
} from '../equation-solving/closed-form-roots.js';
import {
  exactLinearRoot,
  exactLinearText,
  exactQuadraticRoots,
} from '../equation-solving/exact-roots.js';
import { formatCoeff } from './helpers.js';
import { _casDerivativeOne } from './helpers.js';
import { solveParametricLinearQuadratic } from '../symbolic-solve/parametric-poly.js';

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

/** Remove repeated integer factors before isolating or refining roots. */
function distinctRootPolynomial(dense: readonly number[]): readonly number[] {
  // A multiple root is ill-conditioned in floating point: a double root is only good to about
  // 1e-8. With integer coefficients the gcd is exact, so isolate on the square-free part, whose
  // roots are the same and all simple.
  let squareFree: readonly f64[] = dense;
  if (dense.every(Number.isSafeInteger)) {
    const common = polynomialGCD([...dense], polyder([...dense]));
    if (common.length > 1) squareFree = polynomialQuotient([...dense], common);
  }
  return squareFree;
}

/**
 * All distinct real roots of a polynomial of degree 4 or more (dense ascending coefficients), by
 * Sturm isolation over the whole real line (`realRoots`).
 */
export function sturmRoots(dense: readonly f64[]): f64[] {
  return isolateRealRoots(distinctRootPolynomial(dense), dense);
}

function isolateRealRoots(squareFree: readonly number[], dense: readonly number[]): number[] {
  const found = realRoots([...squareFree])
    .map((r) => snapRoot(dense, polishRoot(squareFree, r)))
    .sort((a, b) => a - b);
  // Sturm isolation gives distinct roots; a polish step can still bring two onto one value.
  return found.filter(
    (r, i) =>
      i === 0 || Math.abs(r - found[i - 1]) > 1e-12 * Math.max(Math.abs(r), Math.abs(found[i - 1]))
  );
}

/** Keep the Sturm roots first. Complete the set with non-real companion eigenvalues. */
function higherDegreeRoots(dense: number[]): SolveResult {
  // Decimal coefficients can also encode repeated factors. Use the exact GCD
  // only when every coefficient scales to a safe integer.
  const scaled = scaleToSafeIntegers(dense);
  const reduced = distinctRootPolynomial(scaled ?? dense);
  const poly = reduced.length === dense.length ? dense : reduced;
  const real = isolateRealRoots(poly, dense);
  if (real.length === poly.length - 1) return real;
  const { values } = eig(companion([...poly].reverse()), { computeVectors: false });
  const complex = values
    .filter((z) => z.im !== 0)
    .map((z) => refineComplexRoot(poly, new Complex(z.re, z.im)));
  if (
    real.length + complex.length !== poly.length - 1 ||
    complex.some((z) => !Number.isFinite(z.abs()) || z.im === 0)
  ) {
    throw new RangeError('solve: could not resolve all distinct polynomial roots');
  }
  return [...real, ...complex];
}

/** Exact roots of a polynomial of degree 1 to 3: closed form, real and complex. */
function lowDegreeRoots(dense: readonly f64[]): SolveResult {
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
  }
  return roots;
}

const isTextList = (value: unknown): value is readonly string[] =>
  Array.isArray(value) && value.length > 0 && value.every((v) => typeof v === 'string');

/** The general exact solver with the name of the caller in its messages. */
function generalSolution(equation: string, varName: string, caller: string): SolutionSet {
  const e = parseEquationSx(equation, caller);
  try {
    return solveEquation(e, requireVariable(varName, caller));
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    throw new Error(`${caller}: no exact solution found for "${equation}": ${error.message}`);
  }
}

/** Every solution of one equation as exact text, for `solve(..., { exact: true })`. */
function exactRootTexts(equation: string, varName: string): string[] {
  const found = generalSolution(equation, varName, 'solve');
  if (found.identity) throw identityError('solve', varName, equation);
  if (found.families.length > 0) {
    throw new Error(
      `solve: the solutions of "${equation}" repeat with period ` +
        `${printSx(found.families[0].period)}, so no finite list holds them. ` +
        `solveExact("${equation}", "${varName}", { radicals: true }) returns one member of ` +
        'each family and the period.'
    );
  }
  if (found.unresolved.length > 0) {
    throw new Error(
      `solve: "${equation}" has a factor of degree ${found.unresolved[0].poly.length - 1} ` +
        'without a radical form. Leave out { exact: true } for the roots as numbers.'
    );
  }
  return orderConstants(found.roots).map(printSx);
}

/** `solve` for a list of equations. */
function solveEquations(
  equations: readonly string[],
  unknowns: string | readonly string[],
  options?: SolveOptions
): SystemSolutionRecord[] {
  const names = typeof unknowns === 'string' ? [unknowns] : [...unknowns];
  if (names.length === 0) throw new TypeError('solve: give at least one unknown');
  names.forEach((v) => requireVariable(v, 'solve', 'unknown'));
  if (options?.numeric === true) {
    throw new RangeError('solve: a system has no numeric scan; use NSolve or fsolve');
  }
  const system = equations.map((e) => {
    if (isInequality(e)) throw new RangeError('solve: a system of inequalities needs Reduce');
    return parseEquationSx(e, 'solve');
  });
  let solutions: readonly SystemSolution[];
  try {
    solutions = solveSystem(system, names);
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    throw new Error(`solve: no exact solution found: ${error.message}. Use NSolve for numbers.`);
  }
  return solutions.map((s) => {
    const record: SystemSolutionRecord = {};
    for (const v of names) {
      const value = s.get(v);
      if (value === undefined) continue;
      record[v] =
        value.kind === 'num' && options?.exact !== true
          ? Number(value.value.num) / Number(value.value.den)
          : printSx(value);
    }
    return record;
  });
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
  /**
   * Return every solution as exact text: radicals for polynomials of degree 3 and 4, other
   * symbols as parameters, `lambertW` for `x*exp(x) = 2`. Default false.
   */
  exact?: boolean;
}

/** One solution of a system of equations: the value of each unknown. */
export type SystemSolutionRecord = Record<string, f64 | Complex | string>;

/** Options of {@link solveExact}. */
export interface SolveExactOptions {
  /**
   * Also solve polynomials of degree 3 and more in radicals (complex roots included), and
   * equations outside the form `a*F(p*x + q) = b`. Default false.
   */
  radicals?: boolean;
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
 * - **Polynomial, degree 4 or more:** Sturm isolation gives the distinct real roots in
 *   ascending order. Newton refinement of companion eigenvalues gives the non-real roots.
 *   These are floating-point approximations. Unresolved roots raise an error.
 *   A coefficient may be any real constant (`pi*x^4 - 1`). `solve` reads the polynomial from
 *   the syntax tree of the equation, not from sample values.
 * - **Polynomial with every coefficient zero** (`x^2 - x^2`, `(x - x)^1000000000`, `0*x = 0`),
 *   or any expression that the simplifier reduces to 0 (`sin(x) - sin(x)`): every value is a
 *   solution, so no finite list holds the set. `solve` throws an `Error`. It never returns `[]`
 *   for an identity, because `[]` means that the equation has no solutions (`1 = 2`).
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
 * With `{ exact: true }` every root is exact text, and other symbols are parameters.
 *
 * An inequality (`<`, `<=`, `>`, `>=`, `!=`) gives the pieces of its real solution set as text;
 * `Reduce` gives them as one condition.
 *
 * A list of equations with a list of unknowns is a system. Each solution is one record; a
 * rational value is a number and any other value is exact text. An unknown that the equations
 * leave free is missing from the record.
 *
 * @example
 * solve('x^2 > 4', 'x')                         // => ['x < -2', 'x > 2']
 * solve(['x + y = 3', 'x*y = 2'], ['x', 'y'])   // => [{ x: 1, y: 2 }, { x: 2, y: 1 }]
 * solve('x^3 = a', 'x', { exact: true })[0]     // => 'a^(1/3)'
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
 * @returns The distinct roots: real numbers (sorted) then Complex for a polynomial,
 *   or exact text roots.
 * @throws An `Error` when every value is a solution, when the solutions repeat with a period
 *   ({@link solveExact} returns them), or when the equation has no closed form and no numeric
 *   scan was asked for.
 * @throws A `PolynomialDegreeError` when the polynomial has a degree above 1000.
 * @throws A `RangeError` when roots cannot be resolved or `numeric: true` has no valid `range`.
 */
export function solve(
  equations: readonly string[],
  unknowns: string | readonly string[],
  options?: SolveOptions
): SystemSolutionRecord[];
export function solve(equation: unknown, varName: string, options?: SolveOptions): SolveResult;
export function solve(
  equation: unknown,
  varName: string | readonly string[],
  options?: SolveOptions
): SolveResult | SystemSolutionRecord[] {
  if (isTextList(equation)) return solveEquations(equation, varName, options);
  if (typeof equation !== 'string') {
    throw new TypeError(
      'solve(equation, variable) is symbolic; for linear systems A x = b use linsolve or lusolve'
    );
  }
  if (typeof varName !== 'string') return solveEquations([equation], varName, options);
  const scanRange = readScanRange(options);
  if (scanRange === null && isInequality(equation)) {
    return reducePieces(equation, varName, undefined, 'solve').map(
      (piece) => pieceText(piece, varName) || `-Infinity < ${varName} < Infinity`
    );
  }
  if (scanRange === null && options?.exact === true) return exactRootTexts(equation, varName);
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
    return dense.length <= 4 ? lowDegreeRoots(dense) : higherDegreeRoots(dense);
  }

  const outcome = solveElementary(expr, varName);
  if (outcome === null) {
    // A difference that the simplifier reduces to 0 (`sin(x) - sin(x)`) is an identity, not a
    // form that has no solution.
    if (simplifiesToZero(expr)) throw identityError('solve', varName, equation);
    if (!containsSymbol(tree, varName)) {
      throw new Error(`solve: the equation does not contain the requested variable "${varName}"`);
    }
    const parametric = solveParametricLinearQuadratic(expr, varName);
    if (parametric !== null) return parametric;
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

/** The general exact solver behind `solveExact(..., { radicals: true })`. */
function generalExactSolution(equation: string, varName: string): ExactSolution {
  const found = generalSolution(equation, varName, 'solveExact');
  if (found.identity) throw identityError('solveExact', varName, equation);
  if (found.unresolved.length > 0) {
    throw new Error(
      `solveExact: "${equation}" has a factor of degree ${found.unresolved[0].poly.length - 1} ` +
        'without a radical form. Use solve for the roots as numbers.'
    );
  }
  if (found.families.length === 0) {
    return { roots: orderConstants(found.roots).map(printSx), period: null };
  }
  const periods = new Set(found.families.map((f) => printSx(f.period)));
  if (periods.size > 1 || found.roots.length > 0) {
    throw new Error(
      `solveExact: the solutions of "${equation}" have no common period. ` +
        'Reduce with a bounded domain lists the solutions in it.'
    );
  }
  return {
    roots: orderConstants(found.families.map((f) => f.base)).map(printSx),
    period: [...periods][0],
  };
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
 * With `{ radicals: true }` the general exact solver runs: polynomials of any degree with a
 * radical form (complex roots included), polynomials in one function of the variable, sums of
 * sines and cosines, and `lambertW` forms. Then `roots` holds one member of each family.
 *
 * @param equation - Expression (`expr = 0`) or equation with one `=` sign.
 * @param varName  - Variable to solve for.
 * @param options  - `{ radicals: true }` for the general exact solver.
 * @returns The principal roots as text, and the period as text or `null`.
 * @throws An `Error` when the equation is not of the form `a*F(p*x + q) = b` or a polynomial of
 *   degree 1 or 2 (use {@link solve} for a polynomial of a higher degree), when every value is a
 *   solution, or when a constant of it has no exact text.
 */
export function solveExact(
  equation: unknown,
  varName: string,
  options: SolveExactOptions = {}
): ExactSolution {
  if (typeof equation !== 'string') {
    throw new TypeError('solveExact(equation, variable) takes the equation as a string');
  }
  if (options.radicals === true) return generalExactSolution(equation, varName);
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

/**
 * Return the distinct real roots as text. Use exact radicals for quadratic
 * irrationals and numeric text for the other real roots. Read coefficients
 * directly so that a higher degree cannot alias a cubic at five sample points.
 *
 * @param expr - Polynomial expression in x (set equal to zero)
 * @returns Real root expressions, or an empty list for a non-polynomial
 *
 * @example
 * toRadicals('x^2 - 2')  // => ['-sqrt(2)', 'sqrt(2)']
 */
export function toRadicals(expr: string): string[] {
  let dense;
  try {
    dense = readPolynomial(expr, 'x');
  } catch {
    return [];
  }
  if (!dense || dense.length < 2) return [];
  if (dense.length > 4) return sturmRoots(dense).map(formatCoeff);
  return lowDegreeRoots(dense).flatMap((r) =>
    typeof r === 'number' ? [formatCoeff(r)] : typeof r === 'string' ? [r] : []
  );
}
