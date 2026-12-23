/**
 * Particle swarm optimization with adaptive neighbourhoods, as MATLAB `particleswarm`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import type { ProgramBounds } from '../mathprog/program-inputs.js';
import { SearchObjective, SearchRandom, SearchRegion, readNumber } from './search-support.js';

/** Options of {@link particleswarm}. */
export interface ParticleswarmOptions {
  /** Lower bounds (default none). */
  lb?: ProgramBounds;
  /** Upper bounds (default none). */
  ub?: ProgramBounds;
  /** Particles (default `min(100, 10 · nvars)`). */
  swarmSize?: number;
  /** Range of the adaptive inertia (default `[0.1, 1.1]`). */
  inertiaRange?: readonly [number, number];
  /** Weight of a particle's own best point (default 1.49). */
  selfAdjustmentWeight?: number;
  /** Weight of the neighbourhood's best point (default 1.49). */
  socialAdjustmentWeight?: number;
  /** Smallest neighbourhood as a share of the swarm (default 0.25). */
  minNeighborsFraction?: number;
  /** Width of the first swarm for a variable without bounds (default 2000). */
  initialSwarmSpan?: number;
  /** First positions of some particles. */
  initialPoints?: readonly (readonly number[])[];
  /** Iteration limit (default `200 · nvars`). */
  maxIterations?: number;
  /** Iterations over which progress is measured (default 20). */
  maxStallIterations?: number;
  /** Relative progress that ends the search (default 1e-6). */
  functionTolerance?: number;
  /** Stop when the objective is at most this value. */
  objectiveLimit?: number;
  /** Finish with `fmincon` from the best point (default `false`). */
  hybrid?: boolean;
  /** Called after each iteration; return `true` to stop. */
  callback?: (x: number[], fun: number, iteration: number) => boolean | void;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set([
  'lb',
  'ub',
  'swarmSize',
  'inertiaRange',
  'selfAdjustmentWeight',
  'socialAdjustmentWeight',
  'minNeighborsFraction',
  'initialSwarmSpan',
  'initialPoints',
  'maxIterations',
  'maxStallIterations',
  'functionTolerance',
  'objectiveLimit',
  'hybrid',
  'callback',
  'seed',
]);

/** An {@link OptimizeResult} with the MATLAB exit flag. */
export interface SearchResult extends OptimizeResult {
  /** 1 or larger: a tolerance ended the search; 0: a limit; negative: stopped or infeasible. */
  exitflag: number;
}

/**
 * Minimize a function with a particle swarm, as MATLAB `particleswarm(fun, nvars, lb, ub)`.
 *
 * @param fun - Objective.
 * @param nvars - Number of variables.
 * @param opts - Bounds, weights and limits.
 * @returns Best point.
 * @throws {TypeError} For an unknown option.
 * @example
 * particleswarm((x) => x[0] * Math.exp(-(x[0] ** 2) - x[1] ** 2), 2,
 *   { lb: [-10, -10], ub: [10, 10], hybrid: true }).x; // [-0.7071, 0]
 */
export function particleswarm(
  fun: (x: number[]) => number,
  nvars: number,
  opts: ParticleswarmOptions = {}
): SearchResult {
  const fn = 'particleswarm';
  assertOptCallable(fn, fun, 'fun');
  if (!Number.isInteger(nvars) || nvars < 1) {
    throw new RangeError(`${fn}: nvars must be a positive integer`);
  }
  assertKnownOptions(fn, opts, ALLOWED);
  const size = readNumber(fn, 'swarmSize', opts.swarmSize, Math.min(100, 10 * nvars), {
    min: 2,
    integer: true,
  });
  const [wMin, wMax] = opts.inertiaRange ?? [0.1, 1.1];
  readNumber(fn, 'inertiaRange', wMin, 0);
  if (!(readNumber(fn, 'inertiaRange', wMax, 0) >= wMin)) {
    throw new RangeError(`${fn}: inertiaRange must be [min, max]`);
  }
  const own = readNumber(fn, 'selfAdjustmentWeight', opts.selfAdjustmentWeight, 1.49);
  const social = readNumber(fn, 'socialAdjustmentWeight', opts.socialAdjustmentWeight, 1.49);
  const share = readNumber(fn, 'minNeighborsFraction', opts.minNeighborsFraction, 0.25, {
    min: 0,
    max: 1,
  });
  const span = readNumber(fn, 'initialSwarmSpan', opts.initialSwarmSpan, 2000, {
    min: 0,
    open: true,
  });
  const maxIter = readNumber(fn, 'maxIterations', opts.maxIterations, 200 * nvars, { min: 0 });
  const stall = readNumber(fn, 'maxStallIterations', opts.maxStallIterations, 20, {
    min: 1,
    integer: true,
  });
  const tol = readNumber(fn, 'functionTolerance', opts.functionTolerance, 1e-6, { min: 0 });
  const limit = readNumber(fn, 'objectiveLimit', opts.objectiveLimit, -Infinity);
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');
  const region = new SearchRegion(fn, nvars, { lb: opts.lb, ub: opts.ub });
  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, fun);
  const box = region.box();
  const start = box.map(([lo, hi]): [number, number] => {
    if (lo !== -Infinity && hi !== Infinity) return [lo, hi];
    if (lo !== -Infinity) return [lo, lo + span];
    if (hi !== Infinity) return [hi - span, hi];
    return [-span / 2, span / 2];
  });
  const given = opts.initialPoints ?? [];
  const x = Array.from({ length: size }, (_, i) =>
    i < given.length ? region.repair(given[i]) : rng.point(start)
  );
  const v = x.map(() =>
    start.map(([lo, hi], j) => {
      const r = Math.min(hi - lo, box[j][1] - box[j][0]);
      return r * (2 * rng.uniform() - 1);
    })
  );
  const own1 = x.map((p) => p.slice());
  const value = x.map((p) => objective.at(p));
  let best = value.indexOf(Math.min(...value));
  const smallest = Math.min(size, Math.max(2, Math.floor(size * share)));
  let neighbors = smallest;
  let inertia = wMax;
  let counter = 0;
  const history = [value[best]];
  let nit = 0;
  let exitflag = 0;
  let message = 'Maximum number of iterations exceeded';
  while (nit < maxIter) {
    nit++;
    const before = value[best];
    for (let i = 0; i < size; i++) {
      let g = i;
      for (const k of rng.permutation(size).slice(0, neighbors)) if (value[k] < value[g]) g = k;
      for (let j = 0; j < nvars; j++) {
        v[i][j] =
          inertia * v[i][j] +
          own * rng.uniform() * (own1[i][j] - x[i][j]) +
          social * rng.uniform() * (own1[g][j] - x[i][j]);
        x[i][j] += v[i][j];
        const [lo, hi] = box[j];
        if (x[i][j] < lo || x[i][j] > hi) {
          x[i][j] = Math.min(hi, Math.max(lo, x[i][j]));
          v[i][j] = 0;
        }
      }
      const f = objective.at(x[i]);
      if (f < value[i]) {
        value[i] = f;
        own1[i] = x[i].slice();
        if (f < value[best]) best = i;
      }
    }
    if (value[best] < before) {
      counter = Math.max(0, counter - 1);
      neighbors = smallest;
      if (counter < 2) inertia *= 2;
      else if (counter > 5) inertia /= 2;
      inertia = Math.min(wMax, Math.max(wMin, inertia));
    } else {
      counter++;
      neighbors = Math.min(size, neighbors + smallest);
      // MATLAB lowers the inertia only after an improvement. A stalled swarm then keeps its
      // speed and stops early; it contracts here instead.
      if (counter > 5) inertia = Math.max(wMin, inertia / 2);
    }
    history.push(value[best]);
    if (opts.callback?.(own1[best].slice(), value[best], nit) === true) {
      exitflag = -1;
      message = 'Stopped by the callback';
      break;
    }
    if (value[best] <= limit) {
      exitflag = -3;
      message = 'Best objective value is below objectiveLimit';
      break;
    }
    const old = history[history.length - 1 - stall];
    if (old !== undefined && old - value[best] <= tol * Math.max(1, Math.abs(value[best]))) {
      exitflag = 1;
      message = 'Relative change in the best value is less than functionTolerance';
      break;
    }
  }
  let point = own1[best];
  let result = value[best];
  if (opts.hybrid && Number.isFinite(result)) {
    const r = region.polish(objective, point, result);
    point = r.x;
    result = r.fun;
  }
  return Object.assign(
    new OptimizeResult({
      x: point,
      fun: result,
      success: exitflag === 1 || exitflag === -3,
      status: exitflag === 1 ? 0 : exitflag === 0 ? 1 : exitflag,
      message,
      nit,
      nfev: objective.nfev,
      method: fn,
    }),
    { exitflag }
  );
}
