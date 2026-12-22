/**
 * 2-D elliptic / Poisson PDE relaxation and multigrid solvers,
 * matching Mathcad `relax` (SOR with Chebyshev acceleration) and
 * `multigrid` (Full Multigrid V-cycle Poisson solver).
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import { assertOptFiniteScalar, assertKnownOptions } from './validation.js';

function assertSquareGrid(fnName: string, M: unknown, label: string): number[][] {
  if (!Array.isArray(M) || M.length < 3 || !Array.isArray(M[0])) {
    throw new TypeError(`${fnName}: ${label} must be an N x N matrix with N >= 3`);
  }
  const n = M.length;
  const out: number[][] = new Array<number[]>(n);
  for (let i = 0; i < n; i++) {
    const row = M[i];
    if (!Array.isArray(row) || row.length !== n) {
      throw notSquareError(`${fnName}: ${label} must be a square ${n} x ${n} matrix`);
    }
    const copy = new Array<number>(n);
    for (let j = 0; j < n; j++) {
      const v: unknown = row[j];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        throw new TypeError(`${fnName}: ${label}[${i}][${j}] must be a finite number`);
      }
      copy[j] = v;
    }
    out[i] = copy;
  }
  return out;
}

/** Options for {@link relax}. */
export interface RelaxOptions {
  /** Convergence tolerance on relative L1 residual (default `1e-10`). */
  tol?: number;
  /** Maximum SOR sweeps (default `10000`). */
  maxIter?: number;
  /** Spectral radius of Jacobi iteration in `(0, 1)` (used by the 2-argument Poisson overload). */
  rjac?: number;
}

const RELAX_ALLOWED = new Set(['tol', 'maxIter', 'rjac']);

/**
 * Solve a 2-D linear elliptic boundary-value problem on an `N x N` grid via
 * Successive Over-Relaxation (SOR) with red-black ordering and Chebyshev acceleration,
 * matching Mathcad `relax(a, b, c, d, e, f, u, rjac)` (Numerical Recipes §19.5):
 *
 *   a[j][k] u[j+1][k] + b[j][k] u[j-1][k] + c[j][k] u[j][k+1] + d[j][k] u[j][k-1] + e[j][k] u[j][k] = f[j][k]
 *
 * Also supports the 2-argument Poisson shorthand `relax(f, u, opts?)` where
 * `a = b = c = d = 1`, `e = -4`, and `rjac = cos(pi / (N - 1))`.
 * Boundary entries of `u` (first/last row and column) are held fixed as Dirichlet boundary conditions.
 *
 * @param a - Stencil coefficient for `u[j+1][k]`, or source matrix `f` in the 2-arg Poisson form.
 * @param b - Stencil coefficient for `u[j-1][k]`, or initial/boundary grid `u` in the 2-arg form.
 * @param c - Stencil coefficient for `u[j][k+1]` (or options in the 2-arg form).
 * @param d - Stencil coefficient for `u[j][k-1]`.
 * @param e - Stencil diagonal coefficient for `u[j][k]`.
 * @param f - Source term matrix `f[j][k]`.
 * @param u - Initial interior guess with Dirichlet boundary conditions on the outer ring.
 * @param rjac - Spectral radius of the Jacobi iteration (`0 < rjac < 1`).
 * @param opts - Optional tolerance and `maxIter`.
 * @returns Converged `N x N` solution grid.
 */
export function relax(
  f: readonly (readonly number[])[],
  u: readonly (readonly number[])[],
  opts?: RelaxOptions
): number[][];
export function relax(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
  c: readonly (readonly number[])[],
  d: readonly (readonly number[])[],
  e: readonly (readonly number[])[],
  f: readonly (readonly number[])[],
  u: readonly (readonly number[])[],
  rjac: number,
  opts?: RelaxOptions
): number[][];
export function relax(
  a: readonly (readonly number[])[],
  b: readonly (readonly number[])[],
  c?: readonly (readonly number[])[] | RelaxOptions,
  d?: readonly (readonly number[])[],
  e?: readonly (readonly number[])[],
  f?: readonly (readonly number[])[],
  u?: readonly (readonly number[])[],
  rjac?: number,
  opts?: RelaxOptions
): number[][] {
  let aMat: number[][];
  let bMat: number[][];
  let cMat: number[][];
  let dMat: number[][];
  let eMat: number[][];
  let fMat: number[][];
  let uMat: number[][];
  let rjacVal: number;
  let optsObj: RelaxOptions;

  if (d === undefined) {
    // 2-argument standard Poisson form: relax(f, u, opts?)
    fMat = assertSquareGrid('relax', a, 'f');
    uMat = assertSquareGrid('relax', b, 'u');
    optsObj = (c as RelaxOptions | undefined) ?? {};
    assertKnownOptions('relax', optsObj, RELAX_ALLOWED);
    const n = fMat.length;
    if (uMat.length !== n) throw new RangeError('relax: f and u must have the same dimensions');
    const ones = (): number[][] => Array.from({ length: n }, () => new Array<number>(n).fill(1));
    aMat = ones();
    bMat = ones();
    cMat = ones();
    dMat = ones();
    eMat = Array.from({ length: n }, () => new Array<number>(n).fill(-4));
    rjacVal = optsObj.rjac ?? Math.cos(Math.PI / (n - 1));
  } else {
    aMat = assertSquareGrid('relax', a, 'a');
    bMat = assertSquareGrid('relax', b, 'b');
    cMat = assertSquareGrid('relax', c, 'c');
    dMat = assertSquareGrid('relax', d, 'd');
    eMat = assertSquareGrid('relax', e, 'e');
    fMat = assertSquareGrid('relax', f, 'f');
    uMat = assertSquareGrid('relax', u, 'u');
    rjacVal = assertOptFiniteScalar('relax', rjac, 'rjac');
    optsObj = opts ?? {};
    assertKnownOptions('relax', optsObj, RELAX_ALLOWED);
    const n = aMat.length;
    for (const [label, mat] of [
      ['b', bMat],
      ['c', cMat],
      ['d', dMat],
      ['e', eMat],
      ['f', fMat],
      ['u', uMat],
    ] as const) {
      if (mat.length !== n)
        throw new RangeError(`relax: ${label} must match dimension ${n} x ${n}`);
    }
  }

  if (!(rjacVal > 0 && rjacVal < 1)) {
    throw new RangeError('relax: rjac must satisfy 0 < rjac < 1');
  }
  const n = uMat.length;
  const tol = optsObj.tol ?? 1e-10;
  const maxIter = optsObj.maxIter ?? 10000;

  let anormf = 0;
  for (let j = 1; j < n - 1; j++) {
    for (let k = 1; k < n - 1; k++) {
      anormf += Math.abs(fMat[j][k]);
    }
  }

  let omega = 1.0;
  const rjac2 = rjacVal * rjacVal;

  for (let iter = 0; iter < maxIter; iter++) {
    let anorm = 0;
    let jsw = 1;
    for (let ipass = 0; ipass < 2; ipass++) {
      let lsw = jsw;
      for (let j = 1; j < n - 1; j++) {
        for (let k = lsw; k < n - 1; k += 2) {
          const resid =
            aMat[j][k] * uMat[j + 1][k] +
            bMat[j][k] * uMat[j - 1][k] +
            cMat[j][k] * uMat[j][k + 1] +
            dMat[j][k] * uMat[j][k - 1] +
            eMat[j][k] * uMat[j][k] -
            fMat[j][k];
          anorm += Math.abs(resid);
          uMat[j][k] -= (omega * resid) / eMat[j][k];
        }
        lsw = 3 - lsw;
      }
      jsw = 3 - jsw;
      omega =
        iter === 0 && ipass === 0 ? 1.0 / (1.0 - 0.5 * rjac2) : 1.0 / (1.0 - 0.25 * rjac2 * omega);
    }

    const scale = anormf > 0 ? anormf : 1;
    if (anorm < tol * scale) break;
  }

  return uMat;
}

// =============================================================================
// Full Multigrid (FMG) V-cycle Poisson solver (Mathcad `multigrid(M, ncycle)`)
// =============================================================================

function makeZeroGrid(n: number): number[][] {
  return Array.from({ length: n }, () => new Array<number>(n).fill(0));
}

/** Red-black Gauss-Seidel smoother for discrete Poisson `(u[i+1,j]+u[i-1,j]+u[i,j+1]+u[i,j-1]-4 u[i,j]) / h^2 = rhs[i,j]`. */
function rbSmooth(u: number[][], rhs: number[][]): void {
  const n = u.length;
  const h = 1 / (n - 1);
  const h2 = h * h;
  let jsw = 1;
  for (let ipass = 0; ipass < 2; ipass++) {
    let isw = jsw;
    for (let j = 1; j < n - 1; j++) {
      for (let i = isw; i < n - 1; i += 2) {
        u[i][j] = 0.25 * (u[i + 1][j] + u[i - 1][j] + u[i][j + 1] + u[i][j - 1] - h2 * rhs[i][j]);
      }
      isw = 3 - isw;
    }
    jsw = 3 - jsw;
  }
}

/** Compute Poisson residual `res = rhs - L u` (zero on boundary). */
function poissonResidual(u: number[][], rhs: number[][]): number[][] {
  const n = u.length;
  const h = 1 / (n - 1);
  const h2i = 1 / (h * h);
  const res = makeZeroGrid(n);
  for (let i = 1; i < n - 1; i++) {
    for (let j = 1; j < n - 1; j++) {
      res[i][j] =
        rhs[i][j] - h2i * (u[i + 1][j] + u[i - 1][j] + u[i][j + 1] + u[i][j - 1] - 4 * u[i][j]);
    }
  }
  return res;
}

/** Full-weighting restriction from fine `(2*nc - 1)` grid to coarse `nc` grid. */
function restrictGrid(uf: number[][]): number[][] {
  const nc = ((uf.length - 1) >> 1) + 1;
  const uc = makeZeroGrid(nc);
  for (let ic = 1; ic < nc - 1; ic++) {
    const i = 2 * ic;
    for (let jc = 1; jc < nc - 1; jc++) {
      const j = 2 * jc;
      uc[ic][jc] =
        0.25 * uf[i][j] +
        0.125 * (uf[i + 1][j] + uf[i - 1][j] + uf[i][j + 1] + uf[i][j - 1]) +
        0.0625 * (uf[i + 1][j + 1] + uf[i + 1][j - 1] + uf[i - 1][j + 1] + uf[i - 1][j - 1]);
    }
  }
  return uc;
}

/** Bilinear prolongation from coarse `nc` grid to fine `(2*nc - 1)` grid. */
function prolongGrid(uc: number[][]): number[][] {
  const nc = uc.length;
  const nf = 2 * nc - 1;
  const uf = makeZeroGrid(nf);
  for (let ic = 0; ic < nc; ic++) {
    for (let jc = 0; jc < nc; jc++) {
      uf[2 * ic][2 * jc] = uc[ic][jc];
    }
  }
  for (let i = 0; i < nf; i += 2) {
    for (let j = 1; j < nf - 1; j += 2) {
      uf[i][j] = 0.5 * (uf[i][j - 1] + uf[i][j + 1]);
    }
  }
  for (let i = 1; i < nf - 1; i += 2) {
    for (let j = 0; j < nf; j++) {
      uf[i][j] = 0.5 * (uf[i - 1][j] + uf[i + 1][j]);
    }
  }
  return uf;
}

/** Exact solve on coarsest 3 x 3 grid (single interior node `u[1][1]`). */
function solveCoarsest(rhs: number[][]): number[][] {
  const u = makeZeroGrid(3);
  const h = 0.5;
  u[1][1] = (-h * h * rhs[1][1]) / 4;
  return u;
}

/** Recursive V-cycle correcting `u` in place for `L u = rhs`. */
function vCycle(u: number[][], rhs: number[][], nPre = 2, nPost = 2): void {
  const n = u.length;
  if (n === 3) {
    const exact = solveCoarsest(rhs);
    u[1][1] = exact[1][1];
    return;
  }
  for (let k = 0; k < nPre; k++) rbSmooth(u, rhs);
  const res = poissonResidual(u, rhs);
  const resC = restrictGrid(res);
  const errC = makeZeroGrid(resC.length);
  vCycle(errC, resC, nPre, nPost);
  const errF = prolongGrid(errC);
  for (let i = 1; i < n - 1; i++) {
    for (let j = 1; j < n - 1; j++) {
      u[i][j] += errF[i][j];
    }
  }
  for (let k = 0; k < nPost; k++) rbSmooth(u, rhs);
}

/**
 * Solve the 2-D Poisson equation `∇²u = M` on the unit square `[0, 1] x [0, 1]` with
 * homogeneous Dirichlet boundary conditions (`u = 0` on the boundary) using the Full
 * Multigrid (FMG) V-cycle algorithm, matching Mathcad `multigrid(M, ncycle)`
 * (Numerical Recipes §19.6).
 *
 * Requires `M` to be a square `(2^k + 1) x (2^k + 1)` matrix with `k >= 1` (e.g. 3, 5, 9, 17, 33, 65).
 *
 * @param M - Source matrix `M[i][j]` of size `(2^k + 1) x (2^k + 1)`.
 * @param ncycle - Number of V-cycles performed at each grid level (default `2`, positive integer).
 * @returns Solution matrix `u` of the same dimensions with zero boundary.
 */
export function multigrid(M: readonly (readonly number[])[], ncycle = 2): number[][] {
  const rhsTop = assertSquareGrid('multigrid', M, 'M');
  if (!Number.isInteger(ncycle) || ncycle < 1) {
    throw new RangeError('multigrid: ncycle must be a positive integer');
  }
  const n = rhsTop.length;
  const nm1 = n - 1;
  if (nm1 < 2 || (nm1 & (nm1 - 1)) !== 0) {
    throw new RangeError(`multigrid: grid size N must equal 2^k + 1 with k >= 1 (got ${n})`);
  }

  // Build hierarchy of restricted right-hand sides down to 3 x 3.
  const rhsLevels: number[][][] = [rhsTop];
  while (rhsLevels[rhsLevels.length - 1].length > 3) {
    rhsLevels.push(restrictGrid(rhsLevels[rhsLevels.length - 1]));
  }
  rhsLevels.reverse(); // coarsest (3x3) at index 0, finest at last index

  let u = solveCoarsest(rhsLevels[0]);
  for (let lvl = 1; lvl < rhsLevels.length; lvl++) {
    u = prolongGrid(u);
    const rhs = rhsLevels[lvl];
    for (let cyc = 0; cyc < ncycle; cyc++) {
      vCycle(u, rhs, 2, 2);
    }
  }
  // Additional V-cycles on finest level to guarantee tight discrete residual convergence.
  for (let cyc = 0; cyc < Math.max(ncycle, 4); cyc++) {
    vCycle(u, rhsTop, 2, 2);
  }

  return u;
}
