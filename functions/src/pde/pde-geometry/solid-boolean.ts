/**
 * Boolean operations on closed triangulated solids by binary space partition
 * (BSP) trees, and the welding of the result into watertight triangle meshes.
 *
 * @packageDocumentation
 */

import {
  signedSurfaceVolume,
  triangulatePolygonWithHoles,
  type SurfaceTriangle,
  type Vec3,
} from './solid-tessellation.js';

interface Plane {
  readonly normal: Vec3;
  readonly w: number;
}

interface Facet {
  readonly points: Vec3[];
  readonly plane: Plane;
}

const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const minus = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

function facetsOf(triangles: readonly SurfaceTriangle[]): Facet[] {
  const facets: Facet[] = [];
  for (const [a, b, c] of triangles) {
    const n = cross(minus(b, a), minus(c, a));
    const length = Math.hypot(...n);
    if (length === 0) continue;
    const normal: Vec3 = [n[0] / length, n[1] / length, n[2] / length];
    facets.push({ points: [a, b, c], plane: { normal, w: dot(normal, a) } });
  }
  return facets;
}

const flipPlane = ({ normal, w }: Plane): Plane => ({
  normal: [-normal[0], -normal[1], -normal[2]],
  w: -w,
});

const flipFacet = ({ points, plane }: Facet): Facet => ({
  points: points.slice().reverse(),
  plane: flipPlane(plane),
});

/** Split a facet by a plane into the four lists; `eps` is the thickness of the plane. */
function splitFacet(
  plane: Plane,
  facet: Facet,
  eps: number,
  coplanarFront: Facet[],
  coplanarBack: Facet[],
  front: Facet[],
  back: Facet[]
): void {
  const distances = facet.points.map((p) => dot(plane.normal, p) - plane.w);
  let hasFront = false;
  let hasBack = false;
  for (const d of distances) {
    if (d > eps) hasFront = true;
    else if (d < -eps) hasBack = true;
  }
  if (!hasFront && !hasBack) {
    (dot(plane.normal, facet.plane.normal) > 0 ? coplanarFront : coplanarBack).push(facet);
    return;
  }
  if (!hasBack) return void front.push(facet);
  if (!hasFront) return void back.push(facet);
  const f: Vec3[] = [];
  const b: Vec3[] = [];
  facet.points.forEach((p, i) => {
    const j = (i + 1) % facet.points.length;
    const [di, dj] = [distances[i], distances[j]];
    if (di >= -eps) f.push(p);
    if (di <= eps) b.push(p);
    if ((di > eps && dj < -eps) || (di < -eps && dj > eps)) {
      const q = facet.points[j];
      const t = di / (di - dj);
      const cut: Vec3 = [
        p[0] + t * (q[0] - p[0]),
        p[1] + t * (q[1] - p[1]),
        p[2] + t * (q[2] - p[2]),
      ];
      f.push(cut);
      b.push(cut);
    }
  });
  if (f.length >= 3) front.push({ points: f, plane: facet.plane });
  if (b.length >= 3) back.push({ points: b, plane: facet.plane });
}

interface BspNode {
  plane: Plane;
  front: BspNode | null;
  back: BspNode | null;
  facets: Facet[];
}

/**
 * BSP tree of a closed surface; the solid is behind every plane without a back child.
 * The walks use a stack of their own, because the tree of a convex solid is a chain
 * with one node for each plane.
 */
class BspTree {
  private root: BspNode | null = null;

  constructor(
    facets: readonly Facet[],
    private readonly eps: number
  ) {
    this.insert(facets);
  }

  /** Add facets to the tree. */
  insert(facets: readonly Facet[]): void {
    const stack: Array<{
      facets: readonly Facet[];
      parent: BspNode | null;
      side: 'front' | 'back';
    }> = [{ facets, parent: null, side: 'front' }];
    for (let item = stack.pop(); item; item = stack.pop()) {
      if (item.facets.length === 0) continue;
      let node = item.parent ? item.parent[item.side] : this.root;
      if (!node) {
        const { plane } = item.facets[Math.floor(item.facets.length / 2)];
        node = { plane, front: null, back: null, facets: [] };
        if (item.parent) item.parent[item.side] = node;
        else this.root = node;
      }
      const front: Facet[] = [];
      const back: Facet[] = [];
      for (const facet of item.facets) {
        splitFacet(node.plane, facet, this.eps, node.facets, node.facets, front, back);
      }
      stack.push({ facets: front, parent: node, side: 'front' });
      stack.push({ facets: back, parent: node, side: 'back' });
    }
  }

  private nodes(): BspNode[] {
    const list = this.root ? [this.root] : [];
    for (const node of list) {
      if (node.front) list.push(node.front);
      if (node.back) list.push(node.back);
    }
    return list;
  }

  /** Swap solid and empty space. */
  invert(): void {
    for (const node of this.nodes()) {
      node.facets = node.facets.map(flipFacet);
      node.plane = flipPlane(node.plane);
      [node.front, node.back] = [node.back, node.front];
    }
  }

  /** The parts of `facets` outside this solid. */
  private outside(facets: Facet[]): Facet[] {
    if (!this.root) return facets;
    const kept: Facet[] = [];
    const stack = [{ node: this.root, facets }];
    for (let item = stack.pop(); item; item = stack.pop()) {
      const { node } = item;
      const front: Facet[] = [];
      const back: Facet[] = [];
      for (const facet of item.facets) {
        splitFacet(node.plane, facet, this.eps, front, back, front, back);
      }
      if (!node.front) for (const facet of front) kept.push(facet);
      else if (front.length > 0) stack.push({ node: node.front, facets: front });
      if (node.back && back.length > 0) stack.push({ node: node.back, facets: back });
    }
    return kept;
  }

  /** Remove the parts of this tree that lie inside `other`. */
  clipTo(other: BspTree): void {
    for (const node of this.nodes()) node.facets = other.outside(node.facets);
  }

  /** All facets of the tree. */
  all(): Facet[] {
    return this.nodes().flatMap((node) => node.facets);
  }
}

/** Watertight triangle mesh with shared vertices. */
export interface WeldedSolid {
  /** Vertex coordinates. */
  readonly vertices: number[][];
  /** Triangles as 0-based vertex indices, outward. */
  readonly triangles: Array<[number, number, number]>;
}

/** Boolean operation on two solids. */
export type SolidOperation = 'union' | 'subtract' | 'intersect';

function extent(solids: ReadonlyArray<readonly SurfaceTriangle[]>): number {
  let size = 0;
  for (const solid of solids) {
    for (const t of solid) for (const p of t) size = Math.max(size, ...p.map(Math.abs));
  }
  return size;
}

function combineFacets(
  a: readonly SurfaceTriangle[],
  b: readonly SurfaceTriangle[],
  operation: SolidOperation,
  eps: number
): Facet[] {
  const A = new BspTree(facetsOf(a), eps);
  const B = new BspTree(facetsOf(b), eps);
  // De Morgan: A - B = ~(~A | B) and A & B = ~(~A | ~B)
  if (operation !== 'union') A.invert();
  if (operation === 'intersect') B.invert();
  A.clipTo(B);
  B.clipTo(A);
  B.invert();
  B.clipTo(A);
  B.invert();
  A.insert(B.all());
  if (operation !== 'union') A.invert();
  return A.all();
}

/** Combine two closed outward surfaces; an operand may be empty. */
export function combineSolids(
  a: readonly SurfaceTriangle[],
  b: readonly SurfaceTriangle[],
  operation: SolidOperation
): SurfaceTriangle[] {
  if (a.length === 0) return operation === 'union' ? b.slice() : [];
  if (b.length === 0) return operation === 'intersect' ? [] : a.slice();
  const eps = 1e-9 * extent([a, b]);
  return weldFacets(combineFacets(a, b, operation, eps), 10 * eps);
}

/** Vertices with nearby points merged, found through a grid of cells. */
class VertexWelder {
  readonly vertices: Vec3[] = [];
  private readonly grid = new Map<string, number[]>();

  constructor(private readonly tolerance: number) {}

  /** Index of the vertex at `p`, new or existing. */
  indexOf(p: Vec3): number {
    const size = 4 * this.tolerance;
    const cell = p.map((x) => Math.floor(x / size));
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (let k = -1; k <= 1; k++) {
          const key = `${cell[0] + i},${cell[1] + j},${cell[2] + k}`;
          for (const v of this.grid.get(key) ?? []) {
            if (Math.hypot(...minus(this.vertices[v], p)) <= this.tolerance) return v;
          }
        }
      }
    }
    const index = this.vertices.push(p) - 1;
    const key = cell.join(',');
    this.grid.set(key, [...(this.grid.get(key) ?? []), index]);
    return index;
  }
}

/**
 * Triangulate facets so that neighbours share whole edges: a vertex that lies on
 * the edge of another facet becomes a corner of that facet.
 */
function weldFacets(facets: readonly Facet[], tolerance: number): SurfaceTriangle[] {
  const welder = new VertexWelder(tolerance);
  const loops = facets.map(({ points, plane }) => {
    const loop = points.map((p) => welder.indexOf(p));
    return { loop: loop.filter((v, i) => v !== loop[(i + 1) % loop.length]), plane };
  });
  const { vertices } = welder;
  const onEdge = new Map<string, number[]>();
  const verticesOn = (a: number, b: number): number[] => {
    const key = `${Math.min(a, b)},${Math.max(a, b)}`;
    let inner = onEdge.get(key);
    if (!inner) {
      const p = vertices[Math.min(a, b)];
      const d = minus(vertices[Math.max(a, b)], p);
      const length = Math.hypot(...d);
      const hits: Array<{ v: number; t: number }> = [];
      vertices.forEach((q, v) => {
        if (v === a || v === b) return;
        const r = minus(q, p);
        const t = dot(r, d) / length;
        if (t <= tolerance || t >= length - tolerance) return;
        if (Math.hypot(...cross(r, d)) / length <= tolerance) hits.push({ v, t });
      });
      inner = hits.sort((x, y) => x.t - y.t).map((h) => h.v);
      onEdge.set(key, inner);
    }
    return a < b ? inner : inner.slice().reverse();
  };
  const out: SurfaceTriangle[] = [];
  for (const { loop, plane } of loops) {
    if (loop.length < 3) continue;
    const full = loop.flatMap((v, i) => [v, ...verticesOn(v, loop[(i + 1) % loop.length])]);
    if (full.length === 3) {
      out.push([vertices[full[0]], vertices[full[1]], vertices[full[2]]]);
      continue;
    }
    // Project along the dominant axis of the normal, with the orientation kept
    const drop = plane.normal.reduce(
      (best, x, i) => (Math.abs(x) > Math.abs(plane.normal[best]) ? i : best),
      0
    );
    const [u, v] =
      plane.normal[drop] > 0 ? [(drop + 1) % 3, (drop + 2) % 3] : [(drop + 2) % 3, (drop + 1) % 3];
    const byKey = new Map(full.map((i) => [`${vertices[i][u]},${vertices[i][v]}`, vertices[i]]));
    const flat = full.map((i): [number, number] => [vertices[i][u], vertices[i][v]]);
    for (const t of triangulatePolygonWithHoles(flat)) {
      const corners = t.map(([x, y]) => byKey.get(`${x},${y}`));
      const [a, b, c] = corners;
      if (a && b && c) out.push([a, b, c]);
    }
  }
  return out;
}

/**
 * Split a closed surface into its connected solids. An inner surface (a cavity)
 * stays with the solid around it.
 */
export function separateSolids(triangles: readonly SurfaceTriangle[]): WeldedSolid[] {
  const welder = new VertexWelder(1e-8 * Math.max(extent([triangles]), 1e-300));
  const indexed = triangles.map((t): [number, number, number] => [
    welder.indexOf(t[0]),
    welder.indexOf(t[1]),
    welder.indexOf(t[2]),
  ]);
  const byEdge = new Map<string, number[]>();
  const edgesOf = ([a, b, c]: readonly number[]): string[] =>
    [
      [a, b],
      [b, c],
      [c, a],
    ].map(([p, q]) => `${Math.min(p, q)},${Math.max(p, q)}`);
  indexed.forEach((t, i) => {
    for (const key of edgesOf(t)) byEdge.set(key, [...(byEdge.get(key) ?? []), i]);
  });
  const component = new Array<number>(indexed.length).fill(-1);
  const shells: SurfaceTriangle[][] = [];
  for (let seed = 0; seed < indexed.length; seed++) {
    if (component[seed] >= 0) continue;
    const id = shells.length;
    const queue = [seed];
    component[seed] = id;
    for (const t of queue) {
      for (const key of edgesOf(indexed[t])) {
        for (const next of byEdge.get(key) ?? []) {
          if (component[next] >= 0) continue;
          component[next] = id;
          queue.push(next);
        }
      }
    }
    shells.push(queue.map((t) => triangles[t]));
  }
  const solids = shells.filter((s) => signedSurfaceVolume(s) > 0);
  for (const cavity of shells.filter((s) => signedSurfaceVolume(s) < 0)) {
    const host = solids
      .filter((s) => windingNumber(s, cavity[0][0]) > 0.5)
      .sort((a, b) => signedSurfaceVolume(a) - signedSurfaceVolume(b))[0];
    host?.push(...cavity);
  }
  return solids.map((solid) => {
    const own = new VertexWelder(1e-8 * extent([solid]));
    const tris = solid.map((t): [number, number, number] => [
      own.indexOf(t[0]),
      own.indexOf(t[1]),
      own.indexOf(t[2]),
    ]);
    return { vertices: own.vertices, triangles: tris };
  });
}

/** Winding number of a closed surface around a point (solid angle over 4π). */
export function windingNumber(triangles: readonly SurfaceTriangle[], p: Vec3): number {
  let angle = 0;
  for (const t of triangles) {
    const [a, b, c] = [minus(t[0], p), minus(t[1], p), minus(t[2], p)];
    const [la, lb, lc] = [Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)];
    const triple = dot(a, cross(b, c));
    angle +=
      2 * Math.atan2(triple, la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb);
  }
  return angle / (4 * Math.PI);
}
