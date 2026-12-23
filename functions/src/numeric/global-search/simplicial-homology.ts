/**
 * Simplicial homology global optimization (Endres, Sandrock and Focke 2018), as
 * `scipy.optimize.shgo`.
 *
 * @packageDocumentation
 */

import { Delaunay } from '@danielsimonjr/mathts-geometry';
import { Halton, Sobol } from '@danielsimonjr/mathts-statistics/internal/analysis';
import type { ConstraintInput } from '../optimize/constraint-objects.js';
import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import {
  SearchConstraints,
  SearchObjective,
  localSearch,
  readBox,
  readNumber,
  type LocalSearchOptions,
  type SearchBounds,
} from './search-support.js';

/** Options of {@link shgo}. */
export interface ShgoOptions {
  /** Constraints; infeasible vertices do not enter the complex. */
  constraints?: ConstraintInput | readonly ConstraintInput[];
  /**
   * Sampling: `'simplicial'` (default) triangulates a regular grid of the box; `'halton'` and
   * `'sobol'` triangulate a point sequence (Delaunay).
   */
  samplingMethod?: 'simplicial' | 'halton' | 'sobol';
  /** Vertices to sample per iteration (default 100; 128 for `'sobol'`). */
  n?: number;
  /** Refinement iterations (default 1). */
  iters?: number;
  /** Settings of the local minimizer; bounds and constraints are added. */
  minimizerOptions?: Omit<LocalSearchOptions, 'bounds' | 'constraints'>;
  /** Known minimum; refinement stops within `fTol` of it. */
  fMin?: number;
  /** Relative distance to `fMin` (default 1e-4). */
  fTol?: number;
  /** Seed of the scrambled sequences (default 0). */
  seed?: number | string;
  /** Called after each iteration with the best local minimum so far. */
  callback?: (x: number[]) => void;
}

/** Result of {@link shgo}: the global minimum with every local minimum found, best first. */
export interface ShgoResult extends OptimizeResult {
  /** All local minima, sorted by value. */
  xl: number[][];
  /** Values at `xl`. */
  funl: number[];
  /** Vertices whose neighbours are all higher; each one started a local search. */
  minimizerPool: number[][];
  /** Objective calls of the local searches. */
  nlfev: number;
}

const ALLOWED = new Set([
  'constraints',
  'samplingMethod',
  'n',
  'iters',
  'minimizerOptions',
  'fMin',
  'fTol',
  'seed',
  'callback',
]);

/** Vertices of a triangulation with their neighbours. */
interface Complex {
  points: number[][];
  neighbors: number[][];
}

/**
 * Kuhn (Freudenthal) triangulation of a grid with `k` cells per side: vertices `u` and `v` are
 * joined when `v - u` has entries of only 0 and 1, or of only 0 and -1.
 */
function gridComplex(n: number, k: number): Complex {
  const side = k + 1;
  const count = side ** n;
  const strides = Array.from({ length: n }, (_, d) => side ** (n - 1 - d));
  const points: number[][] = [];
  const neighbors: number[][] = [];
  for (let v = 0; v < count; v++) {
    const idx = strides.map((s) => Math.floor(v / s) % side);
    points.push(idx.map((i) => i / k));
    const list: number[] = [];
    for (let mask = 1; mask < 2 ** n; mask++) {
      let up = true;
      let down = true;
      let offset = 0;
      for (let d = 0; d < n; d++) {
        if (!((mask >> d) & 1)) continue;
        offset += strides[d];
        if (idx[d] === k) up = false;
        if (idx[d] === 0) down = false;
      }
      if (up) list.push(v + offset);
      if (down) list.push(v - offset);
    }
    neighbors.push(list);
  }
  return { points, neighbors };
}

/** Delaunay complex of points in the unit cube. */
function sampledComplex(points: number[][]): Complex {
  if (points[0].length === 1) {
    const order = points.map((_, i) => i).sort((a, b) => points[a][0] - points[b][0]);
    const neighbors: number[][] = points.map(() => []);
    for (let i = 0; i + 1 < order.length; i++) {
      neighbors[order[i]].push(order[i + 1]);
      neighbors[order[i + 1]].push(order[i]);
    }
    return { points, neighbors };
  }
  const { indptr, indices } = new Delaunay(points).vertex_neighbor_vertices;
  return { points, neighbors: points.map((_, i) => indices.slice(indptr[i], indptr[i + 1])) };
}

/**
 * Find the global minimum and the other local minima of a function in a box.
 *
 * The method samples the box, builds a simplicial complex on the sample, and starts one local
 * search from every vertex that is lower than all its neighbours. When the sampling resolves
 * the objective, each local minimum in the interior has such a vertex.
 *
 * @param f - Objective.
 * @param bounds - Finite search box.
 * @param opts - Constraints, sampling and local search.
 * @returns The global minimum, the list of local minima and the start vertices.
 * @throws {RangeError} For an invalid box, or a dimension that the sampling cannot handle.
 * @example
 * shgo((x) => (x[0] ** 2 - 1) ** 2 + 0.1 * x[0], [[-2, 2]]).xl; // [[-1.012…], [0.987…]]
 */
export function shgo(
  f: (x: number[]) => number,
  bounds: SearchBounds,
  opts: ShgoOptions = {}
): ShgoResult {
  const fn = 'shgo';
  assertOptCallable(fn, f, 'f');
  assertKnownOptions(fn, opts, ALLOWED);
  const box = readBox(fn, bounds);
  const n = box.length;
  const method = opts.samplingMethod ?? 'simplicial';
  if (method !== 'simplicial' && method !== 'halton' && method !== 'sobol') {
    throw new TypeError(`${fn}: unknown samplingMethod "${String(method)}"`);
  }
  if (method === 'simplicial' && n > 10) {
    throw new RangeError(`${fn}: 'simplicial' sampling supports at most 10 variables; use 'sobol'`);
  }
  const size = readNumber(fn, 'n', opts.n, method === 'sobol' ? 128 : 100, {
    min: n + 2,
    integer: true,
  });
  const iters = readNumber(fn, 'iters', opts.iters, 1, { min: 1, integer: true });
  const fMin = readNumber(fn, 'fMin', opts.fMin, -Infinity);
  const fTol = readNumber(fn, 'fTol', opts.fTol, 1e-4, { min: 0 });
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');
  const objective = new SearchObjective(fn, f);
  const toBox = (u: number[]): number[] => u.map((v, i) => box[i][0] + v * (box[i][1] - box[i][0]));
  const constraints = new SearchConstraints(
    opts.constraints,
    box.map(([lo, hi]) => 0.5 * (lo + hi))
  );
  const engine =
    method === 'simplicial'
      ? null
      : new (method === 'sobol' ? Sobol : Halton)(n, {
          scramble: opts.seed !== undefined,
          seed: opts.seed ?? 0,
        });

  const cache = new Map<string, number>();
  const valueAt = (x: number[]): number => {
    const key = x.join();
    let v = cache.get(key);
    if (v === undefined) {
      v = constraints.violation(x) > 0 ? Infinity : objective.at(x);
      cache.set(key, v);
    }
    return v;
  };
  const started = new Set<string>();
  const pool: number[][] = [];
  const minima: { x: number[]; f: number }[] = [];
  let sample: number[][] = [];
  let nlfev = 0;
  let nit = 0;
  let feasible = 0;
  for (let it = 1; it <= iters; it++) {
    nit = it;
    let complex: Complex;
    if (engine) {
      sample = [...sample, ...engine.random(size)];
      complex = sampledComplex(sample);
    } else {
      // The grid with at least `size` vertices; each iteration halves the cells.
      const cells = Math.max(2, Math.ceil(size ** (1 / n) - 1 - 1e-9)) * 2 ** (it - 1);
      if ((cells + 1) ** n > 2e6) {
        throw new RangeError(`${fn}: the grid would have more than 2e6 vertices`);
      }
      complex = gridComplex(n, cells);
    }
    const xs = complex.points.map(toBox);
    const fs = xs.map(valueAt);
    feasible = fs.reduce((k, v) => k + (v < Infinity ? 1 : 0), 0);
    // A plateau vertex counts when no neighbour is lower and none that ties was taken.
    const taken = new Set<number>();
    const starts: number[] = [];
    complex.neighbors.forEach((list, i) => {
      if (fs[i] === Infinity) return;
      if (list.some((j) => fs[j] < fs[i] || (fs[j] === fs[i] && taken.has(j)))) return;
      taken.add(i);
      starts.push(i);
    });
    starts.sort((a, b) => fs[a] - fs[b]);
    for (const i of starts) {
      const key = xs[i].join();
      if (started.has(key)) continue;
      started.add(key);
      pool.push(xs[i]);
      const before = objective.nfev;
      const r = localSearch(objective, xs[i], {
        ...opts.minimizerOptions,
        bounds: box,
        ...(constraints.list.length > 0 ? { constraints: constraints.list } : {}),
      });
      nlfev += objective.nfev - before;
      const ok =
        Number.isFinite(r.fun) &&
        r.x.every((v, j) => v >= box[j][0] - 1e-9 && v <= box[j][1] + 1e-9) &&
        constraints.violation(r.x) <= 1e-6;
      const found = ok && r.fun <= fs[i] ? { x: r.x, f: r.fun } : { x: xs[i], f: fs[i] };
      const same = minima.find((m) =>
        m.x.every((v, j) => Math.abs(v - found.x[j]) <= 1e-5 * (box[j][1] - box[j][0]))
      );
      if (!same) minima.push(found);
      else if (found.f < same.f) Object.assign(same, found);
    }
    minima.sort((a, b) => a.f - b.f);
    if (minima.length > 0) opts.callback?.(minima[0].x.slice());
    if (
      fMin !== -Infinity &&
      minima.length > 0 &&
      minima[0].f - fMin <= fTol * (fMin === 0 ? 1 : Math.abs(fMin))
    ) {
      break;
    }
  }
  const best = minima[0];
  return Object.assign(
    new OptimizeResult({
      x: best ? best.x : box.map(() => NaN),
      fun: best ? best.f : NaN,
      success: best !== undefined,
      status: best ? 0 : 2,
      message: best
        ? 'Optimization terminated successfully.'
        : feasible === 0
          ? 'No sampled point is feasible; increase n or iters'
          : 'No local minimum was found',
      nit,
      nfev: objective.nfev,
      maxcv: best ? constraints.violation(best.x) : NaN,
      method: fn,
    }),
    {
      xl: minima.map((m) => m.x),
      funl: minima.map((m) => m.f),
      minimizerPool: pool,
      nlfev,
    }
  );
}
