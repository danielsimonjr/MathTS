/**
 * Mesh smoothing ({@link jigglemesh}) and conforming Rivara longest-edge
 * bisection refinement ({@link refineMesh2D}) for adaptive FEM (`adaptmesh`).
 *
 * @packageDocumentation
 */

import type { PDEJiggleOptions } from '../pde-core/types.js';
import { assertPositiveInt } from '../pde-core/validation.js';
import { evalAtomicCurve } from '../pde-geometry/csg.js';
import type { PDEGeometry } from '../pde-geometry/geometry-base.js';
import { planarCurvesOf } from '../pde-geometry/planar-boolean.js';
import {
  FEMesh,
  tetrahedronQuality3D,
  triSignedArea2D,
  triangleQuality2D,
  type FEMeshBoundaryEdge,
} from './fe-mesh.js';

/**
 * Smooth interior mesh node coordinates via Laplacian/centroid relaxation while
 * keeping boundary and subdomain-interface nodes fixed (MATLAB `jigglemesh`).
 *
 * Accepts either:
 * - `jigglemesh(mesh, options?)` returning a new smoothed {@link FEMesh}
 * - `jigglemesh(p, e, t, options?)` returning smoothed `2 × Np` coordinates `p1`
 */
export function jigglemesh(mesh: FEMesh, options?: PDEJiggleOptions): FEMesh;
export function jigglemesh(
  p: number[][],
  e: number[][],
  t: number[][],
  options?: PDEJiggleOptions
): number[][];
export function jigglemesh(
  pOrMesh: FEMesh | number[][],
  eOrOpts?: number[][] | PDEJiggleOptions,
  tArg?: number[][],
  optionsArg?: PDEJiggleOptions
): FEMesh | number[][] {
  if (pOrMesh instanceof FEMesh) {
    const opts = (eOrOpts as PDEJiggleOptions | undefined) ?? {};
    const optMode = opts.Opt ?? 'mean';
    const maxIter =
      opts.Iter !== undefined ? assertPositiveInt('jigglemesh', 'Iter', opts.Iter, 0) : 5;
    if (optMode !== 'off' && optMode !== 'mean' && optMode !== 'minimum') {
      throw new TypeError(
        `jigglemesh: Opt must be 'off', 'mean', or 'minimum' (got '${String(optMode)}')`
      );
    }
    if (pOrMesh.Dimension === 2) {
      const pet = pOrMesh.toPET();
      const smoothedP = jiggle2DPET(pet.p, pet.e, pet.t, optMode, maxIter);
      // Re-center P2 edge midpoints if quadratic
      const xs = smoothedP[0];
      const ys = smoothedP[1];
      if (pOrMesh.GeometricOrder === 'quadratic') {
        const bMidSet = new Set<number>();
        for (const be of pOrMesh.BoundaryEdges) {
          if (be.mid !== undefined) bMidSet.add(be.mid);
        }
        for (let k = 0; k < pOrMesh.NumElements; k++) {
          const v0 = pOrMesh.Elements[0][k] - 1;
          const v1 = pOrMesh.Elements[1][k] - 1;
          const v2 = pOrMesh.Elements[2][k] - 1;
          const m01 = pOrMesh.Elements[3][k];
          const m12 = pOrMesh.Elements[4][k];
          const m20 = pOrMesh.Elements[5][k];
          if (!bMidSet.has(m01)) {
            xs[m01 - 1] = 0.5 * (xs[v0] + xs[v1]);
            ys[m01 - 1] = 0.5 * (ys[v0] + ys[v1]);
          }
          if (!bMidSet.has(m12)) {
            xs[m12 - 1] = 0.5 * (xs[v1] + xs[v2]);
            ys[m12 - 1] = 0.5 * (ys[v1] + ys[v2]);
          }
          if (!bMidSet.has(m20)) {
            xs[m20 - 1] = 0.5 * (xs[v2] + xs[v0]);
            ys[m20 - 1] = 0.5 * (ys[v2] + ys[v0]);
          }
        }
      }
      return new FEMesh({
        dimension: 2,
        nodes: [xs, ys],
        elements: pOrMesh.Elements,
        geometricOrder: pOrMesh.GeometricOrder,
        maxElementSize: pOrMesh.MaxElementSize,
        minElementSize: pOrMesh.MinElementSize,
        elementRegions: pOrMesh.ElementRegions,
        boundaryEdges: pOrMesh.BoundaryEdges,
        vertexNodes: pOrMesh.VertexNodes,
      });
    }
    return jiggle3DMesh(pOrMesh, optMode, maxIter);
  }

  if (
    !Array.isArray(pOrMesh) ||
    pOrMesh.length < 2 ||
    !Array.isArray(eOrOpts) ||
    !Array.isArray(tArg)
  ) {
    throw new TypeError('jigglemesh: expected FEMesh or (p, e, t, options?)');
  }
  const opts = optionsArg ?? {};
  const optMode = opts.Opt ?? 'mean';
  const maxIter =
    opts.Iter !== undefined ? assertPositiveInt('jigglemesh', 'Iter', opts.Iter, 0) : 5;
  return jiggle2DPET(pOrMesh, eOrOpts, tArg, optMode, maxIter);
}

/** 2-D Laplacian smoothing on `{ p, e, t }` keeping all boundary nodes fixed. */
function jiggle2DPET(
  p: number[][],
  e: number[][],
  t: number[][],
  optMode: 'off' | 'mean' | 'minimum',
  maxIter: number
): number[][] {
  const nNodes = p[0].length;
  const nTris = t[0].length;
  const xs = p[0].slice();
  const ys = p[1].slice();

  // Identify boundary/fixed nodes from `e`
  const fixed = new Uint8Array(nNodes);
  if (e.length >= 2) {
    for (let i = 0; i < e[0].length; i++) {
      const a = e[0][i] - 1;
      const b = e[1][i] - 1;
      if (a >= 0 && a < nNodes) fixed[a] = 1;
      if (b >= 0 && b < nNodes) fixed[b] = 1;
    }
  }

  // Build vertex adjacency and incident triangles
  const neighbors: Array<Set<number>> = Array.from({ length: nNodes }, () => new Set<number>());
  const incident: number[][] = Array.from({ length: nNodes }, () => []);
  for (let k = 0; k < nTris; k++) {
    const i0 = t[0][k] - 1;
    const i1 = t[1][k] - 1;
    const i2 = t[2][k] - 1;
    neighbors[i0].add(i1);
    neighbors[i0].add(i2);
    neighbors[i1].add(i0);
    neighbors[i1].add(i2);
    neighbors[i2].add(i0);
    neighbors[i2].add(i1);
    incident[i0].push(k);
    incident[i1].push(k);
    incident[i2].push(k);
  }

  const localQuality = (nodeIdx: number): { minQ: number; meanQ: number; valid: boolean } => {
    const tris = incident[nodeIdx];
    let minQ = Infinity;
    let sumQ = 0;
    for (const k of tris) {
      const i0 = t[0][k] - 1;
      const i1 = t[1][k] - 1;
      const i2 = t[2][k] - 1;
      const q = triangleQuality2D(xs[i0], ys[i0], xs[i1], ys[i1], xs[i2], ys[i2]);
      if (q <= 1e-12) return { minQ: 0, meanQ: 0, valid: false };
      if (q < minQ) minQ = q;
      sumQ += q;
    }
    return { minQ, meanQ: tris.length > 0 ? sumQ / tris.length : 1, valid: true };
  };

  for (let iter = 0; iter < maxIter; iter++) {
    for (let i = 0; i < nNodes; i++) {
      if (fixed[i] || neighbors[i].size === 0 || incident[i].length === 0) continue;
      let cx = 0;
      let cy = 0;
      for (const nb of neighbors[i]) {
        cx += xs[nb];
        cy += ys[nb];
      }
      cx /= neighbors[i].size;
      cy /= neighbors[i].size;

      const oldX = xs[i];
      const oldY = ys[i];
      const before = localQuality(i);
      xs[i] = cx;
      ys[i] = cy;
      const after = localQuality(i);

      const accept =
        after.valid &&
        (optMode === 'off' ||
          (optMode === 'mean' && after.meanQ >= before.meanQ) ||
          (optMode === 'minimum' && after.minQ >= before.minQ));
      if (!accept) {
        xs[i] = oldX;
        ys[i] = oldY;
      }
    }
  }
  return [xs, ys];
}

/** 3-D Laplacian smoothing of interior tetrahedral mesh vertices. */
function jiggle3DMesh(mesh: FEMesh, optMode: 'off' | 'mean' | 'minimum', maxIter: number): FEMesh {
  const nNodes = mesh.NumNodes;
  const nTets = mesh.NumElements;
  const xs = mesh.Nodes[0].slice();
  const ys = mesh.Nodes[1].slice();
  const zs = mesh.Nodes[2].slice();

  const fixed = new Uint8Array(nNodes);
  for (const bf of mesh.BoundaryFaces) {
    for (const id of bf.nodes) fixed[id - 1] = 1;
    if (bf.midNodes) {
      for (const id of bf.midNodes) fixed[id - 1] = 1;
    }
  }

  const neighbors: Array<Set<number>> = Array.from({ length: nNodes }, () => new Set<number>());
  const incident: number[][] = Array.from({ length: nNodes }, () => []);
  for (let e = 0; e < nTets; e++) {
    const verts = [
      mesh.Elements[0][e] - 1,
      mesh.Elements[1][e] - 1,
      mesh.Elements[2][e] - 1,
      mesh.Elements[3][e] - 1,
    ];
    for (let a = 0; a < 4; a++) {
      incident[verts[a]].push(e);
      for (let b = 0; b < 4; b++) {
        if (a !== b) neighbors[verts[a]].add(verts[b]);
      }
    }
  }

  const localQuality = (idx: number): { minQ: number; meanQ: number; valid: boolean } => {
    const tets = incident[idx];
    let minQ = Infinity;
    let sumQ = 0;
    for (const e of tets) {
      const i0 = mesh.Elements[0][e] - 1;
      const i1 = mesh.Elements[1][e] - 1;
      const i2 = mesh.Elements[2][e] - 1;
      const i3 = mesh.Elements[3][e] - 1;
      const q = tetrahedronQuality3D(
        [xs[i0], ys[i0], zs[i0]],
        [xs[i1], ys[i1], zs[i1]],
        [xs[i2], ys[i2], zs[i2]],
        [xs[i3], ys[i3], zs[i3]]
      );
      if (q <= 1e-12) return { minQ: 0, meanQ: 0, valid: false };
      if (q < minQ) minQ = q;
      sumQ += q;
    }
    return { minQ, meanQ: tets.length > 0 ? sumQ / tets.length : 1, valid: true };
  };

  for (let iter = 0; iter < maxIter; iter++) {
    for (let i = 0; i < nNodes; i++) {
      if (fixed[i] || neighbors[i].size === 0 || incident[i].length === 0) continue;
      let cx = 0;
      let cy = 0;
      let cz = 0;
      for (const nb of neighbors[i]) {
        cx += xs[nb];
        cy += ys[nb];
        cz += zs[nb];
      }
      const deg = neighbors[i].size;
      const oldX = xs[i];
      const oldY = ys[i];
      const oldZ = zs[i];
      const before = localQuality(i);
      xs[i] = cx / deg;
      ys[i] = cy / deg;
      zs[i] = cz / deg;
      const after = localQuality(i);
      const accept =
        after.valid &&
        (optMode === 'off' ||
          (optMode === 'mean' && after.meanQ >= before.meanQ) ||
          (optMode === 'minimum' && after.minQ >= before.minQ));
      if (!accept) {
        xs[i] = oldX;
        ys[i] = oldY;
        zs[i] = oldZ;
      }
    }
  }

  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: mesh.Elements,
    geometricOrder: mesh.GeometricOrder,
    maxElementSize: mesh.MaxElementSize,
    minElementSize: mesh.MinElementSize,
    elementRegions: mesh.ElementRegions,
    boundaryFaces: mesh.BoundaryFaces,
    vertexNodes: mesh.VertexNodes,
    edgeNodes3D: mesh.EdgeNodes3D,
  });
}

/**
 * Conforming 2-D red-green / Rivara longest-edge bisection refinement of a P1
 * {@link FEMesh} given a set of 0-based marked element indices.
 *
 * Guarantees a 100% conforming refined triangulation with zero hanging nodes
 * while preserving all boundary edge IDs and subdomain labels.
 */
export function refineMesh2D(mesh: FEMesh, markedElements: ReadonlySet<number>): FEMesh {
  return refineTriangleMesh(mesh, markedElements).mesh;
}

/** Method and boundary of {@link refineTriangleMesh}. */
export interface TriangleRefinement {
  /** Division of marked triangles: into four, or by bisection of the longest edge. */
  method?: 'regular' | 'longest';
  /** Geometry of the mesh; new boundary nodes then lie on its curved edges. */
  geometry?: PDEGeometry;
}

/**
 * Refine marked triangles of a linear mesh without hanging nodes.
 *
 * @returns The mesh, and for each new node, in order, the two nodes it lies between
 */
export function refineTriangleMesh(
  mesh: FEMesh,
  markedElements: ReadonlySet<number>,
  { method = 'regular', geometry }: TriangleRefinement = {}
): { mesh: FEMesh; parents: Array<[number, number]> } {
  if (mesh.Dimension !== 2) {
    throw new TypeError('refineMesh2D: only 2-D meshes are supported');
  }
  const xs = mesh.Nodes[0].slice();
  const ys = mesh.Nodes[1].slice();
  const nt = mesh.NumElements;
  const tris: Array<[number, number, number, number]> = [];
  for (let t = 0; t < nt; t++) {
    tris.push([
      mesh.Elements[0][t],
      mesh.Elements[1][t],
      mesh.Elements[2][t],
      mesh.ElementRegions[t] ?? 1,
    ]);
  }

  const edgeKey = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const edgeLenSq = (a: number, b: number) =>
    (xs[a - 1] - xs[b - 1]) ** 2 + (ys[a - 1] - ys[b - 1]) ** 2;

  const longestEdge = (a: number, b: number, c: number): [number, number] => {
    const lengths = [edgeLenSq(a, b), edgeLenSq(b, c), edgeLenSq(c, a)];
    const top = Math.max(...lengths);
    // Rounding must not make neighbours choose differently: take the smallest edge key
    const edges: Array<[number, number]> = [
      [a, b],
      [b, c],
      [c, a],
    ];
    return edges
      .filter((_, i) => lengths[i] >= top * (1 - 1e-12))
      .sort((p, q) => Math.min(...p) - Math.min(...q) || Math.max(...p) - Math.max(...q))[0];
  };

  // Midpoints on the boundary have a position on the geometric edge
  const curves = new Map(
    geometry ? planarCurvesOf(geometry).map((c, i) => [geometry.Edges[i].id, c.edge]) : []
  );
  const onBoundary = new Map(mesh.BoundaryEdges.map((be) => [edgeKey(be.n1, be.n2), be]));
  const parents: Array<[number, number]> = [];
  const edgeMid = new Map<string, number>();
  const getOrCreateMid = (a: number, b: number): number => {
    const k = edgeKey(a, b);
    const existing = edgeMid.get(k);
    if (existing !== undefined) return existing;
    const segment = onBoundary.get(k);
    const curve = segment && curves.get(segment.edgeID);
    if (curve && curve.type !== 2) {
      const point = evalAtomicCurve(curve, 0.5 * ((segment.s1 ?? 0) + (segment.s2 ?? 1)));
      xs.push(point.x);
      ys.push(point.y);
    } else {
      xs.push(0.5 * (xs[a - 1] + xs[b - 1]));
      ys.push(0.5 * (ys[a - 1] + ys[b - 1]));
    }
    parents.push([a, b]);
    const id = xs.length;
    edgeMid.set(k, id);
    return id;
  };

  // Mark all 3 edges of marked elements (red refinement), then close hanging nodes (green/Rivara)
  for (const idx of markedElements) {
    if (idx < 0 || idx >= nt) continue;
    const [a, b, c] = tris[idx];
    if (method === 'longest') {
      getOrCreateMid(...longestEdge(a, b, c));
      continue;
    }
    getOrCreateMid(a, b);
    getOrCreateMid(b, c);
    getOrCreateMid(c, a);
  }

  // Propagate closure: if an unmarked triangle has >= 2 split edges, split all 3 (red);
  // if 1 split edge, bisect cleanly (green) -> guaranteed 100% conforming!
  let changed = true;
  while (changed) {
    changed = false;
    for (let t = 0; t < nt; t++) {
      const [a, b, c] = tris[t];
      const m0 = edgeMid.has(edgeKey(a, b));
      const m1 = edgeMid.has(edgeKey(b, c));
      const m2 = edgeMid.has(edgeKey(c, a));
      const cnt = (m0 ? 1 : 0) + (m1 ? 1 : 0) + (m2 ? 1 : 0);
      if (method === 'longest') {
        const longest = longestEdge(a, b, c);
        if (cnt > 0 && !edgeMid.has(edgeKey(...longest))) {
          getOrCreateMid(...longest);
          changed = true;
        }
      } else if (cnt === 2) {
        if (!m0) getOrCreateMid(a, b);
        if (!m1) getOrCreateMid(b, c);
        if (!m2) getOrCreateMid(c, a);
        changed = true;
      }
    }
  }

  const newE0: number[] = [];
  const newE1: number[] = [];
  const newE2: number[] = [];
  const newReg: number[] = [];
  const pushTri = (a: number, b: number, c: number, reg: number) => {
    if (triSignedArea2D(xs[a - 1], ys[a - 1], xs[b - 1], ys[b - 1], xs[c - 1], ys[c - 1]) < 0) {
      newE0.push(a);
      newE1.push(c);
      newE2.push(b);
    } else {
      newE0.push(a);
      newE1.push(b);
      newE2.push(c);
    }
    newReg.push(reg);
  };

  /** Halve a triangle at `mid` on the edge from `a` to `b`, then halve parts with a split edge. */
  const bisect = (a: number, b: number, c: number, mid: number, reg: number): void => {
    for (const [p, q] of [
      [c, a],
      [b, c],
    ]) {
      const inner = edgeMid.get(edgeKey(p, q));
      if (inner === undefined) pushTri(p, q, mid, reg);
      else {
        pushTri(p, inner, mid, reg);
        pushTri(inner, q, mid, reg);
      }
    }
  };

  for (let t = 0; t < nt; t++) {
    const [a, b, c, reg] = tris[t];
    if (method === 'longest') {
      const [p, q] = longestEdge(a, b, c);
      const mid = edgeMid.get(edgeKey(p, q));
      if (mid === undefined) pushTri(a, b, c, reg);
      else bisect(p, q, a + b + c - p - q, mid, reg);
      continue;
    }
    const mab = edgeMid.get(edgeKey(a, b));
    const mbc = edgeMid.get(edgeKey(b, c));
    const mca = edgeMid.get(edgeKey(c, a));

    if (mab !== undefined && mbc !== undefined && mca !== undefined) {
      // Red 1-to-4 subdivision
      pushTri(a, mab, mca, reg);
      pushTri(mab, b, mbc, reg);
      pushTri(mca, mbc, c, reg);
      pushTri(mab, mbc, mca, reg);
    } else if (mab !== undefined) {
      // Green 1-to-2 bisection
      pushTri(a, mab, c, reg);
      pushTri(mab, b, c, reg);
    } else if (mbc !== undefined) {
      pushTri(a, b, mbc, reg);
      pushTri(a, mbc, c, reg);
    } else if (mca !== undefined) {
      pushTri(a, b, mca, reg);
      pushTri(mca, b, c, reg);
    } else {
      pushTri(a, b, c, reg);
    }
  }

  // Split any boundary edges whose midpoint was created
  const newBEdges: FEMeshBoundaryEdge[] = [];
  for (const be of mesh.BoundaryEdges) {
    const m = edgeMid.get(edgeKey(be.n1, be.n2));
    if (m !== undefined) {
      const { s1, s2 } = be;
      const s = s1 === undefined || s2 === undefined ? undefined : 0.5 * (s1 + s2);
      const common = { edgeID: be.edgeID, leftFace: be.leftFace, rightFace: be.rightFace };
      newBEdges.push(
        { ...common, n1: be.n1, n2: m, s1, s2: s },
        { ...common, n1: m, n2: be.n2, s1: s, s2 }
      );
    } else {
      newBEdges.push({ ...be });
    }
  }

  let maxH = 0;
  let minH = Infinity;
  for (let i = 0; i < newE0.length; i++) {
    const l1 = Math.sqrt(edgeLenSq(newE0[i], newE1[i]));
    const l2 = Math.sqrt(edgeLenSq(newE1[i], newE2[i]));
    const l3 = Math.sqrt(edgeLenSq(newE2[i], newE0[i]));
    maxH = Math.max(maxH, l1, l2, l3);
    minH = Math.min(minH, l1, l2, l3);
  }

  const refined = new FEMesh({
    dimension: 2,
    nodes: [xs, ys],
    elements: [newE0, newE1, newE2],
    geometricOrder: 'linear',
    maxElementSize: maxH || mesh.MaxElementSize,
    minElementSize: Number.isFinite(minH) ? minH : mesh.MinElementSize,
    elementRegions: newReg,
    boundaryEdges: newBEdges,
    vertexNodes: mesh.VertexNodes,
  });
  return { mesh: refined, parents };
}
