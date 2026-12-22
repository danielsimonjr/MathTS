/**
 * 3-D tetrahedral finite-element mesh generator (P1 linear and P2 quadratic).
 *
 * Supports:
 * - Cuboids via exact face-conforming Freudenthal 6-tetrahedron subdivision
 * - Extruded 2-D geometries and cylinders via conforming 3-tet-per-prism
 *   decomposition (globally ordered face diagonals guarantee zero hanging nodes)
 * - Spheres via smooth cubed-sphere Freudenthal mapping onto the exact ball
 * - Embedded 3-D tetrahedral meshes (`geometryFromMesh`) and general polyhedra
 * - Quadratic P2 elevation (10-node tetrahedra)
 *
 * @packageDocumentation
 */

import type { PDEMeshOptions } from '../pde-core/types.js';
import {
  DiscreteGeometry,
  PDEGeometry,
  type PDEGeometryCell,
} from '../pde-geometry/geometry-base.js';
import { FEMesh, tetSignedVolume3D, type FEMeshBoundaryFace } from './fe-mesh.js';
import { generateMesh2D } from './mesh-2d.js';

/** Ensure positive signed volume on a 4-node tetrahedron by swapping nodes 2 and 3 if needed. */
function orientTet(
  xs: readonly number[],
  ys: readonly number[],
  zs: readonly number[],
  a: number,
  b: number,
  c: number,
  d: number
): [number, number, number, number] {
  const va = [xs[a - 1], ys[a - 1], zs[a - 1]];
  const vb = [xs[b - 1], ys[b - 1], zs[b - 1]];
  const vc = [xs[c - 1], ys[c - 1], zs[c - 1]];
  const vd = [xs[d - 1], ys[d - 1], zs[d - 1]];
  return tetSignedVolume3D(va, vb, vc, vd) < 0 ? [a, b, d, c] : [a, b, c, d];
}

/** Elevate a 3-D linear P1 tetrahedral mesh to quadratic P2 (10-node tetrahedra). */
export function elevateMesh3DToQuadratic(mesh: FEMesh): FEMesh {
  if (mesh.GeometricOrder === 'quadratic') return mesh;
  const xs = mesh.Nodes[0].slice();
  const ys = mesh.Nodes[1].slice();
  const zs = mesh.Nodes[2].slice();
  const nt = mesh.NumElements;
  const midMap = new Map<string, number>();

  const getMid = (u1: number, v1: number): number => {
    const lo = Math.min(u1, v1);
    const hi = Math.max(u1, v1);
    const key = `${lo},${hi}`;
    const existing = midMap.get(key);
    if (existing !== undefined) return existing;
    xs.push(0.5 * (xs[lo - 1] + xs[hi - 1]));
    ys.push(0.5 * (ys[lo - 1] + ys[hi - 1]));
    zs.push(0.5 * (zs[lo - 1] + zs[hi - 1]));
    const id = xs.length;
    midMap.set(key, id);
    return id;
  };

  const rows: number[][] = Array.from({ length: 10 }, () => new Array<number>(nt));
  for (let t = 0; t < nt; t++) {
    const v0 = mesh.Elements[0][t];
    const v1 = mesh.Elements[1][t];
    const v2 = mesh.Elements[2][t];
    const v3 = mesh.Elements[3][t];
    rows[0][t] = v0;
    rows[1][t] = v1;
    rows[2][t] = v2;
    rows[3][t] = v3;
    rows[4][t] = getMid(v0, v1);
    rows[5][t] = getMid(v1, v2);
    rows[6][t] = getMid(v2, v0);
    rows[7][t] = getMid(v0, v3);
    rows[8][t] = getMid(v1, v3);
    rows[9][t] = getMid(v2, v3);
  }

  const bFaces: FEMeshBoundaryFace[] = mesh.BoundaryFaces.map((bf) => ({
    ...bf,
    midNodes: [
      getMid(bf.nodes[0], bf.nodes[1]),
      getMid(bf.nodes[1], bf.nodes[2]),
      getMid(bf.nodes[2], bf.nodes[0]),
    ],
  }));

  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: rows,
    geometricOrder: 'quadratic',
    maxElementSize: mesh.MaxElementSize,
    minElementSize: mesh.MinElementSize,
    elementRegions: mesh.ElementRegions,
    boundaryFaces: bFaces,
    vertexNodes: mesh.VertexNodes,
    edgeNodes3D: mesh.EdgeNodes3D,
  });
}

/**
 * Extract boundary triangle faces of a 3-D tetrahedral mesh and match each to
 * the closest geometric face ID of `geom`.
 */
function classifyBoundaryFaces3D(
  geom: PDEGeometry,
  xs: readonly number[],
  ys: readonly number[],
  zs: readonly number[],
  tets: readonly [number[], number[], number[], number[]],
  regions: readonly number[]
): FEMeshBoundaryFace[] {
  const faceMap = new Map<
    string,
    { count: number; nodes: [number, number, number]; opp: number; cellID: number }
  >();
  const nt = tets[0].length;

  const addFace = (a: number, b: number, c: number, opp: number, cellID: number) => {
    const key = [a, b, c].sort((x, y) => x - y).join(',');
    const existing = faceMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      faceMap.set(key, { count: 1, nodes: [a, b, c], opp, cellID });
    }
  };

  for (let e = 0; e < nt; e++) {
    const v0 = tets[0][e];
    const v1 = tets[1][e];
    const v2 = tets[2][e];
    const v3 = tets[3][e];
    const reg = regions[e] ?? 1;
    addFace(v0, v1, v2, v3, reg);
    addFace(v0, v1, v3, v2, reg);
    addFace(v0, v2, v3, v1, reg);
    addFace(v1, v2, v3, v0, reg);
  }

  // Precompute geometric face planes / centroids for fast matching
  const geomFaceInfo = geom.Faces.map((f) => {
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let cnt = 0;
    const sampleVerts: number[][] = [];
    if (f.triangles && f.triangles.length > 0) {
      const seen = new Set<number>();
      for (const [i, j, k] of f.triangles) {
        for (const v of [i, j, k]) {
          if (!seen.has(v)) {
            seen.add(v);
            const pt = geom.Vertices[v];
            if (pt) {
              cx += pt[0];
              cy += pt[1];
              cz += pt[2];
              cnt++;
              sampleVerts.push(pt);
            }
          }
        }
      }
    }
    const ref = cnt > 0 ? [cx / cnt, cy / cnt, cz / cnt] : [0, 0, 0];
    return { id: f.id, normal: f.normal, ref, sampleVerts };
  });

  const out: FEMeshBoundaryFace[] = [];
  for (const entry of faceMap.values()) {
    if (entry.count !== 1) continue;
    let [a, b, c] = entry.nodes;
    const pa = [xs[a - 1], ys[a - 1], zs[a - 1]];
    const pb = [xs[b - 1], ys[b - 1], zs[b - 1]];
    const pc = [xs[c - 1], ys[c - 1], zs[c - 1]];
    const po = [xs[entry.opp - 1], ys[entry.opp - 1], zs[entry.opp - 1]];
    const e1x = pb[0] - pa[0];
    const e1y = pb[1] - pa[1];
    const e1z = pb[2] - pa[2];
    const e2x = pc[0] - pa[0];
    const e2y = pc[1] - pa[1];
    const e2z = pc[2] - pa[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    if (nx * (po[0] - pa[0]) + ny * (po[1] - pa[1]) + nz * (po[2] - pa[2]) > 0) {
      [b, c] = [c, b];
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 0) {
      nx /= nLen;
      ny /= nLen;
      nz /= nLen;
    }

    const mx = (pa[0] + pb[0] + pc[0]) / 3;
    const my = (pa[1] + pb[1] + pc[1]) / 3;
    const mz = (pa[2] + pb[2] + pc[2]) / 3;

    // Match to geometric face by normal alignment + plane distance
    let bestFaceId = 1;
    let bestScore = Infinity;
    for (const gf of geomFaceInfo) {
      let score: number;
      if (gf.normal) {
        const align = nx * gf.normal[0] + ny * gf.normal[1] + nz * gf.normal[2];
        const planeDist = Math.abs(
          (mx - gf.ref[0]) * gf.normal[0] +
            (my - gf.ref[1]) * gf.normal[1] +
            (mz - gf.ref[2]) * gf.normal[2]
        );
        score = (1 - align) * 10 + planeDist;
      } else {
        score = Math.hypot(mx - gf.ref[0], my - gf.ref[1], mz - gf.ref[2]);
      }
      if (score < bestScore) {
        bestScore = score;
        bestFaceId = gf.id;
      }
    }
    out.push({ nodes: [a, b, c], faceID: bestFaceId, cellID: entry.cellID });
  }
  return out;
}

/** Match 3-D geometric vertices and sharp edges to mesh node IDs. */
function mapVerticesAndEdges3D(
  geom: PDEGeometry,
  xs: readonly number[],
  ys: readonly number[],
  zs: readonly number[]
): { vertexNodes: Map<number, number>; edgeNodes3D: Map<number, number[]> } {
  const vertexNodes = new Map<number, number>();
  for (let vi = 0; vi < geom.Vertices.length; vi++) {
    const [vx, vy, vz] = geom.Vertices[vi];
    let best = 1;
    let bestD = Infinity;
    for (let k = 0; k < xs.length; k++) {
      const d = Math.hypot(xs[k] - vx, ys[k] - vy, zs[k] - vz);
      if (d < bestD) {
        bestD = d;
        best = k + 1;
      }
    }
    vertexNodes.set(vi + 1, best);
  }

  const edgeNodes3D = new Map<number, number[]>();
  const tol = 1e-6;
  for (const edge of geom.Edges) {
    const a = geom.Vertices[edge.startVertex - 1];
    const b = geom.Vertices[edge.endVertex - 1];
    if (!a || !b) continue;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const lenSq = dx * dx + dy * dy + dz * dz;
    if (lenSq < 1e-24) continue;
    const nodesOnEdge: number[] = [];
    for (let k = 0; k < xs.length; k++) {
      const px = xs[k] - a[0];
      const py = ys[k] - a[1];
      const pz = zs[k] - a[2];
      const t = (px * dx + py * dy + pz * dz) / lenSq;
      if (t < -tol || t > 1 + tol) continue;
      const rx = px - t * dx;
      const ry = py - t * dy;
      const rz = pz - t * dz;
      if (Math.hypot(rx, ry, rz) < tol * Math.max(1, Math.sqrt(lenSq))) {
        nodesOnEdge.push(k + 1);
      }
    }
    edgeNodes3D.set(edge.id, nodesOnEdge);
  }
  return { vertexNodes, edgeNodes3D };
}

/**
 * Conforming Freudenthal 6-tetrahedron grid on a 3-D cuboid `[x0, x1] × [y0, y1] × [z0, z1]`.
 */
function generateCuboidMesh3D(
  geom: PDEGeometry,
  x: readonly [number, number],
  y: readonly [number, number],
  z: readonly [number, number],
  hMax: number,
  hMin: number
): FEMesh {
  const nx = Math.max(2, Math.ceil((x[1] - x[0]) / hMax));
  const ny = Math.max(2, Math.ceil((y[1] - y[0]) / hMax));
  const nz = Math.max(2, Math.ceil((z[1] - z[0]) / hMax));
  const dx = (x[1] - x[0]) / nx;
  const dy = (y[1] - y[0]) / ny;
  const dz = (z[1] - z[0]) / nz;

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let k = 0; k <= nz; k++) {
    const zk = k === nz ? z[1] : z[0] + k * dz;
    for (let j = 0; j <= ny; j++) {
      const yj = j === ny ? y[1] : y[0] + j * dy;
      for (let i = 0; i <= nx; i++) {
        const xi = i === nx ? x[1] : x[0] + i * dx;
        xs.push(xi);
        ys.push(yj);
        zs.push(zk);
      }
    }
  }
  const nid = (i: number, j: number, k: number) => k * (ny + 1) * (nx + 1) + j * (nx + 1) + i + 1;

  const e0: number[] = [];
  const e1: number[] = [];
  const e2: number[] = [];
  const e3: number[] = [];

  for (let k = 0; k < nz; k++) {
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const v000 = nid(i, j, k);
        const v100 = nid(i + 1, j, k);
        const v010 = nid(i, j + 1, k);
        const v110 = nid(i + 1, j + 1, k);
        const v001 = nid(i, j, k + 1);
        const v101 = nid(i + 1, j, k + 1);
        const v011 = nid(i, j + 1, k + 1);
        const v111 = nid(i + 1, j + 1, k + 1);

        // Kuhn / Freudenthal 6-tet decomposition (all share diagonal v000-v111 -> 100% face-conforming!)
        const cubeTets: Array<[number, number, number, number]> = [
          [v000, v100, v110, v111],
          [v000, v100, v111, v101],
          [v000, v101, v111, v001],
          [v000, v001, v111, v011],
          [v000, v011, v111, v010],
          [v000, v010, v111, v110],
        ];
        for (const [a, b, c, d] of cubeTets) {
          const [oa, ob, oc, od] = orientTet(xs, ys, zs, a, b, c, d);
          e0.push(oa);
          e1.push(ob);
          e2.push(oc);
          e3.push(od);
        }
      }
    }
  }

  const regions = new Array<number>(e0.length).fill(1);
  const bFaces = classifyBoundaryFaces3D(geom, xs, ys, zs, [e0, e1, e2, e3], regions);
  const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);

  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: [e0, e1, e2, e3],
    geometricOrder: 'linear',
    maxElementSize: Math.hypot(dx, dy, dz),
    minElementSize: Math.min(dx, dy, dz, hMin),
    elementRegions: regions,
    boundaryFaces: bFaces,
    vertexNodes,
    edgeNodes3D,
  });
}

/**
 * Conforming 3-tetrahedron decomposition of a triangular prism `(b0, b1, b2) -> (t0, t1, t2)`
 * using canonical minimum-index vertex rotation so adjacent prisms ALWAYS agree on shared
 * quadrilateral face diagonals (Dompierre et al. 1999).
 */
function decomposePrismToTets(
  b0: number,
  b1: number,
  b2: number,
  t0: number,
  t1: number,
  t2: number
): Array<[number, number, number, number]> {
  // Rotate so b0 is the smallest 2-D vertex index in the triangle
  let a0 = b0;
  let a1 = b1;
  let a2 = b2;
  let c0 = t0;
  let c1 = t1;
  let c2 = t2;
  if (a1 < a0 && a1 < a2) {
    [a0, a1, a2] = [a1, a2, a0];
    [c0, c1, c2] = [c1, c2, c0];
  } else if (a2 < a0 && a2 < a1) {
    [a0, a1, a2] = [a2, a0, a1];
    [c0, c1, c2] = [c2, c0, c1];
  }
  if (a1 < a2) {
    return [
      [a0, a1, a2, c2],
      [a0, a1, c2, c1],
      [a0, c1, c2, c0],
    ];
  }
  return [
    [a0, a1, a2, c1],
    [a0, a2, c1, c2],
    [a0, c1, c2, c0],
  ];
}

/** Generate a 3-D mesh by extruding a 2-D base triangulation into `nz` conforming prism layers. */
function generateExtrudedMesh3D(
  geom: PDEGeometry,
  polygon: Array<[number, number]>,
  holes: Array<Array<[number, number]>> | undefined,
  zRange: readonly [number, number],
  hMax: number,
  hMin: number
): FEMesh {
  const baseGeom = new DiscreteGeometry({
    dimension: 2,
    vertices: polygon.map((p) => [p[0], p[1]]),
    edges: polygon.map((_, i) => ({
      id: i + 1,
      curveType: 'line',
      startVertex: i + 1,
      endVertex: ((i + 1) % polygon.length) + 1,
      leftFace: 1,
      rightFace: 0,
      faces: [1],
    })),
    faces: [
      {
        id: 1,
        edges: polygon.map((_, i) => i + 1),
        polygon,
        holes,
        cells: [],
        faceArea: 1,
      },
    ],
    cells: [],
  });
  const mesh2d = generateMesh2D(baseGeom, { Hmax: hMax, Hmin: hMin, GeometricOrder: 'linear' });
  const n2 = mesh2d.NumNodes;
  const nt2 = mesh2d.NumElements;
  const [z0, z1] = zRange;
  const nz = Math.max(2, Math.ceil((z1 - z0) / hMax));
  const dz = (z1 - z0) / nz;

  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  for (let k = 0; k <= nz; k++) {
    const zk = k === nz ? z1 : z0 + k * dz;
    for (let i = 0; i < n2; i++) {
      xs.push(mesh2d.Nodes[0][i]);
      ys.push(mesh2d.Nodes[1][i]);
      zs.push(zk);
    }
  }

  const e0: number[] = [];
  const e1: number[] = [];
  const e2: number[] = [];
  const e3: number[] = [];
  for (let k = 0; k < nz; k++) {
    const offB = k * n2;
    const offT = (k + 1) * n2;
    for (let t = 0; t < nt2; t++) {
      const i0 = mesh2d.Elements[0][t];
      const i1 = mesh2d.Elements[1][t];
      const i2 = mesh2d.Elements[2][t];
      const tets = decomposePrismToTets(
        offB + i0,
        offB + i1,
        offB + i2,
        offT + i0,
        offT + i1,
        offT + i2
      );
      for (const [a, b, c, d] of tets) {
        const [oa, ob, oc, od] = orientTet(xs, ys, zs, a, b, c, d);
        e0.push(oa);
        e1.push(ob);
        e2.push(oc);
        e3.push(od);
      }
    }
  }

  const regions = new Array<number>(e0.length).fill(1);
  const bFaces = classifyBoundaryFaces3D(geom, xs, ys, zs, [e0, e1, e2, e3], regions);
  const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);

  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: [e0, e1, e2, e3],
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions: regions,
    boundaryFaces: bFaces,
    vertexNodes,
    edgeNodes3D,
  });
}

/** Generate a smooth conforming tetrahedral mesh for a 3-D sphere via cube-to-ball mapping. */
function generateSphereMesh3D(
  geom: PDEGeometry,
  center: readonly [number, number, number],
  radius: number,
  hMax: number,
  hMin: number
): FEMesh {
  const n = Math.max(2, Math.ceil((2 * radius) / hMax));
  const cube = generateCuboidMesh3D(geom, [-1, 1], [-1, 1], [-1, 1], 2 / n, 2 / n);
  const xs = cube.Nodes[0].slice();
  const ys = cube.Nodes[1].slice();
  const zs = cube.Nodes[2].slice();

  // Elliptical cube-to-ball diffeomorphism: maps [-1, 1]^3 smoothly onto unit ball B^3
  for (let i = 0; i < xs.length; i++) {
    const x = xs[i];
    const y = ys[i];
    const z = zs[i];
    const x2 = x * x;
    const y2 = y * y;
    const z2 = z * z;
    const sx = x * Math.sqrt(Math.max(0, 1 - y2 / 2 - z2 / 2 + (y2 * z2) / 3));
    const sy = y * Math.sqrt(Math.max(0, 1 - z2 / 2 - x2 / 2 + (z2 * x2) / 3));
    const sz = z * Math.sqrt(Math.max(0, 1 - x2 / 2 - y2 / 2 + (x2 * y2) / 3));
    xs[i] = center[0] + radius * sx;
    ys[i] = center[1] + radius * sy;
    zs[i] = center[2] + radius * sz;
  }

  const tets: [number[], number[], number[], number[]] = [
    cube.Elements[0].slice(),
    cube.Elements[1].slice(),
    cube.Elements[2].slice(),
    cube.Elements[3].slice(),
  ];
  const regions = new Array<number>(tets[0].length).fill(1);
  const bFaces = classifyBoundaryFaces3D(geom, xs, ys, zs, tets, regions);
  const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);

  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: tets,
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions: regions,
    boundaryFaces: bFaces,
    vertexNodes,
    edgeNodes3D,
  });
}

/** Generate a 3-D tetrahedral mesh for a general `PDEGeometry` via bounding-box Freudenthal carving. */
function generateGeneral3DMesh(geom: PDEGeometry, hMax: number, hMin: number): FEMesh {
  const [[x0, x1], [y0, y1], [z0, z1]] = geom.bounds();
  const raw = generateCuboidMesh3D(geom, [x0, x1], [y0, y1], [z0, z1], hMax, hMin);
  const keptE0: number[] = [];
  const keptE1: number[] = [];
  const keptE2: number[] = [];
  const keptE3: number[] = [];
  const keptReg: number[] = [];

  for (let e = 0; e < raw.NumElements; e++) {
    const a = raw.nodeCoords(raw.Elements[0][e]);
    const b = raw.nodeCoords(raw.Elements[1][e]);
    const c = raw.nodeCoords(raw.Elements[2][e]);
    const d = raw.nodeCoords(raw.Elements[3][e]);
    const cx = 0.25 * (a[0] + b[0] + c[0] + d[0]);
    const cy = 0.25 * (a[1] + b[1] + c[1] + d[1]);
    const cz = 0.25 * (a[2] + b[2] + c[2] + d[2]);
    const cid = geom.findCellPoint([cx, cy, cz]);
    if (Number.isFinite(cid) && cid > 0) {
      keptE0.push(raw.Elements[0][e]);
      keptE1.push(raw.Elements[1][e]);
      keptE2.push(raw.Elements[2][e]);
      keptE3.push(raw.Elements[3][e]);
      keptReg.push(cid);
    }
  }

  // Fallback for very coarse thin polyhedra: keep centroid-star tetrahedra from surface triangles
  if (keptE0.length === 0) {
    const xs = geom.Vertices.map((v) => v[0]);
    const ys = geom.Vertices.map((v) => v[1]);
    const zs = geom.Vertices.map((v) => v[2]);
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (let i = 0; i < xs.length; i++) {
      cx += xs[i];
      cy += ys[i];
      cz += zs[i];
    }
    cx /= xs.length;
    cy /= ys.length;
    cz /= zs.length;
    xs.push(cx);
    ys.push(cy);
    zs.push(cz);
    const centerNode = xs.length;
    for (const face of geom.Faces) {
      for (const [a, b, c] of face.triangles ?? []) {
        const [oa, ob, oc, od] = orientTet(xs, ys, zs, a + 1, b + 1, c + 1, centerNode);
        keptE0.push(oa);
        keptE1.push(ob);
        keptE2.push(oc);
        keptE3.push(od);
        keptReg.push(face.cells[0] ?? 1);
      }
    }
    const bFaces = classifyBoundaryFaces3D(
      geom,
      xs,
      ys,
      zs,
      [keptE0, keptE1, keptE2, keptE3],
      keptReg
    );
    const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);
    return new FEMesh({
      dimension: 3,
      nodes: [xs, ys, zs],
      elements: [keptE0, keptE1, keptE2, keptE3],
      geometricOrder: 'linear',
      maxElementSize: hMax,
      minElementSize: hMin,
      elementRegions: keptReg,
      boundaryFaces: bFaces,
      vertexNodes,
      edgeNodes3D,
    });
  }

  // Compact surviving nodes
  const remap = new Map<number, number>();
  const xs: number[] = [];
  const ys: number[] = [];
  const zs: number[] = [];
  const mapN = (old1: number): number => {
    const cur = remap.get(old1);
    if (cur !== undefined) return cur;
    const p = raw.nodeCoords(old1);
    xs.push(p[0]);
    ys.push(p[1]);
    zs.push(p[2]);
    const id = xs.length;
    remap.set(old1, id);
    return id;
  };
  for (let i = 0; i < keptE0.length; i++) {
    keptE0[i] = mapN(keptE0[i]);
    keptE1[i] = mapN(keptE1[i]);
    keptE2[i] = mapN(keptE2[i]);
    keptE3[i] = mapN(keptE3[i]);
  }
  const bFaces = classifyBoundaryFaces3D(
    geom,
    xs,
    ys,
    zs,
    [keptE0, keptE1, keptE2, keptE3],
    keptReg
  );
  const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);
  return new FEMesh({
    dimension: 3,
    nodes: [xs, ys, zs],
    elements: [keptE0, keptE1, keptE2, keptE3],
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions: keptReg,
    boundaryFaces: bFaces,
    vertexNodes,
    edgeNodes3D,
  });
}

/** Generate a 3-D tetrahedral {@link FEMesh} for a 3-D {@link PDEGeometry}. */
export function generateMesh3D(geom: PDEGeometry, options?: PDEMeshOptions): FEMesh {
  const [[xmin, xmax], [ymin, ymax], [zmin, zmax]] = geom.bounds();
  const diag = Math.hypot(xmax - xmin, ymax - ymin, zmax - zmin);
  const hMax = options?.Hmax ?? Math.max(diag / 5, 1e-6);
  const hMin = options?.Hmin ?? hMax * 0.25;
  const order = options?.GeometricOrder ?? 'linear';

  // Embedded 3-D tetrahedral mesh from geometryFromMesh
  if (geom.SourceElements && geom.SourceElements.length > 0 && options?.Hmax === undefined) {
    const xs = geom.Vertices.map((v) => v[0]);
    const ys = geom.Vertices.map((v) => v[1]);
    const zs = geom.Vertices.map((v) => v[2]);
    const nt = geom.SourceElements.length;
    const e0 = new Array<number>(nt);
    const e1 = new Array<number>(nt);
    const e2 = new Array<number>(nt);
    const e3 = new Array<number>(nt);
    for (let i = 0; i < nt; i++) {
      const [a, b, c, d] = geom.SourceElements[i];
      const [oa, ob, oc, od] = orientTet(xs, ys, zs, a, b, c, d);
      e0[i] = oa;
      e1[i] = ob;
      e2[i] = oc;
      e3[i] = od;
    }
    const regions = geom.SourceElementRegions ?? new Array<number>(nt).fill(1);
    const bFaces = classifyBoundaryFaces3D(geom, xs, ys, zs, [e0, e1, e2, e3], regions);
    const { vertexNodes, edgeNodes3D } = mapVerticesAndEdges3D(geom, xs, ys, zs);
    const baseMesh = new FEMesh({
      dimension: 3,
      nodes: [xs, ys, zs],
      elements: [e0, e1, e2, e3],
      geometricOrder: 'linear',
      maxElementSize: hMax,
      minElementSize: hMin,
      elementRegions: regions,
      boundaryFaces: bFaces,
      vertexNodes,
      edgeNodes3D,
    });
    return order === 'quadratic' ? elevateMesh3DToQuadratic(baseMesh) : baseMesh;
  }

  let linearMesh: FEMesh;
  const solidCells: PDEGeometryCell[] = geom.Cells.filter((c) => !c.isVoid);
  const hasVoids = geom.Cells.some((c) => c.isVoid);

  if (solidCells.length === 1 && !hasVoids) {
    const prim = solidCells[0].primitive;
    if (prim?.kind === 'cuboid') {
      linearMesh = generateCuboidMesh3D(geom, prim.x, prim.y, prim.z, hMax, hMin);
    } else if (prim?.kind === 'extrusion') {
      linearMesh = generateExtrudedMesh3D(geom, prim.polygon, prim.holes, prim.z, hMax, hMin);
    } else if (prim?.kind === 'cylinder') {
      const nSeg = Math.max(12, Math.ceil((2 * Math.PI * prim.radius) / hMax));
      const poly: Array<[number, number]> = Array.from({ length: nSeg }, (_, i) => {
        const a = (2 * Math.PI * i) / nSeg;
        return [
          prim.center[0] + prim.radius * Math.cos(a),
          prim.center[1] + prim.radius * Math.sin(a),
        ];
      });
      linearMesh = generateExtrudedMesh3D(geom, poly, undefined, prim.z, hMax, hMin);
    } else if (prim?.kind === 'sphere') {
      linearMesh = generateSphereMesh3D(geom, prim.center, prim.radius, hMax, hMin);
    } else {
      linearMesh = generateGeneral3DMesh(geom, hMax, hMin);
    }
  } else {
    linearMesh = generateGeneral3DMesh(geom, hMax, hMin);
  }

  return order === 'quadratic' ? elevateMesh3DToQuadratic(linearMesh) : linearMesh;
}
