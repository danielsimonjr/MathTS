/**
 * Smoothing and least-squares splines for scattered data on the unit sphere,
 * after Dierckx (FITPACK `sphere`).
 *
 * The spline is bicubic in the colatitude `theta` and the longitude `phi`,
 * periodic in `phi`, constant at the poles and has a continuous gradient
 * there. The last condition forces the second and the last-but-one row of
 * coefficients to be `r + a cos(phi) + b sin(phi)` in the spline sense.
 *
 * Reference: P. Dierckx, "Algorithms for smoothing data on the sphere with
 * tensor product splines", Computing 32 (1984) 319-342.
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
import {
  clampedKnots,
  leastSquaresSpline,
  periodicKnots,
  SMOOTHING_TOLERANCE,
} from './smoothing-core.js';

const TWO_PI = 2 * Math.PI;

/** Result of the sphere engine. @internal */
export interface SphereFit {
  tt: number[];
  tp: number[];
  /** Coefficients in row-major order `(theta, phi)`. */
  c: number[];
  fp: number;
  ier: SurfaceStatus;
  rank: number;
}

/**
 * Coefficients of the periodic cubic splines that interpolate `cos` and `sin`
 * at the longitude knots. They describe the plane tangent at a pole.
 *
 * @internal
 */
export function harmonicCoefficients(
  tp: readonly number[],
  fnName: string
): { co: number[]; si: number[] } {
  const n = tp.length - 7;
  const x = tp.slice(3, 3 + n + 1);
  const { fit } = leastSquaresSpline(
    {
      fnName,
      x,
      y: [x.map((v) => Math.cos(v)), x.map((v) => Math.sin(v))],
      w: new Array<number>(n + 1).fill(1),
      xb: x[0],
      xe: x[n],
      k: 3,
      s: 0,
      nest: tp.length,
      periodic: true,
      rule: 'refit',
    },
    tp
  );
  return { co: fit.c[0].slice(0, n), si: fit.c[1].slice(0, n) };
}

/** Column layout of the unknowns for given knots. */
class SphereLayout {
  public readonly thetaCount: number;
  public readonly phiCount: number;
  public readonly unknowns: number;
  public readonly tt: number[];
  public readonly tp: number[];
  private readonly co: number[];
  private readonly si: number[];

  public constructor(innerTheta: readonly number[], innerPhi: readonly number[], fnName: string) {
    this.tt = clampedKnots(innerTheta, 0, Math.PI, 3);
    this.tp = periodicKnots(innerPhi, 0, TWO_PI, 3);
    this.thetaCount = innerTheta.length + 4;
    this.phiCount = innerPhi.length + 1;
    this.unknowns = 6 + this.phiCount * innerTheta.length;
    const { co, si } = harmonicCoefficients(this.tp, fnName);
    this.co = co;
    this.si = si;
  }

  /**
   * Row of the reduced system for the functional
   * `sum_a sum_b theta[a] phi[b] c(first + a, b)`.
   */
  public row(first: number, theta: readonly number[], phi: readonly number[]): SparseRow {
    const { thetaCount, phiCount, unknowns } = this;
    let facc = 0;
    let facs = 0;
    let mean = 0;
    for (let b = 0; b < phiCount; b++) {
      facc += phi[b] * this.co[b];
      facs += phi[b] * this.si[b];
      mean += phi[b];
    }
    const entries = new Map<number, number>();
    const add = (col: number, v: number): void => {
      entries.set(col, (entries.get(col) ?? 0) + v);
    };
    theta.forEach((v, a) => {
      const row = first + a;
      if (row <= 1 || row >= thetaCount - 2) {
        const south = row >= thetaCount - 2;
        add(south ? unknowns - 1 : 0, v * mean);
        if (row === 1) {
          add(1, v * facc);
          add(2, v * facs);
        } else if (row === thetaCount - 2) {
          add(unknowns - 3, v * facc);
          add(unknowns - 2, v * facs);
        }
      } else {
        for (let b = 0; b < phiCount; b++) add(3 + (row - 2) * phiCount + b, v * phi[b]);
      }
    });
    let lo = unknowns;
    let hi = -1;
    for (const col of entries.keys()) {
      lo = Math.min(lo, col);
      hi = Math.max(hi, col);
    }
    const values = new Array<number>(hi - lo + 1).fill(0);
    for (const [col, v] of entries) values[col - lo] = v;
    return { first: lo, values };
  }

  /** Wrap consecutive longitude entries into one period. */
  public wrap(first: number, values: readonly number[]): number[] {
    const out = new Array<number>(this.phiCount).fill(0);
    values.forEach((v, b) => {
      out[(first + b) % this.phiCount] += v;
    });
    return out;
  }

  /** Observation row of a data point. */
  public observation(theta: number, phi: number): SparseRow {
    const bt = evalBSplineBasisOrder(this.tt, 4, theta);
    const bp = evalBSplineBasisOrder(this.tp, 4, phi);
    return this.row(bt.span - 3, bt.values, this.wrap(bp.span - 3, bp.values));
  }

  /** Rows for the jumps of the third derivative at the interior knots. */
  public penalties(): SparseRow[] {
    const rows: SparseRow[] = [];
    const { thetaCount, phiCount, unknowns } = this;
    for (const [r, jump] of derivativeJumpRows(this.tp, 3).entries()) {
      const phi = this.wrap(r, jump);
      let facc = 0;
      let facs = 0;
      for (let b = 0; b < phiCount; b++) {
        facc += phi[b] * this.co[b];
        facs += phi[b] * this.si[b];
      }
      rows.push({ first: 1, values: [facc, facs] });
      for (let a = 2; a < thetaCount - 2; a++) {
        rows.push({ first: 3 + (a - 2) * phiCount, values: phi });
      }
      rows.push({ first: unknowns - 3, values: [facc, facs] });
    }
    if (thetaCount > 4) {
      for (const [r, jump] of derivativeJumpRows(this.tt, 3).entries()) {
        for (let b = 0; b < phiCount; b++) rows.push(this.row(r, jump, this.wrap(b, [1])));
      }
    }
    return rows;
  }

  /** Expand the unknowns into the full coefficient matrix. */
  public expand(x: readonly number[]): number[] {
    const { thetaCount, phiCount, unknowns } = this;
    const out: number[] = [];
    for (let a = 0; a < thetaCount; a++) {
      for (let q = 0; q < phiCount + 3; q++) {
        const b = q % phiCount;
        if (a === 0) out.push(x[0]);
        else if (a === thetaCount - 1) out.push(x[unknowns - 1]);
        else if (a === 1) out.push(x[0] + x[1] * this.co[b] + x[2] * this.si[b]);
        else if (a === thetaCount - 2) {
          out.push(x[unknowns - 1] + x[unknowns - 3] * this.co[b] + x[unknowns - 2] * this.si[b]);
        } else out.push(x[3 + (a - 2) * phiCount + b]);
      }
    }
    return out;
  }
}

/** Least-squares fit `c1 (1 - h(theta)) + cn h(theta)` with the cubic `h` of zero slope at the poles. */
function zonalCubicFit(
  theta: readonly number[],
  r: readonly number[],
  w: readonly number[]
): { c1: number; cn: number; fp: number } {
  let aa = 0;
  let ab = 0;
  let bb = 0;
  let az = 0;
  let bz = 0;
  const h = theta.map((v) => (2 / Math.PI ** 3) * v * v * (1.5 * Math.PI - v));
  h.forEach((v, i) => {
    const w2 = w[i] * w[i];
    aa += w2 * (1 - v) ** 2;
    ab += w2 * (1 - v) * v;
    bb += w2 * v * v;
    az += w2 * (1 - v) * r[i];
    bz += w2 * v * r[i];
  });
  const det = aa * bb - ab * ab;
  let c1: number;
  let cn: number;
  if (det > 1e-14 * aa * bb) {
    c1 = (az * bb - bz * ab) / det;
    cn = (bz * aa - az * ab) / det;
  } else {
    // All points on one parallel: only one combination is determined; take a constant.
    c1 = (az + bz) / (aa + 2 * ab + bb);
    cn = c1;
  }
  let fp = 0;
  h.forEach((v, i) => {
    fp += (w[i] * (r[i] - c1 * (1 - v) - cn * v)) ** 2;
  });
  return { c1, cn, fp };
}

/**
 * Fit a spline to scattered data on the sphere.
 *
 * @param theta - Colatitudes in `[0, pi]`
 * @param phi - Longitudes in `[0, 2 pi]`
 * @param r - Values
 * @param w - Weights
 * @param s - Bound on the residual, or `null` for a least-squares fit
 * @param knots - Interior knots of the least-squares fit
 * @param eps - Threshold of the rank test
 * @param fnName - Caller name for the error texts
 *
 * @internal
 */
export function fitSphere(
  theta: readonly number[],
  phi: readonly number[],
  r: readonly number[],
  w: readonly number[],
  s: number | null,
  knots: { theta: readonly number[]; phi: readonly number[] },
  eps: number,
  fnName: string
): SphereFit {
  const m = r.length;
  let fp0 = 0;
  const innerTheta: number[] = [...knots.theta];
  // Longitude knots in (0, pi); the full set adds pi and the copies shifted by pi.
  const half: number[] = [];
  const allPhi = (): number[] =>
    s === null ? [...knots.phi] : [...half, Math.PI, ...half.map((v) => v + Math.PI)];
  if (s !== null) {
    const zonal = zonalCubicFit(theta, r, w);
    fp0 = zonal.fp;
    if (fp0 - s < s * SMOOTHING_TOLERANCE) {
      const c = [zonal.c1, zonal.c1, zonal.cn, zonal.cn].flatMap((v) => [v, v, v, v]);
      const tt = clampedKnots([], 0, Math.PI, 3);
      const tp = clampedKnots([], 0, TWO_PI, 3);
      return { tt, tp, c, fp: fp0, ier: -2, rank: 2 };
    }
    innerTheta.push(Math.PI / 2);
    half.push(Math.PI / 2);
  }
  const nest = 8 + Math.floor(Math.sqrt(m / 2));
  if (s !== null && nest < 11) {
    throw new RangeError(`${fnName}: need at least 18 data points for this value of s`);
  }
  const tol = (s ?? 0) * SMOOTHING_TOLERANCE;
  let layout = new SphereLayout(innerTheta, allPhi(), fnName);
  let system: ScatterSystem | null = null;
  let rows: SparseRow[] = [];
  const finish = (
    x: readonly number[],
    fp: number,
    rank: number,
    ier: SurfaceStatus
  ): SphereFit => ({
    tt: [...layout.tt],
    tp: [...layout.tp],
    c: layout.expand(x),
    fp,
    ier,
    rank,
  });
  for (let iter = 0; iter < m; iter++) {
    const innerPhi = allPhi();
    layout = new SphereLayout(innerTheta, innerPhi, fnName);
    const current = layout;
    rows = theta.map((v, i) => current.observation(v, phi[i]));
    const et = [0, ...innerTheta, Math.PI];
    const ep = [0, ...innerPhi, TWO_PI];
    const key = theta.map((v, i) => intervalOf(et, v) * ep.length + intervalOf(ep, phi[i]));
    const order = key.map((_, i) => i).sort((a, b) => key[a] - key[b] || a - b);
    system = solveScatterSystem(layout.unknowns, rows, r, w, order, eps, fnName);
    const { fp, rank, solution } = system;
    if (s === null) return finish(solution, fp, rank, 0);
    const excess = fp - s;
    if (Math.abs(excess) <= tol) return finish(solution, fp, rank, fp <= 0 ? -1 : 0);
    if (excess < 0) break;
    if (layout.unknowns > m) return finish(solution, fp, rank, 4);
    const residuals = scatterResiduals(rows, r, w, solution);
    const thetaOpen = nest >= layout.tt.length + 1;
    const phiOpen = nest >= layout.tp.length + 2;
    if (!thetaOpen && !phiOpen) return finish(solution, fp, rank, 1);
    const knot = chooseSurfaceKnot([
      thetaOpen ? intervalResiduals(et, theta, residuals) : null,
      phiOpen ? intervalResiduals(ep, phi, residuals) : null,
    ]);
    if (knot === null) return finish(solution, fp, rank, 5);
    if (knot.direction === 0) {
      innerTheta.splice(knot.interval, 0, knot.at);
    } else {
      half.push(knot.at >= Math.PI ? knot.at - Math.PI : knot.at);
      half.sort((a, b) => a - b);
    }
  }
  if (system === null || s === null) throw new RangeError(`${fnName}: no data`);
  const smooth = smoothScatterSystem(system, rows, layout.penalties(), r, w, s, fp0, eps, fnName);
  return finish(smooth.solution, smooth.fp, smooth.rank, smooth.ier);
}
