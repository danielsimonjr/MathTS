/**
 * Differential equations of higher order as systems of the first order: MATLAB
 * `reduceDifferentialOrder` and `odeToVectorField` (#1623).
 *
 * @packageDocumentation
 */

import { type Sx, sxSub, sxSubstitute, sxSym } from '../exact-expression/sx.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { explicitSystem } from '../differential-equations/explicit-system.js';
import { derivativeName, readDerivativeName } from '../differential-equations/ode-text.js';
import {
  type DaeOptions,
  daeText,
  derivedName,
  freshName,
  functionText,
  orderIn,
  readDae,
  stateSymbol,
} from './dae-text.js';

/** A new function of a system, and the derivative that it stands for. */
export interface DerivativeRelation {
  /** The new function, such as `'Dyt(t)'`. */
  readonly variable: string;
  /** The derivative, such as `'diff(y(t), t)'`. */
  readonly derivative: string;
}

/** The result of {@link reduceDifferentialOrder}. */
export interface ReducedOrderSystem {
  /** Expressions that are 0. */
  readonly equations: string[];
  /** The given functions and then the new ones. */
  readonly variables: string[];
  /** What the new functions stand for. */
  readonly relations: DerivativeRelation[];
}

/**
 * Write differential equations of higher order as a system of the first order (MATLAB
 * `reduceDifferentialOrder`).
 *
 * A function `y(t)` with the highest derivative of order `n > 1` gets the new functions `Dyt(t)`,
 * `Dytt(t)`, ... for `y'`, ..., `y^(n-1)`, and the equations `Dyt(t) - diff(y(t), t) = 0`, ... at
 * the end of the list. Algebraic equations stay as they are.
 *
 * @param equations - The equations; a derivative is `y''`, `diff(y(t), t, 2)` or `D2y`, and an
 *   expression without `=` is 0
 * @param variables - The functions, `['x(t)', 'y(t)']` or `['x', 'y']`
 * @param options - The independent variable
 * @returns The new equations, functions and what the new functions stand for
 * @throws RangeError when no equation has a derivative of a listed function above the variable
 *
 * @example
 * reduceDifferentialOrder(["y'' + y'*sin(y) = t"], ['y(t)'])
 * // => { equations: ['Dyt(t)*sin(y(t)) + diff(Dyt(t), t) - t', 'Dyt(t) - diff(y(t), t)'],
 * //      variables: ['y(t)', 'Dyt(t)'],
 * //      relations: [{ variable: 'Dyt(t)', derivative: 'diff(y(t), t)' }] }
 */
export function reduceDifferentialOrder(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): ReducedOrderSystem {
  const caller = 'reduceDifferentialOrder';
  const system = readDae(equations, variables, options, caller);
  const { variable: t } = system;
  const table = new Map<string, Sx>();
  const added: Sx[] = [];
  const names: string[] = [];
  const relations: DerivativeRelation[] = [];
  for (const y of system.names) {
    const order = orderIn(system.equations, y);
    let last = y;
    for (let k = 1; k < order; k++) {
      const name = freshName(system, new Set(names), derivedName(y, k));
      names.push(name);
      table.set(derivativeName(y, k), stateSymbol(name, 0));
      added.push(sxSub(stateSymbol(name, 0), stateSymbol(last, 1)));
      relations.push({ variable: functionText(name, 0, t), derivative: functionText(y, k, t) });
      last = name;
    }
    if (order > 1) table.set(derivativeName(y, order), stateSymbol(last, 1));
  }
  return {
    equations: [...system.equations.map((e) => sxSubstitute(e, table)), ...added].map((e) =>
      daeText(e, t)
    ),
    variables: [...system.names, ...names].map((y) => functionText(y, 0, t)),
    relations,
  };
}

/** The result of {@link odeToVectorField}. */
export interface OdeVectorField {
  /** `Y'[k]` as an expression of the variable and `Y[1]`, `Y[2]`, ... */
  readonly V: string[];
  /** What `Y[k]` stands for: `'y(t)'`, `'diff(y(t), t)'`, ... */
  readonly S: string[];
  /** The independent variable. */
  readonly variable: string;
}

/**
 * Convert differential equations to a vector field `Y' = V(t, Y)` (MATLAB `odeToVectorField`).
 *
 * The state `Y` holds each function followed by its lower derivatives. The functions are in the
 * order of `variables`, or of their first derivative in the texts.
 *
 * @param equations - Equations that can be solved for the highest derivatives
 * @param variables - The functions (default: every function with a derivative in the texts)
 * @param options - The independent variable
 * @returns The components `V`, and `S` with what each `Y[k]` stands for. `odeFunction` turns the
 *   result into a function for `solveODE`.
 * @throws RangeError when the equations do not give one value for the highest derivatives
 *
 * @example
 * odeToVectorField("y'' = (1 - y^2)*y' - y")
 * // => { V: ['Y[2]', '-Y[1]^2*Y[2] - Y[1] + Y[2]'], S: ['y(t)', 'diff(y(t), t)'], variable: 't' }
 */
export function odeToVectorField(
  equations: string | readonly string[],
  variables?: string | readonly string[],
  options: DaeOptions = {}
): OdeVectorField {
  const caller = 'odeToVectorField';
  const system = readDae(equations, variables, options, caller);
  const orders = system.names.map((y) => orderIn(system.equations, y));
  const still = orders.findIndex((n) => n < 1);
  if (still >= 0) {
    throw new RangeError(`${caller}: ${system.names[still]} has no derivative in the equations`);
  }
  const { states, slopes } = explicitSystem(
    {
      ...system,
      names: [...system.names],
      equations: [...system.equations],
      orders,
      conditions: [],
    },
    caller
  );
  const slots = new Map(states.map((s, k) => [s, sxSym(`Y_${k + 1}_`)] as [string, Sx]));
  return {
    V: slopes.map((e) =>
      daeText(sxSubstitute(sxSimplify(e), slots), system.variable).replace(/\bY_(\d+)_/g, 'Y[$1]')
    ),
    S: states.map((s) => {
      const d = readDerivativeName(s);
      return d === null ? s : functionText(d.fn, d.order, system.variable);
    }),
    variable: system.variable,
  };
}
