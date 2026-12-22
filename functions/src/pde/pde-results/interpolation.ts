/**
 * Finite-element solution interpolation (`PDEInterpolant`, `pdeInterpolant`,
 * `interpolateSolution`, `evaluateSolution`) for 2-D triangular (P1/P2) and
 * 3-D tetrahedral (P1/P2) meshes.
 *
 * Uses a uniform spatial hash grid for fast element lookup and exact P1/P2
 * barycentric Lagrange shape-function evaluation. Points outside the mesh or
 * containing `NaN` / `±Infinity` return `NaN` (matching MATLAB PDE Toolbox).
 *
 * @packageDocumentation
 */

import { triShapeFunctions, tetShapeFunctions } from '../pde-core/quadrature.js';
import { FEMesh, tetSignedVolume3D, triSignedArea2D } from '../pde-mesh/fe-mesh.js';

/** Spatial hash lookup structure over mesh elements. */
export interface MeshElementLocator {
  /** Find the 0-based element index and reference coordinates `(xi, eta, zeta?)` containing point `p`, or `null`. */
  locate: (
    x: number,
    y: number,
    z?: number
  ) => { elem: number; xi: number; eta: number; zeta: number } | null;
}

/** Build a spatial-grid-accelerated point-in-element locator for an {@link FEMesh}. */
export function buildMeshLocator(mesh: FEMesh): MeshElementLocator {
  const dim = mesh.Dimension;
  const nt = mesh.NumElements;
  if (nt === 0) {
    return { locate: () => null };
  }
  const bbox = mesh.bounds();
  const [x0, x1] = bbox[0];
  const [y0, y1] = bbox[1];
  const [z0, z1] = dim === 3 ? bbox[2] : [0, 1];
  const dx = Math.max(x1 - x0, 1e-12);
  const dy = Math.max(y1 - y0, 1e-12);
  const dz = Math.max(z1 - z0, 1e-12);

  const nCellsPerAxis = Math.max(1, Math.min(24, Math.round(Math.pow(nt, 1 / dim))));
  const nx = nCellsPerAxis;
  const ny = nCellsPerAxis;
  const nz = dim === 3 ? nCellsPerAxis : 1;

  const buckets: number[][] = Array.from({ length: nx * ny * nz }, () => []);
  const cellOf = (ix: number, iy: number, iz: number) => (iz * ny + iy) * nx + ix;
  const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

  const xs = mesh.Nodes[0];
  const ys = mesh.Nodes[1];
  const zs = dim === 3 ? mesh.Nodes[2] : null;
  const nVerts = dim === 2 ? 3 : 4;

  for (let e = 0; e < nt; e++) {
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let r = 0; r < nVerts; r++) {
      const idx = mesh.Elements[r][e] - 1;
      const vx = xs[idx];
      const vy = ys[idx];
      if (vx < minX) minX = vx;
      if (vx > maxX) maxX = vx;
      if (vy < minY) minY = vy;
      if (vy > maxY) maxY = vy;
      if (zs) {
        const vz = zs[idx];
        if (vz < minZ) minZ = vz;
        if (vz > maxZ) maxZ = vz;
      }
    }
    const ix0 = clamp(Math.floor(((minX - x0) / dx) * nx), 0, nx - 1);
    const ix1 = clamp(Math.floor(((maxX - x0) / dx) * nx), 0, nx - 1);
    const iy0 = clamp(Math.floor(((minY - y0) / dy) * ny), 0, ny - 1);
    const iy1 = clamp(Math.floor(((maxY - y0) / dy) * ny), 0, ny - 1);
    const iz0 = zs ? clamp(Math.floor(((minZ - z0) / dz) * nz), 0, nz - 1) : 0;
    const iz1 = zs ? clamp(Math.floor(((maxZ - z0) / dz) * nz), 0, nz - 1) : 0;

    for (let iz = iz0; iz <= iz1; iz++) {
      for (let iy = iy0; iy <= iy1; iy++) {
        for (let ix = ix0; ix <= ix1; ix++) {
          buckets[cellOf(ix, iy, iz)].push(e);
        }
      }
    }
  }

  const tol = 1e-9;

  return {
    locate(x: number, y: number, z = 0) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || (dim === 3 && !Number.isFinite(z))) {
        return null;
      }
      if (x < x0 - tol * dx || x > x1 + tol * dx || y < y0 - tol * dy || y > y1 + tol * dy) {
        return null;
      }
      if (dim === 3 && (z < z0 - tol * dz || z > z1 + tol * dz)) {
        return null;
      }
      const ix = clamp(Math.floor(((x - x0) / dx) * nx), 0, nx - 1);
      const iy = clamp(Math.floor(((y - y0) / dy) * ny), 0, ny - 1);
      const iz = dim === 3 ? clamp(Math.floor(((z - z0) / dz) * nz), 0, nz - 1) : 0;
      const candidates = buckets[cellOf(ix, iy, iz)];

      if (dim === 2) {
        let bestFallback: {
          elem: number;
          xi: number;
          eta: number;
          zeta: number;
          err: number;
        } | null = null;
        for (let c = 0; c < candidates.length; c++) {
          const e = candidates[c];
          const i0 = mesh.Elements[0][e] - 1;
          const i1 = mesh.Elements[1][e] - 1;
          const i2 = mesh.Elements[2][e] - 1;
          const xA = xs[i0];
          const yA = ys[i0];
          const xB = xs[i1];
          const yB = ys[i1];
          const xC = xs[i2];
          const yC = ys[i2];
          const area = triSignedArea2D(xA, yA, xB, yB, xC, yC);
          if (Math.abs(area) < 1e-24) continue;
          const l1 = triSignedArea2D(xA, yA, x, y, xC, yC) / area;
          const l2 = triSignedArea2D(xA, yA, xB, yB, x, y) / area;
          const l0 = 1 - l1 - l2;
          if (l0 >= -tol && l1 >= -tol && l2 >= -tol) {
            return { elem: e, xi: l1, eta: l2, zeta: 0 };
          }
          const err = Math.max(-l0, -l1, -l2);
          if (err < 1e-5 && (!bestFallback || err < bestFallback.err)) {
            bestFallback = { elem: e, xi: l1, eta: l2, zeta: 0, err };
          }
        }
        return bestFallback
          ? { elem: bestFallback.elem, xi: bestFallback.xi, eta: bestFallback.eta, zeta: 0 }
          : null;
      }

      // 3-D tetrahedron barycentric lookup
      const zsArr = zs!;
      let bestFallback: {
        elem: number;
        xi: number;
        eta: number;
        zeta: number;
        err: number;
      } | null = null;
      const qp = [x, y, z];
      for (let c = 0; c < candidates.length; c++) {
        const e = candidates[c];
        const i0 = mesh.Elements[0][e] - 1;
        const i1 = mesh.Elements[1][e] - 1;
        const i2 = mesh.Elements[2][e] - 1;
        const i3 = mesh.Elements[3][e] - 1;
        const p0 = [xs[i0], ys[i0], zsArr[i0]];
        const p1 = [xs[i1], ys[i1], zsArr[i1]];
        const p2 = [xs[i2], ys[i2], zsArr[i2]];
        const p3 = [xs[i3], ys[i3], zsArr[i3]];
        const vol = tetSignedVolume3D(p0, p1, p2, p3);
        if (Math.abs(vol) < 1e-24) continue;
        const l1 = tetSignedVolume3D(p0, qp, p2, p3) / vol;
        const l2 = tetSignedVolume3D(p0, p1, qp, p3) / vol;
        const l3 = tetSignedVolume3D(p0, p1, p2, qp) / vol;
        const l0 = 1 - l1 - l2 - l3;
        if (l0 >= -tol && l1 >= -tol && l2 >= -tol && l3 >= -tol) {
          return { elem: e, xi: l1, eta: l2, zeta: l3 };
        }
        const err = Math.max(-l0, -l1, -l2, -l3);
        if (err < 1e-5 && (!bestFallback || err < bestFallback.err)) {
          bestFallback = { elem: e, xi: l1, eta: l2, zeta: l3, err };
        }
      }
      return bestFallback
        ? {
            elem: bestFallback.elem,
            xi: bestFallback.xi,
            eta: bestFallback.eta,
            zeta: bestFallback.zeta,
          }
        : null;
    },
  };
}

/** Interpolate a single nodal scalar vector `u` at `(x, y, z?)` using `mesh` and `locator`. */
export function interpolateFieldAtPoint(
  mesh: FEMesh,
  locator: MeshElementLocator,
  u: readonly number[],
  x: number,
  y: number,
  z = 0
): number {
  const hit = locator.locate(x, y, z);
  if (!hit) return NaN;
  const npe = mesh.NodesPerElement;
  const { N } =
    mesh.Dimension === 2
      ? triShapeFunctions(mesh.GeometricOrder, hit.xi, hit.eta)
      : tetShapeFunctions(mesh.GeometricOrder, hit.xi, hit.eta, hit.zeta);
  let val = 0;
  for (let i = 0; i < npe; i++) {
    const nodeIdx = mesh.Elements[i][hit.elem] - 1;
    val += N[i] * u[nodeIdx];
  }
  return val;
}

/**
 * Reusable finite-element field interpolant (mirrors MATLAB `pdeInterpolant`).
 *
 * Precomputes the spatial element locator once so repeated `.evaluate(...)`
 * queries run in O(1) expected time per point.
 */
export class PDEInterpolant {
  /** Runtime kind tag. */
  readonly kind = 'PDEInterpolant' as const;
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;
  /** Nodal solution values (`nNodes` for scalar or `nNodes × nCols` matrix). */
  readonly Values: number[][];
  private readonly locator: MeshElementLocator;

  /** Construct a {@link PDEInterpolant} from a mesh and nodal value vector/matrix. */
  constructor(mesh: FEMesh, u: number[] | number[][]) {
    if (!(mesh instanceof FEMesh)) {
      throw new TypeError('PDEInterpolant: first argument must be an FEMesh');
    }
    this.Mesh = mesh;
    const nNodes = mesh.NumNodes;
    if (!Array.isArray(u) || u.length === 0) {
      throw new TypeError('PDEInterpolant: u must be a non-empty nodal value array');
    }
    if (typeof u[0] === 'number') {
      const vec = u as number[];
      if (vec.length !== nNodes) {
        throw new RangeError(
          `PDEInterpolant: u length (${vec.length}) must equal mesh NumNodes (${nNodes})`
        );
      }
      this.Values = [vec.slice()];
    } else {
      const mat = u as number[][];
      if (mat.length === nNodes && mat[0].length > 0 && mat[0].length !== nNodes) {
        // nNodes × nCols -> transpose to per-column vectors
        const nCols = mat[0].length;
        this.Values = Array.from({ length: nCols }, (_, c) =>
          Array.from({ length: nNodes }, (_, r) => mat[r][c])
        );
      } else if (mat[0].length === nNodes) {
        this.Values = mat.map((col) => col.slice());
      } else {
        throw new RangeError(
          `PDEInterpolant: u dimensions (${mat.length}×${mat[0].length}) incompatible with NumNodes (${nNodes})`
        );
      }
    }
    this.locator = buildMeshLocator(mesh);
  }

  /**
   * Evaluate the interpolated field at query coordinates `(xq, yq, zq?)`.
   *
   * Accepts scalar coordinates `(x, y, z?)` returning a scalar (or vector for
   * multi-column fields), or arrays `(xq[], yq[], zq[]?)` returning an array.
   */
  evaluate(xq: number, yq: number, zq?: number): number | number[];
  evaluate(xq: number[], yq: number[], zq?: number[]): number[] | number[][];
  evaluate(
    xq: number | number[],
    yq: number | number[],
    zq?: number | number[]
  ): number | number[] | number[][] {
    const dim = this.Mesh.Dimension;
    const nCols = this.Values.length;

    if (typeof xq === 'number' && typeof yq === 'number') {
      const zVal = dim === 3 ? (typeof zq === 'number' ? zq : NaN) : 0;
      if (nCols === 1) {
        return interpolateFieldAtPoint(this.Mesh, this.locator, this.Values[0], xq, yq, zVal);
      }
      return this.Values.map((col) =>
        interpolateFieldAtPoint(this.Mesh, this.locator, col, xq, yq, zVal)
      );
    }

    if (!Array.isArray(xq) || !Array.isArray(yq) || xq.length !== yq.length) {
      throw new TypeError(
        'PDEInterpolant.evaluate: xq and yq must be numbers or equal-length arrays'
      );
    }
    const zArr =
      dim === 3
        ? Array.isArray(zq) && zq.length === xq.length
          ? zq
          : (() => {
              throw new TypeError(
                'PDEInterpolant.evaluate: 3-D mesh requires zq array of the same length as xq and yq'
              );
            })()
        : null;

    const nq = xq.length;
    if (nCols === 1) {
      const out = new Array<number>(nq);
      for (let i = 0; i < nq; i++) {
        out[i] = interpolateFieldAtPoint(
          this.Mesh,
          this.locator,
          this.Values[0],
          xq[i],
          yq[i],
          zArr ? zArr[i] : 0
        );
      }
      return out;
    }
    return Array.from({ length: nq }, (_, i) =>
      this.Values.map((col) =>
        interpolateFieldAtPoint(this.Mesh, this.locator, col, xq[i], yq[i], zArr ? zArr[i] : 0)
      )
    );
  }
}

/**
 * Construct a reusable {@link PDEInterpolant} from either `(mesh, u)` or
 * legacy MATLAB `(p, t, u)` arrays.
 */
export function pdeInterpolant(
  meshOrP: FEMesh | number[][],
  uOrT: number[] | number[][],
  uArg?: number[] | number[][]
): PDEInterpolant {
  if (meshOrP instanceof FEMesh) {
    return new PDEInterpolant(meshOrP, uOrT);
  }
  if (!Array.isArray(meshOrP) || !Array.isArray(uOrT) || uArg === undefined) {
    throw new TypeError('pdeInterpolant: expected (mesh, u) or (p, t, u)');
  }
  const p = meshOrP;
  const t = uOrT as number[][];
  const dim = p.length === 3 ? 3 : 2;
  const nVerts = dim === 2 ? 3 : 4;
  const elements = t.slice(0, nVerts);
  const mesh = new FEMesh({
    dimension: dim,
    nodes: p.slice(0, dim),
    elements,
    geometricOrder: 'linear',
    maxElementSize: 1,
    minElementSize: 0,
    elementRegions:
      t.length > nVerts ? t[nVerts].slice() : new Array<number>(elements[0]?.length ?? 0).fill(1),
  });
  return new PDEInterpolant(mesh, uArg);
}

/** Minimal result shape accepted by {@link interpolateSolution} and {@link evaluateSolution}. */
export interface InterpolatablePDEResult {
  readonly Mesh: FEMesh;
  readonly NumEquations: number;
  getNodalVector: (eqIdx1?: number, stepOrModeIdx1?: number) => number[];
}

function isInterpolatableResult(x: unknown): x is InterpolatablePDEResult {
  return (
    typeof x === 'object' &&
    x !== null &&
    'Mesh' in x &&
    'getNodalVector' in x &&
    typeof (x as { getNodalVector: unknown }).getNodalVector === 'function'
  );
}

/**
 * Interpolate a PDE solution (`StationaryResults`, `TimeDependentResults`, or
 * `EigenResults`) at query point(s) `(xq, yq, zq?)` (MATLAB `interpolateSolution`).
 *
 * Returns `NaN` for query points outside the mesh domain or containing non-finite values.
 */
export function interpolateSolution(
  results: InterpolatablePDEResult,
  xq: number | number[],
  yq: number | number[],
  zqOrEq?: number | number[],
  eqOrStep?: number,
  stepIdx?: number
): number | number[] {
  if (!isInterpolatableResult(results)) {
    throw new TypeError(
      'interpolateSolution: first argument must be StationaryResults, TimeDependentResults, or EigenResults'
    );
  }
  const mesh = results.Mesh;
  const dim = mesh.Dimension;
  let zq: number | number[] | undefined;
  let eq1 = 1;
  let step1 = 1;

  if (dim === 3) {
    zq = zqOrEq;
    eq1 = eqOrStep ?? 1;
    step1 = stepIdx ?? 1;
  } else {
    if (typeof zqOrEq === 'number') {
      eq1 = zqOrEq;
      step1 = eqOrStep ?? 1;
    } else if (typeof eqOrStep === 'number') {
      step1 = eqOrStep;
    }
  }

  const nodal = results.getNodalVector(eq1, step1);
  const interp = new PDEInterpolant(mesh, nodal);
  if (typeof xq === 'number' && typeof yq === 'number') {
    return interp.evaluate(xq, yq, typeof zq === 'number' ? zq : undefined) as number;
  }
  if (Array.isArray(xq) && Array.isArray(yq)) {
    return interp.evaluate(xq, yq, Array.isArray(zq) ? zq : undefined) as number[];
  }
  throw new TypeError('interpolateSolution: xq and yq must both be numbers or both be arrays');
}

/**
 * Evaluate a {@link PDEInterpolant} or PDE results object at query coordinates
 * `(xq, yq, zq?)` (non-colliding top-level counterpart to MATLAB `evaluate`).
 */
export function evaluateSolution(
  target: PDEInterpolant | InterpolatablePDEResult,
  xq: number | number[],
  yq: number | number[],
  zqOrEq?: number | number[],
  eqOrStep?: number,
  stepIdx?: number
): number | number[] | number[][] {
  if (target instanceof PDEInterpolant) {
    if (typeof xq === 'number' && typeof yq === 'number') {
      return target.evaluate(xq, yq, typeof zqOrEq === 'number' ? zqOrEq : undefined);
    }
    if (Array.isArray(xq) && Array.isArray(yq)) {
      return target.evaluate(xq, yq, Array.isArray(zqOrEq) ? zqOrEq : undefined);
    }
    throw new TypeError('evaluateSolution: xq and yq must both be numbers or both be arrays');
  }
  return interpolateSolution(target, xq, yq, zqOrEq, eqOrStep, stepIdx);
}
