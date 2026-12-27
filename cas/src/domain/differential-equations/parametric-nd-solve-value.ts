/**
 * Wolfram `ParametricNDSolveValue` (#1623).
 *
 * @packageDocumentation
 */

import { assertKnownOptions } from '../../../../functions/src/numeric/optimize/validation.js';
import { sxFreeSymbols } from '../exact-expression/sx.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import { parseSx, requireVariable } from '../exact-expression/sx-text.js';
import type { ParameterRange } from '../vector-fields/field-input.js';
import type { InterpolatedField } from './nd-evolution.js';
import { type InterpolatedSolution, NDSolveValue } from './nd-solve-value.js';
import type { NDSolveOptions } from './ndsolve.js';
import { readNotation } from './ode-notation.js';
import { equationList } from './ode-problem.js';
import { readDerivativeName, replaceDerivatives } from './ode-text.js';

/** One result of {@link ParametricNDSolveValue}: a number for `'y(2)'`, a function for `'y'`. */
export type ParametricValue = number | InterpolatedSolution | InterpolatedField;

/** The solution of {@link ParametricNDSolveValue} as a function of the parameters. */
export interface ParametricSolutionValue<R> {
  /** The result for these values of the parameters. */
  (...parameters: number[]): R;
  /** The results for a list of values; with more than one parameter, a list of value lists. */
  sweep(values: ReadonlyArray<number | readonly number[]>): R[];
  /** The names of the parameters. */
  readonly parameters: readonly string[];
}

/** Results that a parametric solution keeps. */
const KEPT = 32;

/**
 * Solve differential equations with parameters numerically, and return a value or a function of
 * the solution (Wolfram `ParametricNDSolveValue`).
 *
 * @param equations - Equations and conditions as in `NDSolveValue`; they can hold the parameters
 * @param expr - What to return for each set of parameters: `'y'` or `'y(x)'` for the solution as a
 *   function, `'y(2)'` or `"y(2)^2 + y'(2)^2"` for a number at fixed points of the range, or a list
 * @param range - `['x', from, to]`, or two ranges for a partial equation; an end can hold a
 *   parameter
 * @param parameters - The names of the parameters
 * @param options - Options of `NDSolveValue`
 * @returns A function of the parameters. It integrates once for each new set of values and keeps
 *   the last 32 results; `sweep` maps it over a list
 * @throws RangeError when a symbol is neither a function nor a parameter, or the integration fails
 *
 * @example
 * const f = ParametricNDSolveValue("y' = -a*y, y(0) = 1", 'y(2)', ['x', 0, 2], 'a');
 * f(1);            // => 0.135335... (exp(-2))
 * f.sweep([0, 1]); // => [1, 0.135335...]
 */
export function ParametricNDSolveValue(
  equations: string | readonly string[],
  expr: string,
  range: ParameterRange | readonly ParameterRange[],
  parameters: string | readonly string[],
  options?: NDSolveOptions
): ParametricSolutionValue<ParametricValue>;
export function ParametricNDSolveValue(
  equations: string | readonly string[],
  expr: readonly string[],
  range: ParameterRange,
  parameters: string | readonly string[],
  options?: NDSolveOptions
): ParametricSolutionValue<ParametricValue[]>;
export function ParametricNDSolveValue(
  equations: string | readonly string[],
  expr: string | readonly string[],
  range: ParameterRange | readonly ParameterRange[],
  parameters: string | readonly string[],
  options: NDSolveOptions = {}
): ParametricSolutionValue<ParametricValue | ParametricValue[]> {
  const caller = 'ParametricNDSolveValue';
  assertKnownOptions(caller, options, new Set(['rtol', 'atol', 'method', 'maxStep']));
  const texts = equationList(equations, caller);
  const wanted: readonly unknown[] = Array.isArray(expr) ? expr : [expr];
  if (wanted.length === 0 || wanted.some((e) => typeof e !== 'string' || e.trim() === '')) {
    throw new TypeError(`${caller}: expected an expression such as 'y(x)' or a list of them`);
  }
  const names = (typeof parameters === 'string' ? [parameters] : [...parameters]).map((p) =>
    requireVariable(p, caller, 'a parameter')
  );
  if (names.length === 0 || new Set(names).size !== names.length) {
    throw new RangeError(`${caller}: name each parameter once`);
  }
  if (!Array.isArray(range) || range.length === 0) {
    throw new TypeError(`${caller}: expected a range such as ['x', 0, 1]`);
  }
  const ranges = (Array.isArray(range[0]) ? range : [range]) as readonly ParameterRange[];
  const variables = ranges.map(([x]) => requireVariable(x, caller, 'the variable of the range'));
  const clash = names.find((p) => variables.includes(p));
  if (clash !== undefined) throw new RangeError(`${caller}: ${clash} is the variable`);
  const word = new RegExp(`(?<![A-Za-z0-9_.])(?:${names.join('|')})(?![A-Za-z0-9_])`, 'g');
  type Run = (put: (text: string) => string, values: readonly number[]) => ParametricValue[];
  let run: Run;
  if (ranges.length > 1) {
    const outputs = wanted as string[];
    run = (put) =>
      outputs.map((e) =>
        NDSolveValue(
          texts.map(put),
          e,
          ranges.map((r) => putRange(r, put)),
          options
        )
      );
  } else {
    const [x] = variables;
    const { names: functions } = readNotation(texts, { variable: x }, caller);
    const own = functions.find((f) => names.includes(f));
    if (own !== undefined) throw new RangeError(`${caller}: ${own} is a function of the equations`);
    const outputs = (wanted as string[]).map((e) => readWanted(e, functions, x, names, caller));
    run = (put, values) => {
      const asked = outputs.flatMap((o) => o.functions);
      const found = NDSolveValue(texts.map(put), asked.map(put), putRange(ranges[0], put), options);
      let at = 0;
      return outputs.map((o) => {
        const mine = found.slice(at, (at += o.functions.length));
        return o.finish === null ? mine[0] : o.finish(mine, values);
      });
    };
  }
  const cache = new Map<string, ParametricValue | ParametricValue[]>();
  const f = (...values: number[]): ParametricValue | ParametricValue[] => {
    if (values.length !== names.length || !values.every(Number.isFinite)) {
      throw new TypeError(`${caller}: give a finite number for ${names.join(', ')}`);
    }
    const key = values.join('|');
    const old = cache.get(key);
    if (old !== undefined) return Array.isArray(old) ? [...old] : old;
    const put = (text: string): string =>
      text.replace(word, (p) => `(${values[names.indexOf(p)]})`);
    const all = run(put, values);
    const out = Array.isArray(expr) ? all : all[0];
    if (cache.size >= KEPT) cache.delete(cache.keys().next().value ?? '');
    cache.set(key, Array.isArray(out) ? [...out] : out);
    return out;
  };
  return Object.assign(f, {
    sweep: (values: ReadonlyArray<number | readonly number[]>) => {
      if (!Array.isArray(values)) throw new TypeError(`${caller}: sweep needs a list of values`);
      return values.map((v: number | readonly number[]) => f(...(typeof v === 'number' ? [v] : v)));
    },
    parameters: names,
  });
}

const putRange = (range: ParameterRange, put: (text: string) => string): ParameterRange => {
  const [x, ...ends] = range;
  const [a, b] = ends.map((v) => (typeof v === 'string' ? put(v) : v));
  return [x, a, b];
};

/** An output: functions to ask from `NDSolveValue`, and what to make of them (null: the function). */
interface Wanted {
  readonly functions: string[];
  readonly finish:
    null | ((solutions: readonly InterpolatedSolution[], values: readonly number[]) => number);
}

function readWanted(
  text: string,
  functions: readonly string[],
  x: string,
  parameters: readonly string[],
  caller: string
): Wanted {
  const points: Array<{ fn: string; order: number; at: string }> = [];
  const plain = replaceDerivatives(text, functions, x, points, caller);
  if (points.length === 0) return { functions: [text], finish: null };
  const slots = points.map((p, k) => `${p.fn}_at${k}_`);
  const e = parseSx(plain);
  for (const s of sxFreeSymbols(e)) {
    if (s === x || readDerivativeName(s) !== null) {
      throw new RangeError(`${caller}: '${text}' mixes values at a point with functions of ${x}`);
    }
  }
  const value = compileSx(e, [...slots, ...parameters], caller);
  const places = points.map((p) => compileSx(parseSx(p.at), parameters, caller));
  return {
    functions: points.map((p) => `${p.fn}${"'".repeat(p.order)}(${x})`),
    finish: (solutions, values) => {
      const at = places.map((f) => f(values));
      const outside = at.find((v, k) => {
        const [a, b] = solutions[k].domain;
        return !(v >= a && v <= b);
      });
      if (outside !== undefined) throw new RangeError(`${caller}: ${outside} is outside the range`);
      return value([...solutions.map((f, k) => f(at[k])), ...values]);
    },
  };
}
