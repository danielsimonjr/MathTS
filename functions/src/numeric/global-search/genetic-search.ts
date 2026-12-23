/**
 * Genetic algorithm for one objective, with the problem form of MATLAB `ga`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import {
  crossover,
  mutate,
  operatorRanges,
  randomPopulation,
  type GeneticOperatorOptions,
} from './genetic-operators.js';
import {
  CONSTRAINT_KEYS,
  SearchObjective,
  SearchRandom,
  SearchRegion,
  readNumber,
  type SearchConstraintFields,
} from './search-support.js';

/** Options of {@link ga}. */
export interface GaOptions extends SearchConstraintFields, GeneticOperatorOptions {
  /** Members (default 50, or 200 for more than 5 variables). */
  populationSize?: number;
  /** Generation limit (default `100 · nvars`). */
  maxGenerations?: number;
  /** Generations without progress that end the search (default 50). */
  maxStallGenerations?: number;
  /** Relative change of the best value that counts as progress (default 1e-6). */
  functionTolerance?: number;
  /** Members that survive unchanged (default 5 percent). */
  eliteCount?: number;
  /** Share of the other children made by crossover; the rest only mutate (default 0.8). */
  crossoverFraction?: number;
  /** Members of the first population. */
  initialPopulation?: readonly (readonly number[])[];
  /** Finish with `fmincon` from the best member; integer variables stay fixed (default `false`). */
  hybrid?: boolean;
  /** Called after each generation; return `true` to stop. */
  callback?: (x: number[], fun: number, generation: number) => boolean | void;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

/** Result of {@link ga}. */
export interface GaResult extends OptimizeResult {
  /**
   * MATLAB exit flag: 1 no more progress, 0 generation limit, -1 stopped by the callback,
   * -2 no feasible point found.
   */
  exitflag: number;
  /** Last population. */
  population: number[][];
  /** Objective values of `population` (`Infinity` for an infeasible member). */
  scores: number[];
}

/** Option keys of the genetic operators. */
export const OPERATOR_KEYS = [
  'crossover',
  'crossoverIndex',
  'mutationIndex',
  'mutationRate',
] as const;

const ALLOWED = new Set<string>([
  ...CONSTRAINT_KEYS,
  ...OPERATOR_KEYS,
  'populationSize',
  'maxGenerations',
  'maxStallGenerations',
  'functionTolerance',
  'eliteCount',
  'crossoverFraction',
  'initialPopulation',
  'hybrid',
  'callback',
  'seed',
]);

/** Check the operator settings. */
export function checkOperators(fn: string, opts: GeneticOperatorOptions): void {
  const kinds = ['sbx', 'scattered', 'intermediate', 'heuristic'];
  if (opts.crossover !== undefined && !kinds.includes(opts.crossover)) {
    throw new TypeError(`${fn}: unknown crossover "${String(opts.crossover)}"`);
  }
  readNumber(fn, 'crossoverIndex', opts.crossoverIndex, 15, { min: 0 });
  readNumber(fn, 'mutationIndex', opts.mutationIndex, 20, { min: 0 });
  readNumber(fn, 'mutationRate', opts.mutationRate, 0, { min: 0, max: 1 });
}

/**
 * Minimize a function with a genetic algorithm, as MATLAB `ga(fun, nvars, ...)`.
 *
 * Every member meets the bounds, the linear constraints and integrality (as far as rounding
 * allows) by projection. Nonlinear constraints use the rule of Deb (2000): a feasible member
 * wins against an infeasible one, and a smaller violation wins among infeasible ones.
 *
 * Differences from MATLAB: the constraints are named fields, and `intcon` holds zero-based
 * indices.
 *
 * @param fun - Objective.
 * @param nvars - Number of variables.
 * @param opts - Constraints and settings.
 * @returns Best member with the last population.
 * @throws {TypeError} For an unknown option.
 * @example
 * ga((x) => x[0] ** 2 + (x[1] - 2) ** 2, 2, { lb: [-5, -5], ub: [5, 5], intcon: [0, 1] }).x;
 * // [0, 2]
 */
export function ga(fun: (x: number[]) => number, nvars: number, opts: GaOptions = {}): GaResult {
  const fn = 'ga';
  assertOptCallable(fn, fun, 'fun');
  if (!Number.isInteger(nvars) || nvars < 1) {
    throw new RangeError(`${fn}: nvars must be a positive integer`);
  }
  assertKnownOptions(fn, opts, ALLOWED);
  checkOperators(fn, opts);
  const size = readNumber(fn, 'populationSize', opts.populationSize, nvars > 5 ? 200 : 50, {
    min: 4,
    integer: true,
  });
  const maxGen = readNumber(fn, 'maxGenerations', opts.maxGenerations, 100 * nvars, {
    min: 0,
    integer: true,
  });
  const stallLimit = readNumber(fn, 'maxStallGenerations', opts.maxStallGenerations, 50, {
    min: 1,
    integer: true,
  });
  const tol = readNumber(fn, 'functionTolerance', opts.functionTolerance, 1e-6, { min: 0 });
  const elite = readNumber(fn, 'eliteCount', opts.eliteCount, Math.ceil(0.05 * size), {
    min: 0,
    max: size - 1,
    integer: true,
  });
  const fraction = readNumber(fn, 'crossoverFraction', opts.crossoverFraction, 0.8, {
    min: 0,
    max: 1,
  });
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');
  const region = new SearchRegion(fn, nvars, opts);
  const objective = new SearchObjective(fn, fun);
  const rng = new SearchRandom(opts.seed);

  interface Member {
    x: number[];
    f: number;
    v: number;
  }
  const evaluate = (x: number[]): Member => {
    const v = region.violation(x);
    return { x, v, f: v > 0 ? Infinity : objective.at(x) };
  };
  const order = (a: Member, b: Member): number =>
    a.v === b.v ? (a.f === b.f ? 0 : a.f - b.f) : a.v - b.v;
  let members = randomPopulation(region, rng, size, opts.initialPopulation ?? [])
    .map(evaluate)
    .sort(order);
  const history = [members[0].f];
  let gen = 0;
  let exitflag = 0;
  const parent = (): Member =>
    members[Math.min(rng.integer(size), rng.integer(size), rng.integer(size))];
  while (gen < maxGen) {
    gen++;
    const range = operatorRanges(
      region,
      members.map((m) => m.x)
    );
    const next = members.slice(0, elite);
    while (next.length < size) {
      const p = parent();
      if (rng.uniform() < fraction) {
        const q = parent();
        const children =
          order(p, q) <= 0
            ? crossover(p.x, q.x, range, rng, opts)
            : crossover(q.x, p.x, range, rng, opts);
        for (const c of children) {
          if (next.length < size) {
            next.push(evaluate(region.repair(mutate(c, range, rng, opts, false))));
          }
        }
      } else next.push(evaluate(region.repair(mutate(p.x, range, rng, opts, true))));
    }
    members = next.sort(order);
    history.push(members[0].f);
    if (opts.callback?.(members[0].x.slice(), members[0].f, gen) === true) {
      exitflag = -1;
      break;
    }
    const old = history[history.length - 1 - stallLimit];
    if (old !== undefined && members[0].v === 0) {
      if (old - members[0].f <= tol * Math.max(1, Math.abs(members[0].f))) {
        exitflag = 1;
        break;
      }
    }
  }
  let { x, f: value, v: violation } = members[0];
  if (opts.hybrid && Number.isFinite(value)) {
    const r = region.polish(objective, x, value);
    ({ x } = r);
    value = r.fun;
    violation = region.violation(x);
  }
  if (violation > 0) exitflag = -2;
  const message = {
    1: 'Average change in the best value over maxStallGenerations is less than functionTolerance',
    0: 'Maximum number of generations exceeded',
    [-1]: 'Stopped by the callback',
    [-2]: 'No feasible point found',
  }[exitflag];
  return Object.assign(
    new OptimizeResult({
      x,
      fun: violation > 0 ? NaN : value,
      success: exitflag === 1,
      status: exitflag === 1 ? 0 : exitflag === 0 ? 1 : exitflag,
      message,
      nit: gen,
      nfev: objective.nfev,
      maxcv: violation,
      method: fn,
    }),
    { exitflag, population: members.map((m) => m.x), scores: members.map((m) => m.f) }
  );
}
