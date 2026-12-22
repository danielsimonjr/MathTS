/**
 * High-level mesh generation (`generateMesh`, `initmesh`) and topological /
 * geometric mesh queries (`findNodes`, `findElements`), matching MATLAB PDE Toolbox.
 *
 * @packageDocumentation
 */

import type { PDEInitMeshResult, PDEMeshOptions, PDERegionTypeInput } from '../pde-core/types.js';
import {
  assertFiniteNumber,
  assertPositiveNumber,
  normalizeRegionIDs,
  normalizeRegionType,
} from '../pde-core/validation.js';
import {
  PDEGeometry,
  buildAnalyticGeometryFromDL,
  isBoundaryMeshRegionView,
  type BoundaryMeshRegionView,
} from '../pde-geometry/geometry-base.js';
import { FEMesh } from './fe-mesh.js';
import { generateMesh2D } from './mesh-2d.js';
import { generateMesh3D } from './mesh-3d.js';
import { jigglemesh } from './mesh-jiggle.js';

/** Structural view of a `PDEModel` or `FEModel` holding `Geometry` and `Mesh`. */
interface MeshableModel {
  Geometry?: PDEGeometry;
  Mesh?: FEMesh;
  _attachMesh?: (mesh: FEMesh) => void;
}

function isMeshableModel(x: unknown): x is MeshableModel {
  return (
    typeof x === 'object' &&
    x !== null &&
    ('PDESystemSize' in x || 'AnalysisType' in x || '_attachMesh' in x)
  );
}

/**
 * Generate a 2-D triangular or 3-D tetrahedral {@link FEMesh} for a `PDEModel`,
 * `FEModel`, {@link PDEGeometry}, or `BoundaryMeshRegion` (MATLAB `generateMesh`).
 *
 * When passed a model, attaches the generated mesh to `model.Mesh` and returns it.
 */
export function generateMesh(
  modelOrGeom: MeshableModel | PDEGeometry | BoundaryMeshRegionView,
  options?: PDEMeshOptions
): FEMesh {
  let model: MeshableModel | undefined;
  let geom: PDEGeometry;

  if (modelOrGeom instanceof PDEGeometry) {
    geom = modelOrGeom;
  } else if (isBoundaryMeshRegionView(modelOrGeom)) {
    geom = modelOrGeom.toGeometry();
  } else if (isMeshableModel(modelOrGeom)) {
    model = modelOrGeom;
    if (!model.Geometry) {
      throw new Error('generateMesh: model has no Geometry attached; assign geometry first');
    }
    geom = model.Geometry;
  } else {
    throw new TypeError(
      'generateMesh: expected a PDEModel, FEModel, PDEGeometry, or BoundaryMeshRegion'
    );
  }

  if (options !== undefined) {
    if (typeof options !== 'object' || options === null || Array.isArray(options)) {
      throw new TypeError('generateMesh: options must be a plain object');
    }
    if (options.Hmax !== undefined) assertPositiveNumber('generateMesh', 'Hmax', options.Hmax);
    if (options.Hmin !== undefined) assertPositiveNumber('generateMesh', 'Hmin', options.Hmin);
    if (
      options.GeometricOrder !== undefined &&
      options.GeometricOrder !== 'linear' &&
      options.GeometricOrder !== 'quadratic'
    ) {
      throw new TypeError(
        `generateMesh: GeometricOrder must be 'linear' or 'quadratic' (got '${String(options.GeometricOrder)}')`
      );
    }
  }

  let mesh = geom.Dimension === 2 ? generateMesh2D(geom, options) : generateMesh3D(geom, options);

  if (options?.Jiggle && options.Jiggle !== 'off') {
    const mode = options.Jiggle === true || options.Jiggle === 'on' ? 'mean' : options.Jiggle;
    mesh = jigglemesh(mesh, { Opt: mode, Iter: options.JiggleIter ?? 5 });
  }

  if (model) {
    if (model._attachMesh) model._attachMesh(mesh);
    else model.Mesh = mesh;
  }
  return mesh;
}

/**
 * Legacy MATLAB-compatible 2-D mesh generator returning `{ p, e, t }` matrices.
 *
 * Accepts a decomposed geometry matrix `dl` or a 2-D {@link PDEGeometry}.
 */
export function initmesh(g: number[][] | PDEGeometry, options?: PDEMeshOptions): PDEInitMeshResult {
  let geom: PDEGeometry;
  if (g instanceof PDEGeometry) {
    if (g.Dimension !== 2) {
      throw new TypeError('initmesh: only 2-D geometries are supported');
    }
    geom = g;
  } else if (Array.isArray(g) && g.length >= 7 && Array.isArray(g[0])) {
    geom = buildAnalyticGeometryFromDL(g);
  } else {
    throw new TypeError('initmesh: g must be a 2-D PDEGeometry or decomposed geometry matrix dl');
  }
  const mesh = generateMesh2D(geom, { ...options, GeometricOrder: 'linear' });
  const jiggled =
    options?.Jiggle === false || options?.Jiggle === 'off'
      ? mesh
      : jigglemesh(mesh, { Opt: 'mean', Iter: options?.JiggleIter ?? 3 });
  return jiggled.toPET();
}

/**
 * Find 1-based node IDs in an {@link FEMesh} satisfying a geometric or
 * topological query (MATLAB `findNodes`).
 *
 * Query modes:
 * - `findNodes(mesh, 'box', xRange, yRange, zRange?)`
 * - `findNodes(mesh, 'radius', center, radius)`
 * - `findNodes(mesh, 'nearest', point)`
 * - `findNodes(mesh, 'region', regionType, regionID)`
 */
export function findNodes(
  mesh: FEMesh,
  queryType: 'box' | 'radius' | 'nearest' | 'region',
  ...args: unknown[]
): number[] {
  if (!(mesh instanceof FEMesh)) {
    throw new TypeError('findNodes: first argument must be an FEMesh');
  }
  if (typeof queryType !== 'string') {
    throw new TypeError('findNodes: queryType must be a string');
  }
  const nNodes = mesh.NumNodes;
  const dim = mesh.Dimension;
  const tol = 1e-10;

  if (queryType === 'box') {
    const xRange = args[0] as readonly [number, number];
    const yRange = args[1] as readonly [number, number];
    const zRange = args[2] as readonly [number, number] | undefined;
    if (
      !Array.isArray(xRange) ||
      xRange.length !== 2 ||
      !Array.isArray(yRange) ||
      yRange.length !== 2
    ) {
      throw new TypeError('findNodes(box): expected xRange [xmin, xmax] and yRange [ymin, ymax]');
    }
    const x0 = assertFiniteNumber('findNodes', 'xRange[0]', xRange[0]);
    const x1 = assertFiniteNumber('findNodes', 'xRange[1]', xRange[1]);
    const y0 = assertFiniteNumber('findNodes', 'yRange[0]', yRange[0]);
    const y1 = assertFiniteNumber('findNodes', 'yRange[1]', yRange[1]);
    let z0 = -Infinity;
    let z1 = Infinity;
    if (dim === 3) {
      if (!Array.isArray(zRange) || zRange.length !== 2) {
        throw new TypeError('findNodes(box): 3-D mesh requires zRange [zmin, zmax]');
      }
      z0 = assertFiniteNumber('findNodes', 'zRange[0]', zRange[0]);
      z1 = assertFiniteNumber('findNodes', 'zRange[1]', zRange[1]);
    }
    const out: number[] = [];
    for (let i = 0; i < nNodes; i++) {
      const x = mesh.Nodes[0][i];
      const y = mesh.Nodes[1][i];
      if (x < x0 - tol || x > x1 + tol || y < y0 - tol || y > y1 + tol) continue;
      if (dim === 3) {
        const z = mesh.Nodes[2][i];
        if (z < z0 - tol || z > z1 + tol) continue;
      }
      out.push(i + 1);
    }
    return out;
  }

  if (queryType === 'radius') {
    const center = args[0] as readonly number[];
    const radius = assertFiniteNumber('findNodes', 'radius', args[1]);
    if (radius < 0) throw new RangeError('findNodes(radius): radius must be >= 0');
    if (!Array.isArray(center) || center.length < dim) {
      throw new TypeError(`findNodes(radius): center must be a length-${dim} coordinate array`);
    }
    const cx = assertFiniteNumber('findNodes', 'center[0]', center[0]);
    const cy = assertFiniteNumber('findNodes', 'center[1]', center[1]);
    const cz = dim === 3 ? assertFiniteNumber('findNodes', 'center[2]', center[2]) : 0;
    const rLimit = radius + tol;
    const out: number[] = [];
    for (let i = 0; i < nNodes; i++) {
      const dx = mesh.Nodes[0][i] - cx;
      const dy = mesh.Nodes[1][i] - cy;
      const dz = dim === 3 ? mesh.Nodes[2][i] - cz : 0;
      if (Math.hypot(dx, dy, dz) <= rLimit) out.push(i + 1);
    }
    return out;
  }

  if (queryType === 'nearest') {
    const pt = args[0] as readonly number[];
    if (!Array.isArray(pt) || pt.length < dim) {
      throw new TypeError(`findNodes(nearest): point must be a length-${dim} coordinate array`);
    }
    const px = assertFiniteNumber('findNodes', 'point[0]', pt[0]);
    const py = assertFiniteNumber('findNodes', 'point[1]', pt[1]);
    const pz = dim === 3 ? assertFiniteNumber('findNodes', 'point[2]', pt[2]) : 0;
    if (nNodes === 0) return [];
    let bestId = 1;
    let bestD = Infinity;
    for (let i = 0; i < nNodes; i++) {
      const dx = mesh.Nodes[0][i] - px;
      const dy = mesh.Nodes[1][i] - py;
      const dz = dim === 3 ? mesh.Nodes[2][i] - pz : 0;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < bestD) {
        bestD = d;
        bestId = i + 1;
      }
    }
    return [bestId];
  }

  if (queryType === 'region') {
    const regionType = normalizeRegionType('findNodes', args[0] as PDERegionTypeInput);
    const ids = new Set(normalizeRegionIDs('findNodes', args[1]));
    const found = new Set<number>();

    if (regionType === 'Vertex') {
      for (const vid of ids) {
        const nodeId = mesh.VertexNodes.get(vid);
        if (nodeId !== undefined) found.add(nodeId);
      }
    } else if (regionType === 'Edge') {
      if (dim === 2) {
        for (const be of mesh.BoundaryEdges) {
          if (ids.has(be.edgeID)) {
            found.add(be.n1);
            found.add(be.n2);
            if (be.mid !== undefined) found.add(be.mid);
          }
        }
      } else {
        for (const eid of ids) {
          for (const nid of mesh.EdgeNodes3D.get(eid) ?? []) found.add(nid);
        }
      }
    } else if (regionType === 'Face') {
      if (dim === 2) {
        for (let e = 0; e < mesh.NumElements; e++) {
          if (ids.has(mesh.ElementRegions[e])) {
            for (let r = 0; r < mesh.Elements.length; r++) found.add(mesh.Elements[r][e]);
          }
        }
      } else {
        for (const bf of mesh.BoundaryFaces) {
          if (ids.has(bf.faceID)) {
            found.add(bf.nodes[0]);
            found.add(bf.nodes[1]);
            found.add(bf.nodes[2]);
            if (bf.midNodes) {
              found.add(bf.midNodes[0]);
              found.add(bf.midNodes[1]);
              found.add(bf.midNodes[2]);
            }
          }
        }
      }
    } else if (regionType === 'Cell') {
      for (let e = 0; e < mesh.NumElements; e++) {
        if (ids.has(mesh.ElementRegions[e])) {
          for (let r = 0; r < mesh.Elements.length; r++) found.add(mesh.Elements[r][e]);
        }
      }
    }
    return [...found].sort((a, b) => a - b);
  }

  throw new TypeError(
    `findNodes: queryType must be 'box', 'radius', 'nearest', or 'region' (got '${queryType}')`
  );
}

/**
 * Find 1-based element IDs in an {@link FEMesh} satisfying a geometric or
 * topological query (MATLAB `findElements`).
 *
 * Query modes:
 * - `findElements(mesh, 'box', xRange, yRange, zRange?)`
 * - `findElements(mesh, 'radius', center, radius)`
 * - `findElements(mesh, 'region', regionType, regionID)`
 * - `findElements(mesh, 'attached', nodeIDs)`
 */
export function findElements(
  mesh: FEMesh,
  queryType: 'box' | 'radius' | 'region' | 'attached',
  ...args: unknown[]
): number[] {
  if (!(mesh instanceof FEMesh)) {
    throw new TypeError('findElements: first argument must be an FEMesh');
  }
  if (typeof queryType !== 'string') {
    throw new TypeError('findElements: queryType must be a string');
  }
  const nt = mesh.NumElements;
  const dim = mesh.Dimension;
  const nVerts = dim === 2 ? 3 : 4;

  if (queryType === 'box') {
    const nodeSet = new Set(findNodes(mesh, 'box', ...args));
    const out: number[] = [];
    for (let e = 0; e < nt; e++) {
      let allIn = true;
      for (let r = 0; r < nVerts; r++) {
        if (!nodeSet.has(mesh.Elements[r][e])) {
          allIn = false;
          break;
        }
      }
      if (allIn) out.push(e + 1);
    }
    return out;
  }

  if (queryType === 'radius') {
    const nodeSet = new Set(findNodes(mesh, 'radius', ...args));
    const out: number[] = [];
    for (let e = 0; e < nt; e++) {
      let allIn = true;
      for (let r = 0; r < nVerts; r++) {
        if (!nodeSet.has(mesh.Elements[r][e])) {
          allIn = false;
          break;
        }
      }
      if (allIn) out.push(e + 1);
    }
    return out;
  }

  if (queryType === 'region') {
    const regionType = normalizeRegionType('findElements', args[0] as PDERegionTypeInput);
    const ids = new Set(normalizeRegionIDs('findElements', args[1]));
    if ((dim === 2 && regionType !== 'Face') || (dim === 3 && regionType !== 'Cell')) {
      throw new TypeError(
        `findElements(region): expected '${dim === 2 ? 'Face' : 'Cell'}' for a ${dim}-D mesh`
      );
    }
    const out: number[] = [];
    for (let e = 0; e < nt; e++) {
      if (ids.has(mesh.ElementRegions[e])) out.push(e + 1);
    }
    return out;
  }

  if (queryType === 'attached') {
    const nodeIds = new Set(normalizeRegionIDs('findElements', args[0]));
    const out: number[] = [];
    for (let e = 0; e < nt; e++) {
      for (let r = 0; r < mesh.Elements.length; r++) {
        if (nodeIds.has(mesh.Elements[r][e])) {
          out.push(e + 1);
          break;
        }
      }
    }
    return out;
  }

  throw new TypeError(
    `findElements: queryType must be 'box', 'radius', 'region', or 'attached' (got '${queryType}')`
  );
}
