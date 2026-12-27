/**
 * Wolfram `DSolveValue` (#1619).
 *
 * @packageDocumentation
 */
import { exSimplify } from '../calculus-kernel/ex-calculus.js';
import { type Ex, exAssumingPositive, exSymbols } from '../calculus-kernel/ex.js';
import { exText } from '../calculus-kernel/ex-text.js';
import { type ScalarOdeProblem, readOde, readUnknown, valueAtPoint } from './ode-problem.js';
import { solveProblem } from './solve-ode.js';

/** The solutions of a problem; its parameters count as positive when no other solution exists. */
export function solveWithAssumptions(
  p: ScalarOdeProblem,
  equations: string | readonly string[],
  variable: string,
  caller: string
): Ex[] {
  const solutions = solveProblem(p);
  const names = [p.f, ...p.conditions].flatMap(exSymbols).filter((s) => s !== p.x);
  if (solutions.length > 0 || names.length === 0) return solutions;
  return exAssumingPositive(names, () => solveProblem(readOde(equations, variable, caller)));
}

/**
 * The solution of an ordinary differential equation as an expression (Wolfram `DSolveValue`).
 *
 * It solves linear equations with constant coefficients, Cauchy–Euler equations and linear
 * first-order equations with any right side that integrates; second-order linear equations with an
 * elementary, Bessel or Airy solution; separable, homogeneous, Bernoulli, Riccati and exact
 * first-order equations; and second-order equations without `x` or without `y`. Each solution is
 * checked against the equation.
 *
 * @param equations - The equation and its conditions, as a list or separated by commas:
 *   `"y'' + y = 0, y(0) = 1, y'(0) = 0"`. Derivatives are `y'(x)`, `y'` or `diff(y(x), x, n)`
 * @param expr - What to return: `'y(x)'`, or an expression such as `'y(1)'` or `"y'(x)"`
 * @param variable - The independent variable
 * @returns The expression; integration constants are `C1`, `C2`, ... When a nonlinear equation has
 *   more than one solution, the result is the first one
 * @throws RangeError when no rule gives a solution, or no solution satisfies the conditions
 *
 * @example
 * DSolveValue("y' = -2*y, y(0) = 1", 'y(x)', 'x') // 'exp(-2 * x)'
 * DSolveValue("y'' + y = 0", 'y(x)', 'x') // 'C1 * cos(x) + C2 * sin(x)'
 */
export function DSolveValue(
  equations: string | readonly string[],
  expr: string,
  variable: string
): string {
  const caller = 'DSolveValue';
  const p = readOde(equations, variable, caller);
  if (typeof expr !== 'string' || expr.trim() === '') {
    throw new TypeError(`${caller}: the second argument must be an expression such as 'y(x)'`);
  }
  const wanted = readUnknown(expr, p.y, p.x, caller);
  const solutions = solveWithAssumptions(p, equations, variable, caller);
  if (solutions.length === 0) {
    throw new RangeError(
      p.conditions.length > 0
        ? `${caller}: no rule gives a solution that satisfies the conditions`
        : `${caller}: no rule gives a solution in closed form`
    );
  }
  return exText(exSimplify(valueAtPoint(wanted, p, solutions[0])));
}
