/**
 * Relations between a tetrahedral mesh and its geometry: orientation of elements,
 * the geometric face of each boundary triangle, and the nodes on vertices and edges.
 *
 * @packageDocumentation
 */

import {
  applyAffineInverse,
  determinant3,
  type PDEGeometry,
  type PDEGeometryFace,
} from '../pde-geometry/geometry-base.js';
import {
  distanceToConicArc,
  distanceToSurface,
  distanceToTriangle,
} from '../pde-geometry/nearest-entities.js';
import { tetSignedVolume3D, type FEMeshBoundaryFace } from './fe-mesh.js';

/** Ensure positive signed volume on a 4-node tetrahedron by swapping nodes 2 and 3 if needed. */
export function orientTet(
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

/** A face with a distance function; a distance above `limit` may be returned as `Infinity`. */
interface FaceProbe {
  readonly face: PDEGeometryFace;
  distance(p: readonly number[], limit: number): number;
}

function faceProbe(geom: PDEGeometry, face: PDEGeometryFace): FaceProbe {
  const { surface } = face;
  if (surface) {
    const { frame } = surface;
    if (!frame) return { face, distance: (p) => distanceToSurface(p, surface) };
    // In the frame of the surface: zero on the surface, which is all that matters here
    const local = { ...surface, frame: undefined };
    const scale = Math.cbrt(Math.abs(determinant3(frame.matrix)));
    return {
      face,
      distance: (p) => scale * distanceToSurface(applyAffineInverse(frame, p), local),
    };
  }
  const triangles = (face.triangles ?? []).map((t) => {
    const corners = t.map((i) => geom.Vertices[i]);
    const center = [0, 1, 2].map((d) => (corners[0][d] + corners[1][d] + corners[2][d]) / 3);
    const radius = Math.max(
      ...corners.map((q) => Math.hypot(q[0] - center[0], q[1] - center[1], q[2] - center[2]))
    );
    return { corners, center, radius };
  });
  return {
    face,
    distance: (p, limit) => {
      let best = Infinity;
      for (const { corners, center, radius } of triangles) {
        const reach = Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]) - radius;
        if (reach >= Math.min(best, limit)) continue;
        best = Math.min(best, distanceToTriangle(p, corners[0], corners[1], corners[2]));
      }
      return best;
    },
  };
}

/**
 * Extract boundary triangle faces of a 3-D tetrahedral mesh and match each to
 * the geometric face ID of `geom`.
 */
export function classifyBoundaryFaces3D(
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

  const [[x0, x1], [y0, y1], [z0, z1]] = geom.bounds();
  // A small weight: the direction decides between faces at one distance only
  const tieWeight = 1e-3 * Math.hypot(x1 - x0, y1 - y0, z1 - z0);
  const probes = geom.Faces.map((f) => faceProbe(geom, f));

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

    // The geometric face holds all three corners
    let bestFaceId = 1;
    let bestScore = Infinity;
    for (const probe of probes) {
      const { normal, cells } = probe.face;
      if (cells.length > 0 && !cells.includes(entry.cellID)) continue;
      let score =
        normal === undefined
          ? 0
          : tieWeight * (1 - Math.abs(nx * normal[0] + ny * normal[1] + nz * normal[2]));
      for (const p of [pa, pb, pc]) {
        if (score >= bestScore) break;
        score = Math.max(score, probe.distance(p, bestScore));
      }
      if (score < bestScore) {
        bestScore = score;
        bestFaceId = probe.face.id;
      }
    }
    out.push({ nodes: [a, b, c], faceID: bestFaceId, cellID: entry.cellID });
  }
  return out;
}

/** Match 3-D geometric vertices and sharp edges to mesh node IDs. */
export function mapVerticesAndEdges3D(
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
    if (edge.arc) {
      const { center, u, v } = edge.arc;
      const reach = Math.hypot(...u) + Math.hypot(...v);
      const onArc: number[] = [];
      for (let k = 0; k < xs.length; k++) {
        const p = [xs[k], ys[k], zs[k]];
        const apart = Math.hypot(p[0] - center[0], p[1] - center[1], p[2] - center[2]);
        if (apart <= reach && distanceToConicArc(p, edge.arc) < tol * reach) onArc.push(k + 1);
      }
      edgeNodes3D.set(edge.id, onArc);
      continue;
    }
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
