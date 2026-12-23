/**
 * Local solvers run from many start points: MATLAB `GlobalSearch` and `MultiStart` with
 * `createOptimProblem`, their start point sets and `GlobalOptimSolution`.
 *
 * @packageDocumentation
 */

import { fmincon, type FminconOptions } from '../optimize/constrained-solvers.js';
import { lsqnonlin, type LsqnonlinOptions } from '../optimize/least-squares.js';
import { OptimizeResult } from '../optimize/results.js';
import { fminunc, type FminuncOptions } from '../optimize/unconstrained.js';
import {
  assertKnownOptions,
  assertOptCallable,
  assertOptFiniteVector,
} from '../optimize/validation.js';
import { SearchRandom, readNumber, type Box } from './search-support.js';

/** Local solver of an {@link OptimProblemStructure}. */
export type LocalSolverName = 'fmincon' | 'fminunc' | 'lsqnonlin';

/** Fields of {@link createOptimProblem}. */
export interface OptimProblemFields {
  /** Objective: a scalar function, or the residual vector for `'lsqnonlin'`. */
  objective: ((x: number[]) => number) | ((x: number[]) => number[]);
  /** Start point. */
  x0: readonly number[];
  /** Linear inequality matrix of `Aineq x ≤ bineq`. */
  Aineq?: readonly (readonly number[])[];
  /** Linear inequality right-hand side. */
  bineq?: readonly number[];
  /** Linear equality matrix. */
  Aeq?: readonly (readonly number[])[];
  /** Linear equality right-hand side. */
  beq?: readonly number[];
  /** Lower bounds. */
  lb?: readonly number[];
  /** Upper bounds. */
  ub?: readonly number[];
  /** Nonlinear constraints. */
  nonlcon?: FminconOptions['nonlcon'];
  /** Further options of the local solver, such as `grad` or `tol`. */
  options?: Record<string, unknown>;
}

/** A problem for `GlobalSearch` and `MultiStart`. */
export interface OptimProblemStructure extends OptimProblemFields {
  /** Local solver. */
  solver: LocalSolverName;
}

const PROBLEM_KEYS = new Set([
  'objective',
  'x0',
  'Aineq',
  'bineq',
  'Aeq',
  'beq',
  'lb',
  'ub',
  'nonlcon',
  'options',
]);

/**
 * Create the problem structure for `GlobalSearch` and `MultiStart`, as MATLAB
 * `createOptimProblem(solverName, ...)`.
 *
 * @param solver - `'fmincon'`, `'fminunc'` or `'lsqnonlin'`.
 * @param fields - Objective, start point and constraints.
 * @returns The problem.
 * @throws TypeError For an unknown solver, field, or a constraint that the solver does not take.
 * @example
 * createOptimProblem('fmincon', { objective: (x) => (x[0] - 1) ** 2, x0: [0], lb: [-2], ub: [2] });
 */
export function createOptimProblem(
  solver: LocalSolverName,
  fields: OptimProblemFields
): OptimProblemStructure {
  const fn = 'createOptimProblem';
  if (solver !== 'fmincon' && solver !== 'fminunc' && solver !== 'lsqnonlin') {
    throw new TypeError(`${fn}: unknown solver "${String(solver)}"`);
  }
  if (typeof fields !== 'object' || fields === null) {
    throw new TypeError(`${fn}: the problem fields are required`);
  }
  assertKnownOptions(fn, fields, PROBLEM_KEYS);
  assertOptCallable(fn, fields.objective, 'objective');
  const x0 = assertOptFiniteVector(fn, fields.x0, 'x0');
  const refused =
    solver === 'fmincon'
      ? []
      : solver === 'fminunc'
        ? (['Aineq', 'bineq', 'Aeq', 'beq', 'lb', 'ub', 'nonlcon'] as const)
        : (['Aineq', 'bineq', 'Aeq', 'beq', 'nonlcon'] as const);
  for (const key of refused) {
    if (fields[key] !== undefined) throw new TypeError(`${fn}: ${solver} does not take ${key}`);
  }
  return { ...fields, x0, solver };
}

/** Run the local solver of a problem from one start point. */
function solveLocal(p: OptimProblemStructure, x0: readonly number[]): OptimizeResult {
  const scalar = p.objective as (x: number[]) => number;
  if (p.solver === 'fmincon') {
    return fmincon(scalar, x0, {
      A: p.Aineq,
      b: p.bineq,
      Aeq: p.Aeq,
      beq: p.beq,
      lb: p.lb,
      ub: p.ub,
      ...(p.nonlcon ? { nonlcon: p.nonlcon } : {}),
      ...(p.options as FminconOptions | undefined),
    });
  }
  if (p.solver === 'fminunc') return fminunc(scalar, x0, p.options as FminuncOptions | undefined);
  const r = lsqnonlin(
    p.objective as (x: number[]) => number[],
    x0,
    p.lb,
    p.ub,
    p.options as LsqnonlinOptions | undefined
  );
  return new OptimizeResult({
    x: r.x,
    fun: r.resnorm,
    success: r.exitflag > 0,
    status: r.exitflag > 0 ? 0 : 1,
    message: r.exitflag > 0 ? 'Local minimum found' : 'The local solver stopped early',
    nit: r.iterations,
    nfev: r.nfev,
  });
}

/** Penalized value of a point, for ranking start points. */
function score(p: OptimProblemStructure, x: number[], weight: number): { f: number; s: number } {
  const v = p.objective(x.slice());
  const f = Array.isArray(v) ? v.reduce((s, r) => s + r * r, 0) : v;
  let viol = 0;
  const dot = (r: readonly number[]): number => r.reduce((s, a, j) => s + a * x[j], 0);
  p.Aineq?.forEach((r, i) => (viol += Math.max(0, dot(r) - p.bineq![i])));
  p.Aeq?.forEach((r, i) => (viol += Math.abs(dot(r) - p.beq![i])));
  const c = p.nonlcon?.(x.slice());
  c?.c?.forEach((e) => (viol += Math.max(0, e)));
  c?.ceq?.forEach((e) => (viol += Math.abs(e)));
  return { f, s: f + weight * viol };
}

/** Box for random start points: the bounds, or an interval of `span` for an open side. */
function startBox(p: OptimProblemStructure, span: number): Box {
  return Array.from(p.x0, (_, i) => {
    const lo = p.lb?.[i] ?? -Infinity;
    const hi = p.ub?.[i] ?? Infinity;
    if (Number.isFinite(lo) && Number.isFinite(hi)) return [lo, hi];
    if (Number.isFinite(lo)) return [lo, lo + 2 * span];
    if (Number.isFinite(hi)) return [hi - 2 * span, hi];
    return [-span, span];
  });
}

/** Options of {@link RandomStartPointSet}. */
export interface RandomStartPointSetOptions {
  /** Number of points (default 10). */
  numStartPoints?: number;
  /** Half width of the interval for a variable without bounds (default 1000). */
  artificialBound?: number;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

/**
 * Random start points for `MultiStart`: uniform inside the bounds of the problem.
 *
 * @example
 * new RandomStartPointSet({ numStartPoints: 40, seed: 1 }).list(problem); // 40 points
 */
export class RandomStartPointSet {
  /** Number of points. */
  readonly numStartPoints: number;
  /** Half width of the interval for a variable without bounds. */
  readonly artificialBound: number;
  private readonly seed: number | string;

  /**
   * Create the set.
   *
   * @param options - Number of points, artificial bound and seed.
   */
  constructor(options: RandomStartPointSetOptions = {}) {
    const fn = 'RandomStartPointSet';
    assertKnownOptions(fn, options, new Set(['numStartPoints', 'artificialBound', 'seed']));
    this.numStartPoints = readNumber(fn, 'numStartPoints', options.numStartPoints, 10, {
      min: 1,
      integer: true,
    });
    this.artificialBound = readNumber(fn, 'artificialBound', options.artificialBound, 1000, {
      min: 0,
      open: true,
    });
    this.seed = options.seed ?? 0;
  }

  /** The points for a problem, one row per point. The same set gives the same points. */
  list(problem: OptimProblemStructure): number[][] {
    const rng = new SearchRandom(this.seed);
    const box = startBox(problem, this.artificialBound);
    return Array.from({ length: this.numStartPoints }, () => rng.point(box));
  }
}

/**
 * Start points given by the caller, for `MultiStart`.
 *
 * @example
 * new CustomStartPointSet([[0, 0], [1, 5]]).numStartPoints; // 2
 */
export class CustomStartPointSet {
  private readonly points: number[][];

  /**
   * Create the set.
   *
   * @param points - One row per point.
   */
  constructor(points: readonly (readonly number[])[]) {
    const fn = 'CustomStartPointSet';
    if (!Array.isArray(points) || points.length === 0) {
      throw new TypeError(`${fn}: points must be a non-empty matrix`);
    }
    this.points = points.map((p: readonly number[], i) =>
      assertOptFiniteVector(fn, p, `points[${i}]`)
    );
    if (this.points.some((p) => p.length !== this.points[0].length)) {
      throw new RangeError(`${fn}: every point needs the same number of coordinates`);
    }
  }

  /** Number of points. */
  get numStartPoints(): number {
    return this.points.length;
  }

  /** Number of coordinates. */
  get startPointsDimension(): number {
    return this.points[0].length;
  }

  /** The points, one row per point. */
  list(): number[][] {
    return this.points.map((p) => p.slice());
  }
}

/** A start point set. */
export type StartPointSet = RandomStartPointSet | CustomStartPointSet;

/**
 * Start points of a set for a problem, as the MATLAB method `list(startpoints, problem)`. The
 * name `list` belongs to the list constructor of this package.
 *
 * @param set - The start point set.
 * @param problem - The problem; a {@link CustomStartPointSet} does not need it.
 * @returns One row per point.
 */
export function listStartPoints(set: StartPointSet, problem?: OptimProblemStructure): number[][] {
  if (set instanceof CustomStartPointSet) return set.list();
  if (!(set instanceof RandomStartPointSet)) {
    throw new TypeError('listStartPoints: expected a start point set');
  }
  if (!problem) throw new TypeError('listStartPoints: random start points need the problem');
  return set.list(problem);
}

/** One distinct local solution of `GlobalSearch` or `MultiStart`. */
export class GlobalOptimSolution {
  /** Solution. */
  readonly X: number[];
  /** Objective value at `X`. */
  readonly Fval: number;
  /** Exit flag of the local solver: 1 converged, 0 limit reached, -2 infeasible. */
  readonly Exitflag: number;
  /** Full result of the local solver. */
  readonly Output: OptimizeResult;
  /** Start points that led to this solution. */
  readonly X0: number[][];

  /**
   * Create a solution record.
   *
   * @param output - Result of the local solver.
   * @param starts - Start points that led to it.
   */
  constructor(output: OptimizeResult, starts: readonly (readonly number[])[]) {
    this.X = output.x.slice();
    this.Fval = output.fun;
    this.Exitflag = localFlag(output);
    this.Output = output;
    this.X0 = starts.map((s) => s.slice());
  }
}

const localFlag = (r: OptimizeResult): number => ((r.maxcv ?? 0) > 1e-6 ? -2 : r.success ? 1 : 0);

/** Options of {@link MultiStart} and {@link GlobalSearch}. */
export interface MultiStartOptions {
  /** Values closer than this, relative to `max(1, |f|)`, can be one solution (default 1e-6). */
  functionTolerance?: number;
  /** Points closer than this, relative to `max(1, |x|)`, can be one solution (default 1e-6). */
  xTolerance?: number;
  /**
   * Which start points to run: `'all'` (default), `'bounds'` (inside the bounds) or
   * `'bounds-ineqs'` (bounds and inequalities).
   */
  startPointsToRun?: 'all' | 'bounds' | 'bounds-ineqs';
}

/** Options of {@link GlobalSearch}. */
export interface GlobalSearchOptions extends MultiStartOptions {
  /** Trial points (default 1000). */
  numTrialPoints?: number;
  /** Trial points of the first stage, whose best one starts a local search (default 200). */
  numStageOnePoints?: number;
  /** Rejections after which a basin shrinks, or the score threshold rises (default 20). */
  maxWaitCycle?: number;
  /** Share of a basin radius inside which a trial point is rejected (default 0.75). */
  distanceThresholdFactor?: number;
  /** Share by which a basin radius shrinks (default 0.2). */
  basinRadiusFactor?: number;
  /** Share by which the score threshold rises (default 0.2). */
  penaltyThresholdFactor?: number;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

/** Result of `run` of {@link GlobalSearch} and {@link MultiStart}. */
export interface MultiStartResult extends OptimizeResult {
  /**
   * MATLAB exit flag: 1 every local run converged, 2 at least one did, 0 none converged,
   * -2 no feasible solution.
   */
  exitflag: number;
  /** Distinct solutions, best first. */
  solutions: GlobalOptimSolution[];
  /** Runs of the local solver. */
  localSolverTotal: number;
  /** Runs that converged. */
  localSolverSuccess: number;
}

const SHARED = ['functionTolerance', 'xTolerance', 'startPointsToRun'];

/** Settings and result assembly shared by the two solvers. */
abstract class StartPointSolver {
  /** Relative tolerance on values for one solution. */
  readonly functionTolerance: number;
  /** Relative tolerance on points for one solution. */
  readonly xTolerance: number;
  /** Which start points to run. */
  readonly startPointsToRun: 'all' | 'bounds' | 'bounds-ineqs';

  protected constructor(
    protected readonly fn: string,
    options: MultiStartOptions
  ) {
    this.functionTolerance = readNumber(fn, 'functionTolerance', options.functionTolerance, 1e-6, {
      min: 0,
    });
    this.xTolerance = readNumber(fn, 'xTolerance', options.xTolerance, 1e-6, { min: 0 });
    const which = options.startPointsToRun ?? 'all';
    if (which !== 'all' && which !== 'bounds' && which !== 'bounds-ineqs') {
      throw new TypeError(`${fn}: unknown startPointsToRun "${String(which)}"`);
    }
    this.startPointsToRun = which;
  }

  protected check(problem: OptimProblemStructure): void {
    if (typeof problem !== 'object' || problem === null || typeof problem.solver !== 'string') {
      throw new TypeError(`${this.fn}: run needs a problem made with createOptimProblem`);
    }
  }

  protected wanted(p: OptimProblemStructure, x: readonly number[]): boolean {
    if (this.startPointsToRun === 'all') return true;
    const inside = x.every((v, i) => v >= (p.lb?.[i] ?? -Infinity) && v <= (p.ub?.[i] ?? Infinity));
    if (!inside || this.startPointsToRun === 'bounds') return inside;
    return (
      (p.Aineq ?? []).every((r, i) => r.reduce((s, a, j) => s + a * x[j], 0) <= p.bineq![i]) &&
      (p.nonlcon?.(x.slice()).c ?? []).every((v) => v <= 0)
    );
  }

  protected collect(
    runs: { x0: number[]; r: OptimizeResult }[],
    extraCalls: number
  ): MultiStartResult {
    const feasible = runs.filter(
      ({ r }) => localFlag(r) !== -2 && Number.isFinite(r.fun) && r.x.every(Number.isFinite)
    );
    feasible.sort((a, b) => a.r.fun - b.r.fun);
    const groups: { r: OptimizeResult; starts: number[][] }[] = [];
    for (const { x0, r } of feasible) {
      const scale = Math.max(1, Math.hypot(...r.x));
      const same = groups.find(
        (g) =>
          Math.abs(g.r.fun - r.fun) <= this.functionTolerance * Math.max(1, Math.abs(r.fun)) &&
          Math.hypot(...g.r.x.map((v, i) => v - r.x[i])) <= this.xTolerance * scale
      );
      if (same) same.starts.push(x0);
      else groups.push({ r, starts: [x0] });
    }
    const solutions = groups.map((g) => new GlobalOptimSolution(g.r, g.starts));
    const converged = runs.filter(({ r }) => localFlag(r) === 1).length;
    const best = groups[0]?.r;
    const exitflag = !best ? -2 : converged === runs.length ? 1 : converged > 0 ? 2 : 0;
    return Object.assign(
      new OptimizeResult({
        x: best?.x ?? runs[0]?.r.x.map(() => NaN) ?? [],
        fun: best?.fun ?? NaN,
        success: exitflag > 0,
        status: exitflag > 0 ? 0 : exitflag === 0 ? 1 : -2,
        message:
          exitflag === -2
            ? 'No feasible solution found'
            : `${converged} of ${runs.length} local solver runs converged`,
        nit: runs.length,
        nfev: runs.reduce((s, { r }) => s + r.nfev, extraCalls),
        maxcv: best?.maxcv,
        method: this.fn,
      }),
      {
        exitflag,
        solutions,
        localSolverTotal: runs.length,
        localSolverSuccess: converged,
      }
    );
  }
}

/**
 * Run a local solver from many start points, as MATLAB `MultiStart`.
 *
 * @example
 * const problem = createOptimProblem('fmincon', {
 *   objective: (x) => (x[0] ** 2 - 1) ** 2 + 0.1 * x[0], x0: [0.5], lb: [-2], ub: [2],
 * });
 * new MultiStart().run(problem, 10).solutions.length; // 2 local minima
 */
export class MultiStart extends StartPointSolver {
  /**
   * Create the solver.
   *
   * @param options - Tolerances and start point filter.
   */
  constructor(options: MultiStartOptions = {}) {
    assertKnownOptions('MultiStart', options, new Set(SHARED));
    super('MultiStart', options);
  }

  /**
   * Run the local solver from every start point.
   *
   * @param problem - Problem of `createOptimProblem`.
   * @param starts - Number of points (the problem's `x0` and random ones), or start point sets.
   * @returns Best solution with the list of distinct solutions.
   */
  run(
    problem: OptimProblemStructure,
    starts: number | StartPointSet | readonly StartPointSet[]
  ): MultiStartResult {
    this.check(problem);
    let points: number[][];
    if (typeof starts === 'number') {
      const k = readNumber(this.fn, 'k', starts, 1, { min: 1, integer: true });
      points = [problem.x0.slice()];
      if (k > 1) points.push(...new RandomStartPointSet({ numStartPoints: k - 1 }).list(problem));
    } else points = [starts].flat(1).flatMap((s) => listStartPoints(s, problem));
    for (const p of points) {
      if (p.length !== problem.x0.length) {
        throw new RangeError(`${this.fn}: a start point has the wrong number of coordinates`);
      }
    }
    const runs = points
      .filter((p) => this.wanted(problem, p))
      .map((x0) => ({ x0, r: solveLocal(problem, x0) }));
    return this.collect(runs, 0);
  }
}

const GLOBAL_KEYS = [
  ...SHARED,
  'numTrialPoints',
  'numStageOnePoints',
  'maxWaitCycle',
  'distanceThresholdFactor',
  'basinRadiusFactor',
  'penaltyThresholdFactor',
  'seed',
];

/**
 * Scatter search with a local solver (Ugray et al. 2007), as MATLAB `GlobalSearch`.
 *
 * The local solver runs from the problem's `x0` and from the best of `numStageOnePoints` trial
 * points. After that a trial point starts it only when the point lies outside the known basins
 * of attraction and its penalized value is below a moving threshold. The best trial point of
 * all always gets a run.
 *
 * @example
 * const problem = createOptimProblem('fmincon', {
 *   objective: (x) => x[0] * Math.sin(x[0]), x0: [1], lb: [0], ub: [12],
 * });
 * new GlobalSearch().run(problem).x; // [11.085…]
 */
export class GlobalSearch extends StartPointSolver {
  /** Settings of the search with their defaults filled in. */
  readonly settings: Readonly<Required<Omit<GlobalSearchOptions, keyof MultiStartOptions>>>;

  /**
   * Create the solver.
   *
   * @param options - Trial points, filters and tolerances.
   */
  constructor(options: GlobalSearchOptions = {}) {
    const fn = 'GlobalSearch';
    assertKnownOptions(fn, options, new Set(GLOBAL_KEYS));
    super(fn, options);
    const numTrialPoints = readNumber(fn, 'numTrialPoints', options.numTrialPoints, 1000, {
      min: 1,
      integer: true,
    });
    const share = { min: 0, max: 1 };
    this.settings = {
      numTrialPoints,
      numStageOnePoints: readNumber(
        fn,
        'numStageOnePoints',
        options.numStageOnePoints,
        Math.min(200, numTrialPoints),
        { min: 1, max: numTrialPoints, integer: true }
      ),
      maxWaitCycle: readNumber(fn, 'maxWaitCycle', options.maxWaitCycle, 20, { min: 1 }),
      distanceThresholdFactor: readNumber(
        fn,
        'distanceThresholdFactor',
        options.distanceThresholdFactor,
        0.75,
        { min: 0 }
      ),
      basinRadiusFactor: readNumber(fn, 'basinRadiusFactor', options.basinRadiusFactor, 0.2, share),
      penaltyThresholdFactor: readNumber(
        fn,
        'penaltyThresholdFactor',
        options.penaltyThresholdFactor,
        0.2,
        share
      ),
      seed: options.seed ?? 0,
    };
  }

  /**
   * Run the search.
   *
   * @param problem - Problem of `createOptimProblem` with the solver `'fmincon'`.
   * @returns Best solution with the list of distinct solutions.
   * @throws TypeError When the problem has another local solver.
   */
  run(problem: OptimProblemStructure): MultiStartResult {
    this.check(problem);
    if (problem.solver !== 'fmincon') {
      throw new TypeError('GlobalSearch: the local solver must be fmincon; use MultiStart');
    }
    const s = this.settings;
    const rng = new SearchRandom(s.seed);
    const box = startBox(problem, 1000);
    const weight = 1000;
    let calls = 0;
    const rate = (x: number[]): number => {
      calls++;
      const v = score(problem, x, weight).s;
      return Number.isNaN(v) ? Infinity : v;
    };
    // Trial points: a diverse reference set, then combinations of its members.
    const size = Math.max(10, 5 * box.length);
    const pool = Array.from({ length: Math.min(s.numTrialPoints, 4 * size) }, () => rng.point(box));
    const rated = pool.map((x) => ({ x, v: rate(x) }));
    const reference = rated
      .slice()
      .sort((a, b) => a.v - b.v)
      .slice(0, size);
    /** Largest coordinate difference as a share of the box. */
    const apart = (p: readonly number[], q: readonly number[]): number =>
      p.reduce((m, v, j) => {
        const width = box[j][1] - box[j][0];
        return width > 0 ? Math.max(m, Math.abs(v - q[j]) / width) : m;
      }, 0);
    const trials = rated.slice();
    while (trials.length < s.numTrialPoints) {
      const a = reference[rng.integer(reference.length)];
      const b = reference[rng.integer(reference.length)];
      // Points on and beyond the segment between two members, or a new random point.
      const x =
        a === b || rng.uniform() < 0.5
          ? rng.point(box)
          : a.x.map((v, j) => {
              const t = -0.5 + 2 * rng.uniform();
              return Math.min(box[j][1], Math.max(box[j][0], v + t * (b.x[j] - v)));
            });
      const t = { x, v: rate(x) };
      trials.push(t);
      // A point close to a member competes with that member, which keeps the set diverse.
      const gap = reference.map((r) => apart(r.x, x));
      const near = gap.reduce((k, d, i) => (d < gap[k] ? i : k), 0);
      const worst = reference.reduce((k, r, i) => (r.v > reference[k].v ? i : k), 0);
      const rival = gap[near] < 0.1 ? near : worst;
      if (t.v < reference[rival].v) reference[rival] = t;
    }

    const runs: { x0: number[]; r: OptimizeResult }[] = [];
    const basins: { center: number[]; radius: number; wait: number }[] = [];
    let threshold = Infinity;
    let wait = 0;
    const start = (x0: number[]): void => {
      const r = solveLocal(problem, x0);
      runs.push({ x0, r });
      if (localFlag(r) !== 1) return;
      const radius = Math.hypot(...r.x.map((v, i) => v - x0[i]));
      const known = basins.find(
        (b) =>
          Math.hypot(...b.center.map((v, i) => v - r.x[i])) <=
          this.xTolerance * Math.max(1, Math.hypot(...r.x))
      );
      if (known) known.radius = Math.max(known.radius, radius);
      else basins.push({ center: r.x.slice(), radius, wait: 0 });
    };
    if (this.wanted(problem, problem.x0)) start(problem.x0.slice());
    const stageOne = trials.slice(0, s.numStageOnePoints);
    const first = stageOne
      .filter((t) => this.wanted(problem, t.x))
      .reduce<{ x: number[]; v: number } | null>((a, t) => (a === null || t.v < a.v ? t : a), null);
    if (first) start(first.x);
    threshold = first ? first.v : Infinity;
    for (const t of trials.slice(s.numStageOnePoints)) {
      if (!this.wanted(problem, t.x)) continue;
      let blocked = false;
      // Rejections add up over the run. If they had to be consecutive, a wide basin from one
      // long local step would never shrink.
      for (const b of basins) {
        const d = Math.hypot(...b.center.map((v, i) => v - t.x[i]));
        if (d < s.distanceThresholdFactor * b.radius) {
          blocked = true;
          if (++b.wait >= s.maxWaitCycle) {
            b.radius *= 1 - s.basinRadiusFactor;
            b.wait = 0;
          }
        }
      }
      if (t.v >= threshold) {
        blocked = true;
        if (++wait >= s.maxWaitCycle) {
          threshold += s.penaltyThresholdFactor * (1 + Math.abs(threshold));
          wait = 0;
        }
      } else wait = 0;
      if (blocked) continue;
      threshold = t.v;
      start(t.x);
    }
    // The filters can reject the best trial point of all; it always gets a run.
    const top = trials
      .filter((t) => this.wanted(problem, t.x))
      .reduce<{ x: number[]; v: number } | null>((a, t) => (a === null || t.v < a.v ? t : a), null);
    if (top && !runs.some((q) => q.x0 === top.x)) start(top.x);
    return this.collect(runs, calls);
  }
}

/**
 * Run a {@link GlobalSearch} or {@link MultiStart} solver on a problem, as MATLAB
 * `run(gs, problem)` and `run(ms, problem, k)`.
 *
 * @param solver - The solver.
 * @param problem - Problem of `createOptimProblem`.
 * @param starts - For `MultiStart`: number of start points or start point sets.
 * @returns Best solution with the list of distinct solutions.
 * @throws TypeError When `starts` is missing for `MultiStart` or given for `GlobalSearch`.
 */
export function run(
  solver: GlobalSearch | MultiStart,
  problem: OptimProblemStructure,
  starts?: number | StartPointSet | readonly StartPointSet[]
): MultiStartResult {
  if (solver instanceof GlobalSearch) {
    if (starts !== undefined) throw new TypeError('run: GlobalSearch takes no start points');
    return solver.run(problem);
  }
  if (!(solver instanceof MultiStart)) {
    throw new TypeError('run: expected a GlobalSearch or MultiStart solver');
  }
  if (starts === undefined) throw new TypeError('run: MultiStart needs the start points');
  return solver.run(problem, starts);
}
