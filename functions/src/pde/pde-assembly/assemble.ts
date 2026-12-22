/**
 * Master finite-element matrix assembler ({@link assembleFEMatrices}) matching
 * MATLAB PDE Toolbox's `assembleFEMatrices(model, nullspace)`.
 *
 * Assembles global sparse matrices `K`, `A`, `M`, `D`, `Q`, `H` and vectors
 * `F`, `G`, `R`, handles Dirichlet (`H u = R`), Neumann/Robin, Periodic
 * master-slave DOF elimination (`u_slave = a u_master + b`), and point loads,
 * and optionally eliminates constraints into the nullspace form `(Kc, Fc, Mc, Dc, B, ud)`.
 *
 * @packageDocumentation
 */

import { SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  SparseAccumulator,
  sparseGalerkinProject,
  sparseLinearComb,
  sparseMatvec,
  sparseTransposeMatvec,
} from '../pde-core/sparse-builder.js';
import type { PDEFEMatrices, PDELocation, PDEState } from '../pde-core/types.js';
import { findNodes } from '../pde-mesh/mesh-queries.js';
import {
  isFEModelView,
  isPDEModelView,
  type FEModelView,
  type PDEModelView,
} from '../pde-model/model-views.js';
import { assemble2D, evalScalarOrVectorCoeff } from './assemble-2d.js';
import { assemble3D } from './assemble-3d.js';

/** Internal assembly options for nonlinear/transient solvers. */
export interface PDEAssembleInternalOptions {
  /** Constraint elimination mode (`'none'`, `'nullspace'`, `'stiff-spring'`). */
  nullspace?: 'none' | 'nullspace' | 'stiff-spring';
  /** Current solution iterate (for nonlinear/radiation linearization). */
  currentU?: readonly number[];
  /** Evaluation time `t` for time-dependent coefficients/BCs (default `0`). */
  time?: number;
}

/**
 * Assemble the finite-element system matrices `{ K, A, M, D, F, Q, G, H, R }`
 * and optional constrained matrices `{ Kc, Fc, Mc, Dc, B, ud }` for a
 * `PDEModel` or `FEModel` (MATLAB `assembleFEMatrices`).
 *
 * @param model - Configured `PDEModel` or `FEModel` with a generated `Mesh`
 * @param nullspaceOrOpts - `'none'`, `'nullspace'` (default), `'stiff-spring'`, or internal options
 */
export function assembleFEMatrices(
  model: PDEModelView | FEModelView,
  nullspaceOrOpts: 'none' | 'nullspace' | 'stiff-spring' | PDEAssembleInternalOptions = 'nullspace'
): PDEFEMatrices {
  let pde: PDEModelView;
  if (isFEModelView(model)) {
    if (!model.Mesh) {
      throw new Error('assembleFEMatrices: FEModel has no Mesh; call generateMesh(model) first');
    }
    pde = model.toPDEModel();
  } else if (isPDEModelView(model)) {
    pde = model;
  } else {
    throw new TypeError('assembleFEMatrices: first argument must be a PDEModel or FEModel');
  }

  const mesh = pde.Mesh;
  if (!mesh) {
    throw new Error('assembleFEMatrices: model has no Mesh; call generateMesh(model) first');
  }

  let nullspace: 'none' | 'nullspace' | 'stiff-spring' = 'nullspace';
  let currentU: readonly number[] | undefined;
  let time = 0;

  if (typeof nullspaceOrOpts === 'string') {
    if (
      nullspaceOrOpts !== 'none' &&
      nullspaceOrOpts !== 'nullspace' &&
      nullspaceOrOpts !== 'stiff-spring'
    ) {
      throw new TypeError(
        `assembleFEMatrices: nullspace option must be 'none', 'nullspace', or 'stiff-spring' (got '${nullspaceOrOpts}')`
      );
    }
    nullspace = nullspaceOrOpts;
  } else if (typeof nullspaceOrOpts === 'object' && nullspaceOrOpts !== null) {
    nullspace = nullspaceOrOpts.nullspace ?? 'nullspace';
    currentU = nullspaceOrOpts.currentU;
    time = nullspaceOrOpts.time ?? 0;
  }

  const N = pde.PDESystemSize;
  const nNodes = mesh.NumNodes;
  const nDofs = nNodes * N;

  const Kacc = new SparseAccumulator(nDofs, nDofs);
  const Aacc = new SparseAccumulator(nDofs, nDofs);
  const Macc = new SparseAccumulator(nDofs, nDofs);
  const Dacc = new SparseAccumulator(nDofs, nDofs);
  const Qacc = new SparseAccumulator(nDofs, nDofs);
  const F = new Array<number>(nDofs).fill(0);
  const G = new Array<number>(nDofs).fill(0);

  if (mesh.Dimension === 2) {
    assemble2D(pde, mesh, Kacc, Aacc, Macc, Dacc, F, Qacc, G, currentU, time);
  } else {
    assemble3D(pde, mesh, Kacc, Aacc, Macc, Dacc, F, Qacc, G, currentU, time);
  }

  // Add concentrated point / vertex loads
  for (const pl of pde.PointLoads) {
    const node1 = mesh.VertexNodes.get(pl.vertexID);
    if (node1 === undefined) continue;
    const node0 = node1 - 1;
    for (let eq = 0; eq < N; eq++) {
      G[eq * nNodes + node0] += pl.value[eq] ?? 0;
    }
  }

  const K = Kacc.toSparseMatrix();
  const A = Aacc.toSparseMatrix();
  const M = Macc.toSparseMatrix();
  const D = Dacc.toSparseMatrix();
  const Q = Qacc.toSparseMatrix();

  // Resolve Dirichlet constraints (order: Face -> Edge -> Vertex so vertices override edges override faces,
  // and later BCs of same kind override earlier ones)
  const dirichletValues = new Map<number, number>(); // dof0 -> prescribed value
  const priorityOrder: Array<'Face' | 'Edge' | 'Vertex'> = ['Face', 'Edge', 'Vertex'];

  for (const rt of priorityOrder) {
    for (const bc of pde.BoundaryConditions) {
      if (bc.RegionType !== rt) continue;
      if (bc.Type !== 'dirichlet' && bc.Type !== 'mixed') continue;
      const valSpec = bc.u ?? bc.r;
      if (valSpec === undefined && bc.Type === 'mixed') continue;

      const nodeIds1 = findNodes(mesh, 'region', rt, bc.RegionID);
      const eqList = bc.EquationIndex
        ? bc.EquationIndex.map((e) => e - 1)
        : Array.from({ length: N }, (_, i) => i);

      for (const nid1 of nodeIds1) {
        const node0 = nid1 - 1;
        const pt = mesh.nodeCoords(nid1);
        const loc: PDELocation =
          mesh.Dimension === 3 ? { x: pt[0], y: pt[1], z: pt[2] } : { x: pt[0], y: pt[1] };
        const st: PDEState = {
          u: Array.from({ length: N }, (_, eq) => (currentU ? currentU[eq * nNodes + node0] : 0)),
          ux: new Array<number>(N).fill(0),
          uy: new Array<number>(N).fill(0),
          uz: mesh.Dimension === 3 ? new Array<number>(N).fill(0) : undefined,
          time,
        };
        const vals = evalScalarOrVectorCoeff(valSpec, loc, st, N, 0);
        const hVals = evalScalarOrVectorCoeff(bc.h, loc, st, N, 1);

        for (const eq of eqList) {
          const h = hVals[eq];
          if (Math.abs(h) < 1e-14) continue;
          const dof = eq * nNodes + node0;
          dirichletValues.set(dof, vals[eq] / h);
        }
      }
    }
  }

  // Resolve Periodic boundary pairings: slaveDof -> { masterDof, scale, offset }
  const periodicMap = new Map<number, { masterDof: number; scale: number; offset: number }>();
  for (const bc of pde.BoundaryConditions) {
    if (bc.Type !== 'periodic' || !bc.PeriodicMap) continue;
    const slaveNodes = findNodes(mesh, 'region', bc.RegionType, bc.RegionID);
    const candidateMasters = bc.MasterRegionID
      ? findNodes(mesh, 'region', bc.RegionType, bc.MasterRegionID)
      : Array.from({ length: nNodes }, (_, i) => i + 1);
    const eqList = bc.EquationIndex
      ? bc.EquationIndex.map((e) => e - 1)
      : Array.from({ length: N }, (_, i) => i);
    const scale = bc.PeriodicScale ?? 1;
    const offset = bc.PeriodicOffset ?? 0;

    for (const sNode1 of slaveNodes) {
      const sPt = mesh.nodeCoords(sNode1);
      const mapped = bc.PeriodicMap(sPt);
      let bestM = -1;
      let bestDist = Infinity;
      for (const mNode1 of candidateMasters) {
        if (mNode1 === sNode1) continue;
        const mPt = mesh.nodeCoords(mNode1);
        let d2 = 0;
        for (let d = 0; d < mesh.Dimension; d++) d2 += (mPt[d] - mapped[d]) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          bestM = mNode1;
        }
      }
      if (bestM < 0 || Math.sqrt(bestDist) > 1e-4) continue;
      for (const eq of eqList) {
        const sDof = eq * nNodes + (sNode1 - 1);
        const mDof = eq * nNodes + (bestM - 1);
        if (!dirichletValues.has(sDof) && !periodicMap.has(mDof)) {
          periodicMap.set(sDof, { masterDof: mDof, scale, offset });
        }
      }
    }
  }

  // Build Dirichlet/Periodic constraint matrix H and RHS vector R
  const nConstraints = dirichletValues.size + periodicMap.size;
  const Hacc = new SparseAccumulator(nConstraints, nDofs);
  const R = new Array<number>(nConstraints).fill(0);
  let cRow = 0;
  const constrainedDofs: number[] = [];

  for (const [dof, val] of [...dirichletValues.entries()].sort((a, b) => a[0] - b[0])) {
    Hacc.add(cRow, dof, 1);
    R[cRow] = val;
    constrainedDofs.push(dof);
    cRow++;
  }
  for (const [sDof, { masterDof, scale, offset }] of [...periodicMap.entries()].sort(
    (a, b) => a[0] - b[0]
  )) {
    Hacc.add(cRow, sDof, 1);
    Hacc.add(cRow, masterDof, -scale);
    R[cRow] = offset;
    constrainedDofs.push(sDof);
    cRow++;
  }
  const H = Hacc.toSparseMatrix();

  const baseResult: PDEFEMatrices = { K, A, M, D, F, Q, G, H, R };
  if (nullspace === 'none') {
    return baseResult;
  }

  // Total unconstrained stiffness/operator matrix: Ktot = K + A + Q, Ftot = F + G
  const KplusA = sparseLinearComb(1, K, 1, A);
  const Ktot = sparseLinearComb(1, KplusA, 1, Q);
  const Ftot = F.map((v, i) => v + G[i]);

  if (nullspace === 'stiff-spring') {
    // Penalty enforcement: add α * H^T H to Ktot and α * H^T R to Ftot
    let maxDiag = 1;
    for (const { row, col, value } of Ktot.entries()) {
      if (row === col && Math.abs(value) > maxDiag) maxDiag = Math.abs(value);
    }
    const alpha = 1e10 * maxDiag;
    const penK = new SparseAccumulator(nDofs, nDofs);
    for (const { row, col, value } of Ktot.entries()) penK.add(row, col, value);
    const penF = Ftot.slice();
    for (const [dof, val] of dirichletValues) {
      penK.add(dof, dof, alpha);
      penF[dof] += alpha * val;
    }
    for (const [sDof, { masterDof, scale, offset }] of periodicMap) {
      penK.add(sDof, sDof, alpha);
      penK.add(sDof, masterDof, -alpha * scale);
      penK.add(masterDof, sDof, -alpha * scale);
      penK.add(masterDof, masterDof, alpha * scale * scale);
      penF[sDof] += alpha * offset;
      penF[masterDof] -= alpha * scale * offset;
    }
    return {
      ...baseResult,
      Kc: penK.toSparseMatrix(),
      Fc: penF,
      Mc: M,
      Dc: D,
      B: SparseMatrix.identity(nDofs),
      ud: new Array<number>(nDofs).fill(0),
      freeDofs: Array.from({ length: nDofs }, (_, i) => i),
      constrainedDofs,
    };
  }

  // Exact nullspace elimination: u = B * uc + ud
  const freeDofs: number[] = [];
  const freeIdxOf = new Int32Array(nDofs).fill(-1);
  for (let dof = 0; dof < nDofs; dof++) {
    if (!dirichletValues.has(dof) && !periodicMap.has(dof)) {
      freeIdxOf[dof] = freeDofs.length;
      freeDofs.push(dof);
    }
  }
  const nFree = freeDofs.length;
  const Bacc = new SparseAccumulator(nDofs, nFree);
  const ud = new Array<number>(nDofs).fill(0);

  for (let k = 0; k < nFree; k++) {
    Bacc.add(freeDofs[k], k, 1);
  }
  for (const [dof, val] of dirichletValues) {
    ud[dof] = val;
  }
  for (const [sDof, { masterDof, scale, offset }] of periodicMap) {
    const mFree = freeIdxOf[masterDof];
    if (mFree >= 0) {
      Bacc.add(sDof, mFree, scale);
      ud[sDof] = offset;
    } else if (dirichletValues.has(masterDof)) {
      ud[sDof] = scale * (dirichletValues.get(masterDof) ?? 0) + offset;
    }
  }

  const B = Bacc.toSparseMatrix();
  const Kc = sparseGalerkinProject(Ktot, B);
  const Mc = sparseGalerkinProject(M, B);
  const Dc = sparseGalerkinProject(D, B);
  const KtotUd = sparseMatvec(Ktot, ud);
  const rhsFull = Ftot.map((v, i) => v - KtotUd[i]);
  const Fc = sparseTransposeMatvec(B, rhsFull);

  return {
    ...baseResult,
    Kc,
    Fc,
    Mc,
    Dc,
    B,
    ud,
    freeDofs,
    constrainedDofs,
  };
}
