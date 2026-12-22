/**
 * Continuous-extension dense output (`IvpSolution`) and MATLAB-compatible `deval`
 * evaluator for IVP, BVP, DDE, and DAE solutions (#1634).
 *
 * Provides exact method-native polynomial interpolants for RK23 (cubic Hermite),
 * RK45 (Dormand-Prince 4th-order Shampine continuous extension), DOP853 (Hairer
 * 7th-order continuous extension), Radau (3rd-order collocation), BDF (variable-order
 * backward-difference polynomial), and Lobatto IIIa 4-stage (bvp5c degree-4 polynomial),
 * each with exact analytical first derivatives `y'(t)`.
 *
 * @packageDocumentation
 */

import type { IvpSolutionLike, StepInterpolant } from './types.js';

/** Exact 7x4 Dormand-Prince RK45 dense-output polynomial matrix (SciPy `RK45.P`). */
const RK45_P: readonly (readonly number[])[] = [
  [1, -8048581381 / 2820520608, 8663915743 / 2820520608, -12715105075 / 11282082432],
  [0, 0, 0, 0],
  [0, 131558114200 / 32700410799, -68118460800 / 10900136933, 87487479700 / 32700410799],
  [0, -1754552775 / 470086768, 14199869525 / 1410260304, -10690763975 / 1880347072],
  [0, 127303824393 / 49829197408, -318862633887 / 49829197408, 701980252875 / 199316789632],
  [0, -282668133 / 205662961, 2019193451 / 616988883, -1453857185 / 822651844],
  [0, 40617522 / 29380423, -110615467 / 29380423, 69997945 / 29380423],
];

/**
 * Cubic-Hermite C^1 O(h^4) step interpolant using endpoint states and derivatives.
 * Exact continuous extension for BS23 (RK23) and 3-stage Lobatto IIIa (`bvp4c`),
 * and high-accuracy C^1 fallback for multistep, trapezoidal, and DDE/DAE solvers.
 *
 * @param tOld - Step start time.
 * @param tNew - Step end time.
 * @param yOld - State vector at `tOld`.
 * @param yNew - State vector at `tNew`.
 * @param fOld - Derivative vector `y'(tOld)`.
 * @param fNew - Derivative vector `y'(tNew)`.
 * @returns Step interpolant supporting both `eval(t)` and `evalDerivative(t)`.
 */
export function makeHermiteInterpolant(
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  yNew: readonly number[],
  fOld: readonly number[],
  fNew: readonly number[]
): StepInterpolant {
  const h = tNew - tOld;
  const n = yOld.length;
  const ya = yOld.slice();
  const yb = yNew.slice();
  const fa = fOld.slice();
  const fb = fNew.slice();

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return ya.slice();
      const s = (t - tOld) / h;
      const s2 = s * s;
      const s3 = s2 * s;
      const h00 = 2 * s3 - 3 * s2 + 1;
      const h10 = s3 - 2 * s2 + s;
      const h01 = -2 * s3 + 3 * s2;
      const h11 = s3 - s2;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        out[i] = h00 * ya[i] + h10 * h * fa[i] + h01 * yb[i] + h11 * h * fb[i];
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) return fa.slice();
      const s = (t - tOld) / h;
      const s2 = s * s;
      const dh00 = (6 * s2 - 6 * s) / h;
      const dh10 = 3 * s2 - 4 * s + 1;
      const dh01 = (-6 * s2 + 6 * s) / h;
      const dh11 = 3 * s2 - 2 * s;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        out[i] = dh00 * ya[i] + dh10 * fa[i] + dh01 * yb[i] + dh11 * fb[i];
      }
      return out;
    },
  };
}

/**
 * 3-point C^1 quintic `O(h^6)` step interpolant on `[tOld, tNew]` augmented with an
 * earlier accepted point `(tPrev, yPrev, fPrev)`. Preserves exact C^1 continuity at
 * both `tOld` and `tNew` while achieving 6th-order interior accuracy on large high-order
 * Adams/LSODA steps. Falls back to cubic Hermite if the previous step ratio is extreme.
 */
export function makeQuinticHermiteInterpolant(
  tPrev: number,
  yPrev: readonly number[],
  fPrev: readonly number[],
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  yNew: readonly number[],
  fOld: readonly number[],
  fNew: readonly number[]
): StepInterpolant {
  const base = makeHermiteInterpolant(tOld, tNew, yOld, yNew, fOld, fNew);
  const h = tNew - tOld;
  const hPrev = tOld - tPrev;
  if (
    h === 0 ||
    hPrev === 0 ||
    Math.sign(h) !== Math.sign(hPrev) ||
    Math.abs(hPrev) > 4 * Math.abs(h) ||
    Math.abs(hPrev) < 0.25 * Math.abs(h)
  ) {
    return base;
  }

  const n = yOld.length;
  const da0 = tPrev - tOld;
  const db0 = tPrev - tNew;
  const w0 = da0 * da0 * db0 * db0;
  if (w0 === 0 || !Number.isFinite(w0)) return base;
  const dw0 = 2 * da0 * db0 * (da0 + db0);

  const h3Val = base.eval(tPrev);
  const h3Der = base.evalDerivative(tPrev);
  const c0 = new Array<number>(n);
  const c1 = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    c0[i] = (yPrev[i] - h3Val[i]) / w0;
    c1[i] = (fPrev[i] - h3Der[i] - c0[i] * dw0) / w0;
  }

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      const out = base.eval(t);
      const da = t - tOld;
      const db = t - tNew;
      const w = da * da * db * db;
      const dt0 = t - tPrev;
      for (let i = 0; i < n; i++) {
        out[i] += w * (c0[i] + c1[i] * dt0);
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      const out = base.evalDerivative(t);
      const da = t - tOld;
      const db = t - tNew;
      const w = da * da * db * db;
      const dw = 2 * da * db * (da + db);
      const dt0 = t - tPrev;
      for (let i = 0; i < n; i++) {
        out[i] += dw * (c0[i] + c1[i] * dt0) + w * c1[i];
      }
      return out;
    },
  };
}

/**
 * Exact 4th-order Dormand-Prince RK45 continuous extension (Shampine 1986 / SciPy `RK45`).
 *
 * @param tOld - Step start time.
 * @param tNew - Step end time.
 * @param yOld - State vector at `tOld`.
 * @param K - All 7 stage derivative vectors `K[0..6]` (including FSAL `K[6]`).
 * @returns Step interpolant with exact analytical derivative.
 */
export function makeRk45Interpolant(
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  K: readonly (readonly number[])[]
): StepInterpolant {
  const h = tNew - tOld;
  const n = yOld.length;
  const ya = yOld.slice();
  // Q[i][p] = sum_{s=0}^{6} K[s][i] * RK45_P[s][p], for p = 0..3 (powers x^1 .. x^4)
  const Q: number[][] = Array.from({ length: n }, () => [0, 0, 0, 0]);
  for (let s = 0; s < 7; s++) {
    const ks = K[s];
    const ps = RK45_P[s];
    for (let i = 0; i < n; i++) {
      const ksi = ks[i];
      if (ksi === 0) continue;
      Q[i][0] += ksi * ps[0];
      Q[i][1] += ksi * ps[1];
      Q[i][2] += ksi * ps[2];
      Q[i][3] += ksi * ps[3];
    }
  }

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return ya.slice();
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const qi = Q[i];
        const poly = (((qi[3] * x + qi[2]) * x + qi[1]) * x + qi[0]) * x;
        out[i] = ya[i] + h * poly;
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) return K[0].slice();
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const qi = Q[i];
        // d/dt [h * (q0*x + q1*x^2 + q2*x^3 + q3*x^4)] = q0 + 2*q1*x + 3*q2*x^2 + 4*q3*x^3
        out[i] = ((4 * qi[3] * x + 3 * qi[2]) * x + 2 * qi[1]) * x + qi[0];
      }
      return out;
    },
  };
}

/**
 * Exact 7th-order Hairer DOP853 continuous extension (SciPy `Dop853DenseOutput`).
 *
 * Evaluates the alternating `x` / `(1 - x)` Horner representation and computes its
 * exact analytical derivative by the product rule.
 *
 * @param tOld - Step start time.
 * @param tNew - Step end time.
 * @param yOld - State vector at `tOld`.
 * @param F - 7 coefficient rows `F[0..6]` of length `n`.
 * @returns Step interpolant with exact analytical derivative.
 */
export function makeDop853Interpolant(
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  F: readonly (readonly number[])[]
): StepInterpolant {
  const h = tNew - tOld;
  const n = yOld.length;
  const ya = yOld.slice();
  const coeffs = F.map((row) => row.slice());
  const numTerms = coeffs.length;

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return ya.slice();
      const x = (t - tOld) / h;
      const omx = 1 - x;
      const out = new Array<number>(n).fill(0);
      for (let idx = 0; idx < numTerms; idx++) {
        const row = coeffs[numTerms - 1 - idx];
        const factor = idx % 2 === 0 ? x : omx;
        for (let i = 0; i < n; i++) {
          out[i] = (out[i] + row[i]) * factor;
        }
      }
      for (let i = 0; i < n; i++) out[i] += ya[i];
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) {
        // At x = 0: dy/dt = (F[0] + F[1]) / h; fallback zero if h === 0
        return new Array<number>(n).fill(0);
      }
      const x = (t - tOld) / h;
      const omx = 1 - x;
      const val = new Array<number>(n).fill(0);
      const dval = new Array<number>(n).fill(0);
      for (let idx = 0; idx < numTerms; idx++) {
        const row = coeffs[numTerms - 1 - idx];
        if (idx % 2 === 0) {
          for (let i = 0; i < n; i++) {
            const v = val[i] + row[i];
            dval[i] = dval[i] * x + v;
            val[i] = v * x;
          }
        } else {
          for (let i = 0; i < n; i++) {
            const v = val[i] + row[i];
            dval[i] = dval[i] * omx - v;
            val[i] = v * omx;
          }
        }
      }
      for (let i = 0; i < n; i++) dval[i] /= h;
      return dval;
    },
  };
}

/**
 * Exact 3rd-order Radau IIA collocation polynomial interpolant (SciPy `RadauDenseOutput`).
 *
 * Uses the stage increments `Z[0..2]` at Radau nodes `c = [(4 - sqrt(6))/10, (4 + sqrt(6))/10, 1]`
 * to build the unique cubic passing through `(0, 0)` and `(c_k, Z_k)`.
 *
 * @param tOld - Step start time.
 * @param tNew - Step end time.
 * @param yOld - State vector at `tOld`.
 * @param Z - Stage increments `[Z0, Z1, Z2]`.
 * @returns Step interpolant with exact analytical derivative.
 */
export function makeRadauInterpolant(
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  Z: readonly [readonly number[], readonly number[], readonly number[]]
): StepInterpolant {
  const h = tNew - tOld;
  const n = yOld.length;
  const ya = yOld.slice();
  const s6 = Math.sqrt(6);
  const c0 = (4 - s6) / 10;
  const c1 = (4 + s6) / 10;
  const c2 = 1;

  // Solve Vandermonde system for a1*x + a2*x^2 + a3*x^3 = Z_k at x = c0, c1, c2.
  // Using Lagrange basis for p(x)/x on nodes c0, c1, c2:
  // p(x) = sum_{k=0}^2 Z_k * (x / c_k) * prod_{j!=k} (x - c_j)/(c_k - c_j)
  const d0 = c0 * (c0 - c1) * (c0 - c2);
  const d1 = c1 * (c1 - c0) * (c1 - c2);
  const d2 = c2 * (c2 - c0) * (c2 - c1);

  // Expand each basis polynomial x*(x - ca)*(x - cb) = x^3 - (ca+cb)*x^2 + (ca*cb)*x
  const a1 = new Array<number>(n);
  const a2 = new Array<number>(n);
  const a3 = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const w0 = Z[0][i] / d0;
    const w1 = Z[1][i] / d1;
    const w2 = Z[2][i] / d2;
    a3[i] = w0 + w1 + w2;
    a2[i] = -(w0 * (c1 + c2) + w1 * (c0 + c2) + w2 * (c0 + c1));
    a1[i] = w0 * (c1 * c2) + w1 * (c0 * c2) + w2 * (c0 * c1);
  }

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return ya.slice();
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        out[i] = ya[i] + ((a3[i] * x + a2[i]) * x + a1[i]) * x;
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) return new Array<number>(n).fill(0);
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        out[i] = ((3 * a3[i] * x + 2 * a2[i]) * x + a1[i]) / h;
      }
      return out;
    },
  };
}

/**
 * Exact variable-order BDF backward-difference polynomial interpolant (SciPy `BdfDenseOutput`).
 *
 * Evaluates `y(t) = D[0] + sum_{k=1}^{order} D[k] * prod_{j=0}^{k-1} ((t - t_shift[j]) / (h * (j + 1)))`
 * and its analytical derivative via the product rule.
 *
 * @param tOld - Step start time.
 * @param tNew - Step end time.
 * @param order - Active BDF order (1..5).
 * @param D - Snapshot of difference rows `D[0..order]`.
 * @param h - Signed step size `tNew - tOld`.
 * @returns Step interpolant with exact analytical derivative.
 */
export function makeBdfInterpolant(
  tOld: number,
  tNew: number,
  order: number,
  D: readonly (readonly number[])[],
  h: number
): StepInterpolant {
  const n = D[0].length;
  const rows = D.slice(0, order + 1).map((r) => r.slice());

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return rows[0].slice();
      const out = rows[0].slice();
      let prod = 1;
      for (let k = 1; k <= order; k++) {
        const tShift = tNew - (k - 1) * h;
        prod *= (t - tShift) / (h * k);
        const dk = rows[k];
        for (let i = 0; i < n; i++) {
          out[i] += dk[i] * prod;
        }
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) return new Array<number>(n).fill(0);
      const out = new Array<number>(n).fill(0);
      let prod = 1;
      let dprod = 0;
      for (let k = 1; k <= order; k++) {
        const tShift = tNew - (k - 1) * h;
        const denom = h * k;
        const factor = (t - tShift) / denom;
        const dfactor = 1 / denom;
        dprod = dprod * factor + prod * dfactor;
        prod *= factor;
        const dk = rows[k];
        for (let i = 0; i < n; i++) {
          out[i] += dk[i] * dprod;
        }
      }
      return out;
    },
  };
}

/**
 * Exact degree-4 C^1 collocation interpolant for 4-stage Lobatto IIIa (`bvp5c`).
 *
 * Matches `S(tOld) = yOld` and `S'(tOld + c_k h) = f_k` at the 4 Gauss-Lobatto nodes
 * `c = [0, (5 - sqrt(5))/10, (5 + sqrt(5))/10, 1]`.
 *
 * @param tOld - Subinterval left endpoint.
 * @param tNew - Subinterval right endpoint.
 * @param yOld - State at `tOld`.
 * @param f0 - Derivative at `tOld`.
 * @param f1 - Derivative at `tOld + c1 * h`.
 * @param f2 - Derivative at `tOld + c2 * h`.
 * @param f3 - Derivative at `tNew`.
 * @returns Degree-4 step interpolant with exact cubic derivative.
 */
export function makeLobatto5Interpolant(
  tOld: number,
  tNew: number,
  yOld: readonly number[],
  f0: readonly number[],
  f1: readonly number[],
  f2: readonly number[],
  f3: readonly number[]
): StepInterpolant {
  const h = tNew - tOld;
  const n = yOld.length;
  const ya = yOld.slice();
  const s5 = Math.sqrt(5);
  const c = [0, (5 - s5) / 10, (5 + s5) / 10, 1];
  const fs = [f0, f1, f2, f3];

  // Expand the unique cubic derivative polynomial S'(tOld + x*h) = d0 + d1*x + d2*x^2 + d3*x^3
  // via Lagrange interpolation on nodes c[0..3].
  // Each basis L_k(x) = prod_{j!=k} (x - c_j) / prod_{j!=k} (c_k - c_j).
  const basisCoeffs: [number, number, number, number][] = [];
  for (let k = 0; k < 4; k++) {
    const others = c.filter((_, j) => j !== k);
    const denom = (c[k] - others[0]) * (c[k] - others[1]) * (c[k] - others[2]);
    const e1 = others[0] + others[1] + others[2];
    const e2 = others[0] * others[1] + others[0] * others[2] + others[1] * others[2];
    const e3 = others[0] * others[1] * others[2];
    basisCoeffs.push([-e3 / denom, e2 / denom, -e1 / denom, 1 / denom]);
  }

  const d0 = new Array<number>(n).fill(0);
  const d1 = new Array<number>(n).fill(0);
  const d2 = new Array<number>(n).fill(0);
  const d3 = new Array<number>(n).fill(0);
  for (let k = 0; k < 4; k++) {
    const [b0, b1, b2, b3] = basisCoeffs[k];
    const fk = fs[k];
    for (let i = 0; i < n; i++) {
      const v = fk[i];
      d0[i] += b0 * v;
      d1[i] += b1 * v;
      d2[i] += b2 * v;
      d3[i] += b3 * v;
    }
  }

  return {
    tOld,
    tNew,
    eval(t: number): number[] {
      if (h === 0) return ya.slice();
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        // Integral of (d0 + d1*u + d2*u^2 + d3*u^3) from 0 to x
        const integral = (((0.25 * d3[i] * x + (1 / 3) * d2[i]) * x + 0.5 * d1[i]) * x + d0[i]) * x;
        out[i] = ya[i] + h * integral;
      }
      return out;
    },
    evalDerivative(t: number): number[] {
      if (h === 0) return f0.slice();
      const x = (t - tOld) / h;
      const out = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        out[i] = ((d3[i] * x + d2[i]) * x + d1[i]) * x + d0[i];
      }
      return out;
    },
  };
}

/**
 * Piecewise continuous-extension dense-output solution for IVP, BVP, DDE, and DAE solvers.
 *
 * Supports both forward (`t_0 <= t_m`) and backward (`t_0 >= t_m`) integration intervals,
 * scalar or batch query evaluation via {@link eval} and {@link evalMany}, and exact
 * first-derivative evaluation via {@link evalDerivative}.
 */
export class IvpSolution implements IvpSolutionLike {
  /** Breakpoint times `t_0, t_1, ..., t_m` in integration order. */
  public readonly ts: readonly number[];
  /** Per-step continuous interpolants (length `ts.length - 1`). */
  public readonly interpolants: readonly StepInterpolant[];
  /** Minimum time in the covered domain. */
  public readonly tMin: number;
  /** Maximum time in the covered domain. */
  public readonly tMax: number;
  /** True if `ts` is non-decreasing (forward integration). */
  public readonly ascending: boolean;
  /** State dimension `n`. */
  public readonly dim: number;

  /**
   * Construct a piecewise continuous solution from step breakpoints and interpolants.
   *
   * @param ts - Breakpoint times of length `m + 1` (`m >= 0`).
   * @param interpolants - Per-step interpolants of length `m` (empty only if `ts.length === 1`).
   * @param fallbackState - State at `ts[0]` when `interpolants` is empty (zero-length span).
   */
  constructor(
    ts: readonly number[],
    interpolants: readonly StepInterpolant[],
    private readonly fallbackState?: readonly number[]
  ) {
    if (ts.length === 0) {
      throw new RangeError('IvpSolution: ts must contain at least one time point');
    }
    if (ts.length > 1 && interpolants.length !== ts.length - 1) {
      throw new RangeError(
        `IvpSolution: expected ${ts.length - 1} interpolants for ${ts.length} time points, got ${interpolants.length}`
      );
    }
    this.ts = ts.slice();
    this.interpolants = interpolants.slice();
    const first = ts[0];
    const last = ts[ts.length - 1];
    this.ascending = last >= first;
    this.tMin = Math.min(first, last);
    this.tMax = Math.max(first, last);
    this.dim =
      interpolants.length > 0 ? interpolants[0].eval(first).length : (fallbackState?.length ?? 0);
  }

  /** Locate the segment index `k` such that `t` lies in segment `[ts[k], ts[k + 1]]`. */
  private _findSegment(t: number): number {
    const m = this.interpolants.length;
    if (m <= 1) return 0;
    const ts = this.ts;
    if (this.ascending) {
      if (t <= ts[0]) return 0;
      if (t >= ts[m]) return m - 1;
      let lo = 0;
      let hi = m;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >>> 1;
        if (ts[mid] <= t) lo = mid;
        else hi = mid;
      }
      return lo;
    }
    // Descending (backward integration)
    if (t >= ts[0]) return 0;
    if (t <= ts[m]) return m - 1;
    let lo = 0;
    let hi = m;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (ts[mid] >= t) lo = mid;
      else hi = mid;
    }
    return lo;
  }

  /**
   * Evaluate the continuous solution at a single time `t`.
   *
   * Returns a vector of `NaN`s when `t` is `NaN`.
   *
   * @param t - Query time.
   * @returns Interpolated state vector `y(t)`.
   */
  public eval(t: number): number[] {
    if (Number.isNaN(t)) {
      return new Array<number>(this.dim).fill(NaN);
    }
    if (this.interpolants.length === 0) {
      return (this.fallbackState ?? []).slice();
    }
    const seg = this._findSegment(t);
    return this.interpolants[seg].eval(t);
  }

  /**
   * Evaluate the continuous solution at an array of query times.
   *
   * @param ts - Query times.
   * @returns Array of state vectors `[y(ts[0]), y(ts[1]), ...]`.
   */
  public evalMany(ts: readonly number[]): number[][] {
    return ts.map((t) => this.eval(t));
  }

  /**
   * Evaluate the analytical first derivative `y'(t)` of the continuous solution at `t`.
   *
   * @param t - Query time.
   * @returns Interpolated derivative vector `y'(t)`.
   */
  public evalDerivative(t: number): number[] {
    if (Number.isNaN(t)) {
      return new Array<number>(this.dim).fill(NaN);
    }
    if (this.interpolants.length === 0) {
      return new Array<number>(this.dim).fill(0);
    }
    const seg = this._findSegment(t);
    return this.interpolants[seg].evalDerivative(t);
  }
}

/**
 * Build a piecewise cubic-Hermite {@link IvpSolution} from a discrete trajectory and its
 * derivatives.
 *
 * @param ts - Accepted time points.
 * @param ys - State vectors at each time point.
 * @param fs - Derivative vectors at each time point.
 * @returns Piecewise C^1 Hermite `IvpSolution`.
 */
export function buildHermiteSolution(
  ts: readonly number[],
  ys: readonly (readonly number[])[],
  fs: readonly (readonly number[])[]
): IvpSolution {
  if (ts.length <= 1) {
    return new IvpSolution(ts, [], ys[0]);
  }
  const interps: StepInterpolant[] = [];
  for (let i = 0; i < ts.length - 1; i++) {
    interps.push(makeHermiteInterpolant(ts[i], ts[i + 1], ys[i], ys[i + 1], fs[i], fs[i + 1]));
  }
  return new IvpSolution(ts, interps);
}

/**
 * Build a fallback piecewise-linear / finite-difference-Hermite {@link IvpSolution} from
 * a plain `{ t, y }` trajectory when no explicit derivatives or `sol` are present.
 */
function buildFallbackSolution(
  ts: readonly number[],
  ys: readonly (readonly number[])[]
): IvpSolution {
  const m = ts.length;
  if (m <= 1) return new IvpSolution(ts, [], ys[0]);
  const n = ys[0].length;
  // Estimate nodal derivatives via centered second-order finite differences (Catmull-Rom / PCHIP-like)
  const fs: number[][] = Array.from({ length: m }, () => new Array<number>(n).fill(0));
  for (let k = 0; k < m; k++) {
    if (k === 0) {
      const h = ts[1] - ts[0];
      for (let i = 0; i < n; i++) fs[0][i] = h === 0 ? 0 : (ys[1][i] - ys[0][i]) / h;
    } else if (k === m - 1) {
      const h = ts[m - 1] - ts[m - 2];
      for (let i = 0; i < n; i++) fs[m - 1][i] = h === 0 ? 0 : (ys[m - 1][i] - ys[m - 2][i]) / h;
    } else {
      const h1 = ts[k] - ts[k - 1];
      const h2 = ts[k + 1] - ts[k];
      const denom = h1 + h2;
      for (let i = 0; i < n; i++) {
        if (denom === 0 || h1 === 0 || h2 === 0) {
          fs[k][i] = 0;
        } else {
          const s1 = (ys[k][i] - ys[k - 1][i]) / h1;
          const s2 = (ys[k + 1][i] - ys[k][i]) / h2;
          fs[k][i] = (h2 * s1 + h1 * s2) / denom;
        }
      }
    }
  }
  return buildHermiteSolution(ts, ys, fs);
}

/** Solution containers accepted by MATLAB-compatible {@link deval}. */
export type DevalSource =
  | IvpSolutionLike
  | {
      sol?: IvpSolutionLike;
      t?: readonly number[];
      x?: readonly number[];
      y?: readonly (readonly number[])[] | readonly number[];
      yp?: readonly (readonly number[])[];
      Time?: readonly number[];
      Solution?: readonly (readonly number[])[];
      yInterp?: (t: number) => number[] | number;
    };

/** Resolve any supported solution container into an {@link IvpSolutionLike}. */
function resolveDevalSolution(source: DevalSource): IvpSolutionLike {
  if (!source || typeof source !== 'object') {
    throw new TypeError('deval: first argument must be a solution object or IvpSolution');
  }
  if ('eval' in source && typeof source.eval === 'function' && 'tMin' in source) {
    return source as IvpSolutionLike;
  }
  const obj = source as Exclude<DevalSource, IvpSolutionLike>;
  if (obj.sol && typeof obj.sol.eval === 'function') {
    return obj.sol;
  }
  const ts = obj.t ?? obj.x ?? obj.Time;
  const rawY = obj.y ?? obj.Solution;
  if (Array.isArray(ts) && ts.length > 0 && Array.isArray(rawY) && rawY.length === ts.length) {
    const ys: number[][] = rawY.map((row) =>
      Array.isArray(row) ? (row as number[]).slice() : [Number(row)]
    );
    if (Array.isArray(obj.yp) && obj.yp.length === ts.length) {
      return buildHermiteSolution(ts, ys, obj.yp);
    }
    return buildFallbackSolution(ts, ys);
  }
  throw new TypeError(
    'deval: solution must be an IvpSolution or carry a `sol` interpolant or `{ t, y }` arrays'
  );
}

/**
 * MATLAB-compatible dense solution evaluator `deval(sol, xint, idx?)`.
 *
 * Evaluates the continuous extension of an ODE, BVP, DDE, or DAE solution at scalar or
 * array query point(s) `xint` within `[tMin, tMax]`. Optionally selects a subset of state
 * component indices `idx` (0-based) or returns both values and first derivatives when
 * `options.returnDerivative` is `true`.
 *
 * @param sol - Solution object (`IvpSolution`, `SolveIvpResult`, `ODEResults`, `BvpSolution`, `DdeAdvancedSolution`, `Ode15iResult`, or `{ t, y }`).
 * @param xint - Scalar query time or array of query times within the solution domain.
 * @param idxOrOptions - Optional 0-based state component index/indices, or options `{ returnDerivative?: boolean; allowExtrapolation?: boolean }`.
 * @param optionsArg - Optional `{ returnDerivative?: boolean; allowExtrapolation?: boolean }` when `idxOrOptions` specifies component indices.
 * @returns Evaluated state(s) (`number[]` for scalar `xint`, `number[][]` for array `xint`),
 *          or `{ y, yp }` when `returnDerivative` is `true`.
 */
export function deval(
  sol: DevalSource,
  xint: number | readonly number[],
  idxOrOptions?:
    number | readonly number[] | { returnDerivative?: boolean; allowExtrapolation?: boolean },
  optionsArg?: { returnDerivative?: boolean; allowExtrapolation?: boolean }
): number[] | number[][] | { y: number[] | number[][]; yp: number[] | number[][] } {
  const interp = resolveDevalSolution(sol);
  const thirdIsOpts =
    idxOrOptions !== undefined && typeof idxOrOptions === 'object' && !Array.isArray(idxOrOptions);
  const idx = thirdIsOpts ? undefined : (idxOrOptions as number | readonly number[] | undefined);
  const options = thirdIsOpts
    ? (idxOrOptions as { returnDerivative?: boolean; allowExtrapolation?: boolean })
    : optionsArg;
  const allowExtrap = options?.allowExtrapolation === true;
  const wantDeriv = options?.returnDerivative === true;

  const isScalar = typeof xint === 'number';
  const queries = isScalar ? [xint] : Array.from(xint);

  // Domain check with tiny floating-point slack matching MATLAB/SciPy boundary tolerance
  const span = Math.max(1, interp.tMax - interp.tMin);
  const eps = 1e-12 * span;
  for (const q of queries) {
    if (typeof q !== 'number') {
      throw new TypeError('deval: query points xint must be numbers');
    }
    if (!Number.isFinite(q)) {
      if (Number.isNaN(q)) continue;
      throw new RangeError(`deval: query point ${q} must be finite`);
    }
    if (!allowExtrap && (q < interp.tMin - eps || q > interp.tMax + eps)) {
      throw new RangeError(
        `deval: query point ${q} is outside the solution interval [${interp.tMin}, ${interp.tMax}]`
      );
    }
  }

  let selectIndices: number[] | null = null;
  if (idx !== undefined) {
    selectIndices = typeof idx === 'number' ? [idx] : Array.from(idx);
  }

  const pick = (vec: number[]): number[] => {
    if (selectIndices === null) return vec;
    return selectIndices.map((k) => {
      if (!Number.isInteger(k) || k < 0 || k >= vec.length) {
        throw new RangeError(
          `deval: component index ${k} out of bounds for state dimension ${vec.length}`
        );
      }
      return vec[k];
    });
  };

  const vals = queries.map((q) => pick(interp.eval(q)));
  if (!wantDeriv) {
    return isScalar ? vals[0] : vals;
  }
  const derivs = queries.map((q) => pick(interp.evalDerivative(q)));
  return {
    y: isScalar ? vals[0] : vals,
    yp: isScalar ? derivs[0] : derivs,
  };
}
