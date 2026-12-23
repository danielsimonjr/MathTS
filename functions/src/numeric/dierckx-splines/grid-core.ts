/**
 * Smoothing spline for data on a rectangular grid, after Dierckx (FITPACK
 * `regrid`), and the parts that the grid on the sphere shares with it.
 *
 * Reference: P. Dierckx, "A fast algorithm for smoothing data on a rectangular
 * grid while using spline functions", SIAM J. Numer. Anal. 19 (1982) 1286-1304.
 *
 * @internal
 */

import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { BandTriangle, derivativeJumpRows, solveSmoothingParameter } from './banded-givens.js';
import {
  clampedKnots,
  SMOOTHING_TOLERANCE,
  splitWorstRun,
  type KnotRun,
} from './smoothing-core.js';
import type { SurfaceStatus } from './scattered-core.js';

/** Consecutive nonzero entries of a matrix row. @internal */
export interface GridRow {
  /** Column of the first entry. */
  first: number;
  /** Entries. */
  values: readonly number[];
}

/** Rows of a one-dimensional spline basis: data rows, then jump rows scaled by `1/p`. @internal */
export function directionRows(
  t: readonly number[],
  k: number,
  x: readonly number[],
  pinv: number | null
): GridRow[] {
  const rows: GridRow[] = x.map((v) => {
    const b = evalBSplineBasisOrder(t, k + 1, v);
    return { first: b.span - k, values: b.values };
  });
  if (pinv !== null && t.length > 2 * (k + 1)) {
    derivativeJumpRows(t, k).forEach((jump, r) => {
      rows.push({ first: r, values: jump.map((v) => v * pinv) });
    });
  }
  return rows;
}

/** Residuals per knot interval; a data line on a knot counts half on each side. @internal */
export function runsOf(
  x: readonly number[],
  inner: readonly number[],
  sums: readonly number[],
  start: number,
  end: number
): KnotRun[] {
  const totals = new Array<number>(inner.length + 1).fill(0);
  let previous = 0;
  for (let i = 0; i < x.length; i++) {
    let q = previous;
    while (q < inner.length && x[i] >= inner[q]) q++;
    totals[q] += q === previous ? sums[i] : sums[i] / 2;
    if (q !== previous) totals[q - 1] += sums[i] / 2;
    previous = q;
  }
  const marks = [start, ...inner.map((knot) => x.indexOf(knot)), end];
  return totals.map((sum, q) => ({ from: marks[q], to: marks[q + 1], sum }));
}

/** Number of knots to add in one direction. @internal */
export function knotsToAdd(previous: number, gain: number, excess: number, tol: number): number {
  const guess = gain > tol ? Math.trunc((previous * excess) / gain) : previous * 2;
  return Math.min(previous * 2, Math.max(guess, Math.floor(previous / 2), 1));
}

/** One direction of the grid. @internal */
export interface GridAxis {
  /** Strictly increasing coordinates of the grid lines. */
  data: readonly number[];
  /** Lower end of the base interval. */
  lo: number;
  /** Upper end of the base interval. */
  hi: number;
  /** Degree. */
  k: number;
}

/** Result of {@link fitRectGrid}; coefficients in row-major order `(x, y)`. @internal */
export interface RectGridFit {
  tx: number[];
  ty: number[];
  c: number[];
  fp: number;
  ier: SurfaceStatus;
}

/** Least-squares solution of `rows * X = rhs`, one array per right-hand side. */
function solveDirection(
  rows: readonly GridRow[],
  unknowns: number,
  k: number,
  rhs: (i: number) => ArrayLike<number> | null,
  count: number,
  fnName: string
): number[][] {
  const triangle = new BandTriangle(unknowns, Math.min(k + 2, unknowns), count);
  rows.forEach((row, i) => triangle.addRow(row.first, row.values, 1, rhs(i)));
  return triangle.solve(fnName);
}

/**
 * Fit a smoothing spline to values on a rectangular grid.
 *
 * @param ax - First direction
 * @param ay - Second direction
 * @param z - Values `z[i][j]` at `(ax.data[i], ay.data[j])`
 * @param s - Bound on the sum of squared residuals, positive
 * @param maxIter - Limit on the iterations for the smoothing parameter
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function fitRectGrid(
  ax: GridAxis,
  ay: GridAxis,
  z: readonly (readonly number[])[],
  s: number,
  maxIter: number,
  fnName: string
): RectGridFit {
  const mx = ax.data.length;
  const my = ay.data.length;
  const axes = [
    { ...ax, inner: [] as number[], sums: [] as number[], plus: 0, gain: 0 },
    { ...ay, inner: [] as number[], sums: [] as number[], plus: 0, gain: 0 },
  ];
  const knots = (d: 0 | 1): number[] => {
    const { inner, lo, hi, k } = axes[d];
    return clampedKnots(inner, lo, hi, k);
  };
  let c: number[] = [];
  let fp = 0;

  const fit = (p: number | null): void => {
    const pinv = p === null ? null : 1 / p;
    const nx = axes[0].inner.length + ax.k + 1;
    const ny = axes[1].inner.length + ay.k + 1;
    const xRows = directionRows(knots(0), ax.k, ax.data, pinv);
    const yRows = directionRows(knots(1), ay.k, ay.data, pinv);
    // Tensor-product least squares: first the rows in x, then those in y.
    const half = solveDirection(xRows, nx, ax.k, (i) => (i < mx ? z[i] : null), my, fnName);
    const full = solveDirection(yRows, ny, ay.k, (j) => (j < my ? half[j] : null), nx, fnName);
    c = full.flat();
    const rowSums = new Array<number>(mx).fill(0);
    const colSums = new Array<number>(my).fill(0);
    fp = 0;
    for (let i = 0; i < mx; i++) {
      const line = new Array<number>(ny).fill(0);
      xRows[i].values.forEach((b, q) => {
        const at = (xRows[i].first + q) * ny;
        for (let j = 0; j < ny; j++) line[j] += b * c[at + j];
      });
      for (let j = 0; j < my; j++) {
        let value = 0;
        yRows[j].values.forEach((b, q) => (value += b * line[yRows[j].first + q]));
        const term = (z[i][j] - value) ** 2;
        fp += term;
        rowSums[i] += term;
        colSums[j] += term;
      }
    }
    axes[0].sums = rowSums;
    axes[1].sums = colSums;
  };
  const finish = (ier: SurfaceStatus): RectGridFit => ({ tx: knots(0), ty: knots(1), c, fp, ier });

  const tol = s * SMOOTHING_TOLERANCE;
  const isFull = (d: 0 | 1): boolean => {
    const { inner, data, k } = axes[d];
    return inner.length >= data.length - k - 1;
  };
  fit(null);
  const fp0 = fp;
  if (fp0 - s < tol) return finish(-2);
  let previousFp = 0;
  let last: 0 | 1 | null = null;
  for (let iter = 0; iter < mx + my && fp >= s; iter++) {
    if (isFull(0) && isFull(1)) return finish(-1);
    if (last !== null) axes[last].gain = previousFp - fp;
    previousFp = fp;
    const add = axes.map((axis) =>
      axis.inner.length === 0 ? 1 : knotsToAdd(axis.plus, axis.gain, fp - s, tol)
    );
    // The direction that needs fewer new knots is refined; after a tie the other one.
    let d: 0 | 1 = add[0] < add[1] || (add[0] === add[1] && last !== 0) ? 0 : 1;
    if (isFull(d)) d = d === 0 ? 1 : 0;
    const axis = axes[d];
    axis.plus = add[d];
    const runs = runsOf(axis.data, axis.inner, axis.sums, 0, axis.data.length - 1);
    for (let q = 0; q < add[d] && !isFull(d); q++) {
      const knot = splitWorstRun(runs, axis.data);
      if (knot === null) break;
      axis.inner.push(knot);
    }
    axis.inner.sort((a, b) => a - b);
    last = d;
    fit(null);
    if (Math.abs(fp - s) < tol) return finish(0);
  }

  const root = solveSmoothingParameter(
    (p) => {
      fit(p);
      return fp - s;
    },
    1,
    fp0 - s,
    fp - s,
    tol,
    maxIter
  );
  return finish(root.status);
}
