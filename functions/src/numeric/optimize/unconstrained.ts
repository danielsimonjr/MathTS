/**
 * Unconstrained and box-constrained multivariate optimization routines:
 * - `fminPowell` (Powell conjugate direction method)
 * - `fminCg` (Polak-Ribière+ nonlinear conjugate gradient)
 * - `fminNcg` (Line-search Newton-CG)
 * - `fminLbfgsB` (Limited-memory BFGS with box bounds, Byrd-Lu-Nocedal-Zhu)
 * - `fminTnc` (Bounded truncated Newton)
 * - `trustNcg` (Steihaug-Toint conjugate-gradient trust-region Newton)
 * - `doglegMinimize` (Dogleg / exact trust-region Newton)
 * - `fminunc` (MATLAB unconstrained optimizer)
 * - `fminsearch` (MATLAB Nelder-Mead simplex optimizer)
 *
 * @packageDocumentation
 */

import { LbfgsInvHessProduct } from './hessian-updates.js';
import { bracket, lineSearch } from './line-search.js';
import { OptimizeResult } from './results.js';
import { fminbnd } from './scalar-roots.js';
import {
  MACHINE_EPS,
  SQRT_EPS,
  assertOptCallable,
  assertOptFiniteVector,
  assertKnownOptions,
  choleskySolve,
  vecDot as dot,
  optEyeMatrix,
  finiteDiffGrad,
  finiteDiffHess,
  optMatVec,
  norm2,
  vecNormInf as normInf,
  normalizeBounds,
  projectBounds,
  projectedGradient,
  type BoxBoundsInput,
} from './validation.js';

/** Common options shared across smooth unconstrained optimizers. */
export interface UnconstrainedOptions {
  /** Analytic gradient function `grad(x)`. Estimated via central differences if omitted. */
  grad?: (x: number[]) => number[];
  /** Alias for `grad` (SciPy naming). */
  jac?: (x: number[]) => number[];
  /** Gradient norm tolerance (default `1e-5` / `1e-8`). */
  gtol?: number;
  /** General tolerance alias. */
  tol?: number;
  /** Maximum iterations. */
  maxiter?: number;
  /** Alias for `maxiter`. */
  maxIter?: number;
}

/** Options for {@link fminPowell}. */
export interface FminPowellOptions {
  /** Relative tolerance in solution `x` (default `1e-4`). */
  xtol?: number;
  /** Relative tolerance in function value `f(x)` (default `1e-4`). */
  ftol?: number;
  /** General tolerance setting both `xtol` and `ftol`. */
  tol?: number;
  /** Maximum iterations (default `1000 * n`). */
  maxiter?: number;
  /** Alias for `maxiter`. */
  maxIter?: number;
  /** Maximum function evaluations (default `1000 * n`). */
  maxfev?: number;
  /** Optional initial direction set (`n x n`). Defaults to coordinate basis. */
  direc?: readonly (readonly number[])[];
  /** Optional box bounds. */
  bounds?: BoxBoundsInput;
}

const POWELL_ALLOWED = new Set([
  'xtol',
  'ftol',
  'tol',
  'maxiter',
  'maxIter',
  'maxfev',
  'direc',
  'bounds',
]);

/**
 * Minimize a function using Powell's modified conjugate-direction method
 * (derivative-free), matching `scipy.optimize.fmin_powell` / `minimize(method='Powell')`.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Starting point.
 * @param opts - Tolerances, iteration limits, initial directions, and optional box `bounds`.
 * @returns {@link OptimizeResult}.
 */
export function fminPowell(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: FminPowellOptions = {}
): OptimizeResult {
  assertOptCallable('fminPowell', f, 'f');
  const start = assertOptFiniteVector('fminPowell', x0, 'x0');
  assertKnownOptions('fminPowell', opts, POWELL_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('fminPowell', opts.bounds, n);
  const xtol = opts.xtol ?? opts.tol ?? 1e-4;
  const ftol = opts.ftol ?? opts.tol ?? 1e-4;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 1000 * n;
  const maxfev = opts.maxfev ?? 2000 * n;

  let nfev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    const v = f(pt);
    return Number.isFinite(v) ? v : Number.POSITIVE_INFINITY;
  };

  let x = projectBounds(start, bounds);
  let fx = evalF(x);
  const direc: number[][] = opts.direc
    ? opts.direc.map((d) => assertOptFiniteVector('fminPowell', d, 'direc'))
    : optEyeMatrix(n, 1);

  const lineMin = (pt: number[], dir: number[], fAtPt: number): { x: number[]; fx: number } => {
    const dNorm = norm2(dir);
    if (dNorm === 0) return { x: pt.slice(), fx: fAtPt };
    const phi = (alpha: number): number => evalF(pt.map((v, i) => v + alpha * dir[i]));

    if (bounds) {
      let lo = -Infinity;
      let hi = Infinity;
      for (let i = 0; i < n; i++) {
        if (Math.abs(dir[i]) < 1e-15) continue;
        const t1 = (bounds[i][0] - pt[i]) / dir[i];
        const t2 = (bounds[i][1] - pt[i]) / dir[i];
        lo = Math.max(lo, Math.min(t1, t2));
        hi = Math.min(hi, Math.max(t1, t2));
      }
      if (!(lo <= hi)) return { x: pt.slice(), fx: fAtPt };
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
        const cap = 1e4 / dNorm;
        lo = Number.isFinite(lo) ? lo : -cap;
        hi = Number.isFinite(hi) ? hi : cap;
      }
      if (hi - lo <= 1e-15) return { x: pt.slice(), fx: fAtPt };
      const res = fminbnd(phi, lo, hi, {
        tol: Math.min(xtol, 1e-8),
        maxIter: 200,
        fullOutput: true,
      });
      const alpha = res.fval <= fAtPt ? res.x : 0;
      const xNew = projectBounds(
        pt.map((v, i) => v + alpha * dir[i]),
        bounds
      );
      return { x: xNew, fx: alpha === 0 ? fAtPt : res.fval };
    }

    // Unbounded: bracket downhill then refine with Brent.
    let brLo = -1;
    let brHi = 1;
    try {
      const br = bracket(phi, 0, 1);
      brLo = Math.min(br.xa, br.xc);
      brHi = Math.max(br.xa, br.xc);
    } catch {
      brLo = -10;
      brHi = 10;
    }
    const res = fminbnd(phi, brLo, brHi, {
      tol: Math.min(xtol, 1e-8),
      maxIter: 200,
      fullOutput: true,
    });
    if (res.fval < fAtPt) {
      return { x: pt.map((v, i) => v + res.x * dir[i]), fx: res.fval };
    }
    return { x: pt.slice(), fx: fAtPt };
  };

  let iter = 0;
  let converged = false;

  for (; iter < maxiter && nfev < maxfev; iter++) {
    const fStart = fx;
    const xStart = x.slice();
    let bigInd = 0;
    let delta = 0;

    for (let i = 0; i < n; i++) {
      const fPrev = fx;
      const stepRes = lineMin(x, direc[i], fx);
      x = stepRes.x;
      fx = stepRes.fx;
      const decrease = fPrev - fx;
      if (decrease > delta) {
        delta = decrease;
        bigInd = i;
      }
      if (nfev >= maxfev) break;
    }

    const fDiff = 2 * Math.abs(fStart - fx);
    const fScale = ftol * (Math.abs(fStart) + Math.abs(fx)) + 1e-20;
    const xDiff = normInf(x.map((v, i) => v - xStart[i]));
    if (fDiff <= fScale && xDiff <= xtol * (1 + normInf(x))) {
      converged = true;
      break;
    }

    const dirNew = x.map((v, i) => v - xStart[i]);
    if (norm2(dirNew) <= 1e-15) {
      converged = true;
      break;
    }
    const xExtrap = projectBounds(
      x.map((v, i) => v + dirNew[i]),
      bounds
    );
    const fExtrap = evalF(xExtrap);

    if (fExtrap < fStart) {
      const t =
        2 * (fStart - 2 * fx + fExtrap) * (fStart - fx - delta) ** 2 -
        delta * (fStart - fExtrap) ** 2;
      if (t < 0) {
        const stepRes = lineMin(x, dirNew, fx);
        x = stepRes.x;
        fx = stepRes.fx;
        direc[bigInd] = direc[n - 1];
        direc[n - 1] = dirNew;
      }
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    success: converged,
    status: converged ? 0 : 1,
    message: converged
      ? 'Optimization terminated successfully.'
      : 'Maximum number of iterations/evaluations exceeded.',
    nit: iter,
    nfev,
    method: 'Powell',
  });
}

/** Options for {@link fminCg}. */
export interface FminCgOptions extends UnconstrainedOptions {
  /** Strong Wolfe c1 (default `1e-4`). */
  c1?: number;
  /** Strong Wolfe c2 (default `0.4`). */
  c2?: number;
}

const CG_ALLOWED = new Set(['grad', 'jac', 'gtol', 'tol', 'maxiter', 'maxIter', 'c1', 'c2']);

/**
 * Minimize a smooth scalar function using Polak-Ribière+ nonlinear conjugate gradient
 * with strong Wolfe line search, matching `scipy.optimize.fmin_cg` / `minimize(method='CG')`.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Starting point.
 * @param opts - Gradient, tolerances, and line search parameters.
 * @returns {@link OptimizeResult}.
 */
export function fminCg(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: FminCgOptions = {}
): OptimizeResult {
  assertOptCallable('fminCg', f, 'f');
  const start = assertOptFiniteVector('fminCg', x0, 'x0');
  assertKnownOptions('fminCg', opts, CG_ALLOWED);

  const n = start.length;
  const userGrad = opts.grad ?? opts.jac;
  if (userGrad !== undefined) assertOptCallable('fminCg', userGrad, 'grad');
  const gtol = opts.gtol ?? opts.tol ?? 1e-5;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 200 * n;
  const c1 = opts.c1 ?? 1e-4;
  const c2 = opts.c2 ?? 0.4;

  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = start.slice();
  let fx = evalF(x);
  let g = evalG(x);
  let oldFval: number | undefined;
  let pk = g.map((v) => -v);
  let iter = 0;
  let converged = normInf(g) <= gtol;

  while (!converged && iter < maxiter) {
    let ls = lineSearch(evalF, evalG, x, pk, {
      gfk: g,
      oldFval: fx,
      oldOldFval: oldFval,
      c1,
      c2,
    });
    if (ls.alpha === null) {
      // Restart with steepest descent if CG direction failed line search.
      pk = g.map((v) => -v);
      ls = lineSearch(evalF, evalG, x, pk, { gfk: g, oldFval: fx, c1, c2 });
    }
    let alpha = ls.alpha;
    let fNext = ls.fval;
    let gNext = ls.grad;
    if (alpha === null || fNext === null) {
      // Backtracking Armijo fallback.
      const slope = dot(g, pk);
      if (!(slope < 0)) {
        pk = g.map((v) => -v);
      }
      const dSlope = dot(g, pk);
      let a = 1;
      let cand = x.map((v, i) => v + a * pk[i]);
      let fCand = evalF(cand);
      let tries = 0;
      while ((fCand > fx + c1 * a * dSlope || !Number.isFinite(fCand)) && tries < 40) {
        a *= 0.5;
        cand = x.map((v, i) => v + a * pk[i]);
        fCand = evalF(cand);
        tries++;
      }
      if (fCand >= fx) break;
      alpha = a;
      fNext = fCand;
      gNext = evalG(cand);
    }

    oldFval = fx;
    x = x.map((v, i) => v + alpha * pk[i]);
    fx = fNext;
    const gNew = gNext ?? evalG(x);

    // Polak-Ribière+ beta = max(0, g_new^T (g_new - g) / (g^T g))
    const gOldNormSq = dot(g, g);
    const y = gNew.map((v, i) => v - g[i]);
    const beta = gOldNormSq > 0 ? Math.max(0, dot(gNew, y) / gOldNormSq) : 0;
    pk = gNew.map((v, i) => -v + beta * pk[i]);
    if (dot(gNew, pk) >= 0) {
      pk = gNew.map((v) => -v);
    }
    g = gNew;
    iter++;
    converged = normInf(g) <= gtol;
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    method: 'CG',
  });
}

/** Options for {@link fminNcg}. */
export interface FminNcgOptions extends UnconstrainedOptions {
  /** Analytic Hessian `(x) => number[][]`. */
  hess?: (x: number[]) => number[][];
  /** Analytic Hessian-vector product `(x, p) => number[]`. */
  hessp?: (x: number[], p: number[]) => number[];
  /** Average relative error in `x` for convergence (default `1e-5`). */
  avextol?: number;
}

const NCG_ALLOWED = new Set([
  'grad',
  'jac',
  'hess',
  'hessp',
  'avextol',
  'gtol',
  'tol',
  'maxiter',
  'maxIter',
]);

/**
 * Line-search Newton-CG minimization, matching `scipy.optimize.fmin_ncg` /
 * `minimize(method='Newton-CG')`.
 *
 * Uses `hess`, `hessp`, or directional finite differences of `grad` for the inner
 * truncated conjugate-gradient Newton step, followed by a strong Wolfe line search.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Starting point.
 * @param opts - Analytic `grad`/`jac`, optional `hess`/`hessp`, tolerances, and `maxiter`.
 * @returns {@link OptimizeResult}.
 */
export function fminNcg(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: FminNcgOptions = {}
): OptimizeResult {
  assertOptCallable('fminNcg', f, 'f');
  const start = assertOptFiniteVector('fminNcg', x0, 'x0');
  assertKnownOptions('fminNcg', opts, NCG_ALLOWED);

  const n = start.length;
  const userGrad = opts.grad ?? opts.jac;
  if (userGrad !== undefined) assertOptCallable('fminNcg', userGrad, 'grad');
  if (opts.hess !== undefined) assertOptCallable('fminNcg', opts.hess, 'hess');
  if (opts.hessp !== undefined) assertOptCallable('fminNcg', opts.hessp, 'hessp');

  const xtol = opts.avextol ?? opts.tol ?? 1e-5;
  const gtol = opts.gtol ?? xtol;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 200 * n;

  let nfev = 0;
  let njev = 0;
  let nhev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = start.slice();
  let fx = evalF(x);
  let g = evalG(x);
  let oldFval: number | undefined;
  let iter = 0;
  let converged = normInf(g) <= gtol;

  while (!converged && iter < maxiter) {
    const Hmat = opts.hess ? (nhev++, opts.hess(x.slice())) : null;
    const evalHp = (p: number[]): number[] => {
      if (opts.hessp) {
        nhev++;
        return opts.hessp(x.slice(), p);
      }
      if (Hmat) return optMatVec(Hmat, p);
      const pNorm = norm2(p);
      if (pNorm === 0) return new Array<number>(n).fill(0);
      const eps = SQRT_EPS / pNorm;
      const gPlus = evalG(x.map((v, i) => v + eps * p[i]));
      return gPlus.map((v, i) => (v - g[i]) / eps);
    };

    // Inner truncated CG (Nocedal & Wright Algorithm 7.1)
    const gNorm1 = g.reduce((s, v) => s + Math.abs(v), 0);
    const cgTol = Math.min(0.5, Math.sqrt(gNorm1)) * gNorm1;
    let psupi = new Array<number>(n).fill(0);
    let ri = g.slice();
    let di = ri.map((v) => -v);
    const cgMax = 20 * n;

    for (let k = 0; k < cgMax; k++) {
      const rNorm1 = ri.reduce((s, v) => s + Math.abs(v), 0);
      if (rNorm1 <= cgTol) break;
      const Hdi = evalHp(di);
      const curv = dot(di, Hdi);
      if (curv <= 0) {
        if (k === 0) psupi = g.map((v) => -v);
        break;
      }
      const rDotR = dot(ri, ri);
      const alphaCg = rDotR / curv;
      psupi = psupi.map((v, i) => v + alphaCg * di[i]);
      ri = ri.map((v, i) => v + alphaCg * Hdi[i]);
      const betaCg = dot(ri, ri) / rDotR;
      di = ri.map((v, i) => -v + betaCg * di[i]);
    }

    if (dot(g, psupi) >= 0) psupi = g.map((v) => -v);

    const ls = lineSearch(evalF, evalG, x, psupi, {
      gfk: g,
      oldFval: fx,
      oldOldFval: oldFval,
      c1: 1e-4,
      c2: 0.9,
    });
    let alpha = ls.alpha;
    let fNext = ls.fval;
    let gNext = ls.grad;
    if (alpha === null || fNext === null) {
      const slope = dot(g, psupi);
      let a = 1;
      let cand = x.map((v, i) => v + a * psupi[i]);
      let fCand = evalF(cand);
      let tries = 0;
      while ((fCand > fx + 1e-4 * a * slope || !Number.isFinite(fCand)) && tries < 40) {
        a *= 0.5;
        cand = x.map((v, i) => v + a * psupi[i]);
        fCand = evalF(cand);
        tries++;
      }
      if (fCand >= fx) break;
      alpha = a;
      fNext = fCand;
      gNext = evalG(cand);
    }

    const stepSize = (Math.abs(alpha) * psupi.reduce((s, v) => s + Math.abs(v), 0)) / n;
    oldFval = fx;
    x = x.map((v, i) => v + alpha * psupi[i]);
    fx = fNext;
    g = gNext ?? evalG(x);
    iter++;
    if (normInf(g) <= gtol || stepSize <= xtol * 1e-2) {
      converged = normInf(g) <= Math.max(gtol, 1e-4) || stepSize <= xtol * 1e-2;
      if (normInf(g) <= gtol) break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    nhev,
    method: 'Newton-CG',
  });
}

/** Options for {@link fminLbfgsB}. */
export interface FminLbfgsBOptions extends UnconstrainedOptions {
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Number of limited-memory BFGS correction pairs (default `10`). */
  m?: number;
  /** Function-change relative tolerance (default `2.22e-9`). */
  ftol?: number;
  /** Projected-gradient infinity-norm tolerance (default `1e-5`). */
  pgtol?: number;
  /** Maximum function evaluations (default `15000`). */
  maxfun?: number;
}

const LBFGSB_ALLOWED = new Set([
  'grad',
  'jac',
  'bounds',
  'm',
  'ftol',
  'pgtol',
  'gtol',
  'tol',
  'maxiter',
  'maxIter',
  'maxfun',
]);

/**
 * Limited-memory BFGS with box constraints (L-BFGS-B), matching
 * `scipy.optimize.fmin_l_bfgs_b` / `minimize(method='L-BFGS-B')`.
 *
 * Uses active-set generalized Cauchy identification, subspace two-loop L-BFGS
 * direction on free variables, projected backtracking/Wolfe line search, and
 * returns an {@link LbfgsInvHessProduct} in `result.hessInv`.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Starting point.
 * @param opts - Box bounds, memory `m`, tolerances (`ftol`, `pgtol`), gradient, and limits.
 * @returns {@link OptimizeResult} with `hessInv: LbfgsInvHessProduct`.
 */
export function fminLbfgsB(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: FminLbfgsBOptions = {}
): OptimizeResult {
  assertOptCallable('fminLbfgsB', f, 'f');
  const start = assertOptFiniteVector('fminLbfgsB', x0, 'x0');
  assertKnownOptions('fminLbfgsB', opts, LBFGSB_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('fminLbfgsB', opts.bounds, n);
  const userGrad = opts.grad ?? opts.jac;
  if (userGrad !== undefined) assertOptCallable('fminLbfgsB', userGrad, 'grad');
  const m = opts.m ?? 10;
  if (!Number.isInteger(m) || m < 1) {
    throw new RangeError('fminLbfgsB: m must be a positive integer');
  }
  const pgtol = opts.pgtol ?? opts.gtol ?? opts.tol ?? 1e-5;
  const ftol = opts.ftol ?? 1e-12;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 15000;
  const maxfun = opts.maxfun ?? 15000;

  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = projectBounds(start, bounds);
  let fx = evalF(x);
  let g = evalG(x);

  const sk: number[][] = [];
  const yk: number[][] = [];

  /** Compute L-BFGS two-loop direction restricted to the free-variable mask. */
  const computeSubspaceDirection = (
    gradVec: readonly number[],
    free: readonly boolean[]
  ): number[] => {
    const q = new Array<number>(n);
    for (let i = 0; i < n; i++) q[i] = free[i] ? gradVec[i] : 0;
    const kLen = sk.length;
    if (kLen === 0) return q.map((v) => -v);

    const rhos = new Array<number>(kLen);
    const alphas = new Array<number>(kLen);
    for (let k = kLen - 1; k >= 0; k--) {
      let sy = 0;
      let sq = 0;
      for (let i = 0; i < n; i++) {
        if (!free[i]) continue;
        sy += sk[k][i] * yk[k][i];
        sq += sk[k][i] * q[i];
      }
      if (sy > 1e-14) {
        const rho = 1 / sy;
        rhos[k] = rho;
        const a = rho * sq;
        alphas[k] = a;
        for (let i = 0; i < n; i++) {
          if (free[i]) q[i] -= a * yk[k][i];
        }
      } else {
        rhos[k] = 0;
        alphas[k] = 0;
      }
    }

    // Initial scaling gamma from most recent positive free curvature pair.
    let gamma = 1;
    for (let k = kLen - 1; k >= 0; k--) {
      let sy = 0;
      let yy = 0;
      for (let i = 0; i < n; i++) {
        if (!free[i]) continue;
        sy += sk[k][i] * yk[k][i];
        yy += yk[k][i] * yk[k][i];
      }
      if (sy > 1e-14 && yy > 1e-20) {
        gamma = sy / yy;
        break;
      }
    }

    const r = q.map((v, i) => (free[i] ? v * gamma : 0));
    for (let k = 0; k < kLen; k++) {
      if (rhos[k] === 0) continue;
      let yr = 0;
      for (let i = 0; i < n; i++) {
        if (free[i]) yr += yk[k][i] * r[i];
      }
      const beta = rhos[k] * yr;
      const diff = alphas[k] - beta;
      for (let i = 0; i < n; i++) {
        if (free[i]) r[i] += sk[k][i] * diff;
      }
    }

    const d = r.map((v, i) => (free[i] ? -v : 0));
    // Verify descent direction on free subspace.
    if (dot(gradVec, d) >= 0) {
      return gradVec.map((v, i) => (free[i] ? -v : 0));
    }
    return d;
  };

  let iter = 0;
  let pg = projectedGradient(x, g, bounds);
  let converged = normInf(pg) <= pgtol;
  let status = converged ? 0 : 1;
  let message = converged
    ? 'CONVERGENCE: NORM_OF_PROJECTED_GRADIENT_<=_PGTOL'
    : 'STOP: TOTAL NO. of ITERATIONS REACHED LIMIT';

  while (!converged && iter < maxiter && nfev < maxfun) {
    // Active set: variables on a bound with gradient pointing outside the box.
    const free = new Array<boolean>(n).fill(true);
    if (bounds) {
      for (let i = 0; i < n; i++) {
        const [lo, hi] = bounds[i];
        if (
          (x[i] <= lo + 1e-12 * Math.max(1, Math.abs(lo)) && g[i] >= 0) ||
          (x[i] >= hi - 1e-12 * Math.max(1, Math.abs(hi)) && g[i] <= 0)
        ) {
          free[i] = false;
        }
      }
    }

    let d = computeSubspaceDirection(g, free);
    const gd = dot(g, d);
    if (!(gd < 0)) {
      d = pg.map((v) => -v);
    }

    let xNew: number[];
    let fNew: number;
    let gNew: number[];

    if (!bounds) {
      const ls = lineSearch(evalF, evalG, x, d, { gfk: g, oldFval: fx, c1: 1e-4, c2: 0.9 });
      if (ls.alpha !== null && ls.fval !== null) {
        xNew = x.map((v, i) => v + ls.alpha! * d[i]);
        fNew = ls.fval;
        gNew = ls.grad ?? evalG(xNew);
      } else {
        let a = 1;
        const slope = dot(g, d);
        xNew = x.map((v, i) => v + a * d[i]);
        fNew = evalF(xNew);
        let tries = 0;
        while ((fNew > fx + 1e-4 * a * slope || !Number.isFinite(fNew)) && tries < 40) {
          a *= 0.5;
          xNew = x.map((v, i) => v + a * d[i]);
          fNew = evalF(xNew);
          tries++;
        }
        gNew = evalG(xNew);
      }
    } else {
      // Projected backtracking Armijo line search (allows hitting new bounds cleanly).
      let alpha = 1.0;
      xNew = projectBounds(
        x.map((v, i) => v + alpha * d[i]),
        bounds
      );
      fNew = evalF(xNew);
      let tries = 0;
      while (tries < 50) {
        const step = xNew.map((v, i) => v - x[i]);
        const dirDeriv = dot(g, step);
        if (Number.isFinite(fNew) && fNew <= fx + 1e-4 * dirDeriv) break;
        alpha *= 0.5;
        xNew = projectBounds(
          x.map((v, i) => v + alpha * d[i]),
          bounds
        );
        fNew = evalF(xNew);
        tries++;
      }
      gNew = evalG(xNew);
    }

    const s = xNew.map((v, i) => v - x[i]);
    const y = gNew.map((v, i) => v - g[i]);
    const sy = dot(s, y);
    const yy = dot(y, y);
    if (sy > 1e-12 * Math.max(1, yy)) {
      if (sk.length >= m) {
        sk.shift();
        yk.shift();
      }
      sk.push(s);
      yk.push(y);
    }

    const fDiff = Math.abs(fx - fNew);
    const fScale = Math.max(Math.abs(fx), Math.abs(fNew), 1);
    x = xNew;
    fx = fNew;
    g = gNew;
    iter++;

    pg = projectedGradient(x, g, bounds);
    const pgNorm = normInf(pg);
    if (pgNorm <= pgtol) {
      converged = true;
      status = 0;
      message = 'CONVERGENCE: NORM_OF_PROJECTED_GRADIENT_<=_PGTOL';
      break;
    }
    if (
      normInf(s) <= MACHINE_EPS * (1 + normInf(x)) ||
      (fDiff <= ftol * fScale && pgNorm <= Math.sqrt(pgtol))
    ) {
      converged = true;
      status = 0;
      message = 'CONVERGENCE: REL_REDUCTION_OF_F_<=_FACTR*EPSMCH';
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    hessInv: new LbfgsInvHessProduct(sk, yk),
    success: converged,
    status,
    message,
    nit: iter,
    nfev,
    njev,
    method: 'L-BFGS-B',
  });
}

/** Options for {@link fminTnc}. */
export interface FminTncOptions extends UnconstrainedOptions {
  /** Box constraints `[lo, hi][]` or `{ lb, ub }`. */
  bounds?: BoxBoundsInput;
  /** Relative step tolerance (default `1e-8`). */
  xtol?: number;
  /** Function tolerance (default `1e-10`). */
  ftol?: number;
  /** Maximum inner CG iterations per Newton step (default `max(1, n)`). */
  maxCGit?: number;
}

const TNC_ALLOWED = new Set([
  'grad',
  'jac',
  'bounds',
  'xtol',
  'ftol',
  'gtol',
  'tol',
  'maxiter',
  'maxIter',
  'maxCGit',
]);

/**
 * Truncated Newton algorithm with box constraints (TNC),
 * matching `scipy.optimize.fmin_tnc` / `minimize(method='TNC')`.
 *
 * @param f - Scalar objective `f(x)`.
 * @param x0 - Starting point.
 * @param opts - Box bounds, gradient, tolerances, and iteration limits.
 * @returns {@link OptimizeResult}.
 */
export function fminTnc(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: FminTncOptions = {}
): OptimizeResult {
  assertOptCallable('fminTnc', f, 'f');
  const start = assertOptFiniteVector('fminTnc', x0, 'x0');
  assertKnownOptions('fminTnc', opts, TNC_ALLOWED);

  const n = start.length;
  const bounds = normalizeBounds('fminTnc', opts.bounds, n);
  const userGrad = opts.grad ?? opts.jac;
  if (userGrad !== undefined) assertOptCallable('fminTnc', userGrad, 'grad');
  const gtol = opts.gtol ?? opts.tol ?? 1e-6;
  const xtol = opts.xtol ?? 1e-10;
  const ftol = opts.ftol ?? 1e-12;
  const maxiter = opts.maxiter ?? opts.maxIter ?? Math.max(100, 10 * n);
  const maxCGit = opts.maxCGit ?? Math.max(2, n);

  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = projectBounds(start, bounds);
  let fx = evalF(x);
  let g = evalG(x);
  let iter = 0;
  let pg = projectedGradient(x, g, bounds);
  let converged = normInf(pg) <= gtol;

  while (!converged && iter < maxiter) {
    // Free variables (not pinned on active bounds).
    const free = new Array<boolean>(n).fill(true);
    if (bounds) {
      for (let i = 0; i < n; i++) {
        const [lo, hi] = bounds[i];
        if (
          (x[i] <= lo + 1e-12 * Math.max(1, Math.abs(lo)) && g[i] >= 0) ||
          (x[i] >= hi - 1e-12 * Math.max(1, Math.abs(hi)) && g[i] <= 0)
        ) {
          free[i] = false;
        }
      }
    }

    // Truncated CG on free subspace using FD Hessian-vector products.
    const gFree = g.map((v, i) => (free[i] ? v : 0));
    const gNorm = norm2(gFree);
    const cgTol = Math.min(0.5, Math.sqrt(gNorm)) * gNorm;
    let p = new Array<number>(n).fill(0);
    let r = gFree.slice();
    let d = r.map((v) => -v);

    for (let k = 0; k < maxCGit; k++) {
      if (norm2(r) <= cgTol) break;
      const dNorm = norm2(d);
      if (dNorm === 0) break;
      const eps = SQRT_EPS / dNorm;
      const gPert = evalG(x.map((v, i) => v + eps * d[i]));
      const Hd = gPert.map((v, i) => (free[i] ? (v - g[i]) / eps : 0));
      const curv = dot(d, Hd);
      if (curv <= 1e-14 * dNorm * dNorm) {
        if (k === 0) p = gFree.map((v) => -v);
        break;
      }
      const rr = dot(r, r);
      const aCg = rr / curv;
      p = p.map((v, i) => v + aCg * d[i]);
      r = r.map((v, i) => v + aCg * Hd[i]);
      const bCg = dot(r, r) / rr;
      d = r.map((v, i) => -v + bCg * d[i]);
    }

    if (dot(g, p) >= 0) p = gFree.map((v) => -v);

    // Projected Armijo line search.
    let alpha = 1;
    let xNew = projectBounds(
      x.map((v, i) => v + alpha * p[i]),
      bounds
    );
    let fNew = evalF(xNew);
    let tries = 0;
    while (tries < 40) {
      const step = xNew.map((v, i) => v - x[i]);
      const dirDeriv = dot(g, step);
      if (Number.isFinite(fNew) && fNew <= fx + 1e-4 * dirDeriv) break;
      alpha *= 0.5;
      xNew = projectBounds(
        x.map((v, i) => v + alpha * p[i]),
        bounds
      );
      fNew = evalF(xNew);
      tries++;
    }

    const stepNorm = normInf(xNew.map((v, i) => v - x[i]));
    const fDiff = Math.abs(fx - fNew);
    x = xNew;
    fx = fNew;
    g = evalG(x);
    iter++;

    pg = projectedGradient(x, g, bounds);
    if (
      normInf(pg) <= gtol ||
      stepNorm <= xtol * (1 + normInf(x)) ||
      (fDiff <= ftol * (1 + Math.abs(fx)) && normInf(pg) <= Math.sqrt(gtol))
    ) {
      converged = true;
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Converged (|pg| <= gtol)' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    method: 'TNC',
  });
}

/** Options for trust-region Newton methods (`trustNcg`, `doglegMinimize`). */
export interface TrustRegionOptions extends UnconstrainedOptions {
  /** Analytic Hessian `(x) => number[][]`. */
  hess?: (x: number[]) => number[][];
  /** Analytic Hessian-vector product `(x, p) => number[]`. */
  hessp?: (x: number[], p: number[]) => number[];
  /** Initial trust-region radius (default `1.0`). */
  initialTrustRadius?: number;
  /** Maximum trust-region radius (default `1000.0`). */
  maxTrustRadius?: number;
  /** Acceptance threshold eta in `[0, 0.25)` (default `0.15`). */
  eta?: number;
}

/** Find positive scalar `tau` such that `||z + tau * d||_2 = radius`. */
function boundaryTau(z: readonly number[], d: readonly number[], radius: number): number {
  const dd = dot(d, d);
  const zd = dot(z, d);
  const zz = dot(z, z);
  const disc = Math.max(0, zd * zd - dd * (zz - radius * radius));
  return (-zd + Math.sqrt(disc)) / dd;
}

/**
 * Steihaug-Toint conjugate-gradient trust-region minimization (`minimize(method='trust-ncg')`).
 *
 * @param f - Scalar objective.
 * @param x0 - Starting point.
 * @param opts - Gradient, Hessian/Hessian-product, trust-region parameters, and tolerances.
 * @returns {@link OptimizeResult}.
 */
export function trustNcg(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: TrustRegionOptions = {}
): OptimizeResult {
  const start = assertOptFiniteVector('trustNcg', x0, 'x0');
  const n = start.length;
  const userGrad = opts.grad ?? opts.jac;
  const gtol = opts.gtol ?? opts.tol ?? 1e-5;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 200 * n;
  let radius = opts.initialTrustRadius ?? 1.0;
  const maxRadius = opts.maxTrustRadius ?? 1000.0;
  const eta = opts.eta ?? 0.15;

  let nfev = 0;
  let njev = 0;
  let nhev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = start.slice();
  let fx = evalF(x);
  let g = evalG(x);
  let iter = 0;
  let converged = norm2(g) <= gtol;

  while (!converged && iter < maxiter) {
    const Hmat = opts.hess ? (nhev++, opts.hess(x.slice())) : null;
    const evalHp = (p: number[]): number[] => {
      if (opts.hessp) {
        nhev++;
        return opts.hessp(x.slice(), p);
      }
      if (Hmat) return optMatVec(Hmat, p);
      const pNorm = norm2(p);
      if (pNorm === 0) return new Array<number>(n).fill(0);
      const eps = SQRT_EPS / pNorm;
      const gPlus = evalG(x.map((v, i) => v + eps * p[i]));
      return gPlus.map((v, i) => (v - g[i]) / eps);
    };

    // Steihaug-Toint CG trust-region subproblem
    const gNorm = norm2(g);
    const cgTol = Math.min(0.5, Math.sqrt(gNorm)) * gNorm;
    let z = new Array<number>(n).fill(0);
    let r = g.slice();
    let d = r.map((v) => -v);
    let hitsBoundary = false;

    for (let k = 0; k < 2 * n + 5; k++) {
      const Hd = evalHp(d);
      const dHd = dot(d, Hd);
      if (dHd <= 0) {
        const tau = boundaryTau(z, d, radius);
        z = z.map((v, i) => v + tau * d[i]);
        hitsBoundary = true;
        break;
      }
      const rr = dot(r, r);
      const alpha = rr / dHd;
      const zNext = z.map((v, i) => v + alpha * d[i]);
      if (norm2(zNext) >= radius) {
        const tau = boundaryTau(z, d, radius);
        z = z.map((v, i) => v + tau * d[i]);
        hitsBoundary = true;
        break;
      }
      z = zNext;
      r = r.map((v, i) => v + alpha * Hd[i]);
      if (norm2(r) <= cgTol) break;
      const beta = dot(r, r) / rr;
      d = r.map((v, i) => -v + beta * d[i]);
    }

    const Hz = evalHp(z);
    const predRed = -(dot(g, z) + 0.5 * dot(z, Hz));
    const xCand = x.map((v, i) => v + z[i]);
    const fCand = evalF(xCand);
    const actRed = fx - fCand;
    const rho = predRed > 0 ? actRed / predRed : 0;

    if (rho < 0.25) {
      radius *= 0.25;
    } else if (rho > 0.75 && hitsBoundary) {
      radius = Math.min(2 * radius, maxRadius);
    }

    if (rho > eta && Number.isFinite(fCand)) {
      x = xCand;
      fx = fCand;
      g = evalG(x);
    }
    iter++;
    if (norm2(g) <= gtol || radius < 1e-14) {
      converged = norm2(g) <= gtol;
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    nhev,
    method: 'trust-ncg',
  });
}

/**
 * Dogleg / exact trust-region minimization (`minimize(method='dogleg' | 'trust-exact')`).
 *
 * @param f - Scalar objective.
 * @param x0 - Starting point.
 * @param opts - Gradient, Hessian, trust-region parameters, and tolerances.
 * @param exact - Use shifted Cholesky exact subproblem when `true`, else Powell dogleg.
 * @returns {@link OptimizeResult}.
 */
export function doglegMinimize(
  f: (x: number[]) => number,
  x0: readonly number[],
  opts: TrustRegionOptions = {},
  exact = false
): OptimizeResult {
  const start = assertOptFiniteVector('doglegMinimize', x0, 'x0');
  const n = start.length;
  const userGrad = opts.grad ?? opts.jac;
  const gtol = opts.gtol ?? opts.tol ?? 1e-5;
  const maxiter = opts.maxiter ?? opts.maxIter ?? 200 * n;
  let radius = opts.initialTrustRadius ?? 1.0;
  const maxRadius = opts.maxTrustRadius ?? 1000.0;
  const eta = opts.eta ?? 0.15;

  let nfev = 0;
  let njev = 0;
  let nhev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return f(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(f, pt);
    nfev += fd.nfev;
    return fd.grad;
  };
  const evalH = (pt: number[]): number[][] => {
    if (opts.hess) {
      nhev++;
      return opts.hess(pt);
    }
    const fd = finiteDiffHess(f, pt, userGrad);
    nfev += fd.nfev;
    njev += fd.njev;
    return fd.hess;
  };

  let x = start.slice();
  let fx = evalF(x);
  let g = evalG(x);
  let H = evalH(x);
  let iter = 0;
  let converged = norm2(g) <= gtol;

  while (!converged && iter < maxiter) {
    let p: number[];
    let hitsBoundary = false;

    const negG = g.map((v) => -v);
    const pNewton = choleskySolve(H, negG);

    if (pNewton && norm2(pNewton) <= radius) {
      p = pNewton;
    } else if (exact) {
      // Exact trust-region subproblem via Moré-Sorensen lambda root finding:
      // Find lambda > 0 such that H + lambda I is PD and ||(H + lambda I)^{-1} (-g)|| = radius.
      let lam = 0;
      let step: number[] | null = null;
      // Find lower bound making H + lam I positive definite.
      let shift = 1e-6;
      while (
        !choleskySolve(
          H.map((row, i) => row.map((v, j) => v + (i === j ? lam : 0))),
          negG
        ) &&
        shift < 1e12
      ) {
        lam = shift;
        shift *= 10;
      }
      // Bracket and bisect lambda so ||p(lambda)|| == radius
      let lo = lam;
      let hi = Math.max(1, norm2(g) / radius + lam);
      for (let expand = 0; expand < 30; expand++) {
        const cand = choleskySolve(
          H.map((row, i) => row.map((v, j) => v + (i === j ? hi : 0))),
          negG
        );
        if (cand && norm2(cand) <= radius) break;
        hi *= 4;
      }
      for (let b = 0; b < 40; b++) {
        const mid = 0.5 * (lo + hi);
        const cand = choleskySolve(
          H.map((row, i) => row.map((v, j) => v + (i === j ? mid : 0))),
          negG
        );
        if (!cand || norm2(cand) > radius) {
          lo = mid;
        } else {
          hi = mid;
          step = cand;
        }
      }
      p = step ?? g.map((v) => (-radius * v) / Math.max(1e-30, norm2(g)));
      hitsBoundary = true;
    } else {
      // Powell's dogleg path: Cauchy point pU -> full Newton point pB.
      const gHg = dot(g, optMatVec(H, g));
      const gNorm = norm2(g);
      const alphaC = gHg > 0 ? (gNorm * gNorm) / gHg : radius / Math.max(1e-30, gNorm);
      const pU = g.map((v) => -alphaC * v);
      if (norm2(pU) >= radius || !pNewton) {
        p = g.map((v) => (-radius * v) / Math.max(1e-30, gNorm));
        hitsBoundary = true;
      } else {
        const diff = pNewton.map((v, i) => v - pU[i]);
        const tau = boundaryTau(pU, diff, radius);
        p = pU.map((v, i) => v + tau * diff[i]);
        hitsBoundary = true;
      }
    }

    const predRed = -(dot(g, p) + 0.5 * dot(p, optMatVec(H, p)));
    const xCand = x.map((v, i) => v + p[i]);
    const fCand = evalF(xCand);
    const actRed = fx - fCand;
    const rho = predRed > 0 ? actRed / predRed : 0;

    if (rho < 0.25) radius *= 0.25;
    else if (rho > 0.75 && hitsBoundary) radius = Math.min(2 * radius, maxRadius);

    if (rho > eta && Number.isFinite(fCand)) {
      x = xCand;
      fx = fCand;
      g = evalG(x);
      H = evalH(x);
    }
    iter++;
    if (norm2(g) <= gtol || radius < 1e-14) {
      converged = norm2(g) <= gtol;
      break;
    }
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    hess: H,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    nhev,
    method: exact ? 'trust-exact' : 'dogleg',
  });
}

/** Options for {@link fminunc}, matching MATLAB `fminunc`. */
export interface FminuncOptions {
  /** Algorithm: `'quasi-newton'` (BFGS, default), `'trust-region'`, or `'l-bfgs'`. */
  algorithm?: 'quasi-newton' | 'trust-region' | 'l-bfgs';
  /** Analytic gradient `(x) => number[]`. */
  grad?: (x: number[]) => number[];
  /** Analytic Hessian `(x) => number[][]` (for `'trust-region'`). */
  hess?: (x: number[]) => number[][];
  /** Analytic Hessian-vector product `(x, p) => number[]`. */
  hessp?: (x: number[], p: number[]) => number[];
  /** Gradient norm tolerance (default `1e-6`). */
  tol?: number;
  /** Maximum iterations (default `400`). */
  maxIter?: number;
}

const FMINUNC_ALLOWED = new Set(['algorithm', 'grad', 'hess', 'hessp', 'tol', 'maxIter']);

/**
 * Unconstrained nonlinear minimization matching MATLAB `fminunc`.
 *
 * Supports `'quasi-newton'` (BFGS with strong Wolfe line search), `'trust-region'`
 * (exact / Steihaug-Toint trust-region Newton with analytic or FD Hessian), and `'l-bfgs'`.
 *
 * @param fun - Scalar objective `fun(x)`.
 * @param x0 - Starting point.
 * @param opts - Algorithm selection, derivatives, tolerance, and `maxIter`.
 * @returns {@link OptimizeResult}.
 */
export function fminunc(
  fun: (x: number[]) => number,
  x0: readonly number[],
  opts: FminuncOptions = {}
): OptimizeResult {
  assertOptCallable('fminunc', fun, 'fun');
  const start = assertOptFiniteVector('fminunc', x0, 'x0');
  assertKnownOptions('fminunc', opts, FMINUNC_ALLOWED);

  const algorithm = opts.algorithm ?? (opts.hess || opts.hessp ? 'trust-region' : 'quasi-newton');
  const tol = opts.tol ?? 1e-6;
  const maxIter = opts.maxIter ?? 400;

  if (algorithm === 'l-bfgs') {
    return fminLbfgsB(fun, start, {
      grad: opts.grad,
      pgtol: tol,
      maxiter: maxIter,
    });
  }
  if (algorithm === 'trust-region') {
    if (opts.hessp && !opts.hess) {
      return trustNcg(fun, start, {
        grad: opts.grad,
        hessp: opts.hessp,
        gtol: tol,
        maxiter: maxIter,
      });
    }
    return doglegMinimize(
      fun,
      start,
      { grad: opts.grad, hess: opts.hess, gtol: tol, maxiter: maxIter },
      true
    );
  }
  if (algorithm !== 'quasi-newton') {
    throw new TypeError(`fminunc: unknown algorithm "${String(algorithm)}"`);
  }

  // Quasi-Newton BFGS with strong Wolfe line search and dense inverse Hessian.
  const n = start.length;
  const userGrad = opts.grad;
  let nfev = 0;
  let njev = 0;
  const evalF = (pt: number[]): number => {
    nfev++;
    return fun(pt);
  };
  const evalG = (pt: number[]): number[] => {
    if (userGrad) {
      njev++;
      return userGrad(pt);
    }
    const fd = finiteDiffGrad(fun, pt);
    nfev += fd.nfev;
    return fd.grad;
  };

  let x = start.slice();
  let fx = evalF(x);
  let g = evalG(x);
  let H = optEyeMatrix(n, 1);
  let oldFval: number | undefined;
  let iter = 0;
  let converged = normInf(g) <= tol;

  while (!converged && iter < maxIter) {
    let p = optMatVec(H, g).map((v) => -v);
    if (dot(g, p) >= 0) p = g.map((v) => -v);

    const ls = lineSearch(evalF, evalG, x, p, {
      gfk: g,
      oldFval: fx,
      oldOldFval: oldFval,
      c1: 1e-4,
      c2: 0.9,
    });
    let alpha = ls.alpha;
    let fNext = ls.fval;
    let gNext = ls.grad;
    if (alpha === null || fNext === null) {
      const slope = dot(g, p);
      let a = 1;
      let cand = x.map((v, i) => v + a * p[i]);
      let fCand = evalF(cand);
      let tries = 0;
      while ((fCand > fx + 1e-4 * a * slope || !Number.isFinite(fCand)) && tries < 40) {
        a *= 0.5;
        cand = x.map((v, i) => v + a * p[i]);
        fCand = evalF(cand);
        tries++;
      }
      if (!Number.isFinite(fCand) || fCand >= fx) break;
      alpha = a;
      fNext = fCand;
      gNext = evalG(cand);
    }

    const s = p.map((v) => alpha * v);
    const xNew = x.map((v, i) => v + s[i]);
    const gNew = gNext ?? evalG(xNew);
    const y = gNew.map((v, i) => v - g[i]);
    const sy = dot(s, y);
    if (sy > 1e-14) {
      if (iter === 0) {
        const yy = dot(y, y);
        if (yy > 0) H = optEyeMatrix(n, sy / yy);
      }
      const rho = 1 / sy;
      const Hy = optMatVec(H, y);
      const yHy = dot(y, Hy);
      const factor = (1 + rho * yHy) * rho;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          H[i][j] += factor * s[i] * s[j] - rho * (Hy[i] * s[j] + s[i] * Hy[j]);
        }
      }
    }

    oldFval = fx;
    x = xNew;
    fx = fNext;
    g = gNew;
    iter++;
    converged = normInf(g) <= tol;
  }

  return new OptimizeResult({
    x,
    fun: fx,
    jac: g,
    hessInv: H,
    success: converged,
    status: converged ? 0 : 1,
    message: converged ? 'Optimization terminated successfully.' : 'Maximum iterations reached.',
    nit: iter,
    nfev,
    njev,
    method: 'BFGS',
  });
}
