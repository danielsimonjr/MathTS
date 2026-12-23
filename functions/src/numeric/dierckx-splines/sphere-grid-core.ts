/**
 * Smoothing spline for data on a latitude-longitude grid of the sphere, after
 * Dierckx (FITPACK `spgrid`).
 *
 * The spline is bicubic in the colatitude `u` and the longitude `v`, and
 * periodic in `v`. The first and the last row of coefficients are the pole
 * values. When the gradient has to be continuous at a pole, the neighbouring
 * row is `r + a cos(v) + b sin(v)` in the spline sense. The values `r`, `a`
 * and `b` that the caller does not fix are chosen by least squares. The
 * residual is a quadratic function of them, and this module forms its
 * coefficients directly instead of by differences of trial fits.
 *
 * Reference: P. Dierckx, "Fast algorithms for smoothing data over a disc or a
 * sphere using tensor product splines", in Algorithms for Approximation,
 * Clarendon Press, 1987, 51-65.
 *
 * @internal
 */

import { BandTriangle, solveSmoothingParameter } from './banded-givens.js';
import { directionRows, knotsToAdd, runsOf, type GridRow } from './grid-core.js';
import {
  clampedKnots,
  periodicKnots,
  SMOOTHING_MAX_ITERATIONS,
  SMOOTHING_TOLERANCE,
  splitWorstRun,
  type KnotRun,
} from './smoothing-core.js';
import { harmonicCoefficients } from './sphere-core.js';
import type { SurfaceStatus } from './scattered-core.js';

/** Conditions at one pole. @internal */
export interface PoleCondition {
  /** Continuous gradient at the pole. */
  smooth: boolean;
  /** Data value at the pole, or `null`. */
  value: number | null;
  /** The spline has to take the value exactly. */
  exact: boolean;
  /** The gradient at the pole is zero. */
  flat: boolean;
}

/** Result of {@link fitSphereGrid}. @internal */
export interface SphereGridFit {
  tu: number[];
  tv: number[];
  c: number[];
  fp: number;
  ier: SurfaceStatus;
}

/** Value and gradient components of the two poles: `[r, a, b]` north, then south. */
type PoleParameters = [number, number, number, number, number, number];

function dot(a: ArrayLike<number>, b: ArrayLike<number>): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/**
 * Minimiser step of a positive semidefinite quadratic function by a pivoted
 * Cholesky factorisation. A variable that the function does not determine
 * keeps its value (step 0).
 *
 * @param G - Hessian
 * @param g - Negative gradient
 * @param scale - Size of the terms that each diagonal entry was summed from
 */
function semidefiniteStep(
  G: readonly (readonly number[])[],
  g: readonly number[],
  scale: readonly number[]
): number[] {
  const n = g.length;
  // Unit diagonal: the two poles can have a very different influence.
  const d = G.map((row, i) => (row[i] > 1e-24 * scale[i] ? 1 / Math.sqrt(row[i]) : 0));
  const A = G.map((row, i) => row.map((v, j) => v * d[i] * d[j]));
  const rhs = g.map((v, i) => v * d[i]);
  const order: number[] = [];
  const open = new Set(d.flatMap((v, i) => (v > 0 ? [i] : [])));
  while (open.size > 0) {
    let pivot = -1;
    for (const i of open) if (pivot < 0 || A[i][i] > A[pivot][pivot]) pivot = i;
    if (A[pivot][pivot] < 1e-9) break;
    open.delete(pivot);
    order.push(pivot);
    for (const i of open) {
      const factor = A[i][pivot] / A[pivot][pivot];
      rhs[i] -= factor * rhs[pivot];
      for (const j of open) A[i][j] -= factor * A[pivot][j];
    }
  }
  const step = new Array<number>(n).fill(0);
  for (let q = order.length - 1; q >= 0; q--) {
    const i = order[q];
    let acc = rhs[i];
    for (let later = q + 1; later < order.length; later++) {
      acc -= A[i][order[later]] * step[order[later]];
    }
    step[i] = acc / A[i][i];
  }
  return step.map((v, i) => v * d[i]);
}

class GridFitter {
  public tu: number[] = [];
  public tv: number[] = [];
  /** Current pole parameters; free ones are optimised by {@link fit}. */
  public poles: PoleParameters;
  public c: number[] = [];
  public fp = 0;
  /** Residual per row and per column of the grid. */
  public rowSums: number[] = [];
  public colSums: number[] = [];

  public constructor(
    private readonly u: readonly number[],
    private readonly v: readonly number[],
    private readonly r: readonly (readonly number[])[],
    private readonly north: PoleCondition,
    private readonly south: PoleCondition,
    private readonly fnName: string
  ) {
    const mean = (row: readonly number[]): number => row.reduce((a, b) => a + b, 0) / row.length;
    this.poles = [north.value ?? mean(r[0]), 0, 0, south.value ?? mean(r[r.length - 1]), 0, 0];
  }

  public setKnots(innerU: readonly number[], innerV: readonly number[]): void {
    this.tu = clampedKnots(innerU, 0, Math.PI, 3);
    this.tv = periodicKnots(innerV, this.v[0], this.v[0] + 2 * Math.PI, 3);
  }

  /**
   * Least-squares spline (`p = null`) or smoothing spline on the current knots.
   *
   * @param p - Smoothing parameter, or `null` for no penalty
   * @param free - Which pole parameters are optimised
   */
  public fit(p: number | null, free: readonly boolean[]): void {
    const { u, v, r, tu, tv, fnName } = this;
    const pinv = p === null ? null : 1 / p;
    const nu = tu.length - 4;
    const nv = tv.length - 4;
    const period = nv - 3;
    const uRows = directionRows(tu, 3, u, pinv);
    const vRows = directionRows(tv, 3, v, pinv);
    const lead = this.north.smooth ? 2 : 1;
    const tail = this.south.smooth ? 2 : 1;
    const unknownU = nu - lead - tail;

    const { co, si } =
      period >= 4
        ? harmonicCoefficients(tv, fnName)
        : { co: new Array<number>(period).fill(0), si: new Array<number>(period).fill(0) };

    // The known coefficient rows contribute sum_i poles[i] * column[i] * row[i]^T.
    const entry = (row: GridRow, col: number): number => {
      const q = col - row.first;
      return q >= 0 && q < row.values.length ? row.values[q] : 0;
    };
    const applyV = (coefs: readonly number[]): number[] =>
      vRows.map((row) => {
        let acc = 0;
        row.values.forEach((b, q) => {
          acc += b * coefs[(row.first + q) % period];
        });
        return acc;
      });
    const ones = vRows.map((_, j) => (j < v.length ? 1 : 0));
    const cosRow = applyV(co);
    const sinRow = applyV(si);
    const columns: number[][] = [];
    const along: number[][] = [];
    const poleTerms = (outer: number, next: number, smooth: boolean, step: number): void => {
      columns.push(uRows.map((row) => entry(row, outer) + (smooth ? entry(row, next) : 0)));
      along.push(ones);
      for (const harmonic of [cosRow, sinRow]) {
        columns.push(uRows.map((row) => (smooth ? step * entry(row, next) : 0)));
        along.push(harmonic);
      }
    };
    const stepNorth = (tu[4] - tu[3]) / 3;
    const stepSouth = (tu[nu - 1] - tu[nu]) / 3;
    poleTerms(0, 1, this.north.smooth, stepNorth);
    poleTerms(nu - 1, nu - 2, this.south.smooth, stepSouth);

    const rows = uRows.length;
    const cols = vRows.length;
    const data = (i: number, j: number): number => (i < u.length && j < v.length ? r[i][j] : 0);

    const reduceU = (rhs: (i: number) => ArrayLike<number>, count: number): BandTriangle => {
      const tri = new BandTriangle(unknownU, Math.min(5, unknownU), count);
      for (let i = 0; i < rows; i++) {
        // Restrict the row to the unknown columns lead .. nu - tail - 1.
        const lo = Math.max(uRows[i].first, lead);
        const hi = Math.min(uRows[i].first + uRows[i].values.length, nu - tail);
        const values: number[] = [];
        for (let col = lo; col < hi; col++) values.push(entry(uRows[i], col));
        if (values.length > 0) tri.addRow(lo - lead, values, 1, rhs(i));
      }
      return tri;
    };
    const reduceV = (rhs: (j: number) => ArrayLike<number>, count: number): BandTriangle => {
      const tri = new BandTriangle(period, 5, count, true);
      for (let j = 0; j < cols; j++) tri.addRow(vRows[j].first, vRows[j].values, 1, rhs(j));
      return tri;
    };

    const freeIndex = free.flatMap((on, i) => (on ? [i] : []));
    if (freeIndex.length > 0) {
      // P projects on the residual space of the tensor-product fit. For a rank-one matrix
      // P(a b^T) = a' b^T + (a - a') b''^T, with a' and b'' the one-dimensional residuals.
      const residualU = freeIndex.map((q) => {
        if (unknownU === 0) return columns[q];
        const x = reduceU((i) => [columns[q][i]], 1).solve(fnName)[0];
        return uRows.map((row, i) => {
          let acc = columns[q][i];
          row.values.forEach((b, at) => {
            const col = row.first + at - lead;
            if (col >= 0 && col < unknownU) acc -= b * x[col];
          });
          return acc;
        });
      });
      const residualV = freeIndex.map((q) => {
        const x = reduceV((j) => [along[q][j]], 1).solve(fnName)[0];
        const fitted = applyV(x);
        return along[q].map((value, j) => value - fitted[j]);
      });
      const fittedU = freeIndex.map((q, f) =>
        columns[q].map((value, i) => value - residualU[f][i])
      );
      const fixed = [0, 1, 2, 3, 4, 5].filter((q) => !free[q]);
      /** Inner product of `a b^T` with the data minus the contribution of the fixed parameters. */
      const againstData = (a: readonly number[], b: readonly number[]): number => {
        let acc = 0;
        for (let i = 0; i < u.length; i++) {
          let line = 0;
          for (let j = 0; j < v.length; j++) line += r[i][j] * b[j];
          acc += a[i] * line;
        }
        for (const q of fixed) acc -= this.poles[q] * dot(a, columns[q]) * dot(b, along[q]);
        return acc;
      };
      const G = freeIndex.map((qi, i) =>
        freeIndex.map(
          (qj, j) =>
            dot(residualU[i], residualU[j]) * dot(along[qi], along[qj]) +
            dot(fittedU[i], fittedU[j]) * dot(residualV[i], residualV[j])
        )
      );
      const h = freeIndex.map(
        (q, i) => againstData(residualU[i], along[q]) + againstData(fittedU[i], residualV[i])
      );
      freeIndex.forEach((q, i) => {
        const pole = q === 0 ? this.north : q === 3 ? this.south : null;
        if (pole !== null && pole.value !== null) {
          G[i][i] += 1;
          h[i] += pole.value;
        }
      });
      const scale = freeIndex.map(
        (q) => dot(columns[q], columns[q]) * Math.max(1, dot(along[q], along[q]))
      );
      const gradient = freeIndex.map(
        (_, i) =>
          h[i] -
          dot(
            G[i],
            freeIndex.map((q) => this.poles[q])
          )
      );
      semidefiniteStep(G, gradient, scale).forEach((delta, i) => {
        this.poles[freeIndex[i]] += delta;
      });
    }

    // Tensor-product least squares: first the rows in u, then those in v.
    const known = (i: number, j: number): number => {
      let acc = 0;
      for (let q = 0; q < 6; q++) acc += this.poles[q] * columns[q][i] * along[q][j];
      return acc;
    };
    let interior: number[][] = [];
    if (unknownU > 0) {
      const first = reduceU((i) => {
        const line = new Float64Array(cols);
        for (let j = 0; j < cols; j++) line[j] = data(i, j) - known(i, j);
        return line;
      }, cols);
      const halfway = first.solve(fnName); // one array per column j
      interior = reduceV((j) => halfway[j], unknownU).solve(fnName); // one array per u row
    }
    const full: number[] = [];
    for (let a = 0; a < nu; a++) {
      for (let q = 0; q < nv; q++) {
        const b = q % period;
        const { poles } = this;
        if (a === 0) full.push(poles[0]);
        else if (a === nu - 1) full.push(poles[3]);
        else if (a < lead) full.push(poles[0] + stepNorth * (poles[1] * co[b] + poles[2] * si[b]));
        else if (a >= nu - tail) {
          full.push(poles[3] + stepSouth * (poles[4] * co[b] + poles[5] * si[b]));
        } else full.push(interior[a - lead][b]);
      }
    }
    this.c = full;
    this.collectResiduals(uRows, vRows, nv);
  }

  private collectResiduals(uRows: readonly GridRow[], vRows: readonly GridRow[], nv: number): void {
    const { u, v, r, c } = this;
    this.rowSums = new Array<number>(u.length).fill(0);
    this.colSums = new Array<number>(v.length).fill(0);
    this.fp = 0;
    for (let i = 0; i < u.length; i++) {
      for (let j = 0; j < v.length; j++) {
        let value = 0;
        for (let a = 0; a < 4; a++) {
          for (let b = 0; b < 4; b++) {
            value +=
              uRows[i].values[a] *
              vRows[j].values[b] *
              c[(uRows[i].first + a) * nv + vRows[j].first + b];
          }
        }
        const term = (r[i][j] - value) ** 2;
        this.fp += term;
        this.rowSums[i] += term;
        this.colSums[j] += term;
      }
    }
  }
}

/**
 * Fit a spline to values on a latitude-longitude grid.
 *
 * @param u - Colatitudes, strictly increasing in `(0, pi)`
 * @param v - Longitudes, strictly increasing over less than one turn
 * @param r - Values `r[i][j]` at `(u[i], v[j])`
 * @param s - Bound on the sum of squared residuals
 * @param north - Conditions at `u = 0`
 * @param south - Conditions at `u = pi`
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function fitSphereGrid(
  u: readonly number[],
  v: readonly number[],
  r: readonly (readonly number[])[],
  s: number,
  north: PoleCondition,
  south: PoleCondition,
  fnName: string
): SphereGridFit {
  const fitter = new GridFitter(u, v, r, north, south, fnName);
  const mu = u.length;
  const mv = v.length;
  const maxU = mu - 2 + (north.smooth ? 1 : 0) + (south.smooth ? 1 : 0);
  const maxV = mv - 1;
  const allU = u.slice(north.smooth ? 0 : 1, south.smooth ? mu : mu - 1);
  const allV = v.slice(1);
  const freePoles = (interpolate: boolean, flat: boolean): boolean[] =>
    [north, south].flatMap((pole) => {
      const fixedValue = pole.value !== null && (pole.exact || interpolate);
      const gradient = pole.smooth && !pole.flat && !flat;
      return [!fixedValue, gradient, gradient];
    });
  const finish = (fp: number, ier: SurfaceStatus): SphereGridFit => ({
    tu: fitter.tu,
    tv: fitter.tv,
    c: fitter.c,
    fp,
    ier,
  });

  if (s === 0) {
    const free = freePoles(true, false);
    if (free.some((on) => on)) {
      // The interpolating spline does not determine the free pole parameters. They come
      // from the least-squares spline with a knot at every second colatitude.
      const coarse: number[] = [];
      for (let i = 2; i < mu - 2; i += 2) coarse.push(u[i]);
      fitter.setKnots(coarse, allV);
      fitter.fit(null, free);
    }
    fitter.setKnots(allU, allV);
    fitter.fit(
      null,
      free.map(() => false)
    );
    return finish(0, -1);
  }

  const tol = s * SMOOTHING_TOLERANCE;
  const innerU: number[] = [];
  const innerV: number[] = [];
  const free = freePoles(false, false);
  fitter.setKnots(innerU, innerV);
  // Without interior knots the gradient at the poles is zero.
  fitter.fit(null, freePoles(false, true));
  const fp0 = fitter.fp;
  let excess = fp0 - s;
  if (excess < tol) return finish(fp0, -2);
  let previousFp = fp0;
  let last: 'u' | 'v' | null = null;
  let plusU = 0;
  let plusV = 0;
  let gainU = 0;
  let gainV = 0;
  for (let iter = 0; iter < mu + mv && excess >= 0; iter++) {
    if (innerU.length === maxU && innerV.length === maxV) return finish(0, -1);
    let addU = 1;
    let addV = 3;
    let direction: 'u' | 'v' = 'v';
    if (last !== null) {
      if (last === 'u') gainU = previousFp - fitter.fp;
      else gainV = previousFp - fitter.fp;
      if (innerU.length > 0) addU = knotsToAdd(plusU, gainU, excess, tol);
      if (innerV.length > 0) addV = knotsToAdd(plusV, gainV, excess, tol);
      direction = addU < addV || (addU === addV && last === 'v') ? 'u' : 'v';
    }
    previousFp = fitter.fp;
    if (direction === 'v' && innerV.length === maxV) direction = 'u';
    else if (direction === 'u' && innerU.length === maxU) direction = 'v';
    const inner = direction === 'u' ? innerU : innerV;
    const limit = direction === 'u' ? maxU : maxV;
    let runs: KnotRun[];
    if (direction === 'u') {
      const sums = [...fitter.rowSums];
      runs = runsOf(u, innerU, sums, north.smooth ? -1 : 0, south.smooth ? mu : mu - 1);
      if (north.value !== null && !north.exact) {
        runs[0].sum += (north.value - fitter.poles[0]) ** 2;
      }
      if (south.value !== null && !south.exact) {
        runs[runs.length - 1].sum += (south.value - fitter.poles[3]) ** 2;
      }
      plusU = addU;
    } else {
      runs = runsOf(v, innerV, fitter.colSums, 0, mv);
      plusV = addV;
    }
    const count = direction === 'u' ? addU : addV;
    for (let q = 0; q < count && inner.length < limit; q++) {
      const knot = splitWorstRun(runs, direction === 'u' ? u : v);
      if (knot === null) break;
      inner.push(knot);
    }
    inner.sort((a, b) => a - b);
    last = direction;
    fitter.setKnots(innerU, innerV);
    fitter.fit(null, free);
    excess = fitter.fp - s;
    if (Math.abs(excess) < tol) return finish(fitter.fp, 0);
  }

  const root = solveSmoothingParameter(
    (p) => {
      fitter.fit(p, free);
      return fitter.fp - s;
    },
    1,
    fp0 - s,
    excess,
    tol,
    SMOOTHING_MAX_ITERATIONS
  );
  return finish(fitter.fp, root.status);
}
