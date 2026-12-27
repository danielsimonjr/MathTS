import { minimalIntegers, readAlgebraic } from '../number-fields/algebraic-tower.js';
import { DSolve, type DSolveResult } from '../differential-equations/dsolve.js';
import { symbolicCurl } from '../vector-fields/symbolic-operators.js';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
  type BuchbergerOptions,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { renderPolynomial } from '../../../../functions/src/typed/polynomial/render.js';
import { gcdNumber } from '@danielsimonjr/mathts-core/internal';
import { evalAt, formatCoeff, evalWith } from './helpers.js';
import { leadingPower } from '../symbolic-asymptotics/asymptotic-sums.js';
import { limit, partialDerivative } from './calculus.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

// =============================================================================
// ADVANCED (8 functions)
// =============================================================================

/** The leading power at plus or minus infinity from the exact expansion, or null. */
function exactLeadingTerm(
  expr: string,
  varName: string,
  towards: f64
): { leadingTerm: string; order: f64; coefficient: f64 } | null {
  if (!/^[A-Za-z_]\w*$/.test(varName)) return null;
  const found = leadingPower(expr, varName, towards < 0);
  if (found === null) return null;
  const { coefficient, power } = found;
  const factor = power === 0 ? '' : power === 1 ? `*${varName}` : `*${varName}^${power}`;
  return { leadingTerm: `${formatCoeff(coefficient)}${factor}`, order: power, coefficient };
}

/**
 * Compute the asymptotic expansion of an expression.
 *
 * Finds the leading-order behavior as the variable approaches
 * the specified limit (typically infinity). At infinity the term is exact for an expression with
 * an expansion in powers of the variable; any other expression is fitted at large values.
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
    const exact = exactLeadingTerm(expr, varName, towards);
    if (exact !== null) return exact;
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
 * Implements Buchberger's algorithm for small systems. Polynomials are
 * represented as expression strings set to 0. Supports monomial orderings
 * `'lex'` (default), `'grlex'`, and `'grevlex'`, as well as optional prime
 * `modulus` for bases over finite fields `F_p`.
 *
 * @param polys - Array of polynomial expression strings
 * @param vars - Variable names
 * @param options - Optional `{ monomialOrder?: 'lex' | 'grlex' | 'grevlex', modulus?: number }`
 * @returns Array of Groebner basis polynomial strings
 *
 * @example
 * groebnerBasis(['x^2 + y - 1', 'x + y^2 - 1'], ['x', 'y'])
 * groebnerBasis(['x^2 + y^2 - 1', 'x - y'], ['x', 'y'], { monomialOrder: 'grevlex' })
 */
export function groebnerBasis(
  polys: string[],
  vars: string[],
  options?: BuchbergerOptions
): string[] {
  if (!Array.isArray(polys) || !Array.isArray(vars)) {
    throw new TypeError('groebnerBasis: polys and vars must be string arrays');
  }
  const parsed = polys.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed, options);
  return basis.map((b) => idealPolyToString(b, vars));
}

/**
 * Compute the minimal polynomial of a numerical algebraic expression.
 *
 * An exact constant (rational numbers, `i`, radicals, `sin`, `cos` and `tan` of rational multiples
 * of `pi`, `Root([c0, ...], k)`) gives the exact answer, up to degree 64. Text with a decimal
 * number is read as an approximation: a polynomial with small integer coefficients and a degree of
 * at most 6 that has the value as a root is searched for.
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
  if (typeof expr === 'string' && !/\d*\.\d|\d[eE][+-]?\d/.test(expr)) {
    const exact = exactMinimalPolynomial(expr);
    if (exact !== null) {
      return renderPolynomial(
        exact.map((c, k) => ({ exps: [k], coeff: String(c) })),
        [varName]
      );
    }
  }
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

/** The minimal polynomial of an exact constant, or null when the text is not one. */
function exactMinimalPolynomial(expr: string): bigint[] | null {
  try {
    const {
      field,
      values: [a],
    } = readAlgebraic([expr], 'minimalPolynomial');
    return minimalIntegers(field, a);
  } catch (error) {
    // Not algebraic, not readable (`1/0`), or a field of a very large degree.
    if (error instanceof RangeError || error instanceof SyntaxError) return null;
    throw error;
  }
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
 * An equation such as `y'' + y = 0` in place of the right-hand side, with no numbers after the
 * names, is solved exactly instead: see `DSolve`, whose result is returned.
 *
 * @param ode - Right-hand side expression f(x, y) where dy/dx = f(x, y), or an equation with
 *   `y'`, `y''` or `diff(y, x)`, or a list of an equation and conditions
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
 * odeGeneral("y'' + y = 0", 'y', 'x').solutions // => [{ y: 'C1*cos(x) + C2*sin(x)' }]
 */
export function odeGeneral(
  ode: string,
  y: string,
  x: string,
  x0: f64,
  y0: f64,
  xEnd: f64,
  steps?: number
): Array<{ x: f64; y: f64 }>;
export function odeGeneral(ode: string | readonly string[], y?: string, x?: string): DSolveResult;
export function odeGeneral(
  ode: string | readonly string[],
  y: string = 'y',
  x: string = 'x',
  x0?: f64,
  y0?: f64,
  xEnd?: f64,
  steps: number = 100
): Array<{ x: f64; y: f64 }> | DSolveResult {
  if (x0 === undefined && y0 === undefined && xEnd === undefined) return DSolve(ode, y, x);
  if (typeof ode !== 'string' || x0 === undefined || y0 === undefined || xEnd === undefined) {
    throw new TypeError('odeGeneral: a numeric solution needs f(x, y) as text, x0, y0 and xEnd');
  }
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
 * @param scope - Point at which to evaluate; without it the result is symbolic
 * @returns Three-element array [curl_x, curl_y, curl_z]: numbers, or expression texts without `scope`
 *
 * @example
 * // F = (y, -x, 0), curl = (0, 0, -2)
 * curl(['y', '-x', '0'], ['x', 'y', 'z'], { x: 0, y: 0, z: 0 })
 * // => [0, 0, -2]
 * curl(['y*z', 'x', '0'], ['x', 'y', 'z']) // => ['0', 'y', '1 - z']
 */
export function curl(exprs: string[], vars: string[]): [string, string, string];
export function curl(exprs: string[], vars: string[], scope: Record<string, f64>): [f64, f64, f64];
export function curl(
  exprs: string[],
  vars: string[],
  scope?: Record<string, f64>
): [f64, f64, f64] | [string, string, string] {
  if (exprs.length !== 3 || vars.length !== 3) {
    throw new Error('curl requires exactly 3 expressions and 3 variables');
  }
  if (scope === undefined) return symbolicCurl(exprs, vars);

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
