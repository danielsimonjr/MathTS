/**
 * Morphology of regions, matching Mathematica `RegionDilation`, `RegionErosion`,
 * `ShellRegion` and `RegionBoundary`.
 *
 * Results are exact (piecewise linear, or bounded by segments and circular arcs) for
 *
 * - balls, spheres and shells with a radius
 * - polygons, planar meshes, segments and points with a radius
 * - convex polyhedra with a radius
 * - piecewise-linear pairs of regions in 1-D to 3-D
 *
 * Other combinations keep exact membership and distances where the distance to the region
 * is exact, and take their measure from a grid mesh with relative error about `1e-3` in 2-D and `1e-2` in
 * 3-D; each
 * function states when a curved structuring element is replaced by an inscribed polygon.
 *
 * @packageDocumentation
 */

import { emptyRegion, affineSpace } from '../region-primitives.js';
import {
  assertRegionFiniteScalar,
  cross3,
  orthonormalBasis,
  vecDist,
  vecDot,
  vecNorm,
  type GeometricRegionSpec,
} from '../region-types.js';
import { sphericalShell, type SpatialRegionObject } from '../p4-shapes-winding.js';
import { vecAxpy, vecSub } from '../region-queries/cell-numerics.js';
import {
  boxCell,
  cellPoints,
  cellSimplices,
  intersectCell,
  type CellHalfSpace,
  type ConvexCell,
} from '../region-queries/convex-cells.js';
import {
  affineImage,
  boundaryContent,
  derivedRegion,
  regionFromModel,
  regionFromPl,
  roundRegion,
  simplexChart,
} from '../region-queries/derived-region.js';
import {
  mergedHullFaces,
  convexHalfSpaces,
  embeddedFromSimplices,
  hullSolid,
  plFromCells,
  plPoints,
  pointsScale,
  type PiecewiseLinear,
} from '../region-queries/piecewise-linear.js';
import {
  booleanPl,
  boundarySimplices,
  genericModel,
  modelBoundaryNearest,
  modelFarthest,
  modelMoment,
  modelNearest,
  modelPl,
  modelScale,
  modelSupport,
  plModel,
  smoothModel,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from '../region-queries/region-model.js';
import type { RegionChart } from '../region-queries/smooth-shapes.js';
import { arcRegionModel, offsetPieces, type ArcPiece } from './arc-regions.js';

function boundedInput(fn: string, region: RegionInput): RegionModel {
  const m = toRegionModel(fn, region);
  if (!m.bounded) throw new RangeError(`${fn}: expected a bounded region`);
  return m;
}

/** Convex hull of points of any affine rank, for at most three dimensions. */
function hullPl(points: readonly number[][]): PiecewiseLinear {
  const emb = points[0].length;
  const o = points[0];
  const scale = pointsScale(points.map((p) => vecSub(p, o)));
  // Farthest-first basis so that near-duplicates cannot decide the rank.
  const sorted = points.map((p) => vecSub(p, o)).sort((a, b) => vecNorm(b) - vecNorm(a));
  const basis = orthonormalBasis(
    sorted.filter((v) => vecNorm(v) > 1e-11 * scale),
    1e-10
  );
  if (basis.length === emb && emb >= 2) return hullSolid(points);
  if (basis.length === 0) return embeddedFromSimplices([[o.slice()]], 0, emb);
  const flat = points.map((p) => basis.map((b) => vecDot(b, vecSub(p, o))));
  const lift = (q: readonly number[]): number[] =>
    basis.reduce<number[]>((s, b, i) => vecAxpy(s, q[i], b), o.slice());
  if (basis.length === 1) {
    const t = flat.map((q) => q[0]);
    return embeddedFromSimplices([[lift([Math.min(...t)]), lift([Math.max(...t)])]], 1, emb);
  }
  const cell = hullSolid(flat);
  return embeddedFromSimplices(
    cell
      .tiles()
      .flatMap(cellSimplices)
      .map((s) => s.map(lift)),
    basis.length,
    emb
  );
}

/** Exact Minkowski sum of piecewise-linear regions, tile by tile. */
function minkowskiPl(a: PiecewiseLinear, b: PiecewiseLinear): PiecewiseLinear {
  const parts = (pl: PiecewiseLinear, convex: boolean): number[][][] =>
    convex ? [plPoints(pl)] : pl.tiles().map(cellPoints);
  const pa = parts(a, plModel('', a).convex);
  const pb = parts(b, plModel('', b).convex);
  const sums = pa.flatMap((p) =>
    pb.map((q) => hullPl(p.flatMap((x) => q.map((y) => x.map((v, i) => v + y[i])))))
  );
  return mergePl(sums);
}

function mergePl(sums: PiecewiseLinear[]): PiecewiseLinear {
  const dim = Math.max(...sums.map((s) => s.dim));
  const top = sums.filter((s) => s.dim === dim);
  if (top.length < sums.length) {
    const m = top.map((s) => plModel('', s));
    if (sums.some((s) => s.dim < dim && !plPoints(s).every((p) => m.some((q) => q.contains(p))))) {
      throw new RangeError('regionDilation: the result mixes parts of different dimension');
    }
  }
  // Pairwise merging keeps the intermediate results small.
  let list = top;
  while (list.length > 1) {
    const next: PiecewiseLinear[] = [];
    for (let i = 0; i < list.length; i += 2) {
      next.push(i + 1 < list.length ? booleanPl(list[i], list[i + 1], 'Union') : list[i]);
    }
    list = next;
  }
  return list[0];
}

const reflect = (pl: PiecewiseLinear): PiecewiseLinear => {
  const cells = pl.tiles().map((c): ConvexCell => ({
    dim: c.dim,
    faces: c.faces.map((f) => f.map((p) => p.map((x) => -x))),
  }));
  return plFromCells(cells.map(fixCell), pl.emb);
};

/** Restores the outward face orientation after a point reflection. */
function fixCell(c: ConvexCell): ConvexCell {
  return c.dim === 3 ? { dim: 3, faces: c.faces.map((f) => f.slice().reverse()) } : c;
}

/** Orders the unit normals around a hull vertex counterclockwise seen from outside. */
function aroundVertex(ns: readonly number[][]): number[][] {
  const mid = ns.reduce((s, n) => vecAxpy(s, 1, n), [0, 0, 0]);
  const l = vecNorm(mid);
  const w = mid.map((x) => x / l);
  const e = orthonormalBasis([w, [1, 0, 0], [0, 1, 0], [0, 0, 1]], 1e-9)[1];
  const f = cross3(w, e);
  const angle = (n: readonly number[]): number => Math.atan2(vecDot(n, f), vecDot(n, e));
  return ns.slice().sort((a, b) => angle(a) - angle(b));
}

/** Charts of a convex polyhedron grown by `r`, split into faces, edges and corners. */
function grownPolyhedronCharts(
  pl: PiecewiseLinear,
  r: number
): { inner: RegionChart[]; border: RegionChart[] } {
  const raw = plPoints(pl);
  const scale = pointsScale(raw);
  const pts: number[][] = [];
  for (const p of raw) if (!pts.some((q) => vecDist(p, q) <= 1e-11 * scale)) pts.push(p);
  const faces = mergedHullFaces(pts);
  const normal = faces.map((f) => {
    const n = cross3(vecSub(pts[f[1]], pts[f[0]]), vecSub(pts[f[2]], pts[f[0]]));
    const l = vecNorm(n);
    return n.map((x) => x / l);
  });
  const inner = pl.tiles().flatMap(cellSimplices).map(simplexChart);
  const border: RegionChart[] = [];
  const at = (p: readonly number[], n: readonly number[], h: number): number[] => vecAxpy(p, h, n);
  faces.forEach((f, k) => {
    for (let i = 1; i + 1 < f.length; i++) {
      const base = simplexChart([f[0], f[i], f[i + 1]].map((j) => pts[j]));
      border.push({ ...base, map: (u) => at(base.map(u), normal[k], r), turns: [0, 0] });
      inner.push({
        domain: [...base.domain, [0, r]],
        map: (u) => at(base.map(u), normal[k], u[2]),
        density: base.density,
      });
    }
  });
  const byEdge = new Map<string, number[]>();
  const byVertex = new Map<number, number[]>();
  faces.forEach((f, k) =>
    f.forEach((v, i) => {
      const w = f[(i + 1) % f.length];
      const key = v < w ? `${v},${w}` : `${w},${v}`;
      byEdge.set(key, [...(byEdge.get(key) ?? []), k]);
      byVertex.set(v, [...(byVertex.get(v) ?? []), k]);
    })
  );
  for (const [key, [k, l]] of byEdge) {
    const [a, b] = key.split(',').map((i) => pts[Number(i)]);
    const len = vecDist(a, b);
    const n = normal[k];
    const angle = Math.atan2(vecNorm(cross3(n, normal[l])), vecDot(n, normal[l]));
    const e = vecSub(
      normal[l],
      n.map((x) => x * vecDot(n, normal[l]))
    );
    const el = vecNorm(e);
    const dir = (t: number): number[] =>
      n.map((x, i) => x * Math.cos(t) + (e[i] / el) * Math.sin(t));
    const on = (s: number, t: number, h: number): number[] =>
      at(
        a.map((x, i) => x + s * (b[i] - x)),
        dir(t),
        h
      );
    border.push({
      domain: [
        [0, 1],
        [0, angle],
      ],
      map: ([s, t]) => on(s, t, r),
      density: () => len * r,
      turns: [0, angle / (2 * Math.PI)],
    });
    inner.push({
      domain: [
        [0, 1],
        [0, angle],
        [0, r],
      ],
      map: ([s, t, h]) => on(s, t, h),
      density: ([, , h]) => len * h,
    });
  }
  for (const [v, ks] of byVertex) {
    const ns = aroundVertex(ks.map((k) => normal[k]));
    for (let i = 1; i + 1 < ns.length; i++) {
      const tri = [ns[0], ns[i], ns[i + 1]];
      const det = Math.abs(vecDot(tri[0], cross3(tri[1], tri[2])));
      // Gnomonic chart of a spherical triangle; its solid angle density is det / |w|^3.
      const ray = (u: readonly number[]): number[] =>
        tri[0].map((x, c) => x * (1 - u[0]) + u[0] * (tri[1][c] * (1 - u[1]) + tri[2][c] * u[1]));
      const omega = (u: readonly number[]): number => (det * u[0]) / vecNorm(ray(u)) ** 3;
      const put = (u: readonly number[], h: number): number[] => {
        const w = ray(u);
        return at(pts[v], w, h / vecNorm(w));
      };
      border.push({
        domain: [
          [0, 1],
          [0, 1],
        ],
        map: (u) => put(u, r),
        density: (u) => r * r * omega(u),
        turns: [0.1, 0.1],
      });
      inner.push({
        domain: [
          [0, 1],
          [0, 1],
          [0, r],
        ],
        map: (u) => put(u, u[2]),
        density: (u) => u[2] * u[2] * omega(u),
      });
    }
  }
  return { inner, border };
}

/** `{ p : dist(p, m) <= r }` for `r > 0`. */
function grow(m: RegionModel, r: number): RegionModel {
  const d = m.emb;
  if (m.round !== null) {
    const { center, radius, surface } = m.round;
    if (!surface || r >= radius)
      return toRegionModel('regionDilation', roundRegion(center, radius + r, false));
    return toRegionModel('regionDilation', sphericalShell(center, [radius - r, radius + r]));
  }
  if (d === 1) {
    const cells = modelPl(m)
      .tiles()
      .map((c) => {
        const x = cellPoints(c).map((p) => p[0]);
        return embeddedFromSimplices([[[Math.min(...x) - r], [Math.max(...x) + r]]], 1, 1);
      });
    return plModel('derived', mergePl(cells));
  }
  const contains = (p: readonly number[]): boolean =>
    p.every(Number.isFinite) &&
    vecDist(p, modelNearest(m, p)) <= r * (1 + 1e-14) + 1e-13 * modelScale(m);
  if (m.pl !== null && d === 2) {
    const edges = m.pl.simplices;
    const out = (p: readonly number[]): boolean => !m.contains(p);
    if (m.pl.dim === 2 && !m.pl.solid)
      throw new RangeError('regionDilation: unsupported planar data');
    return arcRegionModel(offsetPieces(edges, r, out, false), contains, m.convex);
  }
  const push = (p: readonly number[]): number[] => {
    const q = modelNearest(m, p);
    const l = vecDist(p, q);
    return vecAxpy(q, r / l, vecSub(p, q));
  };
  if (m.convex && m.dim === d) {
    const steiner =
      d === 2
        ? (): number => modelMoment(m, [0, 0]) + r * boundaryContent(m) + Math.PI * r * r
        : null;
    const charts =
      m.pl !== null && d === 3 ? grownPolyhedronCharts(m.pl, r) : { inner: [], border: [] };
    const generic = genericModel('derived', d, d, contains, () => widen(m, r));
    const shape = {
      nearest: (p: readonly number[]): number[] => (contains(p) ? p.slice() : push(p)),
      boundaryNearest: (p: readonly number[]): number[] => {
        if (!m.contains(p)) return push(p);
        const b = modelBoundaryNearest(m, p);
        const l = vecDist(p, b);
        if (l > 0) return vecAxpy(b, r / l, vecSub(b, p));
        return modelBoundaryNearest(generic, p);
      },
      farthest: (p: readonly number[]): number[] => {
        const q = modelFarthest(m, p);
        return vecAxpy(q, r / vecDist(p, q), vecSub(q, p));
      },
      support: (v: readonly number[]): number[] => vecAxpy(modelSupport(m, v), r / vecNorm(v), v),
      charts: charts.inner,
      boundaryCharts: charts.border,
    };
    const model = smoothModel('derived', d, d, shape, true, contains);
    if (charts.inner.length === 0) {
      model.approx = generic.approx;
      model.moment = (k) =>
        steiner !== null && k.every((x) => x === 0) ? steiner() : modelMoment(generic, k);
    }
    return model;
  }
  return genericModel(
    'derived',
    d,
    d,
    contains,
    () => widen(m, r),
    (p) => vecDist(p, modelNearest(m, p)) - r
  );
}

function widen(m: RegionModel, r: number): { min: number[]; max: number[] } {
  const b = m.box();
  return { min: b.min.map((x) => x - r), max: b.max.map((x) => x + r) };
}

/** Box around both models that is larger than their sum. */
function wideBox(a: RegionModel, b: RegionModel): { min: number[]; max: number[] } {
  const s = 2 * (modelScale(a) + modelScale(b));
  const x = a.box();
  return { min: x.min.map((v) => v - s), max: x.max.map((v) => v + s) };
}

function boxModel(min: readonly number[], max: readonly number[]): PiecewiseLinear {
  return plFromCells([boxCell(min, max)], min.length);
}

/**
 * Morphological dilation, matching Mathematica `RegionDilation[reg, r]` and
 * `RegionDilation[reg1, reg2]`: all points within `r` of the region, or the Minkowski sum
 * `{ p + q : p in reg1, q in reg2 }`.
 *
 * A pair with a curved region other than a ball uses the polygon or polyhedron inscribed in
 * it (256 edges per turn in 2-D, 48 in 3-D).
 *
 * @param region - Bounded region
 * @param by - Radius `>= 0`, or a bounded region
 */
export function regionDilation(region: RegionInput, by: number | RegionInput): GeometricRegionSpec {
  const fn = 'regionDilation';
  const m = boundedInput(fn, region);
  if (typeof by === 'number') {
    const r = assertRegionFiniteScalar(fn, 'radius', by);
    if (r < 0) throw new RangeError(`${fn}: radius must be >= 0, got ${r}`);
    if (m.dim === -Infinity) return emptyRegion(m.emb);
    return regionFromModel('RegionDilation', r === 0 ? m : grow(m, r));
  }
  const s = boundedInput(fn, by);
  if (s.emb !== m.emb)
    throw new RangeError(`${fn}: the regions have different embedding dimensions`);
  if (m.dim === -Infinity || s.dim === -Infinity) return emptyRegion(m.emb);
  for (const [a, b] of [
    [m, s],
    [s, m],
  ]) {
    if (b.round !== null && !b.round.surface) {
      return regionFromModel('RegionDilation', shift(grow(a, b.round.radius), b.round.center));
    }
  }
  if (m.emb > 3) throw new RangeError(`${fn}: region pairs need an embedding dimension <= 3`);
  return regionFromPl(minkowskiPl(modelPl(m), modelPl(s)));
}

function shift(m: RegionModel, t: readonly number[]): RegionModel {
  if (t.every((x) => x === 0)) return m;
  return affineImage(
    m,
    t.map((_, i) => t.map((_u, j) => (i === j ? 1 : 0))),
    t
  );
}

/** `{ p in m : dist(p, boundary) >= r }`; null when no interior is left. */
function shrink(m: RegionModel, r: number): RegionModel | null {
  const d = m.emb;
  if (m.dim < d) return null;
  if (m.round !== null) {
    const rest = m.round.radius - r;
    if (m.round.surface || !(rest > 0)) return null;
    return toRegionModel('regionErosion', roundRegion(m.round.center, rest, false));
  }
  if (m.pl !== null && d === 1) {
    const cells = m.pl.tiles().map((c) => cellPoints(c).map((p) => p[0]));
    const kept = cells
      .map((x) => [Math.min(...x) + r, Math.max(...x) - r])
      .filter(([a, b]) => a < b)
      .map(([a, b]) => [[a], [b]]);
    return kept.length === 0 ? null : plModel('derived', embeddedFromSimplices(kept, 1, 1));
  }
  if (m.pl !== null && m.convex && d <= 3) return shiftWalls(m, (h) => h.offset - r);
  const tol = 1e-13 * modelScale(m);
  const contains = (p: readonly number[]): boolean =>
    m.contains(p) && vecDist(p, modelBoundaryNearest(m, p)) >= r * (1 - 1e-14) - tol;
  if (m.pl !== null && d === 2) {
    const pieces = offsetPieces(m.pl.simplices, r, (p) => m.contains(p), true);
    return pieces.length === 0 ? null : arcRegionModel(pieces, contains, false);
  }
  const g = genericModel(
    'derived',
    d,
    d,
    contains,
    () => {
      const b = m.box();
      return { min: b.min.map((x) => x + r), max: b.max.map((x) => x - r) };
    },
    (p) => r + (m.contains(p) ? -1 : 1) * vecDist(p, modelBoundaryNearest(m, p))
  );
  const b = g.box();
  if (b.min.some((x, i) => x >= b.max[i]) || modelPl(g).simplices.length === 0) return null;
  g.convex = m.convex;
  return g;
}

/** Convex polytope with every wall moved to the given offset. */
function shiftWalls(m: RegionModel, offset: (h: CellHalfSpace) => number): RegionModel | null {
  const pl = m.pl as PiecewiseLinear;
  const b = m.box();
  const hs = convexHalfSpaces(pl).map((h) => ({ normal: h.normal, offset: offset(h) }));
  const s = 2 * modelScale(m) + Math.max(...hs.map((h) => Math.abs(h.offset)));
  const cell = intersectCell(
    boxCell(
      b.min.map((x) => x - s),
      b.max.map((x) => x + s)
    ),
    hs,
    1e-12 * modelScale(m)
  );
  if (cell === null) return null;
  return plModel('derived', plFromCells([cell], pl.emb), true);
}

/**
 * Morphological erosion, matching Mathematica `RegionErosion[reg, r]` and
 * `RegionErosion[reg1, reg2]`: the points whose ball of radius `r` stays inside the region,
 * or `{ p : p + q in reg1 for every q in reg2 }`. An erosion without interior points gives
 * the empty region.
 *
 * A pair with a curved region other than two balls uses the polygon or polyhedron inscribed
 * in it (256 edges per turn in 2-D, 48 in 3-D).
 *
 * @param region - Bounded region
 * @param by - Radius `>= 0`, or a bounded non-empty region
 */
export function regionErosion(region: RegionInput, by: number | RegionInput): GeometricRegionSpec {
  const fn = 'regionErosion';
  const m = boundedInput(fn, region);
  const give = (x: RegionModel | null): GeometricRegionSpec =>
    x === null ? emptyRegion(m.emb) : regionFromModel('RegionErosion', x);
  if (typeof by === 'number') {
    const r = assertRegionFiniteScalar(fn, 'radius', by);
    if (r < 0) throw new RangeError(`${fn}: radius must be >= 0, got ${r}`);
    if (m.dim === -Infinity) return emptyRegion(m.emb);
    return give(r === 0 ? m : shrink(m, r));
  }
  const s = boundedInput(fn, by);
  if (s.emb !== m.emb)
    throw new RangeError(`${fn}: the regions have different embedding dimensions`);
  if (s.dim === -Infinity) throw new RangeError(`${fn}: the structuring region is empty`);
  if (m.dim === -Infinity) return emptyRegion(m.emb);
  if (s.round !== null && !s.round.surface) {
    const inner = shrink(m, s.round.radius);
    return give(
      inner === null
        ? null
        : shift(
            inner,
            s.round.center.map((x) => -x)
          )
    );
  }
  if (m.emb > 3) throw new RangeError(`${fn}: region pairs need an embedding dimension <= 3`);
  if (m.dim < m.emb) {
    if (s.dim > 0) return emptyRegion(m.emb);
    return give(
      shift(
        m,
        modelSupport(
          s,
          m.box().min.map((_, i) => (i === 0 ? 1 : 0))
        ).map((x) => -x)
      )
    );
  }
  const a = modelPl(m);
  const flat = m.pl === null ? plModel('derived', a) : m;
  if (flat.convex && m.emb >= 2) {
    return give(shiftWalls(flat, (h) => h.offset - vecDot(h.normal, modelSupport(s, h.normal))));
  }
  // Complement of the dilated complement, inside a box that the result cannot reach.
  const box = wideBox(m, s);
  const outside = booleanPl(boxModel(box.min, box.max), a, 'Difference');
  const grown = minkowskiPl(outside, reflect(modelPl(s)));
  const t = 0.75 * modelScale(m);
  const b = m.box();
  const window = boxModel(
    b.min.map((x) => x - t),
    b.max.map((x) => x + t)
  );
  return regionFromPl(booleanPl(window, grown, 'Difference'));
}

/**
 * Hollow shell along the boundary of a solid region, matching Mathematica
 * `ShellRegion[reg, t]`: the points of the region within `t` of its boundary.
 *
 * @param region - Bounded full-dimensional region
 * @param thickness - Wall thickness `> 0`; a thickness beyond the inradius returns the region
 */
export function shellRegion(
  region: RegionInput,
  thickness: number
): GeometricRegionSpec | SpatialRegionObject {
  const fn = 'shellRegion';
  const m = boundedInput(fn, region);
  const t = assertRegionFiniteScalar(fn, 'thickness', thickness);
  if (!(t > 0)) throw new RangeError(`${fn}: thickness must be > 0, got ${t}`);
  if (m.dim !== m.emb) throw new RangeError(`${fn}: expected a full-dimensional region`);
  if (m.round !== null) {
    const { center, radius } = m.round;
    return t >= radius
      ? roundRegion(center, radius, false)
      : sphericalShell(center, [radius - t, radius]);
  }
  const contains = (p: readonly number[]): boolean =>
    m.contains(p) &&
    vecDist(p, modelBoundaryNearest(m, p)) <= t * (1 + 1e-14) + 1e-13 * modelScale(m);
  if (m.pl !== null && m.emb <= 3 && (m.convex || m.emb === 1)) {
    const inner = shrink(m, t);
    if (inner?.pl == null || inner.dim < m.emb) return regionFromPl(m.pl);
    return regionFromPl(booleanPl(m.pl, inner.pl, 'Difference'));
  }
  if (m.pl !== null && m.emb === 2) {
    const walls = m.pl.simplices.map(([a, b]): ArcPiece => ({ kind: 'segment', a, b }));
    const hole = offsetPieces(m.pl.simplices, t, (p) => m.contains(p), true).map((p): ArcPiece =>
      p.kind === 'arc' ? { ...p, t0: p.t1, t1: p.t0 } : { kind: 'segment', a: p.b, b: p.a }
    );
    if (hole.length === 0) return regionFromPl(m.pl);
    return derivedRegion('ShellRegion', arcRegionModel([...walls, ...hole], contains, false));
  }
  const model = genericModel(
    'derived',
    m.emb,
    m.emb,
    contains,
    () => m.box(),
    (p) => {
      const l = vecDist(p, modelBoundaryNearest(m, p));
      return m.contains(p) ? Math.max(-l, l - t) : l;
    }
  );
  return derivedRegion('ShellRegion', model);
}

/**
 * Boundary of a region, matching Mathematica `RegionBoundary`. The boundary is taken inside
 * the region's own dimension: a disk gives a circle, a segment its two end points, and a
 * closed curve or surface the empty region.
 *
 * Boundaries of implicit regions and of Boolean combinations of curved regions come from a
 * grid mesh.
 *
 * @param region - Region
 */
export function regionBoundary(region: RegionInput): GeometricRegionSpec {
  const fn = 'regionBoundary';
  const m = toRegionModel(fn, region);
  const d = m.emb;
  if (m.dim === -Infinity) return emptyRegion(d);
  if (m.round !== null) {
    if (m.round.surface) return emptyRegion(d);
    if (d > 1) return roundRegion(m.round.center, m.round.radius, true);
    const { center, radius } = m.round;
    return regionFromPl(
      embeddedFromSimplices([[[center[0] - radius]], [[center[0] + radius]]], 0, 1)
    );
  }
  if (!m.bounded) {
    const f = m.flat?.frame;
    if (f !== undefined && f.rays.length <= 1) {
      return f.rays.length === 0 ? emptyRegion(d) : affineSpace(f.origin, f.basis);
    }
    throw new RangeError(`${fn}: the boundary of an unbounded '${m.kind}' region is not supported`);
  }
  if (m.smooth !== null && m.smooth.boundaryNearest === undefined) return emptyRegion(d);
  if (m.smooth !== null && m.dim === d && m.smooth.boundaryCharts.length > 0) {
    const near = (p: readonly number[]): number[] => modelBoundaryNearest(m, p);
    const tol = 1e-9 * modelScale(m);
    const shape = {
      nearest: near,
      farthest: (p: readonly number[]): number[] => modelFarthest(m, p),
      support: (v: readonly number[]): number[] => modelSupport(m, v),
      charts: m.smooth.boundaryCharts,
      boundaryCharts: [],
      ...(m.smooth.curvatures ? { curvatures: m.smooth.curvatures } : {}),
    };
    return derivedRegion(
      'RegionBoundary',
      smoothModel('derived', d, d - 1, shape, false, (p) => vecDist(p, near(p)) <= tol)
    );
  }
  const pl = modelPl(m);
  const facets = boundarySimplices(pl);
  if (facets.length === 0) return emptyRegion(d);
  return regionFromPl(embeddedFromSimplices(facets, pl.dim - 1, d));
}
