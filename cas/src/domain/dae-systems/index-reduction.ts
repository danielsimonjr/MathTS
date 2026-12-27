/**
 * The differential index of differential-algebraic systems: MATLAB `isLowIndexDAE`,
 * `reduceDAEIndex`, `reduceDAEToODE` and `incidenceMatrix` (#1623).
 *
 * The index is the number of rounds in which every algebraic combination of the equations is
 * differentiated until the equations give all first derivatives. `reduceDAEIndex` finds which
 * equations to differentiate from the structure (Pryce's signature matrix, which gives the counts
 * of Pantelides' algorithm) and replaces derivatives with new functions (dummy derivatives,
 * Mattsson and Söderlind 1993). When the structure hides a dependency, one equation is first
 * replaced with a combination of the others (the relaxation of Murota).
 *
 * A pivot is an expression that is not zero for general values of the functions; it can vanish at
 * single points, as in every symbolic elimination.
 *
 * @packageDocumentation
 */

import { linearSumAssignment } from '../../../../functions/src/graph/assignment.js';
import {
  type Sx,
  SX_ONE,
  SX_ZERO,
  sxAdd,
  sxDiv,
  sxMul,
  sxNeg,
  sxSub,
  sxSubstitute,
} from '../exact-expression/sx.js';
import { sxIsZero } from '../exact-expression/sx-text.js';
import { sxNumerDenom, sxSimplify, sxSize } from '../exact-expression/sx-rational.js';
import { derivativeName } from '../differential-equations/ode-text.js';
import {
  type DaeOptions,
  type DaeSystem,
  daeText,
  derivedName,
  freshName,
  functionText,
  holdsOrder,
  orderIn,
  partialBy,
  readDae,
  requireFirstOrder,
  requireSquare,
  stateSymbol,
  timeDerivative,
} from './dae-text.js';
import type { DerivativeRelation } from './order-reduction.js';

/** `sum over i of factors[i]*row[i] = 0`; the factor of `row` is 1. */
interface Dependency {
  readonly row: number;
  readonly factors: Sx[];
}

/** Numbers first, then the shortest expression. */
const pivotRank = (e: Sx): number => (e.kind === 'num' ? 0 : sxSize(e));

/** The rows of `M` that are combinations of the rows before them. */
function rowDependencies(M: ReadonlyArray<readonly Sx[]>): Dependency[] {
  const basis: Array<{ row: Sx[]; column: number; factors: Sx[] }> = [];
  const out: Dependency[] = [];
  M.forEach((input, i) => {
    let row = [...input];
    let factors: Sx[] = M.map((_, j) => (j === i ? SX_ONE : SX_ZERO));
    for (const b of basis) {
      const f = row[b.column];
      if (sxIsZero(f)) continue;
      const scale = sxNeg(sxDiv(f, b.row[b.column]));
      const join = (own: Sx, other: Sx): Sx => sxSimplify(sxAdd(own, sxMul(scale, other)));
      row = row.map((v, j) => (j === b.column ? SX_ZERO : join(v, b.row[j])));
      factors = factors.map((v, j) => join(v, b.factors[j]));
    }
    let column = -1;
    row.forEach((v, j) => {
      if (!sxIsZero(v) && (column < 0 || pivotRank(v) < pivotRank(row[column]))) column = j;
    });
    if (column < 0) out.push({ row: i, factors });
    else basis.push({ row, column, factors });
  });
  return out;
}

/** The numerator of a combination of expressions. */
function combine(factors: readonly Sx[], terms: readonly Sx[]): Sx {
  const sum = sxAdd(...factors.map((f, i) => sxMul(f, terms[i])));
  return sxSimplify(sxNumerDenom(sum).num);
}

/** The result of the rounds of differentiation. */
interface Differentiated {
  /** The equations; they give every first derivative when `done` is true. */
  readonly equations: Sx[];
  readonly constraints: Sx[];
  /** The number of rounds. */
  readonly rounds: number;
  readonly done: boolean;
}

/** Differentiate the algebraic combinations of the equations, at most `limit` times. */
function differentiateConstraints(
  system: DaeSystem,
  limit: number,
  caller: string
): Differentiated {
  const { names, variable } = system;
  const equations = [...system.equations];
  const constraints: Sx[] = [];
  const zeros = new Map(names.map((y) => [derivativeName(y, 1), SX_ZERO] as [string, Sx]));
  for (let rounds = 0; ; rounds++) {
    const slopes = equations.map((e) => names.map((y) => partialBy(e, y, 1)));
    const found = rowDependencies(slopes);
    if (found.length === 0) return { equations, constraints, rounds, done: true };
    if (slopes.some((row) => row.some((c) => holdsOrder(c, names, 1)))) {
      throw new RangeError(`${caller}: the equations are not linear in the derivatives`);
    }
    // The derivatives cancel in each combination.
    const still = equations.map((e) => sxSubstitute(e, zeros));
    const algebraic = found.map(({ row, factors }) => ({ row, g: combine(factors, still) }));
    for (const { row, g } of algebraic) {
      if (sxIsZero(g)) {
        throw new RangeError(`${caller}: equation ${row + 1} follows from the other equations`);
      }
      if (!holdsOrder(g, names, 0)) {
        throw new RangeError(
          `${caller}: the equations contradict each other: they need ${daeText(g, variable)} = 0`
        );
      }
    }
    if (rounds === limit) return { equations, constraints, rounds, done: false };
    for (const { row, g } of algebraic) {
      constraints.push(g);
      equations[row] = timeDerivative(g, system);
    }
  }
}

function readSquare(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions,
  caller: string
): DaeSystem {
  const system = readDae(equations, variables, options, caller);
  requireFirstOrder(system, caller);
  requireSquare(system, caller);
  return system;
}

/** Rounds after which a system of `n` functions has no unique solution. */
const roundLimit = (system: DaeSystem): number => 2 * system.names.length + 2;

/** The differentiated system, or an error when no number of rounds is enough. */
function toOde(system: DaeSystem, caller: string): Differentiated {
  const out = differentiateConstraints(system, roundLimit(system), caller);
  if (!out.done) {
    throw new RangeError(`${caller}: the equations do not determine the functions`);
  }
  return out;
}

/**
 * Test whether a differential-algebraic system of the first order has the differential index 0 or
 * 1 (MATLAB `isLowIndexDAE`). `ode15i` and the solvers with a mass matrix need such a system.
 *
 * @param equations - As many equations as functions
 * @param variables - The functions
 * @param options - The independent variable
 * @returns `false` for an index above 1; `reduceDAEIndex` lowers it
 * @throws RangeError for a derivative above the first, or equations that depend on each other
 *
 * @example
 * isLowIndexDAE(["x' = x + z", 'z = t'], ['x', 'z'])                 // => true
 * isLowIndexDAE(["x' = x + z", "y' = f(t)", 'x = y'], ['x', 'y', 'z']) // => false
 */
export function isLowIndexDAE(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): boolean {
  const caller = 'isLowIndexDAE';
  return differentiateConstraints(readSquare(equations, variables, options, caller), 1, caller)
    .done;
}

/**
 * The matrix that shows which functions occur in which equations (MATLAB `incidenceMatrix`). The
 * name `incidenceMatrix` is the one of a graph.
 *
 * @param equations - Equations of any order, `m` of them
 * @param variables - The functions, `n` of them
 * @param options - The independent variable
 * @returns An `m` by `n` matrix; an entry is 1 when the equation holds the function or a
 *   derivative of it, else 0
 *
 * @example
 * daeIncidenceMatrix(["y1' = y2", 'c*y1 + y3 = 0'], ['y1', 'y2', 'y3'])
 * // => [[1, 1, 0], [1, 0, 1]]
 */
export function daeIncidenceMatrix(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): number[][] {
  const system = readDae(equations, variables, options, 'daeIncidenceMatrix');
  return system.equations.map((e) => system.names.map((y) => (orderIn([e], y) < 0 ? 0 : 1)));
}

/** The result of {@link reduceDAEToODE}. */
export interface DaeToOdeResult {
  /** Expressions that are 0; they give every first derivative. */
  readonly equations: string[];
  /** Expressions that are 0 along every solution of the given system. */
  readonly constraints: string[];
  /** The differential index of the given system. */
  readonly index: number;
}

/**
 * Convert a differential-algebraic system of the first order to ordinary differential equations
 * (MATLAB `reduceDAEToODE`).
 *
 * Each algebraic combination of the equations takes the place of one equation and is
 * differentiated, until the equations give every first derivative. A solution of the new equations
 * solves the given system when its initial values meet the `constraints`.
 *
 * @param equations - As many equations as functions, linear in the derivatives
 * @param variables - The functions
 * @param options - The independent variable
 * @returns The equations, the constraints and the differential index of the given system
 * @throws RangeError when the equations depend on each other or contradict each other
 *
 * @example
 * reduceDAEToODE(["x' = x + z", "y' = f(t)", 'x = y'], ['x', 'y', 'z'])
 * // => { equations: ['diff(x(t), t) - x(t) - z(t)', 'diff(y(t), t) - f(t)',
 * //        '-diff(f(t), t) + diff(x(t), t) + diff(z(t), t)'],
 * //      constraints: ['x(t) - y(t)', '-f(t) + x(t) + z(t)'], index: 2 }
 */
export function reduceDAEToODE(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): DaeToOdeResult {
  const caller = 'reduceDAEToODE';
  const system = readSquare(equations, variables, options, caller);
  const out = toOde(system, caller);
  const text = (e: Sx): string => daeText(e, system.variable);
  return {
    equations: out.equations.map(text),
    constraints: out.constraints.map(text),
    index: out.rounds,
  };
}

/** The result of {@link reduceDAEIndex}. */
export interface ReducedIndexSystem {
  /** Expressions that are 0. */
  readonly equations: string[];
  /** The given functions and then the new ones. */
  readonly variables: string[];
  /** What the new functions stand for. */
  readonly relations: DerivativeRelation[];
  /** The differential index of the given system. */
  readonly index: number;
}

/** How often each equation is differentiated, and the highest derivative of each function. */
interface Structure {
  readonly equations: Sx[];
  /** The number of derivatives of each equation. */
  readonly times: number[];
  /** The order of the highest derivative of each function. */
  readonly orders: number[];
  /** The Jacobian of the differentiated equations by the highest derivatives. */
  readonly jacobian: Sx[][];
}

/** The derivative of order `k` of `e`. */
function derivativeOf(e: Sx, k: number, system: DaeSystem): Sx {
  let out = e;
  for (let i = 0; i < k; i++) out = timeDerivative(out, system);
  return out;
}

function structureOf(system: DaeSystem, caller: string): Structure {
  const { names } = system;
  const equations = [...system.equations];
  const n = names.length;
  // Each relaxation lowers the value of the assignment, which is at most n.
  for (let step = 0; step <= 2 * n + 2; step++) {
    const sigma = equations.map((e) =>
      names.map((y) => {
        const order = orderIn([e], y);
        return order < 0 ? -Infinity : order;
      })
    );
    let match: number[];
    try {
      match = linearSumAssignment(sigma, { maximize: true }).colInd;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new RangeError(`${caller}: the equations do not determine the functions`);
    }
    // The smallest offsets (Pryce 2001).
    const times = new Array<number>(n).fill(0);
    let orders: number[];
    for (;;) {
      orders = names.map((_, j) => Math.max(...sigma.map((row, i) => row[j] + times[i])));
      const next = match.map((j, i) => orders[j] - sigma[i][j]);
      if (next.every((c, i) => c === times[i])) break;
      next.forEach((c, i) => (times[i] = c));
    }
    const jacobian = equations.map((e, i) =>
      names.map((y, j) =>
        sigma[i][j] === orders[j] - times[i] ? partialBy(e, y, sigma[i][j]) : SX_ZERO
      )
    );
    const [found] = rowDependencies(jacobian);
    if (found === undefined) return { equations, times, orders, jacobian };
    // The combination has a lower order, and it replaces the least differentiated equation.
    const used = found.factors.flatMap((f, i) => (sxIsZero(f) ? [] : [i]));
    const least = Math.min(...used.map((i) => times[i]));
    const row = used.filter((i) => times[i] === least).pop() ?? found.row;
    // The highest derivatives cancel in it.
    const zeros = new Map(
      names.flatMap((y, j) =>
        orders[j] > least ? [[derivativeName(y, orders[j] - least), SX_ZERO] as [string, Sx]] : []
      )
    );
    const g = combine(
      used.map((i) => found.factors[i]),
      used.map((i) => sxSubstitute(derivativeOf(equations[i], times[i] - least, system), zeros))
    );
    if (sxIsZero(g)) {
      throw new RangeError(`${caller}: equation ${row + 1} follows from the other equations`);
    }
    equations[row] = g;
  }
  throw new RangeError(`${caller}: the structure of the equations does not settle`);
}

/** Columns that make the rows of `H` a regular matrix; numbers are taken first, then the last. */
function chooseColumns(H: ReadonlyArray<readonly Sx[]>, columns: readonly number[]): number[] {
  let rows = H.map((r) => [...r]);
  const chosen: number[] = [];
  while (rows.length > 0) {
    let best: { row: number; column: number } | null = null;
    rows.forEach((r, i) => {
      columns.forEach((_, j) => {
        if (chosen.includes(j) || sxIsZero(r[j])) return;
        const rank = pivotRank(r[j]);
        const old = best === null ? Infinity : pivotRank(rows[best.row][best.column]);
        if (rank < old || (rank === old && j > (best?.column ?? -1))) best = { row: i, column: j };
      });
    });
    if (best === null) return [];
    const { row, column } = best as { row: number; column: number };
    const p = rows[row];
    chosen.push(column);
    rows = rows
      .filter((_, i) => i !== row)
      .map((r) => {
        if (sxIsZero(r[column])) return r;
        const f = sxNeg(sxDiv(r[column], p[column]));
        return r.map((v, j) => (j === column ? SX_ZERO : sxSimplify(sxAdd(v, sxMul(f, p[j])))));
      });
  }
  return chosen.map((j) => columns[j]).sort((a, b) => a - b);
}

/**
 * Convert a differential-algebraic system of the first order to one of the differential index 1
 * (MATLAB `reduceDAEIndex`).
 *
 * The new system holds the given equations and derivatives of some of them. Some derivatives are
 * replaced with new functions, `Dyt(t)` for `y'` and `Dytt(t)` for `y''`, so that there are as
 * many equations as functions. The choice of these functions holds where the pivots of the
 * elimination are not zero: for a pendulum it changes when the rod is horizontal or vertical.
 *
 * @param equations - As many equations as functions
 * @param variables - The functions
 * @param options - The independent variable
 * @returns The system. An index of 0 or 1 gives the given equations. When a combination of the
 *   equations hides a constraint, that constraint takes the place of one equation
 * @throws RangeError when the equations depend on each other or contradict each other, or when no
 *   system of index 1 was found; `reduceDAEToODE` is then the other way
 *
 * @example
 * reduceDAEIndex(["x' = x + z", "y' = f(t)", 'x = y'], ['x', 'y', 'z'])
 * // => { equations: ['diff(x(t), t) - x(t) - z(t)', 'Dyt(t) - f(t)', 'x(t) - y(t)',
 * //        'diff(x(t), t) - Dyt(t)'],
 * //      variables: ['x(t)', 'y(t)', 'z(t)', 'Dyt(t)'],
 * //      relations: [{ variable: 'Dyt(t)', derivative: 'diff(y(t), t)' }], index: 2 }
 */
export function reduceDAEIndex(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): ReducedIndexSystem {
  const caller = 'reduceDAEIndex';
  const system = readSquare(equations, variables, options, caller);
  const { names, variable: t } = system;
  const index = toOde(system, caller).rounds;
  const text = (e: Sx): string => daeText(e, t);
  if (index <= 1) {
    return {
      equations: system.equations.map(text),
      variables: names.map((y) => functionText(y, 0, t)),
      relations: [],
      index,
    };
  }
  const { equations: rows, times, orders, jacobian } = structureOf(system, caller);
  // Dummy derivatives: a square regular part of the Jacobian for each level of differentiation.
  const dummies = names.map(() => 0);
  let columns = names.map((_, j) => j);
  for (let level = 1; level <= Math.max(...times); level++) {
    const own = rows.map((_, i) => i).filter((i) => times[i] >= level);
    const now = columns;
    columns = chooseColumns(
      own.map((i) => now.map((j) => jacobian[i][j])),
      now
    );
    for (const j of columns) dummies[j]++;
  }
  const table = new Map<string, Sx>();
  const added: string[] = [];
  const links: Sx[] = [];
  const relations: DerivativeRelation[] = [];
  names.forEach((y, j) => {
    const states = orders[j] - dummies[j];
    let last = y;
    for (let k = 1; k <= orders[j]; k++) {
      if (k === states) {
        table.set(derivativeName(y, k), stateSymbol(last, 1));
        continue;
      }
      const name = freshName(system, new Set(added), derivedName(y, k));
      added.push(name);
      table.set(derivativeName(y, k), stateSymbol(name, 0));
      relations.push({ variable: functionText(name, 0, t), derivative: functionText(y, k, t) });
      if (k < states) {
        links.push(sxSub(stateSymbol(name, 0), stateSymbol(last, 1)));
        last = name;
      }
    }
  });
  const levels: Sx[] = [];
  let current = rows;
  for (let level = 0; level <= Math.max(...times); level++) {
    if (level > 0)
      current = current.map((e, i) => (times[i] < level ? e : timeDerivative(e, system)));
    current.forEach((e, i) => {
      if (times[i] >= level) levels.push(sxSubstitute(e, table));
    });
  }
  const reduced: DaeSystem = {
    names: [...names, ...added],
    inputs: system.inputs,
    variable: t,
    equations: [...levels, ...links],
  };
  if (!differentiateConstraints(reduced, 1, caller).done) {
    throw new RangeError(`${caller}: no system of index 1 was found; use reduceDAEToODE`);
  }
  return {
    equations: reduced.equations.map(text),
    variables: reduced.names.map((y) => functionText(y, 0, t)),
    relations,
    index,
  };
}
