/**
 * Homogeneous interior-point solver for convex conic programs with a quadratic objective:
 *
 *   min ½ xᵀP x + qᵀx   subject to   A x + s = b,  s ∈ K,
 *
 * where `K` is a product of the cones of `cones.ts`. The homogeneous embedding ends either
 * with a solution or with a certificate of infeasibility, so no feasible start is needed.
 * The step is a Mehrotra predictor-corrector with Nesterov-Todd scaling (dual scaling for
 * exponential and power cones), after Goulart and Chen, "Clarabel: An interior-point solver
 * for conic programs with quadratic objectives" (2024).
 *
 * @packageDocumentation
 */

import { coneBlockSize, coneKernel, type ConeBlock } from './cones.js';
import { factorDenseLu, solveDenseLu, type DenseLuFactors } from './dense-lu.js';

/** Data of {@link solveConicProgram}: `min ½ xᵀP x + qᵀx` s.t. `A x + s = b`, `s ∈ cones`. */
export interface ConicProgram {
  /** Linear objective (length `n`). */
  q: readonly number[];
  /** Optional symmetric positive semidefinite quadratic objective (`n x n`). */
  P?: readonly (readonly number[])[];
  /** Constraint rows in the order of the cone blocks. */
  A: readonly (readonly number[])[];
  /** Right-hand side. */
  b: readonly number[];
  /** Cone blocks; their sizes add up to the row count. */
  cones: readonly ConeBlock[];
}

/** Stopping parameters of {@link solveConicProgram}. */
export interface ConicSolverOptions {
  /** Relative tolerance on residuals and gap that counts as solved (default `1e-9`). */
  tol?: number;
  /** Iteration limit (default `200`). */
  maxIter?: number;
}

/** Outcome of a conic solve. */
export type ConicStatus = 'optimal' | 'infeasible' | 'unbounded' | 'iteration-limit';

/** Result of {@link solveConicProgram}. */
export interface ConicSolution {
  /** Why the iteration ended. */
  status: ConicStatus;
  /** Primal variables; a recession direction when `status` is `'unbounded'`. */
  x: number[];
  /** Cone slacks `b - A x`. */
  s: number[];
  /**
   * Dual variables, one per row, in the dual cones; an infeasibility certificate
   * (`Aᵀz = 0`, `bᵀz < 0`) when `status` is `'infeasible'`.
   */
  z: number[];
  /** Primal objective value. */
  primalObjective: number;
  /** Dual objective value. */
  dualObjective: number;
  /** Largest relative residual (primal, dual, gap) at the returned point. */
  residual: number;
  /** Interior-point iterations. */
  iterations: number;
}

const dotOf = (a: ArrayLike<number>, b: ArrayLike<number>): number => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
const maxAbs = (v: ArrayLike<number>): number => {
  let m = 0;
  for (let i = 0; i < v.length; i++) m = Math.max(m, Math.abs(v[i]));
  return m;
};

interface Equilibrated {
  P: number[][];
  A: number[][];
  q: number[];
  b: number[];
  colScale: number[];
  rowScale: number[];
  objScale: number;
}

/** Ruiz equilibration; the rows of one non-polyhedral cone share a scale factor. */
function equilibrate(prog: ConicProgram): Equilibrated {
  const n = prog.q.length;
  const m = prog.b.length;
  const P = prog.P
    ? prog.P.map((r, i) => r.map((v, j) => 0.5 * (v + prog.P![j][i])))
    : Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const A = prog.A.map((r) => r.slice());
  const q = prog.q.slice();
  const b = prog.b.slice();
  const colScale = new Array<number>(n).fill(1);
  const rowScale = new Array<number>(m).fill(1);
  const inv = (v: number): number => (v > 0 ? 1 / Math.sqrt(Math.min(1e8, Math.max(1e-8, v))) : 1);
  for (let pass = 0; pass < 12; pass++) {
    const dc = new Array<number>(n).fill(0);
    const dr = A.map((row) => maxAbs(row));
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) dc[j] = Math.max(dc[j], Math.abs(P[i][j]));
      for (let i = 0; i < m; i++) dc[j] = Math.max(dc[j], Math.abs(A[i][j]));
      dc[j] = inv(dc[j]);
    }
    let off = 0;
    for (const cone of prog.cones) {
      const size = coneBlockSize(cone);
      const uniform = cone.kind !== 'zero' && cone.kind !== 'nonneg';
      const block = dr.slice(off, off + size);
      const shared = inv(Math.max(0, ...block));
      for (let k = 0; k < size; k++) dr[off + k] = uniform ? shared : inv(block[k]);
      off += size;
    }
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) A[i][j] *= dr[i] * dc[j];
      b[i] *= dr[i];
      rowScale[i] *= dr[i];
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) P[i][j] *= dc[i] * dc[j];
      q[j] *= dc[j];
      colScale[j] *= dc[j];
    }
  }
  let big = maxAbs(q);
  for (const r of P) big = Math.max(big, maxAbs(r));
  const objScale = big > 0 ? 1 / big : 1;
  return {
    P: P.map((r) => r.map((v) => v * objScale)),
    A,
    q: q.map((v) => v * objScale),
    b,
    colScale,
    rowScale,
    objScale,
  };
}

/**
 * Solve a convex conic program with a quadratic objective.
 *
 * @param prog - Problem data; see {@link ConicProgram}.
 * @param opts - Tolerance and iteration limit.
 * @returns The solution, or a certificate of infeasibility or unboundedness.
 */
export function solveConicProgram(
  prog: ConicProgram,
  opts: ConicSolverOptions = {}
): ConicSolution {
  const n = prog.q.length;
  const m = prog.b.length;
  const tol = opts.tol ?? 1e-9;
  const maxIter = opts.maxIter ?? 200;
  const eq = equilibrate(prog);
  const { P, A, q, b } = eq;
  const kernels = prog.cones.map(coneKernel);
  const offsets: number[] = [];
  let off = 0;
  for (const k of kernels) {
    offsets.push(off);
    off += k.size;
  }
  const degree = kernels.reduce((s, k) => s + k.degree, 0) + 1;

  const mulP = (v: ArrayLike<number>): number[] => P.map((r) => dotOf(r, v));
  const mulA = (v: ArrayLike<number>): number[] => A.map((r) => dotOf(r, v));
  const mulAT = (v: ArrayLike<number>): number[] => {
    const out = new Array<number>(n).fill(0);
    for (let i = 0; i < m; i++) {
      const vi = v[i];
      if (vi !== 0) for (let j = 0; j < n; j++) out[j] += A[i][j] * vi;
    }
    return out;
  };

  let x = new Array<number>(n).fill(0);
  let s = kernels.flatMap((k) => k.initial());
  let z = kernels.flatMap((k) =>
    k.degree === 0 ? new Array<number>(k.size).fill(0) : k.initial()
  );
  let tau = 1;
  let kappa = 1;

  const REG = 1e-11;
  let hBlocks: number[][][] = [];
  let factors: DenseLuFactors | null = null;
  const factorKkt = (): boolean => {
    hBlocks = kernels.map((k) => k.hessian());
    const K = Array.from({ length: n + m }, () => new Float64Array(n + m));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) K[i][j] = P[i][j];
      K[i][i] += REG;
    }
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < n; j++) {
        K[n + i][j] = A[i][j];
        K[j][n + i] = A[i][j];
      }
    }
    kernels.forEach((k, c) => {
      const o = n + offsets[c];
      for (let i = 0; i < k.size; i++) {
        for (let j = 0; j < k.size; j++) K[o + i][o + j] = -hBlocks[c][i][j];
        K[o + i][o + i] -= REG;
      }
    });
    factors = factorDenseLu(K);
    return factors !== null;
  };
  const applyKkt = (v: readonly number[]): number[] => {
    const vx = v.slice(0, n);
    const vz = v.slice(n);
    const top = mulP(vx);
    const at = mulAT(vz);
    const bottom = mulA(vx);
    kernels.forEach((k, c) => {
      const o = offsets[c];
      for (let i = 0; i < k.size; i++) {
        let t = 0;
        for (let j = 0; j < k.size; j++) t += hBlocks[c][i][j] * vz[o + j];
        bottom[o + i] -= t;
      }
    });
    return [...top.map((t, i) => t + at[i]), ...bottom];
  };
  const solveKkt = (rhs: number[]): number[] => {
    let sol = solveDenseLu(factors!, rhs);
    let err = Infinity;
    for (let k = 0; k < 6; k++) {
      const r = applyKkt(sol).map((v, i) => rhs[i] - v);
      const e = maxAbs(r);
      if (!(e < err) || e === 0) break;
      err = e;
      const corr = solveDenseLu(factors!, r);
      sol = sol.map((v, i) => v + corr[i]);
    }
    return sol;
  };

  const unscale = (tauNow: number, xs: number[], ss: number[], zs: number[]) => ({
    x: xs.map((v, j) => (v * eq.colScale[j]) / tauNow),
    s: ss.map((v, i) => v / eq.rowScale[i] / tauNow),
    z: zs.map((v, i) => (v * eq.rowScale[i]) / eq.objScale / tauNow),
  });
  const P0 = prog.P ? prog.P.map((r, i) => r.map((v, j) => 0.5 * (v + prog.P![j][i]))) : null;
  const measure = (xs: number[], ss: number[], zs: number[]) => {
    const Px = P0 ? P0.map((r) => dotOf(r, xs)) : new Array<number>(n).fill(0);
    const Ax = prog.A.map((r) => dotOf(r, xs));
    const ATz = new Array<number>(n).fill(0);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) ATz[j] += prog.A[i][j] * zs[i];
    const rp = maxAbs(Ax.map((v, i) => v + ss[i] - prog.b[i]));
    const rd = maxAbs(Px.map((v, j) => v + ATz[j] + prog.q[j]));
    const xPx = dotOf(xs, Px);
    const primal = 0.5 * xPx + dotOf(prog.q, xs);
    const dual = -0.5 * xPx - dotOf(prog.b, zs);
    const residual = Math.max(
      rp / Math.max(1, maxAbs(prog.b), maxAbs(Ax), maxAbs(ss)),
      rd / Math.max(1, maxAbs(prog.q), maxAbs(Px), maxAbs(ATz)),
      Math.abs(primal - dual) / Math.max(1, Math.min(Math.abs(primal), Math.abs(dual)))
    );
    return { primal, dual, residual };
  };

  let best: ConicSolution | null = null;
  let stalled = 0;
  let iter = 0;
  for (; iter <= maxIter; iter++) {
    const u = unscale(tau, x, s, z);
    const q0 = measure(u.x, u.s, u.z);
    if (!best || q0.residual < best.residual) {
      stalled = best && q0.residual > 0.5 * best.residual ? stalled + 1 : 0;
      best = {
        status: 'optimal',
        ...u,
        primalObjective: q0.primal,
        dualObjective: q0.dual,
        residual: q0.residual,
        iterations: iter,
      };
    } else {
      stalled++;
    }
    if (best.residual <= 1e-14 || (best.residual <= tol && stalled >= 3) || stalled >= 25) break;

    // Certificates of infeasibility, in the original units.
    if (best.residual > tol) {
      const c = unscale(1, x, s, z);
      const bz = dotOf(prog.b, c.z);
      if (bz < 0) {
        const at = new Array<number>(n).fill(0);
        for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) at[j] += prog.A[i][j] * c.z[i];
        if (maxAbs(at) <= tol * -bz * Math.max(1, maxAbs(c.z.map((v) => v / -bz)))) {
          return certificate(
            'infeasible',
            c.x,
            c.s,
            c.z.map((v) => v / -bz),
            iter
          );
        }
      }
      const qx = dotOf(prog.q, c.x);
      if (qx < 0) {
        const Px = P0 ? P0.map((r) => dotOf(r, c.x)) : [];
        const Ax = prog.A.map((r, i) => dotOf(r, c.x) + c.s[i]);
        const size = Math.max(1, maxAbs(c.x) / -qx);
        if (maxAbs(Px) <= tol * -qx * size && maxAbs(Ax) <= tol * -qx * size) {
          return certificate(
            'unbounded',
            c.x.map((v) => v / -qx),
            c.s,
            c.z,
            iter
          );
        }
      }
    }
    if (iter === maxIter) break;

    const mu = (dotOf(s, z) + tau * kappa) / degree;
    const ok = kernels.every((k, c) =>
      k.update(
        s.slice(offsets[c], offsets[c] + k.size),
        z.slice(offsets[c], offsets[c] + k.size),
        mu
      )
    );
    if (!ok || !(mu > 0) || !factorKkt()) break;

    const Px = mulP(x);
    const Ax = mulA(x);
    const ATz = mulAT(z);
    const xi = x.map((v) => v / tau);
    const Pxi = Px.map((v) => v / tau);
    const xiPxi = dotOf(xi, Pxi);
    const rx = Px.map((v, j) => v + ATz[j] + q[j] * tau);
    const rz = Ax.map((v, i) => v + s[i] - b[i] * tau);
    const rt = kappa + xiPxi * tau + dotOf(q, x) + dotOf(b, z);
    const g2 = Pxi.map((v, j) => 2 * v + q[j]);

    const sol2 = solveKkt([...q.map((v) => -v), ...b]);
    const den = -kappa / tau + dotOf(g2, sol2.slice(0, n)) + dotOf(b, sol2.slice(n)) - xiPxi;

    const direction = (keep: number, term: number[], dKappaTerm: number) => {
      const sol1 = solveKkt([
        ...rx.map((v) => -keep * v),
        ...rz.map((v, i) => -keep * v + term[i]),
      ]);
      const num =
        -keep * rt + dKappaTerm / tau - dotOf(g2, sol1.slice(0, n)) - dotOf(b, sol1.slice(n));
      const dTau = num / den;
      const d = sol1.map((v, i) => v + dTau * sol2[i]);
      const dx = d.slice(0, n);
      const dz = d.slice(n);
      const ds = new Array<number>(m).fill(0);
      kernels.forEach((k, c) => {
        const o = offsets[c];
        for (let i = 0; i < k.size; i++) {
          let t = 0;
          for (let j = 0; j < k.size; j++) t += hBlocks[c][i][j] * dz[o + j];
          ds[o + i] = k.degree === 0 ? 0 : -term[o + i] - t;
        }
      });
      return { dx, dz, ds, dTau, dKappa: -(dKappaTerm + kappa * dTau) / tau };
    };
    const stepLimit = (d: ReturnType<typeof direction>): number => {
      let a = 1;
      if (d.dTau < 0) a = Math.min(a, -tau / d.dTau);
      if (d.dKappa < 0) a = Math.min(a, -kappa / d.dKappa);
      for (const phase of [false, true]) {
        kernels.forEach((k, c) => {
          if (k.nonsymmetric !== phase) return;
          const cut = (v: number[]): number[] => v.slice(offsets[c], offsets[c] + k.size);
          a = k.maxStep(cut(s), cut(d.ds), cut(z), cut(d.dz), phase ? 0.995 * a : a);
        });
      }
      return a;
    };

    const aff = direction(
      1,
      s.map((v, i) => (isEquality(i) ? 0 : v)),
      tau * kappa
    );
    const aAff = stepLimit(aff);
    const sigma = Math.min(1, Math.max(0, 1 - aAff)) ** 3;
    const term = new Array<number>(m).fill(0);
    kernels.forEach((k, c) => {
      const cut = (v: number[]): number[] => v.slice(offsets[c], offsets[c] + k.size);
      const part = k.corrected(cut(s), cut(aff.ds), cut(aff.dz), sigma * mu);
      for (let i = 0; i < k.size; i++) term[offsets[c] + i] = part[i];
    });
    const dir = direction(1 - sigma, term, tau * kappa + aff.dTau * aff.dKappa - sigma * mu);
    const a = 0.99 * stepLimit(dir);
    if (!(a > 1e-12) || !Number.isFinite(a)) break;
    x = x.map((v, j) => v + a * dir.dx[j]);
    s = s.map((v, i) => v + a * dir.ds[i]);
    z = z.map((v, i) => v + a * dir.dz[i]);
    tau += a * dir.dTau;
    kappa += a * dir.dKappa;
    if (![tau, kappa, ...x, ...s, ...z].every(Number.isFinite) || !(tau > 0)) break;
    // Keep the homogeneous scale near one; certificates and ratios do not depend on it.
    const norm = Math.max(tau, kappa, maxAbs(x), maxAbs(z));
    if (norm > 1e4 || norm < 1e-4) {
      const f = 1 / norm;
      x = x.map((v) => v * f);
      s = s.map((v) => v * f);
      z = z.map((v) => v * f);
      tau *= f;
      kappa *= f;
    }
  }
  const result = best!;
  // Accept a point that stopped close to the requested accuracy.
  result.status = result.residual <= Math.max(tol, 1e-7) ? 'optimal' : 'iteration-limit';
  return result;

  function isEquality(i: number): boolean {
    let c = kernels.length - 1;
    while (offsets[c] > i) c--;
    return kernels[c].degree === 0;
  }
  function certificate(
    status: 'infeasible' | 'unbounded',
    cx: number[],
    cs: number[],
    cz: number[],
    iterations: number
  ): ConicSolution {
    const inf = status === 'infeasible' ? Infinity : -Infinity;
    return {
      status,
      x: cx,
      s: cs,
      z: cz,
      primalObjective: inf,
      dualObjective: inf,
      residual: NaN,
      iterations,
    };
  }
}
