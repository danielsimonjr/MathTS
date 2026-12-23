/**
 * Shortest path lengths inside regions, matching Mathematica `ShortestCurveDistance`.
 *
 * @packageDocumentation
 */

import { toPoint, vecDist, vecDot, vecNorm } from '../region-types.js';
import { nearestOnSegment, vecSub } from '../region-queries/cell-numerics.js';
import { chainEdges, type PiecewiseLinear } from '../region-queries/piecewise-linear.js';
import {
  indexSimplices,
  modelNearest,
  modelPl,
  modelScale,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from '../region-queries/region-model.js';
import { insertSurfacePoint, MinQueue, polyhedralGeodesic } from './surface-geodesics.js';

/** Dijkstra search from node 0 to node 1 with lazily computed edges. */
function lazyDijkstra(n: number, weight: (i: number, j: number) => number): number {
  const dist = new Array<number>(n).fill(Infinity);
  const done = new Array<boolean>(n).fill(false);
  const queue = new MinQueue<number>();
  dist[0] = 0;
  queue.push(0, 0);
  for (let e = queue.pop(); e !== undefined; e = queue.pop()) {
    const i = e.item;
    if (i === 1) return dist[1];
    if (done[i]) continue;
    done[i] = true;
    for (let j = 0; j < n; j++) {
      if (done[j]) continue;
      const d = dist[i] + weight(i, j);
      if (d < dist[j]) {
        dist[j] = d;
        queue.push(d, j);
      }
    }
  }
  return dist[1];
}

/** Shortest path in a polygon with holes: a path bends only at reflex corners. */
function planarDistance(
  m: RegionModel,
  pl: PiecewiseLinear,
  p: readonly number[],
  q: readonly number[]
): number {
  const rings = chainEdges(pl.simplices);
  const edges = rings.flatMap((r) => r.map((a, i) => [a, r[(i + 1) % r.length]]));
  const turn = (a: readonly number[], b: readonly number[], c: readonly number[]): number =>
    (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const reflex = rings.flatMap((r) =>
    r.filter((b, i) => turn(r[(i + r.length - 1) % r.length], b, r[(i + 1) % r.length]) < 0)
  );
  const nodes = [p, q, ...reflex];
  const scale = modelScale(m);
  const tol = 1e-11 * scale;
  // Exact polygon data for the visibility test, also for inscribed curved regions.
  const visible = (a: readonly number[], b: readonly number[]): boolean => {
    const l = vecDist(a, b);
    if (l <= tol) return true;
    const cuts = [0, 1];
    for (const [c, d] of edges) {
      const [s, t] = [turn(a, b, c) / l, turn(a, b, d) / l];
      if ((s > tol && t > tol) || (s < -tol && t < -tol)) continue;
      const e = vecDist(c, d);
      const [u, v] = [turn(c, d, a) / e, turn(c, d, b) / e];
      if ((u > tol && v > tol) || (u < -tol && v < -tol)) continue;
      if (Math.abs(s) > tol && Math.abs(t) > tol && Math.abs(u) > tol && Math.abs(v) > tol)
        return false;
      for (const x of [c, d]) {
        const w = vecDot(vecSub(x, a), vecSub(b, a)) / (l * l);
        if (w > 0 && w < 1) cuts.push(w);
      }
      if (u !== v) {
        const w = u / (u - v);
        if (w > 0 && w < 1) cuts.push(w);
      }
    }
    cuts.sort((x, y) => x - y);
    return cuts.slice(1).every((t, i) => {
      if ((t - cuts[i]) * l <= 2 * tol) return true;
      const s = 0.5 * (t + cuts[i]);
      const x = a.map((v, k) => v + s * (b[k] - v));
      return m.pl === null ? insideRings(edges, x, tol) : m.contains(x);
    });
  };
  return lazyDijkstra(nodes.length, (i, j) =>
    visible(nodes[i], nodes[j]) ? vecDist(nodes[i], nodes[j]) : Infinity
  );
}

function insideRings(edges: readonly number[][][], p: readonly number[], tol: number): boolean {
  let odd = false;
  for (const [a, b] of edges) {
    if (vecDist(nearestOnSegment(p, a, b), p) <= tol) return true;
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    )
      odd = !odd;
  }
  return odd;
}

/** Shortest path along a network of segments. */
function networkDistance(
  pl: PiecewiseLinear,
  p: readonly number[],
  q: readonly number[],
  tol: number
): number {
  const { points, cells } = indexSimplices(pl.simplices);
  const nodes = [p, q, ...points];
  const links = new Map<string, number>();
  const link = (i: number, j: number): void => {
    const d = vecDist(nodes[i], nodes[j]);
    for (const k of [`${i},${j}`, `${j},${i}`]) links.set(k, Math.min(d, links.get(k) ?? Infinity));
  };
  for (const [a, b] of cells) {
    const [x, y] = [points[a], points[b]];
    link(a + 2, b + 2);
    const on = [0, 1].filter((k) => vecDist(nearestOnSegment(nodes[k], x, y), nodes[k]) <= tol);
    for (const k of on) {
      link(k, a + 2);
      link(k, b + 2);
    }
    if (on.length === 2) link(0, 1);
  }
  return lazyDijkstra(nodes.length, (i, j) => links.get(`${i},${j}`) ?? Infinity);
}

/** Straight line, or two tangents joined by an arc around the inner ball of a full shell. */
function shellDistance(
  c: readonly number[],
  inner: number,
  p: readonly number[],
  q: readonly number[]
): number {
  const [u, v] = [vecSub(p, c), vecSub(q, c)];
  const [a, b] = [Math.max(inner, vecNorm(u)), Math.max(inner, vecNorm(v))];
  // Half-angle form: accurate for nearly equal and nearly opposite directions.
  const [x, y] = [u.map((t) => t / vecNorm(u)), v.map((t) => t / vecNorm(v))];
  const angle = 2 * Math.atan2(vecDist(x, y), vecNorm(x.map((t, i) => t + y[i])));
  const free = Math.acos(Math.min(1, inner / a)) + Math.acos(Math.min(1, inner / b));
  if (angle <= free) return vecDist(p, q);
  return (
    Math.sqrt((a - inner) * (a + inner)) +
    Math.sqrt((b - inner) * (b + inner)) +
    inner * (angle - free)
  );
}

/** Centre and inner radius of a full annulus or spherical shell. */
function fullShell(m: RegionModel): { center: number[]; inner: number } | null {
  if (m.kind !== 'annulus' && m.kind !== 'sphericalShell') return null;
  const field = (k: string): number[] | null => {
    const v: unknown = m.source === null ? null : Reflect.get(m.source, k);
    return Array.isArray(v) ? v.map(Number) : null;
  };
  const [center, radii, angles] = [field('center'), field('radii'), field('angles')];
  if (center === null || radii === null) return null;
  if (angles !== null && angles[1] - angles[0] < 2 * Math.PI - 1e-12) return null;
  return { center, inner: radii[0] };
}

/**
 * Length of the shortest curve between two points that stays inside a region, matching
 * Mathematica `ShortestCurveDistance[reg, p, q]`.
 *
 * - convex regions: the Euclidean distance
 * - circles and spheres: the great-circle distance; full annuli and shells: closed form
 * - polygons with holes: visibility graph (exact)
 * - curves made of segments: shortest path in the network (exact)
 * - triangulated surfaces, including polyhedron boundaries: exact polyhedral geodesics
 * - other curved planar regions and surfaces: the inscribed polygon or triangle mesh, with a
 *   relative error of about `1e-3` or less in the plane and `1e-2` on surfaces
 *
 * Non-convex solids in 3-D other than shells are not supported and throw, because the
 * problem is NP-hard for polyhedra.
 *
 * @param region - Region
 * @param p - Start point in the region (within `1e-9` of its size)
 * @param q - End point in the region
 * @returns The distance, or `Infinity` when no curve joins the points
 */
export function shortestCurveDistance(
  region: RegionInput,
  p: readonly number[],
  q: readonly number[]
): number {
  const fn = 'shortestCurveDistance';
  const m = toRegionModel(fn, region);
  const [a, b] = [toPoint(fn, p, m.emb), toPoint(fn, q, m.emb)];
  if (m.dim === -Infinity) throw new RangeError(`${fn}: the region is empty`);
  const tol = 1e-9 * (m.bounded ? modelScale(m) : Math.max(1, vecNorm(a), vecNorm(b)));
  for (const x of [a, b]) {
    if (vecDist(modelNearest(m, x), x) > tol)
      throw new RangeError(`${fn}: the point [${x.join(', ')}] is not in the region`);
  }
  if (vecDist(a, b) === 0) return 0;
  if (m.convex) return vecDist(a, b);
  if (m.round !== null) {
    if (m.emb === 1) return Infinity;
    return shellDistance(m.round.center, m.round.radius, a, b);
  }
  const shell = fullShell(m);
  if (shell !== null && m.emb > 1) return shellDistance(shell.center, shell.inner, a, b);
  if (!m.bounded) throw new RangeError(`${fn}: unbounded non-convex regions are not supported`);
  if (m.dim === 0) return Infinity;
  if (m.dim === 3) throw new RangeError(`${fn}: non-convex solids in 3-D are not supported`);
  const pl = modelPl(m);
  if (m.dim === 1) return networkDistance(pl, a, b, m.pl === null ? 1e-2 * modelScale(m) : tol);
  if (m.emb === 2) return planarDistance(m, pl, a, b);
  const { points, cells } = indexSimplices(pl.simplices);
  const near = m.pl === null ? 1e-6 * modelScale(m) : tol;
  const s = insertSurfacePoint(points, cells, a, near);
  const t = insertSurfacePoint(points, cells, b, near);
  return polyhedralGeodesic(points, cells, s, t);
}
