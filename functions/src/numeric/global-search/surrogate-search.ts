/**
 * Surrogate optimization with a cubic radial basis function model (Regis and Shoemaker 2007),
 * as MATLAB `surrogateopt`, and `packfcn`, which builds its objective from two functions.
 *
 * @packageDocumentation
 */

import { Sobol } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { factorDenseLu, solveDenseLu } from '../mathprog/dense-lu.js';
import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable, toNumberArray } from '../optimize/validation.js';
import type { SearchResult } from './particle-swarm.js';
import {
  CONSTRAINT_KEYS,
  SearchObjective,
  SearchRandom,
  SearchRegion,
  readNumber,
  type SearchConstraintFields,
} from './search-support.js';

/** Objective with constraint values, as {@link surrogateopt} and {@link packfcn} use it. */
export interface PackedValue {
  /** Objective value. Leave it out for a pure feasibility problem. */
  Fval?: number;
  /** Constraint values; the point is feasible when all are `≤ 0`. */
  Ineq?: number[];
}

/**
 * Combine an objective and a nonlinear constraint function into one function that returns
 * `{ Fval, Ineq }`, as MATLAB `packfcn(obj, nlconst)`.
 *
 * @param obj - Objective.
 * @param nonlcon - Returns `{ c }` with `c(x) ≤ 0`, or the array `c`.
 * @returns Function for {@link surrogateopt}.
 * @throws {RangeError} When called, if `nonlcon` returns equality constraints, which this form
 *   cannot hold.
 * @example
 * const f = packfcn((x) => x[0] ** 2, (x) => ({ c: [1 - x[0]] }));
 * f([3]); // { Fval: 9, Ineq: [-2] }
 */
export function packfcn(
  obj: (x: number[]) => number,
  nonlcon: (x: number[]) => { c?: number[]; ceq?: number[] } | number[]
): (x: number[]) => Required<PackedValue> {
  assertOptCallable('packfcn', obj, 'obj');
  assertOptCallable('packfcn', nonlcon, 'nonlcon');
  return (x) => {
    const r = nonlcon(x);
    const { c = [], ceq = [] } = Array.isArray(r) ? { c: r } : r;
    if (ceq.length > 0) {
      throw new RangeError('packfcn: equality constraints cannot be packed; use two inequalities');
    }
    return { Fval: obj(x), Ineq: c };
  };
}

/** Options of {@link surrogateopt}. */
export interface SurrogateoptOptions extends Omit<
  SearchConstraintFields,
  'nonlcon' | 'constraintTolerance'
> {
  /** Accepted value of a constraint in `Ineq` (default 1e-6). */
  constraintTolerance?: number;
  /** Limit on objective evaluations (default `max(200, 50 n)`). */
  maxFunctionEvaluations?: number;
  /** Quasirandom points before each surrogate is built (default `max(20, 2 n)`). */
  minSurrogatePoints?: number;
  /** Points closer than this distance (scaled box) are not evaluated again (default 1e-3). */
  minSampleDistance?: number;
  /** Points to evaluate first. */
  initialPoints?: readonly (readonly number[])[];
  /** Stop when the objective is at most this value at a feasible point. */
  objectiveLimit?: number;
  /** Finish with `fmincon` from the best point (default `false`). */
  hybrid?: boolean;
  /** Seed of the random numbers (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set<string>([
  ...CONSTRAINT_KEYS.filter((k) => k !== 'nonlcon'),
  'maxFunctionEvaluations',
  'minSurrogatePoints',
  'minSampleDistance',
  'initialPoints',
  'objectiveLimit',
  'hybrid',
  'seed',
]);

/** Cubic radial basis interpolant with a linear tail; returns one value per output column. */
function fitSurrogate(
  points: readonly number[][],
  values: readonly number[][]
): ((x: readonly number[]) => number[]) | null {
  const m = points.length;
  const n = points[0].length;
  const size = m + n + 1;
  const K = Array.from({ length: size }, () => new Array<number>(size).fill(0));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < i; j++) {
      let d = 0;
      for (let k = 0; k < n; k++) d += (points[i][k] - points[j][k]) ** 2;
      K[i][j] = K[j][i] = d * Math.sqrt(d);
    }
    K[i][m] = K[m][i] = 1;
    for (let k = 0; k < n; k++) K[i][m + 1 + k] = K[m + 1 + k][i] = points[i][k];
  }
  const factors = factorDenseLu(K);
  if (!factors) return null;
  const outputs = values[0].length;
  const weights = Array.from({ length: outputs }, (_, o) =>
    solveDenseLu(
      factors,
      Array.from({ length: size }, (__, i) => (i < m ? values[i][o] : 0))
    )
  );
  if (!weights.every((w) => w.every(Number.isFinite))) return null;
  return (x) => {
    const out = weights.map((w) => {
      let s = w[m];
      for (let k = 0; k < n; k++) s += w[m + 1 + k] * x[k];
      return s;
    });
    for (let i = 0; i < m; i++) {
      let d = 0;
      for (let k = 0; k < n; k++) d += (x[k] - points[i][k]) ** 2;
      const r3 = d * Math.sqrt(d);
      for (let o = 0; o < outputs; o++) out[o] += weights[o][i] * r3;
    }
    return out;
  };
}

/** Cycle of weights between the surrogate value and the distance to known points. */
const WEIGHTS = [0.3, 0.5, 0.7, 0.95];
/** Points in one surrogate; the solve is cubic in this number. */
const MAX_MODEL_POINTS = 400;

/**
 * Global minimization of an expensive function in a box, as MATLAB `surrogateopt`.
 *
 * Each cycle evaluates quasirandom points, fits a cubic radial basis surrogate, and then adds
 * points near the incumbent that have a low surrogate value or lie far from known points. When
 * all new points come close to known ones, a new cycle starts.
 *
 * @param fun - Objective: a number, or `{ Fval, Ineq }` with constraints `Ineq ≤ 0` (see
 *   {@link packfcn}).
 * @param lb - Finite lower bounds.
 * @param ub - Finite upper bounds.
 * @param opts - Linear constraints, zero-based `intcon` and limits.
 * @returns Best feasible point. The method ends at its evaluation limit, so exit flag 0 is the
 *   normal end, as in MATLAB.
 * @throws {RangeError} For infinite bounds.
 * @example
 * surrogateopt((x) => (x[0] - 0.3) ** 2 + Math.abs(x[1]), [-1, -1], [1, 1], { hybrid: true }).x;
 */
export function surrogateopt(
  fun: (x: number[]) => number | PackedValue,
  lb: readonly number[],
  ub: readonly number[],
  opts: SurrogateoptOptions = {}
): SearchResult {
  const fn = 'surrogateopt';
  assertOptCallable(fn, fun, 'fun');
  assertKnownOptions(fn, opts, ALLOWED);
  if (!Array.isArray(lb) || !Array.isArray(ub) || lb.length === 0 || lb.length !== ub.length) {
    throw new RangeError(`${fn}: lb and ub must be non-empty arrays of equal length`);
  }
  const n = lb.length;
  const maxFev = readNumber(
    fn,
    'maxFunctionEvaluations',
    opts.maxFunctionEvaluations,
    Math.max(200, 50 * n),
    { min: 1, integer: true }
  );
  const minPoints = readNumber(
    fn,
    'minSurrogatePoints',
    opts.minSurrogatePoints,
    Math.max(20, 2 * n),
    { min: n + 1, integer: true }
  );
  const minDistance = readNumber(fn, 'minSampleDistance', opts.minSampleDistance, 1e-3, { min: 0 });
  const limit = readNumber(fn, 'objectiveLimit', opts.objectiveLimit, -Infinity);
  /** Values of one point, kept so that a polish step can ask for both parts. */
  let last: { key: string; v: { f: number; c: number[] } } | null = null;
  let feasibility = false;
  const call = (x: number[]): { f: number; c: number[] } => {
    const key = x.join();
    if (last?.key === key) return last.v;
    const r = fun(x.slice());
    const c =
      typeof r === 'object' && r !== null && r.Ineq !== undefined
        ? toNumberArray(fn, r.Ineq, 'Ineq').map((e) => (Number.isNaN(e) ? Infinity : e))
        : [];
    const f = typeof r === 'object' && r !== null ? r.Fval : r;
    if (f === undefined && c.length > 0) feasibility = true;
    else if (typeof f !== 'number') {
      throw new TypeError(`${fn}: fun must return a number or { Fval, Ineq }`);
    }
    last = { key, v: { f: f ?? 0, c } };
    return last.v;
  };
  const region = new SearchRegion(fn, n, {
    ...opts,
    lb,
    ub,
    nonlcon: (x) => ({ c: call(x).c }),
  });
  const box = region.requireFiniteBox();
  const width = box.map(([lo, hi]) => hi - lo);
  const scale = (x: readonly number[]): number[] =>
    x.map((v, j) => (width[j] > 0 ? (v - box[j][0]) / width[j] : 0));
  const rng = new SearchRandom(opts.seed);
  const objective = new SearchObjective(fn, (x) => call(x).f);
  const sequence = new Sobol(n, { scramble: true, seed: opts.seed ?? 0 });

  interface Sample {
    x: number[];
    u: number[];
    f: number;
    c: number[];
    v: number;
  }
  const evaluate = (x: number[]): Sample => {
    const f = objective.at(x);
    const { c } = call(x);
    return { x, u: scale(x), f, c, v: region.violation(x) };
  };
  const better = (a: Sample, b: Sample): boolean => (a.v === b.v ? a.f < b.f : a.v < b.v);
  let best: Sample | null = null;
  let exitflag = 0;
  let nit = 0;
  const record = (s: Sample): void => {
    if (best === null || better(s, best)) best = s;
    if (s.v === 0 && (s.f <= limit || (feasibility && s.c.length > 0))) exitflag = 10;
  };
  const open = (): boolean => exitflag === 0 && objective.nfev < maxFev;
  const distance = (u: readonly number[], list: readonly Sample[]): number =>
    Math.sqrt(
      list.reduce(
        (d, s) =>
          Math.min(
            d,
            u.reduce((t, v, j) => t + (v - s.u[j]) ** 2, 0)
          ),
        Infinity
      )
    );
  let queue = (opts.initialPoints ?? []).map((p) => {
    if (!Array.isArray(p) || p.length !== n) {
      throw new RangeError(`${fn}: every initial point needs ${n} coordinates`);
    }
    return region.repair(p);
  });
  while (open()) {
    // Construction phase.
    let samples: Sample[] = [];
    const add = (x: number[]): Sample => {
      const s = evaluate(x);
      samples.push(s);
      record(s);
      return s;
    };
    for (const x of queue) if (open()) add(x);
    queue = [];
    for (let tries = 0; samples.length < minPoints && tries < 20 * minPoints && open(); tries++) {
      const [u] = sequence.random(1);
      const x = region.repair(u.map((v, j) => box[j][0] + v * width[j]));
      if (distance(scale(x), samples) > minDistance / 10) add(x);
    }
    if (!open() || samples.length < n + 1) {
      if (samples.length < n + 1) break;
      continue;
    }
    // Adaptive phase.
    let incumbent = samples.reduce((a, s) => (better(s, a) ? s : a));
    let sigma = 0.2;
    let wins = 0;
    let losses = 0;
    const patience = Math.max(5, n);
    for (let step = 0; open(); step++) {
      nit++;
      if (samples.length > MAX_MODEL_POINTS) {
        const near = new Map(
          samples.map((s) => [s, s.u.reduce((t, v, j) => t + (v - incumbent.u[j]) ** 2, 0)])
        );
        samples = samples
          .sort((a, b) => near.get(a)! - near.get(b)!)
          .slice(0, MAX_MODEL_POINTS / 2);
      }
      // High values are cut at the median, which keeps the surrogate flat around poles.
      const finite = samples.map((s) => s.f).filter(Number.isFinite);
      const sorted = finite.sort((a, b) => a - b);
      const cap = sorted.length > 0 ? sorted[Math.floor(sorted.length / 2)] : 0;
      const outputs = samples.map((s) => [
        Math.min(s.f, cap),
        ...s.c.map((v) => (Number.isFinite(v) ? v : 1e3)),
      ]);
      const model = fitSurrogate(
        samples.map((s) => s.u),
        outputs
      );
      if (!model) break;
      const candidates: { x: number[]; s: number; v: number; d: number }[] = [];
      const count = Math.min(2000, 200 * n);
      for (let k = 0; k < count; k++) {
        const base = incumbent.x;
        const forced = rng.integer(n);
        const p = Math.min(1, 20 / n);
        const y =
          k % 10 === 9
            ? rng.point(box)
            : base.map((v, j) =>
                j === forced || rng.uniform() < p
                  ? v +
                    (region.integer[j] ? Math.max(sigma * width[j], 0.6) : sigma * width[j]) *
                      rng.normal()
                  : v
              );
        const x = region.repair(y);
        const u = scale(x);
        const d = distance(u, samples);
        if (d <= minDistance * Math.min(1, sigma)) continue;
        const [s, ...c] = model(u);
        candidates.push({ x, s, v: c.reduce((t, e) => t + Math.max(0, e), 0), d });
      }
      if (candidates.length === 0) break;
      const lowest = Math.min(...candidates.map((c) => c.v));
      const usable = candidates.filter((c) => c.v <= lowest + 1e-9);
      const span = (key: 's' | 'd'): ((c: { s: number; d: number }) => number) => {
        const all = usable.map((c) => c[key]);
        const lo = Math.min(...all);
        const hi = Math.max(...all);
        return (c) => (hi > lo ? (c[key] - lo) / (hi - lo) : 1);
      };
      const value = span('s');
      const far = span('d');
      const w = WEIGHTS[step % WEIGHTS.length];
      const merit = (c: { s: number; d: number }): number => w * value(c) + (1 - w) * (1 - far(c));
      const pick = usable.reduce((a, c) => (merit(c) < merit(a) ? c : a));
      const s = add(pick.x);
      if (better(s, incumbent)) {
        const enough =
          s.v < incumbent.v || incumbent.f - s.f > 1e-3 * Math.max(1e-12, Math.abs(incumbent.f));
        incumbent = s;
        if (enough) {
          wins++;
          losses = 0;
        } else losses++;
      } else {
        losses++;
        wins = 0;
      }
      if (wins >= 3) {
        sigma = Math.min(0.8, 2 * sigma);
        wins = 0;
      } else if (losses >= patience) {
        sigma /= 2;
        losses = 0;
        if (sigma < 1e-5) break;
      }
    }
  }
  const found = best as Sample | null;
  let x = found?.x ?? region.repair(box.map(([lo, hi]) => 0.5 * (lo + hi)));
  let value = found?.f ?? NaN;
  if (opts.hybrid && found && Number.isFinite(value)) {
    const r = region.polish(objective, x, value);
    x = r.x;
    value = r.fun;
  }
  const maxcv = region.violation(x);
  if (maxcv > 0) exitflag = -2;
  return Object.assign(
    new OptimizeResult({
      x,
      fun: maxcv > 0 ? NaN : value,
      success: maxcv === 0,
      status: maxcv > 0 ? -2 : 0,
      message:
        maxcv > 0
          ? 'No feasible point found'
          : exitflag === 10
            ? 'The objective limit or feasibility was reached'
            : 'The number of function evaluations reached maxFunctionEvaluations',
      nit,
      nfev: objective.nfev,
      maxcv,
      method: fn,
    }),
    { exitflag }
  );
}
