/**
 * Smoothing and least-squares bivariate splines for scattered data on a
 * rectangle, after Dierckx (FITPACK `surfit`).
 *
 * Reference: P. Dierckx, "An algorithm for surface fitting with spline
 * functions", IMA J. Numer. Anal. 1 (1981) 267-283.
 *
 * @internal
 */

import { evalBSplineBasisOrder } from '../splines-and-interpolation/knots.js';
import { derivativeJumpRows } from './banded-givens.js';
import {
  chooseSurfaceKnot,
  intervalOf,
  intervalResiduals,
  scatterResiduals,
  smoothScatterSystem,
  solveScatterSystem,
  type ScatterSystem,
  type SparseRow,
  type SurfaceStatus,
} from './scattered-core.js';
import { clampedKnots, SMOOTHING_TOLERANCE } from './smoothing-core.js';

/** One direction of the tensor product. @internal */
export interface SurfaceAxis {
  /** Data coordinates. */
  data: readonly number[];
  /** Lower end of the base interval. */
  lo: number;
  /** Upper end of the base interval. */
  hi: number;
  /** Degree. */
  k: number;
  /** Interior knots. */
  inner: number[];
  /** Largest number of knots. */
  nest: number;
}

/** Result of the surface engine; coefficients in row-major order `(x, y)`. @internal */
export interface SurfaceFit {
  tx: number[];
  ty: number[];
  c: number[];
  fp: number;
  ier: SurfaceStatus;
  rank: number;
}

function axisKnots(axis: SurfaceAxis): number[] {
  return clampedKnots(axis.inner, axis.lo, axis.hi, axis.k);
}

/** Observation rows; `outer` is the slow index of the coefficients. */
function tensorRows(outer: SurfaceAxis, inner: SurfaceAxis): SparseRow[] {
  const to = axisKnots(outer);
  const ti = axisKnots(inner);
  const stride = ti.length - inner.k - 1;
  return outer.data.map((v, i) => {
    const bo = evalBSplineBasisOrder(to, outer.k + 1, v);
    const bi = evalBSplineBasisOrder(ti, inner.k + 1, inner.data[i]);
    const values = new Array<number>(outer.k * stride + inner.k + 1).fill(0);
    for (let a = 0; a <= outer.k; a++) {
      for (let b = 0; b <= inner.k; b++) values[a * stride + b] = bo.values[a] * bi.values[b];
    }
    return { first: (bo.span - outer.k) * stride + bi.span - inner.k, values };
  });
}

/** Rows for the derivative jumps at the interior knots of both directions. */
function tensorPenalties(outer: SurfaceAxis, inner: SurfaceAxis): SparseRow[] {
  const no = outer.inner.length + outer.k + 1;
  const ni = inner.inner.length + inner.k + 1;
  const rows: SparseRow[] = [];
  if (inner.inner.length > 0) {
    derivativeJumpRows(axisKnots(inner), inner.k).forEach((jump, r) => {
      for (let a = 0; a < no; a++) rows.push({ first: a * ni + r, values: jump });
    });
  }
  if (outer.inner.length > 0) {
    derivativeJumpRows(axisKnots(outer), outer.k).forEach((jump, r) => {
      const values = new Array<number>((outer.k + 1) * ni + 1).fill(0);
      jump.forEach((v, q) => {
        values[q * ni] = v;
      });
      for (let b = 0; b < ni; b++) rows.push({ first: r * ni + b, values });
    });
  }
  return rows;
}

/** Data points ordered by panel, which keeps the rotations short. */
function panelOrder(outer: SurfaceAxis, inner: SurfaceAxis): number[] {
  const eo = [outer.lo, ...outer.inner, outer.hi];
  const ei = [inner.lo, ...inner.inner, inner.hi];
  const key = outer.data.map(
    (v, i) => intervalOf(eo, v) * ei.length + intervalOf(ei, inner.data[i])
  );
  return key.map((_, i) => i).sort((a, b) => key[a] - key[b] || a - b);
}

/**
 * Fit a bivariate spline.
 *
 * @param ax - First direction (`inner` holds the knots for a least-squares fit)
 * @param ay - Second direction
 * @param z - Values
 * @param w - Weights
 * @param s - Bound on the residual, or `null` for a least-squares fit on the given knots
 * @param eps - Threshold of the rank test
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function fitTensorSurface(
  ax: SurfaceAxis,
  ay: SurfaceAxis,
  z: readonly number[],
  w: readonly number[],
  s: number | null,
  eps: number,
  fnName: string
): SurfaceFit {
  const m = z.length;
  // The direction whose coefficients vary fastest is chosen for the smaller bandwidth.
  let outer = ax;
  let inner = ay;
  const tol = (s ?? 0) * SMOOTHING_TOLERANCE;
  const finish = (
    solution: readonly number[],
    fp: number,
    rank: number,
    ier: SurfaceStatus
  ): SurfaceFit => {
    const nx = ax.inner.length + ax.k + 1;
    const ny = ay.inner.length + ay.k + 1;
    const c = new Array<number>(nx * ny);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        c[i * ny + j] = outer === ax ? solution[i * ny + j] : solution[j * nx + i];
      }
    }
    return { tx: axisKnots(ax), ty: axisKnots(ay), c, fp, ier, rank };
  };

  let fp0 = 0;
  let system: ScatterSystem | null = null;
  let rows: SparseRow[] = [];
  for (let iter = 0; iter < m; iter++) {
    const no = outer.inner.length + outer.k + 1;
    const ni = inner.inner.length + inner.k + 1;
    if (outer.k * ni + inner.k > inner.k * no + outer.k) [outer, inner] = [inner, outer];
    rows = tensorRows(outer, inner);
    system = solveScatterSystem(no * ni, rows, z, w, panelOrder(outer, inner), eps, fnName);
    const { fp, rank, solution } = system;
    if (iter === 0) fp0 = fp;
    if (s === null) return finish(solution, fp, rank, 0);
    const excess = fp - s;
    if (Math.abs(excess) <= tol) {
      return finish(solution, fp, rank, fp <= 0 ? -1 : iter === 0 ? -2 : 0);
    }
    if (excess < 0) break;
    if (no * ni > m) return finish(solution, fp, rank, 4);
    const residuals = scatterResiduals(rows, z, w, solution);
    const open = (axis: SurfaceAxis): boolean => axisKnots(axis).length < axis.nest;
    if (!open(outer) && !open(inner)) return finish(solution, fp, rank, 1);
    const knot = chooseSurfaceKnot(
      [outer, inner].map((axis) =>
        open(axis)
          ? intervalResiduals([axis.lo, ...axis.inner, axis.hi], axis.data, residuals)
          : null
      )
    );
    if (knot === null) return finish(solution, fp, rank, 5);
    (knot.direction === 0 ? outer : inner).inner.splice(knot.interval, 0, knot.at);
  }
  if (system === null) throw new RangeError(`${fnName}: no data`);
  if (ax.inner.length === 0 && ay.inner.length === 0) {
    return finish(system.solution, system.fp, system.rank, -2);
  }
  const target = s ?? 0;
  const smooth = smoothScatterSystem(
    system,
    rows,
    tensorPenalties(outer, inner),
    z,
    w,
    target,
    fp0,
    eps,
    fnName
  );
  return finish(smooth.solution, smooth.fp, smooth.rank, smooth.ier);
}
