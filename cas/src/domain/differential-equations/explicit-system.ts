/**
 * Differential equations as a first-order system `state' = slopes(variable, state)`.
 *
 * @packageDocumentation
 */

import { type Sx, SX_ZERO, sxSym } from '../exact-expression/sx.js';
import { NoExactSolutionError } from '../equation-solving/exact-solve.js';
import { solveSystem } from '../equation-solving/exact-system.js';
import { derivativeName, type OdeProblem } from './ode-text.js';

/** The first-order form of equations that give one value for the highest derivatives. */
export interface ExplicitSystem {
  /** The `derivativeName` symbols of each function and its lower derivatives, in order. */
  readonly states: string[];
  /** The derivative of each state. */
  readonly slopes: Sx[];
  /** The functions that have no derivative in the equations, as expressions of the states. */
  readonly algebraic: ReadonlyMap<string, Sx>;
}

/**
 * Solve the equations for the highest derivative of each function; a function without a derivative
 * is solved for itself.
 *
 * @throws RangeError when the equations do not give exactly one value for each
 */
export function explicitSystem(problem: OdeProblem, caller: string): ExplicitSystem {
  const { names, orders, equations } = problem;
  if (equations.length !== names.length) {
    throw new RangeError(
      `${caller}: ${names.length} functions need ${names.length} equations, got ${equations.length}`
    );
  }
  const tops = names.map((y, j) => derivativeName(y, orders[j]));
  let found: ReadonlyArray<ReadonlyMap<string, Sx>>;
  try {
    found = solveSystem(equations, tops);
  } catch (error) {
    if (!(error instanceof NoExactSolutionError)) throw error;
    found = [];
  }
  if (found.length !== 1 || found[0].size !== tops.length) {
    throw new RangeError(
      `${caller}: the equations do not give one value for the highest derivatives`
    );
  }
  const [values] = found;
  const each = <T>(f: (y: string, k: number, order: number, j: number) => T): T[] =>
    names.flatMap((y, j) => Array.from({ length: orders[j] }, (_, k) => f(y, k, orders[j], j)));
  return {
    states: each((y, k) => derivativeName(y, k)),
    slopes: each((y, k, order, j) =>
      k + 1 < order ? sxSym(derivativeName(y, k + 1)) : (values.get(tops[j]) ?? SX_ZERO)
    ),
    algebraic: new Map(
      names.flatMap((_, j) =>
        orders[j] === 0 ? [[tops[j], values.get(tops[j]) ?? SX_ZERO] as [string, Sx]] : []
      )
    ),
  };
}
