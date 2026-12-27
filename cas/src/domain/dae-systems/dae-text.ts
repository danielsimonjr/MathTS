/**
 * Reading and writing the equations of a differential-algebraic system (#1623).
 *
 * @packageDocumentation
 */

import { type Sx, sxFreeSymbols, sxHas, sxSubstitute, sxSym } from '../exact-expression/sx.js';
import { differentiateSx, printSx } from '../exact-expression/sx-text.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { assertKnownOptions } from '../../../../functions/src/numeric/optimize/validation.js';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import { equationList } from '../differential-equations/ode-problem.js';
import { readNotation } from '../differential-equations/ode-notation.js';
import {
  derivativeName,
  readDerivativeName,
  readOdeProblem,
  totalDerivative,
} from '../differential-equations/ode-text.js';

/** Options that the functions of this folder share. */
export interface DaeOptions {
  /**
   * The independent variable. The default is the argument in the texts, as in `y(t)`; without one
   * it is `t`, or `x` when the texts hold `x` and no `t`.
   */
  variable?: string;
}

/** A system `equations[i] = 0`; a function `y` and its derivatives are `derivativeName` symbols. */
export interface DaeSystem {
  /** The functions to solve for. */
  readonly names: readonly string[];
  /** Other functions of the variable, such as `f(t)` in `x' = f(t)`. */
  readonly inputs: readonly string[];
  readonly variable: string;
  readonly equations: readonly Sx[];
}

const evaluatorNames = new Map<string, boolean>();

/** True when `name` is a function of the expression language. */
function isBuiltin(name: string): boolean {
  let known = evaluatorNames.get(name);
  if (known === undefined) {
    try {
      known = typeof compileExpr(name).evaluate({}) === 'function';
    } catch {
      known = false;
    }
    evaluatorNames.set(name, known);
  }
  return known;
}

/** Read equations for the functions `variables`, or for the functions with a derivative. */
export function readDae(
  equations: unknown,
  variables: string | readonly string[] | undefined,
  options: DaeOptions,
  caller: string,
  allowed: readonly string[] = ['variable']
): DaeSystem {
  assertKnownOptions(caller, options, new Set(allowed));
  const notation = readNotation(
    equationList(equations, caller),
    { functions: variables, variable: options.variable },
    caller
  );
  const { texts, names, variable } = notation;
  const inputs = new Set<string>();
  const call = new RegExp(
    `(?<![A-Za-z0-9_])([A-Za-z_][A-Za-z0-9_]*)\\s*\\(\\s*${variable}\\s*\\)`,
    'g'
  );
  for (const text of texts) {
    for (const [, name] of text.matchAll(call)) {
      if (!names.includes(name) && name !== 'diff' && !isBuiltin(name)) inputs.add(name);
    }
  }
  const problem = readOdeProblem(texts, [...names, ...inputs], variable, caller);
  if (problem.conditions.length > 0) {
    const [c] = problem.conditions;
    throw new RangeError(
      `${caller}: ${c.fn}(${printSx(c.at)}) is a value at another point than ${variable}`
    );
  }
  return { names, inputs: [...inputs], variable, equations: problem.equations };
}

/** The order of the highest derivative of `y` in the expressions, -1 when `y` does not occur. */
export function orderIn(equations: readonly Sx[], y: string): number {
  let order = -1;
  for (const e of equations) {
    for (const s of sxFreeSymbols(e)) {
      const d = readDerivativeName(s);
      if (d !== null && d.fn === y) order = Math.max(order, d.order);
    }
  }
  return order;
}

/** Throw unless each function has derivatives of the first order at most. */
export function requireFirstOrder(system: DaeSystem, caller: string): void {
  for (const y of system.names) {
    if (orderIn(system.equations, y) > 1) {
      throw new RangeError(
        `${caller}: ${y} has a derivative above the first; use reduceDifferentialOrder first`
      );
    }
  }
}

/** Throw unless there are as many equations as functions. */
export function requireSquare(system: DaeSystem, caller: string): void {
  if (system.equations.length !== system.names.length) {
    throw new RangeError(
      `${caller}: ${system.names.length} functions need as many equations, got ${system.equations.length}`
    );
  }
}

/** `d/dt` of an expression of the system. */
export function timeDerivative(e: Sx, system: Pick<DaeSystem, 'variable'>): Sx {
  return sxSimplify(totalDerivative(e, system.variable));
}

/** The symbol of the derivative of order `k` of `y`. */
export const stateSymbol = (y: string, k: number): Sx => sxSym(derivativeName(y, k));

/** The partial derivative of `e` by the derivative of order `k` of `y`. */
export const partialBy = (e: Sx, y: string, k: number): Sx =>
  sxSimplify(differentiateSx(e, derivativeName(y, k)));

/** True when `e` holds the derivative of order `k` of one of the functions. */
export const holdsOrder = (e: Sx, names: readonly string[], k: number): boolean =>
  names.some((y) => sxHas(e, derivativeName(y, k)));

/** `y(t)` or `diff(y(t), t, k)`. */
export function functionText(y: string, k: number, variable: string): string {
  if (k === 0) return `${y}(${variable})`;
  return `diff(${y}(${variable}), ${variable}${k === 1 ? '' : `, ${k}`})`;
}

/** The text of an expression, with `y(t)` and `diff(y(t), t)` for the functions. */
export function daeText(e: Sx, variable: string): string {
  // Names that sort before the others put the highest derivatives first in a sum.
  const texts = new Map<string, string>();
  const table = new Map<string, Sx>();
  for (const s of sxFreeSymbols(e)) {
    const d = readDerivativeName(s);
    if (d === null) continue;
    const mark = d.order === 0 ? s : `A${String(99 - d.order).padStart(2, '0')}_${s}`;
    texts.set(mark, functionText(d.fn, d.order, variable));
    if (mark !== s) table.set(s, sxSym(mark));
  }
  const text = printSx(table.size === 0 ? e : sxSubstitute(e, table));
  return text.replace(/[A-Za-z_][A-Za-z0-9_]*/g, (word) => texts.get(word) ?? word);
}

/** The name of a new function for the derivative of order `k`: `Dyt` for `y'`, `Dytt` for `Dyt'`. */
export const derivedName = (y: string, k: number): string =>
  `${/^D[A-Za-z_]\w*t$/.test(y) ? y : `D${y}`}${'t'.repeat(k)}`;

/** A name for a new function that no symbol of the system has. */
export function freshName(system: DaeSystem, taken: ReadonlySet<string>, wanted: string): string {
  const used = new Set([...system.names, ...system.inputs, system.variable, ...taken]);
  for (const e of system.equations) for (const s of sxFreeSymbols(e)) used.add(s);
  if (!used.has(wanted)) return wanted;
  for (let k = 1; ; k++) if (!used.has(`${wanted}${k}`)) return `${wanted}${k}`;
}
