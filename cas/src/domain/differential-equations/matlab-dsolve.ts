/**
 * MATLAB `dsolve` (#1623): `DSolve` with the function and the variable read from the equations,
 * the constant solutions, implicit solutions and series solutions.
 *
 * @packageDocumentation
 */

import { exSimplify } from '../calculus-kernel/ex-calculus.js';
import { exText } from '../calculus-kernel/ex-text.js';
import { assertKnownOptions } from '../../../../functions/src/numeric/optimize/validation.js';
import { parseSx, printSx } from '../exact-expression/sx-text.js';
import { solveWithAssumptions } from './dsolve-value.js';
import { type DSolveResult, relationsWithConditions, solveOdeProblem } from './dsolve.js';
import { readNotation } from './ode-notation.js';
import { equationList, readOde } from './ode-problem.js';
import { type OdeProblem, readOdeProblem } from './ode-text.js';
import { AsymptoticDSolveValue } from './series-dsolve.js';

/** Options of {@link dsolve}. */
export interface DsolveOptions {
  /**
   * The unknown functions, `'y'`, `'y(t)'` or a list. The default is every function with a
   * derivative; a system with a function that has no derivative needs the list.
   */
  functions?: string | readonly string[];
  /**
   * The independent variable. The default is the argument in the texts, as in `y'(x)`; without one
   * it is `t`, or `x` when the texts hold `x` and no `t`.
   */
  variable?: string;
  /** Give relations `F(t, y) = C1` in `implicit` in place of explicit solutions. */
  implicit?: boolean;
  /** Give a series solution at this point in place of an exact one. */
  expansionPoint?: number | string;
  /** The number of terms of the series: powers up to `order - 1` (default 6). */
  order?: number;
}

const CALLER = 'dsolve';

/**
 * Solve ordinary differential equations exactly (MATLAB `dsolve`).
 *
 * It finds what `DSolve` and `DSolveValue` find: linear equations of any order with constant or
 * Cauchy-Euler coefficients, separable, linear, homogeneous, Bernoulli, Riccati and exact
 * equations of the first order, equations with Airy and Bessel solutions, equations without `y` or
 * without the variable, and systems. For a first-order equation the constant solutions, such as
 * `y = 0` of `y' = y^2`, are in the list too.
 *
 * @param equations - The equation or equations, as text separated by commas or as a list. A
 *   derivative is `y'`, `y''(t)`, `diff(y(t), t, 2)`, `Dy` or `D2y`. Conditions such as
 *   `y(0) = 1` can stand here as well
 * @param conditions - Conditions `y(0) = 1`, `y'(0) = a`, as text or a list
 * @param options - The names, an implicit solution, or a series solution
 * @returns The solutions, one record of texts for each, with the free constants `C1`, `C2`, ...;
 *   an equation that has no explicit solution gives relations in `implicit`
 * @throws RangeError when no method applies, or no solution meets the conditions
 *
 * @example
 * dsolve("y' = a*y").solutions             // => [{ y: 'C1*exp(a*t)' }]
 * dsolve("y' = a*y", 'y(0) = 5').solutions // => [{ y: '5*exp(a*t)' }]
 * dsolve("y' = y^2").solutions             // => [{ y: '-1/(C1 + t)' }, { y: '0' }]
 * dsolve("x' = y, y' = -x").solutions
 * // => [{ x: 'C1*cos(t) + C2*sin(t)', y: 'C2*cos(t) - C1*sin(t)' }]
 * dsolve("y'' = t*y", { expansionPoint: 0, order: 4 }).solutions
 * // => [{ y: 'C2*t + C1*(t^3/6 + 1)' }]
 */
export function dsolve(
  equations: string | readonly string[],
  conditions?: string | readonly string[],
  options?: DsolveOptions
): DSolveResult;
export function dsolve(equations: string | readonly string[], options: DsolveOptions): DSolveResult;
export function dsolve(
  equations: string | readonly string[],
  conditions?: string | readonly string[] | DsolveOptions,
  options?: DsolveOptions
): DSolveResult {
  const isText = typeof conditions === 'string' || Array.isArray(conditions);
  if (conditions !== undefined && !isText && options !== undefined) {
    throw new TypeError(`${CALLER}: the conditions must be text or a list of texts`);
  }
  const given = (isText ? options : (options ?? (conditions as DsolveOptions | undefined))) ?? {};
  assertKnownOptions(
    CALLER,
    given,
    new Set(['functions', 'variable', 'implicit', 'expansionPoint', 'order'])
  );
  const list = equationList(equations, CALLER);
  if (isText && !(Array.isArray(conditions) && conditions.length === 0)) {
    list.push(...equationList(conditions, CALLER));
  }
  const { texts, names, variable } = readNotation(list, given, CALLER);
  if (given.expansionPoint !== undefined) {
    if (given.implicit === true) {
      throw new RangeError(`${CALLER}: a series solution has no implicit form`);
    }
    return seriesSolution(texts, names, variable, given.expansionPoint, given.order ?? 6);
  }
  if (given.order !== undefined) {
    throw new RangeError(`${CALLER}: order belongs to a series solution; give expansionPoint`);
  }
  const settings = { implicit: given.implicit === true, constantSolutions: true };
  // Both solvers check their solutions; the second one knows more nonlinear equations.
  let problem: OdeProblem | null = null;
  try {
    problem = readOdeProblem(texts, names, variable, CALLER);
    return solveOdeProblem(problem, settings);
  } catch (error) {
    const known = error instanceof RangeError || error instanceof SyntaxError;
    const other = known && names.length === 1 && !settings.implicit ? again(texts, variable) : null;
    if (other !== null) return other;
    const relation = known && problem !== null ? relationsWithConditions(problem) : null;
    if (relation !== null) return relation;
    if (error instanceof RangeError) {
      throw new RangeError(error.message.replace(/^DSolve:/, `${CALLER}:`));
    }
    throw error;
  }
}

/** The solutions of `DSolveValue`, or null. */
function again(texts: readonly string[], variable: string): DSolveResult | null {
  let y: string;
  let order: number;
  let found: string[];
  try {
    const problem = readOde(texts, variable, CALLER);
    ({ y, order } = problem);
    found = solveWithAssumptions(problem, texts, variable, CALLER).map((e) =>
      exText(exSimplify(e))
    );
  } catch (error) {
    if (error instanceof RangeError || error instanceof SyntaxError) return null;
    throw error;
  }
  if (found.length === 0) return null;
  const solutions = found.map((text) => printSx(parseSx(text)));
  const constants = new Set(solutions.flatMap((text) => text.match(/\bC\d+\b/g) ?? []));
  return {
    solutions: solutions.map((text) => ({ [y]: text })),
    implicit: [],
    constants: [...constants].sort(),
    order,
    method: 'transformations',
  };
}

function seriesSolution(
  texts: readonly string[],
  names: readonly string[],
  variable: string,
  point: number | string,
  terms: number
): DSolveResult {
  if (!Number.isInteger(terms) || terms < 1) {
    throw new RangeError(`${CALLER}: order must be a whole number above 0`);
  }
  const problem: OdeProblem = readOdeProblem(texts, names, variable, CALLER);
  const found = AsymptoticDSolveValue(texts, names, [variable, point, terms - 1]);
  const constants = new Set(found.flatMap((text) => text.match(/\bC\d+\b/g) ?? []));
  return {
    solutions: [Object.fromEntries(names.map((y, k) => [y, found[k]]))],
    implicit: [],
    constants: [...constants].sort(),
    order: problem.orders.reduce((a, b) => a + b, 0),
    method: 'series',
  };
}
