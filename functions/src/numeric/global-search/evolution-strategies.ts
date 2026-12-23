/**
 * Differential evolution (Storn and Price 1997) with the strategies and options of
 * `scipy.optimize.differential_evolution`.
 *
 * Without the new options the method is `rand/1/bin` with `F = 0.8`, `CR = 0.9` and
 * `15 · dim` members, and a seed gives the same result as in earlier releases.
 *
 * @packageDocumentation
 */

import { fmincon } from '../optimize/constrained-solvers.js';
import type { ConstraintInput } from '../optimize/constraint-objects.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import type { OptimizerBounds } from '../optimizers/inputs.js';
import {
  SearchConstraints,
  SearchObjective,
  SearchRandom,
  clipToBox,
  readBox,
  readNumber,
  type Box,
  type SearchBounds,
} from './search-support.js';

/** Options shared by the global optimizers. */
export interface GlobalOptimizeOptions {
  /** Seed for the deterministic RNG (default `0`). */
  seed?: number;
  /** Maximum number of generations / iterations (default 1000 for DE, 10000 for SA). */
  maxIter?: number;
  /** Differential-evolution population size (default `15 · dim`). */
  popSize?: number;
  /** Convergence tolerance (DE: population fitness spread; SA: final temperature). */
  tol?: number;
  /** Differential weight `F` (default 0.8). */
  F?: number;
  /** Crossover probability `CR` (default 0.9). */
  CR?: number;
}

/** Result of `differentialEvolution` and `simulatedAnnealing`. */
export interface GlobalOptimizeResult {
  /** Best point found. */
  x: number[];
  /** Objective value at `x`. */
  fx: number;
  /** Generations (DE) or iterations (SA) performed. */
  iterations: number;
  /** Number of objective evaluations. */
  evaluations: number;
  /** Whether the convergence test was met before the iteration budget ran out. */
  converged: boolean;
  /** Same as `fx`, the name that the other optimizers use. */
  fun: number;
  /** Same as `iterations`. */
  nit: number;
  /** Same as `evaluations`. */
  nfev: number;
  /** Same as `converged`. */
  success: boolean;
  /** Why the search ended. */
  message: string;
  /** Sum of the constraint violations at `x`; present with constraints. */
  maxcv?: number;
}

/** Build a result with both sets of field names. */
export function globalResult(
  x: number[],
  fun: number,
  nit: number,
  nfev: number,
  success: boolean,
  extra: { message: string; maxcv?: number }
): GlobalOptimizeResult {
  return {
    x,
    fx: fun,
    iterations: nit,
    evaluations: nfev,
    converged: success,
    fun,
    nit,
    nfev,
    success,
    ...extra,
  };
}

/** Name of a differential evolution strategy: mutation vector and crossover kind. */
export type EvolutionStrategy =
  `${'best1' | 'rand1' | 'randtobest1' | 'currenttobest1' | 'best2' | 'rand2'}${'bin' | 'exp'}`;

/** Options of {@link differentialEvolution}. */
export interface DifferentialEvolutionOptions extends GlobalOptimizeOptions {
  /** Strategy name (default `'rand1bin'`), or a function that returns the trial vector. */
  strategy?:
    | EvolutionStrategy
    | ((candidate: number, population: number[][], uniform: () => number) => number[]);
  /** Differential weight: one number, or `[min, max]` to draw a new one per generation. */
  mutation?: number | readonly [number, number];
  /** Crossover probability; same as `CR`. */
  recombination?: number;
  /** Finish with a local search from the best member (default `false`). */
  polish?: boolean;
  /** Constraints; feasible members win against infeasible ones (Lampinen 2002). */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /** Which variables are integers: one flag per variable, or one for all. */
  integrality?: boolean | readonly boolean[];
  /**
   * First population: `'random'` (default), `'latinhypercube'`, or the members themselves.
   */
  init?: 'random' | 'latinhypercube' | readonly (readonly number[])[];
  /** A point that replaces the first member of the first population. */
  x0?: readonly number[];
  /** Absolute tolerance added to the convergence test (default 0). */
  atol?: number;
  /** Use new members at once (`'immediate'`, default) or in the next generation (`'deferred'`). */
  updating?: 'immediate' | 'deferred';
  /** Called with the best member after each generation; return `true` to stop. */
  callback?: (x: number[], fun: number) => boolean | void;
}

const ALLOWED = new Set([
  'seed',
  'maxIter',
  'popSize',
  'tol',
  'F',
  'CR',
  'strategy',
  'mutation',
  'recombination',
  'polish',
  'constraints',
  'integrality',
  'init',
  'x0',
  'atol',
  'updating',
  'callback',
]);

/** Other members that each mutation needs. */
const MEMBERS: Record<string, number> = {
  best1: 2,
  rand1: 3,
  randtobest1: 3,
  currenttobest1: 2,
  best2: 4,
  rand2: 5,
};

/**
 * Minimize `f` over the box `bounds` with differential evolution.
 *
 * @param f - Objective; a non-finite value counts as `+Infinity`.
 * @param bounds - Finite search box.
 * @param opts - Strategy, constraints, integrality and limits.
 * @returns Best member, with the SciPy field names and the earlier ones.
 * @throws {TypeError} For an unknown option such as `workers`.
 * @example
 * differentialEvolution((x) => x[0] ** 2 + x[1] ** 2, [[-5, 5], [-5, 5]], { seed: 1 }).fx
 * // ~0
 */
export function differentialEvolution(
  f: (x: number[]) => number,
  bounds: OptimizerBounds | SearchBounds,
  opts: DifferentialEvolutionOptions = {}
): GlobalOptimizeResult {
  const fn = 'differentialEvolution';
  assertOptCallable(fn, f, 'f');
  assertKnownOptions(fn, opts, ALLOWED);
  const box = readBox(fn, bounds);
  for (const [lo, hi] of box) {
    if (!(lo < hi)) throw new RangeError(`invalid bound [${lo}, ${hi}]: lo must be < hi`);
  }
  const dim = box.length;
  const maxIter = readNumber(fn, 'maxIter', opts.maxIter, 1000, { min: 0 });
  const tol = readNumber(fn, 'tol', opts.tol, 1e-12, { min: 0 });
  const atol = readNumber(fn, 'atol', opts.atol, 0, { min: 0 });
  const CR = readNumber(fn, 'recombination', opts.recombination ?? opts.CR, 0.9, {
    min: 0,
    max: 1,
  });
  const weight = opts.mutation ?? opts.F ?? 0.8;
  const dither = typeof weight === 'number' ? ([weight, weight] as const) : weight;
  for (const w of dither) readNumber(fn, 'mutation', w, 0, { min: 0, max: 2 });
  if (dither.length !== 2 || dither[0] > dither[1]) {
    throw new RangeError(`${fn}: mutation must be a number or [min, max]`);
  }
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');
  const updating = opts.updating ?? 'immediate';
  if (updating !== 'immediate' && updating !== 'deferred') {
    throw new TypeError(`${fn}: updating must be 'immediate' or 'deferred'`);
  }
  const strategy = opts.strategy ?? 'rand1bin';
  const custom = typeof strategy === 'function' ? strategy : null;
  const mutant = typeof strategy === 'string' ? strategy.slice(0, -3) : '';
  const crossover = typeof strategy === 'string' ? strategy.slice(-3) : '';
  if (
    !custom &&
    (!Object.hasOwn(MEMBERS, mutant) || (crossover !== 'bin' && crossover !== 'exp'))
  ) {
    throw new TypeError(`${fn}: unknown strategy "${String(strategy)}"`);
  }
  const needed = custom ? 0 : MEMBERS[mutant];

  const flags = opts.integrality ?? false;
  const integer = typeof flags === 'boolean' ? box.map(() => flags) : flags.slice();
  if (integer.length !== dim) throw new RangeError(`${fn}: integrality must have ${dim} entries`);
  /** Search range; an integer variable gets an equal share of the range for each value. */
  const range: Box = box.map(([lo, hi], j) => {
    if (!integer[j]) return [lo, hi];
    const a = Math.ceil(lo);
    const b = Math.floor(hi);
    if (a > b) throw new RangeError(`${fn}: no integer in the bounds of variable ${j}`);
    return [a - 0.5, b + 0.5];
  });
  const decode = (u: readonly number[]): number[] =>
    u.map((v, j) =>
      integer[j]
        ? Math.min(Math.floor(box[j][1]), Math.max(Math.ceil(box[j][0]), Math.round(v))) + 0
        : v
    );

  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, (x) => {
    const v = f(x);
    return Number.isFinite(v) || typeof v !== 'number' ? v : Infinity;
  });
  const constraints = new SearchConstraints(
    opts.constraints,
    box.map(([lo, hi]) => 0.5 * (lo + hi))
  );
  /** Objective and violations; an infeasible member costs no objective call. */
  const evaluate = (u: readonly number[]): { fit: number; cv: number[] } => {
    const x = decode(u);
    const cv = constraints.violations(x);
    return cv.some((v) => v > 0) ? { fit: Infinity, cv } : { fit: objective.at(x), cv };
  };
  const total = (cv: readonly number[]): number => cv.reduce((s, v) => s + v, 0);

  let np = Math.max(needed + 1, 4, readNumber(fn, 'popSize', opts.popSize, 15 * dim, { min: 1 }));
  np = Math.floor(np);
  let pop: number[][];
  const init = opts.init ?? 'random';
  const member = (u: readonly number[], label: string): number[] => {
    if (!Array.isArray(u) || u.length !== dim || !u.every(Number.isFinite)) {
      throw new RangeError(`${fn}: ${label} must have ${dim} finite coordinates`);
    }
    return clipToBox(u, range);
  };
  if (init === 'random') pop = Array.from({ length: np }, () => rng.point(range));
  else if (init === 'latinhypercube') {
    const cells = range.map(() => rng.permutation(np));
    pop = Array.from({ length: np }, (_, i) =>
      range.map(([lo, hi], j) => lo + ((cells[j][i] + rng.uniform()) / np) * (hi - lo))
    );
  } else if (Array.isArray(init)) {
    pop = init.map((u: readonly number[], i) => member(u, `init[${i}]`));
    np = pop.length;
    if (np < Math.max(4, needed + 1)) {
      throw new RangeError(`${fn}: init must hold at least ${Math.max(4, needed + 1)} members`);
    }
  } else throw new TypeError(`${fn}: unknown init "${String(init)}"`);
  if (opts.x0 !== undefined) pop[0] = member(opts.x0, 'x0');

  let states = pop.map(evaluate);
  let best = 0;
  const wins = (a: { fit: number; cv: number[] }, b: { fit: number; cv: number[] }): boolean => {
    const va = total(a.cv);
    const vb = total(b.cv);
    if (va === 0 && vb === 0) return a.fit <= b.fit;
    if (va === 0) return true;
    return vb > 0 && a.cv.every((v, i) => v <= b.cv[i]);
  };
  const findBest = (): void => {
    best = 0;
    for (let i = 1; i < np; i++) {
      const a = states[i];
      const b = states[best];
      if (a.fit < b.fit || (a.fit === b.fit && total(a.cv) < total(b.cv))) best = i;
    }
  };
  findBest();

  const pick = (i: number): number[] => {
    const out: number[] = [];
    while (out.length < needed) {
      let r: number;
      do {
        r = rng.integer(np);
      } while (r === i || out.includes(r));
      out.push(r);
    }
    return out;
  };
  const breed = (i: number, F: number): number[] => {
    if (custom)
      return member(
        custom(
          i,
          pop.map((p) => p.slice()),
          rng.uniform
        ),
        'strategy()'
      );
    const r = pick(i);
    const p = (k: number, j: number): number => pop[r[k]][j];
    const gene = (j: number): number => {
      const b = pop[best][j];
      const x = pop[i][j];
      switch (mutant) {
        case 'best1':
          return b + F * (p(0, j) - p(1, j));
        case 'rand1':
          return p(0, j) + F * (p(1, j) - p(2, j));
        case 'randtobest1':
          return p(0, j) + F * (b - p(0, j)) + F * (p(1, j) - p(2, j));
        case 'currenttobest1':
          return x + F * (b - x + p(0, j) - p(1, j));
        case 'best2':
          return b + F * (p(0, j) + p(1, j) - p(2, j) - p(3, j));
        default:
          return p(0, j) + F * (p(1, j) + p(2, j) - p(3, j) - p(4, j));
      }
    };
    const jRand = rng.integer(dim);
    const trial = pop[i].slice();
    const set = (j: number): void => {
      trial[j] = Math.min(range[j][1], Math.max(range[j][0], gene(j)));
    };
    if (crossover === 'bin') {
      for (let j = 0; j < dim; j++) if (j === jRand || rng.uniform() < CR) set(j);
    } else {
      for (let k = 0; k < dim && (k === 0 || rng.uniform() < CR); k++) set((jRand + k) % dim);
    }
    return trial;
  };

  let nit = 0;
  let converged = false;
  let stopped = false;
  for (let gen = 0; gen < maxIter && !stopped; gen++) {
    const F =
      dither[0] === dither[1] ? dither[0] : dither[0] + rng.uniform() * (dither[1] - dither[0]);
    if (updating === 'immediate') {
      for (let i = 0; i < np; i++) {
        const trial = breed(i, F);
        const state = evaluate(trial);
        if (wins(state, states[i])) {
          pop[i] = trial;
          states[i] = state;
          if (state.fit < states[best].fit) best = i;
        }
      }
    } else {
      const trials = pop.map((_, i) => breed(i, F));
      const next = trials.map(evaluate);
      const keep = next.map((s, i) => wins(s, states[i]));
      pop = pop.map((u, i) => (keep[i] ? trials[i] : u));
      states = states.map((s, i) => (keep[i] ? next[i] : s));
    }
    findBest();
    nit = gen + 1;
    if (opts.callback?.(decode(pop[best]), states[best].fit) === true) stopped = true;
    let fMin = Infinity;
    let fMax = -Infinity;
    for (const s of states) {
      fMin = Math.min(fMin, s.fit);
      fMax = Math.max(fMax, s.fit);
    }
    if (fMax - fMin <= atol + tol * (1 + Math.abs(fMin))) {
      converged = true;
      break;
    }
  }

  let x = decode(pop[best]);
  let fun = states[best].fit;
  const free = x.flatMap((_, j) => (integer[j] ? [] : [j]));
  if (opts.polish && free.length > 0 && Number.isFinite(fun)) {
    const full = (v: readonly number[]): number[] => {
      const y = x.slice();
      free.forEach((j, k) => (y[j] = v[k]));
      return y;
    };
    const reduced = new SearchObjective(fn, (v) => objective.at(full(v)));
    const r = fmincon(
      reduced.at,
      free.map((j) => x[j]),
      {
        bounds: free.map((j) => box[j]),
        tol: 1e-10,
        ...(constraints.list.length > 0
          ? {
              // The full point's constraints as functions of the free coordinates.
              constraints: (['eq', 'ineq'] as const).flatMap((type) =>
                constraints.margins(x)[type].length > 0
                  ? [{ type, fun: (v: number[]) => constraints.margins(full(v))[type] }]
                  : []
              ),
            }
          : {}),
      }
    );
    const y = clipToBox(full(r.x), box);
    const v = objective.at(y);
    if (v < fun && constraints.violation(y) === 0) {
      x = y;
      fun = v;
    }
  }
  const feasible = total(states[best].cv) === 0;
  return globalResult(x, fun, nit, objective.nfev, converged && feasible, {
    message: !feasible
      ? 'The solution does not satisfy the constraints'
      : converged
        ? 'Optimization terminated successfully.'
        : stopped
          ? 'callback function requested stop early by returning true'
          : 'Maximum number of iterations has been exceeded.',
    ...(constraints.list.length > 0 ? { maxcv: constraints.violation(x) } : {}),
  });
}
