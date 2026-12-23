/**
 * Mesh editing: isotropic remeshing, quadric-error simplification, repair and
 * reconstruction from point samples, the counterparts of Mathematica `Remesh`,
 * `SimplifyMesh`, `RepairMesh` and `ReconstructionMesh`.
 *
 * @packageDocumentation
 */

import { Delaunay } from '../../spatial/delaunay-nd.js';
import type { DiscreteMeshRegionObject } from '../region-types.js';
import {
  assertRegionFiniteScalar,
  cross3,
  solveRegionLinearSystem,
  toPoints,
  vecDist,
  vecDot,
  vecNorm,
} from '../region-types.js';
import { embeddedSimplexContent, vecAxpy, vecSub, vecUnit } from './cell-numerics.js';
import {
  buildMesh,
  compactMesh,
  isMeshLike,
  meshComplex,
  type CellDimension,
  type MeshInput,
} from './mesh-complex.js';
import { shapeQuality } from './mesh-cells.js';
import {
  bisectSimplices,
  boundOf,
  refinePlanarPl,
  refineSimplices,
  refinementCriteria,
  requireQuality,
  tetrahedralizeSolid,
  type MeshRefinementOptions,
} from './mesh-refinement.js';
import { nearestSimplexQuery, orientSurface, pointsScale } from './piecewise-linear.js';
import {
  indexSimplices,
  modelMoment,
  modelPl,
  splitMeshCell,
  toRegionModel,
  type RegionInput,
} from './region-model.js';

interface TriMesh {
  points: number[][];
  tris: number[][];
}

const edgeKey = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);

function edgeMap(tris: readonly (readonly number[])[]): Map<string, number[]> {
  const m = new Map<string, number[]>();
  tris.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(t[k], t[(k + 1) % 3]);
      const l = m.get(key);
      if (l) l.push(i);
      else m.set(key, [i]);
    }
  });
  return m;
}

function triNormal(p: readonly number[][], t: readonly number[]): number[] {
  return cross3(vecSub(p[t[1]], p[t[0]]), vecSub(p[t[2]], p[t[0]]));
}

/** Edges that a remesher must keep: open, non-manifold, or sharper than 30 degrees. */
function featureEdges(m: TriMesh): Set<string> {
  const out = new Set<string>();
  for (const [k, l] of edgeMap(m.tris)) {
    if (l.length !== 2) out.add(k);
    else {
      const n0 = vecUnit(triNormal(m.points, m.tris[l[0]]));
      const n1 = vecUnit(triNormal(m.points, m.tris[l[1]]));
      if (n0 !== null && n1 !== null && Math.abs(vecDot(n0, n1)) < Math.cos(Math.PI / 6))
        out.add(k);
    }
  }
  return out;
}

/** Vertices where feature edges end, meet in more than two, or turn by more than 30 degrees. */
function cornerVertices(m: TriMesh, features: ReadonlySet<string>): Set<number> {
  const nb = new Map<number, number[]>();
  for (const k of features) {
    const [a, b] = k.split(',').map(Number);
    nb.set(a, [...(nb.get(a) ?? []), b]);
    nb.set(b, [...(nb.get(b) ?? []), a]);
  }
  const out = new Set<number>();
  for (const [v, l] of nb) {
    if (l.length !== 2) out.add(v);
    else {
      const [u, w] = l.map((x) => vecUnit(vecSub(m.points[x], m.points[v])));
      if (u === null || w === null || vecDot(u, w) > -Math.cos(Math.PI / 6)) out.add(v);
    }
  }
  return out;
}

/** Whether collapsing edge `a-b` keeps the surface a manifold and flips no face. */
function canCollapse(
  m: TriMesh,
  star: ReadonlyMap<number, Set<number>>,
  a: number,
  b: number,
  to: readonly number[],
  edgeFaces: number,
  maxLen: number
): boolean {
  const ring = (v: number): Set<number> =>
    new Set([...(star.get(v) ?? [])].flatMap((t) => m.tris[t]).filter((x) => x !== v));
  const ra = ring(a);
  const rb = ring(b);
  let common = 0;
  for (const x of ra) if (rb.has(x)) common++;
  if (common !== edgeFaces) return false;
  for (const [v, other] of [
    [a, b],
    [b, a],
  ]) {
    for (const t of star.get(v) ?? []) {
      const f = m.tris[t];
      if (f.includes(other)) continue;
      const before = triNormal(m.points, f);
      const c = f.map((x) => (x === v ? (to as number[]) : m.points[x]));
      const after = cross3(vecSub(c[1], c[0]), vecSub(c[2], c[0]));
      const la = vecNorm(after);
      const lb = vecNorm(before);
      if (la <= 1e-14 * maxLen * maxLen) return false;
      if (lb > 0 && vecDot(before, after) < 0.2 * la * lb) return false;
      if (
        shapeQuality(c, 2) <
        0.05 *
          Math.min(
            1,
            shapeQuality(
              f.map((x) => m.points[x]),
              2
            ) * 10
          )
      )
        return false;
    }
  }
  return true;
}

function starsOf(tris: readonly (readonly number[] | null)[]): Map<number, Set<number>> {
  const s = new Map<number, Set<number>>();
  tris.forEach((t, i) =>
    t?.forEach((v) => {
      const e = s.get(v);
      if (e) e.add(i);
      else s.set(v, new Set([i]));
    })
  );
  return s;
}

function isotropic(m0: TriMesh, target: number, passes: number): TriMesh {
  const project = nearestSimplexQuery(m0.tris.map((t) => t.map((i) => m0.points[i])));
  let m: TriMesh = { points: m0.points.map((p) => p.slice()), tris: m0.tris.map((t) => t.slice()) };
  const features = featureEdges(m);
  const corners = cornerVertices(m, features);
  const onFeature = (): Set<number> =>
    new Set([...features].flatMap((k) => k.split(',').map(Number)));
  for (let pass = 0; pass < passes; pass++) {
    // Split long edges.
    for (;;) {
      const em = [...edgeMap(m.tris)]
        .map(([k, l]) => {
          const [a, b] = k.split(',').map(Number);
          return { k, l, a, b, len: vecDist(m.points[a], m.points[b]) };
        })
        .filter((e) => e.len > (4 / 3) * target)
        .sort((x, y) => y.len - x.len);
      if (em.length === 0) break;
      const busy = new Set<number>();
      const added: number[][] = [];
      const gone = new Set<number>();
      for (const e of em) {
        if (e.l.some((t) => busy.has(t))) continue;
        const v = m.points.push(m.points[e.a].map((x, i) => 0.5 * (x + m.points[e.b][i]))) - 1;
        for (const t of e.l) {
          busy.add(t);
          gone.add(t);
          added.push(
            m.tris[t].map((x) => (x === e.a ? v : x)),
            m.tris[t].map((x) => (x === e.b ? v : x))
          );
        }
        if (features.delete(e.k)) {
          features.add(edgeKey(e.a, v));
          features.add(edgeKey(v, e.b));
        }
      }
      m.tris = [...m.tris.filter((_, i) => !gone.has(i)), ...added];
    }
    // Collapse short edges.
    const tris: (number[] | null)[] = m.tris;
    const star = starsOf(tris);
    const feat = onFeature();
    const shorts = [...edgeMap(m.tris).keys()]
      .map((k) => k.split(',').map(Number))
      .filter(([a, b]) => vecDist(m.points[a], m.points[b]) < 0.8 * target)
      .sort(
        (x, y) => vecDist(m.points[x[0]], m.points[x[1]]) - vecDist(m.points[y[0]], m.points[y[1]])
      );
    const live = { points: m.points, tris: tris as number[][] };
    for (const [a0, b0] of shorts) {
      let [a, b] = [a0, b0];
      const shared = [...(star.get(a) ?? [])].filter((t) => star.get(b)?.has(t));
      if (shared.length === 0 || vecDist(m.points[a], m.points[b]) >= 0.8 * target) continue;
      const isF = features.has(edgeKey(a, b));
      if (corners.has(b) || (feat.has(b) && !feat.has(a))) [a, b] = [b, a];
      // `b` disappears into `a`.
      if (corners.has(b) || (feat.has(b) && !isF)) continue;
      const to =
        feat.has(a) || corners.has(a)
          ? m.points[a]
          : m.points[a].map((x, i) => 0.5 * (x + m.points[b][i]));
      const ringMax = Math.max(
        ...[a, b].flatMap((v) =>
          [...(star.get(v) ?? [])].flatMap((t) =>
            (tris[t] as number[]).map((x) => vecDist(m.points[x], to))
          )
        )
      );
      if (ringMax > (4 / 3) * target) continue;
      if (!canCollapse(live, star, a, b, to, shared.length, target)) continue;
      for (const t of shared) {
        for (const v of tris[t] as number[]) star.get(v)?.delete(t);
        tris[t] = null;
      }
      for (const t of star.get(b) ?? []) {
        tris[t] = (tris[t] as number[]).map((x) => (x === b ? a : x));
        star.get(a)?.add(t);
      }
      star.delete(b);
      m.points[a] = to.slice();
      for (const k of [...features]) {
        const [x, y] = k.split(',').map(Number);
        if (x !== b && y !== b) continue;
        features.delete(k);
        const o = x === b ? y : x;
        if (o !== a) features.add(edgeKey(a, o));
      }
    }
    m = { points: m.points, tris: tris.filter((t): t is number[] => t !== null) };
    flipEdges(m, features);
    relax(m, onFeature(), corners, features, project);
  }
  return m;
}

/** Flips interior edges that violate the Delaunay angle criterion on nearly flat pairs. */
function flipEdges(m: TriMesh, features: ReadonlySet<string>): void {
  for (let sweep = 0; sweep < 12; sweep++) {
    const em = edgeMap(m.tris);
    let flips = 0;
    const touched = new Set<number>();
    for (const [k, l] of em) {
      if (l.length !== 2 || features.has(k) || l.some((t) => touched.has(t))) continue;
      const [s, t] = l;
      const [a, b] = k.split(',').map(Number);
      const ts = m.tris[s];
      const forward = ts.some((v, i) => v === a && ts[(i + 1) % 3] === b);
      const [p, q] = forward ? [a, b] : [b, a];
      const c = ts.find((v) => v !== a && v !== b) as number;
      const d = m.tris[t].find((v) => v !== a && v !== b) as number;
      if (c === d || em.has(edgeKey(c, d))) continue;
      const angle = (o: number): number => {
        const u = vecSub(m.points[a], m.points[o]);
        const w = vecSub(m.points[b], m.points[o]);
        return Math.atan2(vecNorm(cross3(u, w)), vecDot(u, w));
      };
      if (angle(c) + angle(d) <= Math.PI + 1e-9) continue;
      const n0 = vecUnit(triNormal(m.points, ts));
      const f1 = [p, d, c];
      const f2 = [d, q, c];
      const n1 = vecUnit(triNormal(m.points, f1));
      const n2 = vecUnit(triNormal(m.points, f2));
      if (n0 === null || n1 === null || n2 === null) continue;
      if (vecDot(n0, n1) < 0.8 || vecDot(n0, n2) < 0.8) continue;
      m.tris[s] = f1;
      m.tris[t] = f2;
      touched.add(s);
      touched.add(t);
      flips++;
    }
    if (flips === 0) break;
  }
}

function relax(
  m: TriMesh,
  onFeature: ReadonlySet<number>,
  corners: ReadonlySet<number>,
  features: ReadonlySet<string>,
  project: (p: readonly number[]) => { point: number[] }
): void {
  const star = starsOf(m.tris);
  const next = m.points.map((p) => p);
  for (const [v, ts] of star) {
    if (corners.has(v)) continue;
    if (onFeature.has(v)) {
      const nb = [...features].filter((k) => k.split(',').map(Number).includes(v));
      const e = nb.map(
        (k) =>
          k
            .split(',')
            .map(Number)
            .find((x) => x !== v) as number
      );
      if (e.length !== 2) continue;
      const [a, b] = e.map((i) => m.points[i]);
      const mid = a.map((x, i) => 0.5 * (x + b[i]));
      // Slide along the feature: stay on the two segments that meet at the vertex.
      const q = nearestSimplexQuery([
        [a, m.points[v]],
        [m.points[v], b],
      ])(mid).point;
      next[v] = m.points[v].map((x, i) => x + 0.5 * (q[i] - x));
      continue;
    }
    let w = 0;
    let c = [0, 0, 0];
    let n = [0, 0, 0];
    for (const t of ts) {
      const f = m.tris[t].map((i) => m.points[i]);
      const nn = cross3(vecSub(f[1], f[0]), vecSub(f[2], f[0]));
      const area = vecNorm(nn);
      n = vecAxpy(n, 1, nn);
      w += area;
      c = vecAxpy(
        c,
        area / 3,
        f[0].map((x, i) => x + f[1][i] + f[2][i])
      );
    }
    const u = vecUnit(n);
    if (w === 0 || u === null) continue;
    const g = c.map((x) => x / w);
    const d = vecSub(g, m.points[v]);
    const moved = project(vecAxpy(m.points[v], 0.7, vecAxpy(d, -vecDot(d, u), u))).point;
    const ok = [...ts].every((t) => {
      const f = m.tris[t].map((i) => (i === v ? moved : m.points[i]));
      const nn = cross3(vecSub(f[1], f[0]), vecSub(f[2], f[0]));
      return vecDot(nn, triNormal(m.points, m.tris[t])) > 0;
    });
    if (ok) next[v] = moved;
  }
  next.forEach((p, i) => {
    m.points[i] = p;
  });
}

/**
 * Meshes a region afresh with cells of even size and good shape, matching Mathematica
 * `Remesh`.
 *
 * - Planar regions: Delaunay refinement of the exact boundary (area is preserved exactly).
 * - Surfaces in 3-D: isotropic remeshing by edge splits, collapses, flips and tangential
 *   relaxation. Open borders and creases sharper than 30 degrees are kept; elsewhere the
 *   vertices stay on the input surface.
 * - Solids in 3-D: tetrahedra that fill the exact boundary.
 * - Curves: every straight run is divided into equal parts.
 *
 * @param region - Mesh or bounded region
 * @param opts - Refinement options. The default measure bound is the mean cell measure of the
 *   input mesh, or the region measure divided by 200
 * @returns New mesh region
 */
export function remesh(
  region: RegionInput,
  opts: MeshRefinementOptions = {}
): DiscreteMeshRegionObject {
  const fn = 'remesh';
  const crit = refinementCriteria(fn, opts);
  const m = toRegionModel(fn, region);
  if (!m.bounded || m.dim < 1)
    throw new RangeError(`${fn}: expected a bounded region of dimension >= 1`);
  const pl = modelPl(m);
  const measure = modelMoment(m, new Array<number>(m.emb).fill(0));
  const bound = crit.maxMeasure ?? measure / startCellCount(fn, region, m.dim);
  if (pl.dim === 2 && pl.emb === 2) {
    const all = { ...crit, maxMeasure: bound, quality: crit.quality ?? 0.4 };
    const r = refinePlanarPl(pl, [], all);
    return buildMesh(r.points, 2, r.cells, 2);
  }
  if (pl.dim === 1) {
    const { points, cells } = indexSimplices(pl.simplices);
    const [q, c] = curveSamples(points, cells, bound);
    return refineSimplices(fn, { points: q, cells: c, dim: 1, emb: pl.emb }, crit);
  }
  if (pl.dim === 3) {
    const start = { ...tetrahedralizeSolid(pl), dim: 3, emb: 3 };
    return refineSimplices(fn, start, { ...crit, maxMeasure: bound });
  }
  if (pl.emb !== 3) throw new RangeError(`${fn}: surfaces must be embedded in 3-D`);
  const { points, cells } = indexSimplices(pl.simplices);
  const o = orientSurface(points, cells);
  const target = Math.sqrt((4 * bound) / Math.sqrt(3)) * 0.85;
  const even = isotropic({ points, tris: o.triangles }, target, 10);
  const r = bisectSimplices(
    even.points,
    even.tris,
    boundOf({ ...crit, maxMeasure: bound }),
    crit.maxCells
  );
  if (crit.quality !== undefined) requireQuality(fn, r, 2, crit.quality);
  const c = compactMesh(r.points, r.cells);
  return buildMesh(c.points, 2, c.cells, 3);
}

/** Number of cells of the input mesh, or 200 for a region without cells of its own dimension. */
function startCellCount(fn: string, region: RegionInput, dim: number): number {
  if (!isMeshLike(region)) return 200;
  const cx = meshComplex(fn, region);
  return cx.dim === dim ? Math.max(1, cx.cells[dim].length) : 200;
}

/** Equal subdivision of each straight run of a curve complex. */
function curveSamples(
  points: number[][],
  cells: readonly (readonly number[])[],
  bound: number
): [number[][], number[][]] {
  const nb = new Map<number, number[]>();
  for (const [a, b] of cells) {
    nb.set(a, [...(nb.get(a) ?? []), b]);
    nb.set(b, [...(nb.get(b) ?? []), a]);
  }
  const straight = (v: number): boolean => {
    const l = nb.get(v) ?? [];
    if (l.length !== 2) return false;
    const [u, w] = l.map((x) => vecUnit(vecSub(points[x], points[v])));
    return u !== null && w !== null && vecDot(u, w) < -1 + 1e-12;
  };
  const out = points.map((p) => p.slice());
  const segs: number[][] = [];
  const done = new Set<string>();
  for (const s of nb.keys()) {
    if (straight(s)) continue;
    for (const first of nb.get(s) ?? []) {
      let prev = s;
      let cur = first;
      if (done.has(edgeKey(prev, cur))) continue;
      done.add(edgeKey(prev, cur));
      while (straight(cur)) {
        const nxt = (nb.get(cur) ?? []).find((x) => x !== prev) as number;
        prev = cur;
        cur = nxt;
        done.add(edgeKey(prev, cur));
      }
      const len = vecDist(points[s], points[cur]);
      const n = Math.max(1, Math.ceil(len / bound - 1e-9));
      let last = s;
      for (let i = 1; i <= n; i++) {
        const v =
          i === n ? cur : out.push(points[s].map((x, k) => x + ((points[cur][k] - x) * i) / n)) - 1;
        segs.push([last, v]);
        last = v;
      }
    }
  }
  const c = compactMesh(out, segs);
  return [c.points, c.cells];
}

/** Options of {@link simplifyMesh}. */
export interface SimplifyMeshOptions {
  /** Target number of top-dimensional cells. */
  maxCellCount?: number;
  /** Largest allowed distance from a merged vertex to the planes (or lines) it replaces. */
  tolerance?: number;
}

/**
 * Simplifies a triangle surface or a planar mesh by quadric-error edge collapses
 * (Garland and Heckbert), matching Mathematica `SimplifyMesh`. Coplanar detail always
 * collapses without error; curves are simplified by the same rule with point-to-line
 * distances.
 *
 * @param mesh - Triangle mesh in 2-D or 3-D, curve mesh, or polyhedron
 * @param opts - Target cell count and error tolerance (default: tolerance `1e-9` of the size)
 * @returns Simplified mesh region
 */
export function simplifyMesh(
  mesh: MeshInput,
  opts: SimplifyMeshOptions = {}
): DiscreteMeshRegionObject {
  const fn = 'simplifyMesh';
  const cx = meshComplex(fn, mesh);
  if (cx.dim !== 1 && cx.dim !== 2) throw new RangeError(`${fn}: expected a curve or surface mesh`);
  const scale = pointsScale(cx.points);
  const target = opts.maxCellCount ?? 0;
  if (!Number.isInteger(target) || target < 0)
    throw new RangeError(`${fn}: maxCellCount must be a non-negative integer`);
  const given = opts.tolerance;
  if (given !== undefined && assertRegionFiniteScalar(fn, 'tolerance', given) < 0) {
    throw new RangeError(`${fn}: tolerance must be >= 0`);
  }
  const tol = given ?? (opts.maxCellCount === undefined ? 1e-9 * scale : Infinity);
  const lift =
    cx.emb === 2
      ? (p: readonly number[]): number[] => [p[0], p[1], 0]
      : (p: readonly number[]): number[] => p.slice();
  const m: TriMesh = {
    points: cx.points.map(lift),
    tris: cx.cells[cx.dim].flatMap((c) => splitMeshCell(cx.points, cx.dim, c)),
  };
  const out = cx.dim === 2 ? collapseSurface(m, target, tol) : collapseCurve(m, target, tol);
  const c = compactMesh(out.points, out.tris);
  return buildMesh(
    cx.emb === 2 ? c.points.map((p) => [p[0], p[1]]) : c.points,
    cx.dim,
    c.cells,
    cx.emb
  );
}

/** Symmetric 4x4 quadric stored as a dense matrix. */
type Quadric = number[][];

function planeQuadric(n: readonly number[], d: number, w: number): Quadric {
  const v = [n[0], n[1], n[2], d];
  return v.map((a) => v.map((b) => w * a * b));
}

function addQuadric(a: Quadric, b: Quadric): Quadric {
  return a.map((r, i) => r.map((x, j) => x + b[i][j]));
}

function quadricValue(q: Quadric, p: readonly number[]): number {
  const v = [p[0], p[1], p[2], 1];
  return Math.max(
    0,
    q.reduce((s, r, i) => s + v[i] * r.reduce((t, x, j) => t + x * v[j], 0), 0)
  );
}

const zeroQuadric = (): Quadric => Array.from({ length: 4 }, () => [0, 0, 0, 0]);

function collapseSurface(m: TriMesh, target: number, tol: number): TriMesh {
  const quad = m.points.map(zeroQuadric);
  const planes: { n: number[]; d: number }[][] = m.points.map(() => []);
  const tris: (number[] | null)[] = m.tris;
  const em = edgeMap(m.tris);
  const addPlane = (
    ids: readonly number[],
    n: number[],
    through: readonly number[],
    w: number
  ): void => {
    const d = -vecDot(n, through);
    for (const v of ids) {
      quad[v] = addQuadric(quad[v], planeQuadric(n, d, w));
      if (!planes[v].some((p) => vecDot(p.n, n) > 1 - 1e-13 && Math.abs(p.d - d) < 1e-13))
        planes[v].push({ n, d });
    }
  };
  for (const t of m.tris) {
    const nn = triNormal(m.points, t);
    const n = vecUnit(nn);
    if (n !== null) addPlane(t, n, m.points[t[0]], 1);
  }
  // Open borders get a perpendicular plane so that they keep their shape.
  const border = new Set<number>();
  for (const [k, l] of em) {
    if (l.length === 2) continue;
    const [a, b] = k.split(',').map(Number);
    border.add(a);
    border.add(b);
    const n = vecUnit(cross3(vecSub(m.points[b], m.points[a]), triNormal(m.points, m.tris[l[0]])));
    if (n !== null) addPlane([a, b], n, m.points[a], 1);
  }
  const star = starsOf(tris);
  const live = { points: m.points, tris: tris as number[][] };
  const version = m.points.map(() => 0);
  interface Cand {
    a: number;
    b: number;
    to: number[];
    cost: number;
    va: number;
    vb: number;
  }
  const place = (a: number, b: number): Cand => {
    const q = addQuadric(quad[a], quad[b]);
    const pa = m.points[a];
    const pb = m.points[b];
    const mid = pa.map((x, i) => 0.5 * (x + pb[i]));
    const cands = [mid, pa, pb];
    const best = solveRegionLinearSystem(
      q.slice(0, 3).map((r) => r.slice(0, 3)),
      q.slice(0, 3).map((r) => -r[3]),
      1e-6
    );
    if (best !== null && vecDist(best, mid) <= 2 * vecDist(pa, pb)) cands.unshift(best);
    let to = cands[0];
    let cost = Infinity;
    for (const c of cands) {
      const v = quadricValue(q, c);
      if (v < cost * (1 - 1e-9) - 1e-30) {
        cost = v;
        to = c;
      }
    }
    return {
      a,
      b,
      to: to.slice(),
      cost: cost + 1e-16 * vecDist(pa, pb),
      va: version[a],
      vb: version[b],
    };
  };
  const heap: Cand[] = [];
  const push = (c: Cand): void => {
    let i = heap.push(c) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].cost <= heap[i].cost) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): Cand => {
    const top = heap[0];
    const last = heap.pop() as Cand;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let s = i;
        if (l < heap.length && heap[l].cost < heap[s].cost) s = l;
        if (r < heap.length && heap[r].cost < heap[s].cost) s = r;
        if (s === i) break;
        [heap[s], heap[i]] = [heap[i], heap[s]];
        i = s;
      }
    }
    return top;
  };
  for (const k of em.keys()) {
    const [a, b] = k.split(',').map(Number);
    push(place(a, b));
  }
  let alive = m.tris.length;
  while (heap.length > 0 && alive > target) {
    const { a, b, to, va, vb } = pop();
    if (version[a] !== va || version[b] !== vb) continue;
    const shared = [...(star.get(a) ?? [])].filter((t) => star.get(b)?.has(t));
    if (shared.length === 0) continue;
    if (border.has(a) && border.has(b) && shared.length === 2) continue;
    const planesAll = [...planes[a], ...planes[b]];
    if (planesAll.some((p) => Math.abs(vecDot(p.n, to) + p.d) > tol)) continue;
    if (!canCollapse(live, star, a, b, to, shared.length, vecDist(m.points[a], m.points[b]) || 1))
      continue;
    for (const t of shared) {
      for (const v of tris[t] as number[]) star.get(v)?.delete(t);
      tris[t] = null;
      alive--;
    }
    for (const t of star.get(b) ?? []) {
      tris[t] = (tris[t] as number[]).map((x) => (x === b ? a : x));
      star.get(a)?.add(t);
    }
    star.delete(b);
    m.points[a] = to;
    quad[a] = addQuadric(quad[a], quad[b]);
    for (const p of planes[b]) {
      if (!planes[a].some((q) => vecDot(q.n, p.n) > 1 - 1e-13 && Math.abs(q.d - p.d) < 1e-13))
        planes[a].push(p);
    }
    if (border.has(b)) border.add(a);
    version[a]++;
    version[b]++;
    const ring = new Set([...(star.get(a) ?? [])].flatMap((t) => tris[t] as number[]));
    for (const v of ring) if (v !== a) push(place(a, v));
  }
  return { points: m.points, tris: tris.filter((t): t is number[] => t !== null) };
}

function collapseCurve(m: TriMesh, target: number, tol: number): TriMesh {
  const points = m.points;
  let segs = m.tris;
  // Drop the degree-two vertex with the smallest accumulated deviation while it stays allowed.
  const covered = new Map<string, number[]>(segs.map((s) => [edgeKey(s[0], s[1]), []]));
  while (segs.length > target) {
    const nb = new Map<number, number[]>();
    for (const [a, b] of segs) {
      nb.set(a, [...(nb.get(a) ?? []), b]);
      nb.set(b, [...(nb.get(b) ?? []), a]);
    }
    let best: { v: number; a: number; b: number; cost: number; drop: number[] } | null = null;
    for (const [v, l] of nb) {
      if (l.length !== 2 || l[0] === l[1]) continue;
      const [a, b] = l;
      if (covered.has(edgeKey(a, b))) continue;
      const drop = [
        v,
        ...(covered.get(edgeKey(a, v)) ?? []),
        ...(covered.get(edgeKey(v, b)) ?? []),
      ];
      const q = nearestSimplexQuery([[points[a], points[b]]]);
      const cost = Math.max(...drop.map((x) => q(points[x]).distance));
      if (best === null || cost < best.cost) best = { v, a, b, cost, drop };
    }
    if (best === null || best.cost > tol) break;
    const { v, a, b, drop } = best;
    covered.delete(edgeKey(a, v));
    covered.delete(edgeKey(v, b));
    covered.set(edgeKey(a, b), drop);
    segs = segs.filter((s) => !s.includes(v));
    segs.push([a, b]);
  }
  return { points, tris: segs };
}

/** Options of {@link repairMesh}. */
export interface RepairMeshOptions {
  /** Distance within which vertices are merged (default `1e-9` of the mesh size). */
  tolerance?: number;
  /** Fill closed holes of a surface mesh (default `false`). */
  fillHoles?: boolean;
}

/**
 * Repairs common mesh defects, matching Mathematica `RepairMesh`: merges coincident
 * vertices, drops degenerate and repeated cells and unused vertices, gives neighbouring
 * faces a consistent orientation (outward for closed surfaces) and optionally closes holes.
 *
 * @param mesh - Mesh region or polyhedron
 * @param opts - Merge tolerance and hole filling
 * @returns Repaired mesh region
 */
export function repairMesh(
  mesh: MeshInput,
  opts: RepairMeshOptions = {}
): DiscreteMeshRegionObject {
  const fn = 'repairMesh';
  const cx = meshComplex(fn, mesh);
  if (cx.dim < 0) return buildMesh([], 0, [], cx.emb);
  const scale = pointsScale(cx.points);
  const tol = opts.tolerance ?? 1e-9 * scale;
  if (assertRegionFiniteScalar(fn, 'tolerance', tol) < 0)
    throw new RangeError(`${fn}: tolerance must be >= 0`);
  const merged = indexSimplices(
    cx.points.map((p) => [p]),
    tol
  );
  const seen = new Set<string>();
  let cells: number[][] = [];
  for (const c of cx.cells[cx.dim]) {
    const v = c.map((i) => merged.cells[i][0]);
    const clean = cx.dim === 2 ? v.filter((x, i) => x !== v[(i + 1) % v.length]) : v;
    if (new Set(clean).size !== clean.length || clean.length < cx.dim + 1) continue;
    const key = clean
      .slice()
      .sort((a, b) => a - b)
      .join(',');
    if (seen.has(key)) continue;
    const content = splitMeshCell(merged.points, cx.dim, clean).reduce(
      (s, t) => s + embeddedSimplexContent(t.map((i) => merged.points[i])),
      0
    );
    if (cx.dim > 0 && content <= 1e-14 * scale ** cx.dim) continue;
    seen.add(key);
    cells.push(clean);
  }
  if (cx.dim === 2) {
    if (opts.fillHoles === true) cells = [...cells, ...holeCaps(merged.points, cells)];
    cells = orientFaces(merged.points, cells, cx.emb);
  }
  const c = compactMesh(merged.points, cells);
  return buildMesh(c.points, cx.dim as CellDimension, c.cells, cx.emb);
}

/** Triangles that close every boundary loop of a surface (projected ear clipping). */
function holeCaps(points: readonly number[][], cells: readonly (readonly number[])[]): number[][] {
  const count = new Map<string, { a: number; b: number; n: number }>();
  for (const c of cells) {
    c.forEach((a, i) => {
      const b = c[(i + 1) % c.length];
      const e = count.get(edgeKey(a, b));
      if (e) e.n++;
      else count.set(edgeKey(a, b), { a, b, n: 1 });
    });
  }
  const nb = new Map<number, number[]>();
  for (const { a, b, n } of count.values()) {
    if (n !== 1) continue;
    nb.set(a, [...(nb.get(a) ?? []), b]);
    nb.set(b, [...(nb.get(b) ?? []), a]);
  }
  const used = new Set<number>();
  const out: number[][] = [];
  for (const s of nb.keys()) {
    if (used.has(s)) continue;
    const loop = [s];
    used.add(s);
    let cur = s;
    for (;;) {
      const nxt = (nb.get(cur) ?? []).find((x) => !used.has(x));
      if (nxt === undefined) break;
      used.add(nxt);
      loop.push(nxt);
      cur = nxt;
    }
    if (loop.length < 3 || !(nb.get(cur) ?? []).includes(s)) continue;
    out.push(
      ...splitMeshCell(
        points.map((p) => p.slice()),
        2,
        loop
      )
    );
  }
  return out;
}

/** Orients polygon faces consistently; closed surfaces point outward. */
function orientFaces(points: readonly number[][], cells: number[][], emb: number): number[][] {
  if (emb === 2) {
    return cells.map((c) => {
      const a = c.reduce((s, v, i) => {
        const p = points[v];
        const q = points[c[(i + 1) % c.length]];
        return s + p[0] * q[1] - p[1] * q[0];
      }, 0);
      return a < 0 ? c.slice().reverse() : c;
    });
  }
  const tris: number[][] = [];
  const owner: number[] = [];
  cells.forEach((c, i) => {
    for (const t of splitMeshCell(
      points.map((p) => p.slice()),
      2,
      c
    )) {
      tris.push(t);
      owner.push(i);
    }
  });
  const o = orientSurface(points, tris);
  const flip = new Set<number>();
  tris.forEach((t, i) => {
    const u = o.triangles[i];
    const k = u.indexOf(t[0]);
    if (u[(k + 1) % 3] !== t[1]) flip.add(owner[i]);
  });
  return cells.map((c, i) => (flip.has(i) ? c.slice().reverse() : c));
}

/**
 * Reconstructs a curve (2-D points) or surface (3-D points) from unorganized samples,
 * matching Mathematica `ReconstructionMesh`.
 *
 * In 2-D this is the crust: the Delaunay edges of the samples together with their Voronoi
 * vertices that join two samples. In 3-D the Delaunay tetrahedra are labelled inside or
 * outside from the poles of the samples (a power-crust style labelling by the depth at which
 * neighbouring circumballs intersect), and the interface between the labels is returned as
 * an oriented closed surface. Both need samples dense relative to the distance to the medial
 * axis; the 3-D form expects a closed surface.
 *
 * @param points - Samples of a curve in 2-D or of a closed surface in 3-D
 * @returns Mesh region of dimension 1 (2-D input) or 2 (3-D input)
 */
export function reconstructionMesh(
  points: readonly (readonly number[])[]
): DiscreteMeshRegionObject {
  const fn = 'reconstructionMesh';
  const pts = toPoints(fn, points);
  const d = pts[0]?.length ?? 0;
  if (d !== 2 && d !== 3) throw new RangeError(`${fn}: expected 2-D or 3-D points`);
  if (pts.length < d + 2) throw new RangeError(`${fn}: expected at least ${d + 2} points`);
  return d === 2 ? crust2(pts) : crust3(pts);
}

function circumball(s: readonly (readonly number[])[]): { c: number[]; r: number } | null {
  const a = s.slice(1).map((p) => vecSub(p, s[0]).map((x) => 2 * x));
  const b = s.slice(1).map((p) => {
    const e = vecSub(p, s[0]);
    return vecDot(e, e);
  });
  const scale = Math.max(...a.flat().map(Math.abs));
  const x = solveRegionLinearSystem(
    a.map((r) => r.map((v) => v / scale)),
    b.map((v) => v / scale),
    1e-12
  );
  if (x === null) return null;
  return { c: s[0].map((v, i) => v + x[i]), r: vecNorm(x) };
}

function crust2(pts: number[][]): DiscreteMeshRegionObject {
  const del = new Delaunay(pts);
  const span = pointsScale(pts);
  const vor = del.simplices
    .map((s) => circumball(s.map((i) => pts[i])))
    .filter((b): b is { c: number[]; r: number } => b !== null && b.r < 1e4 * span)
    .map((b) => b.c);
  const { points: all } = indexSimplices([...pts, ...vor].map((p) => [p]));
  const n = indexSimplices(pts.map((p) => [p])).points.length;
  const edges = new Set<string>();
  for (const s of new Delaunay(all).simplices) {
    for (let i = 0; i < 3; i++) {
      const a = s[i];
      const b = s[(i + 1) % 3];
      if (a < n && b < n) edges.add(edgeKey(a, b));
    }
  }
  const c = compactMesh(
    all,
    [...edges].map((k) => k.split(',').map(Number))
  );
  return buildMesh(c.points, 1, c.cells, 2);
}

function crust3(pts: number[][]): DiscreteMeshRegionObject {
  const del = new Delaunay(pts);
  const balls = del.simplices.map((s) => circumball(s.map((i) => pts[i])));
  const nt = del.simplices.length;
  const label = new Int8Array(nt); // 1 inside, -1 outside
  // Best-first propagation from the outside. `depth` is the cosine of the angle at which two
  // balls see their common circle: near 1 for deeply intersecting balls (same side), near -1
  // for shallow ones, which the sampled surface separates.
  const depth = (a: number, b: number): number => {
    const x = balls[a];
    const y = balls[b];
    if (x === null || y === null) return 1;
    const dd = vecDist(x.c, y.c);
    const cos = (x.r * x.r + y.r * y.r - dd * dd) / (2 * x.r * y.r);
    return Math.max(-1, Math.min(1, cos));
  };
  interface Vote {
    t: number;
    side: 1 | -1;
    conf: number;
  }
  const queue: Vote[] = [];
  for (let t = 0; t < nt; t++) {
    if (del.neighbors[t].some((n) => n < 0)) {
      // A hull tetrahedron is outside when its ball reaches far beyond the hull facet.
      for (let k = 0; k < 4; k++) {
        if (del.neighbors[t][k] >= 0) continue;
        const f = del.simplices[t].filter((_, j) => j !== k).map((i) => pts[i]);
        const apex = pts[del.simplices[t][k]];
        const nn = vecUnit(cross3(vecSub(f[1], f[0]), vecSub(f[2], f[0])));
        const b = balls[t];
        if (nn === null || b === null) {
          queue.push({ t, side: -1, conf: 1 });
          continue;
        }
        const s = Math.sign(vecDot(nn, vecSub(apex, f[0]))) || 1;
        // Cosine between the ball and the hull half-space seen as an infinite ball.
        const h = (s * vecDot(nn, vecSub(b.c, f[0]))) / b.r;
        queue.push(h < 0 ? { t, side: -1, conf: -h } : { t, side: 1, conf: h });
      }
    }
  }
  while (queue.length > 0) {
    let bi = 0;
    for (let i = 1; i < queue.length; i++) if (queue[i].conf > queue[bi].conf) bi = i;
    const { t, side } = queue[bi];
    queue[bi] = queue[queue.length - 1];
    queue.pop();
    if (label[t] !== 0) continue;
    label[t] = side;
    for (const n of del.neighbors[t]) {
      if (n < 0 || label[n] !== 0) continue;
      const c = depth(t, n);
      queue.push({ t: n, side: c > 0 ? side : side === 1 ? -1 : 1, conf: Math.abs(c) });
    }
  }
  const tris: number[][] = [];
  for (let t = 0; t < nt; t++) {
    if (label[t] !== 1) continue;
    for (let k = 0; k < 4; k++) {
      const n = del.neighbors[t][k];
      if (n >= 0 && label[n] === 1) continue;
      tris.push(del.simplices[t].filter((_, j) => j !== k));
    }
  }
  if (tris.length === 0) {
    throw new RangeError(
      'reconstructionMesh: the samples are too sparse to separate inside from outside'
    );
  }
  const o = orientSurface(pts, tris);
  const c = compactMesh(pts, o.triangles);
  return buildMesh(c.points, 2, c.cells, 3);
}
