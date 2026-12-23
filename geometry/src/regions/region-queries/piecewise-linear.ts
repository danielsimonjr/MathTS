/**
 * Piecewise-linear region data: triangulation of rings and polyhedron faces, consistent
 * orientation, nearest points, winding-number membership, and convex tilings.
 *
 * @packageDocumentation
 */

import { earClipping } from '../../polygons-predicates/polygon-ops.js';
import {
  booleanPolygonOp,
  pointInRingsStatus,
  ringSelfIntersects,
} from '../../polyshape/polygon-boolean.js';
import { quickhullND } from '../../spatial/quickhull-nd.js';
import { cross3, regionPolygonSignedArea, vecDist, vecDot, vecNorm } from '../region-types.js';
import {
  embeddedSimplexContent,
  nearestOnSimplex,
  simplexMonomialMoment,
  vecSub,
} from './cell-numerics.js';
import {
  boundaryOfCells,
  boxCell,
  cellContent,
  cellHalfSpaces,
  cellPoints,
  cellSimplices,
  clipCell,
  decomposeSolid,
  loopNormal,
  planeFrame,
  pointsBox,
  type ConvexCell,
} from './convex-cells.js';

/**
 * Piecewise-linear region. A solid (`solid === true`, `dim === emb`, `dim >= 2`) is
 * stored by its closed, outward oriented boundary simplices; any other region by the
 * simplices that tile it.
 */
export interface PiecewiseLinear {
  /** Intrinsic dimension. */
  dim: number;
  /** Embedding dimension. */
  emb: number;
  /** Whether `simplices` is the oriented boundary of a full-dimensional solid. */
  solid: boolean;
  /** Boundary simplices of a solid, or the top-dimensional simplices. */
  simplices: number[][][];
  /** Convex pieces with disjoint interiors that tile the region (dimension at most 3). */
  tiles: () => ConvexCell[];
}

/** Largest coordinate magnitude or box side of a point list (at least `1e-300`). */
export function pointsScale(pts: readonly (readonly number[])[]): number {
  let s = 1e-300;
  if (pts.length === 0) return s;
  const b = pointsBox(pts);
  for (let i = 0; i < b.min.length; i++) {
    s = Math.max(s, Math.abs(b.min[i]), Math.abs(b.max[i]), b.max[i] - b.min[i]);
  }
  return s;
}

/** Vertices of every simplex, with repeats. */
export function plPoints(pl: PiecewiseLinear): number[][] {
  return pl.simplices.flat();
}

/** Memoizes a zero-argument function. */
export function once<T>(f: () => T): () => T {
  let done = false;
  let value: T | undefined;
  return () => {
    if (!done) {
      value = f();
      done = true;
    }
    return value as T;
  };
}

/** Triangulates a simple planar loop in 2-D or 3-D, keeping its orientation. */
export function triangulateLoop(loop: readonly (readonly number[])[]): number[][] {
  const n = loop.length;
  if (n < 3) return [];
  if (n === 3) return [[0, 1, 2]];
  let flat: [number, number][];
  if (loop[0].length === 2) flat = loop.map((p) => [p[0], p[1]]);
  else {
    const nn = loopNormal(loop);
    const len = vecNorm(nn);
    if (len === 0) return [];
    const [u, v] = planeFrame(nn.map((x) => x / len));
    flat = loop.map((p) => [vecDot(vecSub(p, loop[0]), u), vecDot(vecSub(p, loop[0]), v)]);
  }
  let pos = false;
  let neg = false;
  for (let i = 0; i < n; i++) {
    const a = flat[i];
    const b = flat[(i + 1) % n];
    const c = flat[(i + 2) % n];
    const t = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (t > 0) pos = true;
    else if (t < 0) neg = true;
  }
  if (!(pos && neg) && !ringSelfIntersects(flat)) {
    return Array.from({ length: n - 2 }, (_, i) => [0, i + 1, i + 2]);
  }
  return earClipping(flat).map((t) => t.slice());
}

/** Outer rings counter-clockwise and holes clockwise, without self-intersections. */
export function normalizeRings(
  outer: readonly (readonly number[])[],
  holes: readonly (readonly (readonly number[])[])[],
  fillRule: 'nonzero' | 'evenodd'
): number[][][] {
  const rings = [outer, ...holes].filter((r) => r.length >= 3);
  if (rings.length === 0 || outer.length < 3) return [];
  if (ringSelfIntersects(outer)) {
    if (fillRule === 'nonzero') return nonzeroRings(outer, holes);
    const solid = booleanPolygonOp([outer], [], 'union');
    const res = holes.length === 0 ? solid : booleanPolygonOp(solid, holes, 'subtract');
    return res.map((r) => r.map((p) => [p[0], p[1]]));
  }
  return rings
    .map((r, i) => {
      const pts = r
        .map((p) => [p[0], p[1]])
        .filter((p, k, l) => {
          const q = l[(k + 1) % l.length];
          return p[0] !== q[0] || p[1] !== q[1];
        });
      const want = i === 0 ? 1 : -1;
      return regionPolygonSignedArea(pts) * want < 0 ? pts.reverse() : pts;
    })
    .filter((r) => r.length >= 3);
}

/** Resolves a self-intersecting ring under the nonzero rule through the line arrangement. */
function nonzeroRings(
  outer: readonly (readonly number[])[],
  holes: readonly (readonly (readonly number[])[])[]
): number[][][] {
  const tol = 1e-11 * pointsScale(outer);
  let cells: ConvexCell[] = [boxCell(pointsBox(outer).min, pointsBox(outer).max)];
  for (const ring of [outer, ...holes]) {
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i];
      const b = ring[(i + 1) % ring.length];
      const len = vecDist(a, b);
      if (len === 0) continue;
      const n = [(b[1] - a[1]) / len, (a[0] - b[0]) / len];
      const c = vecDot(n, a);
      const next: ConvexCell[] = [];
      for (const cell of cells) {
        for (const h of [
          { normal: n, offset: c },
          { normal: [-n[0], -n[1]], offset: -c },
        ]) {
          const part = clipCell(cell, h, tol);
          if (part !== null && cellContent(part) > tol * tol) next.push(part);
        }
      }
      cells = next;
    }
  }
  const kept = cells.filter((cell) => {
    const l = cell.faces[0];
    const c = [0, 1].map((k) => l.reduce((s, p) => s + p[k], 0) / l.length);
    return windingOfRing(outer, c) !== 0 && !pointInRingsStatus(c[0], c[1], holes).inPolygon;
  });
  return chainEdges(boundaryOfCells(kept, tol, tol));
}

function windingOfRing(ring: readonly (readonly number[])[], p: readonly number[]): number {
  let w = 0;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i];
    const b = ring[(i + 1) % ring.length];
    const s = (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
    if (a[1] <= p[1] && b[1] > p[1] && s > 0) w++;
    else if (a[1] > p[1] && b[1] <= p[1] && s < 0) w--;
  }
  return w;
}

/** Chains oriented 2-D edges into closed rings, merging collinear runs. */
export function chainEdges(edges: readonly (readonly number[][])[]): number[][][] {
  const scale = pointsScale(edges.flat());
  const key = (p: readonly number[]): string =>
    p.map((x) => Math.round(x / (1e-9 * scale))).join(',');
  const from = new Map<string, number[]>();
  edges.forEach((e, i) => {
    const k = key(e[0]);
    const l = from.get(k);
    if (l) l.push(i);
    else from.set(k, [i]);
  });
  const used = new Array<boolean>(edges.length).fill(false);
  const rings: number[][][] = [];
  for (let s = 0; s < edges.length; s++) {
    if (used[s]) continue;
    const ring: number[][] = [];
    let cur = s;
    for (;;) {
      used[cur] = true;
      ring.push(edges[cur][0].slice());
      const dir = vecSub(edges[cur][1], edges[cur][0]);
      const nexts = (from.get(key(edges[cur][1])) ?? []).filter((i) => !used[i]);
      if (nexts.length === 0) break;
      // At a pinch vertex take the sharpest left turn so that rings stay simple.
      let best = nexts[0];
      let bestTurn = -Infinity;
      for (const i of nexts) {
        const e = vecSub(edges[i][1], edges[i][0]);
        const turn = Math.atan2(dir[0] * e[1] - dir[1] * e[0], vecDot(dir, e));
        if (turn > bestTurn) {
          bestTurn = turn;
          best = i;
        }
      }
      cur = best;
    }
    const clean = ring.filter((p, i) => {
      const a = ring[(i + ring.length - 1) % ring.length];
      const b = ring[(i + 1) % ring.length];
      const cr = (p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]);
      return Math.abs(cr) > 1e-12 * scale * Math.max(vecDist(a, p), vecDist(p, b));
    });
    if (clean.length >= 3) rings.push(clean);
  }
  return rings;
}

/** Oriented boundary edges of a set of closed rings. */
export function ringEdges(rings: readonly (readonly (readonly number[])[])[]): number[][][] {
  const out: number[][][] = [];
  for (const r of rings) {
    for (let i = 0; i < r.length; i++) out.push([r[i].slice(), r[(i + 1) % r.length].slice()]);
  }
  return out;
}

/**
 * Orients the triangles of closed surfaces consistently and outward; cavities (closed
 * shells nested at odd depth) point into the cavity.
 *
 * @returns Oriented triangles, plus whether every edge has exactly two faces and the
 *   surface is orientable, and the component index of each triangle.
 */
export function orientSurface(
  points: readonly (readonly number[])[],
  input: readonly (readonly number[])[]
): { triangles: number[][]; closed: boolean; orientable: boolean; component: number[] } {
  const tris = input.map((t) => t.slice());
  const byEdge = new Map<string, number[]>();
  const ek = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
  tris.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const key = ek(t[k], t[(k + 1) % 3]);
      const l = byEdge.get(key);
      if (l) l.push(i);
      else byEdge.set(key, [i]);
    }
  });
  let closed = tris.length > 0;
  let orientable = true;
  for (const l of byEdge.values()) if (l.length !== 2) closed = false;
  const hasDirected = (t: readonly number[], a: number, b: number): boolean =>
    [0, 1, 2].some((k) => t[k] === a && t[(k + 1) % 3] === b);
  const component = new Array<number>(tris.length).fill(-1);
  let nc = 0;
  for (let s = 0; s < tris.length; s++) {
    if (component[s] !== -1) continue;
    const stack = [s];
    component[s] = nc;
    while (stack.length > 0) {
      const i = stack.pop() as number;
      const t = tris[i];
      for (let k = 0; k < 3; k++) {
        const a = t[k];
        const b = t[(k + 1) % 3];
        const l = byEdge.get(ek(a, b)) ?? [];
        if (l.length !== 2) continue;
        const j = l[0] === i ? l[1] : l[0];
        const same = hasDirected(tris[j], a, b);
        if (component[j] === -1) {
          if (same) tris[j] = [tris[j][0], tris[j][2], tris[j][1]];
          component[j] = nc;
          stack.push(j);
        } else if (same) orientable = false;
      }
    }
    nc++;
  }
  if (closed && orientable) {
    const groups: number[][] = Array.from({ length: nc }, () => []);
    component.forEach((c, i) => groups[c].push(i));
    const vol = groups.map((g) =>
      g.reduce((v, i) => {
        const [a, b, c] = tris[i].map((k) => points[k]);
        return v + vecDot(a, cross3(b, c));
      }, 0)
    );
    const flip = (i: number): void => {
      tris[i] = [tris[i][0], tris[i][2], tris[i][1]];
    };
    groups.forEach((g, c) => {
      if (vol[c] < 0) g.forEach(flip);
    });
    if (nc > 1) {
      const coords = groups.map((g) => g.map((i) => tris[i].map((k) => points[k].slice())));
      const odd = groups.map((g, c) => {
        const probe = points[tris[g[0]][0]];
        let depth = 0;
        coords.forEach((f, o) => {
          if (o !== c && Math.abs(solidAngleWinding(f, probe)) > 0.5) depth++;
        });
        return depth % 2 === 1;
      });
      groups.forEach((g, c) => {
        if (odd[c]) g.forEach(flip);
      });
    }
  }
  return { triangles: tris, closed, orientable, component };
}

/** Generalized winding number of oriented triangles around `p` (Van Oosterom-Strackee). */
export function solidAngleWinding(
  tris: readonly (readonly number[][])[],
  p: readonly number[]
): number {
  let w = 0;
  const [px, py, pz] = p;
  for (const [a, b, c] of tris) {
    const [ax, ay, az] = [a[0] - px, a[1] - py, a[2] - pz];
    const [bx, by, bz] = [b[0] - px, b[1] - py, b[2] - pz];
    const [cx, cy, cz] = [c[0] - px, c[1] - py, c[2] - pz];
    const la = Math.sqrt(ax * ax + ay * ay + az * az);
    const lb = Math.sqrt(bx * bx + by * by + bz * bz);
    const lc = Math.sqrt(cx * cx + cy * cy + cz * cz);
    const num = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx);
    const den =
      la * lb * lc +
      (ax * bx + ay * by + az * bz) * lc +
      (bx * cx + by * cy + bz * cz) * la +
      (cx * ax + cy * ay + cz * az) * lb;
    w += 2 * Math.atan2(num, den);
  }
  return w / (4 * Math.PI);
}

/** Winding membership of a point for a 2-D or 3-D solid (boundary points are undefined). */
function windingInside(pl: PiecewiseLinear, p: readonly number[]): boolean {
  if (pl.emb === 2) {
    let w = 0;
    for (const [a, b] of pl.simplices) {
      const s = (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
      if (a[1] <= p[1] && b[1] > p[1]) {
        if (s > 0) w++;
      } else if (a[1] > p[1] && b[1] <= p[1] && s < 0) w--;
    }
    return w > 0;
  }
  return solidAngleWinding(pl.simplices, p) > 0.5;
}

/**
 * Nearest point of the triangle stored at `t[o .. o + 8]` (Ericson's region tests); writes
 * the point to `out` and returns the squared distance.
 */
function nearestOnFlatTriangle(
  px: number,
  py: number,
  pz: number,
  t: Float64Array,
  o: number,
  out: Float64Array
): number {
  const [ax, ay, az] = [t[o], t[o + 1], t[o + 2]];
  const [ux, uy, uz] = [t[o + 3] - ax, t[o + 4] - ay, t[o + 5] - az];
  const [vx, vy, vz] = [t[o + 6] - ax, t[o + 7] - ay, t[o + 8] - az];
  const [wx, wy, wz] = [px - ax, py - ay, pz - az];
  const d1 = ux * wx + uy * wy + uz * wz;
  const d2 = vx * wx + vy * wy + vz * wz;
  let s = 0;
  let r = 0;
  if (!(d1 <= 0 && d2 <= 0)) {
    const uu = ux * ux + uy * uy + uz * uz;
    const vv = vx * vx + vy * vy + vz * vz;
    const uv = ux * vx + uy * vy + uz * vz;
    const [d3, d4] = [d1 - uu, d2 - uv];
    const [d5, d6] = [d1 - uv, d2 - vv];
    const va = d3 * d6 - d5 * d4;
    const vb = d5 * d2 - d1 * d6;
    const vc = d1 * d4 - d3 * d2;
    if (d3 >= 0 && d4 <= d3) s = 1;
    else if (d6 >= 0 && d5 <= d6) r = 1;
    else if (vc <= 0 && d1 >= 0 && d3 <= 0) s = d1 / (d1 - d3);
    else if (vb <= 0 && d2 >= 0 && d6 <= 0) r = d2 / (d2 - d6);
    else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
      r = (d4 - d3) / (d4 - d3 + (d5 - d6));
      s = 1 - r;
    } else {
      const f = 1 / (va + vb + vc);
      s = vb * f;
      r = vc * f;
    }
  }
  const x = ax + s * ux + r * vx;
  const y = ay + s * uy + r * vy;
  const z = az + s * uz + r * vz;
  out[0] = x;
  out[1] = y;
  out[2] = z;
  return (x - px) ** 2 + (y - py) ** 2 + (z - pz) ** 2;
}

/** Nearest-point query structure over a list of simplices with bounding-sphere pruning. */
export function nearestSimplexQuery(
  simplices: readonly (readonly number[][])[]
): (p: readonly number[]) => { point: number[]; index: number; distance: number } {
  const n = simplices.length;
  const d = simplices[0]?.[0].length ?? 0;
  const center = new Float64Array(n * d);
  const radius = new Float64Array(n);
  simplices.forEach((s, i) => {
    const c = Array.from({ length: d }, (_, k) => s.reduce((t, v) => t + v[k], 0) / s.length);
    center.set(c, i * d);
    radius[i] = Math.max(...s.map((v) => vecDist(v, c)));
  });
  const bound = new Float64Array(n);
  const flat = d === 3 && simplices.every((s) => s.length === 3);
  const coords = new Float64Array(flat ? 9 * n : 0);
  if (flat) simplices.forEach((s, i) => coords.set(s.flat(), 9 * i));
  const hit = new Float64Array(3);
  return (p) => {
    let best = Infinity;
    let point: number[] = [];
    let index = -1;
    let start = 0;
    for (let i = 0; i < n; i++) {
      let q = 0;
      for (let k = 0; k < d; k++) q += (p[k] - center[i * d + k]) ** 2;
      bound[i] = Math.sqrt(q) - radius[i];
      if (bound[i] < bound[start]) start = i;
    }
    const visit = (i: number): void => {
      if (bound[i] > best) return;
      if (flat) {
        const dist = Math.sqrt(nearestOnFlatTriangle(p[0], p[1], p[2], coords, 9 * i, hit));
        if (dist < best) {
          best = dist;
          point = [hit[0], hit[1], hit[2]];
          index = i;
        }
        return;
      }
      const q = nearestOnSimplex(p, simplices[i]);
      const dist = vecDist(p, q);
      if (dist < best) {
        best = dist;
        point = q;
        index = i;
      }
    };
    if (n > 0) visit(start);
    for (let i = 0; i < n; i++) if (i !== start) visit(i);
    return { point, index, distance: best };
  };
}

/** Membership test of a 2-D or 3-D solid with a boundary tolerance. */
export function solidMembership(
  pl: PiecewiseLinear,
  tol: number
): (p: readonly number[]) => boolean {
  const near = nearestSimplexQuery(pl.simplices);
  return (p) => {
    if (!p.every(Number.isFinite)) return false;
    return windingInside(pl, p) || near(p).distance <= tol;
  };
}

/** Exact monomial moment of a piecewise-linear region. */
export function plMoment(pl: PiecewiseLinear, powers: readonly number[]): number {
  if (!pl.solid) {
    return pl.simplices.reduce((s, v) => s + simplexMonomialMoment(v, powers), 0);
  }
  if (pl.simplices.length === 0) return 0;
  const o = pl.simplices[0][0];
  let sum = 0;
  for (const f of pl.simplices) {
    const signed = signedFanContent(o, f);
    if (signed !== 0) sum += simplexMonomialMoment([o, ...f], powers, signed);
  }
  return sum;
}

/** Signed content of the simplex `[o, facet...]` (positive when the facet faces away from `o`). */
export function signedFanContent(o: readonly number[], f: readonly number[][]): number {
  if (o.length === 2) {
    const a = vecSub(f[0], o);
    const b = vecSub(f[1], o);
    return (a[0] * b[1] - a[1] * b[0]) / 2;
  }
  if (o.length === 3) {
    return vecDot(vecSub(f[0], o), cross3(vecSub(f[1], o), vecSub(f[2], o))) / 6;
  }
  // Higher-dimensional solids here are convex and `o` is one of their vertices.
  return embeddedSimplexContent([o, ...f]);
}

/** Piecewise-linear solid from oriented boundary simplices (2-D or 3-D). */
export function solidFromBoundary(
  simplices: number[][][],
  tiles?: () => ConvexCell[]
): PiecewiseLinear {
  const emb = simplices[0]?.[0].length ?? 2;
  const tol = 1e-11 * pointsScale(simplices.flat());
  return {
    dim: emb,
    emb,
    solid: true,
    simplices,
    tiles: once(tiles ?? ((): ConvexCell[] => tileSolid(simplices, tol))),
  };
}

function tileSolid(simplices: readonly (readonly number[][])[], tol: number): ConvexCell[] {
  if (simplices.length === 0) return [];
  const emb = simplices[0][0].length;
  if (emb > 3) throw new RangeError('convex tiling is available for dimension <= 3 only');
  return decomposeSolid(simplices, tol);
}

/** Piecewise-linear region tiled by embedded simplices. */
export function embeddedFromSimplices(
  simplices: number[][][],
  dim: number,
  emb: number
): PiecewiseLinear {
  return {
    dim,
    emb,
    solid: false,
    simplices,
    tiles: once((): ConvexCell[] => {
      if (dim > 3) throw new RangeError('convex tiling is available for dimension <= 3 only');
      return simplices.map((s) => simplexCell(s));
    }),
  };
}

/** A simplex of dimension 0..3 as a convex cell. */
export function simplexCell(s: readonly number[][]): ConvexCell {
  if (s.length === 1) return { dim: 0, faces: [[s[0]]] };
  if (s.length === 2) return { dim: 1, faces: [[s[0], s[1]]] };
  if (s.length === 3) return { dim: 2, faces: [[s[0], s[1], s[2]]] };
  return { dim: 3, faces: simplexFacets(s) };
}

/** Outward oriented facets of a full-dimensional simplex in 2-D or 3-D. */
export function simplexFacets(s: readonly number[][]): number[][][] {
  if (s.length === 3) {
    const pos = regionPolygonSignedArea(s) >= 0;
    const l = pos ? s : [s[0], s[2], s[1]];
    return l.map((p, i) => [p, l[(i + 1) % 3]]);
  }
  const v = vecDot(vecSub(s[1], s[0]), cross3(vecSub(s[2], s[0]), vecSub(s[3], s[0])));
  const [a, b, c, d] = v >= 0 ? s : [s[0], s[2], s[1], s[3]];
  return [
    [b, c, d],
    [a, d, c],
    [a, b, d],
    [a, c, b],
  ];
}

/** Convex solid from its vertices through the convex hull (2-D or higher). */
export function hullSolid(points: readonly (readonly number[])[]): PiecewiseLinear {
  const d = points[0].length;
  const h = quickhullND(points.map((p) => p.slice()));
  const facets = h.simplices.map((s, i) => {
    const f = s.map((k) => points[k].slice());
    const n = h.equations[i].slice(0, d);
    if (d === 2) {
      const o = [f[1][1] - f[0][1], f[0][0] - f[1][0]];
      return vecDot(o, n) < 0 ? [f[1], f[0]] : f;
    }
    if (d === 3) {
      return vecDot(loopNormal(f), n) < 0 ? [f[0], f[2], f[1]] : f;
    }
    return f;
  });
  return solidFromBoundary(facets);
}

/** Piecewise-linear region from convex cells of equal dimension with disjoint interiors. */
export function plFromCells(cells: ConvexCell[], emb: number): PiecewiseLinear {
  const dim = cells[0]?.dim ?? emb;
  if (dim === emb && emb >= 2) {
    const pts = cells.flatMap(cellPoints);
    const scale = pointsScale(pts);
    const tol = 1e-11 * scale;
    const facets = boundaryOfCells(cells, tol, 1e-11 * scale ** (dim - 1));
    return solidFromBoundary(facets, () => cells);
  }
  return embeddedFromSimplices(cells.flatMap(cellSimplices), dim, emb);
}

/** Whether a solid is convex: every vertex lies behind every facet plane. */
export function solidIsConvex(pl: PiecewiseLinear): boolean {
  if (!pl.solid || pl.emb > 3) return pl.emb > 3;
  const pts = plPoints(pl);
  if (pl.simplices.length * pts.length > 4e6 || pts.length === 0) return false;
  const tol = 1e-11 * pointsScale(pts);
  for (const f of pl.simplices) {
    const n = pl.emb === 2 ? [f[1][1] - f[0][1], f[0][0] - f[1][0]] : loopNormal(f);
    const len = vecNorm(n);
    if (len === 0) continue;
    const c = vecDot(n, f[0]);
    for (const p of pts) if (vecDot(n, p) - c > tol * len) return false;
  }
  return true;
}

/** Half-spaces of a convex solid with coplanar duplicates removed. */
export function convexHalfSpaces(pl: PiecewiseLinear): ReturnType<typeof cellHalfSpaces> {
  if (pl.emb === 2) {
    return cellHalfSpaces({ dim: 2, faces: [chainEdges(pl.simplices)[0] ?? []] });
  }
  return cellHalfSpaces({ dim: 3, faces: pl.simplices });
}

/** Facets that belong to exactly one of the given simplices (index tuples). */
export function onceUsedFacets(cells: readonly (readonly number[])[]): number[][] {
  const seen = new Map<string, { f: number[]; n: number }>();
  for (const c of cells) {
    for (let i = 0; i < c.length; i++) {
      const f = c.filter((_, j) => j !== i);
      const k = f
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      const e = seen.get(k);
      if (e) e.n++;
      else seen.set(k, { f, n: 1 });
    }
  }
  return [...seen.values()].filter((e) => e.n === 1).map((e) => e.f);
}

/** Polygonal faces (coplanar hull triangles merged) of the convex hull of points. */
export function mergedHullFaces(pts: readonly number[][]): number[][] {
  const hull = hullSolid(pts);
  const planes: { n: number[]; c: number; ids: Set<number> }[] = [];
  const span = Math.max(...pts.map((p) => vecNorm(vecSub(p, pts[0])))) || 1;
  for (const f of hull.simplices) {
    const nn = loopNormal(f);
    const l = vecNorm(nn);
    if (l === 0) continue;
    const n = nn.map((x) => x / l);
    const c = vecDot(n, f[0]);
    let pl = planes.find((q) => vecDot(q.n, n) > 1 - 1e-10 && Math.abs(q.c - c) <= 1e-9 * span);
    if (pl === undefined) {
      pl = { n, c, ids: new Set() };
      planes.push(pl);
    }
  }
  for (const pl of planes) {
    pts.forEach((p, i) => {
      if (Math.abs(vecDot(pl.n, p) - pl.c) <= 1e-9 * span) pl.ids.add(i);
    });
  }
  return planes.map(({ n, ids }) => {
    const list = [...ids];
    const o = [0, 1, 2].map((k) => list.reduce((s, i) => s + pts[i][k], 0) / list.length);
    const u = vecSub(pts[list[0]], o);
    const ul = vecNorm(u);
    const e = u.map((x) => x / ul);
    const w = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]];
    return list
      .map((i) => {
        const q = vecSub(pts[i], o);
        return { i, a: Math.atan2(vecDot(q, w), vecDot(q, e)) };
      })
      .sort((a, b) => a.a - b.a)
      .map((q) => q.i);
  });
}

/** Faces of a 3-cell as vertex loops (tetrahedron, VTK hexahedron, prism, pyramid, or convex hull). */
export function solidCellFaces(points: readonly number[][], c: readonly number[]): number[][] {
  const pick = (l: readonly (readonly number[])[]): number[][] => l.map((f) => f.map((i) => c[i]));
  if (c.length === 4) {
    return pick([
      [0, 2, 1],
      [0, 1, 3],
      [1, 2, 3],
      [2, 0, 3],
    ]);
  }
  if (c.length === 8) {
    return pick([
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [1, 2, 6, 5],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
    ]);
  }
  return mergedHullFaces(c.map((i) => points[i])).map((f) => f.map((i) => c[i]));
}
