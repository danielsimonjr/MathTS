/**
 * 2-D P1/P2 triangular finite-element assembly (volume stiffness, mass, damping,
 * convection, linear elasticity, load, and boundary edge Robin/Neumann matrices).
 *
 * @packageDocumentation
 */

import {
  GAUSS_1D_3,
  GAUSS_TRI_3,
  GAUSS_TRI_7,
  edgeShapeFunctions,
  triShapeFunctions,
} from '../pde-core/quadrature.js';
import { SparseAccumulator } from '../pde-core/sparse-builder.js';
import type {
  PDEBoundaryCondition,
  PDECoeffValue,
  PDECoefficientAssignment,
  PDELocation,
  PDEState,
} from '../pde-core/types.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { findCoefficients, type PDEModelView } from '../pde-model/model-views.js';

/** Shared coefficient evaluation helpers used by both 2-D and 3-D assemblers. */
export function evalScalarOrVectorCoeff(
  coeff: PDECoeffValue | undefined,
  loc: PDELocation,
  state: PDEState,
  N: number,
  defaultVal = 0
): number[] {
  if (coeff === undefined) return new Array<number>(N).fill(defaultVal);
  const raw = typeof coeff === 'function' ? coeff(loc, state) : coeff;
  if (typeof raw === 'number') {
    return new Array<number>(N).fill(raw);
  }
  if (Array.isArray(raw)) {
    if (raw.length > 0 && Array.isArray(raw[0])) {
      // N×N matrix -> diagonal
      const mat = raw as number[][];
      return Array.from({ length: N }, (_, i) => Number(mat[i]?.[i] ?? defaultVal));
    }
    const arr = raw as number[];
    if (arr.length === N) return arr.slice();
    return new Array<number>(N).fill(Number(arr[0] ?? defaultVal));
  }
  return new Array<number>(N).fill(defaultVal);
}

/** Evaluate an `N × N` matrix coefficient (`a`, `d`, `m`, `q`) at `(loc, state)`. */
export function evalMatrixCoeff(
  coeff: PDECoeffValue | undefined,
  loc: PDELocation,
  state: PDEState,
  N: number,
  defaultVal = 0
): number[][] {
  const out: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
  if (coeff === undefined) {
    if (defaultVal !== 0) for (let i = 0; i < N; i++) out[i][i] = defaultVal;
    return out;
  }
  const raw = typeof coeff === 'function' ? coeff(loc, state) : coeff;
  if (typeof raw === 'number') {
    for (let i = 0; i < N; i++) out[i][i] = raw;
    return out;
  }
  if (Array.isArray(raw)) {
    if (raw.length > 0 && Array.isArray(raw[0])) {
      const mat = raw as number[][];
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) out[i][j] = Number(mat[i]?.[j] ?? 0);
      }
      return out;
    }
    const arr = raw as number[];
    if (arr.length === N) {
      for (let i = 0; i < N; i++) out[i][i] = arr[i];
      return out;
    }
    if (arr.length === N * N) {
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) out[i][j] = arr[i * N + j];
      }
      return out;
    }
    const v = arr[0] ?? defaultVal;
    for (let i = 0; i < N; i++) out[i][i] = v;
  }
  return out;
}

/** Evaluate 2-D diffusion tensor `[[c11, c12], [c21, c22]]` for equation `eq` (0-based). */
function evalDiffusionTensor2D(
  coeff: PDECoeffValue,
  loc: PDELocation,
  state: PDEState,
  N: number,
  eq: number
): [number, number, number, number] {
  const raw = typeof coeff === 'function' ? coeff(loc, state) : coeff;
  if (typeof raw === 'number') return [raw, 0, 0, raw];
  if (Array.isArray(raw)) {
    if (raw.length > 0 && Array.isArray(raw[0])) {
      const mat = raw as number[][];
      if (N === 1 && mat.length === 2 && mat[0].length === 2) {
        return [mat[0][0], mat[0][1], mat[1][0], mat[1][1]];
      }
      const v = Number(mat[eq]?.[eq] ?? mat[0]?.[0] ?? 1);
      return [v, 0, 0, v];
    }
    const arr = raw as number[];
    if (N === 1) {
      if (arr.length === 2) return [arr[0], 0, 0, arr[1]];
      if (arr.length === 3) return [arr[0], arr[1], arr[1], arr[2]];
      if (arr.length === 4) return [arr[0], arr[1], arr[2], arr[3]];
    }
    const v = arr[eq] ?? arr[0] ?? 1;
    return [v, 0, 0, v];
  }
  return [1, 0, 0, 1];
}

/** Assemble 2-D triangular volume + boundary edge matrices into accumulators. */
export function assemble2D(
  model: PDEModelView,
  mesh: FEMesh,
  K: SparseAccumulator,
  A: SparseAccumulator,
  M: SparseAccumulator,
  D: SparseAccumulator,
  F: number[],
  Q: SparseAccumulator,
  G: number[],
  currentU: readonly number[] | undefined,
  time: number
): void {
  const N = model.PDESystemSize;
  const nNodes = mesh.NumNodes;
  const nt = mesh.NumElements;
  const npe = mesh.NodesPerElement;
  const xs = mesh.Nodes[0];
  const ys = mesh.Nodes[1];
  const quadRule = mesh.GeometricOrder === 'quadratic' ? GAUSS_TRI_7 : GAUSS_TRI_3;

  // Cache per-subdomain coefficient assignments
  const coeffCache = new Map<number, PDECoefficientAssignment>();
  const getCoeff = (subId: number): PDECoefficientAssignment => {
    const cached = coeffCache.get(subId);
    if (cached) return cached;
    const found = findCoefficients(model, 'Face', subId) ?? {
      m: 0,
      d: 0,
      c: 1,
      a: 0,
      f: 0,
      conservativeConvection: false,
      RegionType: 'All' as const,
      RegionID: [],
    };
    coeffCache.set(subId, found);
    return found;
  };

  // Precompute 2-D elasticity constitutive matrix D_el if structural
  let dEl: [number, number, number] | null = null; // [D11, D12, D33]
  if (model.Elasticity && N === 2) {
    const { YoungsModulus: E, PoissonsRatio: nu, PlaneType } = model.Elasticity;
    if (PlaneType === 'planeStrain') {
      const fac = E / ((1 + nu) * (1 - 2 * nu));
      dEl = [fac * (1 - nu), fac * nu, fac * (0.5 * (1 - 2 * nu))];
    } else {
      const fac = E / (1 - nu * nu);
      dEl = [fac, fac * nu, fac * (0.5 * (1 - nu))];
    }
  }

  for (let e = 0; e < nt; e++) {
    const subId = mesh.ElementRegions[e] ?? 1;
    const coeff = getCoeff(subId);

    const nodes0 = new Array<number>(npe);
    for (let k = 0; k < npe; k++) nodes0[k] = mesh.Elements[k][e] - 1;

    const x0 = xs[nodes0[0]];
    const y0 = ys[nodes0[0]];
    const x1 = xs[nodes0[1]];
    const y1 = ys[nodes0[1]];
    const x2 = xs[nodes0[2]];
    const y2 = ys[nodes0[2]];
    const j11 = x1 - x0;
    const j12 = x2 - x0;
    const j21 = y1 - y0;
    const j22 = y2 - y0;
    const detJ = j11 * j22 - j12 * j21;
    const absDetJ = Math.abs(detJ);
    if (absDetJ < 1e-24) continue;
    const invDet = 1 / detJ;

    for (let qIdx = 0; qIdx < quadRule.length; qIdx++) {
      const qp = quadRule[qIdx];
      const wPhys = qp.w * absDetJ;
      const { N: phi, dNdXi, dNdEta } = triShapeFunctions(mesh.GeometricOrder, qp.xi, qp.eta);

      const dPhiDx = new Array<number>(npe);
      const dPhiDy = new Array<number>(npe);
      let xq = 0;
      let yq = 0;
      for (let i = 0; i < npe; i++) {
        xq += phi[i] * xs[nodes0[i]];
        yq += phi[i] * ys[nodes0[i]];
        dPhiDx[i] = (j22 * dNdXi[i] - j21 * dNdEta[i]) * invDet;
        dPhiDy[i] = (-j12 * dNdXi[i] + j11 * dNdEta[i]) * invDet;
      }

      // Interpolate current state if provided (for nonlinear coefficients)
      const uLoc = new Array<number>(N).fill(0);
      const uxLoc = new Array<number>(N).fill(0);
      const uyLoc = new Array<number>(N).fill(0);
      if (currentU) {
        for (let eq = 0; eq < N; eq++) {
          const off = eq * nNodes;
          let uVal = 0;
          let uxVal = 0;
          let uyVal = 0;
          for (let i = 0; i < npe; i++) {
            const val = currentU[off + nodes0[i]];
            uVal += phi[i] * val;
            uxVal += dPhiDx[i] * val;
            uyVal += dPhiDy[i] * val;
          }
          uLoc[eq] = uVal;
          uxLoc[eq] = uxVal;
          uyLoc[eq] = uyVal;
        }
      }

      const loc: PDELocation = { x: xq, y: yq, subdomain: subId };
      const st: PDEState = { u: uLoc, ux: uxLoc, uy: uyLoc, time };

      const aMat = evalMatrixCoeff(coeff.a, loc, st, N, 0);
      const mMat = evalMatrixCoeff(coeff.m, loc, st, N, 0);
      const dMat = evalMatrixCoeff(coeff.d, loc, st, N, 0);
      const fVec = evalScalarOrVectorCoeff(coeff.f, loc, st, N, 0);

      // Optional convection velocity vector
      let convVel: number[] | null = null;
      if (coeff.convection !== undefined) {
        convVel =
          typeof coeff.convection === 'function' ? coeff.convection(loc, st) : coeff.convection;
      }

      // Stiffness K: elasticity (coupled 2-D vector) vs diffusion tensor per equation
      if (dEl) {
        const [D11, D12, D33] = dEl;
        for (let i = 0; i < npe; i++) {
          const biX = dPhiDx[i];
          const biY = dPhiDy[i];
          const dofIx = nodes0[i];
          const dofIy = nNodes + nodes0[i];
          for (let j = 0; j < npe; j++) {
            const bjX = dPhiDx[j];
            const bjY = dPhiDy[j];
            const dofJx = nodes0[j];
            const dofJy = nNodes + nodes0[j];
            // K_xx = ∫ (D11 biX bjX + D33 biY bjY)
            K.add(dofIx, dofJx, wPhys * (D11 * biX * bjX + D33 * biY * bjY));
            // K_xy = ∫ (D12 biX bjY + D33 biY bjX)
            K.add(dofIx, dofJy, wPhys * (D12 * biX * bjY + D33 * biY * bjX));
            // K_yx = ∫ (D12 biY bjX + D33 biX bjY)
            K.add(dofIy, dofJx, wPhys * (D12 * biY * bjX + D33 * biX * bjY));
            // K_yy = ∫ (D11 biY bjY + D33 biX bjX)
            K.add(dofIy, dofJy, wPhys * (D11 * biY * bjY + D33 * biX * bjX));
          }
        }
      } else {
        for (let eq = 0; eq < N; eq++) {
          const [c11, c12, c21, c22] = evalDiffusionTensor2D(coeff.c, loc, st, N, eq);
          const off = eq * nNodes;
          for (let i = 0; i < npe; i++) {
            const row = off + nodes0[i];
            for (let j = 0; j < npe; j++) {
              const col = off + nodes0[j];
              const gradTerm =
                dPhiDx[i] * (c11 * dPhiDx[j] + c12 * dPhiDy[j]) +
                dPhiDy[i] * (c21 * dPhiDx[j] + c22 * dPhiDy[j]);
              if (gradTerm !== 0) K.add(row, col, wPhys * gradTerm);

              if (convVel) {
                const vx = convVel[0] ?? 0;
                const vy = convVel[1] ?? 0;
                // Non-conservative: ∫ (v · ∇u) φ_i ; Conservative: -∫ (v · ∇φ_i) u
                const convTerm = coeff.conservativeConvection
                  ? -(vx * dPhiDx[i] + vy * dPhiDy[i]) * phi[j]
                  : phi[i] * (vx * dPhiDx[j] + vy * dPhiDy[j]);
                if (convTerm !== 0) K.add(row, col, wPhys * convTerm);
              }
            }
          }
        }
      }

      // Reaction A, mass M, damping D, and load F
      for (let i = 0; i < npe; i++) {
        const pi = phi[i];
        for (let eqI = 0; eqI < N; eqI++) {
          const row = eqI * nNodes + nodes0[i];
          if (fVec[eqI] !== 0) F[row] += wPhys * pi * fVec[eqI];
          for (let eqJ = 0; eqJ < N; eqJ++) {
            const aij = aMat[eqI][eqJ];
            const mij = mMat[eqI][eqJ];
            const dij = dMat[eqI][eqJ];
            if (aij === 0 && mij === 0 && dij === 0) continue;
            for (let j = 0; j < npe; j++) {
              const col = eqJ * nNodes + nodes0[j];
              const pij = wPhys * pi * phi[j];
              if (aij !== 0) A.add(row, col, aij * pij);
              if (mij !== 0) M.add(row, col, mij * pij);
              if (dij !== 0) D.add(row, col, dij * pij);
            }
          }
        }
      }
    }
  }

  // Assemble Neumann / Robin / Radiation boundary edge contributions (Q, G)
  const edgeBCMap = new Map<number, PDEBoundaryCondition>();
  for (const bc of model.BoundaryConditions) {
    if (bc.RegionType === 'Edge' && (bc.Type === 'neumann' || bc.Type === 'mixed')) {
      for (const eid of bc.RegionID) edgeBCMap.set(eid, bc);
    }
  }

  if (edgeBCMap.size > 0) {
    for (const be of mesh.BoundaryEdges) {
      const bc = edgeBCMap.get(be.edgeID);
      if (!bc) continue;
      const n1 = be.n1 - 1;
      const n2 = be.n2 - 1;
      const edgeNodes0 = be.mid !== undefined ? [n1, n2, be.mid - 1] : [n1, n2];
      const dx = xs[n2] - xs[n1];
      const dy = ys[n2] - ys[n1];
      const len = Math.hypot(dx, dy);
      if (len < 1e-14) continue;
      // Outward normal (interior is on left when leftFace > 0, rightFace === 0)
      const signN = be.leftFace > 0 && be.rightFace === 0 ? 1 : -1;
      const nx = (signN * dy) / len;
      const ny = (-signN * dx) / len;
      const eqMask = bc.EquationIndex ? new Set(bc.EquationIndex) : null;

      for (const qp of GAUSS_1D_3) {
        const phi = edgeShapeFunctions(mesh.GeometricOrder, qp.xi);
        const wPhys = qp.w * len;
        let xq = 0;
        let yq = 0;
        for (let i = 0; i < edgeNodes0.length; i++) {
          xq += phi[i] * xs[edgeNodes0[i]];
          yq += phi[i] * ys[edgeNodes0[i]];
        }
        const uLoc = new Array<number>(N).fill(0);
        if (currentU) {
          for (let eq = 0; eq < N; eq++) {
            let s = 0;
            for (let i = 0; i < edgeNodes0.length; i++) {
              s += phi[i] * currentU[eq * nNodes + edgeNodes0[i]];
            }
            uLoc[eq] = s;
          }
        }
        const loc: PDELocation = { x: xq, y: yq, nx, ny };
        const st: PDEState = {
          u: uLoc,
          ux: new Array<number>(N).fill(0),
          uy: new Array<number>(N).fill(0),
          time,
        };
        const gVec = evalScalarOrVectorCoeff(bc.g, loc, st, N, 0);
        const qMat = evalMatrixCoeff(bc.q, loc, st, N, 0);

        // Optional linearized Stefan-Boltzmann radiation: ε σ (T^4 - T_amb^4)
        // Linearized around current T0: q_rad = 4 ε σ T0^3, g_rad = ε σ (3 T0^4 + T_amb^4)
        if (bc.Emissivity !== undefined && bc.AmbientTemperature !== undefined) {
          const eps = bc.Emissivity;
          const sigma = bc.StefanBoltzmannConstant ?? 5.670374419e-8;
          const tAmb = bc.AmbientTemperature;
          const t0 = currentU ? Math.max(1, uLoc[0]) : Math.max(1, tAmb);
          qMat[0][0] += 4 * eps * sigma * t0 * t0 * t0;
          gVec[0] += eps * sigma * (3 * t0 * t0 * t0 * t0 + tAmb * tAmb * tAmb * tAmb);
        }

        for (let i = 0; i < edgeNodes0.length; i++) {
          for (let eqI = 0; eqI < N; eqI++) {
            if (eqMask && !eqMask.has(eqI + 1)) continue;
            const row = eqI * nNodes + edgeNodes0[i];
            if (gVec[eqI] !== 0) G[row] += wPhys * phi[i] * gVec[eqI];
            for (let eqJ = 0; eqJ < N; eqJ++) {
              if (eqMask && !eqMask.has(eqJ + 1)) continue;
              const qij = qMat[eqI][eqJ];
              if (qij === 0) continue;
              for (let j = 0; j < edgeNodes0.length; j++) {
                const col = eqJ * nNodes + edgeNodes0[j];
                Q.add(row, col, wPhys * qij * phi[i] * phi[j]);
              }
            }
          }
        }
      }
    }
  }
}
