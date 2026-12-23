/**
 * Shared engine of the scattered-data smoothing splines on a rectangle and on
 * the sphere (Dierckx FITPACK `surfit` and `sphere`).
 *
 * @internal
 */

import { BandTriangle, solveSmoothingParameter } from './banded-givens.js';
import { SMOOTHING_MAX_ITERATIONS, SMOOTHING_TOLERANCE } from './smoothing-core.js';

/** Consecutive nonzero entries of one row of a least-squares system. @internal */
export interface SparseRow {
  /** Column of `values[0]`. */
  first: number;
  /** Entries, zeros included. */
  values: number[];
}

/** A least-squares system with its triangular factor. @internal */
export interface ScatterSystem {
  triangle: BandTriangle;
  /** Solution; the minimum-norm one when the rank is deficient. */
  solution: number[];
  /** Weighted sum of squared residuals. */
  fp: number;
  /** Numerical rank. */
  rank: number;
}

/** Widest row, the bandwidth of the triangle. */
function widestRow(rows: readonly SparseRow[]): number {
  let width = 1;
  for (const row of rows) width = Math.max(width, row.values.length);
  return width;
}

/** Solve a triangle with the FITPACK rank test `diag > sqrt(eps) * max(diag)`. */
function solveWithRankTest(
  triangle: BandTriangle,
  eps: number,
  fnName: string
): { solution: number[]; residual: number; rank: number } {
  const tol = Math.sqrt(eps) * triangle.diagonalMax();
  if (triangle.isFullRank(tol)) {
    return { solution: triangle.solve(fnName)[0], residual: 0, rank: triangle.unknowns };
  }
  return triangle.solveMinimumNorm(tol, fnName);
}

/**
 * Weighted least-squares solution of `row . x = z`.
 *
 * @param unknowns - Number of unknowns
 * @param rows - Observation rows
 * @param z - Right-hand sides
 * @param w - Weights
 * @param order - Order in which the rows are rotated into the triangle
 * @param eps - Threshold of the rank test
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function solveScatterSystem(
  unknowns: number,
  rows: readonly SparseRow[],
  z: readonly number[],
  w: readonly number[],
  order: readonly number[],
  eps: number,
  fnName: string
): ScatterSystem {
  const triangle = new BandTriangle(unknowns, Math.min(unknowns, widestRow(rows)), 1);
  let fp = 0;
  for (const i of order) {
    fp += triangle.addRow(rows[i].first, rows[i].values, w[i], [z[i] * w[i]]);
  }
  const { solution, residual, rank } = solveWithRankTest(triangle, eps, fnName);
  return { triangle, solution, fp: fp + residual, rank };
}

/** Weighted squared residual of every observation. @internal */
export function scatterResiduals(
  rows: readonly SparseRow[],
  z: readonly number[],
  w: readonly number[],
  solution: readonly number[]
): number[] {
  return rows.map((row, i) => {
    let v = 0;
    for (let q = 0; q < row.values.length; q++) v += row.values[q] * solution[row.first + q];
    return (w[i] * (z[i] - v)) ** 2;
  });
}

/** Status of a surface fit, see the `ier` property of the surface classes. @internal */
export type SurfaceStatus = 0 | -1 | -2 | 1 | 2 | 3 | 4 | 5;

/**
 * Smoothing step: add the penalty rows with weight `1/p` and find the `p` that
 * gives a residual equal to `s`.
 *
 * @internal
 */
export function smoothScatterSystem(
  system: ScatterSystem,
  rows: readonly SparseRow[],
  penalties: readonly SparseRow[],
  z: readonly number[],
  w: readonly number[],
  s: number,
  fp0: number,
  eps: number,
  fnName: string
): { solution: number[]; fp: number; rank: number; ier: 0 | 2 | 3 } {
  const { triangle } = system;
  const n = triangle.unknowns;
  const wide = triangle.widen(Math.min(n, Math.max(triangle.bandwidth, widestRow(penalties))));
  let solution = system.solution;
  let fp = system.fp;
  let rank = system.rank;
  const evaluate = (p: number): number => {
    const tri = wide.widen(wide.bandwidth);
    for (const row of penalties) tri.addRow(row.first, row.values, 1 / p, null);
    const solved = solveWithRankTest(tri, eps, fnName);
    solution = solved.solution;
    rank = solved.rank;
    fp = 0;
    for (const r of scatterResiduals(rows, z, w, solution)) fp += r;
    return fp - s;
  };
  const root = solveSmoothingParameter(
    evaluate,
    n / triangle.diagonalSum(),
    fp0 - s,
    system.fp - s,
    s * SMOOTHING_TOLERANCE,
    SMOOTHING_MAX_ITERATIONS
  );
  return { solution, fp, rank, ier: root.status };
}

/** Residual sums and residual-weighted positions of the knot intervals of one direction. */
export interface IntervalResiduals {
  /** Interval boundaries: base interval ends and interior knots. */
  edges: readonly number[];
  /** Sum of the squared residuals of each interval. */
  sum: number[];
  /** Sum of residual times coordinate. */
  moment: number[];
}

/** Interval index of `v` in `edges`; the last interval is closed. @internal */
export function intervalOf(edges: readonly number[], v: number): number {
  let lo = 0;
  let hi = edges.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (edges[mid] <= v) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Collect the residuals per knot interval. @internal */
export function intervalResiduals(
  edges: readonly number[],
  coordinate: readonly number[],
  residuals: readonly number[]
): IntervalResiduals {
  const sum = new Array<number>(edges.length - 1).fill(0);
  const moment = new Array<number>(edges.length - 1).fill(0);
  for (let i = 0; i < coordinate.length; i++) {
    const q = intervalOf(edges, coordinate[i]);
    sum[q] += residuals[i];
    moment[q] += residuals[i] * coordinate[i];
  }
  return { edges, sum, moment };
}

/** A new knot found by {@link chooseSurfaceKnot}. @internal */
export interface SurfaceKnot {
  /** Direction: index into the list of intervals. */
  direction: number;
  /** Interval of the knot. */
  interval: number;
  /** Position. */
  at: number;
}

/**
 * New knot of a scattered-data fit: the residual-weighted mean coordinate of
 * the interval with the largest residual. An interval is skipped when that
 * position is more than ten times closer to one end than to the other.
 *
 * @returns The knot, or `null` when every interval was rejected
 *
 * @internal
 */
export function chooseSurfaceKnot(
  directions: readonly (IntervalResiduals | null)[]
): SurfaceKnot | null {
  for (;;) {
    let best: SurfaceKnot | null = null;
    let max = 0;
    directions.forEach((dir, d) => {
      if (dir === null) return;
      dir.sum.forEach((v, q) => {
        if (v > max) {
          max = v;
          best = { direction: d, interval: q, at: dir.moment[q] / v };
        }
      });
    });
    if (best === null) return null;
    const found: SurfaceKnot = best;
    const dir = directions[found.direction] as IntervalResiduals;
    dir.sum[found.interval] = 0;
    const right = dir.edges[found.interval + 1] - found.at;
    const left = found.at - dir.edges[found.interval];
    if (right <= 10 * left && left <= 10 * right) return found;
  }
}
