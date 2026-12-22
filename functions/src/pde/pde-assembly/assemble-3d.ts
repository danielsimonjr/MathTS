/**
 * 3-D P1/P2 tetrahedral finite-element assembly (volume stiffness, mass,
 * damping, convection, 3-D isotropic linear elasticity, load, and 2-D boundary
 * triangle face Neumann/Robin/radiation integration).
 *
 * @packageDocumentation
 */

import {
  GAUSS_TET_14,
  GAUSS_TET_4,
  GAUSS_TRI_3,
  tetShapeFunctions,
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
import { triangleArea3D } from '../pde-geometry/geometry-base.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { findCoefficients, type PDEModelView } from '../pde-model/model-views.js';
import { evalMatrixCoeff, evalScalarOrVectorCoeff } from './assemble-2d.js';

/** Evaluate 3-D diffusion tensor `3 × 3` for equation `eq`. */
function evalDiffusionTensor3D(
  coeff: PDECoeffValue,
  loc: PDELocation,
  state: PDEState,
  N: number,
  eq: number
): number[][] {
  const raw = typeof coeff === 'function' ? coeff(loc, state) : coeff;
  if (typeof raw === 'number') {
    return [
      [raw, 0, 0],
      [0, raw, 0],
      [0, 0, raw],
    ];
  }
  if (Array.isArray(raw)) {
    if (raw.length > 0 && Array.isArray(raw[0])) {
      const mat = raw as number[][];
      if (N === 1 && mat.length === 3 && mat[0].length === 3) return mat;
      const v = Number(mat[eq]?.[eq] ?? mat[0]?.[0] ?? 1);
      return [
        [v, 0, 0],
        [0, v, 0],
        [0, 0, v],
      ];
    }
    const arr = raw as number[];
    if (N === 1 && arr.length === 3) {
      return [
        [arr[0], 0, 0],
        [0, arr[1], 0],
        [0, 0, arr[2]],
      ];
    }
    const v = arr[eq] ?? arr[0] ?? 1;
    return [
      [v, 0, 0],
      [0, v, 0],
      [0, 0, v],
    ];
  }
  return [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ];
}

/** Assemble 3-D tetrahedral volume and boundary face matrices into accumulators. */
export function assemble3D(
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
  const zs = mesh.Nodes[2];
  const quadRule = mesh.GeometricOrder === 'quadratic' ? GAUSS_TET_14 : GAUSS_TET_4;

  const coeffCache = new Map<number, PDECoefficientAssignment>();
  const getCoeff = (cellId: number): PDECoefficientAssignment => {
    const cached = coeffCache.get(cellId);
    if (cached) return cached;
    const found = findCoefficients(model, 'Cell', cellId) ?? {
      m: 0,
      d: 0,
      c: 1,
      a: 0,
      f: 0,
      conservativeConvection: false,
      RegionType: 'All' as const,
      RegionID: [],
    };
    coeffCache.set(cellId, found);
    return found;
  };

  // Precompute 3-D Lamé parameters for linear isotropic elasticity (N = 3)
  let lame: { lam: number; mu: number; lam2mu: number } | null = null;
  if (model.Elasticity && N === 3) {
    const { YoungsModulus: E, PoissonsRatio: nu } = model.Elasticity;
    const mu = E / (2 * (1 + nu));
    const lam = (E * nu) / ((1 + nu) * (1 - 2 * nu));
    lame = { lam, mu, lam2mu: lam + 2 * mu };
  }

  for (let e = 0; e < nt; e++) {
    const cellId = mesh.ElementRegions[e] ?? 1;
    const coeff = getCoeff(cellId);

    const nodes0 = new Array<number>(npe);
    for (let k = 0; k < npe; k++) nodes0[k] = mesh.Elements[k][e] - 1;

    const i0 = nodes0[0];
    const i1 = nodes0[1];
    const i2 = nodes0[2];
    const i3 = nodes0[3];

    const a11 = xs[i1] - xs[i0];
    const a12 = xs[i2] - xs[i0];
    const a13 = xs[i3] - xs[i0];
    const a21 = ys[i1] - ys[i0];
    const a22 = ys[i2] - ys[i0];
    const a23 = ys[i3] - ys[i0];
    const a31 = zs[i1] - zs[i0];
    const a32 = zs[i2] - zs[i0];
    const a33 = zs[i3] - zs[i0];

    const c11 = a22 * a33 - a23 * a32;
    const c12 = -(a21 * a33 - a23 * a31);
    const c13 = a21 * a32 - a22 * a31;
    const c21 = -(a12 * a33 - a13 * a32);
    const c22 = a11 * a33 - a13 * a31;
    const c23 = -(a11 * a32 - a12 * a31);
    const c31 = a12 * a23 - a13 * a22;
    const c32 = -(a11 * a23 - a13 * a21);
    const c33 = a11 * a22 - a12 * a21;
    const detJ = a11 * c11 + a12 * c12 + a13 * c13;
    const absDetJ = Math.abs(detJ);
    if (absDetJ < 1e-24) continue;
    const invDet = 1 / detJ;

    for (let qIdx = 0; qIdx < quadRule.length; qIdx++) {
      const qp = quadRule[qIdx];
      const wPhys = qp.w * absDetJ;
      const {
        N: phi,
        dNdXi,
        dNdEta,
        dNdZeta,
      } = tetShapeFunctions(mesh.GeometricOrder, qp.xi, qp.eta, qp.zeta);

      const dPhiDx = new Array<number>(npe);
      const dPhiDy = new Array<number>(npe);
      const dPhiDz = new Array<number>(npe);
      let xq = 0;
      let yq = 0;
      let zq = 0;
      for (let i = 0; i < npe; i++) {
        xq += phi[i] * xs[nodes0[i]];
        yq += phi[i] * ys[nodes0[i]];
        zq += phi[i] * zs[nodes0[i]];
        dPhiDx[i] = (c11 * dNdXi[i] + c12 * dNdEta[i] + c13 * dNdZeta[i]) * invDet;
        dPhiDy[i] = (c21 * dNdXi[i] + c22 * dNdEta[i] + c23 * dNdZeta[i]) * invDet;
        dPhiDz[i] = (c31 * dNdXi[i] + c32 * dNdEta[i] + c33 * dNdZeta[i]) * invDet;
      }

      const uLoc = new Array<number>(N).fill(0);
      const uxLoc = new Array<number>(N).fill(0);
      const uyLoc = new Array<number>(N).fill(0);
      const uzLoc = new Array<number>(N).fill(0);
      if (currentU) {
        for (let eq = 0; eq < N; eq++) {
          const off = eq * nNodes;
          let uv = 0;
          let uxv = 0;
          let uyv = 0;
          let uzv = 0;
          for (let i = 0; i < npe; i++) {
            const val = currentU[off + nodes0[i]];
            uv += phi[i] * val;
            uxv += dPhiDx[i] * val;
            uyv += dPhiDy[i] * val;
            uzv += dPhiDz[i] * val;
          }
          uLoc[eq] = uv;
          uxLoc[eq] = uxv;
          uyLoc[eq] = uyv;
          uzLoc[eq] = uzv;
        }
      }

      const loc: PDELocation = { x: xq, y: yq, z: zq, subdomain: cellId };
      const st: PDEState = { u: uLoc, ux: uxLoc, uy: uyLoc, uz: uzLoc, time };

      const aMat = evalMatrixCoeff(coeff.a, loc, st, N, 0);
      const mMat = evalMatrixCoeff(coeff.m, loc, st, N, 0);
      const dMat = evalMatrixCoeff(coeff.d, loc, st, N, 0);
      const fVec = evalScalarOrVectorCoeff(coeff.f, loc, st, N, 0);

      let convVel: number[] | null = null;
      if (coeff.convection !== undefined) {
        convVel =
          typeof coeff.convection === 'function' ? coeff.convection(loc, st) : coeff.convection;
      }

      if (lame) {
        const { lam, mu, lam2mu } = lame;
        for (let i = 0; i < npe; i++) {
          const gxI = dPhiDx[i];
          const gyI = dPhiDy[i];
          const gzI = dPhiDz[i];
          const r0 = nodes0[i];
          const r1 = nNodes + nodes0[i];
          const r2 = 2 * nNodes + nodes0[i];
          for (let j = 0; j < npe; j++) {
            const gxJ = dPhiDx[j];
            const gyJ = dPhiDy[j];
            const gzJ = dPhiDz[j];
            const c0 = nodes0[j];
            const c1 = nNodes + nodes0[j];
            const c2 = 2 * nNodes + nodes0[j];

            K.add(r0, c0, wPhys * (lam2mu * gxI * gxJ + mu * (gyI * gyJ + gzI * gzJ)));
            K.add(r0, c1, wPhys * (lam * gxI * gyJ + mu * gyI * gxJ));
            K.add(r0, c2, wPhys * (lam * gxI * gzJ + mu * gzI * gxJ));

            K.add(r1, c0, wPhys * (lam * gyI * gxJ + mu * gxI * gyJ));
            K.add(r1, c1, wPhys * (lam2mu * gyI * gyJ + mu * (gxI * gxJ + gzI * gzJ)));
            K.add(r1, c2, wPhys * (lam * gyI * gzJ + mu * gzI * gyJ));

            K.add(r2, c0, wPhys * (lam * gzI * gxJ + mu * gxI * gzJ));
            K.add(r2, c1, wPhys * (lam * gzI * gyJ + mu * gyI * gzJ));
            K.add(r2, c2, wPhys * (lam2mu * gzI * gzJ + mu * (gxI * gxJ + gyI * gyJ)));
          }
        }
      } else {
        for (let eq = 0; eq < N; eq++) {
          const C = evalDiffusionTensor3D(coeff.c, loc, st, N, eq);
          const off = eq * nNodes;
          for (let i = 0; i < npe; i++) {
            const row = off + nodes0[i];
            for (let j = 0; j < npe; j++) {
              const col = off + nodes0[j];
              const gDot =
                dPhiDx[i] * (C[0][0] * dPhiDx[j] + C[0][1] * dPhiDy[j] + C[0][2] * dPhiDz[j]) +
                dPhiDy[i] * (C[1][0] * dPhiDx[j] + C[1][1] * dPhiDy[j] + C[1][2] * dPhiDz[j]) +
                dPhiDz[i] * (C[2][0] * dPhiDx[j] + C[2][1] * dPhiDy[j] + C[2][2] * dPhiDz[j]);
              if (gDot !== 0) K.add(row, col, wPhys * gDot);

              if (convVel) {
                const vx = convVel[0] ?? 0;
                const vy = convVel[1] ?? 0;
                const vz = convVel[2] ?? 0;
                const convTerm = coeff.conservativeConvection
                  ? -(vx * dPhiDx[i] + vy * dPhiDy[i] + vz * dPhiDz[i]) * phi[j]
                  : phi[i] * (vx * dPhiDx[j] + vy * dPhiDy[j] + vz * dPhiDz[j]);
                if (convTerm !== 0) K.add(row, col, wPhys * convTerm);
              }
            }
          }
        }
      }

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

  // Assemble Neumann / Robin / Radiation boundary triangle face contributions
  const faceBCMap = new Map<number, PDEBoundaryCondition>();
  for (const bc of model.BoundaryConditions) {
    if (bc.RegionType === 'Face' && (bc.Type === 'neumann' || bc.Type === 'mixed')) {
      for (const fid of bc.RegionID) faceBCMap.set(fid, bc);
    }
  }

  if (faceBCMap.size > 0) {
    for (const bf of mesh.BoundaryFaces) {
      const bc = faceBCMap.get(bf.faceID);
      if (!bc) continue;
      const fNodes0 = bf.midNodes
        ? [
            bf.nodes[0] - 1,
            bf.nodes[1] - 1,
            bf.nodes[2] - 1,
            bf.midNodes[0] - 1,
            bf.midNodes[1] - 1,
            bf.midNodes[2] - 1,
          ]
        : [bf.nodes[0] - 1, bf.nodes[1] - 1, bf.nodes[2] - 1];
      const pa = [xs[fNodes0[0]], ys[fNodes0[0]], zs[fNodes0[0]]];
      const pb = [xs[fNodes0[1]], ys[fNodes0[1]], zs[fNodes0[1]]];
      const pc = [xs[fNodes0[2]], ys[fNodes0[2]], zs[fNodes0[2]]];
      const area = triangleArea3D(pa, pb, pc);
      if (area < 1e-16) continue;
      const e1x = pb[0] - pa[0];
      const e1y = pb[1] - pa[1];
      const e1z = pb[2] - pa[2];
      const e2x = pc[0] - pa[0];
      const e2y = pc[1] - pa[1];
      const e2z = pc[2] - pa[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const nLen = Math.hypot(nx, ny, nz);
      if (nLen > 0) {
        nx /= nLen;
        ny /= nLen;
        nz /= nLen;
      }
      const eqMask = bc.EquationIndex ? new Set(bc.EquationIndex) : null;

      for (const qp of GAUSS_TRI_3) {
        const { N: phi } = triShapeFunctions(mesh.GeometricOrder, qp.xi, qp.eta);
        const wPhys = qp.w * 2 * area;
        let xq = 0;
        let yq = 0;
        let zq = 0;
        for (let i = 0; i < fNodes0.length; i++) {
          xq += phi[i] * xs[fNodes0[i]];
          yq += phi[i] * ys[fNodes0[i]];
          zq += phi[i] * zs[fNodes0[i]];
        }
        const uLoc = new Array<number>(N).fill(0);
        if (currentU) {
          for (let eq = 0; eq < N; eq++) {
            let s = 0;
            for (let i = 0; i < fNodes0.length; i++) {
              s += phi[i] * currentU[eq * nNodes + fNodes0[i]];
            }
            uLoc[eq] = s;
          }
        }
        const loc: PDELocation = { x: xq, y: yq, z: zq, nx, ny, nz };
        const st: PDEState = {
          u: uLoc,
          ux: new Array<number>(N).fill(0),
          uy: new Array<number>(N).fill(0),
          uz: new Array<number>(N).fill(0),
          time,
        };
        const gVec = evalScalarOrVectorCoeff(bc.g, loc, st, N, 0);
        const qMat = evalMatrixCoeff(bc.q, loc, st, N, 0);

        if (bc.Emissivity !== undefined && bc.AmbientTemperature !== undefined) {
          const eps = bc.Emissivity;
          const sigma = bc.StefanBoltzmannConstant ?? 5.670374419e-8;
          const tAmb = bc.AmbientTemperature;
          const t0 = currentU ? Math.max(1, uLoc[0]) : Math.max(1, tAmb);
          qMat[0][0] += 4 * eps * sigma * t0 * t0 * t0;
          gVec[0] += eps * sigma * (3 * t0 * t0 * t0 * t0 + tAmb * tAmb * tAmb * tAmb);
        }

        for (let i = 0; i < fNodes0.length; i++) {
          for (let eqI = 0; eqI < N; eqI++) {
            if (eqMask && !eqMask.has(eqI + 1)) continue;
            const row = eqI * nNodes + fNodes0[i];
            if (gVec[eqI] !== 0) G[row] += wPhys * phi[i] * gVec[eqI];
            for (let eqJ = 0; eqJ < N; eqJ++) {
              if (eqMask && !eqMask.has(eqJ + 1)) continue;
              const qij = qMat[eqI][eqJ];
              if (qij === 0) continue;
              for (let j = 0; j < fNodes0.length; j++) {
                const col = eqJ * nNodes + fNodes0[j];
                Q.add(row, col, wPhys * qij * phi[i] * phi[j]);
              }
            }
          }
        }
      }
    }
  }
}
