/**
 * Multi-objective search: the genetic algorithm NSGA-II (Deb et al. 2002) as `gamultiobj`,
 * and direct multisearch (Custódio et al. 2011) as `paretosearch`.
 *
 * @packageDocumentation
 */

import { assertKnownOptions, assertOptCallable, toNumberArray } from '../optimize/validation.js';
import {
  crossover,
  mutate,
  operatorRanges,
  randomPopulation,
  type GeneticOperatorOptions,
} from './genetic-operators.js';
import { OPERATOR_KEYS, checkOperators } from './genetic-search.js';
import {
  CONSTRAINT_KEYS,
  SearchRandom,
  SearchRegion,
  readNumber,
  type SearchConstraintFields,
} from './search-support.js';

/** Result of {@link gamultiobj} and {@link paretosearch}. */
export interface ParetoSearchResult {
  /** Points of the Pareto set, sorted by the first objective. */
  x: number[][];
  /** Objective vectors at `x`. */
  fval: number[][];
  /** Whether a tolerance ended the search, not a limit. */
  success: boolean;
  /** MATLAB exit flag: 1 tolerance reached, 0 limit reached, -2 no feasible point found. */
  exitflag: number;
  /** Why the search ended. */
  message: string;
  /** Generations or iterations. */
  nit: number;
  /** Evaluations of the objective vector. */
  nfev: number;
  /** Largest sum of constraint violations over `x`. */
  maxcv: number;
}

/** Options of {@link gamultiobj}. */
export interface GamultiobjOptions extends SearchConstraintFields, GeneticOperatorOptions {
  /** Members (default 50, or 200 for more than 5 variables). */
  populationSize?: number;
  /** Generation limit (default `200 · nvars`). */
  maxGenerations?: number;
  /** Generations over which the change of the spread is averaged (default 100). */
  maxStallGenerations?: number;
  /** Change of the spread that ends the search (default 1e-4). */
  functionTolerance?: number;
  /** Share of the population that the result may hold (default 1; MATLAB uses 0.35). */
  paretoFraction?: number;
  /** Members of the first population. */
  initialPopulation?: readonly (readonly number[])[];
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

/** Options of {@link paretosearch}. */
export interface ParetosearchOptions extends SearchConstraintFields {
  /** Largest number of points kept (default 60, or `20 · objectives` when larger). */
  paretoSetSize?: number;
  /** First points (default: a Latin hypercube). */
  initialPoints?: readonly (readonly number[])[];
  /** First mesh size as a share of the range of each variable (default 0.25). */
  initialMeshSize?: number;
  /** Mesh size that ends the search of a point (default 1e-6). */
  meshTolerance?: number;
  /**
   * With two or three objectives, stop when the extent of the front and its dominated volume
   * change by less than this share during five iterations (default 1e-4; 0 switches it off).
   */
  paretoSetChangeTolerance?: number;
  /** Iteration limit (default `100 · nvars`). One iteration polls every active point. */
  maxIterations?: number;
  /** Limit on objective evaluations (default `3000 · nvars`). */
  maxFunctionEvaluations?: number;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

interface Candidate {
  x: number[];
  f: number[];
  v: number;
}

/** Pareto dominance with constraints: feasible first, then smaller violation, then objectives. */
function dominates(a: Candidate, b: Candidate): boolean {
  if (a.v !== b.v) return a.v < b.v;
  let strict = false;
  for (let k = 0; k < a.f.length; k++) {
    if (a.f[k] > b.f[k]) return false;
    if (a.f[k] < b.f[k]) strict = true;
  }
  return strict;
}

/** Fronts of increasing rank. */
function sortFronts(list: Candidate[]): Candidate[][] {
  const worse: number[][] = list.map(() => []);
  const count = new Array<number>(list.length).fill(0);
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (dominates(list[i], list[j])) {
        worse[i].push(j);
        count[j]++;
      } else if (dominates(list[j], list[i])) {
        worse[j].push(i);
        count[i]++;
      }
    }
  }
  const fronts: Candidate[][] = [];
  let current = count.flatMap((c, i) => (c === 0 ? [i] : []));
  while (current.length > 0) {
    fronts.push(current.map((i) => list[i]));
    const next: number[] = [];
    for (const i of current) for (const j of worse[i]) if (--count[j] === 0) next.push(j);
    current = next;
  }
  return fronts;
}

/** Crowding distance of each member of a front; the ends of each objective get `Infinity`. */
function crowding(front: readonly Candidate[]): number[] {
  const d = new Array<number>(front.length).fill(0);
  for (let k = 0; k < front[0].f.length; k++) {
    const order = front.map((_, i) => i).sort((a, b) => front[a].f[k] - front[b].f[k]);
    const lo = front[order[0]].f[k];
    const span = front[order[order.length - 1]].f[k] - lo;
    d[order[0]] = d[order[order.length - 1]] = Infinity;
    if (!(span > 0)) continue;
    for (let i = 1; i + 1 < order.length; i++) {
      d[order[i]] += (front[order[i + 1]].f[k] - front[order[i - 1]].f[k]) / span;
    }
  }
  return d;
}

/** Remove the most crowded members one by one until `size` are left. */
function thin(front: Candidate[], size: number): Candidate[] {
  const list = front.slice();
  while (list.length > size) {
    const d = crowding(list);
    let k = 0;
    for (let i = 1; i < d.length; i++) if (d[i] < d[k]) k = i;
    list.splice(k, 1);
  }
  return list;
}

/** Shared set-up: the counted objective vector and the feasible region. */
function setUp(
  fn: string,
  fun: (x: number[]) => number[],
  nvars: number,
  opts: SearchConstraintFields
): { region: SearchRegion; evaluate: (x: number[]) => Candidate; count: () => number } {
  assertOptCallable(fn, fun, 'fun');
  if (!Number.isInteger(nvars) || nvars < 1) {
    throw new RangeError(`${fn}: nvars must be a positive integer`);
  }
  const region = new SearchRegion(fn, nvars, opts);
  let nfev = 0;
  let objectives = -1;
  const evaluate = (x: number[]): Candidate => {
    nfev++;
    const f = toNumberArray(fn, fun(x.slice()), 'fun(x)').map((v) =>
      Number.isNaN(v) ? Infinity : v
    );
    if (objectives < 0) objectives = f.length;
    if (f.length !== objectives || f.length === 0) {
      throw new RangeError(`${fn}: fun must return the same number of objectives at every point`);
    }
    return { x, f, v: region.violation(x) };
  };
  return { region, evaluate, count: () => nfev };
}

function paretoResult(
  front: Candidate[],
  status: { success: boolean; message: string; nit: number; nfev: number }
): ParetoSearchResult {
  const seen = new Set<string>();
  const list = front
    .filter((c) => {
      const key = c.x.join();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => a.f[0] - b.f[0] || (a.f[1] ?? 0) - (b.f[1] ?? 0));
  const maxcv = Math.max(...list.map((c) => c.v));
  const feasible = maxcv === 0;
  return {
    x: list.map((c) => c.x),
    fval: list.map((c) => c.f),
    success: status.success && feasible,
    exitflag: !feasible ? -2 : status.success ? 1 : 0,
    message: feasible ? status.message : 'No feasible point found',
    nit: status.nit,
    nfev: status.nfev,
    maxcv,
  };
}

const GA_ALLOWED = new Set<string>([
  ...CONSTRAINT_KEYS,
  ...OPERATOR_KEYS,
  'populationSize',
  'maxGenerations',
  'maxStallGenerations',
  'functionTolerance',
  'paretoFraction',
  'initialPopulation',
  'seed',
]);

/**
 * Find the Pareto front of several objectives with the elitist genetic algorithm NSGA-II, as
 * MATLAB `gamultiobj`.
 *
 * @param fun - Returns the vector of objectives.
 * @param nvars - Number of variables.
 * @param opts - Constraints (`intcon` is zero-based) and settings.
 * @returns Points that no other point of the last population dominates.
 * @throws {TypeError} For an unknown option.
 * @example
 * // Pareto set of x² and (x - 2)²: the interval [0, 2]
 * gamultiobj((x) => [x[0] ** 2, (x[0] - 2) ** 2], 1, { lb: [-10], ub: [10] }).x;
 */
export function gamultiobj(
  fun: (x: number[]) => number[],
  nvars: number,
  opts: GamultiobjOptions = {}
): ParetoSearchResult {
  const fn = 'gamultiobj';
  assertKnownOptions(fn, opts, GA_ALLOWED);
  checkOperators(fn, opts);
  const { region, evaluate, count } = setUp(fn, fun, nvars, opts);
  const size = readNumber(fn, 'populationSize', opts.populationSize, nvars > 5 ? 200 : 50, {
    min: 4,
    integer: true,
  });
  const maxGen = readNumber(fn, 'maxGenerations', opts.maxGenerations, 200 * nvars, {
    min: 0,
    integer: true,
  });
  const stallLimit = readNumber(fn, 'maxStallGenerations', opts.maxStallGenerations, 100, {
    min: 1,
    integer: true,
  });
  const tol = readNumber(fn, 'functionTolerance', opts.functionTolerance, 1e-4, { min: 0 });
  const fraction = readNumber(fn, 'paretoFraction', opts.paretoFraction, 1, { min: 0, max: 1 });
  const rng = new SearchRandom(opts.seed);

  interface Ranked {
    c: Candidate;
    rank: number;
    crowd: number;
  }
  const select = (list: Candidate[]): Ranked[] => {
    const out: Ranked[] = [];
    const fronts = sortFronts(list);
    for (let rank = 0; rank < fronts.length && out.length < size; rank++) {
      const kept = thin(fronts[rank], size - out.length);
      const crowd = crowding(kept);
      kept.forEach((c, i) => out.push({ c, rank, crowd: crowd[i] }));
    }
    return out;
  };
  let members = select(
    randomPopulation(region, rng, size, opts.initialPopulation ?? []).map(evaluate)
  );
  const tournament = (): Candidate => {
    const a = members[rng.integer(members.length)];
    const b = members[rng.integer(members.length)];
    if (a.rank !== b.rank) return a.rank < b.rank ? a.c : b.c;
    return a.crowd >= b.crowd ? a.c : b.c;
  };
  const spreads: number[] = [];
  let ends: number[][] | null = null;
  let gen = 0;
  let success = false;
  while (gen < maxGen) {
    gen++;
    const range = operatorRanges(
      region,
      members.map((m) => m.c.x)
    );
    const children: Candidate[] = [];
    while (children.length < size) {
      for (const c of crossover(tournament().x, tournament().x, range, rng, opts)) {
        if (children.length < size) {
          children.push(evaluate(region.repair(mutate(c, range, rng, opts, false))));
        }
      }
    }
    members = select([...members.map((m) => m.c), ...children]);
    // Spread of the first front, as MATLAB: evenness of the crowding and drift of the ends.
    const front = members.filter((m) => m.rank === 0);
    const finite = front.map((m) => m.crowd).filter(Number.isFinite);
    const mean = finite.reduce((s, v) => s + v, 0) / Math.max(1, finite.length);
    const sd = Math.sqrt(
      finite.reduce((s, v) => s + (v - mean) ** 2, 0) / Math.max(1, finite.length)
    );
    const now = front[0].c.f.map((_, k) =>
      front.reduce((p, m) => (m.c.f[k] < p[k] ? m.c.f : p), front[0].c.f)
    );
    const drift = ends
      ? now.reduce((s, p, k) => s + Math.hypot(...p.map((v, i) => v - ends![k][i])), 0)
      : 1;
    ends = now;
    const total = drift + now.length * mean;
    spreads.push(total > 0 ? (drift + sd) / total : 0);
    if (gen >= stallLimit && members[0].c.v === 0) {
      const recent = spreads.slice(-stallLimit);
      const average = recent.reduce((s, v) => s + v, 0) / recent.length;
      const change = Math.abs(recent[recent.length - 1] - recent[0]) / stallLimit;
      if (change <= tol && recent[recent.length - 1] <= average) {
        success = true;
        break;
      }
    }
  }
  const front = members.filter((m) => m.rank === 0).map((m) => m.c);
  return paretoResult(thin(front, Math.max(2, Math.ceil(fraction * size))), {
    success,
    message: success
      ? 'Average change in the spread of the Pareto front is less than functionTolerance'
      : 'Maximum number of generations exceeded',
    nit: gen,
    nfev: count(),
  });
}

const SEARCH_ALLOWED = new Set<string>([
  ...CONSTRAINT_KEYS.filter((k) => k !== 'intcon'),
  'paretoSetSize',
  'initialPoints',
  'initialMeshSize',
  'meshTolerance',
  'paretoSetChangeTolerance',
  'maxIterations',
  'maxFunctionEvaluations',
  'seed',
]);

/** Volume between a front and `corner` that the front dominates (two or three objectives). */
function dominatedVolume(front: readonly (readonly number[])[], corner: readonly number[]): number {
  const last = corner.length - 1;
  const sorted = front.slice().sort((p, q) => p[last] - q[last]);
  if (last === 0) return sorted.length > 0 ? Math.max(0, corner[0] - sorted[0][0]) : 0;
  let volume = 0;
  // Slices along the last objective: each one has the cross-section of the points below it.
  for (let i = 0; i < sorted.length; i++) {
    const height = (sorted[i + 1]?.[last] ?? corner[last]) - sorted[i][last];
    if (height > 0) {
      volume += height * dominatedVolume(sorted.slice(0, i + 1), corner.slice(0, last));
    }
  }
  return volume;
}

/** Extent of the front and its dominated volume scaled to that extent. */
function frontMeasure(front: readonly (readonly number[])[]): {
  lo: number[];
  hi: number[];
  volume: number;
} {
  const lo = front[0].map((_, k) => Math.min(...front.map((f) => f[k])));
  const hi = front[0].map((_, k) => Math.max(...front.map((f) => f[k])));
  const scaled = front.map((f) =>
    f.map((v, k) => (hi[k] > lo[k] ? (v - lo[k]) / (hi[k] - lo[k]) : 0))
  );
  return {
    lo,
    hi,
    volume: dominatedVolume(
      scaled,
      lo.map(() => 1)
    ),
  };
}

/** Whether the measures of the last iterations agree within `tol`. */
function frontSettled(history: readonly ReturnType<typeof frontMeasure>[], tol: number): boolean {
  const now = history[history.length - 1];
  return history.every(
    (m) =>
      Math.abs(m.volume - now.volume) <= tol * Math.max(now.volume, 0.01) &&
      now.lo.every((v, k) => {
        const slack = tol * (now.hi[k] - v);
        return Math.abs(m.lo[k] - v) <= slack && Math.abs(m.hi[k] - now.hi[k]) <= slack;
      })
  );
}

/**
 * Find the Pareto front of several objectives with a pattern search on a set of points, as
 * MATLAB `paretosearch`.
 *
 * Each point has its own mesh. An iteration polls along the coordinate axes around the active
 * points. Every point that nothing dominates joins the set; a point whose poll adds nothing
 * halves its mesh. The search ends when every mesh is below `meshTolerance` or the front stops
 * changing.
 *
 * @param fun - Returns the vector of objectives.
 * @param nvars - Number of variables; each one needs finite bounds.
 * @param opts - Constraints and settings.
 * @returns Points of the front.
 * @throws {RangeError} When a variable has no finite bounds.
 * @example
 * paretosearch((x) => [x[0] ** 2, (x[0] - 2) ** 2], 1, { lb: [-10], ub: [10] }).x;
 */
export function paretosearch(
  fun: (x: number[]) => number[],
  nvars: number,
  opts: ParetosearchOptions = {}
): ParetoSearchResult {
  const fn = 'paretosearch';
  assertKnownOptions(fn, opts, SEARCH_ALLOWED);
  const { region, evaluate, count } = setUp(fn, fun, nvars, opts);
  const box = region.requireFiniteBox();
  const first = readNumber(fn, 'initialMeshSize', opts.initialMeshSize, 0.25, {
    min: 0,
    open: true,
  });
  const meshTol = readNumber(fn, 'meshTolerance', opts.meshTolerance, 1e-6, { min: 0, open: true });
  const setTol = readNumber(fn, 'paretoSetChangeTolerance', opts.paretoSetChangeTolerance, 1e-4, {
    min: 0,
  });
  const maxIter = readNumber(fn, 'maxIterations', opts.maxIterations, 100 * nvars, { min: 0 });
  const maxFev = readNumber(
    fn,
    'maxFunctionEvaluations',
    opts.maxFunctionEvaluations,
    3000 * nvars,
    {
      min: 1,
    }
  );
  const rng = new SearchRandom(opts.seed);

  interface Meshed extends Candidate {
    mesh: number;
  }
  const given = opts.initialPoints ?? [];
  const starts = randomPopulation(region, rng, Math.max(given.length, 10 * nvars, 20), given);
  let list: Meshed[] = [];
  let limit = 60;
  /** Insert a candidate unless a member dominates or equals it. */
  const insert = (c: Candidate, mesh: number): boolean => {
    if (list.some((m) => dominates(m, c) || m.f.every((v, k) => v === c.f[k] && m.v === c.v))) {
      return false;
    }
    list = list.filter((m) => !dominates(c, m));
    list.push({ ...c, mesh });
    return true;
  };
  for (const x of starts) {
    const c = evaluate(x);
    limit = Math.max(60, 20 * c.f.length);
    insert(c, first);
  }
  const size = readNumber(fn, 'paretoSetSize', opts.paretoSetSize, limit, {
    min: 2,
    integer: true,
  });
  let nit = 0;
  let success = false;
  let settled = false;
  const history: ReturnType<typeof frontMeasure>[] = [];
  while (nit < maxIter && count() < maxFev) {
    const active = list.filter((m) => m.mesh >= meshTol);
    if (active.length === 0) {
      success = true;
      break;
    }
    nit++;
    // Sparse regions of the front first.
    const crowd = crowding(active);
    const order = active.map((_, i) => i).sort((a, b) => crowd[b] - crowd[a]);
    for (const i of order) {
      const m = active[i];
      if (!list.includes(m)) continue;
      if (count() >= maxFev) break;
      let added = false;
      for (let j = 0; j < nvars; j++) {
        for (const s of [1, -1]) {
          const step = s * m.mesh * (box[j][1] - box[j][0]);
          if (step === 0) continue;
          const y = region.repair(m.x.map((v, k) => (k === j ? v + step : v)));
          if (y.every((v, k) => v === m.x[k])) continue;
          if (insert(evaluate(y), m.mesh)) added = true;
        }
      }
      if (!added) m.mesh *= 0.5;
      else if (list.length > size) {
        // A full set refines where it is; a dense copy of it brings no new mesh sizes.
        const kept = thin(list, size);
        list = list.filter((c) => kept.includes(c));
        m.mesh *= 0.5;
        for (const c of list) c.mesh = Math.min(c.mesh, m.mesh * 2);
      }
    }
    if (
      setTol > 0 &&
      list.length >= size &&
      list[0].f.length <= 3 &&
      list.every((c) => c.v === 0)
    ) {
      history.push(frontMeasure(list.map((c) => c.f)));
      if (history.length > 6) history.shift();
      settled = history.length === 6 && frontSettled(history, setTol);
      if (settled) {
        success = true;
        break;
      }
    } else history.length = 0;
  }
  return paretoResult(list, {
    success,
    message: settled
      ? 'The front changed by less than paretoSetChangeTolerance'
      : success
        ? 'Mesh size of every point is less than meshTolerance'
        : count() >= maxFev
          ? 'Maximum number of function evaluations exceeded'
          : 'Maximum number of iterations exceeded',
    nit,
    nfev: count(),
  });
}
