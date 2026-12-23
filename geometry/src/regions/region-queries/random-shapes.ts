/**
 * Seeded random polygons and polyhedra, matching Mathematica `RandomPolygon` and
 * `RandomPolyhedron`.
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { createPolyhedronRegion } from '../meshes-polyhedra.js';
import { makePolygonRegion } from '../triangles-spheres-predicates.js';
import {
  assertIntRange,
  cross3,
  vecDot,
  type PlanarPolygonRegionObject,
  type SolidPolyhedronRegionObject,
} from '../region-types.js';
import { hullPolyhedron } from './polygon-polyhedron.js';
import { hullSolid } from './piecewise-linear.js';
import { indexSimplices } from './region-model.js';

/** Options of {@link randomPolygon}. */
export interface RandomPolygonOptions {
  /** `'simple'` (default), `'convex'` or `'starShaped'`. */
  kind?: 'simple' | 'convex' | 'starShaped';
  /** Seed or generator (default `0`). */
  seed?: number | string | SeededRng;
}

/** Options of {@link randomPolyhedron}. */
export interface RandomPolyhedronOptions {
  /** `'convex'` (default) or `'starShaped'`. */
  kind?: 'convex' | 'starShaped';
  /** Seed or generator (default `0`). */
  seed?: number | string | SeededRng;
}

function rngOf(seed: number | string | SeededRng | undefined): SeededRng {
  return typeof seed === 'object' && seed !== null ? seed : createSeededRng(seed ?? 0);
}

/**
 * Random simple polygon with `n` vertices in the unit square, matching Mathematica
 * `RandomPolygon[n]` and `RandomPolygon[{"Convex", n}]`, `RandomPolygon[{"StarShaped", n}]`.
 *
 * - `'simple'`: uniform points joined in random order, then crossing edges are exchanged
 *   (2-opt) until none cross; every simple polygon on the points can occur
 * - `'convex'`: Valtr's algorithm, uniform over convex polygons of uniform points
 * - `'starShaped'`: uniform points sorted by angle around their mean
 *
 * The same seed gives the same polygon.
 *
 * @param n - Number of vertices (3 to 1000)
 * @param opts - Kind and seed
 */
export function randomPolygon(
  n: number,
  opts: RandomPolygonOptions = {}
): PlanarPolygonRegionObject {
  const fn = 'randomPolygon';
  const count = assertIntRange(fn, 'n', n, 3, 1000);
  const rng = rngOf(opts.seed);
  const kind = opts.kind ?? 'simple';
  if (kind === 'convex') return ccw(valtr(count, rng));
  const pts = Array.from({ length: count }, () => [rng.next(), rng.next()]);
  if (kind === 'starShaped') {
    const c = [0, 1].map((i) => pts.reduce((s, p) => s + p[i], 0) / count);
    const turn = (p: number[]): number => Math.atan2(p[1] - c[1], p[0] - c[0]);
    return ccw(pts.sort((a, b) => turn(a) - turn(b)));
  }
  if (kind !== 'simple') throw new RangeError(`${fn}: unknown kind '${String(kind)}'`);
  return ccw(untangle(pts));
}

function ccw(r: number[][]): PlanarPolygonRegionObject {
  const area = r.reduce((s, p, i) => {
    const q = r[(i + 1) % r.length];
    return s + p[0] * q[1] - p[1] * q[0];
  }, 0);
  return makePolygonRegion(area < 0 ? r.reverse() : r);
}

function valtr(n: number, rng: SeededRng): number[][] {
  const steps = (): number[] => {
    const v = Array.from({ length: n }, () => rng.next()).sort((a, b) => a - b);
    let [up, down] = [v[0], v[0]];
    const out: number[] = [];
    for (let i = 1; i < n - 1; i++) {
      if (rng.next() < 0.5) {
        out.push(v[i] - up);
        up = v[i];
      } else {
        out.push(down - v[i]);
        down = v[i];
      }
    }
    out.push(v[n - 1] - up, down - v[n - 1]);
    return out;
  };
  const dx = steps();
  const dy = steps();
  for (let i = n - 1; i > 0; i--) {
    const j = rng.nextInt(i + 1);
    [dy[i], dy[j]] = [dy[j], dy[i]];
  }
  const edges = dx
    .map((x, i) => [x, dy[i]])
    .sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
  let p = [0, 0];
  const pts = edges.map((e) => (p = [p[0] + e[0], p[1] + e[1]]));
  const lo = [0, 1].map((i) => Math.min(...pts.map((q) => q[i])));
  const hi = [0, 1].map((i) => Math.max(...pts.map((q) => q[i])));
  const off = lo.map((l, i) => rng.next() * (1 - (hi[i] - l)) - l);
  return pts.map((q) => [q[0] + off[0], q[1] + off[1]]);
}

function turnSign(a: readonly number[], b: readonly number[], c: readonly number[]): number {
  return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
}

/** Reverses chains between crossing edges; every exchange shortens the closed path. */
function untangle(r: number[][]): number[][] {
  const n = r.length;
  let crossed = true;
  while (crossed) {
    crossed = false;
    for (let i = 0; i < n - 1; i++) {
      for (let j = i + 2; j < n; j++) {
        if (i === 0 && j === n - 1) continue;
        const [a, b, c, d] = [r[i], r[i + 1], r[j], r[(j + 1) % n]];
        if (
          turnSign(a, b, c) * turnSign(a, b, d) <= 0 &&
          turnSign(c, d, a) * turnSign(c, d, b) <= 0
        ) {
          for (let p = i + 1, q = j; p < q; p++, q--) [r[p], r[q]] = [r[q], r[p]];
          crossed = true;
        }
      }
    }
  }
  return r;
}

/**
 * Random polyhedron with `n` vertices, matching Mathematica `RandomPolyhedron[n]`.
 *
 * - `'convex'`: hull of `n` uniform points of the unit sphere, so that each is a vertex
 * - `'starShaped'`: the same surface with every vertex moved to a random radius in
 *   `[0.4, 1]`; the origin sees every face
 *
 * The same seed gives the same polyhedron. Directions are drawn again until the origin is
 * inside, so small `n` are conditioned on that event.
 *
 * @param n - Number of vertices (4 to 2000)
 * @param opts - Kind and seed
 */
export function randomPolyhedron(
  n: number,
  opts: RandomPolyhedronOptions = {}
): SolidPolyhedronRegionObject {
  const fn = 'randomPolyhedron';
  const count = assertIntRange(fn, 'n', n, 4, 2000);
  const kind = opts.kind ?? 'convex';
  if (kind !== 'convex' && kind !== 'starShaped') {
    throw new RangeError(`${fn}: unknown kind '${String(kind)}'`);
  }
  const rng = rngOf(opts.seed);
  for (;;) {
    const pts = Array.from({ length: count }, () => {
      const v = [rng.normal(), rng.normal(), rng.normal()];
      const l = Math.hypot(...v);
      return v.map((x) => x / l);
    });
    const hull = hullSolid(pts);
    const inside = hull.simplices.every(([a, b, c]) => vecDot(a, cross3(b, c)) > 1e-6);
    if (!inside) continue;
    if (kind === 'convex') return hullPolyhedron(pts, 1);
    const { points, cells } = indexSimplices(hull.simplices);
    const moved = points.map((p) => {
      const r = 0.4 + 0.6 * rng.next();
      return p.map((x) => r * x);
    });
    return createPolyhedronRegion(moved, cells);
  }
}
