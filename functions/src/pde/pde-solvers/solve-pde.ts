/**
 * 2-D and 3-D finite-element PDE solvers: {@link solvepde} and {@link solveFEModel}.
 *
 * - **Stationary elliptic**: direct/Krylov solve of `Kc uc = Fc`, with damped
 *   Picard/Newton iteration for state-dependent coefficients or Stefan-Boltzmann
 *   `T^4` thermal radiation boundary conditions.
 * - **Parabolic transient** (`d != 0, m == 0`): 2nd-order L-stable TR-BDF2
 *   (Bank et al. 1985) time integration of `Dc uc'(t) + Kc uc(t) = Fc(t)` with
 *   exact time-dependent boundary lifting `u(t) = B uc(t) + ud(t)`.
 * - **Hyperbolic transient** (`m != 0`): unconditionally stable 2nd-order
 *   Newmark-β (`β = 1/4, γ = 1/2`, average acceleration) integration of
 *   `Mc uc''(t) + Dc uc'(t) + Kc uc(t) = Fc(t)`.
 *
 * @packageDocumentation
 */

import { solveFEMLinearSystem } from '../pde-core/linear-solver.js';
import {
  sparseLinearComb,
  sparseMatvec,
  sparseTransposeMatvec,
} from '../pde-core/sparse-builder.js';
import type { PDECoeffValue, PDEInitialValue, PDELocation } from '../pde-core/types.js';
import { assertFiniteNumberArray } from '../pde-core/validation.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { findNodes, generateMesh } from '../pde-mesh/mesh-queries.js';
import {
  findCoefficients,
  isFEModelView,
  isPDEModelView,
  type FEModelView,
  type PDEModelView,
} from '../pde-model/model-views.js';
import { assembleFEMatrices } from '../pde-assembly/assemble.js';
import {
  EigenResults,
  StationaryResults,
  TimeDependentResults,
} from '../pde-results/results-classes.js';
import { solvepdeeig } from './solve-eig.js';

/** Check if a sparse matrix has any non-zero entries. */
function hasNonZeroEntries(M: { entries(): Iterable<{ value: number }> }): boolean {
  for (const { value } of M.entries()) {
    if (Math.abs(value) > 1e-30) return true;
  }
  return false;
}

/** Check if a `PDEModel` has nonlinear radiation BCs or state-dependent callbacks. */
function isNonlinearModel(model: PDEModelView): boolean {
  for (const bc of model.BoundaryConditions) {
    if (bc.Emissivity !== undefined && bc.AmbientTemperature !== undefined) return true;
  }
  for (const c of model.EquationCoefficients) {
    for (const field of [c.c, c.a, c.f]) {
      if (typeof field === 'function' && field.length >= 2) return true;
    }
  }
  return false;
}

/** Check if any BC or coefficient is a function that may depend on time `t`. */
function isTimeVaryingModel(model: PDEModelView): boolean {
  for (const bc of model.BoundaryConditions) {
    if (
      typeof bc.u === 'function' ||
      typeof bc.r === 'function' ||
      typeof bc.g === 'function' ||
      typeof bc.q === 'function'
    ) {
      return true;
    }
  }
  for (const c of model.EquationCoefficients) {
    if (typeof c.f === 'function' && c.f.length >= 2) return true;
  }
  return false;
}

/** Evaluate an initial condition field across all `nNodes * N` DOFs. */
function evaluateInitialField(model: PDEModelView, mesh: FEMesh, which: 'u0' | 'ut0'): number[] {
  const N = model.PDESystemSize;
  const nNodes = mesh.NumNodes;
  const out = new Array<number>(nNodes * N).fill(0);

  const applyValueAtNode = (val: PDEInitialValue, node1: number) => {
    const node0 = node1 - 1;
    const pt = mesh.nodeCoords(node1);
    const loc: PDELocation =
      mesh.Dimension === 3 ? { x: pt[0], y: pt[1], z: pt[2] } : { x: pt[0], y: pt[1] };
    const raw = typeof val === 'function' ? val(loc) : val;
    if (typeof raw === 'number') {
      for (let eq = 0; eq < N; eq++) out[eq * nNodes + node0] = raw;
    } else if (Array.isArray(raw)) {
      for (let eq = 0; eq < N; eq++) out[eq * nNodes + node0] = Number(raw[eq] ?? raw[0] ?? 0);
    }
  };

  for (const ic of model.InitialConditions) {
    const val = which === 'u0' ? ic.u0 : ic.ut0;
    if (val === undefined) continue;
    if (ic.RegionType === 'All') {
      for (let nid = 1; nid <= nNodes; nid++) applyValueAtNode(val, nid);
    } else {
      const nodes = findNodes(mesh, 'region', ic.RegionType, ic.RegionID);
      for (const nid of nodes) applyValueAtNode(val, nid);
    }
  }
  return out;
}

/** Reconstruct full nodal DOF vector `u = B * uc + ud`. */
function liftSolution(
  B: {
    rows: number;
    cols: number;
    entries(): Iterable<{ row: number; col: number; value: number }>;
  },
  uc: readonly number[],
  ud: readonly number[]
): number[] {
  const out = ud.slice();
  for (const { row, col, value } of B.entries()) {
    out[row] += value * uc[col];
  }
  return out;
}

/** Extract primary diffusion coefficient `c` for result metadata. */
function primaryCoeffC(model: PDEModelView): PDECoeffValue {
  return findCoefficients(model)?.c ?? 1;
}

/** Solve stationary elliptic PDE (linear or nonlinear via damped Picard/Newton iteration). */
function solveStationary(model: PDEModelView): StationaryResults {
  const mesh = model.Mesh!;
  const N = model.PDESystemSize;
  const nDofs = mesh.NumNodes * N;
  const nonlinear = isNonlinearModel(model);

  if (!nonlinear) {
    const fem = assembleFEMatrices(model, 'nullspace');
    const uc = solveFEMLinearSystem(fem.Kc!, fem.Fc!);
    const uFull = liftSolution(fem.B!, uc, fem.ud!);
    return new StationaryResults(mesh, uFull, N, primaryCoeffC(model));
  }

  // Damped fixed-point / Newton iteration for radiation or state-dependent PDEs
  let u = new Array<number>(nDofs).fill(300);
  // Seed from initial conditions or ambient/Dirichlet temperature if present
  if (model.InitialConditions.length > 0) {
    u = evaluateInitialField(model, mesh, 'u0');
  } else {
    for (const bc of model.BoundaryConditions) {
      if (typeof bc.AmbientTemperature === 'number' && bc.AmbientTemperature > 0) {
        u.fill(bc.AmbientTemperature);
        break;
      }
      if (typeof bc.u === 'number') {
        u.fill(bc.u);
        break;
      }
    }
  }

  for (let iter = 0; iter < 40; iter++) {
    const fem = assembleFEMatrices(model, { nullspace: 'nullspace', currentU: u, time: 0 });
    const uc = solveFEMLinearSystem(fem.Kc!, fem.Fc!);
    const uNext = liftSolution(fem.B!, uc, fem.ud!);
    let diffSq = 0;
    let normSq = 0;
    for (let i = 0; i < nDofs; i++) {
      const d = uNext[i] - u[i];
      diffSq += d * d;
      normSq += uNext[i] * uNext[i];
    }
    u = uNext;
    if (Math.sqrt(diffSq) <= 1e-9 * Math.max(1, Math.sqrt(normSq))) break;
  }

  return new StationaryResults(mesh, u, N, primaryCoeffC(model));
}

/**
 * Solve 1st-order parabolic FEM system `D u' + K u = F(t)` using 2nd-order
 * L-stable TR-BDF2 (trapezoidal step to `t + γh`, BDF2 step to `t + h`,
 * `γ = 2 - √2`).
 */
function solveParabolic(model: PDEModelView, tlist: number[]): TimeDependentResults {
  const mesh = model.Mesh!;
  const N = model.PDESystemSize;
  const fem0 = assembleFEMatrices(model, { nullspace: 'nullspace', time: tlist[0] });
  const B = fem0.B!;
  const freeDofs = fem0.freeDofs!;
  const nFree = freeDofs.length;
  const timeVarying = isTimeVaryingModel(model);

  const u0Full = evaluateInitialField(model, mesh, 'u0');
  let uc = freeDofs.map((dof) => u0Full[dof]);
  let udCur = fem0.ud!;
  let Kc = fem0.Kc!;
  const Dc = fem0.Dc!;
  let Fc = fem0.Fc!;

  const solutions: number[][] = [liftSolution(B, uc, udCur)];

  // TR-BDF2 parameter: γ = 2 - √2 ≈ 0.5857864376
  const gamma = 2 - Math.SQRT2;
  const w1 = (1 - gamma) / (2 - gamma);
  const w2 = 1 / (gamma * (2 - gamma));
  const w3 = ((1 - gamma) * (1 - gamma)) / (gamma * (2 - gamma));

  const getSystemAt = (t: number, prevUd: number[], dtHint: number) => {
    if (!timeVarying) {
      return { KcCur: Kc, FcCur: Fc, udNew: udCur };
    }
    const femT = assembleFEMatrices(model, { nullspace: 'nullspace', time: t });
    // Account for time-varying Dirichlet lifting term -D * ud'(t)
    const udDot = femT.ud!.map((v, i) => (v - prevUd[i]) / dtHint);
    const D_udDot = sparseMatvec(femT.D, udDot);
    const corr = sparseTransposeMatvec(B, D_udDot);
    const FcAdj = femT.Fc!.map((v, i) => v - corr[i]);
    return { KcCur: femT.Kc!, FcCur: FcAdj, udNew: femT.ud! };
  };

  for (let step = 1; step < tlist.length; step++) {
    const tStart = tlist[step - 1];
    const tEnd = tlist[step];
    const dtTotal = tEnd - tStart;
    // Use internal substeps for high temporal precision when step is large
    const nSub = Math.max(2, Math.min(20, Math.ceil(dtTotal / Math.max(1e-4, dtTotal / 4))));
    const h = dtTotal / nSub;
    const halfGammaH = 0.5 * gamma * h;
    const bdfCoeff = w1 * h;

    // Pre-build constant LHS matrices when time-invariant
    const lhs1Const = timeVarying ? null : sparseLinearComb(1, Dc, halfGammaH, Kc);
    const lhs2Const = timeVarying ? null : sparseLinearComb(1, Dc, bdfCoeff, Kc);

    for (let s = 0; s < nSub; s++) {
      const t0 = tStart + s * h;
      const tMid = t0 + gamma * h;
      const t1 = t0 + h;

      // Stage 1 (Trapezoidal): (D + (γh/2) K) u_mid = (D - (γh/2) K) u_0 + (γh/2)(F_0 + F_mid)
      const { KcCur: Kmid, FcCur: Fmid, udNew: udMid } = getSystemAt(tMid, udCur, gamma * h);
      const Du0 = sparseMatvec(Dc, uc);
      const Ku0 = sparseMatvec(Kc, uc);
      const rhs1 = new Array<number>(nFree);
      for (let i = 0; i < nFree; i++) {
        rhs1[i] = Du0[i] - halfGammaH * Ku0[i] + halfGammaH * (Fc[i] + Fmid[i]);
      }
      const lhs1 = lhs1Const ?? sparseLinearComb(1, Dc, halfGammaH, Kmid);
      const uMid = solveFEMLinearSystem(lhs1, rhs1);

      // Stage 2 (BDF2): (D + w1 h K) u_1 = D (w2 u_mid - w3 u_0) + w1 h F_1
      const { KcCur: K1, FcCur: F1, udNew: ud1 } = getSystemAt(t1, udMid, (1 - gamma) * h);
      const comb = new Array<number>(nFree);
      for (let i = 0; i < nFree; i++) comb[i] = w2 * uMid[i] - w3 * uc[i];
      const Dcomb = sparseMatvec(Dc, comb);
      const rhs2 = new Array<number>(nFree);
      for (let i = 0; i < nFree; i++) rhs2[i] = Dcomb[i] + bdfCoeff * F1[i];
      const lhs2 = lhs2Const ?? sparseLinearComb(1, Dc, bdfCoeff, K1);
      uc = solveFEMLinearSystem(lhs2, rhs2);

      if (timeVarying) {
        Kc = K1;
        Fc = F1;
        udCur = ud1;
      }
    }

    solutions.push(liftSolution(B, uc, udCur));
  }

  return new TimeDependentResults(mesh, solutions, tlist, N, primaryCoeffC(model));
}

/**
 * Solve 2nd-order hyperbolic / structural transient FEM system
 * `M u'' + D u' + K u = F(t)` using unconditionally stable Newmark-β
 * (`β = 1/4`, `γ = 1/2`, trapezoidal / average-acceleration method).
 */
function solveHyperbolic(model: PDEModelView, tlist: number[]): TimeDependentResults {
  const mesh = model.Mesh!;
  const N = model.PDESystemSize;
  const fem0 = assembleFEMatrices(model, { nullspace: 'nullspace', time: tlist[0] });
  const B = fem0.B!;
  const freeDofs = fem0.freeDofs!;
  const nFree = freeDofs.length;
  const timeVarying = isTimeVaryingModel(model);

  const u0Full = evaluateInitialField(model, mesh, 'u0');
  const v0Full = evaluateInitialField(model, mesh, 'ut0');
  let u = freeDofs.map((dof) => u0Full[dof]);
  let v = freeDofs.map((dof) => v0Full[dof]);

  const Mc = fem0.Mc!;
  const Dc = fem0.Dc!;
  let Kc = fem0.Kc!;
  let Fc = fem0.Fc!;
  let ud = fem0.ud!;

  // Initial acceleration: M a0 = F0 - D v0 - K u0
  const Ku0 = sparseMatvec(Kc, u);
  const Dv0 = sparseMatvec(Dc, v);
  const rhsA0 = Fc.map((f, i) => f - Dv0[i] - Ku0[i]);
  let a = solveFEMLinearSystem(Mc, rhsA0);

  const solutions: number[][] = [liftSolution(B, u, ud)];

  const beta = 0.25;
  const gamma = 0.5;

  for (let step = 1; step < tlist.length; step++) {
    const tStart = tlist[step - 1];
    const tEnd = tlist[step];
    const dtTotal = tEnd - tStart;
    const nSub = Math.max(4, Math.min(32, Math.ceil(dtTotal / Math.max(1e-4, dtTotal / 8))));
    const h = dtTotal / nSub;

    const c0 = 1 / (beta * h * h);
    const c1 = gamma / (beta * h);
    const c2 = 1 / (beta * h);
    const c3 = 1 / (2 * beta) - 1;
    const c4 = gamma / beta - 1;
    const c5 = 0.5 * h * (gamma / beta - 2);

    const kEffConst = timeVarying
      ? null
      : sparseLinearComb(1, sparseLinearComb(1, Kc, c0, Mc), c1, Dc);

    for (let s = 0; s < nSub; s++) {
      const tNext = tStart + (s + 1) * h;
      if (timeVarying) {
        const femT = assembleFEMatrices(model, { nullspace: 'nullspace', time: tNext });
        Kc = femT.Kc!;
        Fc = femT.Fc!;
        ud = femT.ud!;
      }

      const mVec = new Array<number>(nFree);
      const dVec = new Array<number>(nFree);
      for (let i = 0; i < nFree; i++) {
        mVec[i] = c0 * u[i] + c2 * v[i] + c3 * a[i];
        dVec[i] = c1 * u[i] + c4 * v[i] + c5 * a[i];
      }
      const Mm = sparseMatvec(Mc, mVec);
      const Dd = sparseMatvec(Dc, dVec);
      const rhs = Fc.map((f, i) => f + Mm[i] + Dd[i]);
      const kEff = kEffConst ?? sparseLinearComb(1, sparseLinearComb(1, Kc, c0, Mc), c1, Dc);

      const uNext = solveFEMLinearSystem(kEff, rhs);
      const aNext = new Array<number>(nFree);
      const vNext = new Array<number>(nFree);
      for (let i = 0; i < nFree; i++) {
        aNext[i] = c0 * (uNext[i] - u[i]) - c2 * v[i] - c3 * a[i];
        vNext[i] = v[i] + h * ((1 - gamma) * a[i] + gamma * aNext[i]);
      }
      u = uNext;
      v = vNext;
      a = aNext;
    }

    solutions.push(liftSolution(B, u, ud));
  }

  return new TimeDependentResults(mesh, solutions, tlist, N, primaryCoeffC(model));
}

/**
 * Solve a 2-D or 3-D finite-element `PDEModel` (MATLAB `solvepde`).
 *
 * - Stationary elliptic (no `tlist`, or `m = 0, d = 0`): returns {@link StationaryResults}.
 * - Parabolic transient (`d != 0, m = 0`, `tlist` given): returns {@link TimeDependentResults}.
 * - Hyperbolic transient (`m != 0`, `tlist` given): returns {@link TimeDependentResults}.
 *
 * Automatically generates a mesh if `model.Mesh` is not yet built and `model.Geometry` is set.
 */
export function solvepde(
  model: PDEModelView,
  tlist?: number[]
): StationaryResults | TimeDependentResults {
  if (!isPDEModelView(model)) {
    throw new TypeError('solvepde: first argument must be a PDEModel created via createpde()');
  }
  if (!model.Mesh) {
    if (!model.Geometry) {
      throw new Error('solvepde: model has neither Mesh nor Geometry');
    }
    generateMesh(model);
  }
  if (model.EquationCoefficients.length === 0) {
    throw new Error('solvepde: specifyCoefficients(model, ...) must be called before solving');
  }

  if (tlist === undefined) {
    return solveStationary(model);
  }

  const times = assertFiniteNumberArray('solvepde', 'tlist', tlist, 2);
  for (let i = 1; i < times.length; i++) {
    if (!(times[i] > times[i - 1])) {
      throw new RangeError('solvepde: tlist must be strictly increasing');
    }
  }

  const probe = assembleFEMatrices(model, { nullspace: 'none', time: times[0] });
  const hasM = hasNonZeroEntries(probe.M);
  const hasD = hasNonZeroEntries(probe.D);

  if (hasM) {
    return solveHyperbolic(model, times);
  }
  if (hasD) {
    return solveParabolic(model, times);
  }
  // Elliptic with tlist: solve stationary at each time instant
  const steps: number[][] = [];
  for (const t of times) {
    const fem = assembleFEMatrices(model, { nullspace: 'nullspace', time: t });
    const uc = solveFEMLinearSystem(fem.Kc!, fem.Fc!);
    steps.push(liftSolution(fem.B!, uc, fem.ud!));
  }
  return new TimeDependentResults(
    model.Mesh!,
    steps,
    times,
    model.PDESystemSize,
    primaryCoeffC(model)
  );
}

/**
 * Solve a unified physics `FEModel` or `PDEModel` (non-colliding
 * top-level counterpart to MATLAB `solve(model, ...)`).
 */
export function solveFEModel(
  model: FEModelView | PDEModelView,
  tlistOrRange?: number[] | [number, number]
): StationaryResults | TimeDependentResults | EigenResults {
  if (isPDEModelView(model)) {
    return solvepde(model, tlistOrRange);
  }
  if (!isFEModelView(model)) {
    throw new TypeError('solveFEModel: first argument must be an FEModel or PDEModel');
  }
  if (!model.Mesh) {
    model.generateMesh();
  }
  if (model.AnalysisType === 'structuralModal') {
    const range: [number, number] =
      Array.isArray(tlistOrRange) && tlistOrRange.length === 2
        ? [tlistOrRange[0], tlistOrRange[1]]
        : [0, Infinity];
    return solvepdeeig(model, range);
  }

  const pde = model.toPDEModel();

  if (model.AnalysisType === 'thermalTransient' || model.AnalysisType === 'structuralTransient') {
    if (!Array.isArray(tlistOrRange) || tlistOrRange.length < 2) {
      throw new TypeError(
        `solveFEModel(${model.AnalysisType}): tlist with at least 2 times is required`
      );
    }
    return solvepde(pde, tlistOrRange);
  }

  return solvepde(pde);
}
