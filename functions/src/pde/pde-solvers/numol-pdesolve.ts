/**
 * Mathcad-compatible 1-D PDE / PDAE Method-of-Lines solvers: {@link numol}
 * and {@link pdesolve}.
 *
 * Unlike the existing scalar 1-D parabolic-only `solveParabolicPDE`, these
 * functions support:
 * - Coupled systems of `numPDE >= 1` parabolic or hyperbolic PDEs
 * - Coupled algebraic constraints (`numPAE >= 0` differential-algebraic PDAEs!)
 * - General Dirichlet, Neumann, and **Robin** boundary conditions
 * - Hyperbolic 2nd-order wave equations (`u_tt = ...`) reduced automatically
 *   to first-order systems `[u, u_t]`
 * - Smooth callable evaluators `evaluate(x, t)` and `ux(x, t)`
 *
 * @packageDocumentation
 */

import type { NumolResult, PDESolveResult } from '../pde-core/types.js';
import {
  assertCallable,
  assertFiniteNumber,
  assertObject,
  assertPositiveInt,
} from '../pde-core/validation.js';
import { solveBandedSystem } from './pdepe.js';

/** Boundary condition specification for one endpoint and one component in `numol` / `pdesolve`. */
export interface NumolBCEntry {
  /** Condition type: `'dirichlet'` (`u = value`), `'neumann'` (`u_x = value`), or `'robin'` (`alpha * u + beta * u_x = value`). */
  type: 'dirichlet' | 'neumann' | 'robin';
  /** Prescribed boundary value (number or `(t) => number`). */
  value: number | ((t: number) => number);
  /** Robin coefficient `α` on `u` (used when `type === 'robin'`, default `1`). */
  alpha?: number;
  /** Robin coefficient `β` on `u_x` (used when `type === 'robin'`, default `1`). */
  beta?: number;
}

/** Structured options accepted by {@link numol}. */
export interface NumolOptions {
  /** Spatial interval `[x0, x1]`. */
  xEndpts: readonly [number, number];
  /** Number of spatial grid points (`>= 3`). */
  xPts: number;
  /** Time interval `[t0, t1]`. */
  tEndpts: readonly [number, number];
  /** Number of output time points (`>= 2`). */
  tPts: number;
  /** Number of differential PDE equations `>= 1` (default `1`). */
  numPDE?: number;
  /** Number of coupled algebraic equations (PAEs) `>= 0` (default `0`). */
  numPAE?: number;
  /**
   * PDE/PDAE right-hand side callback `(x, t, u, ux, uxx) => rhs` (length `numPDE + numPAE`):
   * - Entries `0 .. numPDE - 1` give `∂u_k/∂t = rhs[k]`.
   * - Entries `numPDE .. numPDE + numPAE - 1` give algebraic constraints `0 = rhs[k]`.
   */
  pdeFn: (x: number, t: number, u: number[], ux: number[], uxx: number[]) => number | number[];
  /** Left endpoint (`x = x0`) boundary conditions (one per PDE component, or single for scalar). */
  bcLeft: NumolBCEntry | NumolBCEntry[];
  /** Right endpoint (`x = x1`) boundary conditions (one per PDE component, or single for scalar). */
  bcRight: NumolBCEntry | NumolBCEntry[];
  /** Initial condition `(x) => u0` (length `numPDE + numPAE` or scalar for single equation). */
  icFn: (x: number) => number | number[];
  /** Relative tolerance (default `1e-5`). */
  tol?: number;
}

/** Normalize scalar/array BC specification to length `numPDE`. */
function normalizeBCList(
  fn: string,
  name: string,
  bc: NumolBCEntry | NumolBCEntry[],
  n: number
): NumolBCEntry[] {
  const list = Array.isArray(bc) ? bc : [bc];
  if (list.length !== n) {
    throw new RangeError(`${fn}: ${name} length (${list.length}) must equal numPDE (${n})`);
  }
  for (let i = 0; i < n; i++) {
    const entry = list[i];
    if (
      typeof entry !== 'object' ||
      entry === null ||
      (entry.type !== 'dirichlet' && entry.type !== 'neumann' && entry.type !== 'robin')
    ) {
      throw new TypeError(`${fn}: ${name}[${i}].type must be 'dirichlet', 'neumann', or 'robin'`);
    }
    if (typeof entry.value !== 'number' && typeof entry.value !== 'function') {
      throw new TypeError(`${fn}: ${name}[${i}].value must be a finite number or (t) => number`);
    }
    if (typeof entry.value === 'number') {
      assertFiniteNumber(fn, `${name}[${i}].value`, entry.value);
    }
  }
  return list;
}

function evalBCVal(bc: NumolBCEntry, t: number): number {
  const v = typeof bc.value === 'function' ? bc.value(t) : bc.value;
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    throw new RangeError(`numol: boundary value evaluated to non-finite ${String(v)}`);
  }
  return v;
}

/**
 * Mathcad-compatible 1-D Method-of-Lines PDE/PDAE solver (`numol`).
 *
 * Supports coupled differential PDEs (`numPDE >= 1`), coupled algebraic
 * constraints (`numPAE >= 0`), and general Dirichlet, Neumann, and Robin
 * boundary conditions via 2nd-order finite differences + implicit BDF2 DAE
 * integration with banded-Jacobian Newton solves.
 *
 * Accepts either a single {@link NumolOptions} object or Mathcad positional arguments:
 * `numol(xEndpts, xPts, tEndpts, tPts, numPDE, numPAE, pdeFn, bcLeft, bcRight, icFn)`.
 */
export function numol(options: NumolOptions): NumolResult;
export function numol(
  xEndpts: readonly [number, number],
  xPts: number,
  tEndpts: readonly [number, number],
  tPts: number,
  numPDE: number,
  numPAE: number,
  pdeFn: NumolOptions['pdeFn'],
  bcLeft: NumolBCEntry | NumolBCEntry[],
  bcRight: NumolBCEntry | NumolBCEntry[],
  icFn: NumolOptions['icFn']
): NumolResult;
export function numol(
  arg0: NumolOptions | readonly [number, number],
  xPtsArg?: number,
  tEndptsArg?: readonly [number, number],
  tPtsArg?: number,
  numPDEArg?: number,
  numPAEArg?: number,
  pdeFnArg?: NumolOptions['pdeFn'],
  bcLeftArg?: NumolBCEntry | NumolBCEntry[],
  bcRightArg?: NumolBCEntry | NumolBCEntry[],
  icFnArg?: NumolOptions['icFn']
): NumolResult {
  let opts: NumolOptions;
  if (Array.isArray(arg0)) {
    opts = {
      xEndpts: arg0 as readonly [number, number],
      xPts: xPtsArg as number,
      tEndpts: tEndptsArg as readonly [number, number],
      tPts: tPtsArg as number,
      numPDE: numPDEArg,
      numPAE: numPAEArg,
      pdeFn: pdeFnArg as NumolOptions['pdeFn'],
      bcLeft: bcLeftArg as NumolBCEntry | NumolBCEntry[],
      bcRight: bcRightArg as NumolBCEntry | NumolBCEntry[],
      icFn: icFnArg as NumolOptions['icFn'],
    };
  } else if (typeof arg0 === 'object' && arg0 !== null) {
    opts = arg0 as NumolOptions;
  } else {
    throw new TypeError('numol: expected NumolOptions object or positional arguments');
  }

  if (!Array.isArray(opts.xEndpts) || opts.xEndpts.length !== 2) {
    throw new TypeError('numol: xEndpts must be [x0, x1]');
  }
  if (!Array.isArray(opts.tEndpts) || opts.tEndpts.length !== 2) {
    throw new TypeError('numol: tEndpts must be [t0, t1]');
  }
  const x0 = assertFiniteNumber('numol', 'xEndpts[0]', opts.xEndpts[0]);
  const x1 = assertFiniteNumber('numol', 'xEndpts[1]', opts.xEndpts[1]);
  if (!(x1 > x0)) throw new RangeError('numol: require xEndpts[1] > xEndpts[0]');
  const t0 = assertFiniteNumber('numol', 'tEndpts[0]', opts.tEndpts[0]);
  const t1 = assertFiniteNumber('numol', 'tEndpts[1]', opts.tEndpts[1]);
  if (!(t1 > t0)) throw new RangeError('numol: require tEndpts[1] > tEndpts[0]');

  const nx = assertPositiveInt('numol', 'xPts', opts.xPts, 3);
  const nt = assertPositiveInt('numol', 'tPts', opts.tPts, 2);
  const numPDE =
    opts.numPDE !== undefined ? assertPositiveInt('numol', 'numPDE', opts.numPDE, 1) : 1;
  const numPAE =
    opts.numPAE !== undefined ? assertPositiveInt('numol', 'numPAE', opts.numPAE, 0) : 0;
  const totalComp = numPDE + numPAE;

  assertCallable('numol', 'pdeFn', opts.pdeFn);
  assertCallable('numol', 'icFn', opts.icFn);
  const bcL = normalizeBCList('numol', 'bcLeft', opts.bcLeft, numPDE);
  const bcR = normalizeBCList('numol', 'bcRight', opts.bcRight, numPDE);

  const dx = (x1 - x0) / (nx - 1);
  const x = Array.from({ length: nx }, (_, i) => (i === nx - 1 ? x1 : x0 + i * dx));
  const dtOut = (t1 - t0) / (nt - 1);
  const tOut = Array.from({ length: nt }, (_, k) => (k === nt - 1 ? t1 : t0 + k * dtOut));

  const nDofs = nx * totalComp;
  const U0 = new Array<number>(nDofs);
  for (let j = 0; j < nx; j++) {
    const raw = opts.icFn(x[j]);
    if (typeof raw === 'number') {
      for (let c = 0; c < totalComp; c++)
        U0[j * totalComp + c] = assertFiniteNumber('numol', 'icFn', raw);
    } else if (Array.isArray(raw)) {
      for (let c = 0; c < totalComp; c++) {
        U0[j * totalComp + c] = assertFiniteNumber('numol', `icFn[${c}]`, raw[c] ?? 0);
      }
    } else {
      throw new TypeError('numol: icFn must return a finite number or number[]');
    }
  }

  // Evaluate spatial derivatives ux, uxx at node j using 2nd-order finite differences
  // (one-sided 2nd-order differences at boundaries when needed)
  const evalResidual = (
    t: number,
    U: readonly number[],
    alpha: number,
    beta: readonly number[]
  ): number[] => {
    const R = new Array<number>(nDofs).fill(0);
    const uAt = (j: number, c: number) => U[j * totalComp + c];

    for (let j = 0; j < nx; j++) {
      const uVec = new Array<number>(totalComp);
      const uxVec = new Array<number>(totalComp);
      const uxxVec = new Array<number>(totalComp);

      for (let c = 0; c < totalComp; c++) {
        uVec[c] = uAt(j, c);
        if (j === 0) {
          // 2nd-order forward difference for ux and ghost-node/one-sided for uxx
          uxVec[c] = (-3 * uAt(0, c) + 4 * uAt(1, c) - uAt(2, c)) / (2 * dx);
          uxxVec[c] = (uAt(0, c) - 2 * uAt(1, c) + uAt(2, c)) / (dx * dx);
          if (c < numPDE && bcL[c].type === 'neumann') {
            const g = evalBCVal(bcL[c], t);
            uxVec[c] = g;
            uxxVec[c] = (2 * uAt(1, c) - 2 * uAt(0, c) - 2 * dx * g) / (dx * dx);
          } else if (c < numPDE && bcL[c].type === 'robin') {
            const a = bcL[c].alpha ?? 1;
            const b = bcL[c].beta ?? 1;
            const g = evalBCVal(bcL[c], t);
            if (Math.abs(b) > 1e-14) {
              const uxGhost = (g - a * uAt(0, c)) / b;
              uxVec[c] = uxGhost;
              uxxVec[c] = (2 * uAt(1, c) - 2 * uAt(0, c) - 2 * dx * uxGhost) / (dx * dx);
            }
          }
        } else if (j === nx - 1) {
          uxVec[c] = (3 * uAt(nx - 1, c) - 4 * uAt(nx - 2, c) + uAt(nx - 3, c)) / (2 * dx);
          uxxVec[c] = (uAt(nx - 3, c) - 2 * uAt(nx - 2, c) + uAt(nx - 1, c)) / (dx * dx);
          if (c < numPDE && bcR[c].type === 'neumann') {
            const g = evalBCVal(bcR[c], t);
            uxVec[c] = g;
            uxxVec[c] = (2 * uAt(nx - 2, c) - 2 * uAt(nx - 1, c) + 2 * dx * g) / (dx * dx);
          } else if (c < numPDE && bcR[c].type === 'robin') {
            const a = bcR[c].alpha ?? 1;
            const b = bcR[c].beta ?? 1;
            const g = evalBCVal(bcR[c], t);
            if (Math.abs(b) > 1e-14) {
              const uxGhost = (g - a * uAt(nx - 1, c)) / b;
              uxVec[c] = uxGhost;
              uxxVec[c] = (2 * uAt(nx - 2, c) - 2 * uAt(nx - 1, c) + 2 * dx * uxGhost) / (dx * dx);
            }
          }
        } else {
          uxVec[c] = (uAt(j + 1, c) - uAt(j - 1, c)) / (2 * dx);
          uxxVec[c] = (uAt(j - 1, c) - 2 * uAt(j, c) + uAt(j + 1, c)) / (dx * dx);
        }
      }

      const rawRhs = opts.pdeFn(x[j], t, uVec, uxVec, uxxVec);
      const rhs =
        typeof rawRhs === 'number'
          ? new Array<number>(totalComp).fill(rawRhs)
          : Array.from({ length: totalComp }, (_, c) => rawRhs[c] ?? 0);

      for (let c = 0; c < totalComp; c++) {
        const idx = j * totalComp + c;
        if (c < numPDE) {
          if (j === 0 && bcL[c].type === 'dirichlet') {
            R[idx] = uVec[c] - evalBCVal(bcL[c], t);
          } else if (j === nx - 1 && bcR[c].type === 'dirichlet') {
            R[idx] = uVec[c] - evalBCVal(bcR[c], t);
          } else {
            R[idx] = alpha * U[idx] + beta[idx] - rhs[c];
          }
        } else {
          // Algebraic constraint: 0 = rhs[c]
          R[idx] = rhs[c];
        }
      }
    }
    return R;
  };

  // Bandwidth is 2 * totalComp (covers j-2..j+2 for one-sided boundary stencils)
  const bw = Math.min(nDofs - 1, 2 * totalComp + totalComp - 1);
  const relTol = opts.tol ?? 1e-5;
  const absTol = relTol * 1e-2;

  const solveNewton = (t: number, Uguess: number[], alpha: number, beta: number[]) => {
    const U = Uguess.slice();
    const nColors = Math.min(nDofs, 2 * bw + 1);
    const J: number[][] = Array.from({ length: nDofs }, () => new Array<number>(nDofs).fill(0));

    for (let iter = 0; iter < 15; iter++) {
      const R0 = evalResidual(t, U, alpha, beta);
      for (let i = 0; i < nDofs; i++) {
        const jMin = Math.max(0, i - bw);
        const jMax = Math.min(nDofs - 1, i + bw);
        for (let j = jMin; j <= jMax; j++) J[i][j] = 0;
      }
      const Upert = U.slice();
      for (let color = 0; color < nColors; color++) {
        const cols: number[] = [];
        const epsList: number[] = [];
        for (let col = color; col < nDofs; col += nColors) {
          const eps = 1e-7 * Math.max(1, Math.abs(U[col]));
          Upert[col] = U[col] + eps;
          cols.push(col);
          epsList.push(eps);
        }
        const Rp = evalResidual(t, Upert, alpha, beta);
        for (let k = 0; k < cols.length; k++) {
          const col = cols[k];
          const invEps = 1 / epsList[k];
          Upert[col] = U[col];
          const r0 = Math.max(0, col - bw);
          const r1 = Math.min(nDofs - 1, col + bw);
          for (let row = r0; row <= r1; row++) {
            J[row][col] = (Rp[row] - R0[row]) * invEps;
          }
        }
      }
      const delta = solveBandedSystem(
        J,
        R0.map((v: number) => -v),
        bw
      );
      let maxErr = 0;
      for (let i = 0; i < nDofs; i++) {
        U[i] += delta[i];
        const sc = absTol + relTol * Math.abs(U[i]);
        maxErr = Math.max(maxErr, Math.abs(delta[i]) / sc);
      }
      if (maxErr < 0.05) return U;
    }
    return U;
  };

  // Integrate across each output interval using sub-stepped BDF2 (with BDF1 startup)
  const components: number[][][] = Array.from({ length: totalComp }, () => []);
  const record = (Uvec: readonly number[]) => {
    for (let c = 0; c < totalComp; c++) {
      components[c].push(Array.from({ length: nx }, (_, j) => Uvec[j * totalComp + c]));
    }
  };

  let Ucur = U0.slice();
  let Uprev: number[] | null = null;
  let hPrev = 0;
  record(Ucur);

  const subPerOut = Math.max(2, Math.min(16, Math.ceil(dtOut / Math.min(dtOut, 0.02))));
  for (let k = 1; k < nt; k++) {
    const tStart = tOut[k - 1];
    const h = (tOut[k] - tStart) / subPerOut;
    for (let s = 0; s < subPerOut; s++) {
      const tNext = tStart + (s + 1) * h;
      let alpha: number;
      let beta: number[];
      let Upred: number[];
      if (Uprev !== null && hPrev > 0) {
        const r = h / hPrev;
        const a0 = (1 + 2 * r) / (1 + r);
        const a1 = -(1 + r);
        const a2 = (r * r) / (1 + r);
        alpha = a0 / h;
        beta = Ucur.map((u, i) => (a1 * u + a2 * Uprev![i]) / h);
        Upred = Ucur.map((u, i) => u + r * (u - Uprev![i]));
      } else {
        alpha = 1 / h;
        beta = Ucur.map((u) => -u / h);
        Upred = Ucur.slice();
      }
      const Unext = solveNewton(tNext, Upred, alpha, beta);
      Uprev = Ucur;
      hPrev = h;
      Ucur = Unext;
    }
    record(Ucur);
  }

  return {
    x,
    t: tOut,
    u: components[0],
    components,
    numPDE,
    numPAE,
  };
}

/** Options accepted by Mathcad-compatible {@link pdesolve}. */
export interface PDESolveOptions {
  /** Spatial domain `[x0, x1]`. */
  xEndpts: readonly [number, number];
  /** Time domain `[t0, t1]`. */
  tEndpts: readonly [number, number];
  /** Number of spatial grid points (default `41`). */
  xPts?: number;
  /** Number of output time points (default `21`). */
  tPts?: number;
  /** Time order: `1` for parabolic `u_t = F(...)` (default), `2` for hyperbolic wave `u_tt = F(...)`. */
  order?: 1 | 2;
  /** Number of PDE unknowns (default `1`). */
  numPDE?: number;
  /** Number of algebraic PAE constraints (default `0`). */
  numPAE?: number;
  /** PDE RHS callback `(x, t, u, ux, uxx) => rhs` (for `order === 2`, returns `u_tt`). */
  pde: (x: number, t: number, u: number[], ux: number[], uxx: number[]) => number | number[];
  /** Left endpoint boundary condition(s). */
  bcLeft: NumolBCEntry | NumolBCEntry[];
  /** Right endpoint boundary condition(s). */
  bcRight: NumolBCEntry | NumolBCEntry[];
  /** Initial condition `u(x, t0)`. */
  u0: (x: number) => number | number[];
  /** Initial velocity `∂u/∂t(x, t0)` (used when `order === 2`, default `0`). */
  ut0?: (x: number) => number | number[];
  /** Tolerance (default `1e-5`). */
  tol?: number;
}

/** Bilinear / finite-difference evaluation of a gridded 1-D PDE solution `(x, t) -> u, ux`. */
function evalGridSolution(
  x: readonly number[],
  t: readonly number[],
  grid: readonly (readonly number[])[],
  xq: number,
  tq: number
): { u: number; ux: number } {
  if (!Number.isFinite(xq) || !Number.isFinite(tq)) {
    return { u: NaN, ux: NaN };
  }
  const nx = x.length;
  const nt = t.length;
  if (xq < x[0] - 1e-12 || xq > x[nx - 1] + 1e-12 || tq < t[0] - 1e-12 || tq > t[nt - 1] + 1e-12) {
    return { u: NaN, ux: NaN };
  }
  const xc = Math.max(x[0], Math.min(x[nx - 1], xq));
  const tc = Math.max(t[0], Math.min(t[nt - 1], tq));

  let ix = 0;
  let hiX = nx - 1;
  while (hiX - ix > 1) {
    const mid = (ix + hiX) >> 1;
    if (x[mid] <= xc) ix = mid;
    else hiX = mid;
  }
  let it = 0;
  let hiT = nt - 1;
  while (hiT - it > 1) {
    const mid = (it + hiT) >> 1;
    if (t[mid] <= tc) it = mid;
    else hiT = mid;
  }

  const wx = (xc - x[ix]) / (x[ix + 1] - x[ix]);
  const wt = (tc - t[it]) / (t[it + 1] - t[it]);

  const u00 = grid[it][ix];
  const u10 = grid[it][ix + 1];
  const u01 = grid[it + 1][ix];
  const u11 = grid[it + 1][ix + 1];
  const u0 = u00 + wx * (u10 - u00);
  const u1 = u01 + wx * (u11 - u01);
  const u = u0 + wt * (u1 - u0);

  const h = x[ix + 1] - x[ix];
  const ux0 = (u10 - u00) / h;
  const ux1 = (u11 - u01) / h;
  const ux = ux0 + wt * (ux1 - ux0);

  return { u, ux };
}

/**
 * High-level Mathcad-compatible 1-D PDE/PDAE solver (`pdesolve`) supporting
 * parabolic (`order: 1`), hyperbolic wave (`order: 2`), coupled systems,
 * algebraic constraints, and Dirichlet/Neumann/Robin boundary conditions.
 *
 * Returns a {@link PDESolveResult} with gridded values plus callable evaluators
 * `evaluate(x, t)`, `ux(x, t)`, and per-component `functions`.
 */
export function pdesolve(options: PDESolveOptions): PDESolveResult {
  assertObject('pdesolve', 'options', options);
  const order = options.order ?? 1;
  if (order !== 1 && order !== 2) {
    throw new RangeError(
      `pdesolve: order must be 1 (parabolic) or 2 (hyperbolic), got ${String(order)}`
    );
  }
  const xPts = options.xPts ?? 41;
  const tPts = options.tPts ?? 21;
  const numPDE = options.numPDE ?? 1;
  const numPAE = options.numPAE ?? 0;

  let res: NumolResult;
  if (order === 1) {
    res = numol({
      xEndpts: options.xEndpts,
      xPts,
      tEndpts: options.tEndpts,
      tPts,
      numPDE,
      numPAE,
      pdeFn: options.pde,
      bcLeft: options.bcLeft,
      bcRight: options.bcRight,
      icFn: options.u0,
      tol: options.tol,
    });
  } else {
    // Convert 2nd-order hyperbolic system u_tt = F(x, t, u, ux, uxx) into first-order
    // system [u, v] with u_t = v, v_t = F(x, t, u, ux, uxx)!
    const bcLBase = normalizeBCList('pdesolve', 'bcLeft', options.bcLeft, numPDE);
    const bcRBase = normalizeBCList('pdesolve', 'bcRight', options.bcRight, numPDE);
    // Velocity boundary conditions: time derivative of Dirichlet BC (0 for constant) or homogeneous Neumann
    const makeVelBC = (bc: NumolBCEntry): NumolBCEntry => {
      if (bc.type === 'dirichlet') {
        if (typeof bc.value === 'function') {
          const fn = bc.value;
          return {
            type: 'dirichlet',
            value: (t: number) => (fn(t + 1e-6) - fn(t - 1e-6)) / 2e-6,
          };
        }
        return { type: 'dirichlet', value: 0 };
      }
      return { type: 'neumann', value: 0 };
    };
    const bcL2 = [...bcLBase, ...bcLBase.map(makeVelBC)];
    const bcR2 = [...bcRBase, ...bcRBase.map(makeVelBC)];
    const ut0Fn = options.ut0 ?? (() => new Array<number>(numPDE).fill(0));

    const expanded = numol({
      xEndpts: options.xEndpts,
      xPts,
      tEndpts: options.tEndpts,
      tPts,
      numPDE: 2 * numPDE,
      numPAE,
      pdeFn: (x, t, U, Ux, Uxx) => {
        const uPart = [...U.slice(0, numPDE), ...U.slice(2 * numPDE)];
        const uxPart = [...Ux.slice(0, numPDE), ...Ux.slice(2 * numPDE)];
        const uxxPart = [...Uxx.slice(0, numPDE), ...Uxx.slice(2 * numPDE)];
        const raw = options.pde(x, t, uPart, uxPart, uxxPart);
        const accel =
          typeof raw === 'number'
            ? [raw]
            : Array.from({ length: numPDE + numPAE }, (_, i) => raw[i] ?? 0);
        const out = new Array<number>(2 * numPDE + numPAE);
        for (let i = 0; i < numPDE; i++) {
          out[i] = U[numPDE + i]; // u_t = v
          out[numPDE + i] = accel[i]; // v_t = u_tt
        }
        for (let i = 0; i < numPAE; i++) {
          out[2 * numPDE + i] = accel[numPDE + i];
        }
        return out;
      },
      bcLeft: bcL2,
      bcRight: bcR2,
      icFn: (x) => {
        const uInitRaw = options.u0(x);
        const vInitRaw = ut0Fn(x);
        const uInit =
          typeof uInitRaw === 'number'
            ? new Array<number>(numPDE + numPAE).fill(uInitRaw)
            : uInitRaw;
        const vInit =
          typeof vInitRaw === 'number' ? new Array<number>(numPDE).fill(vInitRaw) : vInitRaw;
        return [
          ...uInit.slice(0, numPDE),
          ...vInit.slice(0, numPDE),
          ...uInit.slice(numPDE, numPDE + numPAE),
        ];
      },
      tol: options.tol,
    });
    const keptComponents = [
      ...expanded.components.slice(0, numPDE),
      ...expanded.components.slice(2 * numPDE),
    ];
    res = {
      x: expanded.x,
      t: expanded.t,
      u: keptComponents[0],
      components: keptComponents,
      numPDE,
      numPAE,
    };
  }

  const functions = res.components.map(
    (grid) => (xq: number, tq: number) => evalGridSolution(res.x, res.t, grid, xq, tq).u
  );

  return {
    x: res.x,
    t: res.t,
    u: res.u,
    components: res.components,
    evaluate: (xq: number, tq: number, comp = 0) => {
      const grid = res.components[comp];
      if (!grid) throw new RangeError(`pdesolve.evaluate: component ${comp} out of range`);
      return evalGridSolution(res.x, res.t, grid, xq, tq).u;
    },
    ux: (xq: number, tq: number, comp = 0) => {
      const grid = res.components[comp];
      if (!grid) throw new RangeError(`pdesolve.ux: component ${comp} out of range`);
      return evalGridSolution(res.x, res.t, grid, xq, tq).ux;
    },
    functions,
  };
}
