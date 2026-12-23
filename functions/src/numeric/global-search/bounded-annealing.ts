/**
 * Simulated annealing with a temperature per variable and reannealing, as MATLAB
 * `simulannealbnd`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import {
  assertKnownOptions,
  assertOptCallable,
  assertOptFiniteVector,
} from '../optimize/validation.js';
import type { ProgramBounds } from '../mathprog/program-inputs.js';
import type { SearchResult } from './particle-swarm.js';
import { SearchObjective, SearchRandom, SearchRegion, readNumber } from './search-support.js';

/** State that a custom temperature or annealing function gets. */
export interface AnnealingState {
  /** Current point. */
  x: number[];
  /** Objective at `x`. */
  fun: number;
  /** Best point. */
  bestX: number[];
  /** Objective at `bestX`. */
  bestFun: number;
  /** Temperature of each variable. */
  temperature: number[];
  /** Initial temperature of each variable. */
  initialTemperature: number[];
  /** Annealing parameter of each variable: the iteration count since the last reannealing. */
  k: number[];
  /** Iteration. */
  iteration: number;
}

/** Options of {@link simulannealbnd}. */
export interface SimulannealbndOptions {
  /** Lower bounds (default none). */
  lb?: ProgramBounds;
  /** Upper bounds (default none). */
  ub?: ProgramBounds;
  /** Initial temperature, one number or one per variable (default 100). */
  initialTemperature?: number | readonly number[];
  /**
   * Temperature schedule: `'exp'` (`T₀ 0.95^k`, default), `'fast'` (`T₀ / k`), `'boltz'`
   * (`T₀ / ln k`) or a function that returns the temperatures.
   */
  temperatureFcn?: 'exp' | 'fast' | 'boltz' | ((state: AnnealingState) => number[]);
  /**
   * New points: step length `T` (`'fast'`, default) or `√T` (`'boltz'`) in a random
   * direction, or a function that returns the point.
   */
  annealingFcn?: 'fast' | 'boltz' | ((state: AnnealingState, uniform: () => number) => number[]);
  /** Acceptance of a rise `delta` at a temperature (default probability `1 / (1 + exp(Δ / T))`). */
  acceptanceFcn?: (delta: number, temperature: number, uniform: () => number) => boolean;
  /** Accepted points between two reannealings (default 100); `Infinity` for none. */
  reannealInterval?: number;
  /** Iteration limit (default none). */
  maxIterations?: number;
  /** Limit on objective calls (default `3000 · n`). */
  maxFunctionEvaluations?: number;
  /** Iterations over which progress is measured (default `500 · n`). */
  maxStallIterations?: number;
  /** Progress that ends the search (default 1e-6). */
  functionTolerance?: number;
  /** Stop when the objective is at most this value. */
  objectiveLimit?: number;
  /** Finish with `fmincon` from the best point (default `false`). */
  hybrid?: boolean;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set([
  'lb',
  'ub',
  'initialTemperature',
  'temperatureFcn',
  'annealingFcn',
  'acceptanceFcn',
  'reannealInterval',
  'maxIterations',
  'maxFunctionEvaluations',
  'maxStallIterations',
  'functionTolerance',
  'objectiveLimit',
  'hybrid',
  'seed',
]);

/**
 * Minimize a function by simulated annealing with bounds, as MATLAB
 * `simulannealbnd(fun, x0, lb, ub)`.
 *
 * After `reannealInterval` accepted points, reannealing raises the temperature of the
 * variables to which the objective is least sensitive.
 *
 * @param fun - Objective.
 * @param x0 - Start point.
 * @param opts - Bounds, schedule and limits.
 * @returns Best point.
 * @throws {TypeError} For an unknown option or schedule name.
 * @example
 * simulannealbnd((x) => (x[0] - 3) ** 2, [0], { lb: [-10], ub: [10], hybrid: true }).x; // [3]
 */
export function simulannealbnd(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: SimulannealbndOptions = {}
): SearchResult {
  const fn = 'simulannealbnd';
  assertOptCallable(fn, fun, 'fun');
  assertKnownOptions(fn, opts, ALLOWED);
  const start = assertOptFiniteVector(fn, x0, 'x0');
  const n = start.length;
  if (n === 0) throw new RangeError(`${fn}: x0 must have at least one coordinate`);
  const region = new SearchRegion(fn, n, { lb: opts.lb, ub: opts.ub });
  const box = region.box();
  const t0 =
    typeof opts.initialTemperature === 'object'
      ? assertOptFiniteVector(fn, opts.initialTemperature, 'initialTemperature')
      : new Array<number>(n).fill(opts.initialTemperature ?? 100);
  if (t0.length !== n || !t0.every((t) => t > 0)) {
    throw new RangeError(`${fn}: initialTemperature must hold ${n} positive numbers`);
  }
  const schedule = opts.temperatureFcn ?? 'exp';
  const annealing = opts.annealingFcn ?? 'fast';
  if (typeof schedule !== 'function' && !['exp', 'fast', 'boltz'].includes(schedule)) {
    throw new TypeError(`${fn}: unknown temperatureFcn "${String(schedule)}"`);
  }
  if (typeof annealing !== 'function' && !['fast', 'boltz'].includes(annealing)) {
    throw new TypeError(`${fn}: unknown annealingFcn "${String(annealing)}"`);
  }
  if (opts.acceptanceFcn !== undefined) assertOptCallable(fn, opts.acceptanceFcn, 'acceptanceFcn');
  const interval = readNumber(fn, 'reannealInterval', opts.reannealInterval, 100, { min: 1 });
  const maxIter = readNumber(fn, 'maxIterations', opts.maxIterations, Infinity, { min: 0 });
  const maxFev = readNumber(fn, 'maxFunctionEvaluations', opts.maxFunctionEvaluations, 3000 * n, {
    min: 1,
  });
  const stall = readNumber(fn, 'maxStallIterations', opts.maxStallIterations, 500 * n, {
    min: 1,
    integer: true,
  });
  const tol = readNumber(fn, 'functionTolerance', opts.functionTolerance, 1e-6, { min: 0 });
  const limit = readNumber(fn, 'objectiveLimit', opts.objectiveLimit, -Infinity);
  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, fun);

  let x = region.repair(start);
  let f = objective.at(x);
  let bestX = x.slice();
  let bestFun = f;
  let temperature = t0.slice();
  let k = new Array<number>(n).fill(1);
  let accepted = 0;
  let iteration = 0;
  const history: number[] = [f];
  const state = (): AnnealingState => ({
    x: x.slice(),
    fun: f,
    bestX: bestX.slice(),
    bestFun,
    temperature: temperature.slice(),
    initialTemperature: t0.slice(),
    k: k.slice(),
    iteration,
  });
  const vector = (v: number[], name: string): number[] => {
    if (!Array.isArray(v) || v.length !== n || !v.every(Number.isFinite)) {
      throw new RangeError(`${fn}: ${name} must return ${n} finite numbers`);
    }
    return v;
  };
  const cool = (): number[] => {
    if (typeof schedule === 'function') return vector(schedule(state()), 'temperatureFcn');
    if (schedule === 'exp') return t0.map((t, i) => t * 0.95 ** k[i]);
    if (schedule === 'fast') return t0.map((t, i) => t / k[i]);
    return t0.map((t, i) => t / Math.log(Math.max(k[i], Math.E)));
  };
  let exitflag = 0;
  let message = 'Maximum number of iterations exceeded';
  while (iteration < maxIter) {
    if (objective.nfev >= maxFev) {
      message = 'Maximum number of function evaluations exceeded';
      break;
    }
    iteration++;
    let y: number[];
    if (typeof annealing === 'function')
      y = vector(annealing(state(), rng.uniform), 'annealingFcn');
    else {
      const d = x.map(() => rng.normal());
      const size = Math.hypot(...d) || 1;
      y = x.map(
        (v, i) =>
          v + ((annealing === 'fast' ? temperature[i] : Math.sqrt(temperature[i])) * d[i]) / size
      );
    }
    // A coordinate outside its bound falls between the bound and the current point.
    y = y.map((v, i) => {
      const [lo, hi] = box[i];
      if (v >= lo && v <= hi) return v;
      const a = rng.uniform();
      return Math.min(hi, Math.max(lo, a * (v < lo ? lo : hi) + (1 - a) * x[i]));
    });
    const fy = objective.at(y);
    const delta = fy - f;
    const T = Math.max(...temperature);
    const take =
      delta < 0 ||
      (opts.acceptanceFcn
        ? opts.acceptanceFcn(delta, T, rng.uniform)
        : rng.uniform() < 1 / (1 + Math.exp(delta / Math.max(T, Number.MIN_VALUE))));
    if (take) {
      x = y;
      f = fy;
      accepted++;
      if (f < bestFun) {
        bestFun = f;
        bestX = x.slice();
      }
    }
    if (accepted > 0 && take && accepted % interval === 0) {
      // Sensitivity at the current point, scaled with the width of the variable.
      const s = x.map((v, i) => {
        const h = 1e-6 * Math.max(1, Math.abs(v));
        const step = v + h <= box[i][1] ? h : -h;
        const width = box[i][1] - box[i][0];
        const slope =
          Math.abs(objective.at(x.map((c, j) => (j === i ? c + step : c))) - f) / Math.abs(step);
        return slope * (Number.isFinite(width) ? width : 1);
      });
      const top = Math.max(...s);
      if (top > 0 && Number.isFinite(top)) {
        k = k.map((_, i) =>
          Math.max(
            1,
            Math.abs(
              Math.log(
                (t0[i] / Math.max(temperature[i], Number.MIN_VALUE)) *
                  (top / Math.max(s[i], 1e-12 * top))
              )
            )
          )
        );
      }
    } else k = k.map((v) => v + 1);
    temperature = cool();
    history.push(bestFun);
    if (bestFun <= limit) {
      exitflag = 5;
      message = 'Best objective value is below objectiveLimit';
      break;
    }
    const old = history[history.length - 1 - stall];
    if (old !== undefined && old - bestFun <= tol) {
      exitflag = 1;
      message = 'Change in the best value is less than functionTolerance';
      break;
    }
  }
  if (opts.hybrid && Number.isFinite(bestFun)) {
    const r = region.polish(objective, bestX, bestFun);
    bestX = r.x;
    bestFun = r.fun;
  }
  return Object.assign(
    new OptimizeResult({
      x: bestX,
      fun: bestFun,
      success: exitflag > 0,
      status: exitflag > 0 ? 0 : 1,
      message,
      nit: iteration,
      nfev: objective.nfev,
      method: fn,
    }),
    { exitflag }
  );
}
