/**
 * Univariate B-spline operations, FITPACK-style splines, penalized GCV smoothing
 * splines, parametric splines, and Mathcad Durbin-Watson knot-selected splines
 * for `#1642` (`FN-NUM-6-p2`).
 *
 * Implements:
 * - {@link generate_knots} (`scipy.interpolate.generate_knots`)
 * - {@link splinsert} / {@link bsplineInsert} (`scipy.interpolate.insert`)
 * - {@link InterpolatedUnivariateSpline} (`scipy.interpolate.InterpolatedUnivariateSpline`)
 * - {@link LSQUnivariateSpline} (`scipy.interpolate.LSQUnivariateSpline`)
 * - {@link make_lsq_spline} (`scipy.interpolate.make_lsq_spline`)
 * - {@link make_smoothing_spline} (`scipy.interpolate.make_smoothing_spline`)
 * - {@link make_splrep} (`scipy.interpolate.make_splrep`)
 * - {@link make_splprep} (`scipy.interpolate.make_splprep`)
 * - {@link spalde} (`scipy.interpolate.spalde`)
 * - {@link splder} (`scipy.interpolate.splder`)
 * - {@link splantider} (`scipy.interpolate.splantider`)
 * - {@link splint} (`scipy.interpolate.splint`)
 * - {@link splprep} (`scipy.interpolate.splprep`)
 * - {@link sproot} (`scipy.interpolate.sproot`)
 * - {@link Spline2} (Mathcad `Spline2` Durbin-Watson adaptive knot selection)
 *
 * @packageDocumentation
 */

import { durbinWatson } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  P2BSpline,
  p2AssertFinite,
  p2AssertFiniteScalar,
  p2AssertIntRange,
  p2AssertNonDecreasing,
  p2AssertStrictIncreasing,
  p2BasisDerivatives,
  p2BSplineAntiderivativeTuple,
  p2BSplineDerivativeTuple,
  p2BSplineIntegrate,
  p2BuildDesignMatrix,
  p2ClampedKnots,
  p2CubicBSplineRoots,
  p2EvalBSpline1D,
  p2EvalBSplineExt,
  p2FindSpan,
  p2InsertKnotOnce,
  p2NormalizeExt,
  p2NotAKnotKnots,
  p2SolveBanded,
  p2SolveDense,
  p2SolveWeightedLSQ,
  p2ToVector,
  p2UnpackTck,
  type P2ParametricTckTuple,
  type P2TckInput,
  type P2TckTuple,
  type P2VectorInput,
} from './p2-core.js';

/** Options for {@link generate_knots}. */
export interface GenerateKnotsOptions {
  /** Positive data weights (default all `1`). */
  w?: P2VectorInput;
  /** Lower domain boundary (default `x[0]`). */
  xb?: number;
  /** Upper domain boundary (default `x[x.length - 1]`). */
  xe?: number;
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Target weighted residual sum of squares (`s >= 0`, default `0`). */
  s?: number;
  /** Maximum total knot count (default `x.length + k + 1`). */
  nest?: number;
  /** Boundary condition (`'periodic'` or `null`/`undefined`). */
  bcType?: 'periodic' | null;
}

/** Options for {@link InterpolatedUnivariateSpline}. */
export interface InterpolatedUnivariateSplineOptions {
  /** Positive data weights (accepted for SciPy API parity; exact interpolation uses `s = 0`). */
  w?: P2VectorInput;
  /** Domain bounding box `[xb, xe]` (defaults to `[x[0], x[n - 1]]`). */
  bbox?: readonly [number | null | undefined, number | null | undefined];
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Extrapolation mode (`0|'extrapolate'`, `1|'zeros'`, `2|'raise'`, `3|'const'`, default `0`). */
  ext?: 0 | 1 | 2 | 3 | 'extrapolate' | 'zeros' | 'raise' | 'const';
  /** Validate that `x` and `y` contain only finite values (default `true`). */
  checkFinite?: boolean;
}

/** Options for {@link LSQUnivariateSpline}. */
export interface LSQUnivariateSplineOptions {
  /** Positive data weights (FITPACK convention `sum (w_i * (y_i - S(x_i)))^2`, default all `1`). */
  w?: P2VectorInput;
  /** Domain bounding box `[xb, xe]` (defaults to `[x[0], x[n - 1]]`). */
  bbox?: readonly [number | null | undefined, number | null | undefined];
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Extrapolation mode (`0|'extrapolate'`, `1|'zeros'`, `2|'raise'`, `3|'const'`, default `0`). */
  ext?: 0 | 1 | 2 | 3 | 'extrapolate' | 'zeros' | 'raise' | 'const';
  /** Validate that `x`, `y`, `t`, `w` contain only finite values (default `true`). */
  checkFinite?: boolean;
}

/** Options for {@link make_lsq_spline}. */
export interface MakeLsqSplineOptions {
  /** Positive data weights (`sum (w_i * (y_i - S(x_i)))^2`, default all `1`). */
  w?: P2VectorInput;
  /** Validate finite inputs (default `true`). */
  checkFinite?: boolean;
}

/** Options for {@link make_smoothing_spline}. */
export interface MakeSmoothingSplineOptions {
  /** Positive data weights (`sum w_i * (y_i - f(x_i))^2 + lam * integral (f''(u))^2 du`). */
  w?: P2VectorInput;
  /** Non-negative regularization parameter (`null`/`undefined` selects optimal GCV `lam`). */
  lam?: number | null;
}

/** Options for {@link make_splrep}. */
export interface MakeSplrepOptions {
  /** Positive data weights (default all `1`). */
  w?: P2VectorInput;
  /** Lower domain boundary (default `x[0]`). */
  xb?: number;
  /** Upper domain boundary (default `x[x.length - 1]`). */
  xe?: number;
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Target weighted residual sum of squares (`>= 0`, default `0`). */
  s?: number;
  /** Explicit knot vector (overrides adaptive knot generation). */
  t?: P2VectorInput;
  /** Maximum total knot count. */
  nest?: number;
  /** Boundary condition (`'periodic'` or `null`/`undefined`). */
  bcType?: 'periodic' | null;
}

/** Options for {@link make_splprep}. */
export interface MakeSplprepOptions {
  /** Positive data weights (default all `1`). */
  w?: P2VectorInput;
  /** Explicit parameter values `u` in `[ub, ue]` (default normalized chord length on `[0, 1]`). */
  u?: P2VectorInput;
  /** Lower parameter bound (default `u[0]`). */
  ub?: number;
  /** Upper parameter bound (default `u[m - 1]`). */
  ue?: number;
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Target weighted residual sum of squares (`>= 0`, default `0`). */
  s?: number;
  /** Explicit parameter knot vector. */
  t?: P2VectorInput;
  /** Maximum total knot count. */
  nest?: number;
  /** Boundary condition (`'periodic'` or `null`/`undefined`). */
  bcType?: 'periodic' | null;
}

/** Options for {@link splprep}. */
export interface SplprepOptions {
  /** Positive data weights (default all `1`). */
  w?: P2VectorInput;
  /** Explicit parameter values `u` (default normalized chord length on `[0, 1]`). */
  u?: P2VectorInput;
  /** Lower parameter bound (default `u[0]`). */
  ub?: number;
  /** Upper parameter bound (default `u[m - 1]`). */
  ue?: number;
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Smoothing factor (`>= 0`; defaults to `m - sqrt(2*m)` when omitted, matching FITPACK). */
  s?: number;
  /** Explicit knot vector (triggers fixed-knot LSQ mode). */
  t?: P2VectorInput;
  /** Maximum knot count. */
  nest?: number;
  /** Non-zero / `true` requests a periodic closed parametric curve (default `0`). */
  per?: number | boolean;
}

/** Options for Mathcad {@link Spline2}. */
export interface Spline2Options {
  /** Spline degree (`1 <= k <= 5`, default `3`). */
  k?: number;
  /** Maximum number of interior knots inserted (default `Math.max(0, x.length - k - 2)`). */
  maxKnots?: number;
  /** Target Durbin-Watson residual autocorrelation threshold (default `1.5`). */
  dwThreshold?: number;
  /** Optional positive weights per observation. */
  weights?: P2VectorInput;
}

/** Result returned by Mathcad {@link Spline2} when called without evaluation points. */
export interface Spline2Result {
  /** Full clamped knot vector. */
  readonly t: number[];
  /** B-spline control coefficients. */
  readonly c: number[];
  /** Spline degree `k`. */
  readonly k: number;
  /** Selected unique interior knots. */
  readonly knots: number[];
  /** Final Durbin-Watson statistic of fit residuals. */
  readonly dw: number;
  /** Sum of squared residuals of the fitted spline. */
  readonly residual: number;
  /** Evaluate the fitted spline (or its `nu`-th derivative) at scalar or vector `x`. */
  evaluate(x: number, nu?: number): number;
  evaluate(x: P2VectorInput, nu?: number): number[];
  /** Return the `n`-th derivative as a {@link P2BSpline}. */
  derivative(n?: number): P2BSpline;
  /** Compute the exact definite integral over `[a, b]`. */
  integral(a: number, b: number): number;
}

// =============================================================================
// Internal helpers for FITPACK knot generation, smoothing, and GCV
// =============================================================================

/** Parse and validate positive weights of length `n`. */
function parseWeights(fnName: string, w: P2VectorInput | undefined, n: number): number[] {
  if (w === undefined) return new Array<number>(n).fill(1);
  const ws = p2ToVector(fnName, w, 'w');
  if (ws.length !== n) {
    throw new RangeError(`${fnName}: w must have length ${n} (got ${ws.length})`);
  }
  p2AssertFinite(fnName, ws, 'w');
  for (let i = 0; i < n; i++) {
    if (!(ws[i] > 0)) {
      throw new RangeError(`${fnName}: weights must be strictly positive (w[${i}]=${ws[i]})`);
    }
  }
  return ws;
}

/** Compute weighted residual sum of squares `sum (w_i * (y_i - S(x_i)))^2`. */
function computeWeightedRSS(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  t: readonly number[],
  c: readonly number[],
  k: number
): number {
  let rss = 0;
  for (let i = 0; i < x.length; i++) {
    const r = w[i] * (y[i] - p2EvalBSpline1D(t, c, k, x[i], 0, true));
    rss += r * r;
  }
  return rss;
}

/**
 * Compute jump-discontinuity penalty matrix `D` of the `k`-th derivative across interior knots
 * (Dierckx, *Curve and Surface Fitting with Splines*, §5.2): each row measures the jump
 * `[S^(k)(t_j^+) - S^(k)(t_j^-)]` as a linear combination of the B-spline coefficients `c`.
 */
function buildDerivativeJumpMatrix(t: readonly number[], k: number): number[][] {
  const n = t.length - k - 1;
  const numInterior = n - k - 1;
  if (numInterior <= 0) return [];
  const rows: number[][] = [];
  for (let idx = 0; idx < numInterior; idx++) {
    const j = k + 1 + idx;
    const knot = t[j];
    // Skip duplicate interior knots
    if (knot <= t[j - 1]) continue;
    const spanL = j - 1;
    let spanR = j;
    while (spanR < n - 1 && t[spanR] === t[spanR + 1]) spanR++;
    if (t[spanL] === t[spanL + 1] || t[spanR] === t[spanR + 1]) continue;
    const dL = p2BasisDerivatives(spanL, knot, k, t, k)[k];
    const dR = p2BasisDerivatives(spanR, knot, k, t, k)[k];
    const row = new Array<number>(n).fill(0);
    for (let r = 0; r <= k; r++) row[spanR - k + r] += dR[r];
    for (let r = 0; r <= k; r++) row[spanL - k + r] -= dL[r];
    rows.push(row);
  }
  return rows;
}

/**
 * Fit a penalized B-spline on fixed knots `t` minimizing
 * `sum (w_i (y_i - S(x_i)))^2 + p * ||D c||_2^2` where `p >= 0` is chosen so that
 * weighted RSS hits target `s` (when `fp(0) < s < fp(inf)`).
 */
function fitPenalizedSplineOnKnots(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  t: readonly number[],
  k: number,
  s: number
): number[] {
  const A = p2BuildDesignMatrix(x, t, k);
  const cUnpen = p2SolveWeightedLSQ(A, y, w);
  if (s <= 0) return cUnpen;
  const fp0 = computeWeightedRSS(x, y, w, t, cUnpen, k);
  if (fp0 >= s) return cUnpen;

  const D = buildDerivativeJumpMatrix(t, k);
  if (D.length === 0) return cUnpen;

  const m = x.length;
  const n = t.length - k - 1;
  // Precompute normal matrices G = A^T W^2 A, g = A^T W^2 y, H = D^T D
  const G: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const g = new Array<number>(n).fill(0);
  for (let i = 0; i < m; i++) {
    const wi2 = w[i] * w[i];
    const row = A[i];
    for (let a = 0; a < n; a++) {
      if (row[a] === 0) continue;
      g[a] += wi2 * row[a] * y[i];
      for (let b = a; b < n; b++) {
        G[a][b] += wi2 * row[a] * row[b];
      }
    }
  }
  const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (const row of D) {
    for (let a = 0; a < n; a++) {
      if (row[a] === 0) continue;
      for (let b = a; b < n; b++) {
        H[a][b] += row[a] * row[b];
      }
    }
  }
  for (let a = 0; a < n; a++) {
    for (let b = 0; b < a; b++) {
      G[a][b] = G[b][a];
      H[a][b] = H[b][a];
    }
  }

  const solveForP = (p: number): { c: number[]; fp: number } => {
    const M: number[][] = Array.from({ length: n }, (_, a) =>
      Array.from({ length: n }, (__, b) => G[a][b] + p * H[a][b])
    );
    const c = p2SolveDense(M, g);
    const fp = computeWeightedRSS(x, y, w, t, c, k);
    return { c, fp };
  };

  // Bracket p so fp(pLo) <= s <= fp(pHi)
  let pLo = 0;
  let pHi = 1e-12;
  let best = solveForP(pHi);
  let tries = 0;
  while (best.fp < s && tries < 60) {
    pLo = pHi;
    pHi *= 4;
    try {
      best = solveForP(pHi);
    } catch {
      break;
    }
    tries++;
  }
  if (best.fp < s) return best.c;

  // Bisection on log/linear scale to match fp(p) = s within 1e-3 relative tolerance (FITPACK tol)
  let cBest = best.c;
  for (let it = 0; it < 50; it++) {
    const pMid = pLo > 0 ? Math.sqrt(pLo * pHi) : 0.5 * pHi;
    let mid: { c: number[]; fp: number };
    try {
      mid = solveForP(pMid);
    } catch {
      pHi = pMid;
      continue;
    }
    cBest = mid.c;
    if (Math.abs(mid.fp - s) <= 1e-4 * s) break;
    if (mid.fp < s) pLo = pMid;
    else pHi = pMid;
  }
  return cBest;
}

/** Build periodic knots of period `per = xe - xb` from interior knots `interior` in `(xb, xe)`. */
function buildPeriodicKnots(
  xb: number,
  xe: number,
  interior: readonly number[],
  k: number
): number[] {
  const period = xe - xb;
  const base = [xb, ...interior, xe];
  const m = base.length - 1; // number of spans
  const t: number[] = [];
  for (let i = k; i >= 1; i--) {
    const idx = (((m - i) % m) + m) % m;
    const wraps = Math.ceil(i / m);
    t.push(base[idx] - wraps * period);
  }
  for (const v of base) t.push(v);
  for (let i = 1; i <= k; i++) {
    const idx = i % m;
    const wraps = Math.floor((i - 1) / m) + 1;
    t.push(base[idx] + wraps * period);
  }
  return t;
}

/** Fit a periodic B-spline on periodic knots `t` (`c[nFree + j] = c[j]` for `j = 0..k-1`). */
function fitPeriodicBSpline(
  x: readonly number[],
  y: readonly number[],
  w: readonly number[],
  t: readonly number[],
  k: number
): number[] {
  const nTotal = t.length - k - 1;
  const nFree = nTotal - k;
  const AFull = p2BuildDesignMatrix(x, t, k);
  const APer: number[][] = Array.from({ length: x.length }, (_, i) => {
    const row = new Array<number>(nFree).fill(0);
    for (let j = 0; j < nTotal; j++) {
      row[j % nFree] += AFull[i][j];
    }
    return row;
  });
  const cFree = p2SolveWeightedLSQ(APer, y, w);
  const cFull = new Array<number>(nTotal);
  for (let j = 0; j < nTotal; j++) {
    cFull[j] = cFree[j % nFree];
  }
  return cFull;
}

/** Divided-difference coefficients `1 / prod_{j != i} (xs[i] - xs[j])` used by `make_smoothing_spline`. */
function coeffOfDividedDiff(xs: readonly number[]): number[] {
  const n = xs.length;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let p = 1;
    for (let j = 0; j < n; j++) {
      if (j !== i) p *= xs[i] - xs[j];
    }
    out[i] = 1 / p;
  }
  return out;
}

/** Symmetric banded product `X^T W Y` for 5-banded `(2,2)` matrices -> upper 4-banded `(0,3)` storage. */
function bandedSymXtWY(
  X: readonly (readonly number[])[],
  w: readonly number[],
  Y: readonly (readonly number[])[]
): number[][] {
  const n = X[0].length;
  const WY: number[][] = Y.map((row) => [...row]);
  for (let j = 0; j < n; j++) WY[2][j] *= w[j];
  for (let i = 0; i < 2; i++) {
    const shift = 2 - i;
    for (let j = shift; j < n; j++) WY[i][j] *= w[j - shift];
    const shiftLo = i + 1;
    for (let j = 0; j < n - shiftLo; j++) WY[3 + i][j] *= w[j + shiftLo];
  }
  const res: number[][] = Array.from({ length: 4 }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    const jMax = Math.min(n - i, 4);
    for (let j = 0; j < jMax; j++) {
      let s = 0;
      for (let r = 0; r < 5 - j; r++) {
        s += X[j + r][i] * WY[r][i + j];
      }
      res[3 - j][i + j] = s;
    }
  }
  return res;
}

/** Upper banded Cholesky factorization `A = U^T U` for symmetric positive-definite 4-band upper storage `[4][n]`. */
function choleskyBandedUpper4(A: readonly (readonly number[])[]): number[][] | null {
  const n = A[0].length;
  const U: number[][] = Array.from({ length: 4 }, () => new Array<number>(n).fill(0));
  for (let j = 0; j < n; j++) {
    const iStart = Math.max(0, j - 3);
    for (let i = iStart; i < j; i++) {
      let sum = A[3 + i - j][j];
      for (let k = iStart; k < i; k++) {
        sum -= U[3 + k - i][i] * U[3 + k - j][j];
      }
      U[3 + i - j][j] = sum / U[3][i];
    }
    let diag = A[3][j];
    for (let k = iStart; k < j; k++) {
      const v = U[3 + k - j][j];
      diag -= v * v;
    }
    if (!(diag > 0) || !Number.isFinite(diag)) return null;
    U[3][j] = Math.sqrt(diag);
  }
  return U;
}

/** Hutchinson & de Hoog (1985) central-3-band inverse of symmetric banded `A` (`[4][n]` upper storage). */
function computeBandedCentralInv(A: readonly (readonly number[])[]): number[][] | null {
  const U = choleskyBandedUpper4(A);
  if (U === null) return null;
  const n = U[0].length;
  const D = new Array<number>(n);
  for (let j = 0; j < n; j++) {
    const uDiag = U[3][j];
    D[j] = 1 / (uDiag * uDiag);
  }
  for (let band = 1; band <= 3; band++) {
    const rowIdx = 3 - band;
    for (let j = band; j < n; j++) {
      U[rowIdx][j] /= U[3][j - band];
    }
  }
  for (let j = 0; j < n; j++) U[3][j] = 1;

  const B: number[][] = Array.from({ length: 4 }, () => new Array<number>(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    const jMax = Math.min(3, n - i - 1);
    for (let j = jMax; j >= 0; j--) {
      const rng = Math.min(3, n - i - 1);
      let s = 0;
      if (j === 0) {
        for (let k = 1; k <= rng; k++) {
          s -= U[3 - k][i + k] * B[3 - k][i + k];
        }
        B[3][i] = s + D[i];
      } else {
        for (let k = 1; k <= rng; k++) {
          const diag = Math.abs(k - j);
          const ind = i + Math.min(k, j);
          s -= U[3 - k][i + k] * B[3 - diag][ind + diag];
        }
        B[3 - j][i + j] = s;
      }
    }
  }
  for (let j = 0; j < n; j++) B[0][j] = 0;
  return B;
}

/** Brent's bounded 1-D scalar minimization on `[a, b]` (matching `scipy.optimize.minimize_scalar(..., method='Bounded')`). */
function brentBoundedMinimize(
  f: (x: number) => number,
  a: number,
  b: number,
  xatol = 1e-5
): number {
  const golden = 0.5 * (3 - Math.sqrt(5));
  let xa = a;
  let xb = b;
  let xf = xa + golden * (xb - xa);
  let x = xf;
  let w = xf;
  let v = xf;
  let fx = f(x);
  let fw = fx;
  let fv = fx;
  let d = 0;
  let e = 0;

  for (let iter = 0; iter < 500; iter++) {
    const xm = 0.5 * (xa + xb);
    const tol1 = Math.sqrt(Number.EPSILON) * Math.abs(x) + xatol / 3;
    const tol2 = 2 * tol1;
    if (Math.abs(x - xm) <= tol2 - 0.5 * (xb - xa)) break;

    let useGolden = true;
    let u = x;
    if (Math.abs(e) > tol1) {
      const r = (x - w) * (fx - fv);
      let q = (x - v) * (fx - fw);
      let p = (x - v) * q - (x - w) * r;
      q = 2 * (q - r);
      if (q > 0) p = -p;
      q = Math.abs(q);
      const etemp = e;
      e = d;
      if (Math.abs(p) < Math.abs(0.5 * q * etemp) && p > q * (xa - x) && p < q * (xb - x)) {
        d = p / q;
        u = x + d;
        if (u - xa < tol2 || xb - u < tol2) {
          d = x < xm ? tol1 : -tol1;
        }
        useGolden = false;
      }
    }
    if (useGolden) {
      e = x >= xm ? xa - x : xb - x;
      d = golden * e;
    }
    u = Math.abs(d) >= tol1 ? x + d : x + (d > 0 ? tol1 : -tol1);
    const fu = f(u);
    if (fu <= fx) {
      if (u >= x) xa = x;
      else xb = x;
      v = w;
      fv = fw;
      w = x;
      fw = fx;
      x = u;
      fx = fu;
    } else {
      if (u < x) xa = u;
      else xb = u;
      if (fu <= fw || w === x) {
        v = w;
        fv = fw;
        w = u;
        fw = fu;
      } else if (fu <= fv || v === x || v === w) {
        v = u;
        fv = fu;
      }
    }
  }
  return x;
}

// =============================================================================
// Row 2: generate_knots
// =============================================================================

/**
 * Generator yielding knot vectors of increasing length for smoothing B-spline
 * approximation (`scipy.interpolate.generate_knots`).
 *
 * Starts from the minimal clamped knot vector `[xb]*(k+1) + [xe]*(k+1)` and
 * iteratively inserts knots in intervals with maximum weighted residual until
 * the least-squares weighted residual drops to `<= s` or `nest` knots are reached.
 *
 * @param x - Strictly increasing abscissae
 * @param y - Ordinates of same length as `x`
 * @param options - Optional {@link GenerateKnotsOptions}
 * @returns Iterator yielding successive candidate knot vectors `number[]`
 */
export function* generate_knots(
  x: P2VectorInput,
  y: P2VectorInput,
  options: GenerateKnotsOptions = {}
): IterableIterator<number[]> {
  const xs = p2ToVector('generate_knots', x, 'x');
  const ys = p2ToVector('generate_knots', y, 'y');
  const k = p2AssertIntRange('generate_knots', options.k ?? 3, 1, 5, 'k');
  p2AssertStrictIncreasing('generate_knots', xs, k + 1, 'x');
  if (ys.length !== xs.length) {
    throw new RangeError(
      `generate_knots: x and y must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('generate_knots', ys, 'y');
  const m = xs.length;
  const ws = parseWeights('generate_knots', options.w, m);
  const xb =
    options.xb !== undefined ? p2AssertFiniteScalar('generate_knots', options.xb, 'xb') : xs[0];
  const xe =
    options.xe !== undefined ? p2AssertFiniteScalar('generate_knots', options.xe, 'xe') : xs[m - 1];
  if (xb > xs[0] || xe < xs[m - 1] || !(xe > xb)) {
    throw new RangeError('generate_knots: must satisfy xb <= x[0] < x[-1] <= xe');
  }
  const s = options.s !== undefined ? p2AssertFiniteScalar('generate_knots', options.s, 's') : 0;
  if (s < 0) throw new RangeError('generate_knots: s must be non-negative');
  const periodic = options.bcType === 'periodic';
  const nest =
    options.nest !== undefined
      ? p2AssertIntRange('generate_knots', options.nest, 2 * (k + 1), m + k + 1 + 2 * k, 'nest')
      : m + k + 1;

  const interior: number[] = [];

  while (true) {
    const t = periodic
      ? buildPeriodicKnots(xb, xe, interior, k)
      : p2ClampedKnots(xb, xe, interior, k);
    yield [...t];

    const c = periodic
      ? fitPeriodicBSpline(xs, ys, ws, t, k)
      : p2SolveWeightedLSQ(p2BuildDesignMatrix(xs, t, k), ys, ws);
    const fp = computeWeightedRSS(xs, ys, ws, t, c, k);
    if (fp <= s || t.length >= nest || interior.length >= m - k - 1) {
      return;
    }

    // Dierckx interval selection: split interval with largest local weighted residual sum
    const edges = [xb, ...interior, xe];
    let bestSpan = -1;
    let bestErr = -1;
    let bestDataIdx: number[] = [];
    for (let sp = 0; sp < edges.length - 1; sp++) {
      const lo = edges[sp];
      const hi = edges[sp + 1];
      let err = 0;
      const inside: number[] = [];
      for (let i = 0; i < m; i++) {
        if (xs[i] >= lo && xs[i] <= hi) {
          const r = ws[i] * (ys[i] - p2EvalBSpline1D(t, c, k, xs[i], 0, true));
          err += r * r;
          if (xs[i] > lo && xs[i] < hi) inside.push(i);
        }
      }
      if (inside.length > 0 && err > bestErr) {
        bestErr = err;
        bestSpan = sp;
        bestDataIdx = inside;
      }
    }
    if (bestSpan < 0 || bestDataIdx.length === 0) return;

    // Insert knot at median interior data site in the worst interval (Dierckx rule)
    const newKnot = xs[bestDataIdx[Math.floor(bestDataIdx.length / 2)]];
    if (interior.includes(newKnot)) return;
    interior.push(newKnot);
    interior.sort((a, b) => a - b);
  }
}

// =============================================================================
// Row 3: splinsert / bsplineInsert (scipy.interpolate.insert)
// =============================================================================

/**
 * Insert a knot `x` with multiplicity `m` into a univariate B-spline without
 * changing the spline function (`scipy.interpolate.insert`, Boehm's algorithm).
 *
 * Exported as `splinsert` (and aliased as {@link bsplineInsert}) because the bare
 * identifier `insert` is owned by array/list manipulation (`numpy.insert` / Wolfram `Insert`).
 *
 * @param x - Knot location to insert (`t[k] <= x <= t[n]`)
 * @param tck - B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @param m - Number of times to insert `x` (default `1`)
 * @param per - Non-zero / `true` for periodic B-spline knot insertion (default `0`)
 * @returns Updated `{ t, c, k }` tuple representing the identical spline
 */
export function splinsert(
  x: number,
  tck: P2TckInput,
  m = 1,
  per: number | boolean = 0
): P2TckTuple {
  const xVal = p2AssertFiniteScalar('splinsert', x, 'x');
  const mInt = p2AssertIntRange('splinsert', m, 1, 20, 'm');
  const { t, c, k } = p2UnpackTck('splinsert', tck);
  const n = t.length - k - 1;
  const a = t[k];
  const b = t[n];
  if (xVal < a || xVal > b) {
    throw new RangeError(`splinsert: x=${xVal} must lie in spline domain [${a}, ${b}]`);
  }

  let existingMult = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === xVal) existingMult++;
  }
  if (existingMult + mInt > k + 1) {
    throw new RangeError(
      `splinsert: resulting knot multiplicity ${existingMult + mInt} exceeds k + 1 (${k + 1})`
    );
  }

  let cur: P2TckTuple = { t: [...t], c: [...c], k };
  const isPeriodic = per !== 0 && per !== false;
  for (let step = 0; step < mInt; step++) {
    cur = p2InsertKnotOnce(cur.t, cur.c, cur.k, xVal);
    if (isPeriodic) {
      // Maintain periodic tie on the last `k` coefficients
      const nNew = cur.c.length;
      const nFree = nNew - k;
      if (nFree > 0) {
        for (let j = 0; j < k; j++) {
          cur.c[nFree + j] = cur.c[j];
        }
      }
    }
  }
  return cur;
}

/** Alias for {@link splinsert} (`scipy.interpolate.insert`). */
export const bsplineInsert = splinsert;

// =============================================================================
// Rows 21, 22, 23, 29, 31: spalde, splantider, splder, splint, sproot
// =============================================================================

/**
 * Evaluate all derivatives `[S(x), S'(x), ..., S^(k)(x)]` of a B-spline at
 * scalar or vector `x` (`scipy.interpolate.spalde`).
 *
 * @param x - Evaluation point (scalar or vector)
 * @param tck - B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @returns Array of length `k + 1` for scalar `x`, or array of such arrays for vector `x`
 */
export function spalde(x: number, tck: P2TckInput): number[];
export function spalde(x: P2VectorInput, tck: P2TckInput): number[][];
export function spalde(x: number | P2VectorInput, tck: P2TckInput): number[] | number[][] {
  const { t, c, k } = p2UnpackTck('spalde', tck);
  const n = t.length - k - 1;

  const evalAll = (xv: number): number[] => {
    if (Number.isNaN(xv)) return new Array<number>(k + 1).fill(NaN);
    const span = p2FindSpan(n, k, xv, t);
    const ders = p2BasisDerivatives(span, xv, k, t, k);
    const out = new Array<number>(k + 1);
    for (let d = 0; d <= k; d++) {
      let s = 0;
      for (let j = 0; j <= k; j++) s += ders[d][j] * c[span - k + j];
      out[d] = s;
    }
    return out;
  };

  if (typeof x === 'number') return evalAll(x);
  const xs = p2ToVector('spalde', x, 'x');
  return xs.map(evalAll);
}

/**
 * Compute a B-spline representation of the `n`-th derivative of a B-spline
 * (`scipy.interpolate.splder`). Negative `n` computes the `(-n)`-th antiderivative.
 *
 * @param tck - B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @param n - Order of derivative (default `1`)
 * @returns Derivative B-spline tuple `{ t, c, k }`
 */
export function splder(tck: P2TckInput, n = 1): P2TckTuple {
  const order = p2AssertIntRange('splder', n, -20, 20, 'n');
  const { t, c, k } = p2UnpackTck('splder', tck);
  if (order < 0) return p2BSplineAntiderivativeTuple(t, c, k, -order);
  if (order > k) {
    throw new RangeError(
      `splder: order of derivative (${order}) must be <= spline degree k (${k})`
    );
  }
  return p2BSplineDerivativeTuple(t, c, k, order);
}

/**
 * Compute a B-spline representation of the `n`-th antiderivative of a B-spline
 * (`scipy.interpolate.splantider`). Negative `n` computes the `(-n)`-th derivative.
 *
 * @param tck - B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @param n - Order of antiderivative (default `1`)
 * @returns Antiderivative B-spline tuple `{ t, c, k }`
 */
export function splantider(tck: P2TckInput, n = 1): P2TckTuple {
  const order = p2AssertIntRange('splantider', n, -20, 20, 'n');
  const { t, c, k } = p2UnpackTck('splantider', tck);
  if (order < 0) return splder({ t, c, k }, -order);
  return p2BSplineAntiderivativeTuple(t, c, k, order);
}

/**
 * Evaluate the exact definite integral of a B-spline between limits `a` and `b`
 * (`scipy.interpolate.splint`).
 *
 * Matches FITPACK/SciPy behavior: the spline is treated as zero outside its knot
 * domain `[t[k], t[n]]`, and swapping `a` and `b` negates the integral.
 *
 * @param a - Lower integration limit
 * @param b - Upper integration limit
 * @param tck - B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @returns Definite integral value
 */
export function splint(a: number, b: number, tck: P2TckInput): number {
  const aVal = p2AssertFiniteScalar('splint', a, 'a');
  const bVal = p2AssertFiniteScalar('splint', b, 'b');
  const { t, c, k } = p2UnpackTck('splint', tck);
  return p2BSplineIntegrate(t, c, k, aVal, bVal, false);
}

/**
 * Find all real roots of a cubic (`k === 3`) B-spline inside its domain
 * (`scipy.interpolate.sproot`).
 *
 * @param tck - Cubic B-spline tuple `{ t, c, k }`, `[t, c, k]`, or `BSpline`-like object
 * @param mest - Optional root-count estimate hint (accepted for SciPy API parity)
 * @returns Sorted array of real roots in `[t[3], t[n]]`
 */
export function sproot(tck: P2TckInput, mest = 10): number[] {
  p2AssertIntRange('sproot', mest, 1, 1_000_000, 'mest');
  const { t, c, k } = p2UnpackTck('sproot', tck);
  if (k !== 3) {
    throw new RangeError('sproot: works only for cubic (k=3) splines');
  }
  return p2CubicBSplineRoots(t, c);
}

// =============================================================================
// Rows 4 & 9: InterpolatedUnivariateSpline & LSQUnivariateSpline
// =============================================================================

/**
 * Exact interpolating univariate B-spline (`scipy.interpolate.InterpolatedUnivariateSpline`).
 *
 * Passes through every `(x[i], y[i])` exactly (`s = 0`) using degree `k` (`1 <= k <= 5`,
 * default `3`) and not-a-knot interior knots.
 */
export class InterpolatedUnivariateSpline {
  /** Knot vector of the fitted B-spline. */
  public readonly t: number[];
  /** Control coefficients of the fitted B-spline. */
  public readonly c: number[];
  /** Spline degree `k`. */
  public readonly k: number;
  private readonly xs: number[];
  private readonly ys: number[];
  private readonly ws: number[];
  private readonly ext: 0 | 1 | 2 | 3;

  /** Construct an exact interpolating B-spline through `(x, y)`. */
  public constructor(
    x: P2VectorInput,
    y: P2VectorInput,
    options: InterpolatedUnivariateSplineOptions = {}
  ) {
    const xs = p2ToVector('InterpolatedUnivariateSpline', x, 'x');
    const ys = p2ToVector('InterpolatedUnivariateSpline', y, 'y');
    const k = p2AssertIntRange('InterpolatedUnivariateSpline', options.k ?? 3, 1, 5, 'k');
    p2AssertStrictIncreasing('InterpolatedUnivariateSpline', xs, k + 1, 'x');
    if (ys.length !== xs.length) {
      throw new RangeError(
        `InterpolatedUnivariateSpline: x and y must have the same length (${xs.length} vs ${ys.length})`
      );
    }
    if (options.checkFinite !== false) {
      p2AssertFinite('InterpolatedUnivariateSpline', ys, 'y');
    }
    const n = xs.length;
    const ws = parseWeights('InterpolatedUnivariateSpline', options.w, n);
    const xb =
      options.bbox?.[0] !== undefined && options.bbox[0] !== null
        ? p2AssertFiniteScalar('InterpolatedUnivariateSpline', options.bbox[0], 'bbox[0]')
        : xs[0];
    const xe =
      options.bbox?.[1] !== undefined && options.bbox[1] !== null
        ? p2AssertFiniteScalar('InterpolatedUnivariateSpline', options.bbox[1], 'bbox[1]')
        : xs[n - 1];
    if (xb > xs[0] || xe < xs[n - 1] || !(xe > xb)) {
      throw new RangeError('InterpolatedUnivariateSpline: bbox must enclose x');
    }
    this.ext = p2NormalizeExt('InterpolatedUnivariateSpline', options.ext);
    const t = p2NotAKnotKnots(xs, k, xb, xe);
    const A = p2BuildDesignMatrix(xs, t, k);
    const c = p2SolveDense(A, ys);
    this.t = t;
    this.c = c;
    this.k = k;
    this.xs = xs;
    this.ys = ys;
    this.ws = ws;
  }

  /** Evaluate the spline or its `nu`-th derivative at scalar or vector `x`. */
  public evaluate(x: number, nu?: number): number;
  public evaluate(x: P2VectorInput, nu?: number): number[];
  public evaluate(x: number | P2VectorInput, nu = 0): number | number[] {
    const nuInt = p2AssertIntRange('InterpolatedUnivariateSpline.evaluate', nu, 0, 20, 'nu');
    if (typeof x === 'number') {
      return p2EvalBSplineExt(
        'InterpolatedUnivariateSpline',
        this.t,
        this.c,
        this.k,
        x,
        nuInt,
        this.ext
      );
    }
    const xs = p2ToVector('InterpolatedUnivariateSpline.evaluate', x, 'x');
    return xs.map((xi) =>
      p2EvalBSplineExt('InterpolatedUnivariateSpline', this.t, this.c, this.k, xi, nuInt, this.ext)
    );
  }

  /** Evaluate all derivatives `[S(x), S'(x), ..., S^(k)(x)]` at scalar `x`. */
  public derivatives(x: number): number[] {
    return spalde(x, { t: this.t, c: this.c, k: this.k });
  }

  /** Return the `n`-th derivative as a {@link P2BSpline}. */
  public derivative(n = 1): P2BSpline {
    const d = splder({ t: this.t, c: this.c, k: this.k }, n);
    return new P2BSpline(d.t, d.c, d.k, this.ext === 0);
  }

  /** Return the `n`-th antiderivative as a {@link P2BSpline}. */
  public antiderivative(n = 1): P2BSpline {
    const a = splantider({ t: this.t, c: this.c, k: this.k }, n);
    return new P2BSpline(a.t, a.c, a.k, this.ext === 0);
  }

  /** Compute the definite integral over `[a, b]`. */
  public integral(a: number, b: number): number {
    return splint(a, b, { t: this.t, c: this.c, k: this.k });
  }

  /** Return all real roots of the cubic spline inside its domain. */
  public roots(): number[] {
    return sproot({ t: this.t, c: this.c, k: this.k });
  }

  /** Return the unique domain knots (matching SciPy `get_knots()`). */
  public getKnots(): number[] {
    const n = this.t.length - this.k - 1;
    const out: number[] = [];
    for (let i = this.k; i <= n; i++) {
      if (out.length === 0 || this.t[i] !== out[out.length - 1]) out.push(this.t[i]);
    }
    return out;
  }

  /** Snake_case alias for {@link getKnots}. */
  public get_knots(): number[] {
    return this.getKnots();
  }

  /** Return a copy of the B-spline coefficients. */
  public getCoeffs(): number[] {
    return [...this.c];
  }

  /** Snake_case alias for {@link getCoeffs}. */
  public get_coeffs(): number[] {
    return this.getCoeffs();
  }

  /** Return the weighted sum of squared residuals (near `0` for exact interpolation). */
  public getResidual(): number {
    return computeWeightedRSS(this.xs, this.ys, this.ws, this.t, this.c, this.k);
  }

  /** Snake_case alias for {@link getResidual}. */
  public get_residual(): number {
    return this.getResidual();
  }
}

/**
 * Weighted least-squares univariate B-spline with caller-specified interior knots
 * (`scipy.interpolate.LSQUnivariateSpline`).
 *
 * Minimizes `sum_i (w_i * (y_i - S(x_i)))^2` over the B-spline space defined by
 * interior knots `t` clamped to `bbox` with degree `k`.
 */
export class LSQUnivariateSpline {
  /** Full clamped knot vector `[xb]*(k+1) + interior + [xe]*(k+1)`. */
  public readonly t: number[];
  /** Fitted least-squares B-spline coefficients. */
  public readonly c: number[];
  /** Spline degree `k`. */
  public readonly k: number;
  private readonly xs: number[];
  private readonly ys: number[];
  private readonly ws: number[];
  private readonly ext: 0 | 1 | 2 | 3;

  /** Construct a weighted least-squares univariate spline with interior knots `t`. */
  public constructor(
    x: P2VectorInput,
    y: P2VectorInput,
    t: P2VectorInput,
    options: LSQUnivariateSplineOptions = {}
  ) {
    const xs = p2ToVector('LSQUnivariateSpline', x, 'x');
    const ys = p2ToVector('LSQUnivariateSpline', y, 'y');
    const interior = p2ToVector('LSQUnivariateSpline', t, 't');
    const k = p2AssertIntRange('LSQUnivariateSpline', options.k ?? 3, 1, 5, 'k');
    p2AssertStrictIncreasing('LSQUnivariateSpline', xs, k + 1, 'x');
    if (ys.length !== xs.length) {
      throw new RangeError(
        `LSQUnivariateSpline: x and y must have the same length (${xs.length} vs ${ys.length})`
      );
    }
    if (options.checkFinite !== false) {
      p2AssertFinite('LSQUnivariateSpline', ys, 'y');
      p2AssertFinite('LSQUnivariateSpline', interior, 't');
    }
    const n = xs.length;
    const ws = parseWeights('LSQUnivariateSpline', options.w, n);
    const xb =
      options.bbox?.[0] !== undefined && options.bbox[0] !== null
        ? p2AssertFiniteScalar('LSQUnivariateSpline', options.bbox[0], 'bbox[0]')
        : xs[0];
    const xe =
      options.bbox?.[1] !== undefined && options.bbox[1] !== null
        ? p2AssertFiniteScalar('LSQUnivariateSpline', options.bbox[1], 'bbox[1]')
        : xs[n - 1];
    if (xb > xs[0] || xe < xs[n - 1] || !(xe > xb)) {
      throw new RangeError('LSQUnivariateSpline: bbox must enclose x');
    }
    for (let i = 0; i < interior.length; i++) {
      if (!(interior[i] > xb && interior[i] < xe)) {
        throw new RangeError('LSQUnivariateSpline: interior knots t must lie strictly inside bbox');
      }
      if (i > 0 && interior[i] < interior[i - 1]) {
        throw new RangeError('LSQUnivariateSpline: interior knots t must be non-decreasing');
      }
    }
    const fullT = p2ClampedKnots(xb, xe, interior, k);
    const numCoef = fullT.length - k - 1;
    if (numCoef > n) {
      throw new RangeError(
        `LSQUnivariateSpline: too many interior knots (${interior.length}) for ${n} data points and degree ${k}`
      );
    }
    this.ext = p2NormalizeExt('LSQUnivariateSpline', options.ext);
    const A = p2BuildDesignMatrix(xs, fullT, k);
    const c = p2SolveWeightedLSQ(A, ys, ws);
    this.t = fullT;
    this.c = c;
    this.k = k;
    this.xs = xs;
    this.ys = ys;
    this.ws = ws;
  }

  /** Evaluate the spline or its `nu`-th derivative at scalar or vector `x`. */
  public evaluate(x: number, nu?: number): number;
  public evaluate(x: P2VectorInput, nu?: number): number[];
  public evaluate(x: number | P2VectorInput, nu = 0): number | number[] {
    const nuInt = p2AssertIntRange('LSQUnivariateSpline.evaluate', nu, 0, 20, 'nu');
    if (typeof x === 'number') {
      return p2EvalBSplineExt('LSQUnivariateSpline', this.t, this.c, this.k, x, nuInt, this.ext);
    }
    const xs = p2ToVector('LSQUnivariateSpline.evaluate', x, 'x');
    return xs.map((xi) =>
      p2EvalBSplineExt('LSQUnivariateSpline', this.t, this.c, this.k, xi, nuInt, this.ext)
    );
  }

  /** Evaluate all derivatives `[S(x), S'(x), ..., S^(k)(x)]` at scalar `x`. */
  public derivatives(x: number): number[] {
    return spalde(x, { t: this.t, c: this.c, k: this.k });
  }

  /** Return the `n`-th derivative as a {@link P2BSpline}. */
  public derivative(n = 1): P2BSpline {
    const d = splder({ t: this.t, c: this.c, k: this.k }, n);
    return new P2BSpline(d.t, d.c, d.k, this.ext === 0);
  }

  /** Return the `n`-th antiderivative as a {@link P2BSpline}. */
  public antiderivative(n = 1): P2BSpline {
    const a = splantider({ t: this.t, c: this.c, k: this.k }, n);
    return new P2BSpline(a.t, a.c, a.k, this.ext === 0);
  }

  /** Compute the definite integral over `[a, b]`. */
  public integral(a: number, b: number): number {
    return splint(a, b, { t: this.t, c: this.c, k: this.k });
  }

  /** Return all real roots of the cubic spline inside its domain. */
  public roots(): number[] {
    return sproot({ t: this.t, c: this.c, k: this.k });
  }

  /** Return the unique domain knots. */
  public getKnots(): number[] {
    const n = this.t.length - this.k - 1;
    const out: number[] = [];
    for (let i = this.k; i <= n; i++) {
      if (out.length === 0 || this.t[i] !== out[out.length - 1]) out.push(this.t[i]);
    }
    return out;
  }

  /** Snake_case alias for {@link getKnots}. */
  public get_knots(): number[] {
    return this.getKnots();
  }

  /** Return a copy of the B-spline coefficients. */
  public getCoeffs(): number[] {
    return [...this.c];
  }

  /** Snake_case alias for {@link getCoeffs}. */
  public get_coeffs(): number[] {
    return this.getCoeffs();
  }

  /** Return the weighted sum of squared residuals `sum (w_i * (y_i - S(x_i)))^2`. */
  public getResidual(): number {
    return computeWeightedRSS(this.xs, this.ys, this.ws, this.t, this.c, this.k);
  }

  /** Snake_case alias for {@link getResidual}. */
  public get_residual(): number {
    return this.getResidual();
  }
}

// =============================================================================
// Row 10: make_lsq_spline
// =============================================================================

/**
 * Compute the (coefficients of) an LSQ-fitting B-spline for a caller-supplied
 * full knot vector `t` (`scipy.interpolate.make_lsq_spline`).
 *
 * Minimizes `sum_i (w_i * (y_i - S(x_i)))^2` via Householder QR factorization.
 *
 * @param x - Strictly increasing abscissae
 * @param y - Ordinates of same length as `x`
 * @param t - Full non-decreasing knot vector of length `>= 2 * (k + 1)`
 * @param k - Spline degree (default `3`)
 * @param optionsOrWeights - Optional {@link MakeLsqSplineOptions} or weight vector `w`
 * @returns Fitted {@link P2BSpline}
 */
export function make_lsq_spline(
  x: P2VectorInput,
  y: P2VectorInput,
  t: P2VectorInput,
  k = 3,
  optionsOrWeights?: MakeLsqSplineOptions | P2VectorInput
): P2BSpline {
  const xs = p2ToVector('make_lsq_spline', x, 'x');
  const ys = p2ToVector('make_lsq_spline', y, 'y');
  const knots = p2ToVector('make_lsq_spline', t, 't');
  const deg = p2AssertIntRange('make_lsq_spline', k, 0, 10, 'k');
  p2AssertStrictIncreasing('make_lsq_spline', xs, deg + 1, 'x');
  if (ys.length !== xs.length) {
    throw new RangeError(
      `make_lsq_spline: x and y must have the same length (${xs.length} vs ${ys.length})`
    );
  }

  let wInput: P2VectorInput | undefined;
  let checkFinite = true;
  if (optionsOrWeights !== undefined) {
    if (
      Array.isArray(optionsOrWeights) ||
      optionsOrWeights instanceof Float64Array ||
      !('w' in optionsOrWeights || 'checkFinite' in optionsOrWeights)
    ) {
      wInput = optionsOrWeights as P2VectorInput;
    } else {
      wInput = optionsOrWeights.w;
      checkFinite = optionsOrWeights.checkFinite ?? true;
    }
  }
  if (checkFinite) {
    p2AssertFinite('make_lsq_spline', ys, 'y');
    p2AssertFinite('make_lsq_spline', knots, 't');
  }
  p2AssertNonDecreasing('make_lsq_spline', knots, 2 * (deg + 1), 't');
  const numCoef = knots.length - deg - 1;
  if (numCoef > xs.length) {
    throw new RangeError(
      `make_lsq_spline: need at least ${numCoef} data points for knot vector of length ${knots.length} and degree ${deg}`
    );
  }
  const ws = parseWeights('make_lsq_spline', wInput, xs.length);
  const A = p2BuildDesignMatrix(xs, knots, deg);
  const c = p2SolveWeightedLSQ(A, ys, ws);
  return new P2BSpline(knots, c, deg, true);
}

// =============================================================================
// Row 11: make_smoothing_spline
// =============================================================================

/**
 * Compute a natural cubic smoothing B-spline solving the penalized weighted
 * regression problem (`scipy.interpolate.make_smoothing_spline`):
 *
 * `min_f sum_i w_i * (y_i - f(x_i))^2 + lam * integral_{x_0}^{x_{n-1}} (f''(u))^2 du`
 *
 * Uses the Lyche-Schumaker natural cubic B-spline basis (5-banded system) and,
 * when `lam` is omitted or `null`, selects `lam` automatically via Generalized
 * Cross-Validation (Hutchinson & de Hoog, 1985; Wahba, 1990).
 *
 * @param x - Strictly increasing abscissae (`length >= 5`)
 * @param y - Ordinates of same length as `x`
 * @param options - Optional {@link MakeSmoothingSplineOptions} (`w`, `lam`)
 * @returns Fitted natural cubic {@link P2BSpline}
 */
export function make_smoothing_spline(
  x: P2VectorInput,
  y: P2VectorInput,
  options: MakeSmoothingSplineOptions = {}
): P2BSpline {
  const xs = p2ToVector('make_smoothing_spline', x, 'x');
  const ys = p2ToVector('make_smoothing_spline', y, 'y');
  p2AssertStrictIncreasing('make_smoothing_spline', xs, 5, 'x');
  if (ys.length !== xs.length) {
    throw new RangeError(
      `make_smoothing_spline: x and y must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('make_smoothing_spline', ys, 'y');
  const n = xs.length;
  const ws = parseWeights('make_smoothing_spline', options.w, n);

  if (options.lam !== undefined && options.lam !== null) {
    const lamVal = p2AssertFiniteScalar('make_smoothing_spline', options.lam, 'lam');
    if (lamVal < 0) {
      throw new RangeError('make_smoothing_spline: lam must be non-negative');
    }
  }

  // Knot vector t = [x[0], x[0], x[0], ...x, x[n-1], x[n-1], x[n-1]]
  const t: number[] = [xs[0], xs[0], xs[0], ...xs, xs[n - 1], xs[n - 1], xs[n - 1]];

  // Evaluate cubic B-spline design matrix entries needed for Lyche-Schumaker natural spline basis
  const Xbspl = p2BuildDesignMatrix(xs, t, 3);

  // Build 5-banded matrix X in LAPACK (kl=2, ku=2) storage: shape [5][n]
  const X: number[][] = Array.from({ length: 5 }, () => new Array<number>(n).fill(0));
  for (let band = 1; band <= 3; band++) {
    for (let col = 2; col < n - 2; col++) {
      // X[band][col] = Xbspl[row][col + 1] where band = 2 + row - col => row = col + band - 2
      X[band][col] = Xbspl[col + band - 2][col + 1];
    }
  }
  // Boundary basis change (Lyche & Schumaker / Zemlyanoy eq. 2.1.7)
  X[1][1] = Xbspl[0][0];
  X[2][0] = (xs[2] + xs[1] - 2 * xs[0]) * Xbspl[0][0];
  X[2][1] = Xbspl[1][1] + Xbspl[1][2];
  X[3][0] = (xs[2] - xs[0]) * Xbspl[1][1];
  X[3][1] = Xbspl[2][2];

  X[1][n - 2] = Xbspl[n - 3][n - 1];
  X[1][n - 1] = (xs[n - 1] - xs[n - 3]) * Xbspl[n - 2][n];
  X[2][n - 2] = Xbspl[n - 2][n - 1] + Xbspl[n - 2][n];
  X[2][n - 1] = (2 * xs[n - 1] - xs[n - 2] - xs[n - 3]) * Xbspl[n - 1][n + 1];
  X[3][n - 2] = Xbspl[n - 1][n + 1];

  // Penalty matrix W^{-1} E in 5-banded storage
  const wE: number[][] = Array.from({ length: 5 }, () => new Array<number>(n).fill(0));
  const dd0 = coeffOfDividedDiff(xs.slice(0, 3));
  for (let i = 0; i < 3; i++) wE[2 + i][0] = (6 * dd0[i]) / ws[i];

  const dd1 = coeffOfDividedDiff(xs.slice(0, 4));
  for (let i = 0; i < 4; i++) wE[1 + i][1] = (6 * dd1[i]) / ws[i];

  for (let j = 2; j < n - 2; j++) {
    const span = xs[j + 2] - xs[j - 2];
    const ddj = coeffOfDividedDiff(xs.slice(j - 2, j + 3));
    for (let i = 0; i < 5; i++) {
      wE[i][j] = (6 * span * ddj[i]) / ws[j - 2 + i];
    }
  }

  const ddm2 = coeffOfDividedDiff(xs.slice(n - 4, n));
  for (let i = 0; i < 4; i++) wE[i][n - 2] = (-6 * ddm2[i]) / ws[n - 4 + i];

  const ddm1 = coeffOfDividedDiff(xs.slice(n - 3, n));
  for (let i = 0; i < 3; i++) wE[i][n - 1] = (6 * ddm1[i]) / ws[n - 3 + i];

  let lam: number;
  if (options.lam !== undefined && options.lam !== null) {
    lam = options.lam;
  } else {
    const XtWX = bandedSymXtWY(X, ws, X);
    const XtE = bandedSymXtWY(X, ws, wE);

    const gcvScore = (candidateLam: number): number => {
      const mat: number[][] = Array.from({ length: 5 }, (_, r) =>
        Array.from({ length: n }, (__, col) => X[r][col] + candidateLam * wE[r][col])
      );
      let cNat: number[];
      try {
        cNat = p2SolveBanded(2, 2, mat, ys);
      } catch {
        return Number.POSITIVE_INFINITY;
      }
      // Compute numerator = || candidateLam * wE @ cNat ||_2^2 / n
      let numerSum = 0;
      for (let i = 0; i < n; i++) {
        let ri = 0;
        const jStart = Math.max(0, i - n + 3);
        const jEnd = Math.min(5, i + 3);
        for (let r = jStart; r < jEnd; r++) {
          const col = i + 2 - r;
          ri += wE[r][col] * cNat[col];
        }
        const scaled = candidateLam * ri;
        numerSum += scaled * scaled;
      }
      const numer = numerSum / n;

      // Compute denominator = (1 - tr(B_inv * XtWX) / n)^2
      const lhs: number[][] = Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: n }, (__, col) => XtWX[r][col] + candidateLam * XtE[r][col])
      );
      const bInv = computeBandedCentralInv(lhs);
      if (bInv === null) return Number.POSITIVE_INFINITY;
      let trSum = 0;
      for (let r = 0; r < 4; r++) {
        const mult = r < 3 ? 2 : 1;
        for (let col = 0; col < n; col++) {
          trSum += mult * bInv[r][col] * XtWX[r][col];
        }
      }
      const denom = (1 - trSum / n) * (1 - trSum / n);
      if (!(denom > 0)) return Number.POSITIVE_INFINITY;
      return numer / denom;
    };

    lam = brentBoundedMinimize(gcvScore, 0, n, 1e-5);
  }

  const sys: number[][] = Array.from({ length: 5 }, (_, r) =>
    Array.from({ length: n }, (__, col) => X[r][col] + lam * wE[r][col])
  );
  const cNat = p2SolveBanded(2, 2, sys, ys);

  // Transform back from natural spline basis to full cubic B-spline basis (eq. 2.2.10)
  const c0 = cNat[0];
  const c1 = cNat[1];
  const cm0 = cNat[n - 1];
  const cm1 = cNat[n - 2];
  const cFull: number[] = [
    c0 * (t[5] + t[4] - 2 * t[3]) + c1,
    c0 * (t[5] - t[3]) + c1,
    ...cNat.slice(1, n - 1),
    cm0 * (t[t.length - 4] - t[t.length - 6]) + cm1,
    cm0 * (2 * t[t.length - 4] - t[t.length - 5] - t[t.length - 6]) + cm1,
  ];
  return new P2BSpline(t, cFull, 3, true);
}

// =============================================================================
// Row 13: make_splrep
// =============================================================================

/**
 * Find the B-spline representation of a 1-D curve (`scipy.interpolate.make_splrep`),
 * returning a {@link P2BSpline} object.
 *
 * Uses adaptive knot generation ({@link generate_knots}) and penalized least squares
 * to satisfy weighted residual `<= s` (or exact interpolation when `s === 0` and no `t`).
 *
 * @param x - Strictly increasing abscissae
 * @param y - Ordinates of same length as `x`
 * @param options - Optional {@link MakeSplrepOptions}
 * @returns Fitted {@link P2BSpline}
 */
export function make_splrep(
  x: P2VectorInput,
  y: P2VectorInput,
  options: MakeSplrepOptions = {}
): P2BSpline {
  const xs = p2ToVector('make_splrep', x, 'x');
  const ys = p2ToVector('make_splrep', y, 'y');
  const k = p2AssertIntRange('make_splrep', options.k ?? 3, 1, 5, 'k');
  p2AssertStrictIncreasing('make_splrep', xs, k + 1, 'x');
  if (ys.length !== xs.length) {
    throw new RangeError(
      `make_splrep: x and y must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('make_splrep', ys, 'y');
  const m = xs.length;
  const ws = parseWeights('make_splrep', options.w, m);
  const xb =
    options.xb !== undefined ? p2AssertFiniteScalar('make_splrep', options.xb, 'xb') : xs[0];
  const xe =
    options.xe !== undefined ? p2AssertFiniteScalar('make_splrep', options.xe, 'xe') : xs[m - 1];
  if (xb > xs[0] || xe < xs[m - 1] || !(xe > xb)) {
    throw new RangeError('make_splrep: must satisfy xb <= x[0] < x[-1] <= xe');
  }
  const s = options.s !== undefined ? p2AssertFiniteScalar('make_splrep', options.s, 's') : 0;
  if (s < 0) throw new RangeError('make_splrep: s must be non-negative');
  const periodic = options.bcType === 'periodic';

  if (options.t !== undefined) {
    const tUser = p2ToVector('make_splrep', options.t, 't');
    p2AssertNonDecreasing('make_splrep', tUser, 2 * (k + 1), 't');
    const c = periodic
      ? fitPeriodicBSpline(xs, ys, ws, tUser, k)
      : fitPenalizedSplineOnKnots(xs, ys, ws, tUser, k, s);
    return new P2BSpline(tUser, c, k, periodic ? 'periodic' : true);
  }

  if (s === 0 && !periodic) {
    const t = p2NotAKnotKnots(xs, k, xb, xe);
    const A = p2BuildDesignMatrix(xs, t, k);
    const c = p2SolveDense(A, ys);
    return new P2BSpline(t, c, k, true);
  }

  let bestT: number[] = [];
  for (const kt of generate_knots(xs, ys, {
    w: ws,
    xb,
    xe,
    k,
    s,
    nest: options.nest,
    bcType: options.bcType,
  })) {
    bestT = kt;
  }
  const c = periodic
    ? fitPeriodicBSpline(xs, ys, ws, bestT, k)
    : fitPenalizedSplineOnKnots(xs, ys, ws, bestT, k, s);
  return new P2BSpline(bestT, c, k, periodic ? 'periodic' : true);
}

// =============================================================================
// Rows 12 & 30: make_splprep & splprep
// =============================================================================

/** Compute chord-length parameterization on `[0, 1]` from coordinate arrays `coords[dim][m]`. */
function computeChordLengthU(coords: readonly (readonly number[])[]): number[] {
  const d = coords.length;
  const m = coords[0].length;
  const u = new Array<number>(m).fill(0);
  let total = 0;
  for (let i = 1; i < m; i++) {
    let distSq = 0;
    for (let dim = 0; dim < d; dim++) {
      const diff = coords[dim][i] - coords[dim][i - 1];
      distSq += diff * diff;
    }
    total += Math.sqrt(distSq);
    u[i] = total;
  }
  if (total === 0) {
    for (let i = 0; i < m; i++) u[i] = m > 1 ? i / (m - 1) : 0;
  } else {
    for (let i = 0; i < m; i++) u[i] /= total;
    u[m - 1] = 1;
  }
  return u;
}

/** Shared parametric curve fitting engine for `make_splprep` and `splprep`. */
function fitParametricSpline(
  fnName: string,
  xList: readonly P2VectorInput[],
  opts: {
    w?: P2VectorInput;
    u?: P2VectorInput;
    ub?: number;
    ue?: number;
    k: number;
    s: number;
    t?: P2VectorInput;
    nest?: number;
    periodic: boolean;
  }
): { t: number[]; coefsByDim: number[][]; k: number; u: number[] } {
  if (!Array.isArray(xList) || xList.length === 0) {
    throw new RangeError(`${fnName}: x must be a non-empty array of coordinate vectors`);
  }
  const coords = xList.map((vec, idx) => p2ToVector(fnName, vec, `x[${idx}]`));
  const dim = coords.length;
  const m = coords[0].length;
  if (m <= opts.k) {
    throw new RangeError(`${fnName}: need at least ${opts.k + 1} points for degree ${opts.k}`);
  }
  for (let d = 0; d < dim; d++) {
    if (coords[d].length !== m) {
      throw new RangeError(`${fnName}: all coordinate vectors must have length ${m}`);
    }
    p2AssertFinite(fnName, coords[d], `x[${d}]`);
  }
  const ws = parseWeights(fnName, opts.w, m);
  const u = opts.u !== undefined ? p2ToVector(fnName, opts.u, 'u') : computeChordLengthU(coords);
  if (u.length !== m) {
    throw new RangeError(`${fnName}: u must have length ${m} (got ${u.length})`);
  }
  p2AssertStrictIncreasing(fnName, u, opts.k + 1, 'u');
  const ub = opts.ub !== undefined ? p2AssertFiniteScalar(fnName, opts.ub, 'ub') : u[0];
  const ue = opts.ue !== undefined ? p2AssertFiniteScalar(fnName, opts.ue, 'ue') : u[m - 1];
  if (ub > u[0] || ue < u[m - 1] || !(ue > ub)) {
    throw new RangeError(`${fnName}: parameter bounds [ub, ue] must enclose u`);
  }

  const k = opts.k;
  const s = opts.s;
  const periodic = opts.periodic;
  const nest = opts.nest ?? m + k + 1;

  const evalMultiRSS = (
    tVec: readonly number[],
    cByDim: readonly (readonly number[])[]
  ): number => {
    let total = 0;
    for (let i = 0; i < m; i++) {
      let sq = 0;
      for (let d = 0; d < dim; d++) {
        const diff = coords[d][i] - p2EvalBSpline1D(tVec, cByDim[d], k, u[i], 0, true);
        sq += diff * diff;
      }
      total += ws[i] * ws[i] * sq;
    }
    return total;
  };

  const fitOnT = (tVec: readonly number[]): number[][] => {
    if (periodic) {
      return coords.map((y) => fitPeriodicBSpline(u, y, ws, tVec, k));
    }
    const A = p2BuildDesignMatrix(u, tVec, k);
    return coords.map((y) => p2SolveWeightedLSQ(A, y, ws));
  };

  let t: number[];
  if (opts.t !== undefined) {
    t = p2ToVector(fnName, opts.t, 't');
    p2AssertNonDecreasing(fnName, t, 2 * (k + 1), 't');
  } else if (s === 0 && !periodic) {
    t = p2NotAKnotKnots(u, k, ub, ue);
  } else {
    const interior: number[] = [];
    while (true) {
      t = periodic ? buildPeriodicKnots(ub, ue, interior, k) : p2ClampedKnots(ub, ue, interior, k);
      const cTmp = fitOnT(t);
      const fp = evalMultiRSS(t, cTmp);
      if (fp <= s || t.length >= nest || interior.length >= m - k - 1) break;
      const edges = [ub, ...interior, ue];
      let bestErr = -1;
      let bestInside: number[] = [];
      for (let sp = 0; sp < edges.length - 1; sp++) {
        const lo = edges[sp];
        const hi = edges[sp + 1];
        let err = 0;
        const inside: number[] = [];
        for (let i = 0; i < m; i++) {
          if (u[i] >= lo && u[i] <= hi) {
            let sq = 0;
            for (let d = 0; d < dim; d++) {
              const diff = coords[d][i] - p2EvalBSpline1D(t, cTmp[d], k, u[i], 0, true);
              sq += diff * diff;
            }
            err += ws[i] * ws[i] * sq;
            if (u[i] > lo && u[i] < hi) inside.push(i);
          }
        }
        if (inside.length > 0 && err > bestErr) {
          bestErr = err;
          bestInside = inside;
        }
      }
      if (bestInside.length === 0) break;
      const newKnot = u[bestInside[Math.floor(bestInside.length / 2)]];
      if (interior.includes(newKnot)) break;
      interior.push(newKnot);
      interior.sort((a, b) => a - b);
    }
  }

  let coefsByDim: number[][];
  if (s === 0 && opts.t === undefined && !periodic) {
    const A = p2BuildDesignMatrix(u, t, k);
    coefsByDim = coords.map((y) => p2SolveDense(A, y));
  } else if (s > 0 && !periodic) {
    // Share a single smoothing penalty parameter across all coordinate dimensions
    const cUnpen = fitOnT(t);
    const fp0 = evalMultiRSS(t, cUnpen);
    if (fp0 >= s) {
      coefsByDim = cUnpen;
    } else {
      const D = buildDerivativeJumpMatrix(t, k);
      if (D.length === 0) {
        coefsByDim = cUnpen;
      } else {
        const A = p2BuildDesignMatrix(u, t, k);
        const nCoef = t.length - k - 1;
        const G: number[][] = Array.from({ length: nCoef }, () => new Array<number>(nCoef).fill(0));
        const H: number[][] = Array.from({ length: nCoef }, () => new Array<number>(nCoef).fill(0));
        const gs: number[][] = Array.from({ length: dim }, () => new Array<number>(nCoef).fill(0));
        for (let i = 0; i < m; i++) {
          const wi2 = ws[i] * ws[i];
          const row = A[i];
          for (let a = 0; a < nCoef; a++) {
            if (row[a] === 0) continue;
            for (let d = 0; d < dim; d++) gs[d][a] += wi2 * row[a] * coords[d][i];
            for (let b = a; b < nCoef; b++) G[a][b] += wi2 * row[a] * row[b];
          }
        }
        for (const row of D) {
          for (let a = 0; a < nCoef; a++) {
            if (row[a] === 0) continue;
            for (let b = a; b < nCoef; b++) H[a][b] += row[a] * row[b];
          }
        }
        for (let a = 0; a < nCoef; a++) {
          for (let b = 0; b < a; b++) {
            G[a][b] = G[b][a];
            H[a][b] = H[b][a];
          }
        }
        const solveP = (p: number): { cs: number[][]; fp: number } => {
          const M: number[][] = Array.from({ length: nCoef }, (_, a) =>
            Array.from({ length: nCoef }, (__, b) => G[a][b] + p * H[a][b])
          );
          const cs = gs.map((gVec) => p2SolveDense(M, gVec));
          return { cs, fp: evalMultiRSS(t, cs) };
        };
        let pLo = 0;
        let pHi = 1e-12;
        let best = solveP(pHi);
        let tries = 0;
        while (best.fp < s && tries < 60) {
          pLo = pHi;
          pHi *= 4;
          try {
            best = solveP(pHi);
          } catch {
            break;
          }
          tries++;
        }
        coefsByDim = best.cs;
        if (best.fp >= s) {
          for (let it = 0; it < 45; it++) {
            const pMid = pLo > 0 ? Math.sqrt(pLo * pHi) : 0.5 * pHi;
            let mid: { cs: number[][]; fp: number };
            try {
              mid = solveP(pMid);
            } catch {
              pHi = pMid;
              continue;
            }
            coefsByDim = mid.cs;
            if (Math.abs(mid.fp - s) <= 1e-4 * s) break;
            if (mid.fp < s) pLo = pMid;
            else pHi = pMid;
          }
        }
      }
    }
  } else {
    coefsByDim = fitOnT(t);
  }

  return { t, coefsByDim, k, u };
}

/**
 * Find a B-spline representation of a parametric N-D curve (`scipy.interpolate.make_splprep`).
 *
 * Returns a tuple `[spline, u]` where `spline` is a vector-valued {@link P2BSpline}
 * with `c` of shape `[nCoef, dim]` and `u` is the parameter vector.
 *
 * @param x - Array of `dim` coordinate vectors `[x_0, ..., x_{dim-1}]`, each of length `m`
 * @param options - Optional {@link MakeSplprepOptions}
 * @returns Tuple `[P2BSpline, number[]]`
 */
export function make_splprep(
  x: readonly P2VectorInput[],
  options: MakeSplprepOptions = {}
): [P2BSpline, number[]] {
  const k = p2AssertIntRange('make_splprep', options.k ?? 3, 1, 5, 'k');
  const s = options.s !== undefined ? p2AssertFiniteScalar('make_splprep', options.s, 's') : 0;
  if (s < 0) throw new RangeError('make_splprep: s must be non-negative');
  const periodic = options.bcType === 'periodic';
  const fit = fitParametricSpline('make_splprep', x, {
    w: options.w,
    u: options.u,
    ub: options.ub,
    ue: options.ue,
    k,
    s,
    t: options.t,
    nest: options.nest,
    periodic,
  });
  const dim = fit.coefsByDim.length;
  const nCoef = fit.coefsByDim[0].length;
  const cMat: number[][] = Array.from({ length: nCoef }, (_, i) =>
    Array.from({ length: dim }, (__, d) => fit.coefsByDim[d][i])
  );
  return [new P2BSpline(fit.t, cMat, fit.k, periodic ? 'periodic' : true), fit.u];
}

/**
 * Find the FITPACK B-spline representation of an N-D parametric curve
 * (`scipy.interpolate.splprep`).
 *
 * Returns `[tck, u]` where `tck = { t, c, k }` has one coefficient vector `c[d]`
 * per coordinate dimension and `u` is the parameter vector.
 *
 * @param x - Array of `dim` coordinate vectors `[x_0, ..., x_{dim-1}]`, each of length `m`
 * @param options - Optional {@link SplprepOptions}
 * @returns Tuple `[P2ParametricTckTuple, number[]]`
 */
export function splprep(
  x: readonly P2VectorInput[],
  options: SplprepOptions = {}
): [P2ParametricTckTuple, number[]] {
  if (!Array.isArray(x) || x.length === 0) {
    throw new RangeError('splprep: x must be a non-empty array of coordinate vectors');
  }
  const m = p2ToVector('splprep', x[0], 'x[0]').length;
  const k = p2AssertIntRange('splprep', options.k ?? 3, 1, 5, 'k');
  const defaultS = options.t !== undefined ? 0 : Math.max(0, m - Math.sqrt(2 * m));
  const s = options.s !== undefined ? p2AssertFiniteScalar('splprep', options.s, 's') : defaultS;
  if (s < 0) throw new RangeError('splprep: s must be non-negative');
  const periodic = options.per !== undefined && options.per !== 0 && options.per !== false;
  const fit = fitParametricSpline('splprep', x, {
    w: options.w,
    u: options.u,
    ub: options.ub,
    ue: options.ue,
    k,
    s,
    t: options.t,
    nest: options.nest,
    periodic,
  });
  return [{ t: fit.t, c: fit.coefsByDim, k: fit.k }, fit.u];
}

// =============================================================================
// Row 24: Spline2 (Mathcad Durbin-Watson adaptive knot selection)
// =============================================================================

/**
 * Mathcad `Spline2`: B-spline regression with Durbin-Watson adaptive knot selection.
 *
 * Iteratively inserts interior knots in spans with largest residual squared error
 * until the Durbin-Watson autocorrelation statistic of the residuals reaches
 * `dwThreshold` (default `1.5`) or `maxKnots` is reached.
 *
 * - Called as `Spline2(vx, vy, options?)`: returns a {@link Spline2Result} fitted object.
 * - Called as `Spline2(vx, vy, u, options?)`: fits and immediately evaluates at scalar or vector `u`.
 *
 * @param vx - Strictly increasing abscissae
 * @param vy - Ordinates of same length as `vx`
 * @param evalOrOptions - Optional evaluation point(s) `u` or {@link Spline2Options}
 * @param maybeOptions - Optional {@link Spline2Options} when `evalOrOptions` is an evaluation point/vector
 * @returns Fitted {@link Spline2Result} or evaluated value(s)
 */
export function Spline2(
  vx: P2VectorInput,
  vy: P2VectorInput,
  options?: Spline2Options
): Spline2Result;
export function Spline2(
  vx: P2VectorInput,
  vy: P2VectorInput,
  u: number,
  options?: Spline2Options
): number;
export function Spline2(
  vx: P2VectorInput,
  vy: P2VectorInput,
  u: P2VectorInput,
  options?: Spline2Options
): number[];
export function Spline2(
  vx: P2VectorInput,
  vy: P2VectorInput,
  evalOrOptions?: number | P2VectorInput | Spline2Options,
  maybeOptions?: Spline2Options
): Spline2Result | number | number[] {
  const xs = p2ToVector('Spline2', vx, 'vx');
  const ys = p2ToVector('Spline2', vy, 'vy');

  let evalArg: number | P2VectorInput | undefined;
  let opts: Spline2Options = {};
  if (evalOrOptions !== undefined) {
    if (
      typeof evalOrOptions === 'number' ||
      Array.isArray(evalOrOptions) ||
      evalOrOptions instanceof Float64Array ||
      !(
        typeof evalOrOptions === 'object' &&
        evalOrOptions !== null &&
        ('k' in evalOrOptions ||
          'maxKnots' in evalOrOptions ||
          'dwThreshold' in evalOrOptions ||
          'weights' in evalOrOptions ||
          Object.keys(evalOrOptions).length === 0)
      )
    ) {
      evalArg = evalOrOptions as number | P2VectorInput;
      opts = maybeOptions ?? {};
    } else {
      opts = evalOrOptions as Spline2Options;
    }
  }

  const k = p2AssertIntRange('Spline2', opts.k ?? 3, 1, 5, 'k');
  p2AssertStrictIncreasing('Spline2', xs, k + 2, 'vx');
  if (ys.length !== xs.length) {
    throw new RangeError(
      `Spline2: vx and vy must have the same length (${xs.length} vs ${ys.length})`
    );
  }
  p2AssertFinite('Spline2', ys, 'vy');
  const n = xs.length;
  const ws = parseWeights('Spline2', opts.weights, n);
  const maxInterior = p2AssertIntRange(
    'Spline2',
    opts.maxKnots ?? Math.max(0, n - k - 2),
    0,
    Math.max(0, n - k - 1),
    'maxKnots'
  );
  const dwTarget =
    opts.dwThreshold !== undefined
      ? p2AssertFiniteScalar('Spline2', opts.dwThreshold, 'dwThreshold')
      : 1.5;
  if (!(dwTarget >= 0 && dwTarget <= 4)) {
    throw new RangeError('Spline2: dwThreshold must lie in [0, 4]');
  }

  const x0 = xs[0];
  const xN = xs[n - 1];
  const interior: number[] = [];

  const fitAndAnalyze = (
    intKnots: readonly number[]
  ): { t: number[]; c: number[]; residuals: number[]; rss: number; dw: number } => {
    const t = p2ClampedKnots(x0, xN, intKnots, k);
    const A = p2BuildDesignMatrix(xs, t, k);
    const c = p2SolveWeightedLSQ(A, ys, ws);
    const residuals = new Array<number>(n);
    let rss = 0;
    for (let i = 0; i < n; i++) {
      const pred = p2EvalBSpline1D(t, c, k, xs[i], 0, true);
      const r = ys[i] - pred;
      residuals[i] = r;
      rss += r * r;
    }
    const dw = rss <= 1e-24 ? 2.0 : durbinWatson(residuals);
    return { t, c, residuals, rss, dw };
  };

  let state = fitAndAnalyze(interior);
  while (interior.length < maxInterior && state.rss > 1e-24 && state.dw < dwTarget) {
    const edges = [x0, ...interior, xN];
    let bestErr = -1;
    let bestInside: number[] = [];
    for (let sp = 0; sp < edges.length - 1; sp++) {
      const lo = edges[sp];
      const hi = edges[sp + 1];
      let err = 0;
      const inside: number[] = [];
      for (let i = 0; i < n; i++) {
        if (xs[i] >= lo && xs[i] <= hi) {
          err += state.residuals[i] * state.residuals[i];
          if (xs[i] > lo && xs[i] < hi) inside.push(i);
        }
      }
      if (inside.length > 0 && err > bestErr) {
        bestErr = err;
        bestInside = inside;
      }
    }
    if (bestInside.length === 0) break;
    const newKnot = xs[bestInside[Math.floor(bestInside.length / 2)]];
    if (interior.includes(newKnot)) break;
    interior.push(newKnot);
    interior.sort((a, b) => a - b);
    state = fitAndAnalyze(interior);
  }

  const fitted = new P2BSpline(state.t, state.c, k, true);
  if (evalArg !== undefined) {
    if (typeof evalArg === 'number') {
      return p2EvalBSpline1D(state.t, state.c, k, evalArg, 0, true);
    }
    const qs = p2ToVector('Spline2', evalArg, 'u');
    return qs.map((q) => p2EvalBSpline1D(state.t, state.c, k, q, 0, true));
  }

  function evalMethod(x: number, nu?: number): number;
  function evalMethod(x: P2VectorInput, nu?: number): number[];
  function evalMethod(x: number | P2VectorInput, nu = 0): number | number[] {
    const nuInt = p2AssertIntRange('Spline2.evaluate', nu, 0, 20, 'nu');
    if (typeof x === 'number') return p2EvalBSpline1D(state.t, state.c, k, x, nuInt, true);
    const qs = p2ToVector('Spline2.evaluate', x, 'x');
    return qs.map((q) => p2EvalBSpline1D(state.t, state.c, k, q, nuInt, true));
  }

  return {
    t: state.t,
    c: state.c,
    k,
    knots: [...interior],
    dw: state.dw,
    residual: state.rss,
    evaluate: evalMethod,
    derivative: (order = 1) => fitted.derivative(order),
    integral: (a: number, b: number) => splint(a, b, { t: state.t, c: state.c, k }),
  };
}
