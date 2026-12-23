/**
 * Relations between regions: disjointness, containment, equality and Hausdorff distance,
 * matching Mathematica `RegionDisjoint`, `RegionWithin`, `RegionEqual` and
 * `RegionHausdorffDistance`.
 *
 * Piecewise-linear regions (polygons, polyhedra, meshes, boxes) are compared by exact
 * clipping with a tolerance of `1e-11` of their size, balls by their centre and radius.
 * Other pairs are decided numerically: the extreme distance over one region is found by a
 * multi-start search, and distances below `1e-8` of the size count as zero.
 *
 * @packageDocumentation
 */

import { orthonormalBasis, vecDist, vecDot, vecNorm } from '../region-types.js';
import { nearestOnSimplex, vecSub } from './cell-numerics.js';
import {
  cellHalfSpaces,
  cellPoints,
  cellSimplices,
  boxesMeet,
  intersectCell,
  pointsBox,
  subtractCells,
  type CellHalfSpace,
  type ConvexCell,
} from './convex-cells.js';
import { jointScale } from './derived-region.js';
import { convexHalfSpaces, plPoints, type PiecewiseLinear } from './piecewise-linear.js';
import {
  conicNearest,
  maximizeOverRegion,
  modelBoundaryNearest,
  modelFarthest,
  modelMoment,
  modelNearest,
  modelSupport,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';

/** Distance from a point to a region. */
function gapTo(m: RegionModel): (p: readonly number[]) => number {
  return (p) => vecDist(p, modelNearest(m, p));
}

/** Some point of a non-empty region. */
function anyPoint(m: RegionModel): number[] {
  if (m.pl !== null) return m.pl.simplices[0][0];
  if (m.flat !== null) return m.flat.nearest(new Array<number>(m.emb).fill(0));
  if (m.smooth !== null) return modelNearest(m, new Array<number>(m.emb).fill(0));
  return m.approx().simplices[0][0];
}

/** Half-spaces of `origin + span(basis)` with at most one extra ray. */
function flatHalfSpaces(f: {
  origin: number[];
  basis: number[][];
  rays: number[][];
}): CellHalfSpace[] {
  const d = f.origin.length;
  const axes = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_u, j) => (i === j ? 1 : 0))
  );
  const span = [...f.basis, ...f.rays];
  const full = orthonormalBasis([...span, ...axes], 1e-9);
  const out: CellHalfSpace[] = [];
  for (const n of full.slice(span.length)) {
    const c = vecDot(n, f.origin);
    out.push({ normal: n, offset: c }, { normal: n.map((x) => -x), offset: -c });
  }
  for (const r of f.rays) out.push({ normal: r.map((x) => -x), offset: -vecDot(r, f.origin) });
  return out;
}

function tilesOf(m: RegionModel): ConvexCell[] {
  return m.emb <= 3 && m.pl !== null ? m.pl.tiles() : [];
}

function cellsTouch(a: readonly ConvexCell[], b: readonly ConvexCell[], tol: number): boolean {
  const bs = b.map((c) => ({ hs: cellHalfSpaces(c), box: pointsBox(cellPoints(c)) }));
  return a.some((c) => {
    const box = pointsBox(cellPoints(c));
    return bs.some((q) => boxesMeet(box, q.box, tol) && intersectCell(c, q.hs, tol) !== null);
  });
}

/** Whether two regions have no common point. */
export function modelsDisjoint(a: RegionModel, b: RegionModel): boolean {
  if (a.dim === -Infinity || b.dim === -Infinity) return true;
  const scale = jointScale([a, b]);
  const tol = 1e-11 * scale;
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    if (
      x.round !== null &&
      !x.round.surface &&
      (y.pl !== null || y.round !== null || y.smooth !== null || y.flat !== null)
    ) {
      return gapTo(y)(x.round.center) > x.round.radius + tol;
    }
  }
  if (a.bounded && b.bounded && !boxesMeet(a.box(), b.box(), 1e-9 * scale)) return true;
  if (a.pl !== null && b.pl !== null && a.emb <= 3) return !cellsTouch(tilesOf(a), tilesOf(b), tol);
  if (a.flat?.frame && b.flat?.frame) {
    // Distance from the origin to the Minkowski difference of the two cones.
    const [f, g] = [a.flat.frame, b.flat.frame];
    const o = vecSub(f.origin, g.origin);
    const basis = orthonormalBasis([...f.basis, ...g.basis], 1e-9);
    const rays = [...f.rays, ...g.rays.map((r) => r.map((x) => -x))];
    return (
      vecNorm(
        conicNearest(
          o,
          basis,
          rays,
          o.map(() => 0)
        )
      ) >
      1e-10 * Math.max(1, vecNorm(o))
    );
  }
  for (const [x, y] of [
    [a, b],
    [b, a],
  ]) {
    const f = x.flat?.frame;
    if (f !== undefined && f.rays.length <= 1 && y.pl !== null && y.emb <= 3) {
      const hs = flatHalfSpaces(f);
      return !tilesOf(y).some((c) => intersectCell(c, hs, tol) !== null);
    }
  }
  const [x, y] = a.bounded ? [a, b] : [b, a];
  if (!x.bounded)
    throw new RangeError('regionDisjoint: two unbounded regions of these kinds are not supported');
  if (y.contains(anyPoint(x)) || (y.bounded && x.contains(anyPoint(y)))) return false;
  const g = gapTo(y);
  return -maximizeOverRegion(x, (p) => -g(p), true).value > 1e-8 * scale;
}

/**
 * Whether regions are pairwise disjoint, matching Mathematica
 * `RegionDisjoint[r1, r2, ...]`. Regions are closed, so touching regions are not disjoint.
 *
 * @param regions - Two or more regions of one embedding dimension
 */
export function regionDisjoint(...regions: RegionInput[]): boolean {
  const ms = sameSpace('regionDisjoint', regions, 2);
  return ms.every((a, i) => ms.slice(i + 1).every((b) => modelsDisjoint(a, b)));
}

function sameSpace(fn: string, regions: readonly RegionInput[], min: number): RegionModel[] {
  if (regions.length < min) throw new RangeError(`${fn}: expected at least ${min} regions`);
  const ms = regions.map((r) => toRegionModel(fn, r));
  if (ms.some((m) => m.emb !== ms[0].emb)) {
    throw new RangeError(
      `${fn}: the regions have different embedding dimensions (${ms.map((m) => m.emb).join(', ')})`
    );
  }
  return ms;
}

/** Whether `inner` is a subset of `outer`. */
export function modelWithin(outer: RegionModel, inner: RegionModel): boolean {
  if (inner.dim === -Infinity) return true;
  if (outer.dim < inner.dim) return false;
  const scale = jointScale([outer, inner]);
  const tol = 1e-11 * scale;
  if (!inner.bounded) {
    if (outer.bounded) return false;
    const f = inner.flat?.frame;
    if (f === undefined || outer.flat === null) {
      throw new RangeError('regionWithin: this pair of unbounded regions is not supported');
    }
    // A closed convex cone-like set holds a ray exactly when it holds it far out.
    const far = 1e6 * (1 + vecNorm(f.origin));
    const dirs = [...f.basis, ...f.basis.map((v) => v.map((x) => -x)), ...f.rays];
    const g = gapTo(outer);
    return (
      g(f.origin) <= 1e-10 * (1 + vecNorm(f.origin)) &&
      dirs.every((v) => g(f.origin.map((x, i) => x + far * v[i])) <= 1e-9 * far)
    );
  }
  if (outer.round !== null && !outer.round.surface) {
    return (
      vecDist(modelFarthest(inner, outer.round.center), outer.round.center) <=
      outer.round.radius + tol
    );
  }
  if (
    inner.round !== null &&
    !inner.round.surface &&
    (outer.pl !== null || outer.smooth?.boundaryNearest)
  ) {
    const { center, radius } = inner.round;
    return (
      outer.contains(center) && vecDist(center, modelBoundaryNearest(outer, center)) >= radius - tol
    );
  }
  if (outer.pl?.solid === true && outer.convex && outer.emb <= 3) {
    return convexHalfSpaces(outer.pl).every(
      (h) => vecDot(modelSupport(inner, h.normal), h.normal) <= h.offset + tol
    );
  }
  if (outer.pl !== null && inner.pl !== null) {
    if (outer.emb > 3) return plPoints(inner.pl).every(outer.contains) && outer.convex;
    const least = 1e-10 * scale ** Math.max(0, inner.dim);
    return subtractCells(tilesOf(inner), tilesOf(outer), tol, least).length === 0;
  }
  if (outer.flat !== null && inner.pl !== null) return plPoints(inner.pl).every(outer.contains);
  const g = gapTo(outer);
  return maximizeOverRegion(inner, g, outer.convex).value <= 1e-8 * scale;
}

/**
 * Whether the second region is contained in the first, matching Mathematica
 * `RegionWithin[r1, r2]` ("r2 is within r1").
 *
 * @param outer - Containing region
 * @param inner - Contained region
 */
export function regionWithin(outer: RegionInput, inner: RegionInput): boolean {
  const [a, b] = sameSpace('regionWithin', [outer, inner], 2);
  return modelWithin(a, b);
}

/**
 * Whether regions are equal as point sets, matching Mathematica `RegionEqual`.
 *
 * @param regions - Two or more regions of one embedding dimension
 */
export function regionEqual(...regions: RegionInput[]): boolean {
  const ms = sameSpace('regionEqual', regions, 2);
  return ms.slice(1).every((b) => modelsEqual(ms[0], b));
}

/** Whether two models describe the same point set. */
export function modelsEqual(a: RegionModel, b: RegionModel): boolean {
  if (a.dim !== b.dim || a.bounded !== b.bounded) return false;
  if (a.dim === -Infinity) return true;
  if (a.bounded) {
    const zero = new Array<number>(a.emb).fill(0);
    const [u, v] = [modelMoment(a, zero), modelMoment(b, zero)];
    const loose = [a, b].some((m) => m.pl === null && m.smooth === null) ? 1e-2 : 1e-8;
    if (Math.abs(u - v) > loose * Math.max(u, v)) return false;
  }
  return modelWithin(a, b) && modelWithin(b, a);
}

/** Distance function of a convex cell. */
function cellGap(c: ConvexCell): (p: readonly number[]) => number {
  const hs = cellHalfSpaces(c);
  const shell =
    c.dim === 3 ? c.faces.flatMap((f) => cellSimplices({ dim: 2, faces: [f] })) : cellSimplices(c);
  return (p) => {
    if (hs.every((h) => vecDot(h.normal, p) <= h.offset)) return 0;
    return shell.reduce((s, t) => Math.min(s, vecDist(p, nearestOnSimplex(p, t))), Infinity);
  };
}

/** `sup { d(x, b) : x in a }`. */
function farthestGap(a: RegionModel, b: RegionModel): number {
  const g = gapTo(b);
  if (a.round !== null && b.round !== null) {
    const d = vecDist(a.round.center, b.round.center);
    const [r, s] = [a.round.radius, b.round.radius];
    const hi = d + r;
    const lo = a.round.surface ? Math.abs(d - r) : Math.max(0, d - r);
    return b.round.surface ? Math.max(Math.abs(hi - s), Math.abs(lo - s)) : Math.max(0, hi - s);
  }
  if (a.pl !== null && a.emb <= 3) return cellHausdorff(a.pl, b, g);
  return Math.max(0, maximizeOverRegion(a, g, b.convex).value);
}

/** Branch and bound over simplices of a piecewise-linear region. */
function cellHausdorff(
  pl: PiecewiseLinear,
  b: RegionModel,
  g: (p: readonly number[]) => number
): number {
  const pts = plPoints(pl);
  let best = pts.reduce((s, p) => Math.max(s, g(p)), 0);
  // The distance to a convex set is a convex function, so its maximum is at a vertex.
  if (b.convex) return best;
  const parts = b.pl !== null && b.emb <= 3 ? b.pl.tiles() : [];
  const gaps = parts.length <= 400 ? parts.map(cellGap) : [];
  const scale = Math.max(best, jointScale([b]), ...pts.flat().map(Math.abs));
  const tol = 1e-10 * scale;
  // Upper bounds: Lipschitz, and per convex part the largest vertex distance.
  interface Item {
    s: number[][];
    ub: number;
  }
  const bound = (s: number[][]): number => {
    const c = s[0].map((_, i) => s.reduce((t, p) => t + p[i], 0) / s.length);
    const v = g(c);
    if (v > best) best = v;
    let ub = v + s.reduce((t, p) => Math.max(t, vecDist(p, c)), 0);
    for (const q of gaps) {
      let m = 0;
      for (const p of s) {
        m = Math.max(m, q(p));
        if (m >= ub) break;
      }
      ub = Math.min(ub, m);
    }
    return ub;
  };
  const heap: Item[] = [];
  const push = (x: Item): void => {
    let i = heap.push(x) - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p].ub >= heap[i].ub) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = (): Item => {
    const top = heap[0];
    const last = heap.pop() as Item;
    if (heap.length > 0) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        let m = i;
        if (l < heap.length && heap[l].ub > heap[m].ub) m = l;
        if (l + 1 < heap.length && heap[l + 1].ub > heap[m].ub) m = l + 1;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (const c of pl.tiles()) for (const s of cellSimplices(c)) push({ s, ub: bound(s) });
  for (let it = 0; it < 60000 && heap.length > 0; it++) {
    const { s, ub } = pop();
    if (ub <= best + tol) break;
    let bi = 0;
    let bj = 1;
    let len = -1;
    for (let i = 0; i < s.length; i++) {
      for (let j = i + 1; j < s.length; j++) {
        const l = vecDist(s[i], s[j]);
        if (l > len) {
          len = l;
          bi = i;
          bj = j;
        }
      }
    }
    if (s.length < 2 || len <= tol) continue;
    const mid = s[bi].map((x, i) => 0.5 * (x + s[bj][i]));
    best = Math.max(best, g(mid));
    for (const k of [bi, bj]) {
      const t = s.map((p, i) => (i === k ? mid : p));
      push({ s: t, ub: bound(t) });
    }
  }
  return best;
}

/**
 * Hausdorff distance between two bounded regions, matching Mathematica
 * `RegionHausdorffDistance[r1, r2]`: the largest distance from a point of one region to
 * the other region.
 *
 * Exact for balls and spheres and for piecewise-linear regions against convex ones;
 * piecewise-linear pairs otherwise use branch and bound to `1e-10` of the size (at most
 * 60000 subdivisions, which leaves about `1e-5` in the worst case). Other curved pairs use a
 * multi-start search.
 *
 * @param a - First region
 * @param b - Second region
 */
export function regionHausdorffDistance(a: RegionInput, b: RegionInput): number {
  const fn = 'regionHausdorffDistance';
  const [x, y] = sameSpace(fn, [a, b], 2);
  for (const m of [x, y]) {
    if (m.dim === -Infinity)
      throw new RangeError(`${fn}: the empty region has no Hausdorff distance`);
    if (!m.bounded) throw new RangeError(`${fn}: expected bounded regions`);
  }
  return Math.max(farthestGap(x, y), farthestGap(y, x));
}
