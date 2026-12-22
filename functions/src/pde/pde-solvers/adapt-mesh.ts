/**
 * Adaptive 2-D finite-element mesh refinement and solver ({@link adaptmesh},
 * MATLAB `adaptmesh`).
 *
 * Implements the standard SOLVE -> ESTIMATE -> MARK -> REFINE adaptive FEM loop:
 * 1. Solve stationary elliptic PDE on current P1 triangular mesh.
 * 2. Estimate a posteriori error indicator `η_K` per triangle from interior
 *    gradient-jump flux residuals across shared edges and element area scaling.
 * 3. Mark elements via Dörfler bulk marking (`∑_{K ∈ M} η_K² >= θ² ∑_K η_K²`).
 * 4. Refine marked elements using conforming red-green subdivision (`refineMesh2D`).
 *
 * @packageDocumentation
 */

import type { PDEAdaptOptions, PDECoefficientsOptions } from '../pde-core/types.js';
import { assertPositiveInt, assertPositiveNumber } from '../pde-core/validation.js';
import { evalScalarOrVectorCoeff } from '../pde-assembly/assemble-2d.js';
import { PDEGeometry, buildAnalyticGeometryFromDL } from '../pde-geometry/geometry-base.js';
import { FEMesh, triSignedArea2D } from '../pde-mesh/fe-mesh.js';
import { refineMesh2D } from '../pde-mesh/mesh-jiggle.js';
import { generateMesh } from '../pde-mesh/mesh-queries.js';
import {
  PDEModel,
  applyBoundaryCondition,
  findCoefficients,
  specifyCoefficients,
} from '../pde-model/pde-model.js';
import { elementGradient2D } from '../pde-results/gradients.js';
import { StationaryResults } from '../pde-results/results-classes.js';
import { solvepde } from './solve-pde.js';

/** Result returned by {@link adaptmesh}. */
export interface AdaptMeshResult {
  /** Final nodal solution vector. */
  u: number[];
  /** Final `2 × Np` mesh node matrix (MATLAB `p`). */
  p: number[][];
  /** Final `7 × Ne` boundary edge matrix (MATLAB `e`). */
  e: number[][];
  /** Final `4 × Nt` triangle connectivity matrix (MATLAB `t`). */
  t: number[][];
  /** Final refined {@link FEMesh}. */
  mesh: FEMesh;
  /** Final {@link StationaryResults}. */
  results: StationaryResults;
  /** Per-element a posteriori error indicators on the final mesh. */
  errorIndicators: number[];
  /** Number of adaptive refinement iterations executed. */
  iterations: number;
}

/**
 * Compute Verfürth / Kelly residual-based a posteriori error indicators
 * `η_K` for every triangle `K` in a 2-D P1 mesh, combining the interior
 * element residual `h_K ||f - a u_h||_{L2(K)}` with interior edge gradient jumps.
 */
function computeErrorIndicators2D(mesh: FEMesh, u: readonly number[], model: PDEModel): number[] {
  const nt = mesh.NumElements;
  const xs = mesh.Nodes[0];
  const ys = mesh.Nodes[1];

  // Compute constant element gradient and edge-to-element adjacency
  const grads: Array<[number, number]> = new Array(nt);
  const edgeToElems = new Map<string, number[]>();
  const edgeKey = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);

  for (let e = 0; e < nt; e++) {
    grads[e] = elementGradient2D(mesh, u, e);
    const a = mesh.Elements[0][e];
    const b = mesh.Elements[1][e];
    const c = mesh.Elements[2][e];
    for (const [u1, v1] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const k = edgeKey(u1, v1);
      if (!edgeToElems.has(k)) edgeToElems.set(k, []);
      edgeToElems.get(k)!.push(e);
    }
  }

  const etaSq = new Array<number>(nt).fill(0);
  for (const [key, elems] of edgeToElems) {
    if (elems.length !== 2) continue;
    const [eA, eB] = elems;
    const [aStr, bStr] = key.split(',');
    const a = Number(aStr) - 1;
    const b = Number(bStr) - 1;
    const dx = xs[b] - xs[a];
    const dy = ys[b] - ys[a];
    const len = Math.hypot(dx, dy);
    if (len < 1e-14) continue;
    const nx = dy / len;
    const ny = -dx / len;
    const jump = (grads[eA][0] - grads[eB][0]) * nx + (grads[eA][1] - grads[eB][1]) * ny;
    // Kelly edge-jump contribution: (h_E / 24) * ∫_E [[∂u/∂n]]^2 ds = (len^2 / 24) * jump^2
    const contrib = (len * len * jump * jump) / 24;
    etaSq[eA] += contrib;
    etaSq[eB] += contrib;
  }

  // Add Verfürth interior element residual h_K^2 * ∫_K (f - a u_h)^2 / (24 * c_K)
  const eta = new Array<number>(nt);
  for (let e = 0; e < nt; e++) {
    const i0 = mesh.Elements[0][e] - 1;
    const i1 = mesh.Elements[1][e] - 1;
    const i2 = mesh.Elements[2][e] - 1;
    const area = Math.abs(triSignedArea2D(xs[i0], ys[i0], xs[i1], ys[i1], xs[i2], ys[i2]));
    const h01 = Math.hypot(xs[i1] - xs[i0], ys[i1] - ys[i0]);
    const h12 = Math.hypot(xs[i2] - xs[i1], ys[i2] - ys[i1]);
    const h20 = Math.hypot(xs[i0] - xs[i2], ys[i0] - ys[i2]);
    const hK = Math.max(h01, h12, h20);
    const cx = (xs[i0] + xs[i1] + xs[i2]) / 3;
    const cy = (ys[i0] + ys[i1] + ys[i2]) / 3;
    const uCent = (u[i0] + u[i1] + u[i2]) / 3;
    const reg = mesh.ElementRegions[e] ?? 1;
    const coeff = findCoefficients(model, 'Face', reg);
    if (coeff) {
      const loc = { x: cx, y: cy, subdomain: reg };
      const state = { u: [uCent], ux: [grads[e][0]], uy: [grads[e][1]], time: NaN };
      const fVal = evalScalarOrVectorCoeff(coeff.f, loc, state, 1, 0)[0];
      const aVal = evalScalarOrVectorCoeff(coeff.a, loc, state, 1, 0)[0];
      const cVal = Math.max(1e-12, Math.abs(evalScalarOrVectorCoeff(coeff.c, loc, state, 1, 1)[0]));
      const res = fVal - aVal * uCent;
      etaSq[e] += (hK * hK * area * res * res) / (24 * cVal);
    }
    eta[e] = Math.sqrt(Math.max(0, etaSq[e])) + 1e-15 * Math.sqrt(area);
  }
  return eta;
}

/**
 * Adaptive 2-D elliptic finite-element solver with a posteriori error estimation
 * and conforming red-green mesh refinement (MATLAB `adaptmesh`).
 *
 * Accepts either:
 * - `adaptmesh(model, options?)` for a configured 2-D {@link PDEModel}
 * - `adaptmesh(geomOrDl, coeffs, options?)` (defaults to homogeneous Dirichlet `u = 0` on all edges)
 */
export function adaptmesh(
  modelOrGeom: PDEModel | PDEGeometry | number[][],
  coeffsOrOpts?: PDECoefficientsOptions | PDEAdaptOptions,
  optionsArg?: PDEAdaptOptions
): AdaptMeshResult {
  let model: PDEModel;
  let opts: PDEAdaptOptions;

  if (modelOrGeom instanceof PDEModel) {
    model = modelOrGeom.clone();
    opts = (coeffsOrOpts as PDEAdaptOptions | undefined) ?? {};
  } else {
    let geom: PDEGeometry;
    if (modelOrGeom instanceof PDEGeometry) {
      geom = modelOrGeom;
    } else if (Array.isArray(modelOrGeom) && modelOrGeom.length >= 7) {
      geom = buildAnalyticGeometryFromDL(modelOrGeom);
    } else {
      throw new TypeError(
        'adaptmesh: first argument must be a 2-D PDEModel, PDEGeometry, or decomposed geometry matrix dl'
      );
    }
    if (geom.Dimension !== 2) {
      throw new TypeError('adaptmesh: only 2-D domains are supported');
    }
    model = new PDEModel(1);
    model.Geometry = geom;
    const coeffs = (coeffsOrOpts as PDECoefficientsOptions | undefined) ?? { c: 1, a: 0, f: 1 };
    specifyCoefficients(model, {
      m: 0,
      d: 0,
      c: coeffs.c ?? 1,
      a: coeffs.a ?? 0,
      f: coeffs.f ?? 1,
    });
    applyBoundaryCondition(
      model,
      'dirichlet',
      'Edge',
      geom.Edges.map((e) => e.id),
      { u: 0 }
    );
    opts = optionsArg ?? {};
  }

  const maxTriangles =
    opts.MaxTriangles !== undefined
      ? assertPositiveInt('adaptmesh', 'MaxTriangles', opts.MaxTriangles, 4)
      : 500;
  const maxGen = opts.Ngen !== undefined ? assertPositiveInt('adaptmesh', 'Ngen', opts.Ngen, 1) : 5;
  const tol =
    opts.Tolerance !== undefined
      ? assertPositiveNumber('adaptmesh', 'Tolerance', opts.Tolerance)
      : 1e-3;
  const theta =
    opts.MarkFraction !== undefined
      ? assertPositiveNumber('adaptmesh', 'MarkFraction', opts.MarkFraction)
      : 0.5;
  if (theta > 1) throw new RangeError('adaptmesh: MarkFraction must be in (0, 1]');

  if (!model.Mesh) {
    if (!model.Geometry) {
      throw new Error('adaptmesh: model has neither Mesh nor Geometry');
    }
    generateMesh(model, { Hmax: opts.Hmax, GeometricOrder: 'linear' });
  }
  if (model.Mesh!.Dimension !== 2) {
    throw new TypeError('adaptmesh: only 2-D meshes are supported');
  }

  let results = solvepde(model) as StationaryResults;
  let indicators = computeErrorIndicators2D(model.Mesh!, results.getNodalVector(1), model);
  let iterations = 0;

  while (iterations < maxGen && model.Mesh!.NumElements < maxTriangles) {
    const totalErrSq = indicators.reduce((s, v) => s + v * v, 0);
    if (Math.sqrt(totalErrSq) <= tol) break;

    // Dörfler marking: select largest-error triangles until reaching theta^2 of total squared error
    const order = Array.from({ length: indicators.length }, (_, i) => i).sort(
      (a, b) => indicators[b] - indicators[a]
    );
    const marked = new Set<number>();
    let accum = 0;
    const target = theta * theta * totalErrSq;
    for (const idx of order) {
      marked.add(idx);
      accum += indicators[idx] * indicators[idx];
      if (accum >= target) break;
    }
    if (marked.size === 0) break;

    const refined = refineMesh2D(model.Mesh!, marked);
    model.Mesh = refined;
    results = solvepde(model) as StationaryResults;
    indicators = computeErrorIndicators2D(refined, results.getNodalVector(1), model);
    iterations++;
  }

  const finalMesh = model.Mesh!;
  const pet = finalMesh.toPET();
  return {
    u: results.RawSolution.slice(),
    p: pet.p,
    e: pet.e,
    t: pet.t,
    mesh: finalMesh,
    results,
    errorIndicators: indicators,
    iterations,
  };
}
