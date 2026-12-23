/**
 * Basin hopping (Wales and Doye 1997), as `scipy.optimize.basinhopping`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import {
  assertKnownOptions,
  assertOptCallable,
  assertOptFiniteVector,
} from '../optimize/validation.js';
import {
  SearchObjective,
  SearchRandom,
  localSearch,
  readNumber,
  type LocalSearchOptions,
} from './search-support.js';

/** The states that an accept test of {@link basinhopping} compares. */
export interface BasinStep {
  /** Value of the trial minimum. */
  fNew: number;
  /** Trial minimum. */
  xNew: number[];
  /** Value of the current minimum. */
  fOld: number;
  /** Current minimum. */
  xOld: number[];
}

/** Options of {@link basinhopping}. */
export interface BasinhoppingOptions {
  /** Number of hops (default 100). */
  niter?: number;
  /** Temperature of the Metropolis test (default 1); 0 accepts only improvements. */
  T?: number;
  /** Largest displacement per coordinate (default 0.5). */
  stepsize?: number;
  /** Settings of the local minimizer. */
  minimizerOptions?: LocalSearchOptions;
  /** Custom step: returns a new point from the current one. Turns off step adaptation. */
  takeStep?: (x: number[], stepsize: number) => number[];
  /**
   * Extra test of each hop: `false` rejects it, `'force accept'` accepts it whatever the
   * Metropolis test says.
   */
  acceptTest?: (step: BasinStep) => boolean | 'force accept';
  /** Called with each local minimum; return `true` to stop. */
  callback?: (x: number[], fun: number, accepted: boolean) => boolean | void;
  /** Hops between adaptations of the step size (default 50). */
  interval?: number;
  /** Stop after this many hops without a better minimum (default: never). */
  niterSuccess?: number;
  /** Acceptance rate that the adaptation aims at (default 0.5). */
  targetAcceptRate?: number;
  /** Factor of one step-size adaptation (default 0.9). */
  stepwiseFactor?: number;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set([
  'niter',
  'T',
  'stepsize',
  'minimizerOptions',
  'takeStep',
  'acceptTest',
  'callback',
  'interval',
  'niterSuccess',
  'targetAcceptRate',
  'stepwiseFactor',
  'seed',
]);

/**
 * Global minimization by basin hopping: random displacement, local minimization, and a
 * Metropolis test on the minima.
 *
 * @param f - Objective.
 * @param x0 - Start point.
 * @param opts - Step, temperature, local minimizer and tests.
 * @returns The lowest minimum. `success` tells whether its local search converged.
 * @throws {TypeError} For an unknown option.
 * @example
 * basinhopping((x) => Math.cos(14.5 * x[0] - 0.3) + (x[0] + 0.2) * x[0], [1], { niter: 200 }).x;
 * // [-0.1951…]
 */
export function basinhopping(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: BasinhoppingOptions = {}
): OptimizeResult {
  const fn = 'basinhopping';
  assertOptCallable(fn, f, 'f');
  const start = assertOptFiniteVector(fn, x0, 'x0');
  assertKnownOptions(fn, opts, ALLOWED);
  const niter = readNumber(fn, 'niter', opts.niter, 100, { min: 0, integer: true });
  const T = readNumber(fn, 'T', opts.T, 1, { min: 0 });
  let stepsize = readNumber(fn, 'stepsize', opts.stepsize, 0.5, { min: 0, open: true });
  const interval = readNumber(fn, 'interval', opts.interval, 50, { min: 1, integer: true });
  const patience = readNumber(fn, 'niterSuccess', opts.niterSuccess, Infinity, {
    min: 1,
    integer: true,
  });
  const target = readNumber(fn, 'targetAcceptRate', opts.targetAcceptRate, 0.5, {
    min: 0,
    max: 1,
    open: true,
  });
  const factor = readNumber(fn, 'stepwiseFactor', opts.stepwiseFactor, 0.9, {
    min: 0,
    max: 1,
    open: true,
  });
  for (const key of ['takeStep', 'acceptTest', 'callback'] as const) {
    if (opts[key] !== undefined) assertOptCallable(fn, opts[key], key);
  }
  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, f);
  const local = opts.minimizerOptions ?? {};

  let current = localSearch(objective, start, local);
  let best = current;
  let failures = current.success ? 0 : 1;
  opts.callback?.(current.x.slice(), current.fun, true);
  let accepted = 0;
  let tried = 0;
  let stale = 0;
  let nit = 0;
  let message = 'requested number of basinhopping iterations completed successfully';
  while (nit < niter) {
    nit++;
    if (!opts.takeStep && tried > 0 && tried % interval === 0) {
      // As in SciPy: the rate counts all hops so far.
      stepsize = accepted / tried > target ? stepsize / factor : stepsize * factor;
    }
    const from = opts.takeStep
      ? assertOptFiniteVector(fn, opts.takeStep(current.x.slice(), stepsize), 'takeStep(x)')
      : current.x.map((v) => v + stepsize * (2 * rng.uniform() - 1));
    const trial = localSearch(objective, from, local);
    if (!trial.success) failures++;
    tried++;
    const beta = T === 0 ? Infinity : 1 / T;
    const rise = trial.fun - current.fun;
    // A trial that failed cannot replace a minimum that converged unless it is lower.
    let accept =
      (trial.success || !current.success || rise < 0) &&
      (rise <= 0 || Math.exp(-rise * beta) >= rng.uniform());
    if (opts.acceptTest) {
      const verdict = opts.acceptTest({
        fNew: trial.fun,
        xNew: trial.x.slice(),
        fOld: current.fun,
        xOld: current.x.slice(),
      });
      if (verdict === 'force accept') accept = true;
      else if (verdict === false) accept = false;
      else if (verdict !== true) {
        throw new TypeError(`${fn}: acceptTest must return true, false or 'force accept'`);
      }
    }
    if (accept) {
      accepted++;
      current = trial;
      if (trial.fun < best.fun || (!best.success && trial.success && trial.fun <= best.fun)) {
        stale = -1;
        best = trial;
      }
    }
    stale++;
    if (opts.callback?.(trial.x.slice(), trial.fun, accept) === true) {
      message = 'callback function requested stop early by returning true';
      break;
    }
    if (stale >= patience) {
      message = 'success condition satisfied';
      break;
    }
  }
  return new OptimizeResult({
    x: best.x,
    fun: best.fun,
    success: best.success,
    status: best.success ? 0 : 1,
    message: failures > 0 ? `${message} (${failures} local minimization failures)` : message,
    nit,
    nfev: objective.nfev,
    method: fn,
  });
}
