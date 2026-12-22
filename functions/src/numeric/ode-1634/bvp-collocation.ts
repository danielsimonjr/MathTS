/**
 * Boundary value problem (BVP) collocation solvers (`bvp4c`, `bvp5c`),
 * mesh/guess utilities (`bvpinit`, `bvpxtend`), and Mathcad interior-matching
 * shooting solver (`bvalfit`) (#1634).
 *
 * - `bvp4c`: 3-stage Lobatto IIIa (4th-order Simpson collocation, Kierzenka & Shampine
 *   2001 / SciPy `solve_bvp`) with unknown parameters, affine-invariant damped Newton,
 *   5-point Gauss-Lobatto residual quadrature, adaptive mesh refinement, and C^1 cubic
 *   Hermite dense output (`IvpSolution`).
 * - `bvp5c`: 4-stage Lobatto IIIa (6th-order superconvergent at nodes, 5th-order
 *   continuous extension, Kierzenka & Shampine 2008) with unknown parameters, adaptive
 *   mesh refinement, and exact degree-4 C^1 collocation dense output (`makeLobatto5Interpolant`).
 * - `bvpinit` / `bvpxtend`: MATLAB-compatible initial mesh/guess builder and domain extender.
 * - `bvalfit`: Mathcad two-point interior-matching shooting solver.
 *
 * @packageDocumentation
 */

import { buildHermiteSolution, IvpSolution, makeLobatto5Interpolant } from './dense-output.js';
import { solveOdeLinearSystem } from './specs.js';
import { solveIvp } from './solve-ivp.js';
import type {
  BvalfitOptions,
  BvalfitResult,
  BvpInitGuess,
  BvpOptions,
  BvpSolution,
  OdeRhs,
  StepInterpolant,
} from './types.js';

// 5-point Gauss-Lobatto quadrature nodes and weights on [0, 1] for collocation residual estimation
// (3 interior nodes since residual vanishes at endpoints 0 and 1!)
const S3_7 = Math.sqrt(3 / 7);
const GL5_NODES: readonly number[] = [0.5 * (1 - S3_7), 0.5, 0.5 * (1 + S3_7)];
const GL5_WEIGHTS: readonly number[] = [49 / 180, 32 / 90, 49 / 180];

// 4-stage Lobatto IIIa exact coefficients (SymPy-verified) for bvp5c
const S5 = Math.sqrt(5);
const LOB5_C1 = (5 - S5) / 10;
const LOB5_C2 = (5 + S5) / 10;
const LOB5_A10 = (11 + S5) / 120;
const LOB5_A11 = (25 - S5) / 120;
const LOB5_A12 = (25 - 13 * S5) / 120;
const LOB5_A13 = (-1 + S5) / 120;
const LOB5_A20 = (11 - S5) / 120;
const LOB5_A21 = (25 + 13 * S5) / 120;
const LOB5_A22 = (25 + S5) / 120;
const LOB5_A23 = (-1 - S5) / 120;
const LOB5_B0 = 1 / 12;
const LOB5_B1 = 5 / 12;
const LOB5_B2 = 5 / 12;
const LOB5_B3 = 1 / 12;

/**
 * Sparse-skipping partial-pivoting LU solver for block-banded + border BVP Jacobians.
 *
 * Exploits the zero structure of collocation Jacobians (`O(N * bw^2)` instead of `O(N^3)`)
 * while preserving exact partial pivoting stability.
 */
function solveSparseLinear(
  A: readonly (readonly number[])[],
  b: readonly number[]
): number[] | null {
  const N = b.length;
  const M = A.map((row) => row.slice());
  const x = b.slice();

  for (let k = 0; k < N; k++) {
    let piv = k;
    let maxVal = Math.abs(M[k][k]);
    for (let i = k + 1; i < N; i++) {
      const av = Math.abs(M[i][k]);
      if (av > maxVal) {
        maxVal = av;
        piv = i;
      }
    }
    if (maxVal === 0 || !Number.isFinite(maxVal)) return null;
    if (piv !== k) {
      [M[k], M[piv]] = [M[piv], M[k]];
      [x[k], x[piv]] = [x[piv], x[k]];
    }

    const rowK = M[k];
    const akk = rowK[k];
    // Gather nonzero columns to the right of pivot k once
    const nzCols: number[] = [];
    for (let j = k + 1; j < N; j++) {
      if (rowK[j] !== 0) nzCols.push(j);
    }

    for (let i = k + 1; i < N; i++) {
      const mik = M[i][k];
      if (mik === 0) continue;
      const factor = mik / akk;
      const rowI = M[i];
      rowI[k] = 0;
      for (let idx = 0; idx < nzCols.length; idx++) {
        const j = nzCols[idx];
        rowI[j] -= factor * rowK[j];
      }
      x[i] -= factor * x[k];
    }
  }

  for (let i = N - 1; i >= 0; i--) {
    const rowI = M[i];
    let s = x[i];
    for (let j = i + 1; j < N; j++) {
      const mij = rowI[j];
      if (mij !== 0) s -= mij * x[j];
    }
    const diag = rowI[i];
    if (diag === 0 || !Number.isFinite(diag)) return null;
    x[i] = s / diag;
  }
  return x;
}

/** Validate a monotonic mesh `x` with at least 2 distinct points. */
function validateMesh(caller: string, x: readonly number[]): number[] {
  if (!Array.isArray(x) || x.length < 2) {
    throw new RangeError(`${caller}: mesh x must contain at least 2 points`);
  }
  const out = x.slice();
  for (let i = 0; i < out.length; i++) {
    if (typeof out[i] !== 'number' || !Number.isFinite(out[i])) {
      throw new RangeError(`${caller}: mesh x[${i}] must be a finite number`);
    }
  }
  const dir = out[out.length - 1] >= out[0] ? 1 : -1;
  for (let i = 1; i < out.length; i++) {
    if (dir * (out[i] - out[i - 1]) <= 0) {
      throw new RangeError(`${caller}: mesh x must be strictly monotonic`);
    }
  }
  return out;
}

/**
 * MATLAB-compatible `bvpinit(x, yinit, parameters?)` initial mesh and guess builder.
 *
 * @param x - Strictly monotonic initial mesh nodes `[x_0, ..., x_m]`.
 * @param yinit - Constant initial state vector, scalar, or function `(x: number) => number[] | number`.
 * @param parameters - Optional initial guess vector for unknown BVP parameters `p`.
 * @returns The {@link BvpInitGuess} ready to pass into {@link bvp4c} or {@link bvp5c}.
 */
export function bvpinit(
  x: readonly number[],
  yinit: number | readonly number[] | ((xi: number) => number[] | number),
  parameters?: readonly number[]
): BvpInitGuess {
  const mesh = validateMesh('bvpinit', x);
  const y: number[][] = [];
  let dim = -1;

  for (let k = 0; k < mesh.length; k++) {
    let val: number[];
    if (typeof yinit === 'function') {
      const r = yinit(mesh[k]);
      val = Array.isArray(r) ? r.slice() : [r];
    } else if (typeof yinit === 'number') {
      val = [yinit];
    } else if (Array.isArray(yinit)) {
      val = yinit.slice();
    } else {
      throw new TypeError('bvpinit: yinit must be a number, numeric array, or function');
    }
    if (val.length === 0 || !val.every((v) => typeof v === 'number' && Number.isFinite(v))) {
      throw new RangeError(`bvpinit: initial guess at x[${k}] must contain finite numbers`);
    }
    if (dim === -1) dim = val.length;
    else if (val.length !== dim) {
      throw new RangeError(`bvpinit: inconsistent state dimension at x[${k}]`);
    }
    y.push(val);
  }

  let params: number[] | undefined;
  if (parameters !== undefined) {
    if (
      !Array.isArray(parameters) ||
      !parameters.every((v) => typeof v === 'number' && Number.isFinite(v))
    ) {
      throw new RangeError('bvpinit: parameters must be an array of finite numbers');
    }
    params = parameters.slice();
  }

  return params !== undefined ? { x: mesh, y, parameters: params } : { x: mesh, y };
}

/**
 * MATLAB-compatible `bvpxtend(sol, xnew, extrap?, pnew?)` domain extender for BVP continuation.
 *
 * Extends a previous {@link BvpSolution} (or {@link BvpInitGuess}) to a new left or right
 * boundary point `xnew`, building a new {@link BvpInitGuess} for continuation solves.
 *
 * @param sol - Previous BVP solution or initial guess.
 * @param xnew - New boundary endpoint (extending past either `sol.x[0]` or `sol.x[last]`).
 * @param extrap - Extrapolation mode (`'constant'` (default), `'linear'`, `'solution'`),
 *                 a constant state vector `number[]`, or a function `(x) => number[]`.
 * @param pnew - Optional replacement parameter vector for unknown parameters.
 * @returns Extended {@link BvpInitGuess} ready for `bvp4c` or `bvp5c`.
 */
export function bvpxtend(
  sol: BvpSolution | BvpInitGuess,
  xnew: number,
  extrap:
    'constant' | 'linear' | 'solution' | readonly number[] | ((x: number) => number[]) = 'constant',
  pnew?: readonly number[]
): BvpInitGuess {
  if (!sol || typeof sol !== 'object' || !Array.isArray(sol.x) || !Array.isArray(sol.y)) {
    throw new TypeError('bvpxtend: sol must be a BvpSolution or BvpInitGuess');
  }
  if (typeof xnew !== 'number' || !Number.isFinite(xnew)) {
    throw new RangeError('bvpxtend: xnew must be a finite number');
  }
  const mesh = validateMesh('bvpxtend', sol.x);
  const ys = sol.y.map((r) => r.slice());
  const params = pnew ? pnew.slice() : sol.parameters ? sol.parameters.slice() : undefined;
  const a = mesh[0];
  const b = mesh[mesh.length - 1];
  const ascending = b > a;

  const evalExtrap = (xq: number, atRight: boolean): number[] => {
    if (typeof extrap === 'function') {
      return extrap(xq).slice();
    }
    if (Array.isArray(extrap)) {
      return extrap.slice();
    }
    if (extrap === 'solution' && 'sol' in sol && sol.sol) {
      return sol.sol.eval(xq);
    }
    if (extrap === 'linear') {
      if (atRight) {
        const yLast = ys[ys.length - 1];
        const yPrev = ys[ys.length - 2];
        const dx = mesh[mesh.length - 1] - mesh[mesh.length - 2];
        const yp =
          'yp' in sol && sol.yp
            ? sol.yp[sol.yp.length - 1]
            : yLast.map((v, i) => (v - yPrev[i]) / dx);
        return yLast.map((v, i) => v + yp[i] * (xq - b));
      }
      const yFirst = ys[0];
      const yNext = ys[1];
      const dx = mesh[1] - mesh[0];
      const yp = 'yp' in sol && sol.yp ? sol.yp[0] : yFirst.map((v, i) => (yNext[i] - v) / dx);
      return yFirst.map((v, i) => v + yp[i] * (xq - a));
    }
    // Default: 'constant'
    return (atRight ? ys[ys.length - 1] : ys[0]).slice();
  };

  if (xnew === a || xnew === b) {
    return params !== undefined ? { x: mesh, y: ys, parameters: params } : { x: mesh, y: ys };
  }

  const extendsRight = ascending ? xnew > b : xnew < b;
  const extendsLeft = ascending ? xnew < a : xnew > a;

  if (extendsRight) {
    const newX = [...mesh, xnew];
    const newY = [...ys, evalExtrap(xnew, true)];
    return params !== undefined ? { x: newX, y: newY, parameters: params } : { x: newX, y: newY };
  }
  if (extendsLeft) {
    const newX = [xnew, ...mesh];
    const newY = [evalExtrap(xnew, false), ...ys];
    return params !== undefined ? { x: newX, y: newY, parameters: params } : { x: newX, y: newY };
  }

  // Interior truncation: keep nodes up to xnew and evaluate at xnew
  const keptX: number[] = [];
  const keptY: number[][] = [];
  for (let i = 0; i < mesh.length; i++) {
    if (ascending ? mesh[i] < xnew : mesh[i] > xnew) {
      keptX.push(mesh[i]);
      keptY.push(ys[i]);
    }
  }
  const yEnd = 'sol' in sol && sol.sol ? sol.sol.eval(xnew) : evalExtrap(xnew, true);
  keptX.push(xnew);
  keptY.push(yEnd);
  return params !== undefined ? { x: keptX, y: keptY, parameters: params } : { x: keptX, y: keptY };
}

/** Finite-difference partial derivatives `df/dy` (n x n) and `df/dp` (n x k) of `odefun`. */
function bvpOdeJacobians(
  odefun: (x: number, y: number[], p?: number[]) => number[],
  x: number,
  y: readonly number[],
  p: readonly number[],
  f0: readonly number[],
  fJac?: BvpOptions['fJac']
): { dfdy: number[][]; dfdp: number[][] } {
  const n = y.length;
  const k = p.length;
  if (fJac) {
    const res = fJac(x, y.slice(), p.slice());
    if (Array.isArray(res)) {
      return { dfdy: res, dfdp: Array.from({ length: n }, () => new Array<number>(k).fill(0)) };
    }
    return {
      dfdy: res.dfdy,
      dfdp: res.dfdp ?? Array.from({ length: n }, () => new Array<number>(k).fill(0)),
    };
  }
  const eps = Math.sqrt(Number.EPSILON);
  const dfdy: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const yPert = y.slice();
  for (let j = 0; j < n; j++) {
    const h = eps * Math.max(1, Math.abs(y[j]));
    yPert[j] = y[j] + h;
    const step = yPert[j] - y[j];
    const fp = odefun(x, yPert, k > 0 ? p.slice() : undefined);
    for (let i = 0; i < n; i++) dfdy[i][j] = (fp[i] - f0[i]) / step;
    yPert[j] = y[j];
  }
  const dfdp: number[][] = Array.from({ length: n }, () => new Array<number>(k).fill(0));
  if (k > 0) {
    const pPert = p.slice();
    for (let j = 0; j < k; j++) {
      const h = eps * Math.max(1, Math.abs(p[j]));
      pPert[j] = p[j] + h;
      const step = pPert[j] - p[j];
      const fp = odefun(x, y.slice(), pPert);
      for (let i = 0; i < n; i++) dfdp[i][j] = (fp[i] - f0[i]) / step;
      pPert[j] = p[j];
    }
  }
  return { dfdy, dfdp };
}

/** Finite-difference partial derivatives of boundary condition residual `bc(ya, yb, p)`. */
function bvpBcJacobians(
  bcfun: (ya: number[], yb: number[], p?: number[]) => number[],
  ya: readonly number[],
  yb: readonly number[],
  p: readonly number[],
  bc0: readonly number[],
  bcJac?: BvpOptions['bcJac']
): { dbcDya: number[][]; dbcDyb: number[][]; dbcDp: number[][] } {
  const n = ya.length;
  const k = p.length;
  const mBc = n + k;
  if (bcJac) {
    const res = bcJac(ya.slice(), yb.slice(), p.slice());
    return {
      dbcDya: res.dbcDya,
      dbcDyb: res.dbcDyb,
      dbcDp: res.dbcDp ?? Array.from({ length: mBc }, () => new Array<number>(k).fill(0)),
    };
  }
  const eps = Math.sqrt(Number.EPSILON);
  const dbcDya: number[][] = Array.from({ length: mBc }, () => new Array<number>(n).fill(0));
  const dbcDyb: number[][] = Array.from({ length: mBc }, () => new Array<number>(n).fill(0));
  const dbcDp: number[][] = Array.from({ length: mBc }, () => new Array<number>(k).fill(0));

  const yaP = ya.slice();
  for (let j = 0; j < n; j++) {
    const h = eps * Math.max(1, Math.abs(ya[j]));
    yaP[j] = ya[j] + h;
    const step = yaP[j] - ya[j];
    const r = bcfun(yaP, yb.slice(), k > 0 ? p.slice() : undefined);
    for (let i = 0; i < mBc; i++) dbcDya[i][j] = (r[i] - bc0[i]) / step;
    yaP[j] = ya[j];
  }

  const ybP = yb.slice();
  for (let j = 0; j < n; j++) {
    const h = eps * Math.max(1, Math.abs(yb[j]));
    ybP[j] = yb[j] + h;
    const step = ybP[j] - yb[j];
    const r = bcfun(ya.slice(), ybP, k > 0 ? p.slice() : undefined);
    for (let i = 0; i < mBc; i++) dbcDyb[i][j] = (r[i] - bc0[i]) / step;
    ybP[j] = yb[j];
  }

  if (k > 0) {
    const pP = p.slice();
    for (let j = 0; j < k; j++) {
      const h = eps * Math.max(1, Math.abs(p[j]));
      pP[j] = p[j] + h;
      const step = pP[j] - p[j];
      const r = bcfun(ya.slice(), yb.slice(), pP);
      for (let i = 0; i < mBc; i++) dbcDp[i][j] = (r[i] - bc0[i]) / step;
      pP[j] = p[j];
    }
  }

  return { dbcDya, dbcDyb, dbcDp };
}

/** Estimate per-subinterval normalized RMS collocation residuals using 5-point Gauss-Lobatto quadrature. */
function estimateIntervalResiduals(
  odefun: (x: number, y: number[], p?: number[]) => number[],
  x: readonly number[],
  p: readonly number[],
  sol: IvpSolution,
  relTol: number,
  absTol: readonly number[]
): number[] {
  const m = x.length;
  const k = p.length;
  const pArg = k > 0 ? p.slice() : undefined;
  const rms = new Array<number>(m - 1);

  for (let j = 0; j < m - 1; j++) {
    const h = x[j + 1] - x[j];
    let integral = 0;
    for (let q = 0; q < GL5_NODES.length; q++) {
      const xq = x[j] + GL5_NODES[q] * h;
      const yq = sol.eval(xq);
      const ypq = sol.evalDerivative(xq);
      const fq = odefun(xq, yq, pArg);
      let sq = 0;
      for (let i = 0; i < yq.length; i++) {
        const sc = absTol[i] / relTol + Math.abs(fq[i]);
        const r = (ypq[i] - fq[i]) / sc;
        sq += r * r;
      }
      integral += GL5_WEIGHTS[q] * (sq / yq.length);
    }
    rms[j] = Math.sqrt(Math.abs(h) * integral);
  }
  return rms;
}

/** Insert 1 or 2 nodes in subintervals whose residual exceeds `relTol`. */
function refineMesh(
  x: readonly number[],
  rms: readonly number[],
  relTol: number,
  maxNodes: number
): number[] {
  const newX: number[] = [x[0]];
  for (let j = 0; j < x.length - 1; j++) {
    const r = rms[j];
    const xa = x[j];
    const xb = x[j + 1];
    if (r > 100 * relTol && newX.length + 2 < maxNodes) {
      newX.push(xa + (xb - xa) / 3, xa + (2 * (xb - xa)) / 3);
    } else if (r > relTol && newX.length + 1 < maxNodes) {
      newX.push(0.5 * (xa + xb));
    }
    newX.push(xb);
  }
  return newX;
}

/**
 * MATLAB-compatible 4th-order Lobatto IIIa BVP collocation solver (`bvp4c`).
 *
 * Solves the two-point boundary value problem `y' = odefun(x, y, p?)`, `bcfun(y(a), y(b), p?) = 0`
 * using 3-stage Lobatto IIIa (Simpson) collocation, damped Newton iteration, unknown parameter
 * estimation, and residual-controlled adaptive mesh refinement (equivalent to SciPy `solve_bvp`).
 *
 * @param odefun - ODE RHS `(x, y, p?) => number[]`.
 * @param bcfun - Boundary condition residual `(ya, yb, p?) => number[]` (length `n + p.length`).
 * @param solinit - Initial mesh and guess from {@link bvpinit} or {@link bvpxtend}.
 * @param options - {@link BvpOptions} (`relTol`, `absTol`, `maxNodes`, `fJac`, `bcJac`).
 * @returns The {@link BvpSolution} with adapted mesh `x`, values `y`, derivatives `yp`, `parameters`,
 *          and C^1 cubic-Hermite dense interpolant `sol`.
 */
export function bvp4c(
  odefun: (x: number, y: number[], p: number[]) => number[] | number,
  bcfun: (ya: number[], yb: number[], p: number[]) => number[] | number,
  solinit: BvpInitGuess,
  options: BvpOptions = {}
): BvpSolution {
  if (typeof odefun !== 'function') throw new TypeError('bvp4c: odefun must be a function');
  if (typeof bcfun !== 'function') throw new TypeError('bvp4c: bcfun must be a function');
  if (!solinit || typeof solinit !== 'object') {
    throw new TypeError('bvp4c: solinit must be a BvpInitGuess object (use bvpinit)');
  }

  let x = validateMesh('bvp4c', solinit.x);
  let y = solinit.y.map((r) => r.slice());
  if (y.length !== x.length || y.length < 2 || y[0].length === 0) {
    throw new RangeError('bvp4c: solinit.y length must match solinit.x length');
  }
  const n = y[0].length;
  let p = solinit.parameters ? solinit.parameters.slice() : [];
  const k = p.length;

  const relTol = options.relTol ?? options.tol ?? 1e-3;
  if (!Number.isFinite(relTol) || relTol <= 0) {
    throw new RangeError('bvp4c: relTol must be finite and positive');
  }
  const absTol =
    options.absTol === undefined
      ? new Array<number>(n).fill(1e-6)
      : typeof options.absTol === 'number'
        ? new Array<number>(n).fill(options.absTol)
        : options.absTol.slice();
  const maxNodes = options.maxNodes ?? 1000;
  const maxMeshIter = options.maxMeshIter ?? 25;

  const fVec = (xi: number, yi: number[], pi?: number[]): number[] => {
    const r = odefun(xi, yi, pi ?? []);
    return Array.isArray(r) ? r.slice() : [r];
  };
  const bcVec = (ya: number[], yb: number[], pi?: number[]): number[] => {
    const r = bcfun(ya, yb, pi ?? []);
    return Array.isArray(r) ? r.slice() : [r];
  };

  /** Evaluate collocation + BC residual vector for current `(x, y, p)`. */
  const evalResidual = (
    xCur: readonly number[],
    yCur: readonly (readonly number[])[],
    pCur: readonly number[]
  ): { res: number[]; fNodes: number[][]; yMids: number[][]; fMids: number[][] } => {
    const m = xCur.length;
    const pArg = k > 0 ? pCur.slice() : undefined;
    const fNodes = xCur.map((xi, j) => fVec(xi, yCur[j].slice(), pArg));
    const yMids: number[][] = [];
    const fMids: number[][] = [];
    const res = new Array<number>(m * n + k);

    for (let j = 0; j < m - 1; j++) {
      const h = xCur[j + 1] - xCur[j];
      const xm = 0.5 * (xCur[j] + xCur[j + 1]);
      const ym = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        ym[i] = 0.5 * (yCur[j][i] + yCur[j + 1][i]) - (h / 8) * (fNodes[j + 1][i] - fNodes[j][i]);
      }
      const fm = fVec(xm, ym, pArg);
      yMids.push(ym);
      fMids.push(fm);
      const base = j * n;
      for (let i = 0; i < n; i++) {
        res[base + i] =
          yCur[j + 1][i] - yCur[j][i] - (h / 6) * (fNodes[j][i] + 4 * fm[i] + fNodes[j + 1][i]);
      }
    }

    const bc = bcVec(yCur[0].slice(), yCur[m - 1].slice(), pArg);
    if (bc.length !== n + k) {
      throw new RangeError(`bvp4c: bcfun returned length ${bc.length}, expected ${n + k}`);
    }
    const bcBase = (m - 1) * n;
    for (let i = 0; i < n + k; i++) res[bcBase + i] = bc[i];
    return { res, fNodes, yMids, fMids };
  };

  /** Assemble exact collocation + BC Jacobian matrix of size `(m*n + k) x (m*n + k)`. */
  const assembleJacobian = (
    xCur: readonly number[],
    yCur: readonly (readonly number[])[],
    pCur: readonly number[],
    fNodes: readonly (readonly number[])[],
    yMids: readonly (readonly number[])[],
    fMids: readonly (readonly number[])[],
    bcRes: readonly number[]
  ): number[][] => {
    const m = xCur.length;
    const N = m * n + k;
    const J: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    const nodeJacs = xCur.map((xi, j) =>
      bvpOdeJacobians(fVec, xi, yCur[j], pCur, fNodes[j], options.fJac)
    );

    for (let j = 0; j < m - 1; j++) {
      const h = xCur[j + 1] - xCur[j];
      const xm = 0.5 * (xCur[j] + xCur[j + 1]);
      const midJac = bvpOdeJacobians(fVec, xm, yMids[j], pCur, fMids[j], options.fJac);
      const J0 = nodeJacs[j].dfdy;
      const J1 = nodeJacs[j + 1].dfdy;
      const Jm = midJac.dfdy;
      const rowBase = j * n;
      const col0 = j * n;
      const col1 = (j + 1) * n;

      // dR_j / dy_j = -I - (h/6)*J0 - (2h/3)*Jm*(0.5*I + (h/8)*J0)
      // dR_j / dy_{j+1} = I - (h/6)*J1 - (2h/3)*Jm*(0.5*I - (h/8)*J1)
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          let jmJ0 = 0;
          let jmJ1 = 0;
          for (let q = 0; q < n; q++) {
            jmJ0 += Jm[r][q] * J0[q][c];
            jmJ1 += Jm[r][q] * J1[q][c];
          }
          const eye = r === c ? 1 : 0;
          J[rowBase + r][col0 + c] =
            -eye - (h / 6) * J0[r][c] - (h / 3) * Jm[r][c] - ((h * h) / 12) * jmJ0;
          J[rowBase + r][col1 + c] =
            eye - (h / 6) * J1[r][c] - (h / 3) * Jm[r][c] + ((h * h) / 12) * jmJ1;
        }
      }

      if (k > 0) {
        const P0 = nodeJacs[j].dfdp;
        const P1 = nodeJacs[j + 1].dfdp;
        const Pm = midJac.dfdp;
        const pCol = m * n;
        for (let r = 0; r < n; r++) {
          for (let c = 0; c < k; c++) {
            let jmDp = 0;
            for (let q = 0; q < n; q++) jmDp += Jm[r][q] * (P1[q][c] - P0[q][c]);
            J[rowBase + r][pCol + c] =
              -(h / 6) * (P0[r][c] + 4 * Pm[r][c] + P1[r][c]) + ((h * h) / 12) * jmDp;
          }
        }
      }
    }

    // Boundary condition rows
    const bcJ = bvpBcJacobians(bcVec, yCur[0], yCur[m - 1], pCur, bcRes, options.bcJac);
    const bcRow = (m - 1) * n;
    const lastCol = (m - 1) * n;
    const pCol = m * n;
    for (let r = 0; r < n + k; r++) {
      for (let c = 0; c < n; c++) {
        J[bcRow + r][c] = bcJ.dbcDya[r][c];
        J[bcRow + r][lastCol + c] = bcJ.dbcDyb[r][c];
      }
      for (let c = 0; c < k; c++) {
        J[bcRow + r][pCol + c] = bcJ.dbcDp[r][c];
      }
    }
    return J;
  };

  let rmsResiduals: number[] = [];
  let maxResidual = Infinity;
  let fNodesFinal: number[][] = [];
  let solFinal: IvpSolution | null = null;
  let status: 0 | 1 | 2 = 0;
  let message = 'The algorithm converged to the desired accuracy.';
  let meshIter = 0;

  for (; meshIter < maxMeshIter; meshIter++) {
    const m = x.length;
    const N = m * n + k;
    let newtonConverged = false;
    const newtonTol = Math.min(1e-10, relTol * 1e-3);

    // Damped Newton solve on current mesh
    for (let iter = 0; iter < 30; iter++) {
      const ev = evalResidual(x, y, p);
      fNodesFinal = ev.fNodes;
      let resInf = 0;
      for (let i = 0; i < N; i++) {
        const av = Math.abs(ev.res[i]);
        if (av > resInf) resInf = av;
      }
      if (!Number.isFinite(resInf)) break;
      if (resInf <= newtonTol) {
        newtonConverged = true;
        break;
      }

      const bcSlice = ev.res.slice((m - 1) * n);
      const J = assembleJacobian(x, y, p, ev.fNodes, ev.yMids, ev.fMids, bcSlice);
      const negRes = ev.res.map((v) => -v);
      const step = solveSparseLinear(J, negRes);
      if (!step || !step.every(Number.isFinite)) {
        status = 2;
        message = 'A singular Jacobian was encountered when solving the collocation system.';
        break;
      }

      let stepNorm = 0;
      for (let i = 0; i < N; i++) {
        const av = Math.abs(step[i]);
        if (av > stepNorm) stepNorm = av;
      }

      // Backtracking line search on residual infinity norm
      let alpha = 1.0;
      let accepted = false;
      for (let ls = 0; ls < 8; ls++) {
        const yTrial = y.map((row, j) => row.map((v, i) => v + alpha * step[j * n + i]));
        const pTrial = p.map((v, c) => v + alpha * step[m * n + c]);
        const evT = evalResidual(x, yTrial, pTrial);
        let trialInf = 0;
        for (let i = 0; i < N; i++) {
          const av = Math.abs(evT.res[i]);
          if (av > trialInf) trialInf = av;
        }
        if (
          Number.isFinite(trialInf) &&
          (trialInf < resInf * (1 - 1e-4 * alpha) || trialInf <= newtonTol)
        ) {
          y = yTrial;
          p = pTrial;
          fNodesFinal = evT.fNodes;
          accepted = true;
          if (trialInf <= newtonTol || stepNorm * alpha <= 1e-12 * Math.max(1, resInf)) {
            newtonConverged = trialInf <= Math.max(newtonTol * 100, relTol * 1e-2);
          }
          break;
        }
        alpha *= 0.5;
      }
      if (!accepted) {
        // Take small damped step to escape flat regions
        y = y.map((row, j) => row.map((v, i) => v + alpha * step[j * n + i]));
        p = p.map((v, c) => v + alpha * step[m * n + c]);
      }
      if (newtonConverged) break;
    }

    if (status === 2) break;
    if (!newtonConverged) {
      // Check if residual is still acceptably small
      const evCheck = evalResidual(x, y, p);
      fNodesFinal = evCheck.fNodes;
      const maxResCheck = Math.max(...evCheck.res.map(Math.abs));
      if (!Number.isFinite(maxResCheck) || maxResCheck > relTol) {
        status = 2;
        message = 'Newton iteration failed to converge on the collocation mesh.';
        break;
      }
    }

    solFinal = buildHermiteSolution(x, y, fNodesFinal);
    if (options.evaluationMonitor) {
      options.evaluationMonitor(x[x.length - 1], y[y.length - 1].slice(), {
        step: meshIter + 1,
        stage: `bvp4c-mesh(${x.length})`,
      });
    }

    rmsResiduals = estimateIntervalResiduals(fVec, x, p, solFinal, relTol, absTol);
    maxResidual = rmsResiduals.length > 0 ? Math.max(...rmsResiduals) : 0;
    if (maxResidual <= relTol) {
      status = 0;
      message = 'The algorithm converged to the desired accuracy.';
      break;
    }

    const nextX = refineMesh(x, rmsResiduals, relTol, maxNodes);
    if (nextX.length === x.length || nextX.length >= maxNodes) {
      status = 1;
      message = `The maximum number of mesh nodes (${maxNodes}) was exceeded.`;
      break;
    }
    y = solFinal.evalMany(nextX);
    x = nextX;
  }

  if (!solFinal) {
    const pArg = k > 0 ? p.slice() : undefined;
    fNodesFinal = x.map((xi, j) => fVec(xi, y[j].slice(), pArg));
    solFinal = buildHermiteSolution(x, y, fNodesFinal);
    rmsResiduals = estimateIntervalResiduals(fVec, x, p, solFinal, relTol, absTol);
    maxResidual = rmsResiduals.length > 0 ? Math.max(...rmsResiduals) : 0;
  }

  return {
    x,
    y,
    yp: fNodesFinal,
    parameters: p,
    maxResidual,
    rmsResiduals,
    niter: meshIter + 1,
    status,
    message,
    success: status === 0,
    sol: solFinal,
    solver: 'bvp4c',
  };
}

/**
 * MATLAB-compatible 5th/6th-order 4-stage Lobatto IIIa BVP collocation solver (`bvp5c`).
 *
 * Uses the 4-stage Gauss-Lobatto IIIa collocation formula (`c = [0, (5-sqrt(5))/10,
 * (5+sqrt(5))/10, 1]`, order 6 superconvergent at mesh nodes, degree-4 C^1 continuous
 * extension) with unknown parameters and residual-driven adaptive mesh refinement.
 *
 * @param odefun - ODE RHS `(x, y, p?) => number[]`.
 * @param bcfun - Boundary condition residual `(ya, yb, p?) => number[]` (length `n + p.length`).
 * @param solinit - Initial mesh and guess from {@link bvpinit} or {@link bvpxtend}.
 * @param options - {@link BvpOptions}.
 * @returns The {@link BvpSolution} with exact degree-4 C^1 Lobatto dense interpolant `sol`.
 */
export function bvp5c(
  odefun: (x: number, y: number[], p: number[]) => number[] | number,
  bcfun: (ya: number[], yb: number[], p: number[]) => number[] | number,
  solinit: BvpInitGuess,
  options: BvpOptions = {}
): BvpSolution {
  if (typeof odefun !== 'function') throw new TypeError('bvp5c: odefun must be a function');
  if (typeof bcfun !== 'function') throw new TypeError('bvp5c: bcfun must be a function');
  if (!solinit || typeof solinit !== 'object') {
    throw new TypeError('bvp5c: solinit must be a BvpInitGuess object (use bvpinit)');
  }

  let x = validateMesh('bvp5c', solinit.x);
  let y = solinit.y.map((r) => r.slice());
  if (y.length !== x.length || y.length < 2 || y[0].length === 0) {
    throw new RangeError('bvp5c: solinit.y length must match solinit.x length');
  }
  const n = y[0].length;
  let p = solinit.parameters ? solinit.parameters.slice() : [];
  const k = p.length;

  const relTol = options.relTol ?? options.tol ?? 1e-3;
  if (!Number.isFinite(relTol) || relTol <= 0) {
    throw new RangeError('bvp5c: relTol must be finite and positive');
  }
  const absTol =
    options.absTol === undefined
      ? new Array<number>(n).fill(1e-6)
      : typeof options.absTol === 'number'
        ? new Array<number>(n).fill(options.absTol)
        : options.absTol.slice();
  const maxNodes = options.maxNodes ?? 1000;
  const maxMeshIter = options.maxMeshIter ?? 25;

  const fVec = (xi: number, yi: number[], pi?: number[]): number[] => {
    const r = odefun(xi, yi, pi ?? []);
    return Array.isArray(r) ? r.slice() : [r];
  };
  const bcVec = (ya: number[], yb: number[], pi?: number[]): number[] => {
    const r = bcfun(ya, yb, pi ?? []);
    return Array.isArray(r) ? r.slice() : [r];
  };

  // Unknowns layout on a mesh with m nodes (M = m - 1 intervals):
  // Block for interval j (0 <= j < M): [y_j (n), z1_j (n), z2_j (n)] -> 3n vars
  // Final mesh node y_{m-1} (n) at offset 3*M*n
  // Unknown parameters p (k) at offset (3*M + 1)*n
  // Total unknowns N = (3*(m - 1) + 1)*n + k = (3*m - 2)*n + k
  // This keeps the collocation Jacobian strictly banded of width 4*n (+ k border)!
  const initStages = (
    xCur: readonly number[],
    yCur: readonly (readonly number[])[],
    solPrev: IvpSolution | null
  ): { z1: number[][]; z2: number[][] } => {
    const M = xCur.length - 1;
    const z1: number[][] = [];
    const z2: number[][] = [];
    for (let j = 0; j < M; j++) {
      const h = xCur[j + 1] - xCur[j];
      if (solPrev) {
        z1.push(solPrev.eval(xCur[j] + LOB5_C1 * h));
        z2.push(solPrev.eval(xCur[j] + LOB5_C2 * h));
      } else {
        z1.push(yCur[j].map((v, i) => (1 - LOB5_C1) * v + LOB5_C1 * yCur[j + 1][i]));
        z2.push(yCur[j].map((v, i) => (1 - LOB5_C2) * v + LOB5_C2 * yCur[j + 1][i]));
      }
    }
    return { z1, z2 };
  };

  const evalSys = (
    xCur: readonly number[],
    yCur: readonly (readonly number[])[],
    z1Cur: readonly (readonly number[])[],
    z2Cur: readonly (readonly number[])[],
    pCur: readonly number[]
  ): { res: number[]; fNodes: number[][]; f1: number[][]; f2: number[][] } => {
    const m = xCur.length;
    const M = m - 1;
    const pArg = k > 0 ? pCur.slice() : undefined;
    const fNodes = xCur.map((xi, j) => fVec(xi, yCur[j].slice(), pArg));
    const f1: number[][] = [];
    const f2: number[][] = [];
    const res = new Array<number>((3 * M + 1) * n + k);

    for (let j = 0; j < M; j++) {
      const h = xCur[j + 1] - xCur[j];
      const f1j = fVec(xCur[j] + LOB5_C1 * h, z1Cur[j].slice(), pArg);
      const f2j = fVec(xCur[j] + LOB5_C2 * h, z2Cur[j].slice(), pArg);
      f1.push(f1j);
      f2.push(f2j);
      const rowBase = 3 * j * n;
      for (let i = 0; i < n; i++) {
        // Stage 1 residual
        res[rowBase + i] =
          z1Cur[j][i] -
          yCur[j][i] -
          h *
            (LOB5_A10 * fNodes[j][i] +
              LOB5_A11 * f1j[i] +
              LOB5_A12 * f2j[i] +
              LOB5_A13 * fNodes[j + 1][i]);
        // Stage 2 residual
        res[rowBase + n + i] =
          z2Cur[j][i] -
          yCur[j][i] -
          h *
            (LOB5_A20 * fNodes[j][i] +
              LOB5_A21 * f1j[i] +
              LOB5_A22 * f2j[i] +
              LOB5_A23 * fNodes[j + 1][i]);
        // Endpoint Lobatto IIIa residual
        res[rowBase + 2 * n + i] =
          yCur[j + 1][i] -
          yCur[j][i] -
          h *
            (LOB5_B0 * fNodes[j][i] +
              LOB5_B1 * f1j[i] +
              LOB5_B2 * f2j[i] +
              LOB5_B3 * fNodes[j + 1][i]);
      }
    }

    const bc = bcVec(yCur[0].slice(), yCur[m - 1].slice(), pArg);
    if (bc.length !== n + k) {
      throw new RangeError(`bvp5c: bcfun returned length ${bc.length}, expected ${n + k}`);
    }
    const bcBase = 3 * M * n;
    for (let i = 0; i < n + k; i++) res[bcBase + i] = bc[i];
    return { res, fNodes, f1, f2 };
  };

  const assembleJac5 = (
    xCur: readonly number[],
    yCur: readonly (readonly number[])[],
    z1Cur: readonly (readonly number[])[],
    z2Cur: readonly (readonly number[])[],
    pCur: readonly number[],
    fNodes: readonly (readonly number[])[],
    f1: readonly (readonly number[])[],
    f2: readonly (readonly number[])[],
    bcRes: readonly number[]
  ): number[][] => {
    const m = xCur.length;
    const M = m - 1;
    const N = (3 * M + 1) * n + k;
    const J: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
    const nodeJacs = xCur.map((xi, j) =>
      bvpOdeJacobians(fVec, xi, yCur[j], pCur, fNodes[j], options.fJac)
    );
    const pCol = (3 * M + 1) * n;

    for (let j = 0; j < M; j++) {
      const h = xCur[j + 1] - xCur[j];
      const j1 = bvpOdeJacobians(fVec, xCur[j] + LOB5_C1 * h, z1Cur[j], pCur, f1[j], options.fJac);
      const j2 = bvpOdeJacobians(fVec, xCur[j] + LOB5_C2 * h, z2Cur[j], pCur, f2[j], options.fJac);
      const J0 = nodeJacs[j].dfdy;
      const J3 = nodeJacs[j + 1].dfdy;
      const J1 = j1.dfdy;
      const J2 = j2.dfdy;

      const cY0 = 3 * j * n;
      const cZ1 = cY0 + n;
      const cZ2 = cY0 + 2 * n;
      const cY1 = 3 * (j + 1) * n;
      const r1 = 3 * j * n;
      const r2 = r1 + n;
      const r3 = r1 + 2 * n;

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const eye = r === c ? 1 : 0;
          // Row 1: z1 - y0 - h*(A10 f0 + A11 f1 + A12 f2 + A13 f3)
          J[r1 + r][cY0 + c] = -eye - h * LOB5_A10 * J0[r][c];
          J[r1 + r][cZ1 + c] = eye - h * LOB5_A11 * J1[r][c];
          J[r1 + r][cZ2 + c] = -h * LOB5_A12 * J2[r][c];
          J[r1 + r][cY1 + c] = -h * LOB5_A13 * J3[r][c];

          // Row 2: z2 - y0 - h*(A20 f0 + A21 f1 + A22 f2 + A23 f3)
          J[r2 + r][cY0 + c] = -eye - h * LOB5_A20 * J0[r][c];
          J[r2 + r][cZ1 + c] = -h * LOB5_A21 * J1[r][c];
          J[r2 + r][cZ2 + c] = eye - h * LOB5_A22 * J2[r][c];
          J[r2 + r][cY1 + c] = -h * LOB5_A23 * J3[r][c];

          // Row 3: y1 - y0 - h*(B0 f0 + B1 f1 + B2 f2 + B3 f3)
          J[r3 + r][cY0 + c] = -eye - h * LOB5_B0 * J0[r][c];
          J[r3 + r][cZ1 + c] = -h * LOB5_B1 * J1[r][c];
          J[r3 + r][cZ2 + c] = -h * LOB5_B2 * J2[r][c];
          J[r3 + r][cY1 + c] = eye - h * LOB5_B3 * J3[r][c];
        }
        for (let c = 0; c < k; c++) {
          J[r1 + r][pCol + c] =
            -h *
            (LOB5_A10 * nodeJacs[j].dfdp[r][c] +
              LOB5_A11 * j1.dfdp[r][c] +
              LOB5_A12 * j2.dfdp[r][c] +
              LOB5_A13 * nodeJacs[j + 1].dfdp[r][c]);
          J[r2 + r][pCol + c] =
            -h *
            (LOB5_A20 * nodeJacs[j].dfdp[r][c] +
              LOB5_A21 * j1.dfdp[r][c] +
              LOB5_A22 * j2.dfdp[r][c] +
              LOB5_A23 * nodeJacs[j + 1].dfdp[r][c]);
          J[r3 + r][pCol + c] =
            -h *
            (LOB5_B0 * nodeJacs[j].dfdp[r][c] +
              LOB5_B1 * j1.dfdp[r][c] +
              LOB5_B2 * j2.dfdp[r][c] +
              LOB5_B3 * nodeJacs[j + 1].dfdp[r][c]);
        }
      }
    }

    const bcJ = bvpBcJacobians(bcVec, yCur[0], yCur[m - 1], pCur, bcRes, options.bcJac);
    const bcRow = 3 * M * n;
    const lastCol = 3 * M * n;
    for (let r = 0; r < n + k; r++) {
      for (let c = 0; c < n; c++) {
        J[bcRow + r][c] = bcJ.dbcDya[r][c];
        J[bcRow + r][lastCol + c] = bcJ.dbcDyb[r][c];
      }
      for (let c = 0; c < k; c++) {
        J[bcRow + r][pCol + c] = bcJ.dbcDp[r][c];
      }
    }
    return J;
  };

  let solFinal: IvpSolution | null = null;
  let fNodesFinal: number[][] = [];
  let rmsResiduals: number[] = [];
  let maxResidual = Infinity;
  let status: 0 | 1 | 2 = 0;
  let message = 'The algorithm converged to the desired accuracy.';
  let meshIter = 0;

  for (; meshIter < maxMeshIter; meshIter++) {
    const m = x.length;
    const M = m - 1;
    const N = (3 * M + 1) * n + k;
    let { z1, z2 } = initStages(x, y, solFinal);
    let f1Final: number[][] = [];
    let f2Final: number[][] = [];
    let newtonConverged = false;
    const newtonTol = Math.min(1e-11, relTol * 1e-3);

    for (let iter = 0; iter < 30; iter++) {
      const ev = evalSys(x, y, z1, z2, p);
      fNodesFinal = ev.fNodes;
      f1Final = ev.f1;
      f2Final = ev.f2;
      let resInf = 0;
      for (let i = 0; i < N; i++) {
        const av = Math.abs(ev.res[i]);
        if (av > resInf) resInf = av;
      }
      if (!Number.isFinite(resInf)) break;
      if (resInf <= newtonTol) {
        newtonConverged = true;
        break;
      }

      const bcSlice = ev.res.slice(3 * M * n);
      const J = assembleJac5(x, y, z1, z2, p, ev.fNodes, ev.f1, ev.f2, bcSlice);
      const step = solveSparseLinear(
        J,
        ev.res.map((v) => -v)
      );
      if (!step || !step.every(Number.isFinite)) {
        status = 2;
        message = 'A singular Jacobian was encountered in bvp5c.';
        break;
      }

      let alpha = 1.0;
      let accepted = false;
      for (let ls = 0; ls < 8; ls++) {
        const yT = y.map((row, j) => {
          const base = j < M ? 3 * j * n : 3 * M * n;
          return row.map((v, i) => v + alpha * step[base + i]);
        });
        const z1T = z1.map((row, j) => {
          const base = 3 * j * n + n;
          return row.map((v, i) => v + alpha * step[base + i]);
        });
        const z2T = z2.map((row, j) => {
          const base = 3 * j * n + 2 * n;
          return row.map((v, i) => v + alpha * step[base + i]);
        });
        const pT = p.map((v, c) => v + alpha * step[(3 * M + 1) * n + c]);
        const evT = evalSys(x, yT, z1T, z2T, pT);
        let trialInf = 0;
        for (let i = 0; i < N; i++) {
          const av = Math.abs(evT.res[i]);
          if (av > trialInf) trialInf = av;
        }
        if (
          Number.isFinite(trialInf) &&
          (trialInf < resInf * (1 - 1e-4 * alpha) || trialInf <= newtonTol)
        ) {
          y = yT;
          z1 = z1T;
          z2 = z2T;
          p = pT;
          fNodesFinal = evT.fNodes;
          f1Final = evT.f1;
          f2Final = evT.f2;
          accepted = true;
          if (trialInf <= newtonTol) newtonConverged = true;
          break;
        }
        alpha *= 0.5;
      }
      if (!accepted) {
        y = y.map((row, j) => {
          const base = j < M ? 3 * j * n : 3 * M * n;
          return row.map((v, i) => v + alpha * step[base + i]);
        });
        z1 = z1.map((row, j) => row.map((v, i) => v + alpha * step[3 * j * n + n + i]));
        z2 = z2.map((row, j) => row.map((v, i) => v + alpha * step[3 * j * n + 2 * n + i]));
        p = p.map((v, c) => v + alpha * step[(3 * M + 1) * n + c]);
      }
      if (newtonConverged) break;
    }

    if (status === 2) break;
    const interps: StepInterpolant[] = [];
    for (let j = 0; j < M; j++) {
      interps.push(
        makeLobatto5Interpolant(
          x[j],
          x[j + 1],
          y[j],
          fNodesFinal[j],
          f1Final[j],
          f2Final[j],
          fNodesFinal[j + 1]
        )
      );
    }
    solFinal = new IvpSolution(x, interps, y[0]);
    if (options.evaluationMonitor) {
      options.evaluationMonitor(x[x.length - 1], y[y.length - 1].slice(), {
        step: meshIter + 1,
        stage: `bvp5c-mesh(${x.length})`,
      });
    }

    rmsResiduals = estimateIntervalResiduals(fVec, x, p, solFinal, relTol, absTol);
    maxResidual = rmsResiduals.length > 0 ? Math.max(...rmsResiduals) : 0;
    if (maxResidual <= relTol) {
      status = 0;
      message = 'The algorithm converged to the desired accuracy.';
      break;
    }

    const nextX = refineMesh(x, rmsResiduals, relTol, maxNodes);
    if (nextX.length === x.length || nextX.length >= maxNodes) {
      status = 1;
      message = `The maximum number of mesh nodes (${maxNodes}) was exceeded.`;
      break;
    }
    y = solFinal.evalMany(nextX);
    x = nextX;
  }

  if (!solFinal) {
    const pArg = k > 0 ? p.slice() : undefined;
    fNodesFinal = x.map((xi, j) => fVec(xi, y[j].slice(), pArg));
    solFinal = buildHermiteSolution(x, y, fNodesFinal);
    rmsResiduals = estimateIntervalResiduals(fVec, x, p, solFinal, relTol, absTol);
    maxResidual = rmsResiduals.length > 0 ? Math.max(...rmsResiduals) : 0;
  }

  return {
    x,
    y,
    yp: fNodesFinal,
    parameters: p,
    maxResidual,
    rmsResiduals,
    niter: meshIter + 1,
    status,
    message,
    success: status === 0,
    sol: solFinal,
    solver: 'bvp5c',
  };
}

/**
 * Mathcad-compatible two-point interior-matching shooting BVP solver
 * `bvalfit(v1, v2, x1, x2, xf, D, load1, load2, score?, options?)`.
 *
 * Integrates forward from `x1` to the interior matching point `xf` starting at `load1(x1, v1)`,
 * integrates backward from `x2` to `xf` starting at `load2(x2, v2)`, and solves
 * `score(xf, yLeft, yRight) = 0` (default continuity `yLeft - yRight`) for the unknown
 * shooting parameters `[v1, v2]` via damped Newton iteration.
 *
 * @param v1 - Initial guess vector for unknown boundary parameters at `x1`.
 * @param v2 - Initial guess vector for unknown boundary parameters at `x2`.
 * @param x1 - Left boundary point.
 * @param x2 - Right boundary point.
 * @param xf - Interior matching point between `x1` and `x2`.
 * @param D - ODE system function `D(x, y) => dy/dx`.
 * @param load1 - Function `(x1, v1) => y(x1)` constructing the left initial state vector.
 * @param load2 - Function `(x2, v2) => y(x2)` constructing the right final state vector.
 * @param score - Optional matching residual `(xf, yLeft, yRight) => number[]` (default `yLeft - yRight`).
 * @param options - Optional tolerances and IVP method settings ({@link BvalfitOptions}).
 * @returns The {@link BvalfitResult}.
 */
export function bvalfit(
  v1: readonly number[],
  v2: readonly number[],
  x1: number,
  x2: number,
  xf: number,
  D: OdeRhs,
  load1: (x1: number, v1: number[]) => number[],
  load2: (x2: number, v2: number[]) => number[],
  score?: (xf: number, yLeft: number[], yRight: number[]) => number[],
  options: BvalfitOptions = {}
): BvalfitResult {
  if (!Array.isArray(v1) || !Array.isArray(v2)) {
    throw new TypeError('bvalfit: v1 and v2 must be numeric arrays');
  }
  if (
    !Number.isFinite(x1) ||
    !Number.isFinite(x2) ||
    !Number.isFinite(xf) ||
    !v1.every(Number.isFinite) ||
    !v2.every(Number.isFinite)
  ) {
    throw new RangeError('bvalfit: boundary points and initial guesses must be finite numbers');
  }
  if (typeof D !== 'function' || typeof load1 !== 'function' || typeof load2 !== 'function') {
    throw new TypeError('bvalfit: D, load1, and load2 must be functions');
  }

  const n1 = v1.length;
  const n2 = v2.length;
  const nTot = n1 + n2;
  if (nTot === 0) {
    throw new RangeError('bvalfit: at least one shooting parameter in v1 or v2 is required');
  }

  const tol = options.tol ?? 1e-9;
  const maxIter = options.maxIter ?? 50;
  const ivpRtol = options.ivpRtol ?? 1e-10;
  const ivpAtol = options.ivpAtol ?? 1e-12;
  const method = options.method ?? 'RK45';

  const scoreFn =
    score ?? ((_xf: number, yL: number[], yR: number[]): number[] => yL.map((v, i) => v - yR[i]));

  const evaluate = (v: readonly number[]) => {
    const cur1 = v.slice(0, n1);
    const cur2 = v.slice(n1);
    const y1 = load1(x1, cur1);
    const y2 = load2(x2, cur2);
    const solLeft = solveIvp(D, [x1, xf], y1, {
      method,
      rtol: ivpRtol,
      atol: ivpAtol,
      denseOutput: true,
    });
    const solRight = solveIvp(D, [x2, xf], y2, {
      method,
      rtol: ivpRtol,
      atol: ivpAtol,
      denseOutput: true,
    });
    const yLeft = solLeft.y[solLeft.y.length - 1];
    const yRight = solRight.y[solRight.y.length - 1];
    const residual = scoreFn(xf, yLeft, yRight);
    let residualNorm = 0;
    for (const r of residual) residualNorm = Math.max(residualNorm, Math.abs(r));
    return { residual, residualNorm, solLeft, solRight };
  };

  let v = [...v1, ...v2];
  let cur = evaluate(v);
  let converged = cur.residualNorm <= tol;
  let iterations = 0;
  const eps = Math.sqrt(Number.EPSILON);

  while (!converged && iterations < maxIter) {
    iterations++;
    // Build finite-difference shooting Jacobian
    const J: number[][] = Array.from({ length: nTot }, () => new Array<number>(nTot).fill(0));
    for (let j = 0; j < nTot; j++) {
      const h = eps * Math.max(1, Math.abs(v[j]));
      const vp = v.slice();
      vp[j] += h;
      const step = vp[j] - v[j];
      const evP = evaluate(vp);
      for (let i = 0; i < nTot; i++) {
        J[i][j] = (evP.residual[i] - cur.residual[i]) / step;
      }
    }

    const dv = solveOdeLinearSystem(
      J,
      cur.residual.map((r) => -r)
    );
    if (!dv || !dv.every(Number.isFinite)) break;

    // Backtracking line search
    let alpha = 1.0;
    let improved = false;
    for (let ls = 0; ls < 10; ls++) {
      const vTrial = v.map((vi, i) => vi + alpha * dv[i]);
      const evTrial = evaluate(vTrial);
      if (Number.isFinite(evTrial.residualNorm) && evTrial.residualNorm < cur.residualNorm) {
        v = vTrial;
        cur = evTrial;
        improved = true;
        break;
      }
      alpha *= 0.5;
    }
    if (!improved) {
      v = v.map((vi, i) => vi + alpha * dv[i]);
      cur = evaluate(v);
    }
    if (cur.residualNorm <= tol) {
      converged = true;
      break;
    }
  }

  return {
    v1: v.slice(0, n1),
    v2: v.slice(n1),
    v,
    residual: cur.residual,
    residualNorm: cur.residualNorm,
    converged,
    iterations,
    solLeft: cur.solLeft,
    solRight: cur.solRight,
  };
}
