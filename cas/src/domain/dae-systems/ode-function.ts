/**
 * Equations as functions for the numeric solvers: MATLAB `odeFunction`, `daeFunction` and
 * `massMatrixForm` (#1623).
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../../../../functions/src/numeric/optimize/validation.js';
import { type Sx, SX_ZERO, sxNeg, sxSubstitute } from '../exact-expression/sx.js';
import { parseSx, requireVariable, splitEquationText } from '../exact-expression/sx-text.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import { type AstNode, parseTree } from '../symbolic-core/syntax-tree.js';
import { compileExpr } from '../../../../functions/src/support/evaluate.js';
import { explicitSystem } from '../differential-equations/explicit-system.js';
import { equationList } from '../differential-equations/ode-problem.js';
import { readNotation } from '../differential-equations/ode-notation.js';
import {
  derivativeName,
  readDerivativeName,
  readOdeProblem,
  replaceDerivatives,
} from '../differential-equations/ode-text.js';
import {
  type DaeOptions,
  type DaeSystem,
  daeText,
  functionText,
  holdsOrder,
  partialBy,
  readDae,
  requireFirstOrder,
} from './dae-text.js';
import type { OdeVectorField } from './order-reduction.js';

/** Options of {@link odeFunction} and {@link daeFunction}. */
export interface OdeFunctionOptions extends DaeOptions {
  /** Symbols whose values follow the state in a call, in this order. */
  parameters?: string | readonly string[];
}

/** The state of a call: a number is a state with one entry. */
export type OdeState = number | ArrayLike<number>;

/** A function `(t, y, ...parameters)` of {@link odeFunction}. */
export interface OdeCallback<R = number[]> {
  /** The values at time `t` for the state `y`. */
  (t: number, y: OdeState, ...parameters: number[]): R;
  /** What each entry of `y` stands for, such as `['y(t)', 'diff(y(t), t)']`. */
  readonly states: readonly string[];
  /** The names of the parameters. */
  readonly parameters: readonly string[];
}

/** A function `(t, y, yp, ...parameters)` of {@link daeFunction}. */
export interface DaeCallback {
  /** The residuals at time `t` for the state `y` with the derivative `yp`. */
  (t: number, y: OdeState, yp: OdeState, ...parameters: number[]): number[];
  /** What each entry of `y` stands for. */
  readonly states: readonly string[];
  /** The names of the parameters. */
  readonly parameters: readonly string[];
}

type Compiled = (values: ArrayLike<number>) => number;

function parameterNames(options: OdeFunctionOptions, caller: string): string[] {
  assertKnownOptions(caller, options, new Set(['variable', 'parameters']));
  const list = options.parameters ?? [];
  const names = (typeof list === 'string' ? [list] : [...list]).map((p) =>
    requireVariable(p, caller, 'a parameter')
  );
  if (new Set(names).size !== names.length) {
    throw new RangeError(`${caller}: a parameter occurs twice`);
  }
  return names;
}

/** Copy numbers into the slots of the compiled expressions. */
function fill(
  slots: Float64Array,
  from: number,
  size: number,
  value: OdeState,
  what: string,
  caller: string
): void {
  if (typeof value === 'number') {
    if (size !== 1) throw new RangeError(`${caller}: ${what} needs ${size} entries, got a number`);
    slots[from] = value;
    return;
  }
  if (value === null || typeof value !== 'object' || value.length !== size) {
    throw new RangeError(`${caller}: ${what} needs ${size} entries`);
  }
  for (let i = 0; i < size; i++) slots[from + i] = value[i];
}

function fillParameters(
  slots: Float64Array,
  from: number,
  names: readonly string[],
  values: readonly number[],
  caller: string
): void {
  if (values.length !== names.length) {
    throw new RangeError(
      names.length === 0
        ? `${caller}: the function has no parameters`
        : `${caller}: give the values of ${names.join(', ')} after the state`
    );
  }
  values.forEach((v, i) => (slots[from + i] = v));
}

/** Compile a canonical expression over the slots `names`. */
function compileSlots(e: Sx, names: readonly string[], variable: string, caller: string): Compiled {
  try {
    return compileSx(e, names, caller);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    // The message names a function by its symbol: write y_d0_ as y(t).
    throw new RangeError(
      error.message.replace(/[A-Za-z_]\w*_d\d+_/g, (word) => {
        const d = readDerivativeName(word);
        return d === null ? word : functionText(d.fn, d.order, variable);
      })
    );
  }
}

/** Compile text that has no canonical form, such as `t > 1 ? y : 0`, with the evaluator. */
function compileWithEvaluator(text: string, names: readonly string[], caller: string): Compiled {
  const tree = parseTree(text);
  if (tree === null) throw new SyntaxError(`${caller}: cannot read "${text}"`);
  const check = (node: AstNode & Record<string, unknown>): void => {
    if (node.type === 'SymbolNode' && node.name !== undefined && !names.includes(node.name)) {
      let known: unknown;
      try {
        known = compileExpr(node.name).evaluate({});
      } catch {
        known = undefined;
      }
      if (known === undefined) throw new RangeError(`${caller}: ${node.name} has no value`);
    }
    for (const key of ['content', 'condition', 'trueExpr', 'falseExpr']) {
      const child = node[key];
      if (child !== null && typeof child === 'object') check(child as AstNode & typeof node);
    }
    for (const child of node.args ?? []) check(child as AstNode & typeof node);
  };
  check(tree as AstNode & Record<string, unknown>);
  const compiled = compileExpr(text);
  return (values) => {
    const scope: Record<string, unknown> = {};
    names.forEach((n, i) => (scope[n] = values[i]));
    const v: unknown = compiled.evaluate(scope);
    if (typeof v === 'boolean') return v ? 1 : 0;
    return typeof v === 'number' ? v : NaN;
  };
}

/** The texts of a vector field with `derivativeName` symbols for `Y[k]`. */
const fieldTexts = (field: OdeVectorField): { texts: string[]; names: string[] } => ({
  texts: field.V.map((v) =>
    v.replace(/\bY\[(\d+)\]/g, (_, k: string) => derivativeName(`Y${k}`, 0))
  ),
  names: field.S.map((_, k) => `Y${k + 1}`),
});

const isField = (value: unknown): value is OdeVectorField =>
  typeof value === 'object' && value !== null && 'V' in value && 'S' in value;

/** One compiled entry for each expression, and the meaning of the states. */
function compileEntries(
  texts: readonly string[],
  variables: string | readonly string[] | undefined,
  options: OdeFunctionOptions,
  parameters: readonly string[],
  caller: string
): { entries: Compiled[]; states: string[]; variable: string } {
  const notation = readNotation(
    texts,
    { functions: variables, variable: options.variable },
    caller
  );
  const { names, variable } = notation;
  const text = (s: string): string => {
    const d = readDerivativeName(s);
    return d === null ? s : functionText(d.fn, d.order, variable);
  };
  const points: Array<{ fn: string; order: number; at: string }> = [];
  const plain = notation.texts.map((s) => replaceDerivatives(s, names, variable, points, caller));
  if (points.length > 0) {
    throw new RangeError(
      `${caller}: ${points[0].fn}(${points[0].at}) is a value at another point than ${variable}`
    );
  }
  const symbols = plain.flatMap((s) => s.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []);
  const isEquation =
    plain.some((s) => splitEquationText(s, caller)[1] !== null) ||
    symbols.some((s) => (readDerivativeName(s)?.order ?? 0) > 0);
  const compile = (e: Sx, slots: readonly string[]): Compiled =>
    compileSlots(sxSimplify(e), slots, variable, caller);
  if (!isEquation) {
    // Right-hand sides in the functions of the list.
    const states = names.map((y) => derivativeName(y, 0));
    const slots = [variable, ...states, ...parameters];
    const entries = plain.map((s): Compiled => {
      let e: Sx;
      try {
        e = parseSx(s);
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
        return compileWithEvaluator(s, slots, caller);
      }
      return compile(e, slots);
    });
    return { entries, states: states.map(text), variable };
  }
  try {
    const problem = readOdeProblem(notation.texts, names, variable, caller);
    const { states, slopes } = explicitSystem(problem, caller);
    const slots = [variable, ...states, ...parameters];
    return { entries: slopes.map((e) => compile(e, slots)), states: states.map(text), variable };
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    // Text without a canonical form is allowed in y^(n) = f(t, y).
    const found = new Map<string, { order: number; right: string }>();
    for (const s of plain) {
      const [left, right] = splitEquationText(s, caller);
      const top = readDerivativeName(left.trim());
      if (right === null || top === null || !names.includes(top.fn) || top.order < 1) throw error;
      if (found.has(top.fn)) throw error;
      found.set(top.fn, { order: top.order, right });
    }
    if (found.size !== names.length) throw error;
    const states = names.flatMap((y) =>
      Array.from({ length: found.get(y)?.order ?? 0 }, (_, k) => derivativeName(y, k))
    );
    const slots = [variable, ...states, ...parameters];
    const entries = names.flatMap((y) => {
      const { order, right } = found.get(y) ?? { order: 0, right: '' };
      return Array.from({ length: order }, (_, k): Compiled => {
        if (k + 1 === order) return compileWithEvaluator(right, slots, caller);
        const at = slots.indexOf(derivativeName(y, k + 1));
        return (values) => values[at];
      });
    });
    return { entries, states: states.map(text), variable };
  }
}

/**
 * Turn differential equations into a function `(t, y) => [y1', y2', ...]` for `solveODE`,
 * `solveIvp`, `ode45` and the other solvers (MATLAB `odeFunction`).
 *
 * It takes one of these forms:
 * - Equations of any order, `"y'' = -y"`. The state holds each function followed by its lower
 *   derivatives; the property `states` of the result lists them.
 * - Right-hand sides, `['y', '-x']`, for the functions `variables`, as in MATLAB.
 * - A matrix of expressions, such as the mass matrix `M` of `massMatrixForm`; the function then
 *   gives a matrix.
 * - The result of `odeToVectorField`.
 *
 * @param equations - The equations, right-hand sides, matrix or vector field
 * @param variables - The functions in the order of the state. It is needed for right-hand sides
 *   and a matrix; for equations the default is the order of the first derivatives in the texts
 * @param options - `parameters`: symbols whose values follow the state in a call; `variable`: the
 *   independent variable
 * @returns The function; a number is taken for a state with one entry
 * @throws RangeError when the equations do not give the highest derivatives, or a symbol is
 *   neither a function nor a parameter
 *
 * @example
 * const f = odeFunction("y'' = -y");
 * f(0, [1, 2]); // => [2, -1]
 * solveODE(f, [0, Math.PI], [0, 1]).y.at(-1); // => about [0, -1]
 * odeFunction("y' = -a*y", 'y', { parameters: 'a' })(0, 2, 3); // => [-6]
 */
export function odeFunction(
  equations: string | readonly string[] | OdeVectorField,
  variables?: string | readonly string[],
  options?: OdeFunctionOptions
): OdeCallback;
export function odeFunction(
  equations: ReadonlyArray<readonly string[]>,
  variables: string | readonly string[],
  options?: OdeFunctionOptions
): OdeCallback<number[][]>;
export function odeFunction(
  equations: string | readonly string[] | ReadonlyArray<readonly string[]> | OdeVectorField,
  variables?: string | readonly string[],
  options: OdeFunctionOptions = {}
): OdeCallback | OdeCallback<number[][]> {
  const caller = 'odeFunction';
  const parameters = parameterNames(options, caller);
  const matrix = Array.isArray(equations) && equations.length > 0 && Array.isArray(equations[0]);
  const field = isField(equations) ? equations : null;
  const own = field === null ? null : fieldTexts(field);
  const rows = matrix ? (equations as ReadonlyArray<readonly string[]>) : null;
  const width = rows?.[0].length ?? 0;
  if (rows !== null && (width === 0 || rows.some((r) => !Array.isArray(r) || r.length !== width))) {
    throw new TypeError(`${caller}: the rows of the matrix need the same length`);
  }
  if (rows !== null && variables === undefined) {
    throw new TypeError(`${caller}: name the functions of the matrix`);
  }
  const texts = own?.texts ?? equationList(rows === null ? equations : rows.flat(), caller);
  const { entries, states } = compileEntries(
    texts,
    own?.names ?? variables,
    field === null ? options : { variable: field.variable, ...options },
    parameters,
    caller
  );
  const n = states.length;
  const slots = new Float64Array(1 + n + parameters.length);
  const evaluate = (t: number, y: OdeState, values: readonly number[]): number[] => {
    slots[0] = t;
    fill(slots, 1, n, y, 'the state', caller);
    fillParameters(slots, 1 + n, parameters, values, caller);
    return entries.map((f) => f(slots));
  };
  const about = { states: field?.S ?? states, parameters };
  if (rows === null) {
    return Object.assign(
      (t: number, y: OdeState, ...values: number[]) => evaluate(t, y, values),
      about
    );
  }
  return Object.assign((t: number, y: OdeState, ...values: number[]) => {
    const all = evaluate(t, y, values);
    return rows.map((_, i) => all.slice(i * width, (i + 1) * width));
  }, about);
}

/**
 * Turn a differential-algebraic system of the first order into a function `(t, y, yp)` for
 * `ode15i` and `decic` (MATLAB `daeFunction`).
 *
 * @param equations - The equations; an expression without `=` is 0
 * @param variables - The functions, in the order of the state
 * @param options - `parameters`: symbols whose values follow `yp` in a call; `variable`: the
 *   independent variable
 * @returns The function with the residuals `left - right` of the equations
 * @throws RangeError for a derivative above the first, or a symbol that has no value
 *
 * @example
 * const F = daeFunction(["x' = -x*z", '0 = x + z - 1'], ['x', 'z']);
 * F(0, [0.25, 0.75], [0, 0]); // => [0.1875, 0]
 */
export function daeFunction(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: OdeFunctionOptions = {}
): DaeCallback {
  const caller = 'daeFunction';
  const parameters = parameterNames(options, caller);
  const system = readDae(equations, variables, options, caller, ['variable', 'parameters']);
  requireFirstOrder(system, caller);
  const { names, variable } = system;
  const states = [0, 1].flatMap((k) => names.map((y) => derivativeName(y, k)));
  const all = [variable, ...states, ...parameters];
  const entries = system.equations.map((e) => compileSlots(e, all, variable, caller));
  const n = names.length;
  const slots = new Float64Array(all.length);
  return Object.assign(
    (t: number, y: OdeState, yp: OdeState, ...values: number[]) => {
      slots[0] = t;
      fill(slots, 1, n, y, 'the state', caller);
      fill(slots, 1 + n, n, yp, 'the derivative', caller);
      fillParameters(slots, 1 + 2 * n, parameters, values, caller);
      return entries.map((f) => f(slots));
    },
    { states: names.map((y) => functionText(y, 0, variable)), parameters }
  );
}

/** The result of {@link massMatrixForm}. */
export interface MassMatrixForm {
  /** The mass matrix, one row for each equation. */
  readonly M: string[][];
  /** The right-hand sides. */
  readonly F: string[];
}

/** `M` and `F` of a system that is linear in the derivatives, or null. */
export function massMatrix(system: DaeSystem): { M: Sx[][]; F: Sx[] } | null {
  const { names, equations } = system;
  const M = equations.map((e) => names.map((y) => partialBy(e, y, 1)));
  if (M.some((row) => row.some((c) => holdsOrder(c, names, 1)))) return null;
  const zero = new Map(names.map((y) => [derivativeName(y, 1), SX_ZERO] as [string, Sx]));
  return { M, F: equations.map((e) => sxSimplify(sxNeg(sxSubstitute(e, zero)))) };
}

/**
 * Write a semilinear system of the first order as `M(t, y)*y' = F(t, y)` (MATLAB
 * `massMatrixForm`).
 *
 * @param equations - Equations that are linear in the first derivatives
 * @param variables - The functions, in the order of the columns of `M`
 * @param options - The independent variable
 * @returns `M` and `F` as text. `odeFunction(M, variables)` and `odeFunction(F, variables)` make
 *   functions for the option `massMatrix` of `solveODE`
 * @throws RangeError for a derivative above the first, or a system that is not semilinear
 *
 * @example
 * massMatrixForm(["x*x' + y' = t", "x' = y^2"], ['x', 'y'])
 * // => { M: [['x(t)', '1'], ['1', '0']], F: ['t', 'y(t)^2'] }
 */
export function massMatrixForm(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: DaeOptions = {}
): MassMatrixForm {
  const caller = 'massMatrixForm';
  const system = readDae(equations, variables, options, caller);
  requireFirstOrder(system, caller);
  const form = massMatrix(system);
  if (form === null)
    throw new RangeError(`${caller}: the equations are not linear in the derivatives`);
  const text = (e: Sx): string => daeText(e, system.variable);
  return { M: form.M.map((row) => row.map(text)), F: form.F.map(text) };
}
