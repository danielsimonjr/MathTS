/**
 * Numeric solutions of differential equations written as text (Wolfram `NDSolve`).
 *
 * @packageDocumentation
 */

import { solveIvp } from '../../numeric/ode-1634/solve-ivp.js';
import type { OdeMethod, SolveIvpResult } from '../../numeric/ode-1634/types.js';
import { type Sx, SX_ZERO, sxFreeSymbols, sxSubstitute, sxSym } from '../exact-expression/sx.js';
import { numberToSx, requireVariable, sxToNumber, toSx } from '../exact-expression/sx-text.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import { NoExactSolutionError } from '../equation-solving/exact-solve.js';
import { solveSystem } from '../equation-solving/exact-system.js';
import { derivativeName, type OdeProblem, readOdeProblem } from './ode-text.js';

/** A numeric function on an interval, with its derivative. */
export interface OdeSolutionFunction {
  /** The value at `x`. */
  (x: number): number;
  /** The derivative of the given order (default 1) at `x`, up to the order of the equation. */
  derivative(x: number, order?: number): number;
  /** The interval on which the function is known. */
  readonly domain: readonly [number, number];
}

/** Options of {@link NDSolve}. */
export interface NDSolveOptions {
  /** Relative tolerance (default `1e-10`). */
  rtol?: number;
  /** Absolute tolerance (default `1e-12`). */
  atol?: number;
  /** Integration method of `solveIvp` (default `'DOP853'`; use `'Radau'` for a stiff problem). */
  method?: OdeMethod;
  /** Largest step. */
  maxStep?: number;
}

/** The result of {@link NDSolve}: one interpolating function per unknown. */
export type NDSolveResult = Record<string, OdeSolutionFunction>;

interface Compiled {
  readonly problem: OdeProblem;
  readonly states: string[];
  readonly rhs: (t: number, y: ArrayLike<number>) => number[];
}

function compileProblem(problem: OdeProblem, caller: string): Compiled {
  const { names, orders, variable, equations } = problem;
  if (equations.length !== names.length) {
    throw new RangeError(
      `${caller}: ${names.length} functions need ${names.length} equations, got ${equations.length}`
    );
  }
  const still = orders.findIndex((n) => n === 0);
  if (still >= 0)
    throw new RangeError(`${caller}: ${names[still]} has no derivative in the equations`);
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
  const states = names.flatMap((y, j) =>
    Array.from({ length: orders[j] }, (_, k) => derivativeName(y, k))
  );
  const slots = [variable, ...states];
  const slopes = names.flatMap((y, j) =>
    Array.from({ length: orders[j] }, (_, k) =>
      compileSx(
        k + 1 < orders[j] ? sxSym(derivativeName(y, k + 1)) : (found[0].get(tops[j]) ?? SX_ZERO),
        slots,
        caller
      )
    )
  );
  const values = new Float64Array(slots.length);
  const rhs = (t: number, y: ArrayLike<number>): number[] => {
    values[0] = t;
    for (let i = 0; i < y.length; i++) values[i + 1] = y[i];
    return slopes.map((f) => f(values));
  };
  return { problem, states, rhs };
}

const need = (e: Sx, caller: string, what: string): number => {
  const v = sxToNumber(e);
  if (v === null) throw new RangeError(`${caller}: ${what} must be a real number`);
  return v;
};

function readRange(range: unknown, x: string, caller: string): [number, number] {
  const list = Array.isArray(range) && range.length === 3 ? range.slice(1) : range;
  if (Array.isArray(range) && range.length === 3 && range[0] !== x) {
    throw new RangeError(`${caller}: the range is for ${String(range[0])}, the variable is ${x}`);
  }
  if (!Array.isArray(list) || list.length !== 2) {
    throw new TypeError(`${caller}: the range must be [variable, low, high]`);
  }
  const [a, b] = list.map((v: unknown) =>
    need(toSx(v, caller, 'range end'), caller, 'a range end')
  );
  if (!(a < b)) throw new RangeError(`${caller}: the range needs low < high`);
  return [a, b];
}

/** Integrate a compiled problem and make the interpolating functions. */
function integrate(
  c: Compiled,
  [low, high]: readonly [number, number],
  options: NDSolveOptions,
  caller: string
): NDSolveResult {
  const { problem, states, rhs } = c;
  const settings = {
    method: options.method ?? 'DOP853',
    rtol: options.rtol ?? 1e-10,
    atol: options.atol ?? 1e-12,
    maxStep: options.maxStep,
    denseOutput: true,
  } as const;
  const conditions = problem.conditions.map((q) => {
    const state = states.indexOf(derivativeName(q.fn, q.order));
    if (state < 0) {
      throw new RangeError(`${caller}: a condition on ${q.fn} has an order that is too high`);
    }
    return {
      state,
      at: need(q.at, caller, 'the place of a condition'),
      value: need(q.value, caller, 'the value of a condition'),
    };
  });
  const n = states.length;
  if (conditions.length !== n) {
    throw new RangeError(`${caller}: the equations need ${n} conditions, got ${conditions.length}`);
  }
  const outside = conditions.find((q) => q.at < low || q.at > high);
  if (outside !== undefined) {
    throw new RangeError(`${caller}: the condition at ${outside.at} is outside the range`);
  }
  const run = (from: number, to: number, y0: readonly number[]): SolveIvpResult => {
    let r: SolveIvpResult;
    try {
      // The smallest step makes a solution that grows without bound an error, not a long run.
      const minStep = 20 * Number.EPSILON * Math.max(Math.abs(from), Math.abs(to));
      r = solveIvp(rhs, [from, to], y0, { ...settings, minStep });
    } catch (error) {
      if (!(error instanceof Error) || error instanceof TypeError) throw error;
      throw new RangeError(`${caller}: the integration failed: ${error.message}`);
    }
    if (!r.success || r.sol === undefined || r.y.some((y) => !y.every(Number.isFinite))) {
      throw new RangeError(
        `${caller}: the integration failed near ${r.t[r.t.length - 1]}: ${r.message}`
      );
    }
    return r;
  };
  const start = conditions[0].at;
  const solveFrom = (y0: readonly number[]): ((x: number) => { y: number[]; d: number[] }) => {
    const left = start > low ? run(start, low, y0).sol : undefined;
    const right = start < high ? run(start, high, y0).sol : undefined;
    return (x) => {
      const sol = x < start ? (left ?? right) : (right ?? left);
      if (sol === undefined) return { y: [...y0], d: rhs(x, y0) };
      const y = sol.eval(x);
      return { y, d: rhs(x, y) };
    };
  };
  const known = conditions.filter((q) => q.at === start);
  const y0 = new Array<number>(n).fill(0);
  for (const q of known) y0[q.state] = q.value;
  const free = states.map((_, i) => i).filter((i) => !known.some((q) => q.state === i));
  const rest = conditions.filter((q) => q.at !== start);
  if (free.length !== rest.length) {
    throw new RangeError(`${caller}: two conditions give the same value at ${start}`);
  }
  let solution = solveFrom(y0);
  if (free.length > 0) {
    // Shooting: Newton steps on the unknown start values.
    const miss = (): number[] => rest.map((q) => solution(q.at).y[q.state] - q.value);
    let gap = miss();
    for (let iteration = 0; ; iteration++) {
      const size = Math.max(
        ...gap.map((g, i) => Math.abs(g) / Math.max(1, Math.abs(rest[i].value)))
      );
      if (size <= 1e-9) break;
      if (iteration === 30) {
        throw new RangeError(`${caller}: the boundary value iteration did not converge`);
      }
      const J = rest.map(() => new Array<number>(free.length).fill(0));
      free.forEach((s, j) => {
        const h = 1e-6 * Math.max(1, Math.abs(y0[s]));
        const old = y0[s];
        y0[s] = old + h;
        solution = solveFrom(y0);
        miss().forEach((g, i) => (J[i][j] = (g - gap[i]) / h));
        y0[s] = old;
      });
      const step = solveDense(J, gap);
      if (step === null) {
        throw new RangeError(`${caller}: the boundary conditions do not determine the solution`);
      }
      let scale = 1;
      const base = free.map((s) => y0[s]);
      for (;;) {
        free.forEach((s, j) => (y0[s] = base[j] - scale * step[j]));
        solution = solveFrom(y0);
        const next = miss();
        if (Math.hypot(...next) < Math.hypot(...gap) || scale < 1e-3) {
          gap = next;
          break;
        }
        scale /= 2;
      }
    }
  }
  const out: NDSolveResult = {};
  problem.names.forEach((y, j) => {
    const base = states.indexOf(derivativeName(y, 0));
    const at = (x: number): { y: number[]; d: number[] } => {
      if (typeof x !== 'number') throw new TypeError(`${caller}: ${y}(x) needs a number`);
      if (!(x >= low && x <= high)) {
        throw new RangeError(`${caller}: ${y} is known on [${low}, ${high}], not at ${x}`);
      }
      return solution(x);
    };
    const f = (x: number): number => at(x).y[base];
    out[y] = Object.assign(f, {
      derivative: (x: number, order = 1): number => {
        if (!Number.isInteger(order) || order < 0 || order > problem.orders[j]) {
          throw new RangeError(`${caller}: the derivative order must be 0 to ${problem.orders[j]}`);
        }
        const v = at(x);
        return order === problem.orders[j] ? v.d[base + order - 1] : v.y[base + order];
      },
      domain: [low, high] as const,
    });
  });
  return out;
}

/** Gaussian elimination with partial pivoting; null for a singular matrix. */
function solveDense(A: readonly number[][], b: readonly number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (!(Math.abs(M[p][c]) > 1e-14)) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let i = 0; i < n; i++) {
      if (i === c) continue;
      const f = M[i][c] / M[c][c];
      for (let j = c; j <= n; j++) M[i][j] -= f * M[c][j];
    }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/**
 * Solve ordinary differential equations numerically and return interpolating functions (Wolfram
 * `NDSolve`).
 *
 * @param equations - Equations and conditions as text: `y' = -2*y`, `y(0) = 1`. Any order and
 *   systems are allowed; the equations must give one value for the highest derivatives.
 * @param functions - The unknown function or a list of them
 * @param range - `[variable, low, high]`
 * @param options - Tolerances (default `rtol: 1e-10`, `atol: 1e-12`) and the method
 * @returns One {@link OdeSolutionFunction} per unknown. Conditions at more than one point make a
 *   boundary value problem, which is solved by shooting.
 * @throws RangeError when the conditions do not fit the order, a symbol has no value, or the
 *   integration cannot reach the end of the range
 *
 * @example
 * const { y } = NDSolve(["y'' = -y", 'y(0) = 0', "y'(0) = 1"], 'y', ['x', 0, 10]);
 * y(2);            // => 0.909297426... (sin 2)
 * y.derivative(2); // => -0.416146836... (cos 2)
 */
export function NDSolve(
  equations: string | readonly string[],
  functions: string | readonly string[],
  range: readonly [string, number | string, number | string],
  options: NDSolveOptions = {}
): NDSolveResult {
  const caller = 'NDSolve';
  if (!Array.isArray(range))
    throw new TypeError(`${caller}: the range must be [variable, low, high]`);
  const problem = readOdeProblem(equations, functions, range[0], caller);
  const span = readRange(range, problem.variable, caller);
  return integrate(compileProblem(problem, caller), span, options, caller);
}

/** The result of {@link ParametricNDSolve}: values of the parameters in, solution functions out. */
export type ParametricSolution = (...parameters: number[]) => NDSolveResult;

/**
 * Solve differential equations with parameters (Wolfram `ParametricNDSolve`).
 *
 * @param equations - Equations and conditions; both can hold the parameters
 * @param functions - The unknown function or a list of them
 * @param range - `[variable, low, high]`
 * @param parameters - The names of the parameters
 * @param options - Options of {@link NDSolve}
 * @returns A function of the parameter values. It integrates once for each new set of values and
 *   keeps the last 32 results.
 *
 * @example
 * const f = ParametricNDSolve(["y' = -a*y", 'y(0) = 1'], 'y', ['t', 0, 2], ['a']);
 * f(3).y(1); // => 0.049787068... (exp(-3))
 */
export function ParametricNDSolve(
  equations: string | readonly string[],
  functions: string | readonly string[],
  range: readonly [string, number | string, number | string],
  parameters: string | readonly string[],
  options: NDSolveOptions = {}
): ParametricSolution {
  const caller = 'ParametricNDSolve';
  if (!Array.isArray(range))
    throw new TypeError(`${caller}: the range must be [variable, low, high]`);
  const names = (typeof parameters === 'string' ? [parameters] : [...parameters]).map((p) =>
    requireVariable(p, caller, 'parameter')
  );
  const problem = readOdeProblem(equations, functions, range[0], caller);
  const span = readRange(range, problem.variable, caller);
  const known = new Set(['pi', problem.variable, ...names]);
  problem.names.forEach((y, j) => {
    for (let k = 0; k <= problem.orders[j]; k++) known.add(derivativeName(y, k));
  });
  for (const e of [...problem.equations, ...problem.conditions.map((q) => q.value)]) {
    for (const s of sxFreeSymbols(e)) {
      if (!known.has(s))
        throw new RangeError(`${caller}: ${s} is not a parameter and has no value`);
    }
  }
  const cache = new Map<string, NDSolveResult>();
  return (...values) => {
    if (values.length !== names.length || !values.every(Number.isFinite)) {
      throw new TypeError(`${caller}: give ${names.length} finite parameter value(s)`);
    }
    const key = values.join('|');
    const old = cache.get(key);
    if (old !== undefined) return old;
    const table = new Map(names.map((p, i) => [p, numberToSx(values[i])] as [string, Sx]));
    const own: OdeProblem = {
      ...problem,
      equations: problem.equations.map((e) => sxSubstitute(e, table)),
      conditions: problem.conditions.map((q) => ({
        ...q,
        at: sxSubstitute(q.at, table),
        value: sxSubstitute(q.value, table),
      })),
    };
    const result = integrate(compileProblem(own, caller), span, options, caller);
    if (cache.size >= 32) cache.delete(cache.keys().next().value ?? '');
    cache.set(key, result);
    return result;
  };
}
