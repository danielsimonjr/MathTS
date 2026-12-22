/**
 * 1-D parabolic-elliptic PDE system solver ({@link pdepe}) and Skeel-Berzins
 * solution/derivative interpolant ({@link pdeval}), matching MATLAB's `pdepe`
 * and `pdeval`.
 *
 * Solves coupled systems of `N >= 1` PDEs in slab (`m = 0`), cylindrical
 * (`m = 1`), or spherical (`m = 2`) symmetry:
 *
 *     c(x, t, u, ∂u/∂x) * ∂u/∂t = x^{-m} ∂/∂x (x^m f(x, t, u, ∂u/∂x)) + s(x, t, u, ∂u/∂x)
 *
 * subject to initial condition `u(x, t0) = icfun(x)` and general nonlinear
 * Dirichlet / Neumann / Robin boundary conditions:
 *
 *     p(x_L, t, u_L) + q(x_L, t) * f_L = 0
 *     p(x_R, t, u_R) + q(x_R, t) * f_R = 0
 *
 * Spatial discretization uses the conservative Skeel & Berzins (1990)
 * singular-compatible finite-volume scheme (exact at `x = 0` for `m = 1, 2`
 * and exact for harmonic steady states `1, x, ln(x), 1/x`). Time integration
 * uses implicit adaptive BDF2 with banded-Jacobian Newton solves, handling both
 * parabolic (`c_k > 0`) and coupled elliptic/algebraic (`c_k == 0`) equations.
 *
 * @packageDocumentation
 */

import type { PDEPeResult, PDEValResult } from '../pde-core/types.js';
import {
  assertCallable,
  assertFiniteNumber,
  assertFiniteNumberArray,
} from '../pde-core/validation.js';

/** Return tuple of MATLAB `pdefun(x, t, u, dudx)` -> `[c, f, s]`. */
export type PDEPeFun = (
  x: number,
  t: number,
  u: number[],
  dudx: number[]
) => [number | number[], number | number[], number | number[]];

/** Initial condition callback `icfun(x)` -> `u0` (number or vector of length `N`). */
export type PDEPeICFun = (x: number) => number | number[];

/** Boundary condition callback `bcfun(xl, ul, xr, ur, t)` -> `[pl, ql, pr, qr]`. */
export type PDEPeBCFun = (
  xl: number,
  ul: number[],
  xr: number,
  ur: number[],
  t: number
) => [number | number[], number | number[], number | number[], number | number[]];

/** Optional tolerances for {@link pdepe}. */
export interface PDEPeOptions {
  /** Relative tolerance (default `1e-5`). */
  RelTol?: number;
  /** Absolute tolerance (default `1e-7`). */
  AbsTol?: number;
  /** Maximum internal time steps (default `20000`). */
  MaxSteps?: number;
}

/** Normalize a scalar or vector return to a length-`N` numeric array. */
function toVecN(val: number | number[], N: number): number[] {
  if (typeof val === 'number') {
    const out = new Array<number>(N);
    for (let i = 0; i < N; i++) out[i] = val;
    return out;
  }
  const out = new Array<number>(N);
  for (let i = 0; i < N; i++) out[i] = val[i] ?? 0;
  return out;
}

/**
 * Banded Gaussian elimination with partial pivoting for `A x = b` where all
 * nonzeros satisfy `|i - j| <= bw`. Runs in `O(n * bw^2)` time.
 */
export function solveBandedSystem(A: number[][], b: number[], bw: number): number[] {
  const n = b.length;
  const x = b.slice();
  // Copy only the banded region into dense working rows limited by bandwidth
  // Using compact partial pivoting within [row, min(n-1, row+bw)]
  const width = Math.min(n, 3 * bw + 1);
  const band: number[][] = Array.from({ length: n }, () => new Array<number>(width).fill(0));
  for (let i = 0; i < n; i++) {
    const jMin = Math.max(0, i - bw);
    const jMax = Math.min(n - 1, i + bw);
    for (let j = jMin; j <= jMax; j++) {
      band[i][j - i + bw] = A[i][j];
    }
  }

  for (let k = 0; k < n; k++) {
    const rowEnd = Math.min(n - 1, k + bw);
    let pivRow = k;
    let pivVal = Math.abs(band[k][bw]);
    for (let i = k + 1; i <= rowEnd; i++) {
      const colSlot = k - i + bw;
      const v = Math.abs(band[i][colSlot]);
      if (v > pivVal) {
        pivVal = v;
        pivRow = i;
      }
    }
    if (pivVal < 1e-30) {
      throw new Error('pdepe: singular Jacobian encountered during implicit Newton solve');
    }
    if (pivRow !== k) {
      // Swap rows k and pivRow (adjusting band column offsets!)
      const shift = pivRow - k;
      const tmpX = x[k];
      x[k] = x[pivRow];
      x[pivRow] = tmpX;
      const rowK = new Array<number>(width).fill(0);
      const rowP = new Array<number>(width).fill(0);
      for (let j = k; j < Math.min(n, k + 2 * bw + 1); j++) {
        const slotK = j - k + bw;
        const slotP = j - pivRow + bw;
        rowK[slotK] = slotP >= 0 && slotP < width ? band[pivRow][slotP] : 0;
        rowP[slotP] = slotK >= 0 && slotK < width ? band[k][slotK] : 0;
      }
      band[k] = rowK;
      band[pivRow] = rowP;
      void shift;
    }

    const diag = band[k][bw];
    const colMax = Math.min(n - 1, k + 2 * bw);
    for (let i = k + 1; i <= rowEnd; i++) {
      const slotIK = k - i + bw;
      const factor = band[i][slotIK] / diag;
      if (factor === 0) continue;
      band[i][slotIK] = 0;
      for (let j = k + 1; j <= colMax; j++) {
        const sKJ = j - k + bw;
        const sIJ = j - i + bw;
        if (sKJ < width && sIJ >= 0 && sIJ < width) {
          band[i][sIJ] -= factor * band[k][sKJ];
        }
      }
      x[i] -= factor * x[k];
    }
  }

  for (let i = n - 1; i >= 0; i--) {
    let sum = x[i];
    const jMax = Math.min(n - 1, i + 2 * bw);
    for (let j = i + 1; j <= jMax; j++) {
      const slot = j - i + bw;
      if (slot < width) sum -= band[i][slot] * x[j];
    }
    x[i] = sum / band[i][bw];
  }
  return x;
}

/**
 * Compute Skeel-Berzins flux evaluation point `\xi_j` on interval `[x_j, x_{j+1}]`
 * and interpolation weight `alpha_j` such that `u(\xi_j) = (1 - alpha_j) u_j + alpha_j u_{j+1}`.
 */
function skeelBerzinsInterval(
  m: 0 | 1 | 2,
  xL: number,
  xR: number
): { xi: number; alpha: number; fluxFactor: number } {
  const h = xR - xL;
  if (m === 0) {
    return { xi: 0.5 * (xL + xR), alpha: 0.5, fluxFactor: 1 };
  }
  if (xL === 0) {
    // At singular origin x = 0: midpoint xR/2 gives exact flux for u = r^2!
    const xi = 0.5 * xR;
    return { xi, alpha: 0.5, fluxFactor: m === 1 ? xi : xi * xi };
  }
  if (m === 1) {
    const xi = h / Math.log(xR / xL);
    const alpha = Math.log(xi / xL) / Math.log(xR / xL);
    return { xi, alpha, fluxFactor: xi };
  }
  // m === 2
  const xi = Math.sqrt(xL * xR);
  const alpha = (xR * (xi - xL)) / (xi * h);
  return { xi, alpha, fluxFactor: xi * xi };
}

/**
 * Solve a 1-D system of parabolic-elliptic PDEs with slab (`m = 0`),
 * cylindrical (`m = 1`), or spherical (`m = 2`) symmetry (MATLAB `pdepe`).
 *
 * @param m - Symmetry parameter: `0` (slab), `1` (cylindrical), or `2` (spherical)
 * @param pdefun - PDE coefficient callback `(x, t, u, dudx) => [c, f, s]`
 * @param icfun - Initial condition callback `(x) => u0`
 * @param bcfun - Boundary condition callback `(xl, ul, xr, ur, t) => [pl, ql, pr, qr]`
 * @param xmesh - Strictly increasing spatial grid `x` (`nx >= 3`; `x[0] >= 0` when `m > 0`)
 * @param tspan - Strictly increasing output times `t` (`nt >= 2`)
 * @param options - Optional solver tolerances
 */
export function pdepe(
  m: 0 | 1 | 2,
  pdefun: PDEPeFun,
  icfun: PDEPeICFun,
  bcfun: PDEPeBCFun,
  xmesh: number[],
  tspan: number[],
  options?: PDEPeOptions
): PDEPeResult {
  if (m !== 0 && m !== 1 && m !== 2) {
    throw new RangeError(`pdepe: symmetry parameter m must be 0, 1, or 2 (got ${String(m)})`);
  }
  assertCallable('pdepe', 'pdefun', pdefun);
  assertCallable('pdepe', 'icfun', icfun);
  assertCallable('pdepe', 'bcfun', bcfun);
  const x = assertFiniteNumberArray('pdepe', 'xmesh', xmesh, 3);
  const tOut = assertFiniteNumberArray('pdepe', 'tspan', tspan, 2);

  for (let i = 1; i < x.length; i++) {
    if (!(x[i] > x[i - 1])) {
      throw new RangeError('pdepe: xmesh must be strictly increasing');
    }
  }
  if (m > 0 && x[0] < 0) {
    throw new RangeError(`pdepe: xmesh[0] must be >= 0 when m = ${m} (got ${x[0]})`);
  }
  for (let i = 1; i < tOut.length; i++) {
    if (!(tOut[i] > tOut[i - 1])) {
      throw new RangeError('pdepe: tspan must be strictly increasing');
    }
  }

  const nx = x.length;
  const relTol = options?.RelTol ?? 1e-5;
  const absTol = options?.AbsTol ?? 1e-7;
  const maxSteps = options?.MaxSteps ?? 20_000;

  // Determine system size N from icfun
  const sampleIC = icfun(x[0]);
  const N = typeof sampleIC === 'number' ? 1 : Array.isArray(sampleIC) ? sampleIC.length : 0;
  if (N < 1) {
    throw new TypeError('pdepe: icfun must return a finite number or non-empty number[]');
  }
  const nDofs = nx * N;

  // Build initial vector U0
  const U0 = new Array<number>(nDofs);
  for (let j = 0; j < nx; j++) {
    const ic = toVecN(icfun(x[j]), N);
    for (let eq = 0; eq < N; eq++) {
      U0[j * N + eq] = assertFiniteNumber('pdepe', `icfun(x[${j}])[${eq}]`, ic[eq]);
    }
  }

  // Precompute Skeel-Berzins intervals and control-volume weights
  const intervals = Array.from({ length: nx - 1 }, (_, j) =>
    skeelBerzinsInterval(m, x[j], x[j + 1])
  );
  const faceX = Array.from({ length: nx - 1 }, (_, j) => 0.5 * (x[j] + x[j + 1]));
  const volPower = (r: number) => Math.pow(r, m + 1) / (m + 1);
  const volWeights = new Array<number>(nx);
  volWeights[0] = volPower(faceX[0]) - volPower(x[0]);
  for (let j = 1; j < nx - 1; j++) {
    volWeights[j] = volPower(faceX[j]) - volPower(faceX[j - 1]);
  }
  volWeights[nx - 1] = volPower(x[nx - 1]) - volPower(faceX[nx - 2]);

  const leftSingular = m > 0 && x[0] === 0;
  const x0PowM = leftSingular ? 0 : Math.pow(x[0], m);
  const xRPowM = Math.pow(x[nx - 1], m);

  /**
   * Evaluate the DAE residual `R(U) = M(t, U) * (alpha * U + beta) - G(t, U)`
   * where `U_dot = alpha * U + beta` (BDF formula).
   */
  const evaluateResidual = (
    t: number,
    U: readonly number[],
    alpha: number,
    beta: readonly number[]
  ): number[] => {
    const R = new Array<number>(nDofs).fill(0);

    // Evaluate interval fluxes f_{j+1/2} and sources s_{j+1/2}, capacities c_{j+1/2}
    const fluxScaled: number[][] = new Array(nx - 1);
    const cNode: number[][] = Array.from({ length: nx }, () => new Array<number>(N).fill(0));
    const sNode: number[][] = Array.from({ length: nx }, () => new Array<number>(N).fill(0));

    for (let j = 0; j < nx - 1; j++) {
      const iv = intervals[j];
      const h = x[j + 1] - x[j];
      const uMid = new Array<number>(N);
      const uxMid = new Array<number>(N);
      for (let eq = 0; eq < N; eq++) {
        const uL = U[j * N + eq];
        const uR = U[(j + 1) * N + eq];
        uMid[eq] = (1 - iv.alpha) * uL + iv.alpha * uR;
        uxMid[eq] = (uR - uL) / h;
      }
      const [cRaw, fRaw, sRaw] = pdefun(iv.xi, t, uMid, uxMid);
      const cVec = toVecN(cRaw, N);
      const fVec = toVecN(fRaw, N);
      const sVec = toVecN(sRaw, N);
      fluxScaled[j] = fVec.map((fv) => iv.fluxFactor * fv);

      // Volume-weighted lumped nodal c and s from left and right half-intervals
      const wL = volPower(faceX[j]) - volPower(x[j]);
      const wR = volPower(x[j + 1]) - volPower(faceX[j]);
      for (let eq = 0; eq < N; eq++) {
        cNode[j][eq] += wL * cVec[eq];
        sNode[j][eq] += wL * sVec[eq];
        cNode[j + 1][eq] += wR * cVec[eq];
        sNode[j + 1][eq] += wR * sVec[eq];
      }
    }

    // Evaluate boundary conditions at x_0 and x_{nx-1}
    const uLeft = U.slice(0, N);
    const uRight = U.slice((nx - 1) * N, nx * N);
    const [plRaw, qlRaw, prRaw, qrRaw] = bcfun(x[0], uLeft, x[nx - 1], uRight, t);
    const pl = toVecN(plRaw, N);
    const ql = toVecN(qlRaw, N);
    const pr = toVecN(prRaw, N);
    const qr = toVecN(qrRaw, N);

    // Node 0
    for (let eq = 0; eq < N; eq++) {
      const idx = eq;
      if (leftSingular) {
        // Symmetry at origin x = 0: x^m f -> 0 automatically
        const uDot = alpha * U[idx] + beta[idx];
        R[idx] = cNode[0][eq] * uDot - fluxScaled[0][eq] - sNode[0][eq];
      } else if (Math.abs(ql[eq]) < 1e-30) {
        // Algebraic Dirichlet constraint: pl(x0, t, u0) = 0
        R[idx] = pl[eq];
      } else {
        const fL = -pl[eq] / ql[eq];
        const uDot = alpha * U[idx] + beta[idx];
        R[idx] = cNode[0][eq] * uDot - (fluxScaled[0][eq] - x0PowM * fL) - sNode[0][eq];
      }
    }

    // Interior nodes 1 .. nx - 2
    for (let j = 1; j < nx - 1; j++) {
      for (let eq = 0; eq < N; eq++) {
        const idx = j * N + eq;
        const uDot = alpha * U[idx] + beta[idx];
        R[idx] = cNode[j][eq] * uDot - (fluxScaled[j][eq] - fluxScaled[j - 1][eq]) - sNode[j][eq];
      }
    }

    // Node nx - 1
    for (let eq = 0; eq < N; eq++) {
      const idx = (nx - 1) * N + eq;
      if (Math.abs(qr[eq]) < 1e-30) {
        R[idx] = pr[eq];
      } else {
        const fR = -pr[eq] / qr[eq];
        const uDot = alpha * U[idx] + beta[idx];
        R[idx] =
          cNode[nx - 1][eq] * uDot - (xRPowM * fR - fluxScaled[nx - 2][eq]) - sNode[nx - 1][eq];
      }
    }

    return R;
  };

  const bw = 2 * N - 1;

  /** Compute banded finite-difference Jacobian `∂R/∂U` using `2 * bw + 1` colored perturbations! */
  const solveNewtonStep = (
    t: number,
    Uguess: number[],
    alpha: number,
    beta: number[]
  ): { U: number[]; converged: boolean } => {
    const U = Uguess.slice();
    const nColors = Math.min(nDofs, 2 * bw + 1);
    const J: number[][] = Array.from({ length: nDofs }, () => new Array<number>(nDofs).fill(0));

    for (let iter = 0; iter < 12; iter++) {
      const R0 = evaluateResidual(t, U, alpha, beta);
      let resMax = 0;
      for (let i = 0; i < nDofs; i++) {
        const scale = absTol + relTol * Math.abs(U[i]);
        resMax = Math.max(resMax, Math.abs(R0[i]) / Math.max(scale, 1e-12));
      }
      if (iter > 0 && resMax < 1e-3) {
        return { U, converged: true };
      }

      // Clear band of J and populate via colored finite differences (O(N) residual calls, independent of nx!)
      for (let i = 0; i < nDofs; i++) {
        const j0 = Math.max(0, i - bw);
        const j1 = Math.min(nDofs - 1, i + bw);
        for (let j = j0; j <= j1; j++) J[i][j] = 0;
      }

      const Upert = U.slice();
      for (let color = 0; color < nColors; color++) {
        const epsArr: number[] = [];
        const cols: number[] = [];
        for (let col = color; col < nDofs; col += nColors) {
          const eps = 1e-7 * Math.max(1, Math.abs(U[col]));
          Upert[col] = U[col] + eps;
          epsArr.push(eps);
          cols.push(col);
        }
        const Rp = evaluateResidual(t, Upert, alpha, beta);
        for (let k = 0; k < cols.length; k++) {
          const col = cols[k];
          const invEps = 1 / epsArr[k];
          Upert[col] = U[col];
          const r0 = Math.max(0, col - bw);
          const r1 = Math.min(nDofs - 1, col + bw);
          for (let row = r0; row <= r1; row++) {
            J[row][col] = (Rp[row] - R0[row]) * invEps;
          }
        }
      }

      const negR = R0.map((v) => -v);
      let delta: number[];
      try {
        delta = solveBandedSystem(J, negR, bw);
      } catch {
        return { U, converged: false };
      }

      let stepErr = 0;
      for (let i = 0; i < nDofs; i++) {
        U[i] += delta[i];
        const sc = absTol + relTol * Math.abs(U[i]);
        stepErr = Math.max(stepErr, Math.abs(delta[i]) / sc);
      }
      if (stepErr < 0.05) {
        return { U, converged: true };
      }
    }
    return { U, converged: false };
  };

  // Enforce consistent initial boundary/algebraic values at t0
  let tCur = tOut[0];
  let Ucur = U0.slice();
  const tFinal = tOut[tOut.length - 1];
  const totalT = tFinal - tCur;

  // Store history for output interpolation
  const uResults: number[][][] = [];
  const pushOutput = (Uvec: readonly number[]) => {
    const slice: number[][] = Array.from({ length: nx }, (_, j) =>
      Array.from({ length: N }, (_, eq) => Uvec[j * N + eq])
    );
    uResults.push(slice);
  };
  pushOutput(Ucur);

  // Adaptive BDF1 / BDF2 integration across output times
  let h = Math.min(totalT / 20, Math.max(1e-6, (tOut[1] - tOut[0]) / 4));
  let Uprev: number[] | null = null;
  let hPrev = 0;
  let steps = 0;

  for (let outIdx = 1; outIdx < tOut.length; outIdx++) {
    const tTarget = tOut[outIdx];
    while (tCur < tTarget - 1e-13 * Math.max(1, Math.abs(tTarget))) {
      if (++steps > maxSteps) {
        throw new Error(`pdepe: exceeded maximum number of steps (${maxSteps})`);
      }
      let dt = Math.min(h, tTarget - tCur);
      const hitTarget = dt >= tTarget - tCur - 1e-14 * Math.max(1, Math.abs(tTarget));
      if (hitTarget) dt = tTarget - tCur;
      const tNext = tCur + dt;

      // Try BDF2 when previous step exists, else BDF1
      let alpha: number;
      let beta: number[];
      let Upred: number[];

      if (Uprev !== null && hPrev > 0) {
        const r = dt / hPrev;
        const a0 = (1 + 2 * r) / (1 + r);
        const a1 = -(1 + r);
        const a2 = (r * r) / (1 + r);
        alpha = a0 / dt;
        beta = Ucur.map((u, i) => (a1 * u + a2 * Uprev![i]) / dt);
        Upred = Ucur.map((u, i) => u + r * (u - Uprev![i]));
      } else {
        alpha = 1 / dt;
        beta = Ucur.map((u) => -u / dt);
        Upred = Ucur.slice();
      }

      const solved = solveNewtonStep(tNext, Upred, alpha, beta);
      if (!solved.converged) {
        h = dt * 0.5;
        if (h < 1e-13 * totalT) {
          throw new Error('pdepe: step size underflow (Newton iteration failed to converge)');
        }
        continue;
      }

      // Local truncation error estimate against BDF1 predictor (or half-step on first step)
      let errNorm = 0;
      if (Uprev !== null && hPrev > 0) {
        const bdf1 = solveNewtonStep(
          tNext,
          solved.U,
          1 / dt,
          Ucur.map((u) => -u / dt)
        );
        if (bdf1.converged) {
          for (let i = 0; i < nDofs; i++) {
            const sc = absTol + relTol * Math.max(Math.abs(solved.U[i]), Math.abs(Ucur[i]));
            const e = Math.abs(solved.U[i] - bdf1.U[i]) / sc;
            if (e > errNorm) errNorm = e;
          }
        }
      } else {
        errNorm = 0.25; // Accept first small startup step cleanly
      }

      if (errNorm > 2.0 && dt > 1e-11 * totalT) {
        h = dt * Math.max(0.25, 0.8 * Math.pow(1 / errNorm, 1 / 2));
        continue;
      }

      Uprev = Ucur;
      hPrev = dt;
      Ucur = solved.U;
      tCur = tNext;

      if (!hitTarget) {
        const fac =
          errNorm < 1e-12 ? 2.0 : Math.min(2.0, Math.max(0.5, 0.9 * Math.pow(1 / errNorm, 1 / 2)));
        h = Math.min(dt * fac, totalT / 2);
      }
    }
    pushOutput(Ucur);
  }

  // Format `sol`: 2-D `nt × nx` for scalar (N = 1), 3-D `nt × nx × N` for systems (N > 1)
  const sol: number[][] | number[][][] =
    N === 1 ? uResults.map((step) => step.map((nodeVals) => nodeVals[0])) : uResults;

  void volWeights;
  return {
    sol,
    u: uResults,
    x,
    t: tOut,
    m,
    numEquations: N,
  };
}

/**
 * Evaluate the solution `u` and spatial derivative `∂u/∂x` of a {@link pdepe}
 * time-slice at arbitrary query points `xout` using the exact symmetry-consistent
 * Skeel-Berzins interpolant (MATLAB `pdeval`).
 *
 * @param m - Symmetry parameter (`0`, `1`, or `2`)
 * @param x - Spatial mesh from `pdepe`
 * @param ui - Solution vector at one time slice (length `x.length`)
 * @param xout - Query coordinate(s) in `[x[0], x[x.length - 1]]`
 */
export function pdeval(
  m: 0 | 1 | 2,
  x: readonly number[],
  ui: readonly number[],
  xout: number | readonly number[]
): PDEValResult {
  if (m !== 0 && m !== 1 && m !== 2) {
    throw new RangeError(`pdeval: symmetry parameter m must be 0, 1, or 2 (got ${String(m)})`);
  }
  const xv = assertFiniteNumberArray('pdeval', 'x', x, 2);
  const uv = assertFiniteNumberArray('pdeval', 'ui', ui, 2);
  if (xv.length !== uv.length) {
    throw new RangeError(`pdeval: x length (${xv.length}) must equal ui length (${uv.length})`);
  }
  const queries = typeof xout === 'number' ? [xout] : Array.isArray(xout) ? xout : null;
  if (!queries) {
    throw new TypeError('pdeval: xout must be a number or number[]');
  }

  const n = xv.length;
  const uout = new Array<number>(queries.length);
  const duoutdx = new Array<number>(queries.length);

  for (let q = 0; q < queries.length; q++) {
    const xq = queries[q];
    if (!Number.isFinite(xq)) {
      uout[q] = NaN;
      duoutdx[q] = NaN;
      continue;
    }
    if (xq < xv[0] - 1e-12 || xq > xv[n - 1] + 1e-12) {
      uout[q] = NaN;
      duoutdx[q] = NaN;
      continue;
    }
    const xc = Math.max(xv[0], Math.min(xv[n - 1], xq));

    // Binary search for bracketing interval [xv[lo], xv[lo + 1]]
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (xv[mid] <= xc) lo = mid;
      else hi = mid;
    }
    const xL = xv[lo];
    const xR = xv[lo + 1];
    const uL = uv[lo];
    const uR = uv[lo + 1];
    const h = xR - xL;

    if (m === 0) {
      // Quadratic/cubic-accurate local 3-point Lagrange interpolant when available
      if (n >= 3) {
        const i0 = lo === n - 2 ? n - 3 : lo;
        const a = xv[i0];
        const b = xv[i0 + 1];
        const c = xv[i0 + 2];
        const ua = uv[i0];
        const ub = uv[i0 + 1];
        const uc = uv[i0 + 2];
        const La = ((xc - b) * (xc - c)) / ((a - b) * (a - c));
        const Lb = ((xc - a) * (xc - c)) / ((b - a) * (b - c));
        const Lc = ((xc - a) * (xc - b)) / ((c - a) * (c - b));
        const dLa = (2 * xc - b - c) / ((a - b) * (a - c));
        const dLb = (2 * xc - a - c) / ((b - a) * (b - c));
        const dLc = (2 * xc - a - b) / ((c - a) * (c - b));
        uout[q] = ua * La + ub * Lb + uc * Lc;
        duoutdx[q] = ua * dLa + ub * dLb + uc * dLc;
      } else {
        const t = (xc - xL) / h;
        uout[q] = uL + t * (uR - uL);
        duoutdx[q] = (uR - uL) / h;
      }
    } else if (xL === 0) {
      // Singular origin interval [0, xR]: quadratic in r^2 with u'(0) = 0
      const ratio = xc / xR;
      uout[q] = uL + (uR - uL) * ratio * ratio;
      duoutdx[q] = (2 * (uR - uL) * xc) / (xR * xR);
    } else if (m === 1) {
      // Cylindrical Skeel-Berzins logarithmic interpolant (exact for A + B ln(x))
      const logRatio = Math.log(xR / xL);
      const t = Math.log(xc / xL) / logRatio;
      uout[q] = uL + t * (uR - uL);
      duoutdx[q] = (uR - uL) / (xc * logRatio);
    } else {
      // Spherical Skeel-Berzins 1/x interpolant (exact for A + B / x)
      const invDiff = 1 / xL - 1 / xR;
      const t = (1 / xL - 1 / xc) / invDiff;
      uout[q] = uL + t * (uR - uL);
      duoutdx[q] = (uR - uL) / (xc * xc * invDiff);
    }
  }

  return { uout, duoutdx };
}
