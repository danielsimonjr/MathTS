/**
 * Exhaustive search on a grid, as `scipy.optimize.brute`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import { SearchObjective, localSearch, readNumber } from './search-support.js';

/**
 * Grid of one variable: `[lo, hi]` gives `Ns` points with both ends, and
 * `{ start, stop, step }` gives `start, start + step, …` below `stop`, as a Python slice.
 */
export type GridRange =
  | readonly [number, number]
  | { readonly start: number; readonly stop: number; readonly step: number };

/** Options of {@link brute}. */
export interface BruteOptions {
  /** Grid points per `[lo, hi]` range (default 20). */
  Ns?: number;
  /**
   * Local search from the best grid point: `'Nelder-Mead'` (default), a function that returns
   * the improved point, or `null` for none.
   */
  finish?: 'Nelder-Mead' | ((f: (x: number[]) => number, x: number[]) => number[]) | null;
}

/** Result of {@link brute}: the fields shared by all optimizers, with the grid. */
export interface BruteResult extends OptimizeResult {
  /** Grid coordinates of each variable. */
  axes: number[][];
  /** Objective on the grid, last variable fastest. */
  values: number[];
}

/**
 * Minimize a function over a grid, with an optional local search from the best grid point.
 *
 * @param f - Objective.
 * @param ranges - One {@link GridRange} per variable.
 * @param opts - Grid size and final search.
 * @returns Optimum, grid axes and grid values.
 * @throws {RangeError} For an empty range or a grid of more than 10⁷ points.
 * @example
 * brute((x) => (x[0] - 0.3) ** 2, [[0, 1]], { Ns: 5, finish: null }).x; // [0.25]
 */
export function brute(
  f: (x: number[]) => number,
  ranges: readonly GridRange[],
  opts: BruteOptions = {}
): BruteResult {
  const fn = 'brute';
  assertOptCallable(fn, f, 'f');
  assertKnownOptions(fn, opts, new Set(['Ns', 'finish']));
  const Ns = readNumber(fn, 'Ns', opts.Ns, 20, { min: 1, integer: true });
  if (!Array.isArray(ranges) || ranges.length === 0) {
    throw new TypeError(`${fn}: ranges must be a non-empty array`);
  }
  const finite = (v: unknown, label: string): number => {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`${fn}: ${label} must be a finite number`);
    }
    return v;
  };
  const axes = ranges.map((r: GridRange, i) => {
    if (Array.isArray(r)) {
      if (r.length !== 2) throw new RangeError(`${fn}: ranges[${i}] must be [lo, hi]`);
      const lo = finite(r[0], `ranges[${i}][0]`);
      const hi = finite(r[1], `ranges[${i}][1]`);
      return Array.from({ length: Ns }, (_, k) =>
        k === Ns - 1 && Ns > 1 ? hi : lo + (k * (hi - lo)) / Math.max(1, Ns - 1)
      );
    }
    const { start, stop, step } = r as { start: number; stop: number; step: number };
    finite(start, `ranges[${i}].start`);
    finite(stop, `ranges[${i}].stop`);
    if (finite(step, `ranges[${i}].step`) === 0) {
      throw new RangeError(`${fn}: ranges[${i}].step must not be 0`);
    }
    const count = Math.max(0, Math.ceil((stop - start) / step));
    if (count === 0) throw new RangeError(`${fn}: ranges[${i}] holds no grid point`);
    if (count > 1e7) throw new RangeError(`${fn}: the grid has more than 1e7 points`);
    return Array.from({ length: count }, (_, k) => start + k * step);
  });
  const total = axes.reduce((p, a) => p * a.length, 1);
  if (total > 1e7) throw new RangeError(`${fn}: the grid has more than 1e7 points`);
  const objective = new SearchObjective(fn, f);
  const values = new Array<number>(total);
  const index = new Array<number>(axes.length).fill(0);
  let best = 0;
  let bestX: number[] = [];
  for (let k = 0; k < total; k++) {
    const x = index.map((i, d) => axes[d][i]);
    values[k] = objective.at(x);
    if (k === 0 || values[k] < values[best]) {
      best = k;
      bestX = x;
    }
    for (let d = axes.length - 1; d >= 0; d--) {
      if (++index[d] < axes[d].length) break;
      index[d] = 0;
    }
  }
  let x = bestX;
  let fun = values[best];
  let success = Number.isFinite(fun);
  let message = 'Grid search finished';
  const { finish = 'Nelder-Mead' } = opts;
  if (finish === 'Nelder-Mead' && success) {
    const r = localSearch(objective, bestX, {
      method: 'Nelder-Mead',
      tol: 1e-12,
      maxIter: 1000 * bestX.length,
    });
    success = r.success;
    if (r.fun <= fun) ({ x, fun } = r);
    if (!success) message = 'The final search stopped at its iteration limit';
  } else if (typeof finish === 'function') {
    const y = finish((p) => objective.at(p), bestX.slice());
    if (!Array.isArray(y) || y.length !== bestX.length) {
      throw new TypeError(`${fn}: finish must return a point with ${bestX.length} coordinates`);
    }
    const v = objective.at(y);
    if (v <= fun) [x, fun] = [y, v];
  } else if (finish !== null && finish !== 'Nelder-Mead') {
    throw new TypeError(`${fn}: finish must be 'Nelder-Mead', a function or null`);
  }
  const result = new OptimizeResult({
    x,
    fun,
    success,
    status: success ? 0 : 1,
    message,
    nit: 1,
    nfev: objective.nfev,
    method: fn,
  });
  return Object.assign(result, { axes, values });
}
