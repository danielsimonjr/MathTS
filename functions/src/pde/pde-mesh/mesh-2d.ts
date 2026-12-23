/**
 * 2-D triangular finite-element mesh generator (P1 linear and P2 quadratic).
 *
 * Supports:
 * - Axis-aligned rectangles via structured-diagonal triangulation (exact edge IDs)
 * - General 2-D polygons, circles, ellipses, domains with holes/voids, and
 *   multi-subdomain CSG geometries via Delaunay triangulation + interior Steiner
 *   lattice + constrained boundary recovery + subdomain classification
 * - Embedded discrete 2-D triangulations (`geometryFromMesh`)
 * - Quadratic P2 elevation with exact boundary arc midpoint projection
 *
 * @packageDocumentation
 */

import type { PDEMeshOptions } from '../pde-core/types.js';
import type { PDEGeometry, PDEGeometryEdge } from '../pde-geometry/geometry-base.js';
import { curveParameter } from '../pde-geometry/csg.js';
import { planarCurvesOf } from '../pde-geometry/planar-boolean.js';
import { FEMesh, triSignedArea2D, type FEMeshBoundaryEdge } from './fe-mesh.js';

/**
 * Self-contained robust 2-D Bowyer-Watson Delaunay triangulator.
 *
 * Uses coordinate normalization, deterministic tiny perturbation (`1e-9`)
 * exclusively inside geometric predicates (preserving exact caller coordinates),
 * a tight well-conditioned super-triangle, and automatic cavity star-shapedness
 * repair so cocircular boundaries (circles/ellipses) and grid lattices always
 * yield a valid, non-overlapping triangulation.
 */
function triangulateDelaunay2D(
  pts: ReadonlyArray<readonly [number, number]>
): Array<[number, number, number]> {
  const n = pts.length;
  if (n < 3) return [];

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = pts[i][0];
    const y = pts[i][1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const cx = 0.5 * (minX + maxX);
  const cy = 0.5 * (minY + maxY);
  const scale = Math.max(maxX - minX, maxY - minY, 1e-12);

  const px = new Float64Array(n + 3);
  const py = new Float64Array(n + 3);
  for (let i = 0; i < n; i++) {
    const jx = Math.sin(12.9898 * (i + 1) + 78.233) * 1e-9;
    const jy = Math.cos(39.3468 * (i + 1) + 11.135) * 1e-9;
    px[i] = (pts[i][0] - cx) / scale + jx;
    py[i] = (pts[i][1] - cy) / scale + jy;
  }

  const s0 = n;
  const s1 = n + 1;
  const s2 = n + 2;
  px[s0] = -10;
  py[s0] = -10;
  px[s1] = 12;
  py[s1] = -10;
  px[s2] = 0;
  py[s2] = 12;

  const orient2d = (a: number, b: number, c: number): number =>
    (px[b] - px[a]) * (py[c] - py[a]) - (py[b] - py[a]) * (px[c] - px[a]);

  const inCircumcircle = (a: number, b: number, c: number, p: number): boolean => {
    const ax = px[a] - px[p];
    const ay = py[a] - py[p];
    const bx = px[b] - px[p];
    const by = py[b] - py[p];
    const cxp = px[c] - px[p];
    const cyp = py[c] - py[p];
    const det =
      (ax * ax + ay * ay) * (bx * cyp - by * cxp) -
      (bx * bx + by * by) * (ax * cyp - ay * cxp) +
      (cxp * cxp + cyp * cyp) * (ax * by - ay * bx);
    return det > 0;
  };

  interface Tri {
    a: number;
    b: number;
    c: number;
    alive: boolean;
  }

  const stride = n + 3;
  const triangles: Tri[] = [{ a: s0, b: s1, c: s2, alive: true }];
  const edgeMap = new Map<number, number>();
  edgeMap.set(s0 * stride + s1, 0);
  edgeMap.set(s1 * stride + s2, 0);
  edgeMap.set(s2 * stride + s0, 0);

  const order = Array.from({ length: n }, (_, i) => i).sort(
    (u, v) => px[u] - px[v] || py[u] - py[v]
  );

  for (const p of order) {
    const badSet = new Set<number>();
    for (let t = 0; t < triangles.length; t++) {
      const tri = triangles[t];
      if (!tri.alive) continue;
      if (inCircumcircle(tri.a, tri.b, tri.c, p)) {
        badSet.add(t);
      }
    }

    if (badSet.size === 0) {
      for (let t = 0; t < triangles.length; t++) {
        const tri = triangles[t];
        if (!tri.alive) continue;
        if (
          orient2d(tri.a, tri.b, p) >= 0 &&
          orient2d(tri.b, tri.c, p) >= 0 &&
          orient2d(tri.c, tri.a, p) >= 0
        ) {
          badSet.add(t);
          break;
        }
      }
      if (badSet.size === 0) continue;
    }

    // Repair cavity so every boundary edge is strictly visible from p (orient2d(u, v, p) > 0)
    let boundary: Array<[number, number]> = [];
    for (let repair = 0; repair < triangles.length; repair++) {
      boundary = [];
      let expanded = false;
      for (const t of badSet) {
        const tri = triangles[t];
        const edges: Array<[number, number]> = [
          [tri.a, tri.b],
          [tri.b, tri.c],
          [tri.c, tri.a],
        ];
        for (const [u, v] of edges) {
          const twin = edgeMap.get(v * stride + u);
          if (twin !== undefined && badSet.has(twin)) continue;
          if (orient2d(u, v, p) <= 0 && twin !== undefined && triangles[twin].alive) {
            badSet.add(twin);
            expanded = true;
            break;
          }
          boundary.push([u, v]);
        }
        if (expanded) break;
      }
      if (!expanded) break;
    }

    for (const t of badSet) {
      const tri = triangles[t];
      tri.alive = false;
      edgeMap.delete(tri.a * stride + tri.b);
      edgeMap.delete(tri.b * stride + tri.c);
      edgeMap.delete(tri.c * stride + tri.a);
    }

    for (const [u, v] of boundary) {
      if (orient2d(u, v, p) > 0) {
        const id = triangles.length;
        triangles.push({ a: u, b: v, c: p, alive: true });
        edgeMap.set(u * stride + v, id);
        edgeMap.set(v * stride + p, id);
        edgeMap.set(p * stride + u, id);
      }
    }
  }

  const out: Array<[number, number, number]> = [];
  for (let t = 0; t < triangles.length; t++) {
    const tri = triangles[t];
    if (!tri.alive) continue;
    if (tri.a >= n || tri.b >= n || tri.c >= n) continue;
    out.push([tri.a, tri.b, tri.c]);
  }
  return out;
}

/** Evaluate a point on a 2-D geometric edge at parameter `u ∈ [0, 1]`. */
function evalEdge2D(geom: PDEGeometry, edge: PDEGeometryEdge, u: number): [number, number] {
  const v1 = geom.Vertices[edge.startVertex - 1];
  const v2 = geom.Vertices[edge.endVertex - 1];
  if (edge.curveType === 'line' || !edge.center || !edge.radius) {
    return [v1[0] + u * (v2[0] - v1[0]), v1[1] + u * (v2[1] - v1[1])];
  }
  const [xc, yc] = edge.center;
  const a = edge.radius;
  const b = edge.curveType === 'ellipse' ? (edge.radiusB ?? a) : a;
  const rot = edge.curveType === 'ellipse' ? (edge.rotation ?? 0) : 0;
  const cosR = Math.cos(rot);
  const sinR = Math.sin(rot);
  const toAng = (x: number, y: number): number => {
    const dx = x - xc;
    const dy = y - yc;
    return Math.atan2((-dx * sinR + dy * cosR) / b, (dx * cosR + dy * sinR) / a);
  };
  const a0 = toAng(v1[0], v1[1]);
  let a1 = toAng(v2[0], v2[1]);
  if (a1 <= a0 + 1e-10) a1 += 2 * Math.PI;
  const t = a0 + u * (a1 - a0);
  const ex = a * Math.cos(t);
  const ey = b * Math.sin(t);
  return [xc + ex * cosR - ey * sinR, yc + ex * sinR + ey * cosR];
}

/** Approximate arc length of a 2-D geometric edge. */
function edgeLength2D(geom: PDEGeometry, edge: PDEGeometryEdge): number {
  const v1 = geom.Vertices[edge.startVertex - 1];
  const v2 = geom.Vertices[edge.endVertex - 1];
  if (edge.curveType === 'line' || !edge.center || !edge.radius) {
    return Math.hypot(v2[0] - v1[0], v2[1] - v1[1]);
  }
  const [xc, yc] = edge.center;
  const a = edge.radius;
  const b = edge.curveType === 'ellipse' ? (edge.radiusB ?? a) : a;
  const a0 = Math.atan2(v1[1] - yc, v1[0] - xc);
  let a1 = Math.atan2(v2[1] - yc, v2[0] - xc);
  if (a1 <= a0 + 1e-10) a1 += 2 * Math.PI;
  return Math.abs(a1 - a0) * 0.5 * (a + b);
}

/** Distance from point `(px, py)` to segment `(ax, ay)-(bx, by)`. */
function pointToSegmentDist(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-24) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/** Check if a 2-D geometry is a single hole-free axis-aligned rectangle. */
function detectAxisAlignedRectangle(geom: PDEGeometry): {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  edgeMap: { bottom: number; right: number; top: number; left: number };
} | null {
  if (
    geom.Faces.length !== 1 ||
    geom.Edges.length !== 4 ||
    (geom.Faces[0].holes && geom.Faces[0].holes.length > 0) ||
    geom.Edges.some((e) => e.curveType !== 'line')
  ) {
    return null;
  }
  const [[x0, x1], [y0, y1]] = geom.bounds();
  const rectArea = (x1 - x0) * (y1 - y0);
  if (Math.abs(geom.Faces[0].faceArea - rectArea) > 1e-9 * Math.max(1, rectArea)) {
    return null;
  }
  let bottom = 0;
  let right = 0;
  let top = 0;
  let left = 0;
  const tol = 1e-9 * Math.max(1, x1 - x0, y1 - y0);
  for (const e of geom.Edges) {
    const a = geom.Vertices[e.startVertex - 1];
    const b = geom.Vertices[e.endVertex - 1];
    if (Math.abs(a[1] - y0) < tol && Math.abs(b[1] - y0) < tol) bottom = e.id;
    else if (Math.abs(a[0] - x1) < tol && Math.abs(b[0] - x1) < tol) right = e.id;
    else if (Math.abs(a[1] - y1) < tol && Math.abs(b[1] - y1) < tol) top = e.id;
    else if (Math.abs(a[0] - x0) < tol && Math.abs(b[0] - x0) < tol) left = e.id;
  }
  if (!bottom || !right || !top || !left) return null;
  return { x0, x1, y0, y1, edgeMap: { bottom, right, top, left } };
}

/** Elevate a 2-D linear P1 triangle mesh to quadratic P2 (6-node triangles). */
export function elevateMesh2DToQuadratic(mesh: FEMesh, geom?: PDEGeometry): FEMesh {
  if (mesh.GeometricOrder === 'quadratic') return mesh;
  const xs = mesh.Nodes[0].slice();
  const ys = mesh.Nodes[1].slice();
  const nt = mesh.NumElements;
  const midMap = new Map<string, number>();

  // Build map of curved boundary edges so boundary midpoints snap onto exact arcs!
  const boundaryEdgeLookup = new Map<string, PDEGeometryEdge>();
  if (geom) {
    for (const be of mesh.BoundaryEdges) {
      const ge = geom.Edges.find((e) => e.id === be.edgeID);
      if (ge && ge.curveType !== 'line') {
        const lo = Math.min(be.n1, be.n2);
        const hi = Math.max(be.n1, be.n2);
        boundaryEdgeLookup.set(`${lo},${hi}`, ge);
      }
    }
  }

  const getMidNode = (u1: number, v1: number): number => {
    const lo = Math.min(u1, v1);
    const hi = Math.max(u1, v1);
    const key = `${lo},${hi}`;
    const existing = midMap.get(key);
    if (existing !== undefined) return existing;

    let mx = 0.5 * (xs[lo - 1] + xs[hi - 1]);
    let my = 0.5 * (ys[lo - 1] + ys[hi - 1]);

    const curved = boundaryEdgeLookup.get(key);
    if (curved && curved.center && curved.radius) {
      const [cx, cy] = curved.center;
      const dx = mx - cx;
      const dy = my - cy;
      if (curved.curveType === 'arc') {
        const dist = Math.hypot(dx, dy);
        if (dist > 1e-12) {
          mx = cx + (curved.radius * dx) / dist;
          my = cy + (curved.radius * dy) / dist;
        }
      } else if (curved.curveType === 'ellipse') {
        const a = curved.radius;
        const b = curved.radiusB ?? a;
        const rot = curved.rotation ?? 0;
        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const lx = dx * cosR + dy * sinR;
        const ly = -dx * sinR + dy * cosR;
        const norm = Math.hypot(lx / a, ly / b);
        if (norm > 1e-12) {
          const ex = lx / norm;
          const ey = ly / norm;
          mx = cx + ex * cosR - ey * sinR;
          my = cy + ex * sinR + ey * cosR;
        }
      }
    }

    xs.push(mx);
    ys.push(my);
    const id = xs.length;
    midMap.set(key, id);
    return id;
  };

  const e0 = mesh.Elements[0].slice();
  const e1 = mesh.Elements[1].slice();
  const e2 = mesh.Elements[2].slice();
  const m01 = new Array<number>(nt);
  const m12 = new Array<number>(nt);
  const m20 = new Array<number>(nt);

  for (let t = 0; t < nt; t++) {
    m01[t] = getMidNode(e0[t], e1[t]);
    m12[t] = getMidNode(e1[t], e2[t]);
    m20[t] = getMidNode(e2[t], e0[t]);
  }

  const bEdges: FEMeshBoundaryEdge[] = mesh.BoundaryEdges.map((be) => ({
    ...be,
    mid: getMidNode(be.n1, be.n2),
  }));

  return new FEMesh({
    dimension: 2,
    nodes: [xs, ys],
    elements: [e0, e1, e2, m01, m12, m20],
    geometricOrder: 'quadratic',
    maxElementSize: mesh.MaxElementSize,
    minElementSize: mesh.MinElementSize,
    elementRegions: mesh.ElementRegions,
    boundaryEdges: bEdges,
    vertexNodes: mesh.VertexNodes,
  });
}

/**
 * Generate a conforming 2-D triangular {@link FEMesh} for any 2-D {@link PDEGeometry}.
 */
export function generateMesh2D(geom: PDEGeometry, options?: PDEMeshOptions): FEMesh {
  const [[xmin, xmax], [ymin, ymax]] = geom.bounds();
  const diag = Math.hypot(xmax - xmin, ymax - ymin);
  const hMax = options?.Hmax ?? Math.max(diag / 10, 1e-6);
  const hMin = options?.Hmin ?? hMax * 0.25;
  const order = options?.GeometricOrder ?? 'linear';

  // If geometry came directly from a 2-D mesh (`geometryFromMesh`) and no Hmax override forces remeshing
  if (geom.SourceElements && geom.SourceElements.length > 0 && options?.Hmax === undefined) {
    const mesh = withEdgeParameters(geom, buildMesh2DFromSource(geom, hMax, hMin));
    return order === 'quadratic' ? elevateMesh2DToQuadratic(mesh, geom) : mesh;
  }

  // Fast structured-diagonal triangulation for axis-aligned rectangles (high accuracy, clean symmetry)
  const rect = detectAxisAlignedRectangle(geom);
  if (rect) {
    const mesh = withEdgeParameters(geom, generateStructuredRectMesh2D(geom, rect, hMax, hMin));
    return order === 'quadratic' ? elevateMesh2DToQuadratic(mesh, geom) : mesh;
  }

  // General unstructured 2-D triangulation (polygons, circles, ellipses, holes, multi-subdomain CSG)
  const mesh = withEdgeParameters(geom, generateUnstructuredMesh2D(geom, hMax, hMin, options));
  return order === 'quadratic' ? elevateMesh2DToQuadratic(mesh, geom) : mesh;
}

/** Add to each boundary segment the parameters of its ends on the geometric edge. */
function withEdgeParameters(geom: PDEGeometry, mesh: FEMesh): FEMesh {
  const curves = new Map(planarCurvesOf(geom).map((c, i) => [geom.Edges[i].id, c.edge]));
  const boundaryEdges = mesh.BoundaryEdges.map((segment): FEMeshBoundaryEdge => {
    const curve = curves.get(segment.edgeID);
    if (!curve) return segment;
    const at = (node: number): number => {
      const [x, y] = mesh.nodeCoords(node);
      const s = Math.min(1, Math.max(0, curveParameter(curve, x, y)));
      return Math.abs(s - Math.round(s)) < 1e-9 ? Math.round(s) : s;
    };
    return { ...segment, s1: at(segment.n1), s2: at(segment.n2) };
  });
  return new FEMesh({
    dimension: 2,
    nodes: mesh.Nodes,
    elements: mesh.Elements,
    geometricOrder: mesh.GeometricOrder,
    maxElementSize: mesh.MaxElementSize,
    minElementSize: mesh.MinElementSize,
    elementRegions: mesh.ElementRegions,
    boundaryEdges,
    vertexNodes: mesh.VertexNodes,
  });
}

/** Build an `FEMesh` directly from a 2-D `DiscreteGeometry`'s embedded triangles. */
function buildMesh2DFromSource(geom: PDEGeometry, hMax: number, hMin: number): FEMesh {
  const xs = geom.Vertices.map((v) => v[0]);
  const ys = geom.Vertices.map((v) => v[1]);
  const src = geom.SourceElements ?? [];
  const nt = src.length;
  const e0 = new Array<number>(nt);
  const e1 = new Array<number>(nt);
  const e2 = new Array<number>(nt);
  for (let i = 0; i < nt; i++) {
    let [a, b, c] = src[i];
    if (triSignedArea2D(xs[a - 1], ys[a - 1], xs[b - 1], ys[b - 1], xs[c - 1], ys[c - 1]) < 0) {
      [b, c] = [c, b];
    }
    e0[i] = a;
    e1[i] = b;
    e2[i] = c;
  }
  const regions =
    geom.SourceElementRegions && geom.SourceElementRegions.length === nt
      ? geom.SourceElementRegions.slice()
      : new Array<number>(nt).fill(1);
  const bEdges = classifyBoundaryEdges2D(geom, xs, ys, [e0, e1, e2], regions);
  const vMap = new Map<number, number>();
  for (let i = 0; i < geom.Vertices.length; i++) vMap.set(i + 1, i + 1);
  return new FEMesh({
    dimension: 2,
    nodes: [xs, ys],
    elements: [e0, e1, e2],
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions: regions,
    boundaryEdges: bEdges,
    vertexNodes: vMap,
  });
}

/** Structured alternating-diagonal triangulation of an axis-aligned rectangle. */
function generateStructuredRectMesh2D(
  geom: PDEGeometry,
  rect: {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    edgeMap: { bottom: number; right: number; top: number; left: number };
  },
  hMax: number,
  hMin: number
): FEMesh {
  const { x0, x1, y0, y1, edgeMap } = rect;
  const nx = Math.max(2, Math.ceil((x1 - x0) / hMax));
  const ny = Math.max(2, Math.ceil((y1 - y0) / hMax));
  const dx = (x1 - x0) / nx;
  const dy = (y1 - y0) / ny;

  const xs: number[] = [];
  const ys: number[] = [];
  for (let j = 0; j <= ny; j++) {
    const y = j === ny ? y1 : y0 + j * dy;
    for (let i = 0; i <= nx; i++) {
      const x = i === nx ? x1 : x0 + i * dx;
      xs.push(x);
      ys.push(y);
    }
  }
  const nid = (i: number, j: number) => j * (nx + 1) + i + 1; // 1-based

  const e0: number[] = [];
  const e1: number[] = [];
  const e2: number[] = [];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const sw = nid(i, j);
      const se = nid(i + 1, j);
      const ne = nid(i + 1, j + 1);
      const nw = nid(i, j + 1);
      // Union-Jack alternating diagonals eliminate directional bias
      if ((i + j) % 2 === 0) {
        e0.push(sw, sw);
        e1.push(se, ne);
        e2.push(ne, nw);
      } else {
        e0.push(sw, se);
        e1.push(se, ne);
        e2.push(nw, nw);
      }
    }
  }

  const bEdges: FEMeshBoundaryEdge[] = [];
  for (let i = 0; i < nx; i++) {
    bEdges.push({
      n1: nid(i, 0),
      n2: nid(i + 1, 0),
      edgeID: edgeMap.bottom,
      leftFace: 1,
      rightFace: 0,
    });
  }
  for (let j = 0; j < ny; j++) {
    bEdges.push({
      n1: nid(nx, j),
      n2: nid(nx, j + 1),
      edgeID: edgeMap.right,
      leftFace: 1,
      rightFace: 0,
    });
  }
  for (let i = nx; i > 0; i--) {
    bEdges.push({
      n1: nid(i, ny),
      n2: nid(i - 1, ny),
      edgeID: edgeMap.top,
      leftFace: 1,
      rightFace: 0,
    });
  }
  for (let j = ny; j > 0; j--) {
    bEdges.push({
      n1: nid(0, j),
      n2: nid(0, j - 1),
      edgeID: edgeMap.left,
      leftFace: 1,
      rightFace: 0,
    });
  }

  // Match geometric vertices to mesh corner nodes
  const vMap = new Map<number, number>();
  for (let vi = 0; vi < geom.Vertices.length; vi++) {
    const [vx, vy] = geom.Vertices[vi];
    let bestNode = 1;
    let bestDist = Infinity;
    for (let k = 0; k < xs.length; k++) {
      const d = Math.hypot(xs[k] - vx, ys[k] - vy);
      if (d < bestDist) {
        bestDist = d;
        bestNode = k + 1;
      }
    }
    vMap.set(vi + 1, bestNode);
  }

  return new FEMesh({
    dimension: 2,
    nodes: [xs, ys],
    elements: [e0, e1, e2],
    geometricOrder: 'linear',
    maxElementSize: Math.hypot(dx, dy),
    minElementSize: Math.min(dx, dy, hMin),
    elementRegions: new Array<number>(e0.length).fill(1),
    boundaryEdges: bEdges,
    vertexNodes: vMap,
  });
}

/** General unstructured 2-D triangular mesh generator using Delaunay + boundary recovery. */
function generateUnstructuredMesh2D(
  geom: PDEGeometry,
  hMax: number,
  hMin: number,
  options?: PDEMeshOptions
): FEMesh {
  const hedgeMap = new Map<number, number>(options?.Hedge ?? []);
  const pts: Array<[number, number]> = [];
  const ptKeyMap = new Map<string, number>();

  const addPoint = (x: number, y: number): number => {
    const key = `${Math.round(x * 1e7)},${Math.round(y * 1e7)}`;
    const existing = ptKeyMap.get(key);
    if (existing !== undefined) return existing;
    const idx = pts.length;
    pts.push([x, y]);
    ptKeyMap.set(key, idx);
    return idx;
  };

  // 1. Add all geometric vertices
  const vMap = new Map<number, number>();
  for (let i = 0; i < geom.Vertices.length; i++) {
    const idx = addPoint(geom.Vertices[i][0], geom.Vertices[i][1]);
    vMap.set(i + 1, idx + 1);
  }

  // 2. Sample every geometric edge into conforming boundary segments
  const constrainedSegs: Array<{
    a: number;
    b: number;
    edgeID: number;
    leftFace: number;
    rightFace: number;
  }> = [];

  for (const edge of geom.Edges) {
    const len = edgeLength2D(geom, edge);
    const localH = hedgeMap.get(edge.id) ?? hMax;
    const minSegs = edge.curveType === 'line' ? 1 : 4;
    const nSegs = Math.max(minSegs, Math.ceil(len / localH));
    let prev = addPoint(
      geom.Vertices[edge.startVertex - 1][0],
      geom.Vertices[edge.startVertex - 1][1]
    );
    for (let k = 1; k <= nSegs; k++) {
      const [px, py] =
        k === nSegs
          ? [geom.Vertices[edge.endVertex - 1][0], geom.Vertices[edge.endVertex - 1][1]]
          : evalEdge2D(geom, edge, k / nSegs);
      const cur = addPoint(px, py);
      if (cur !== prev) {
        constrainedSegs.push({
          a: prev,
          b: cur,
          edgeID: edge.id,
          leftFace: edge.leftFace,
          rightFace: edge.rightFace,
        });
      }
      prev = cur;
    }
  }

  // 3. Place hexagonal Steiner lattice of interior points with safe boundary clearance
  const [[xmin, xmax], [ymin, ymax]] = geom.bounds();
  const dy = hMax * (Math.sqrt(3) / 2);
  const clearance = Math.max(0.35 * hMax, 1e-8);
  const ny = Math.ceil((ymax - ymin) / dy);
  const nx = Math.ceil((xmax - xmin) / hMax);

  for (let j = 1; j < ny; j++) {
    const y = ymin + j * dy;
    const xOffset = (j % 2) * 0.5 * hMax;
    for (let i = 0; i <= nx; i++) {
      const x = xmin + i * hMax + xOffset;
      if (x <= xmin || x >= xmax || y <= ymin || y >= ymax) continue;
      if (!geom.containsPoint([x, y])) continue;
      // Check minimum distance to all boundary segments
      let tooClose = false;
      for (const seg of constrainedSegs) {
        const pa = pts[seg.a];
        const pb = pts[seg.b];
        if (pointToSegmentDist(x, y, pa[0], pa[1], pb[0], pb[1]) < clearance) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) addPoint(x, y);
    }
  }

  // 4. Compute Delaunay triangulation and recover any missing constrained boundary segments
  let simplices = triangulateDelaunay2D(pts);
  for (let pass = 0; pass < 3; pass++) {
    const edgeSet = new Set<string>();
    for (const [i, j, k] of simplices) {
      for (const [u, v] of [
        [i, j],
        [j, k],
        [k, i],
      ]) {
        edgeSet.add(u < v ? `${u},${v}` : `${v},${u}`);
      }
    }
    let addedMid = false;
    const nextConstrained: typeof constrainedSegs = [];
    for (const seg of constrainedSegs) {
      const key = seg.a < seg.b ? `${seg.a},${seg.b}` : `${seg.b},${seg.a}`;
      if (!edgeSet.has(key)) {
        const pa = pts[seg.a];
        const pb = pts[seg.b];
        const mid = addPoint(0.5 * (pa[0] + pb[0]), 0.5 * (pa[1] + pb[1]));
        nextConstrained.push({ ...seg, b: mid }, { ...seg, a: mid });
        addedMid = true;
      } else {
        nextConstrained.push(seg);
      }
    }
    constrainedSegs.length = 0;
    for (const s of nextConstrained) constrainedSegs.push(s);
    if (!addedMid) break;
    simplices = triangulateDelaunay2D(pts);
  }

  // 5. Filter triangles to keep only those strictly inside the geometry and tag subdomain ID
  const e0: number[] = [];
  const e1: number[] = [];
  const e2: number[] = [];
  const regions: number[] = [];

  for (const [a, b, c] of simplices) {
    const pa = pts[a];
    const pb = pts[b];
    const pc = pts[c];
    const area = triSignedArea2D(pa[0], pa[1], pb[0], pb[1], pc[0], pc[1]);
    if (Math.abs(area) < 1e-13) continue;
    const cx = (pa[0] + pb[0] + pc[0]) / 3;
    const cy = (pa[1] + pb[1] + pc[1]) / 3;
    const cellId = geom.findCellPoint([cx, cy]);
    if (!Number.isFinite(cellId) || cellId <= 0) continue;
    if (area > 0) {
      e0.push(a + 1);
      e1.push(b + 1);
      e2.push(c + 1);
    } else {
      e0.push(a + 1);
      e1.push(c + 1);
      e2.push(b + 1);
    }
    regions.push(cellId);
  }

  // 6. Compact unused vertices (if any) and rebuild vertex/boundary maps
  const usedMap = new Map<number, number>();
  const xs: number[] = [];
  const ys: number[] = [];
  const mapNode = (old1: number): number => {
    const cur = usedMap.get(old1);
    if (cur !== undefined) return cur;
    const idx0 = old1 - 1;
    xs.push(pts[idx0][0]);
    ys.push(pts[idx0][1]);
    const new1 = xs.length;
    usedMap.set(old1, new1);
    return new1;
  };
  for (let t = 0; t < e0.length; t++) {
    e0[t] = mapNode(e0[t]);
    e1[t] = mapNode(e1[t]);
    e2[t] = mapNode(e2[t]);
  }
  const compactVMap = new Map<number, number>();
  for (const [vid, oldNode] of vMap) {
    const mapped = usedMap.get(oldNode);
    if (mapped !== undefined) compactVMap.set(vid, mapped);
  }

  // Build boundary edges from constrained segments that survived compaction
  const bEdges: FEMeshBoundaryEdge[] = [];
  const bSeen = new Set<string>();
  for (const seg of constrainedSegs) {
    const n1 = usedMap.get(seg.a + 1);
    const n2 = usedMap.get(seg.b + 1);
    if (n1 === undefined || n2 === undefined || n1 === n2) continue;
    const key = n1 < n2 ? `${n1},${n2}` : `${n2},${n1}`;
    if (bSeen.has(key)) continue;
    bSeen.add(key);
    bEdges.push({
      n1,
      n2,
      edgeID: seg.edgeID,
      leftFace: seg.leftFace,
      rightFace: seg.rightFace,
    });
  }

  const finalBEdges =
    bEdges.length > 0 ? bEdges : classifyBoundaryEdges2D(geom, xs, ys, [e0, e1, e2], regions);

  return new FEMesh({
    dimension: 2,
    nodes: [xs, ys],
    elements: [e0, e1, e2],
    geometricOrder: 'linear',
    maxElementSize: hMax,
    minElementSize: hMin,
    elementRegions: regions,
    boundaryEdges: finalBEdges,
    vertexNodes: compactVMap,
  });
}

/** Extract boundary edges of a 2-D triangulation and match each to its nearest geometric edge ID. */
function classifyBoundaryEdges2D(
  geom: PDEGeometry,
  xs: readonly number[],
  ys: readonly number[],
  elements: readonly [number[], number[], number[]],
  regions: readonly number[]
): FEMeshBoundaryEdge[] {
  const edgeMap = new Map<string, { n1: number; n2: number; faces: number[] }>();
  const nt = elements[0].length;
  for (let t = 0; t < nt; t++) {
    const tri = [elements[0][t], elements[1][t], elements[2][t]];
    const reg = regions[t] ?? 1;
    for (let k = 0; k < 3; k++) {
      const a = tri[k];
      const b = tri[(k + 1) % 3];
      const key = a < b ? `${a},${b}` : `${b},${a}`;
      const existing = edgeMap.get(key);
      if (existing) {
        existing.faces.push(reg);
      } else {
        edgeMap.set(key, { n1: a, n2: b, faces: [reg] });
      }
    }
  }

  const out: FEMeshBoundaryEdge[] = [];
  for (const entry of edgeMap.values()) {
    if (entry.faces.length === 2 && entry.faces[0] === entry.faces[1]) continue;
    const mx = 0.5 * (xs[entry.n1 - 1] + xs[entry.n2 - 1]);
    const my = 0.5 * (ys[entry.n1 - 1] + ys[entry.n2 - 1]);
    let bestEdge = 1;
    let bestDist = Infinity;
    for (const ge of geom.Edges) {
      const p0 = evalEdge2D(geom, ge, 0);
      const p1 = evalEdge2D(geom, ge, 0.5);
      const p2 = evalEdge2D(geom, ge, 1);
      const d = Math.min(
        pointToSegmentDist(mx, my, p0[0], p0[1], p1[0], p1[1]),
        pointToSegmentDist(mx, my, p1[0], p1[1], p2[0], p2[1])
      );
      if (d < bestDist) {
        bestDist = d;
        bestEdge = ge.id;
      }
    }
    out.push({
      n1: entry.n1,
      n2: entry.n2,
      edgeID: bestEdge,
      leftFace: entry.faces[0] ?? 1,
      rightFace: entry.faces[1] ?? 0,
    });
  }
  return out;
}
