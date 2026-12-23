/**
 * Dual annealing: generalized simulated annealing (Tsallis and Stariolo 1996, Xiang et al.
 * 1997) with a local search phase, as `scipy.optimize.dual_annealing`.
 *
 * @packageDocumentation
 */

import { _lgamma as logGamma } from '@danielsimonjr/mathts-core/special';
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
  readBox,
  readNumber,
  type LocalSearchOptions,
  type SearchBounds,
} from './search-support.js';

/** Options of {@link dualAnnealing}. */
export interface DualAnnealingOptions {
  /** Annealing iterations (default 1000). */
  maxiter?: number;
  /** Settings of the local search (its bounds are the search box). */
  minimizerOptions?: Omit<LocalSearchOptions, 'bounds'>;
  /** Initial temperature in (0.01, 5e4] (default 5230). */
  initialTemp?: number;
  /** Ratio of temperature to initial temperature that starts a new cycle, in (0, 1) (default 2e-5). */
  restartTempRatio?: number;
  /** Tail weight of the visiting distribution, in (1, 3] (default 2.62). */
  visit?: number;
  /** Acceptance parameter in (-1e4, -5] (default -5). */
  accept?: number;
  /** Soft limit on objective calls (default 1e7). */
  maxfun?: number;
  /** Skip the local search phase (default false): classical generalized annealing. */
  noLocalSearch?: boolean;
  /** Called at each new minimum with its context (0 annealing, 1 local search, 2 annealing cycle); return `true` to stop. */
  callback?: (x: number[], fun: number, context: 0 | 1 | 2) => boolean | void;
  /** Start point (default random). */
  x0?: readonly number[];
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set([
  'maxiter',
  'minimizerOptions',
  'initialTemp',
  'restartTempRatio',
  'visit',
  'accept',
  'maxfun',
  'noLocalSearch',
  'callback',
  'x0',
  'seed',
]);

const TAIL_LIMIT = 1e8;
const MIN_VISIT_BOUND = 1e-10;

/** Sampler of the distorted Cauchy-Lorentz visiting distribution. */
class VisitingDistribution {
  private readonly factor2: number;
  private readonly factor3: number;
  private readonly factor5: number;
  private readonly factor6: number;
  private readonly d1: number;

  constructor(
    private readonly q: number,
    private readonly rng: SearchRandom
  ) {
    this.factor2 = Math.exp((4 - q) * Math.log(q - 1));
    this.factor3 = Math.exp(((2 - q) * Math.log(2)) / (q - 1));
    this.factor5 = 1 / (q - 1) - 0.5;
    this.d1 = 2 - this.factor5;
    this.factor6 =
      (Math.PI * (1 - this.factor5)) /
      Math.sin(Math.PI * (1 - this.factor5)) /
      Math.exp(logGamma(this.d1));
  }

  /** One displacement at the given temperature. */
  sample(temperature: number): number {
    const { q } = this;
    const x = this.rng.normal();
    const y = this.rng.normal();
    const factor1 = Math.exp(Math.log(temperature) / (q - 1));
    const factor4 = (Math.sqrt(Math.PI) * factor1 * this.factor2) / (this.factor3 * (3 - q));
    const scale = Math.exp((-(q - 1) * Math.log(this.factor6 / factor4)) / (3 - q));
    const den = Math.exp(((q - 1) * Math.log(Math.abs(y))) / (3 - q));
    let step = (x * scale) / den;
    if (step > TAIL_LIMIT) step = TAIL_LIMIT * this.rng.uniform();
    else if (step < -TAIL_LIMIT) step = -TAIL_LIMIT * this.rng.uniform();
    return step;
  }
}

/**
 * Global minimization in a box by dual annealing.
 *
 * @param f - Objective.
 * @param bounds - Finite search box.
 * @param opts - Annealing schedule, local search and limits.
 * @returns Best point found.
 * @throws {RangeError} For an invalid box or parameter.
 * @example
 * const rastrigin = (x) => x.reduce((s, v) => s + v * v - 10 * Math.cos(2 * Math.PI * v) + 10, 0);
 * dualAnnealing(rastrigin, [[-5.12, 5.12], [-5.12, 5.12]], { seed: 1 }).fun; // 0
 */
export function dualAnnealing(
  f: (x: number[]) => number,
  bounds: SearchBounds,
  opts: DualAnnealingOptions = {}
): OptimizeResult {
  const fn = 'dualAnnealing';
  assertOptCallable(fn, f, 'f');
  assertKnownOptions(fn, opts, ALLOWED);
  const box = readBox(fn, bounds);
  const n = box.length;
  if (box.some(([lo, hi]) => lo === hi)) {
    throw new RangeError(`${fn}: every lower bound must be below its upper bound`);
  }
  const maxiter = readNumber(fn, 'maxiter', opts.maxiter, 1000, { min: 1, integer: true });
  const t0 = readNumber(fn, 'initialTemp', opts.initialTemp, 5230, { min: 0.01, max: 5e4 });
  const ratio = readNumber(fn, 'restartTempRatio', opts.restartTempRatio, 2e-5, {
    min: 0,
    max: 1,
    open: true,
  });
  const visit = readNumber(fn, 'visit', opts.visit, 2.62, { min: 1, max: 3, open: true });
  const accept = readNumber(fn, 'accept', opts.accept, -5, { min: -1e4, max: -5 });
  const maxfun = readNumber(fn, 'maxfun', opts.maxfun, 1e7, { min: 1 });
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');
  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, f);
  const sampler = new VisitingDistribution(visit, rng);
  const width = box.map(([lo, hi]) => hi - lo);

  let x: number[] = [];
  let e = Infinity;
  /** Draw a start with a finite value. */
  const reset = (first?: readonly number[]): void => {
    x = first ? first.slice() : rng.point(box);
    for (let tries = 0; ; tries++) {
      e = objective.at(x);
      if (Number.isFinite(e)) return;
      if (tries >= 1000) {
        throw new RangeError(`${fn}: the objective is not finite at 1000 random points`);
      }
      x = rng.point(box);
    }
  };
  const given = opts.x0 === undefined ? undefined : assertOptFiniteVector(fn, opts.x0, 'x0');
  if (given && (given.length !== n || given.some((v, i) => v < box[i][0] || v > box[i][1]))) {
    throw new RangeError(`${fn}: x0 must have ${n} coordinates inside the bounds`);
  }
  reset(given);
  let best = x.slice();
  let bestF = e;
  let stop = false;
  const improve = (p: readonly number[], v: number, context: 0 | 1 | 2): void => {
    best = p.slice();
    bestF = v;
    if (opts.callback?.(best.slice(), v, context) === true) stop = true;
  };
  const local = (p: number[], v: number): { x: number[]; fun: number } => {
    const r = localSearch(objective, p, {
      maxIter: Math.min(1000, Math.max(100, 6 * n)),
      ...opts.minimizerOptions,
      bounds: box,
    });
    const inside = r.x.every((c, i) => c >= box[i][0] && c <= box[i][1]);
    return inside && Number.isFinite(r.fun) && r.fun < v ? r : { x: p, fun: v };
  };

  const t1 = Math.exp((visit - 1) * Math.log(2)) - 1;
  const temperatureEnd = t0 * ratio;
  let iteration = 0;
  let notImproved = 0;
  let notImprovedMax = 1000;
  let markov = x.slice();
  let markovF = e;
  while (!stop && iteration < maxiter && objective.nfev < maxfun) {
    for (let i = 0; i < maxiter && !stop; i++) {
      const s = i + 2;
      const temperature = (t0 * t1) / (Math.exp((visit - 1) * Math.log(s)) - 1);
      if (iteration >= maxiter) break;
      if (temperature < temperatureEnd) {
        reset();
        break;
      }
      // One Markov chain of 2 n steps: all coordinates move, then one at a time.
      const chainT = temperature / (i + 1);
      notImproved++;
      let improved = false;
      for (let j = 0; j < 2 * n && !stop; j++) {
        if (j === 0) improved = i === 0;
        const moves: [number, number][] =
          j < n
            ? x.map((_, k) => [k, sampler.sample(temperature)])
            : [[j - n, sampler.sample(temperature)]];
        const trial = x.slice();
        for (const [k, step] of moves) {
          // Wrap into the box.
          const [lo] = box[k];
          const a = trial[k] + step - lo;
          let v = (((a % width[k]) + width[k]) % width[k]) + lo;
          if (Math.abs(v - lo) < MIN_VISIT_BOUND) v += MIN_VISIT_BOUND;
          trial[k] = Math.min(box[k][1], v);
        }
        const v = objective.at(trial);
        if (v < e) {
          x = trial;
          e = v;
          if (v < bestF) {
            improve(trial, v, 0);
            improved = true;
            notImproved = 0;
          }
        } else {
          const base = 1 - ((1 - accept) * (v - e)) / chainT;
          const p = base <= 0 ? 0 : Math.exp(Math.log(base) / (1 - accept));
          if (rng.uniform() <= p) {
            x = trial;
            e = v;
            markov = x.slice();
          }
          if (notImproved >= notImprovedMax && (j === 0 || e < markovF)) {
            markovF = e;
            markov = x.slice();
          }
        }
        if (objective.nfev >= maxfun) break;
      }
      if (!opts.noLocalSearch && !stop && objective.nfev < maxfun) {
        if (improved) {
          const r = local(best, bestF);
          if (r.fun < bestF) {
            notImproved = 0;
            improve(r.x, r.fun, 1);
            x = r.x.slice();
            e = r.fun;
          }
        }
        if (notImproved >= notImprovedMax) {
          const r = local(markov, markovF);
          markov = r.x.slice();
          markovF = r.fun;
          notImproved = 0;
          notImprovedMax = n;
          if (r.fun < bestF) {
            improve(r.x, r.fun, 2);
            x = r.x.slice();
            e = r.fun;
          }
        }
      }
      iteration++;
      if (objective.nfev >= maxfun) break;
    }
  }
  const exhausted = objective.nfev >= maxfun && iteration < maxiter && !stop;
  return new OptimizeResult({
    x: best,
    fun: bestF,
    success: !exhausted,
    status: exhausted ? 1 : 0,
    message: stop
      ? 'callback function requested stop early by returning true'
      : exhausted
        ? 'Maximum number of function calls reached during annealing'
        : 'Maximum number of iteration reached',
    nit: iteration,
    nfev: objective.nfev,
    method: fn,
  });
}
