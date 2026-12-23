/**
 * Removal of simple equations from a differential-algebraic system: MATLAB `reduceRedundancies`
 * (#1623).
 *
 * @packageDocumentation
 */

import {
  type Sx,
  SX_ZERO,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxNeg,
  sxSubstitute,
} from '../exact-expression/sx.js';
import { sxIsZero } from '../exact-expression/sx-text.js';
import { sxCoefficients, sxCancel, sxSimplify } from '../exact-expression/sx-rational.js';
import { derivativeName, readDerivativeName } from '../differential-equations/ode-text.js';
import {
  type DaeOptions,
  type DaeSystem,
  daeText,
  functionText,
  orderIn,
  readDae,
  requireFirstOrder,
  timeDerivative,
} from './dae-text.js';

/** A function that {@link reduceRedundancies} removed, and its value. */
export interface ReplacedFunction {
  /** The function, such as `'x2(t)'`. */
  readonly variable: string;
  /** Its value in the functions that remain. */
  readonly value: string;
}

/** The result of {@link reduceRedundancies}. */
export interface ReducedRedundancies {
  /** Expressions that are 0. */
  readonly equations: string[];
  /** The functions that remain. */
  readonly variables: string[];
  /** The equations that gave the values of the removed functions. */
  readonly solvedEquations: string[];
  /** The functions whose value holds no other function. */
  readonly constantVariables: ReplacedFunction[];
  /** The functions whose value holds another function. */
  readonly replacedVariables: ReplacedFunction[];
  /** The equations that hold none of the functions, given or after the replacement. */
  readonly otherEquations: string[];
}

/** The functions of the list in an expression, each with its highest derivative. */
const functionsIn = (e: Sx, names: readonly string[]): string[] =>
  names.filter((y) => orderIn([e], y) >= 0);

/** Solve `e = 0` for the last function of `own` when it is `a*x + b*y + c` with constants a, b. */
function solveSimple(e: Sx, own: readonly string[], system: DaeSystem): [string, Sx] | null {
  if (own.length === 0 || own.length > 2 || own.some((y) => orderIn([e], y) !== 0)) return null;
  const isConstant = (c: Sx): boolean =>
    !sxHas(c, system.variable) &&
    [...sxFreeSymbols(c)].every((s) => readDerivativeName(s) === null);
  for (const y of own) {
    const c = sxCoefficients(e, derivativeName(y, 0));
    if (c === null || c.length !== 2 || !isConstant(c[1]) || sxIsZero(c[1])) return null;
  }
  const y = own[own.length - 1];
  const [rest, slope] = sxCoefficients(e, derivativeName(y, 0)) ?? [SX_ZERO, SX_ZERO];
  return [y, sxSimplify(sxNeg(sxDiv(rest, slope)))];
}

interface Row {
  readonly e: Sx;
  /** The given equation behind `e`. */
  readonly from: Sx;
}

/** Leave out `0 = 0` and the numeric multiples of an earlier equation. */
function withoutCopies(rows: readonly Row[]): Row[] {
  const out: Row[] = [];
  for (const row of rows) {
    if (sxIsZero(row.e)) continue;
    const isCopy = out.some(({ e }) => sxFreeSymbols(sxCancel(sxDiv(row.e, e))).size === 0);
    if (!isCopy) out.push(row);
  }
  return out;
}

/**
 * Remove simple equations from a system of the first order (MATLAB `reduceRedundancies`).
 *
 * An equation that gives the value of one function, such as `y = 3` or `2*y = f(t)`, and an
 * equation `a*x + b*y = c` between two functions with constants `a` and `b` are solved; the
 * second one for the function that comes later in `variables`. The value replaces the function in
 * the other equations, and this repeats. Equations that become `0 = 0` or a multiple of another
 * one are removed.
 *
 * @param equations - The equations; an expression without `=` is 0
 * @param variables - The functions
 * @param options - The independent variable
 * @returns The equations and functions that remain, and what was removed
 * @throws RangeError for a derivative above the first, or equations that contradict each other
 *
 * @example
 * reduceRedundancies(["x' = y + z", 'y = 2*x', 'z = 3'], ['x', 'y', 'z'])
 * // => { equations: ['diff(x(t), t) - 2*x(t) - 3'], variables: ['x(t)'],
 * //      solvedEquations: ['y(t) - 2*x(t)', 'z(t) - 3'],
 * //      constantVariables: [{ variable: 'z(t)', value: '3' }],
 * //      replacedVariables: [{ variable: 'y(t)', value: '2*x(t)' }], otherEquations: [] }
 */
export function reduceRedundancies(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): ReducedRedundancies {
  const caller = 'reduceRedundancies';
  const system = readDae(equations, variables, options, caller);
  requireFirstOrder(system, caller);
  const { variable: t } = system;
  const text = (e: Sx): string => daeText(e, t);
  const given = system.equations;
  const other = given.filter((e) => functionsIn(e, system.names).length === 0);
  let names = [...system.names];
  // `from` is the given equation behind each remaining one.
  let rows = withoutCopies(given.filter((e) => !other.includes(e)).map((e) => ({ e, from: e })));
  const solved: Sx[] = [];
  const values = new Map<string, Sx>();
  for (;;) {
    let hit: { row: Row; y: string; value: Sx } | null = null;
    for (const row of rows) {
      const found = solveSimple(row.e, functionsIn(row.e, names), system);
      if (found === null) continue;
      hit = { row, y: found[0], value: found[1] };
      break;
    }
    if (hit === null) break;
    const { row, y, value } = hit;
    solved.push(row.from);
    const table = new Map([[derivativeName(y, 0), value]]);
    if (
      orderIn(
        rows.map((r) => r.e),
        y
      ) > 0
    ) {
      table.set(derivativeName(y, 1), timeDerivative(value, system));
    }
    const put = (e: Sx): Sx => (orderIn([e], y) < 0 ? e : sxSimplify(sxSubstitute(e, table)));
    for (const [z, old] of values) values.set(z, put(old));
    values.set(y, value);
    names = names.filter((z) => z !== y);
    rows = withoutCopies(
      rows.filter((r) => r !== row).map((r) => ({ e: put(r.e), from: r.from }))
    ).filter(({ e }) => {
      if (functionsIn(e, names).length > 0) return true;
      // Without a parameter it is a contradiction, else a condition on the parameters.
      if ([...sxFreeSymbols(e)].every((s) => s === 'pi' || s === t)) {
        throw new RangeError(
          `${caller}: the equations contradict each other: they need ${text(e)} = 0`
        );
      }
      other.push(e);
      return false;
    });
  }
  const pairs = system.names.flatMap((y) => {
    const v = values.get(y);
    return v === undefined ? [] : [{ y, v }];
  });
  const report = (constant: boolean): ReplacedFunction[] =>
    pairs
      .filter(({ v }) => (functionsIn(v, system.names).length === 0) === constant)
      .map(({ y, v }) => ({ variable: functionText(y, 0, t), value: text(v) }));
  return {
    equations: rows.map(({ e }) => text(e)),
    variables: names.map((y) => functionText(y, 0, t)),
    solvedEquations: solved.map(text),
    constantVariables: report(true),
    replacedVariables: report(false),
    otherEquations: other.map(text),
  };
}
