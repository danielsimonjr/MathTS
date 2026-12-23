/**
 * Curvature of region boundaries, curves and surfaces, matching Mathematica
 * `RegionGaussianCurvature`, `RegionMeanCurvature`, `RegionMaxCurvature` and
 * `RegionMinCurvature`.
 *
 * Principal curvatures are positive where the region is locally convex: a sphere of radius
 * `r` has all of them equal to `1 / r`. A surface that bounds nothing takes its sign from the
 * normal `dx/du x dx/dv` of its parametrization (or the left side of a planar curve).
 *
 * @packageDocumentation
 */

import {
  cross3,
  solveRegionLinearSystem,
  toPoint,
  vecDist,
  vecDot,
  vecNorm,
} from '../region-types.js';
import { maximizeOnBox, vecSub } from './cell-numerics.js';
import { chartJacobian } from './derived-region.js';
import {
  indexSimplices,
  modelBoundaryNearest,
  modelScale,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';
import { nearestSimplexQuery, orientSurface } from './piecewise-linear.js';
import { levelSetCurvatures, type RegionChart } from './smooth-shapes.js';

/** Principal curvatures of a chart of a hypersurface at the parameter `u`. */
function chartCurvatures(c: RegionChart, u: readonly number[]): number[] {
  const k = u.length;
  const jac = chartJacobian(c.map, c.domain, u);
  const du = u.map((_, j) => jac.map((r) => r[j]));
  const n = k === 1 ? [du[0][1], -du[0][0]] : cross3(du[0], du[1]);
  const len = vecNorm(n);
  if (!(len > 0))
    throw new RangeError('region curvature: the parametrization is singular at the point');
  // Second derivatives by a wider eighth-order stencil of the same map.
  const w = [8 / 5, -1 / 5, 8 / 315, -1 / 560];
  const h = u.map((x, j) => {
    const [a, b] = c.domain[j];
    return Math.max(Math.min(0.02 * (b - a), Math.min(x - a, b - x) / 4.5), 1e-3 * (b - a));
  });
  const at = (d: readonly number[]): number[] => c.map(u.map((x, i) => x + d[i]));
  const o = at(u.map(() => 0));
  const second = (dir: readonly number[]): number[] => {
    const s = o.map((x) => (-205 / 72) * x);
    for (let m = 1; m <= 4; m++) {
      const [p, q] = [at(dir.map((x) => m * x)), at(dir.map((x) => -m * x))];
      for (let i = 0; i < s.length; i++) s[i] += w[m - 1] * (p[i] + q[i]);
    }
    return s;
  };
  const along = (i: number): number[] => h.map((x, j) => (i === j ? x : 0));
  const normal = (v: readonly number[]): number => -vecDot(v, n) / len;
  if (k === 1) return [normal(second(along(0))) / (h[0] * h[0]) / vecDot(du[0], du[0])];
  const [suu, svv, mix] = [second(along(0)), second(along(1)), second(h)];
  const l = normal(suu) / h[0] ** 2;
  const m = normal(mix.map((x, i) => x - suu[i] - svv[i])) / (2 * h[0] * h[1]);
  const q = normal(svv) / h[1] ** 2;
  const [e, f, g] = [vecDot(du[0], du[0]), vecDot(du[0], du[1]), vecDot(du[1], du[1])];
  const det = e * g - f * f;
  const mean = (e * q - 2 * f * m + g * l) / (2 * det);
  const gauss = (l * q - m * m) / det;
  const root = Math.sqrt(Math.max(0, mean * mean - gauss));
  return [mean - root, mean + root];
}

/** Discrete curvatures at a mesh point: vertex values interpolated linearly. */
function meshCurvatures(m: RegionModel, p: readonly number[]): number[] {
  const pl = m.pl;
  if (pl === null) return [];
  const { points, cells } = indexSimplices(pl.simplices);
  const k = cells[0].length - 1;
  const surface = k === 2 ? orientSurface(points, cells) : null;
  const tris = surface?.triangles ?? cells;
  const hit = nearestSimplexQuery(tris.map((c) => c.map((i) => points[i])))(p);
  const cell = tris[hit.index];
  const weights = barycentric(
    cell.map((i) => points[i]),
    hit.point
  );
  const values = cell.map((v) => (k === 1 ? turning(points, tris, v) : cotangent(points, tris, v)));
  return values[0].map((_, i) => values.reduce((s, x, j) => s + weights[j] * x[i], 0));
}

function barycentric(v: readonly number[][], p: readonly number[]): number[] {
  const e = v.slice(1).map((q) => vecSub(q, v[0]));
  const r = vecSub(p, v[0]);
  const s = solveRegionLinearSystem(
    e.map((a) => e.map((b) => vecDot(a, b))),
    e.map((a) => vecDot(a, r)),
    0
  );
  if (s === null) return v.map((_, i) => (i === 0 ? 1 : 0));
  return [1 - s.reduce((a, b) => a + b, 0), ...s];
}

/** Turning angle per length at a vertex of a planar polyline directed with the region on the left. */
function turning(points: readonly number[][], edges: readonly number[][], v: number): number[] {
  const from = edges.find((e) => e[1] === v);
  const to = edges.find((e) => e[0] === v);
  if (from === undefined || to === undefined || edges.filter((e) => e.includes(v)).length !== 2) {
    throw new RangeError('region curvature: undefined at an end or branch point of a curve');
  }
  const a = vecSub(points[v], points[from[0]]);
  const b = vecSub(points[to[1]], points[v]);
  const angle = Math.atan2(a[0] * b[1] - a[1] * b[0], vecDot(a, b));
  return [(2 * angle) / (vecNorm(a) + vecNorm(b))];
}

/** Angle defect and cotangent mean curvature at a surface vertex (Meyer et al.). */
function cotangent(points: readonly number[][], tris: readonly number[][], v: number): number[] {
  let area = 0;
  let angle = 0;
  const lap = [0, 0, 0];
  const n = [0, 0, 0];
  const ends = new Map<number, number>();
  for (const t of tris) {
    const i = t.indexOf(v);
    if (i < 0) continue;
    const [a, b] = [t[(i + 1) % 3], t[(i + 2) % 3]];
    ends.set(a, (ends.get(a) ?? 0) + 1);
    ends.set(b, (ends.get(b) ?? 0) + 1);
    const [o, p, q] = [points[v], points[a], points[b]];
    const [op, oq, pq] = [vecSub(p, o), vecSub(q, o), vecSub(q, p)];
    const c = cross3(op, oq);
    const twice = vecNorm(c);
    angle += Math.atan2(twice, vecDot(op, oq));
    const cotP = -vecDot(op, pq) / twice;
    const cotQ = vecDot(oq, pq) / twice;
    const cotO = vecDot(op, oq) / twice;
    if (cotO < 0) area += twice / 4;
    else if (cotP < 0 || cotQ < 0) area += twice / 8;
    else area += (cotQ * vecDot(op, op) + cotP * vecDot(oq, oq)) / 8;
    for (let k = 0; k < 3; k++) {
      lap[k] += 0.5 * (cotQ * op[k] + cotP * oq[k]);
      n[k] += c[k];
    }
  }
  if ([...ends.values()].some((c) => c !== 2)) {
    throw new RangeError('region curvature: undefined at a border or branch vertex of a surface');
  }
  const gauss = (2 * Math.PI - angle) / area;
  const mean = -vecDot(lap, n) / vecNorm(n) / (2 * area);
  const root = Math.sqrt(Math.max(0, mean * mean - gauss));
  return [mean - root, mean + root];
}

/** Principal curvatures of the boundary or hypersurface at a point of it, ascending. */
function principalCurvatures(fn: string, region: RegionInput, point: readonly number[]): number[] {
  const m = toRegionModel(fn, region);
  const p = toPoint(fn, point, m.emb);
  if (m.dim < m.emb - 1)
    throw new RangeError(`${fn}: expected a region of dimension ${m.emb - 1} or ${m.emb}`);
  if (m.dim === -Infinity || m.emb < 2)
    throw new RangeError(`${fn}: expected a region with a boundary`);
  const scale = modelScale(m);
  const foot = modelBoundaryNearest(m, p);
  if (vecDist(foot, p) > 1e-6 * scale) {
    throw new RangeError(
      `${fn}: the point is ${vecDist(foot, p)} away from the boundary or surface`
    );
  }
  const sorted = (v: number[]): number[] => v.sort((a, b) => a - b);
  if (m.round !== null) return new Array<number>(m.emb - 1).fill(1 / m.round.radius);
  if (m.flat !== null) return new Array<number>(m.emb - 1).fill(0);
  if (m.smooth?.curvatures !== undefined) return sorted(m.smooth.curvatures(foot));
  if (m.pl !== null && m.emb <= 3) {
    const mesh = m.kind === 'mesh' || m.kind === 'boundaryMesh' || m.kind === 'MeshRegion';
    return mesh ? sorted(meshCurvatures(m, foot)) : facetCurvatures(fn, m, foot);
  }
  const charts = m.dim === m.emb ? (m.smooth?.boundaryCharts ?? []) : (m.smooth?.charts ?? []);
  if (charts.length > 0 && m.emb <= 3) {
    let best: { c: RegionChart; u: number[]; d: number } | null = null;
    for (const c of charts) {
      const f = (u: readonly number[]): number => -vecDist(c.map(u), foot);
      const start = maximizeOnBox(f, c.domain, c.domain.length === 1 ? 65 : 17, 3).u;
      const u = polish(c, start, foot);
      const d = -f(u);
      if (best === null || d < best.d) best = { c, u, d };
    }
    if (best !== null) return sorted(chartCurvatures(best.c, best.u));
  }
  if (m.sourceDistance !== null) return sorted(levelCurvatures(m.sourceDistance, foot, scale));
  throw new RangeError(`${fn}: no smooth boundary description for a region of kind '${m.kind}'`);
}

/** Gauss-Newton steps toward the parameter of `p`. */
function polish(c: RegionChart, start: readonly number[], p: readonly number[]): number[] {
  let u = start.slice();
  for (let it = 0; it < 20; it++) {
    const j = chartJacobian(c.map, c.domain, u);
    const r = vecSub(p, c.map(u));
    const col = u.map((_, a) => j.map((row) => row[a]));
    const s = solveRegionLinearSystem(
      col.map((a) => col.map((b) => vecDot(a, b))),
      col.map((a) => vecDot(a, r))
    );
    if (s === null) break;
    const next = u.map((x, i) => Math.max(c.domain[i][0], Math.min(c.domain[i][1], x + s[i])));
    if (!(vecDist(c.map(next), p) < vecNorm(r))) break;
    u = next;
  }
  return u;
}

/** Flat facets have zero curvature; corners and edges have none. */
function facetCurvatures(fn: string, m: RegionModel, p: readonly number[]): number[] {
  const { points, cells } = indexSimplices(m.pl?.simplices ?? []);
  const near = cells.filter(
    (c) => nearestSimplexQuery([c.map((i) => points[i])])(p).distance <= 1e-9 * modelScale(m)
  );
  const direction = (c: readonly number[]): number[] => {
    const [a, b, q] = c.map((i) => points[i]);
    const v = m.emb === 2 ? [b[1] - a[1], a[0] - b[0]] : cross3(vecSub(b, a), vecSub(q, a));
    const l = vecNorm(v);
    return v.map((x) => x / l);
  };
  const n = direction(near[0]);
  if (near.some((c) => vecDist(direction(c), n) > 1e-9)) {
    throw new RangeError(`${fn}: the curvature is undefined at an edge or corner`);
  }
  return new Array<number>(m.emb - 1).fill(0);
}

/** Curvatures of the level set of a signed distance function by central differences. */
function levelCurvatures(
  f: (p: readonly number[]) => number,
  p: readonly number[],
  scale: number
): number[] {
  const h = 2e-3 * scale;
  const w = [8 / 5, -1 / 5, 8 / 315, -1 / 560];
  const g = [4 / 5, -1 / 5, 4 / 105, -1 / 280];
  const move = (d: readonly number[], t: number): number => f(p.map((x, i) => x + t * h * d[i]));
  const axes = p.map((_, i) => p.map((_u, j) => (i === j ? 1 : 0)));
  const second = (d: readonly number[]): number =>
    (w.reduce((s, c, k) => s + c * (move(d, k + 1) + move(d, -k - 1)), 0) - (205 / 72) * f(p)) /
    (h * h);
  const grad = axes.map(
    (d) => g.reduce((s, c, k) => s + c * (move(d, k + 1) - move(d, -k - 1)), 0) / h
  );
  const diag = axes.map(second);
  const hess = axes.map((a, i) =>
    axes.map((b, j) =>
      i === j ? diag[i] : (second(a.map((x, k) => x + b[k])) - diag[i] - diag[j]) / 2
    )
  );
  return levelSetCurvatures(grad, hess);
}

/**
 * Gaussian curvature (product of the principal curvatures) of the boundary of a
 * full-dimensional region, or of a curve or surface, at one of its points. Matches
 * Mathematica `RegionGaussianCurvature`.
 *
 * Closed forms for balls, ellipsoids, tori, cylinders and cones; eighth-order differences
 * (about `1e-8` relative) for parametric regions and regions with a smooth signed distance
 * function; discrete angle defects for meshes, interpolated between vertices. Flat faces give
 * 0, and edges and corners throw.
 *
 * @param region - Region of dimension `d` or `d - 1` in `R^d`
 * @param point - Point of the boundary or surface (within `1e-6` of the size)
 */
export function regionGaussianCurvature(region: RegionInput, point: readonly number[]): number {
  return principalCurvatures('regionGaussianCurvature', region, point).reduce((s, k) => s * k, 1);
}

/**
 * Mean curvature (mean of the principal curvatures) of a boundary, curve or surface,
 * matching Mathematica `RegionMeanCurvature`; positive for a sphere. Methods and arguments
 * as in {@link regionGaussianCurvature}.
 *
 * @param region - Region of dimension `d` or `d - 1` in `R^d`
 * @param point - Point of the boundary or surface
 */
export function regionMeanCurvature(region: RegionInput, point: readonly number[]): number {
  const k = principalCurvatures('regionMeanCurvature', region, point);
  return k.reduce((s, x) => s + x, 0) / k.length;
}

/**
 * Largest principal curvature of a boundary, curve or surface, matching Mathematica
 * `RegionMaxCurvature`. Methods and arguments as in {@link regionGaussianCurvature}.
 *
 * @param region - Region of dimension `d` or `d - 1` in `R^d`
 * @param point - Point of the boundary or surface
 */
export function regionMaxCurvature(region: RegionInput, point: readonly number[]): number {
  const k = principalCurvatures('regionMaxCurvature', region, point);
  return k[k.length - 1];
}

/**
 * Smallest principal curvature of a boundary, curve or surface, matching Mathematica
 * `RegionMinCurvature`. Methods and arguments as in {@link regionGaussianCurvature}.
 *
 * @param region - Region of dimension `d` or `d - 1` in `R^d`
 * @param point - Point of the boundary or surface
 */
export function regionMinCurvature(region: RegionInput, point: readonly number[]): number {
  return principalCurvatures('regionMinCurvature', region, point)[0];
}
