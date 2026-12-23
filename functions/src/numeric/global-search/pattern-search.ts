/**
 * Pattern search with linear and nonlinear constraints, as MATLAB `patternsearch`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import {
  assertKnownOptions,
  assertOptCallable,
  assertOptFiniteVector,
} from '../optimize/validation.js';
import type { SearchResult } from './particle-swarm.js';
import {
  CONSTRAINT_KEYS,
  SearchObjective,
  SearchRandom,
  SearchRegion,
  readNumber,
  type SearchConstraintFields,
} from './search-support.js';

/** Options of {@link patternsearch}. */
export interface PatternsearchOptions extends Omit<SearchConstraintFields, 'intcon'> {
  /**
   * Poll directions: `±eᵢ` (`'GPSPositiveBasis2N'`, default), `eᵢ` and `-Σeᵢ`
   * (`'GPSPositiveBasisNp1'`), or a random basis per iteration (`'MADSPositiveBasis2N'`).
   */
  pollMethod?: 'GPSPositiveBasis2N' | 'GPSPositiveBasisNp1' | 'MADSPositiveBasis2N';
  /** Evaluate every poll point and take the best one (default `false`: take the first better one). */
  completePoll?: boolean;
  /** First mesh size (default 1). */
  initialMeshSize?: number;
  /** Largest mesh size (default `Infinity`). */
  maxMeshSize?: number;
  /** Mesh size that ends the search (default 1e-6). */
  meshTolerance?: number;
  /** Mesh factor after a successful poll (default 2). */
  meshExpansionFactor?: number;
  /** Mesh factor after a failed poll (default 0.5). */
  meshContractionFactor?: number;
  /** Iteration limit (default `100 · n`; it applies to each stage with nonlinear constraints). */
  maxIterations?: number;
  /** Limit on objective calls (default `2000 · n`; `Infinity` for none). */
  maxFunctionEvaluations?: number;
  /** Seed of the random basis (default 0). */
  seed?: number | string;
}

const ALLOWED = new Set<string>([
  ...CONSTRAINT_KEYS.filter((k) => k !== 'intcon'),
  'pollMethod',
  'completePoll',
  'initialMeshSize',
  'maxMeshSize',
  'meshTolerance',
  'meshExpansionFactor',
  'meshContractionFactor',
  'maxIterations',
  'maxFunctionEvaluations',
  'seed',
]);

const dotOf = (a: readonly number[], b: readonly number[]): number =>
  a.reduce((s, v, i) => s + v * b[i], 0);

/**
 * Generators of the cone of directions that stay inside the active linear constraints
 * (Lewis and Torczon 2000), or null when the active rows are linearly dependent.
 *
 * @param rows - Active rows `r · d ≤ 0`; the first `equalities` of them are `r · d = 0`.
 */
function tangentGenerators(
  rows: readonly number[][],
  equalities: number,
  n: number
): number[][] | null {
  const basis: number[][] = [];
  const reduce = (v: readonly number[]): { v: number[]; size: number } => {
    let w = v.slice();
    for (let pass = 0; pass < 2; pass++) {
      for (const b of basis) {
        const t = dotOf(w, b);
        w = w.map((e, i) => e - t * b[i]);
      }
    }
    return { v: w, size: Math.hypot(...w) };
  };
  for (const r of rows) {
    const { v, size } = reduce(r);
    if (size < 1e-10 * Math.hypot(...r)) return null;
    basis.push(v.map((e) => e / size));
  }
  const m = rows.length;
  const out: number[][] = [];
  // For each inequality: the direction that leaves it and stays on the others.
  for (let k = equalities; k < m; k++) {
    const others = rows.filter((_, i) => i !== k);
    const saved = basis.splice(0, basis.length);
    for (const r of others) {
      const { v, size } = reduce(r);
      basis.push(v.map((e) => e / size));
    }
    const { v, size } = reduce(rows[k]);
    out.push(v.map((e) => -e / size));
    basis.splice(0, basis.length, ...saved);
  }
  for (let j = 0; j < n && basis.length < n; j++) {
    const { v, size } = reduce(Array.from({ length: n }, (_, i) => (i === j ? 1 : 0)));
    if (size < 1e-6) continue;
    const u = v.map((e) => e / size);
    basis.push(u);
    out.push(
      u,
      u.map((e) => -e)
    );
  }
  return out;
}

/** Random basis of mesh directions: a permuted lower triangular matrix with `±1` diagonal. */
function randomBasis(n: number, rng: SearchRandom, mesh: number): number[][] {
  const reach = Math.max(1, Math.floor(1 / Math.sqrt(Math.min(1, mesh))));
  const rows = rng.permutation(n);
  const cols = rng.permutation(n);
  const M = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      M[rows[i]][cols[j]] =
        i === j ? (rng.uniform() < 0.5 ? reach : -reach) : rng.integer(2 * reach - 1) - reach + 1;
    }
  }
  return cols.map((_, j) => rows.map((__, i) => M[i][j] / reach));
}

/**
 * Minimize a function without derivatives by polling a mesh, as MATLAB
 * `patternsearch(fun, x0, A, b, Aeq, beq, lb, ub, nonlcon)`.
 *
 * Every point meets the bounds and the linear constraints; near them the poll follows the
 * tangent directions. Nonlinear constraints use an augmented Lagrangian (Conn, Gould and
 * Toint 1991) around the bound and linearly constrained search.
 *
 * @param fun - Objective; `NaN` counts as `Infinity`.
 * @param x0 - Start point.
 * @param opts - Constraints, poll and mesh settings.
 * @returns Best point. Exit flag 1 means that the mesh reached `meshTolerance`.
 * @throws TypeError For an unknown option.
 * @example
 * patternsearch((x) => Math.abs(x[0] - 1) + Math.abs(x[1] + 2), [0, 0]).x; // [1, -2]
 */
export function patternsearch(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: PatternsearchOptions = {}
): SearchResult {
  const fn = 'patternsearch';
  assertOptCallable(fn, fun, 'fun');
  assertKnownOptions(fn, opts, ALLOWED);
  const start = assertOptFiniteVector(fn, x0, 'x0');
  const n = start.length;
  if (n === 0) throw new RangeError(`${fn}: x0 must have at least one coordinate`);
  const poll = opts.pollMethod ?? 'GPSPositiveBasis2N';
  if (!['GPSPositiveBasis2N', 'GPSPositiveBasisNp1', 'MADSPositiveBasis2N'].includes(poll)) {
    throw new TypeError(`${fn}: unknown pollMethod "${String(poll)}"`);
  }
  const mesh0 = readNumber(fn, 'initialMeshSize', opts.initialMeshSize, 1, { min: 0, open: true });
  const meshMax = readNumber(fn, 'maxMeshSize', opts.maxMeshSize, Infinity, { min: 0 });
  const meshTol = readNumber(fn, 'meshTolerance', opts.meshTolerance, 1e-6, { min: 0, open: true });
  const grow = readNumber(fn, 'meshExpansionFactor', opts.meshExpansionFactor, 2, { min: 1 });
  const shrink = readNumber(fn, 'meshContractionFactor', opts.meshContractionFactor, 0.5, {
    min: 0,
    max: 1,
    open: true,
  });
  const maxIter = readNumber(fn, 'maxIterations', opts.maxIterations, 100 * n, { min: 0 });
  const maxFev = readNumber(fn, 'maxFunctionEvaluations', opts.maxFunctionEvaluations, 2000 * n, {
    min: 1,
  });
  const region = new SearchRegion(fn, n, opts);
  const { A, b, Aeq, lb, ub } = region.linear;
  const objective = new SearchObjective(fn, fun);
  const rng = new SearchRandom(opts.seed);
  const complete = opts.completePoll ?? false;
  const unit = (j: number, s: number): number[] =>
    Array.from({ length: n }, (_, i) => (i === j ? s : 0));

  const directions = (x: readonly number[], mesh: number): number[][] => {
    let base: number[][];
    if (poll === 'GPSPositiveBasisNp1') {
      base = [...x.map((_, j) => unit(j, 1)), x.map(() => -1)];
    } else if (poll === 'MADSPositiveBasis2N') {
      base = randomBasis(n, rng, mesh).flatMap((d) => [d, d.map((v) => 0 - v)]);
    } else base = x.flatMap((_, j) => [unit(j, 1), unit(j, -1)]);
    if (A.length + Aeq.length === 0) return base;
    // Constraints closer than one mesh step are treated as active.
    const active = [
      ...Aeq,
      ...A.filter((r, i) => b[i] - dotOf(r, x) <= mesh * Math.hypot(...r)),
      ...x.flatMap((v, j) => (v - lb[j] <= mesh ? [unit(j, -1)] : [])),
      ...x.flatMap((v, j) => (ub[j] - v <= mesh ? [unit(j, 1)] : [])),
    ];
    if (active.length === 0) return base;
    const cone = active.length <= n ? tangentGenerators(active, Aeq.length, n) : null;
    return cone ? [...cone, ...base] : base;
  };

  /** One bound and linearly constrained search. */
  const search = (
    f: (x: readonly number[]) => number,
    from: number[],
    tolerance: number
  ): { x: number[]; fun: number; converged: boolean; nit: number } => {
    let x = region.repair(from);
    let fx = f(x);
    let mesh = Math.min(mesh0, meshMax);
    let nit = 0;
    let last: number[] | null = null;
    while (mesh >= tolerance && nit < maxIter && objective.nfev < maxFev) {
      nit++;
      const list = directions(x, mesh);
      if (last) list.unshift(last);
      let next: number[] | null = null;
      let value = fx;
      let direction: number[] | null = null;
      for (const d of list) {
        const y = region.repair(x.map((v, i) => v + mesh * d[i]));
        if (y.every((v, i) => v === x[i])) continue;
        const fy = f(y);
        if (fy < value) {
          next = y;
          value = fy;
          direction = d;
          if (!complete) break;
        }
        if (objective.nfev >= maxFev) break;
      }
      if (next) {
        x = next;
        fx = value;
        last = direction;
        mesh = Math.min(meshMax, mesh * grow);
      } else {
        last = null;
        mesh *= shrink;
      }
    }
    return { x, fun: fx, converged: mesh < tolerance, nit };
  };

  let r = { x: start, fun: NaN, converged: false, nit: 0 };
  const sample = region.nonlinear(region.repair(start));
  const m = sample.c.length;
  if (m + sample.ceq.length === 0) r = search(objective.at, start, meshTol);
  else {
    const multipliers = new Array<number>(m + sample.ceq.length).fill(0);
    let penalty = 10;
    let worst = Infinity;
    let x = start;
    let nit = 0;
    for (let stage = 0; stage < 40 && objective.nfev < maxFev; stage++) {
      const lam = multipliers.slice();
      const mu = penalty;
      const augmented = (p: readonly number[]): number => {
        const { c, ceq } = region.nonlinear(p);
        let s = 0;
        c.forEach((v, i) => {
          const t = Math.max(0, lam[i] + mu * v);
          s += (t * t - lam[i] * lam[i]) / (2 * mu);
        });
        ceq.forEach((v, i) => (s += lam[m + i] * v + 0.5 * mu * v * v));
        return Number.isNaN(s) ? Infinity : objective.at(p) + s;
      };
      const tolerance = Math.max(meshTol, 1e-2 * 0.1 ** stage);
      const step = search(augmented, x, tolerance);
      nit += step.nit;
      x = step.x;
      const { c, ceq } = region.nonlinear(x);
      let next = 0;
      c.forEach((v, i) => {
        next = Math.max(next, Math.abs(Math.max(v, -lam[i] / mu)));
        multipliers[i] = Math.max(0, lam[i] + mu * v);
      });
      ceq.forEach((v, i) => {
        next = Math.max(next, Math.abs(v));
        multipliers[m + i] = lam[m + i] + mu * v;
      });
      const done = next <= region.tolerance && tolerance <= meshTol && step.converged;
      r = { x, fun: objective.at(x), converged: done, nit };
      if (done) break;
      if (next > 0.25 * worst) penalty *= 4;
      worst = Math.min(worst, next);
    }
  }
  const maxcv = region.violation(r.x);
  const exitflag = maxcv > 0 ? -2 : r.converged ? 1 : 0;
  return Object.assign(
    new OptimizeResult({
      x: r.x,
      fun: r.fun,
      success: exitflag === 1,
      status: exitflag === 1 ? 0 : exitflag === 0 ? 1 : -2,
      message:
        exitflag === 1
          ? 'Mesh size is less than meshTolerance'
          : exitflag === -2
            ? 'No feasible point found'
            : 'Maximum number of iterations or function evaluations exceeded',
      nit: r.nit,
      nfev: objective.nfev,
      maxcv,
      method: fn,
    }),
    { exitflag }
  );
}
