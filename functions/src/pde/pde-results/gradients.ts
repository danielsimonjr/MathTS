/**
 * Gradient (`evaluateGradient`) and c-weighted flux (`evaluateCGradient`)
 * computation on 2-D triangular (P1/P2) and 3-D tetrahedral (P1/P2) meshes.
 *
 * Uses exact shape-function Jacobian inversion on each element and
 * area/volume-weighted nodal averaging for nodal gradient recovery (exact for
 * affine/linear fields).
 *
 * @packageDocumentation
 */

import type { PDECoeffValue, PDELocation, PDEState } from '../pde-core/types.js';
import { tetShapeFunctions, triShapeFunctions } from '../pde-core/quadrature.js';
import { FEMesh, tetSignedVolume3D, triSignedArea2D } from '../pde-mesh/fe-mesh.js';
import { buildMeshLocator, type InterpolatablePDEResult } from './interpolation.js';

/** Result returned by {@link evaluateGradient} and {@link evaluateCGradient}. */
export interface PDEGradientResult {
  /** x-component of gradient (`∂u/∂x` or `(c ∇u)_x`). */
  ux: number[];
  /** y-component of gradient (`∂u/∂y` or `(c ∇u)_y`). */
  uy: number[];
  /** z-component of gradient (present for 3-D meshes). */
  uz?: number[];
}

/**
 * Compute exact physical gradient `[du/dx, du/dy]` on 2-D element `e` at
 * reference coordinates `(xi, eta)`.
 */
export function elementGradient2D(
  mesh: FEMesh,
  u: readonly number[],
  elemIdx: number,
  xi = 1 / 3,
  eta = 1 / 3
): [number, number] {
  const xs = mesh.Nodes[0];
  const ys = mesh.Nodes[1];
  const i0 = mesh.Elements[0][elemIdx] - 1;
  const i1 = mesh.Elements[1][elemIdx] - 1;
  const i2 = mesh.Elements[2][elemIdx] - 1;
  const j11 = xs[i1] - xs[i0];
  const j12 = xs[i2] - xs[i0];
  const j21 = ys[i1] - ys[i0];
  const j22 = ys[i2] - ys[i0];
  const det = j11 * j22 - j12 * j21;
  if (Math.abs(det) < 1e-24) return [0, 0];
  const invDet = 1 / det;

  const { dNdXi, dNdEta } = triShapeFunctions(mesh.GeometricOrder, xi, eta);
  let dUdXi = 0;
  let dUdEta = 0;
  for (let k = 0; k < dNdXi.length; k++) {
    const val = u[mesh.Elements[k][elemIdx] - 1];
    dUdXi += dNdXi[k] * val;
    dUdEta += dNdEta[k] * val;
  }
  // J^T * grad_x = grad_xi => grad_x = J^{-T} * grad_xi
  const ux = (j22 * dUdXi - j21 * dUdEta) * invDet;
  const uy = (-j12 * dUdXi + j11 * dUdEta) * invDet;
  return [ux, uy];
}

/**
 * Compute exact physical gradient `[du/dx, du/dy, du/dz]` on 3-D tetrahedron
 * `e` at reference coordinates `(xi, eta, zeta)`.
 */
export function elementGradient3D(
  mesh: FEMesh,
  u: readonly number[],
  elemIdx: number,
  xi = 0.25,
  eta = 0.25,
  zeta = 0.25
): [number, number, number] {
  const xs = mesh.Nodes[0];
  const ys = mesh.Nodes[1];
  const zs = mesh.Nodes[2];
  const i0 = mesh.Elements[0][elemIdx] - 1;
  const i1 = mesh.Elements[1][elemIdx] - 1;
  const i2 = mesh.Elements[2][elemIdx] - 1;
  const i3 = mesh.Elements[3][elemIdx] - 1;

  // Columns of J = [p1-p0, p2-p0, p3-p0]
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
  const det = a11 * c11 + a12 * c12 + a13 * c13;
  if (Math.abs(det) < 1e-24) return [0, 0, 0];
  const invDet = 1 / det;

  const { dNdXi, dNdEta, dNdZeta } = tetShapeFunctions(mesh.GeometricOrder, xi, eta, zeta);
  let dXi = 0;
  let dEta = 0;
  let dZeta = 0;
  for (let k = 0; k < dNdXi.length; k++) {
    const val = u[mesh.Elements[k][elemIdx] - 1];
    dXi += dNdXi[k] * val;
    dEta += dNdEta[k] * val;
    dZeta += dNdZeta[k] * val;
  }
  // J^{-T} = (1/det) * Cof(J) (row-indexed cofactors c_ij)
  const ux = (c11 * dXi + c12 * dEta + c13 * dZeta) * invDet;
  const uy = (c21 * dXi + c22 * dEta + c23 * dZeta) * invDet;
  const uz = (c31 * dXi + c32 * dEta + c33 * dZeta) * invDet;
  return [ux, uy, uz];
}

/**
 * Recover nodal gradients `(ux, uy, uz?)` across all mesh nodes by area/volume
 * weighted averaging of incident element gradients.
 */
export function computeNodalGradients(mesh: FEMesh, u: readonly number[]): PDEGradientResult {
  const nNodes = mesh.NumNodes;
  const nt = mesh.NumElements;
  const dim = mesh.Dimension;
  const ux = new Array<number>(nNodes).fill(0);
  const uy = new Array<number>(nNodes).fill(0);
  const uz = dim === 3 ? new Array<number>(nNodes).fill(0) : undefined;
  const weights = new Array<number>(nNodes).fill(0);

  if (dim === 2) {
    const xs = mesh.Nodes[0];
    const ys = mesh.Nodes[1];
    // Reference coords of the 3 (or 6) nodes in a triangle
    const refCoords: Array<[number, number]> =
      mesh.GeometricOrder === 'quadratic'
        ? [
            [0, 0],
            [1, 0],
            [0, 1],
            [0.5, 0],
            [0.5, 0.5],
            [0, 0.5],
          ]
        : [
            [0, 0],
            [1, 0],
            [0, 1],
          ];
    for (let e = 0; e < nt; e++) {
      const i0 = mesh.Elements[0][e] - 1;
      const i1 = mesh.Elements[1][e] - 1;
      const i2 = mesh.Elements[2][e] - 1;
      const w = Math.abs(triSignedArea2D(xs[i0], ys[i0], xs[i1], ys[i1], xs[i2], ys[i2]));
      if (w <= 0) continue;
      if (mesh.GeometricOrder === 'linear') {
        const [gx, gy] = elementGradient2D(mesh, u, e);
        for (const idx of [i0, i1, i2]) {
          ux[idx] += w * gx;
          uy[idx] += w * gy;
          weights[idx] += w;
        }
      } else {
        for (let k = 0; k < refCoords.length; k++) {
          const idx = mesh.Elements[k][e] - 1;
          const [gx, gy] = elementGradient2D(mesh, u, e, refCoords[k][0], refCoords[k][1]);
          ux[idx] += w * gx;
          uy[idx] += w * gy;
          weights[idx] += w;
        }
      }
    }
    for (let i = 0; i < nNodes; i++) {
      if (weights[i] > 0) {
        ux[i] /= weights[i];
        uy[i] /= weights[i];
      }
    }
    return { ux, uy };
  }

  // 3-D
  const refTet: Array<[number, number, number]> =
    mesh.GeometricOrder === 'quadratic'
      ? [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
          [0.5, 0, 0],
          [0.5, 0.5, 0],
          [0, 0.5, 0],
          [0, 0, 0.5],
          [0.5, 0, 0.5],
          [0, 0.5, 0.5],
        ]
      : [
          [0, 0, 0],
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ];
  for (let e = 0; e < nt; e++) {
    const p0 = mesh.nodeCoords(mesh.Elements[0][e]);
    const p1 = mesh.nodeCoords(mesh.Elements[1][e]);
    const p2 = mesh.nodeCoords(mesh.Elements[2][e]);
    const p3 = mesh.nodeCoords(mesh.Elements[3][e]);
    const w = Math.abs(tetSignedVolume3D(p0, p1, p2, p3));
    if (w <= 0) continue;
    if (mesh.GeometricOrder === 'linear') {
      const [gx, gy, gz] = elementGradient3D(mesh, u, e);
      for (let k = 0; k < 4; k++) {
        const idx = mesh.Elements[k][e] - 1;
        ux[idx] += w * gx;
        uy[idx] += w * gy;
        uz![idx] += w * gz;
        weights[idx] += w;
      }
    } else {
      for (let k = 0; k < refTet.length; k++) {
        const idx = mesh.Elements[k][e] - 1;
        const [gx, gy, gz] = elementGradient3D(
          mesh,
          u,
          e,
          refTet[k][0],
          refTet[k][1],
          refTet[k][2]
        );
        ux[idx] += w * gx;
        uy[idx] += w * gy;
        uz![idx] += w * gz;
        weights[idx] += w;
      }
    }
  }
  for (let i = 0; i < nNodes; i++) {
    if (weights[i] > 0) {
      ux[i] /= weights[i];
      uy[i] /= weights[i];
      uz![i] /= weights[i];
    }
  }
  return { ux, uy, uz };
}

/** Result interface extended with optional `c` coefficient for `evaluateCGradient`. */
export interface GradientPDEResult extends InterpolatablePDEResult {
  readonly CoefficientC?: PDECoeffValue;
  readonly SolutionTimes?: number[];
}

function isGradientResult(x: unknown): x is GradientPDEResult {
  return (
    typeof x === 'object' &&
    x !== null &&
    'Mesh' in x &&
    'getNodalVector' in x &&
    typeof (x as { getNodalVector: unknown }).getNodalVector === 'function'
  );
}

/**
 * Evaluate the spatial gradient `∇u = (∂u/∂x, ∂u/∂y, ∂u/∂z?)` of a PDE result
 * at mesh nodes (when `xq` is omitted) or at query point(s) `(xq, yq, zq?)`
 * (MATLAB `evaluateGradient`).
 */
export function evaluateGradient(
  results: GradientPDEResult,
  xq?: number | number[],
  yq?: number | number[],
  zqOrEq?: number | number[],
  eqOrStep?: number,
  stepIdx?: number
): PDEGradientResult {
  if (!isGradientResult(results)) {
    throw new TypeError(
      'evaluateGradient: first argument must be StationaryResults, TimeDependentResults, or EigenResults'
    );
  }
  const mesh = results.Mesh;
  const dim = mesh.Dimension;

  // Whole-mesh nodal gradient when no coordinates are provided
  if (xq === undefined) {
    const nodal = results.getNodalVector(1, 1);
    return computeNodalGradients(mesh, nodal);
  }

  let zq: number | number[] | undefined;
  let eq1 = 1;
  let step1 = 1;
  if (dim === 3) {
    zq = zqOrEq;
    eq1 = eqOrStep ?? 1;
    step1 = stepIdx ?? 1;
  } else if (typeof zqOrEq === 'number') {
    eq1 = zqOrEq;
    step1 = eqOrStep ?? 1;
  } else if (typeof eqOrStep === 'number') {
    step1 = eqOrStep;
  }

  const xArr = typeof xq === 'number' ? [xq] : xq;
  const yArr = typeof yq === 'number' ? [yq] : yq;
  if (!Array.isArray(xArr) || !Array.isArray(yArr) || xArr.length !== yArr.length) {
    throw new TypeError('evaluateGradient: xq and yq must be numbers or equal-length arrays');
  }
  const zArr =
    dim === 3
      ? typeof zq === 'number'
        ? [zq]
        : Array.isArray(zq) && zq.length === xArr.length
          ? zq
          : (() => {
              throw new TypeError('evaluateGradient: 3-D mesh requires zq matching xq/yq');
            })()
      : null;

  const u = results.getNodalVector(eq1, step1);
  const locator = buildMeshLocator(mesh);
  let nodalCache: PDEGradientResult | null = null;
  const getNodal = (): PDEGradientResult => {
    if (!nodalCache) nodalCache = computeNodalGradients(mesh, u);
    return nodalCache;
  };
  const nq = xArr.length;
  const ux = new Array<number>(nq);
  const uy = new Array<number>(nq);
  const uz = dim === 3 ? new Array<number>(nq) : undefined;
  const bTol = 1e-8;

  for (let i = 0; i < nq; i++) {
    const hit = locator.locate(xArr[i], yArr[i], zArr ? zArr[i] : 0);
    if (!hit) {
      ux[i] = NaN;
      uy[i] = NaN;
      if (uz) uz[i] = NaN;
    } else if (dim === 2) {
      const l0 = 1 - hit.xi - hit.eta;
      const onVertex =
        (hit.xi < bTol && hit.eta < bTol) ||
        (Math.abs(hit.xi - 1) < bTol && hit.eta < bTol) ||
        (hit.xi < bTol && Math.abs(hit.eta - 1) < bTol);
      if (onVertex) {
        const cornerIdx = l0 > 0.5 ? 0 : hit.xi > 0.5 ? 1 : 2;
        const nid0 = mesh.Elements[cornerIdx][hit.elem] - 1;
        const ng = getNodal();
        ux[i] = ng.ux[nid0];
        uy[i] = ng.uy[nid0];
      } else {
        const [gx, gy] = elementGradient2D(mesh, u, hit.elem, hit.xi, hit.eta);
        ux[i] = gx;
        uy[i] = gy;
      }
    } else {
      const l0 = 1 - hit.xi - hit.eta - hit.zeta;
      const onVertex =
        l0 > 1 - bTol || hit.xi > 1 - bTol || hit.eta > 1 - bTol || hit.zeta > 1 - bTol;
      if (onVertex) {
        const cornerIdx = l0 > 0.5 ? 0 : hit.xi > 0.5 ? 1 : hit.eta > 0.5 ? 2 : 3;
        const nid0 = mesh.Elements[cornerIdx][hit.elem] - 1;
        const ng = getNodal();
        ux[i] = ng.ux[nid0];
        uy[i] = ng.uy[nid0];
        uz![i] = ng.uz![nid0];
      } else {
        const [gx, gy, gz] = elementGradient3D(mesh, u, hit.elem, hit.xi, hit.eta, hit.zeta);
        ux[i] = gx;
        uy[i] = gy;
        uz![i] = gz;
      }
    }
  }
  return dim === 3 ? { ux, uy, uz } : { ux, uy };
}

/** Apply scalar or anisotropic tensor `c` to gradient vector `(gx, gy, gz?)`. */
function applyDiffusionTensor(
  cVal: number | number[] | number[][],
  gx: number,
  gy: number,
  gz: number,
  dim: 2 | 3
): [number, number, number] {
  if (typeof cVal === 'number') {
    return [cVal * gx, cVal * gy, cVal * gz];
  }
  if (Array.isArray(cVal) && cVal.length > 0 && Array.isArray(cVal[0])) {
    const mat = cVal as number[][];
    if (dim === 2 && mat.length >= 2) {
      return [mat[0][0] * gx + mat[0][1] * gy, mat[1][0] * gx + mat[1][1] * gy, 0];
    }
    if (dim === 3 && mat.length >= 3) {
      return [
        mat[0][0] * gx + mat[0][1] * gy + mat[0][2] * gz,
        mat[1][0] * gx + mat[1][1] * gy + mat[1][2] * gz,
        mat[2][0] * gx + mat[2][1] * gy + mat[2][2] * gz,
      ];
    }
  }
  if (Array.isArray(cVal)) {
    const arr = cVal as number[];
    if (dim === 2) {
      if (arr.length === 2) return [arr[0] * gx, arr[1] * gy, 0];
      if (arr.length === 3) return [arr[0] * gx + arr[1] * gy, arr[1] * gx + arr[2] * gy, 0];
      if (arr.length === 4) return [arr[0] * gx + arr[1] * gy, arr[2] * gx + arr[3] * gy, 0];
      return [(arr[0] ?? 1) * gx, (arr[0] ?? 1) * gy, 0];
    }
    if (arr.length === 3) return [arr[0] * gx, arr[1] * gy, arr[2] * gz];
    if (arr.length === 9) {
      return [
        arr[0] * gx + arr[1] * gy + arr[2] * gz,
        arr[3] * gx + arr[4] * gy + arr[5] * gz,
        arr[6] * gx + arr[7] * gy + arr[8] * gz,
      ];
    }
    return [(arr[0] ?? 1) * gx, (arr[0] ?? 1) * gy, (arr[0] ?? 1) * gz];
  }
  return [gx, gy, gz];
}

/**
 * Evaluate the c-weighted flux `c ∇u` of a PDE result at mesh nodes or query
 * point(s) `(xq, yq, zq?)` (MATLAB `evaluateCGradient`).
 *
 * Uses the `c` coefficient stored on `results` (default `1`), supporting scalar,
 * diagonal, symmetric/full anisotropic tensor, and spatially-varying callback `c`.
 */
export function evaluateCGradient(
  results: GradientPDEResult,
  xq?: number | number[],
  yq?: number | number[],
  zqOrEq?: number | number[],
  eqOrStep?: number,
  stepIdx?: number
): PDEGradientResult {
  if (!isGradientResult(results)) {
    throw new TypeError(
      'evaluateCGradient: first argument must be StationaryResults, TimeDependentResults, or EigenResults'
    );
  }
  const grad = evaluateGradient(results, xq, yq, zqOrEq, eqOrStep, stepIdx);
  const mesh = results.Mesh;
  const dim = mesh.Dimension;
  const cSpec: PDECoeffValue = results.CoefficientC ?? 1;

  const xs = xq === undefined ? mesh.Nodes[0] : typeof xq === 'number' ? [xq] : xq;
  const ys = xq === undefined ? mesh.Nodes[1] : typeof yq === 'number' ? [yq] : (yq as number[]);
  const zs =
    dim === 3
      ? xq === undefined
        ? mesh.Nodes[2]
        : typeof zqOrEq === 'number'
          ? [zqOrEq]
          : (zqOrEq as number[])
      : null;

  const n = grad.ux.length;
  const cux = new Array<number>(n);
  const cuy = new Array<number>(n);
  const cuz = dim === 3 ? new Array<number>(n) : undefined;
  const nodal = results.getNodalVector(1, 1);

  for (let i = 0; i < n; i++) {
    const gx = grad.ux[i];
    const gy = grad.uy[i];
    const gz = grad.uz ? grad.uz[i] : 0;
    if (!Number.isFinite(gx) || !Number.isFinite(gy) || (dim === 3 && !Number.isFinite(gz))) {
      cux[i] = NaN;
      cuy[i] = NaN;
      if (cuz) cuz[i] = NaN;
      continue;
    }
    let cEval: number | number[] | number[][];
    if (typeof cSpec === 'function') {
      const loc: PDELocation =
        dim === 3 ? { x: xs[i], y: ys[i], z: zs![i] } : { x: xs[i], y: ys[i] };
      const st: PDEState = {
        u: [xq === undefined ? nodal[i] : 0],
        ux: [gx],
        uy: [gy],
        uz: dim === 3 ? [gz] : undefined,
        time: 0,
      };
      cEval = cSpec(loc, st);
    } else {
      cEval = cSpec;
    }
    const [fx, fy, fz] = applyDiffusionTensor(cEval, gx, gy, gz, dim);
    cux[i] = fx;
    cuy[i] = fy;
    if (cuz) cuz[i] = fz;
  }

  return dim === 3 ? { ux: cux, uy: cuy, uz: cuz } : { ux: cux, uy: cuy };
}
