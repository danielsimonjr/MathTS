/**
 * DIRECT, the dividing rectangles method (Jones, Perttunen and Stuckman 1993), and its
 * locally biased form (Gablonsky and Kelley 2001), as `scipy.optimize.direct`.
 *
 * @packageDocumentation
 */

import { OptimizeResult } from '../optimize/results.js';
import { assertKnownOptions, assertOptCallable } from '../optimize/validation.js';
import { SearchObjective, readBox, readNumber, type SearchBounds } from './search-support.js';

/** Options of {@link direct}. */
export interface DirectOptions {
  /** Least relative improvement that a rectangle must promise (default 1e-4). */
  eps?: number;
  /** Limit on objective calls (default `1000 n`). */
  maxfun?: number;
  /** Iteration limit (default 1000). */
  maxiter?: number;
  /** Use the locally biased form (default true). */
  locallyBiased?: boolean;
  /** Known minimum; the search stops within `fMinRtol` of it. */
  fMin?: number;
  /** Relative distance to `fMin` that stops the search (default 1e-4). */
  fMinRtol?: number;
  /** Stop when the best rectangle's volume falls below this share of the box (default 1e-16). */
  volTol?: number;
  /**
   * Stop when the best rectangle's size falls below this value (default 1e-6): half its
   * longest side in the unit cube for the biased form, half its diagonal otherwise.
   */
  lenTol?: number;
  /** Called with the best point after each iteration. */
  callback?: (x: number[]) => void;
}

const ALLOWED = new Set([
  'eps',
  'maxfun',
  'maxiter',
  'locallyBiased',
  'fMin',
  'fMinRtol',
  'volTol',
  'lenTol',
  'callback',
]);

interface Rectangle {
  center: number[];
  f: number;
  /** Side `i` has length `3^-levels[i]`. */
  levels: number[];
}

/**
 * Global minimization in a box by dividing rectangles. The method is deterministic: it needs
 * no start point and no random numbers.
 *
 * @param f - Objective.
 * @param bounds - Finite search box.
 * @param opts - Limits and tolerances.
 * @returns Best point found. `success` means that a tolerance (`fMin`, `volTol` or `lenTol`)
 *   stopped the search, not a limit.
 * @example
 * direct((x) => (x[0] - 1) ** 2 + (x[1] + 0.5) ** 2, [[-4, 4], [-4, 4]]).x; // [1, -0.5]
 */
export function direct(
  f: (x: number[]) => number,
  bounds: SearchBounds,
  opts: DirectOptions = {}
): OptimizeResult {
  const fn = 'direct';
  assertOptCallable(fn, f, 'f');
  assertKnownOptions(fn, opts, ALLOWED);
  const box = readBox(fn, bounds);
  const n = box.length;
  if (box.some(([lo, hi]) => lo === hi)) {
    throw new RangeError(`${fn}: every lower bound must be below its upper bound`);
  }
  const eps = readNumber(fn, 'eps', opts.eps, 1e-4, { min: 0 });
  const maxfun = readNumber(fn, 'maxfun', opts.maxfun, 1000 * n, { min: 1 });
  const maxiter = readNumber(fn, 'maxiter', opts.maxiter, 1000, { min: 1, integer: true });
  const fMinRtol = readNumber(fn, 'fMinRtol', opts.fMinRtol, 1e-4, { min: 0, max: 1 });
  const volTol = readNumber(fn, 'volTol', opts.volTol, 1e-16, { min: 0, max: 1 });
  const lenTol = readNumber(fn, 'lenTol', opts.lenTol, 1e-6, { min: 0, max: 1 });
  const biased = opts.locallyBiased ?? true;
  const fMin = readNumber(fn, 'fMin', opts.fMin, -Infinity);
  if (opts.callback !== undefined) assertOptCallable(fn, opts.callback, 'callback');

  const objective = new SearchObjective(fn, f);
  const toBox = (u: readonly number[]): number[] =>
    u.map((v, i) => box[i][0] + v * (box[i][1] - box[i][0]));
  const at = (u: number[]): number => objective.at(toBox(u));
  const size = (levels: readonly number[]): number =>
    biased
      ? 0.5 * 3 ** -Math.min(...levels)
      : 0.5 * Math.sqrt(levels.reduce((s, l) => s + 9 ** -l, 0));

  const center = new Array<number>(n).fill(0.5);
  let best: Rectangle = { center, f: at(center), levels: new Array<number>(n).fill(0) };
  /** Rectangles by size; each list is sorted when it is used. */
  const groups = new Map<number, Rectangle[]>();
  const put = (r: Rectangle): void => {
    // The sum of 9^-l depends on the order of addition; the key uses sorted levels.
    const key = size(r.levels.slice().sort((a, b) => a - b));
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  };
  put(best);
  const finish = (nit: number, success: boolean, status: number, message: string): OptimizeResult =>
    new OptimizeResult({
      x: toBox(best.center),
      fun: best.f,
      success,
      status,
      message,
      nit,
      nfev: objective.nfev,
      method: fn,
    });
  const reached = (): boolean =>
    fMin !== -Infinity && best.f - fMin <= fMinRtol * (fMin === 0 ? 1 : Math.abs(fMin));

  for (let iter = 1; iter <= maxiter; iter++) {
    // The lowest rectangle of each size, then the lower right hull of (size, value).
    const lowest = [...groups.entries()]
      .map(([d, list]) => {
        let k = 0;
        for (let i = 1; i < list.length; i++) if (list[i].f < list[k].f) k = i;
        return { d, f: list[k].f, list };
      })
      .sort((a, b) => a.d - b.d);
    const bestSize = lowest.reduce((d, g) => (g.f <= best.f ? g.d : d), 0);
    const hull: typeof lowest = [];
    for (const g of lowest) {
      if (g.d < bestSize) continue;
      while (hull.length > 0) {
        const last = hull[hull.length - 1];
        const before = hull[hull.length - 2];
        if (
          last.f >= g.f ||
          (before &&
            (last.f - before.f) * (g.d - before.d) >= (g.f - before.f) * (last.d - before.d))
        ) {
          hull.pop();
        } else break;
      }
      hull.push(g);
    }
    const chosen = hull.filter((g, i) => {
      const next = hull[i + 1];
      if (!next || !Number.isFinite(next.f)) return true;
      const slope = (next.f - g.f) / (next.d - g.d);
      return g.f - slope * g.d <= best.f - eps * Math.abs(best.f);
    });
    const picked: Rectangle[] = [];
    for (const g of chosen) {
      // The original method divides every rectangle that ties; the biased form divides one.
      const take = biased ? 1 : Infinity;
      const keep: Rectangle[] = [];
      let taken = 0;
      for (const r of g.list) {
        if (r.f === g.f && taken < take) {
          picked.push(r);
          taken++;
        } else keep.push(r);
      }
      if (keep.length > 0) groups.set(g.d, keep);
      else groups.delete(g.d);
    }

    for (let q = 0; q < picked.length; q++) {
      const r = picked[q];
      const longest = Math.min(...r.levels);
      const sides = r.levels.flatMap((l, i) => (l === longest ? [i] : []));
      const third = 3 ** -(longest + 1);
      const samples = sides.map((i) => {
        const shift = (s: number): number[] => r.center.map((v, k) => (k === i ? v + s : v));
        const lo = shift(-third);
        const hi = shift(third);
        return { i, lo, hi, fLo: at(lo), fHi: at(hi) };
      });
      samples.sort((a, b) => Math.min(a.fLo, a.fHi) - Math.min(b.fLo, b.fHi));
      const levels = r.levels.slice();
      for (const s of samples) {
        levels[s.i]++;
        for (const [c, v] of [
          [s.lo, s.fLo],
          [s.hi, s.fHi],
        ] as const) {
          const child = { center: c, f: v, levels: levels.slice() };
          put(child);
          if (v < best.f) best = child;
        }
      }
      r.levels = levels;
      put(r);
      if (reached()) {
        picked.slice(q + 1).forEach(put);
        return finish(iter, true, 3, `The best function value found is within ${fMinRtol} of fMin`);
      }
      if (objective.nfev >= maxfun) {
        return finish(iter, false, 1, 'Number of function evaluations done is larger than maxfun');
      }
    }
    opts.callback?.(toBox(best.center));
    const volume = 3 ** -best.levels.reduce((s, l) => s + l, 0);
    if (volume <= volTol) {
      return finish(iter, true, 4, 'The volume of the best rectangle is below volTol');
    }
    if (size(best.levels) <= lenTol) {
      return finish(iter, true, 5, 'The size of the best rectangle is below lenTol');
    }
  }
  return finish(maxiter, false, 2, 'Number of iterations is larger than maxiter');
}
