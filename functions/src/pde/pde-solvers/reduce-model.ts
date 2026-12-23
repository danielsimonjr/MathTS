/**
 * Modal / Craig-Bampton model-order reduction: {@link ReducedStructuralModel},
 * {@link ReducedThermalModel}, and {@link reducePDEModel} (non-colliding
 * counterpart to MATLAB `reduce(model)`).
 *
 * Projects the full FEM matrices `(K, M, C, F)` onto an `M`-orthonormal reduced
 * modal basis `V` (`nFull × r`, `r << nFull`):
 *   `K_r = V^T K V`, `M_r = V^T M V`, `C_r = V^T C V`, `F_r = V^T F`
 * enabling rapid static, modal, steady-state, and transient reduced-order solves
 * with full-field nodal reconstruction `u = V q + u_d`.
 *
 * @packageDocumentation
 */

import { solvePivoted } from '../../numeric/matrix-numerics/solve-pivoted.js';
import { denseModalProject, sparseMatvec } from '../pde-core/sparse-builder.js';
import { solveDenseGeneralizedSymEig } from '../pde-core/linear-solver.js';
import type { PDEReduceOptions } from '../pde-core/types.js';
import { assertFiniteNumberArray, assertPositiveInt } from '../pde-core/validation.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import {
  isFEModelView,
  isPDEModelView,
  type FEModelView,
  type PDEModelView,
} from '../pde-model/model-views.js';
import { assembleFEMatrices } from '../pde-assembly/assemble.js';
import { craigBamptonBasis, modalBasis } from './craig-bampton.js';

/** Reconstruct full nodal vector `u = V * q + ud` from reduced coordinates `q`. */
function reconstructFromBasis(
  basisCols: readonly (readonly number[])[],
  ud: readonly number[],
  q: readonly number[]
): number[] {
  const nDofs = ud.length;
  const u = ud.slice();
  for (let m = 0; m < basisCols.length; m++) {
    const qm = q[m] ?? 0;
    const col = basisCols[m];
    for (let i = 0; i < nDofs; i++) u[i] += qm * col[i];
  }
  return u;
}

/**
 * Reduced-order structural finite-element model produced by `reduce` /
 * {@link reducePDEModel} (mirrors MATLAB `ReducedStructuralModel`).
 */
export class ReducedStructuralModel {
  /** Runtime kind tag. */
  readonly kind = 'ReducedStructuralModel' as const;
  /** Reduced stiffness matrix `K_r` (`r × r`). */
  readonly K: number[][];
  /** Reduced mass matrix `M_r` (`r × r`). */
  readonly M: number[][];
  /** Reduced damping matrix `C_r` (`r × r`). */
  readonly C: number[][];
  /** Reduced load vector `F_r` (length `r`). */
  readonly F: number[];
  /** Basis columns `Basis[coordinate][fullDof]`: interface coordinates first, then modes. */
  readonly Basis: number[][];
  /** Particular Dirichlet lifting vector `ud`. */
  readonly DirichletLift: number[];
  /** Natural angular frequencies `ω_k = √λ_k` of the reduced model. */
  readonly NaturalFrequencies: number[];
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;
  /** Number of PDE unknowns per node. */
  readonly NumEquations: number;

  /** Construct a {@link ReducedStructuralModel}. */
  constructor(params: {
    K: number[][];
    M: number[][];
    C: number[][];
    F: number[];
    Basis: number[][];
    DirichletLift: number[];
    NaturalFrequencies: number[];
    Mesh: FEMesh;
    NumEquations: number;
  }) {
    this.K = params.K.map((r) => r.slice());
    this.M = params.M.map((r) => r.slice());
    this.C = params.C.map((r) => r.slice());
    this.F = params.F.slice();
    this.Basis = params.Basis.map((col) => col.slice());
    this.DirichletLift = params.DirichletLift.slice();
    this.NaturalFrequencies = params.NaturalFrequencies.slice();
    this.Mesh = params.Mesh;
    this.NumEquations = params.NumEquations;
  }

  /** Number of reduced coordinates `r`. */
  get NumModes(): number {
    return this.Basis.length;
  }

  /** Solve reduced static equilibrium `K_r q = f_r` and reconstruct full nodal solution. */
  solveStatic(fReduced?: number[]): { q: number[]; u: number[] } {
    const rhs = fReduced ?? this.F;
    const q = solvePivoted(this.K, rhs.slice(), 1e-14, 'ReducedStructuralModel.solveStatic');
    return { q, u: this.reconstruct(q) };
  }

  /** Solve reduced modal eigenproblem `K_r z = ω² M_r z`. */
  solveModal(): { frequencies: number[]; eigenvalues: number[]; modeShapes: number[][] } {
    const { eigenvalues: values, eigenvectors: vectors } = solveDenseGeneralizedSymEig(
      this.K,
      this.M
    );
    return {
      eigenvalues: values,
      frequencies: values.map((v) => Math.sqrt(Math.max(0, v))),
      modeShapes: vectors.map((q) => this.reconstruct(q)),
    };
  }

  /** Integrate reduced structural transient `M_r q'' + C_r q' + K_r q = F_r` via Newmark-β. */
  solveTransient(
    tlist: number[],
    q0?: number[],
    v0?: number[],
    fFunc?: (t: number) => number[]
  ): { t: number[]; q: number[][]; u: number[][] } {
    const times = assertFiniteNumberArray(
      'ReducedStructuralModel.solveTransient',
      'tlist',
      tlist,
      2
    );
    const r = this.NumModes;
    let q = q0 ? q0.slice() : new Array<number>(r).fill(0);
    let v = v0 ? v0.slice() : new Array<number>(r).fill(0);
    const matVec = (A: number[][], x: number[]) =>
      A.map((row) => row.reduce((s, a, j) => s + a * x[j], 0));
    const f0 = fFunc ? fFunc(times[0]) : this.F;
    const kq0 = matVec(this.K, q);
    const cv0 = matVec(this.C, v);
    let a = solvePivoted(
      this.M,
      f0.map((f, i) => f - cv0[i] - kq0[i]),
      1e-14,
      'ReducedStructuralModel.solveTransient'
    );

    const qHist: number[][] = [q.slice()];
    const uHist: number[][] = [this.reconstruct(q)];
    const beta = 0.25;
    const gamma = 0.5;

    for (let k = 1; k < times.length; k++) {
      const h = times[k] - times[k - 1];
      const c0 = 1 / (beta * h * h);
      const c1 = gamma / (beta * h);
      const c2 = 1 / (beta * h);
      const c3 = 1 / (2 * beta) - 1;
      const c4 = gamma / beta - 1;
      const c5 = 0.5 * h * (gamma / beta - 2);

      const Keff: number[][] = Array.from({ length: r }, (_, i) =>
        Array.from({ length: r }, (_, j) => this.K[i][j] + c0 * this.M[i][j] + c1 * this.C[i][j])
      );
      const mVec = q.map((qi, i) => c0 * qi + c2 * v[i] + c3 * a[i]);
      const cVec = q.map((qi, i) => c1 * qi + c4 * v[i] + c5 * a[i]);
      const Mm = matVec(this.M, mVec);
      const Cc = matVec(this.C, cVec);
      const fNow = fFunc ? fFunc(times[k]) : this.F;
      const rhs = fNow.map((f, i) => f + Mm[i] + Cc[i]);

      const qNext = solvePivoted(Keff, rhs, 1e-14, 'ReducedStructuralModel.solveTransient');
      const aNext = qNext.map((qn, i) => c0 * (qn - q[i]) - c2 * v[i] - c3 * a[i]);
      const vNext = v.map((vi, i) => vi + h * ((1 - gamma) * a[i] + gamma * aNext[i]));
      q = qNext;
      v = vNext;
      a = aNext;
      qHist.push(q.slice());
      uHist.push(this.reconstruct(q));
    }

    return { t: times, q: qHist, u: uHist };
  }

  /** Reconstruct full nodal field `u = V q + u_d` from reduced coordinates `q`. */
  reconstruct(q: readonly number[]): number[] {
    return reconstructFromBasis(this.Basis, this.DirichletLift, q);
  }
}

/**
 * Reduced-order thermal finite-element model produced by `reduce` /
 * {@link reducePDEModel} (mirrors MATLAB `ReducedThermalModel`).
 */
export class ReducedThermalModel {
  /** Runtime kind tag. */
  readonly kind = 'ReducedThermalModel' as const;
  /** Reduced thermal conductivity/stiffness matrix `K_r` (`r × r`). */
  readonly K: number[][];
  /** Reduced heat-capacity/mass matrix `M_r` (`r × r`). */
  readonly M: number[][];
  /** Reduced thermal load vector `F_r` (length `r`). */
  readonly F: number[];
  /** Basis columns `Basis[coordinate][fullDof]`: interface coordinates first, then modes. */
  readonly Basis: number[][];
  /** Particular Dirichlet lifting vector `ud`. */
  readonly DirichletLift: number[];
  /** Thermal decay eigenvalues `λ_k` of the reduced model. */
  readonly Eigenvalues: number[];
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;

  /** Construct a {@link ReducedThermalModel}. */
  constructor(params: {
    K: number[][];
    M: number[][];
    F: number[];
    Basis: number[][];
    DirichletLift: number[];
    Eigenvalues: number[];
    Mesh: FEMesh;
  }) {
    this.K = params.K.map((r) => r.slice());
    this.M = params.M.map((r) => r.slice());
    this.F = params.F.slice();
    this.Basis = params.Basis.map((col) => col.slice());
    this.DirichletLift = params.DirichletLift.slice();
    this.Eigenvalues = params.Eigenvalues.slice();
    this.Mesh = params.Mesh;
  }

  /** Number of reduced modes `r`. */
  get NumModes(): number {
    return this.Basis.length;
  }

  /** Solve reduced steady-state heat conduction `K_r q = F_r`. */
  solveSteady(fReduced?: number[]): { q: number[]; T: number[] } {
    const rhs = fReduced ?? this.F;
    const q = solvePivoted(this.K, rhs.slice(), 1e-14, 'ReducedThermalModel.solveSteady');
    return { q, T: this.reconstruct(q) };
  }

  /** Integrate reduced thermal transient `M_r q' + K_r q = F_r` via Crank-Nicolson. */
  solveTransient(
    tlist: number[],
    q0?: number[],
    fFunc?: (t: number) => number[]
  ): { t: number[]; q: number[][]; T: number[][] } {
    const times = assertFiniteNumberArray('ReducedThermalModel.solveTransient', 'tlist', tlist, 2);
    const r = this.NumModes;
    let q = q0 ? q0.slice() : new Array<number>(r).fill(0);
    const qHist: number[][] = [q.slice()];
    const tHist: number[][] = [this.reconstruct(q)];

    for (let k = 1; k < times.length; k++) {
      const h = times[k] - times[k - 1];
      const halfH = 0.5 * h;
      const lhs: number[][] = Array.from({ length: r }, (_, i) =>
        Array.from({ length: r }, (_, j) => this.M[i][j] + halfH * this.K[i][j])
      );
      const fPrev = fFunc ? fFunc(times[k - 1]) : this.F;
      const fNext = fFunc ? fFunc(times[k]) : this.F;
      const rhs = new Array<number>(r).fill(0);
      for (let i = 0; i < r; i++) {
        let sum = halfH * (fPrev[i] + fNext[i]);
        for (let j = 0; j < r; j++) {
          sum += (this.M[i][j] - halfH * this.K[i][j]) * q[j];
        }
        rhs[i] = sum;
      }
      q = solvePivoted(lhs, rhs, 1e-14, 'ReducedThermalModel.solveTransient');
      qHist.push(q.slice());
      tHist.push(this.reconstruct(q));
    }

    return { t: times, q: qHist, T: tHist };
  }

  /** Reconstruct full nodal temperature field `T = V q + T_d` from reduced coordinates `q`. */
  reconstruct(q: readonly number[]): number[] {
    return reconstructFromBasis(this.Basis, this.DirichletLift, q);
  }
}

/**
 * Compute a modal / Craig-Bampton reduced-order model from an `FEModel` or
 * `PDEModel` (non-colliding counterpart to MATLAB `reduce(model, ...)`).
 *
 * With `InterfaceNodes` or `Interfaces` the free degrees of freedom of those nodes
 * are the first reduced coordinates; `Basis` holds their static constraint modes and
 * then the lowest modes with a fixed interface.
 *
 * Returns a {@link ReducedThermalModel} for thermal models and a
 * {@link ReducedStructuralModel} for structural or general models.
 */
export function reducePDEModel(
  model: FEModelView | PDEModelView,
  options?: PDEReduceOptions
): ReducedStructuralModel | ReducedThermalModel {
  let pde: PDEModelView;
  let isThermal = false;

  if (isFEModelView(model)) {
    if (!model.Mesh) model.generateMesh();
    isThermal = model.AnalysisType === 'thermalSteady' || model.AnalysisType === 'thermalTransient';
    pde = model.toPDEModel();
  } else if (isPDEModelView(model)) {
    pde = model;
  } else {
    throw new TypeError('reducePDEModel: first argument must be an FEModel or PDEModel');
  }

  if (!pde.Mesh) {
    throw new Error('reducePDEModel: model has no Mesh; generate a mesh first');
  }
  const mesh = pde.Mesh;
  const opts = options ?? {};

  // Ensure a positive-definite mass/capacity matrix exists for modal extraction
  const clone = pde.clone();
  const baseFem = assembleFEMatrices(clone, 'nullspace');
  const hasM = [...baseFem.Mc!.entries()].some((e) => Math.abs(e.value) > 1e-30);
  const hasD = [...baseFem.Dc!.entries()].some((e) => Math.abs(e.value) > 1e-30);

  let fem = baseFem;
  let massReduced = hasM ? baseFem.Mc! : baseFem.Dc!;
  if (!hasM && !hasD) {
    clone.EquationCoefficients.length = 0;
    for (const c of pde.EquationCoefficients) {
      clone.EquationCoefficients.push({ ...c, m: isThermal ? 0 : 1, d: isThermal ? 1 : 0 });
    }
    if (clone.EquationCoefficients.length === 0) {
      clone.specifyCoefficients({ m: isThermal ? 0 : 1, d: isThermal ? 1 : 0, c: 1, a: 0, f: 0 });
    }
    fem = assembleFEMatrices(clone, 'nullspace');
    massReduced = isThermal ? fem.Dc! : fem.Mc!;
  }

  const nFree = fem.Kc!.rows;
  if (nFree === 0) {
    throw new RangeError('reducePDEModel: model has 0 free DOFs to reduce');
  }

  const freqRange: [number, number] = opts.FrequencyRange
    ? [opts.FrequencyRange[0], opts.FrequencyRange[1]]
    : [-Infinity, Infinity];
  const eigRange: [number, number] =
    !isThermal && opts.FrequencyRange
      ? [freqRange[0] * freqRange[0], freqRange[1] * freqRange[1]]
      : freqRange;

  const numModes =
    opts.NumModes === undefined
      ? 10
      : assertPositiveInt('reducePDEModel', 'NumModes', opts.NumModes, 1);
  const interfaceNodes = new Set([
    ...(opts.InterfaceNodes ?? []),
    ...[opts.Interfaces ?? []].flat().flatMap((r) => r.Nodes),
  ]);
  for (const id of interfaceNodes) {
    if (assertPositiveInt('reducePDEModel', 'InterfaceNodes', id, 1) > mesh.NumNodes) {
      throw new RangeError(`reducePDEModel: interface node ${id} does not exist`);
    }
  }
  const { basis: keptRedVecs, eigenvalues: keptVals } =
    interfaceNodes.size > 0
      ? craigBamptonBasis(
          fem.Kc!,
          massReduced,
          fem.freeDofs!.map((dof) => interfaceNodes.has((dof % mesh.NumNodes) + 1)),
          eigRange,
          numModes
        )
      : modalBasis(fem.Kc!, massReduced, eigRange, numModes);
  const maxModes = keptRedVecs.length;

  // Lift reduced basis vectors to full DOF space: v_full = B * v_red
  const B = fem.B!;
  const fullBasis: number[][] = keptRedVecs.map((vr) => sparseMatvec(B, vr));

  // Galerkin projections: K_r = V_r^T Kc V_r, M_r = V_r^T Mc V_r, F_r = V_r^T Fc
  const Kr = denseModalProject(fem.Kc!, keptRedVecs);
  const Mr = denseModalProject(massReduced, keptRedVecs);
  const Fr = keptRedVecs.map((v) => v.reduce((s, vi, i) => s + vi * fem.Fc![i], 0));

  if (isThermal) {
    return new ReducedThermalModel({
      K: Kr,
      M: Mr,
      F: Fr,
      Basis: fullBasis,
      DirichletLift: fem.ud!,
      Eigenvalues: keptVals,
      Mesh: mesh,
    });
  }

  // Damping matrix: projected D plus optional Rayleigh damping α M_r + β K_r
  const rAlpha = opts.RayleighAlpha ?? 0;
  const rBeta = opts.RayleighBeta ?? 0;
  const Dr =
    hasD && hasM ? denseModalProject(fem.Dc!, keptRedVecs) : Kr.map((row) => row.map(() => 0));
  const Cr: number[][] = Array.from({ length: maxModes }, (_, i) =>
    Array.from({ length: maxModes }, (_, j) => Dr[i][j] + rAlpha * Mr[i][j] + rBeta * Kr[i][j])
  );

  return new ReducedStructuralModel({
    K: Kr,
    M: Mr,
    C: Cr,
    F: Fr,
    Basis: fullBasis,
    DirichletLift: fem.ud!,
    NaturalFrequencies: keptVals.map((v) => Math.sqrt(Math.max(0, v))),
    Mesh: mesh,
    NumEquations: pde.PDESystemSize,
  });
}
