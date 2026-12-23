/**
 * Region constructors matching Mathematica `Rectangle`, `Parallelogram`,
 * `Parallelepiped`, `Prism`, `Pyramid`, `Octahedron`, `ParametricRegion` and
 * `RegionProduct`, and SciPy `scipy.spatial.Rectangle`.
 *
 * @packageDocumentation
 */

import { createPolyhedronRegion } from '../meshes-polyhedra.js';
import { cuboid, type CuboidRegion } from '../region-primitives.js';
import type { GeometricRegionSpec, SolidPolyhedronRegionObject } from '../region-types.js';
import {
  assertRegionFiniteScalar,
  toPoint,
  toPoints,
  vecDist,
  vecDot,
  vecNorm,
} from '../region-types.js';
import { unitGaussRule, vecAxpy, vecSub } from './cell-numerics.js';
import { loopNormal } from './convex-cells.js';
import {
  chartJacobian,
  chartNearest,
  chartShape,
  derivedRegion,
  gramDensity,
  mapPl,
  productModel,
  regionFromPl,
  type DerivedRegionObject,
} from './derived-region.js';
import { embeddedFromSimplices } from './piecewise-linear.js';
import {
  attachRegionModel,
  boxPl,
  plModel,
  smoothModel,
  toRegionModel,
  type RegionInput,
} from './region-model.js';
import type { RegionChart } from './smooth-shapes.js';

/** Axis-aligned box with the distance methods of `scipy.spatial.Rectangle`. */
export interface RectangleRegion extends CuboidRegion {
  /** Smallest coordinates. */
  readonly mins: number[];
  /** Largest coordinates. */
  readonly maxes: number[];
  /** Total volume (area in 2-D). */
  volume(): number;
  /** Splits the box at `value` along `axis` into the lower and the upper box. */
  split(axis: number, value: number): [RectangleRegion, RectangleRegion];
  /** Smallest Minkowski `p`-distance from a point to the box. */
  minDistancePoint(x: readonly number[], p?: number): number;
  /** Largest Minkowski `p`-distance from a point to the box. */
  maxDistancePoint(x: readonly number[], p?: number): number;
  /** Smallest Minkowski `p`-distance between two boxes. */
  minDistanceRectangle(other: RectangleRegion, p?: number): number;
  /** Largest Minkowski `p`-distance between two boxes. */
  maxDistanceRectangle(other: RectangleRegion, p?: number): number;
}

/** Minkowski norm for `1 <= p <= Infinity`. */
function minkowskiNorm(fn: string, v: readonly number[], p: number): number {
  if (typeof p !== 'number') throw new TypeError(`${fn}: p must be a number`);
  if (!(p >= 1)) throw new RangeError(`${fn}: p must be >= 1, got ${p}`);
  const m = v.reduce((s, x) => Math.max(s, Math.abs(x)), 0);
  if (p === Infinity || m === 0) return m;
  if (p === 2) return Math.hypot(...v);
  return m * v.reduce((s, x) => s + (Math.abs(x) / m) ** p, 0) ** (1 / p);
}

/**
 * Axis-aligned rectangle (or box in any dimension) between two opposite corners, matching
 * Mathematica `Rectangle[pMin, pMax]` and `scipy.spatial.Rectangle(maxes, mins)`. The
 * corners may be given in either order.
 *
 * @param corner - One corner (default `[0, 0]`)
 * @param opposite - Opposite corner (default: the unit square or cube above `corner`)
 */
export function rectangle(
  corner: readonly number[] = [0, 0],
  opposite?: readonly number[]
): RectangleRegion {
  const a = toPoint('rectangle', corner);
  const b = opposite === undefined ? a.map((x) => x + 1) : toPoint('rectangle', opposite, a.length);
  const mins = a.map((x, i) => Math.min(x, b[i]));
  const maxes = a.map((x, i) => Math.max(x, b[i]));
  const d = mins.length;
  const point = (fn: string, x: readonly number[]): number[] => toPoint(`rectangle.${fn}`, x, d);
  return {
    ...cuboid(mins, maxes),
    mins,
    maxes,
    volume: () => maxes.reduce((s, x, i) => s * (x - mins[i]), 1),
    split(axis, value) {
      if (!Number.isInteger(axis) || axis < 0 || axis >= d) {
        throw new RangeError(`rectangle.split: axis must be an integer in [0, ${d - 1}]`);
      }
      const v = assertRegionFiniteScalar('rectangle.split', 'value', value);
      const set = (p: readonly number[]): number[] => p.map((x, i) => (i === axis ? v : x));
      return [rectangle(mins, set(maxes)), rectangle(set(mins), maxes)];
    },
    minDistancePoint(x, p = 2) {
      const q = point('minDistancePoint', x);
      return minkowskiNorm(
        'rectangle.minDistancePoint',
        q.map((v, i) => Math.max(0, mins[i] - v, v - maxes[i])),
        p
      );
    },
    maxDistancePoint(x, p = 2) {
      const q = point('maxDistancePoint', x);
      return minkowskiNorm(
        'rectangle.maxDistancePoint',
        q.map((v, i) => Math.max(maxes[i] - v, v - mins[i])),
        p
      );
    },
    minDistanceRectangle(other, p = 2) {
      const o = [
        point('minDistanceRectangle', other.mins),
        point('minDistanceRectangle', other.maxes),
      ];
      return minkowskiNorm(
        'rectangle.minDistanceRectangle',
        mins.map((lo, i) => Math.max(0, lo - o[1][i], o[0][i] - maxes[i])),
        p
      );
    },
    maxDistanceRectangle(other, p = 2) {
      const o = [
        point('maxDistanceRectangle', other.mins),
        point('maxDistanceRectangle', other.maxes),
      ];
      return minkowskiNorm(
        'rectangle.maxDistanceRectangle',
        mins.map((lo, i) => Math.max(maxes[i] - o[0][i], o[1][i] - lo)),
        p
      );
    },
  };
}

/**
 * Parallelepiped `{ origin + sum t_i v_i : 0 <= t_i <= 1 }`, matching Mathematica
 * `Parallelepiped[p, {v1, ..., vk}]`.
 *
 * @param origin - Corner point in `R^d`
 * @param vectors - `k <= d` linearly independent edge vectors
 * @returns A polyhedron (3 vectors in 3-D), polygon (2 vectors in 2-D) or derived region
 */
export function parallelepiped(
  origin: readonly number[],
  vectors: readonly (readonly number[])[]
): GeometricRegionSpec {
  return edgeSpan('parallelepiped', origin, vectors);
}

function edgeSpan(
  fn: string,
  origin: readonly number[],
  vectors: readonly (readonly number[])[]
): GeometricRegionSpec {
  const o = toPoint(fn, origin);
  const v = toPoints(fn, vectors, o.length);
  const k = v.length;
  if (k < 1 || k > o.length) {
    throw new RangeError(`${fn}: expected between 1 and ${o.length} edge vectors, got ${k}`);
  }
  const map = (t: readonly number[]): number[] =>
    t.reduce<number[]>((q, x, i) => vecAxpy(q, x, v[i]), o);
  const jac = o.map((_, i) => v.map((e) => e[i]));
  const size = v.reduce((s, e) => s * vecNorm(e), 1);
  if (!(gramDensity(jac) > 1e-14 * size))
    throw new RangeError(`${fn}: the edge vectors are linearly dependent`);
  const unit = boxPl(new Array<number>(k).fill(0), new Array<number>(k).fill(1));
  if (k === o.length && k >= 2) {
    const det = k === 2 ? v[0][0] * v[1][1] - v[0][1] * v[1][0] : k === 3 ? tripleProduct(v) : 1;
    const pl = mapPl(unit, map, det);
    if (k === 3) {
      const c = Array.from({ length: 8 }, (_, i) => map([i & 1, (i >> 1) & 1, (i >> 2) & 1]));
      const reg = createPolyhedronRegion(
        c,
        [
          [0, 2, 3, 1],
          [4, 5, 7, 6],
          [0, 1, 5, 4],
          [2, 6, 7, 3],
          [0, 4, 6, 2],
          [1, 3, 7, 5],
        ].map((f) => (det < 0 ? f.reverse() : f))
      );
      attachRegionModel(reg, plModel('polyhedron', pl, true));
      return reg;
    }
    if (k === 2) return regionFromPl(pl);
    const m = plModel('derived', pl, true);
    const inv = (p: readonly number[]): boolean => {
      const t = chartNearest([boxChart(k, map, 1)], p);
      return vecDist(t, p) <= 1e-9 * Math.max(1, size ** (1 / k));
    };
    return derivedRegion('Parallelepiped', { ...m, contains: inv });
  }
  const cells = (unit.solid ? [] : unit.simplices).map((s) => s.map(map));
  const simp = unit.solid ? kuhnCube(k).map((s) => s.map(map)) : cells;
  return derivedRegion(
    'Parallelepiped',
    plModel('derived', embeddedFromSimplices(simp, k, o.length), true)
  );
}

function tripleProduct(v: readonly (readonly number[])[]): number {
  return vecDot(v[0], [
    v[1][1] * v[2][2] - v[1][2] * v[2][1],
    v[1][2] * v[2][0] - v[1][0] * v[2][2],
    v[1][0] * v[2][1] - v[1][1] * v[2][0],
  ]);
}

/** Kuhn simplices of the unit `k`-cube. */
function kuhnCube(k: number): number[][][] {
  const walk = (p: number[]): number[][][] => {
    const free = p.map((x, i) => (x === 0 ? i : -1)).filter((i) => i >= 0);
    if (free.length === 0) return [[p]];
    return free.flatMap((i) => walk(p.map((x, j) => (j === i ? 1 : x))).map((s) => [p, ...s]));
  };
  return walk(new Array<number>(k).fill(0));
}

function boxChart(
  k: number,
  map: (u: readonly number[]) => number[],
  density: number
): RegionChart {
  return {
    domain: Array.from({ length: k }, (): [number, number] => [0, 1]),
    map,
    density: () => density,
  };
}

/**
 * Parallelogram with corner `origin` and edge vectors `v1`, `v2`, matching Mathematica
 * `Parallelogram[p, {v1, v2}]` (default: the sheared unit parallelogram
 * `p = {0, 0}`, `v1 = {1, 0}`, `v2 = {1, 1}`).
 *
 * @param origin - Corner point (2-D, or higher for a flat parallelogram in space)
 * @param vectors - The two edge vectors
 */
export function parallelogram(
  origin: readonly number[] = [0, 0],
  vectors: readonly (readonly number[])[] = [
    [1, 0],
    [1, 1],
  ]
): GeometricRegionSpec {
  if (!Array.isArray(vectors)) throw new TypeError('parallelogram: expected two edge vectors');
  if (vectors.length !== 2) {
    throw new RangeError(`parallelogram: expected exactly 2 edge vectors, got ${vectors.length}`);
  }
  return edgeSpan('parallelogram', origin, vectors);
}

function requirePlanar(fn: string, v: readonly number[][], faces: readonly number[][]): void {
  const size = Math.max(...v.map((p) => vecDist(p, v[0])));
  for (const f of faces) {
    const l = f.map((i) => v[i]);
    const n = loopNormal(l);
    const len = vecNorm(n);
    if (len <= 1e-14 * size * size)
      throw new RangeError(`${fn}: face [${f.join(', ')}] is degenerate`);
    if (l.some((p) => Math.abs(vecDot(n, vecSub(p, l[0]))) > 1e-9 * size * len)) {
      throw new RangeError(`${fn}: face [${f.join(', ')}] is not planar`);
    }
  }
}

function polyhedronFrom(fn: string, v: number[][], faces: number[][]): SolidPolyhedronRegionObject {
  requirePlanar(fn, v, faces);
  const reg = createPolyhedronRegion(v, faces);
  if (!(reg.measure() > 0)) throw new RangeError(`${fn}: the points are coplanar`);
  return reg;
}

/**
 * Filled prism between two polygonal bases, matching Mathematica
 * `Prism[{p1, ..., p6}]` (triangle `p1 p2 p3` joined to `p4 p5 p6`). Bases with more than
 * three corners are accepted too.
 *
 * @param points - The corners of the first base followed by the matching corners of the second
 * @returns Polyhedron region
 * @throws RangeError when a face is not planar
 */
export function prism(points: readonly (readonly number[])[]): SolidPolyhedronRegionObject {
  const v = toPoints('prism', points, 3);
  const n = v.length / 2;
  if (!Number.isInteger(n) || n < 3) {
    throw new RangeError(`prism: expected an even number of points >= 6, got ${v.length}`);
  }
  const ring = Array.from({ length: n }, (_, i) => i);
  return polyhedronFrom('prism', v, [
    ring.slice().reverse(),
    ring.map((i) => n + i),
    ...ring.map((i) => [i, (i + 1) % n, n + ((i + 1) % n), n + i]),
  ]);
}

/**
 * Filled pyramid over a polygonal base, matching Mathematica `Pyramid[{p1, ..., p5}]`
 * (base `p1 p2 p3 p4`, apex `p5`). Bases with three or more than four corners are accepted
 * too.
 *
 * @param points - The base corners in order, then the apex
 * @returns Polyhedron region
 * @throws RangeError when the base is not planar
 */
export function pyramid(points: readonly (readonly number[])[]): SolidPolyhedronRegionObject {
  const v = toPoints('pyramid', points, 3);
  const n = v.length - 1;
  if (n < 3) throw new RangeError(`pyramid: expected at least 4 points, got ${v.length}`);
  const ring = Array.from({ length: n }, (_, i) => i);
  return polyhedronFrom('pyramid', v, [
    ring.slice().reverse(),
    ...ring.map((i) => [i, (i + 1) % n, n]),
  ]);
}

/** Options of {@link octahedron}. */
export interface OctahedronOptions {
  /** Centre (default the origin). */
  center?: readonly [number, number, number];
  /** Angles `[theta, phi]`: rotation by `phi` about the y axis, then by `theta` about the z axis. */
  angles?: readonly [number, number];
}

/**
 * Regular octahedron, matching Mathematica `Octahedron[l]` (default: unit edge length,
 * centred at the origin, vertices on the coordinate axes).
 *
 * @param edgeLength - Edge length `> 0`
 * @param opts - Centre and orientation
 */
export function octahedron(
  edgeLength = 1,
  opts: OctahedronOptions = {}
): SolidPolyhedronRegionObject {
  const l = assertRegionFiniteScalar('octahedron', 'edgeLength', edgeLength);
  if (!(l > 0)) throw new RangeError(`octahedron: edgeLength must be > 0, got ${l}`);
  const c = toPoint('octahedron', opts.center ?? [0, 0, 0], 3);
  const [theta, phi] = toPoint('octahedron', opts.angles ?? [0, 0], 2);
  const r = l / Math.SQRT2;
  const v = [
    [r, 0, 0],
    [0, r, 0],
    [-r, 0, 0],
    [0, -r, 0],
    [0, 0, r],
    [0, 0, -r],
  ].map(([x, y, z]) => {
    const x1 = Math.cos(phi) * x + Math.sin(phi) * z;
    const z1 = -Math.sin(phi) * x + Math.cos(phi) * z;
    return [
      c[0] + Math.cos(theta) * x1 - Math.sin(theta) * y,
      c[1] + Math.sin(theta) * x1 + Math.cos(theta) * y,
      c[2] + z1,
    ];
  });
  return createPolyhedronRegion(
    v,
    [0, 1, 2, 3].flatMap((i) => [
      [i, (i + 1) % 4, 4],
      [(i + 1) % 4, i, 5],
    ])
  );
}

/** Region object of {@link parametricRegion}. */
export interface ParametricRegionObject extends DerivedRegionObject {
  /** Parametrization of the region. */
  readonly map: (u: readonly number[]) => number[];
  /** Parameter box. */
  readonly domain: [number, number][];
}

/**
 * Image of a parameter box, matching Mathematica
 * `ParametricRegion[{f1, ..., fd}, {{u, a, b}, ...}]`.
 *
 * Lengths, areas and volumes integrate `sqrt(det(J^T J))` with Gauss-Legendre rules and an
 * eighth-order numerical Jacobian, doubled until the value settles to `1e-11`; a point that
 * the map reaches twice counts twice. Membership means that the nearest image point is within
 * `1e-9` of the region size.
 *
 * @param map - Map from parameters to coordinates, or one function per coordinate
 * @param domain - Bounds `[lo, hi]` of each parameter (at most three, finite)
 */
export function parametricRegion(
  map:
    ((u: readonly number[]) => readonly number[]) | readonly ((u: readonly number[]) => number)[],
  domain: readonly (readonly [number, number])[]
): ParametricRegionObject {
  const fn = 'parametricRegion';
  const f =
    typeof map === 'function'
      ? (u: readonly number[]): number[] => Array.from(map(u))
      : (u: readonly number[]): number[] => map.map((g) => g(u));
  if (
    typeof map !== 'function' &&
    !(Array.isArray(map) && map.length > 0 && map.every((g) => typeof g === 'function'))
  ) {
    throw new TypeError(`${fn}: expected a function or a non-empty list of functions`);
  }
  const dom = toPoints(fn, domain, 2).map(([a, b]): [number, number] => {
    if (!(a < b))
      throw new RangeError(`${fn}: parameter bounds must satisfy lo < hi, got [${a}, ${b}]`);
    return [a, b];
  });
  const k = dom.length;
  if (k < 1 || k > 3) throw new RangeError(`${fn}: expected 1 to 3 parameters, got ${k}`);
  const emb = toPoint(fn, f(dom.map(([a, b]) => 0.5 * (a + b)))).length;
  if (k > emb) throw new RangeError(`${fn}: ${k} parameters cannot describe a region in ${emb}-D`);
  const chart: RegionChart = {
    domain: dom,
    map: f,
    density: (u) => gramDensity(chartJacobian(f, dom, u)),
    turns: dom.map(() => 1),
  };
  const faces: RegionChart[] = [];
  if (k === emb) {
    for (let i = 0; i < k; i++) {
      for (const end of [0, 1]) {
        const rest = dom.filter((_, j) => j !== i);
        const g = (u: readonly number[]): number[] =>
          f([...u.slice(0, i), dom[i][end], ...u.slice(i)]);
        if (faceIsInterior(f, dom, i, end)) continue;
        faces.push({
          domain: rest,
          map: g,
          density: (u) => (rest.length === 0 ? 1 : gramDensity(chartJacobian(g, rest, u))),
          turns: rest.map(() => 1),
        });
      }
    }
  }
  const near = (p: readonly number[]): number[] => chartNearest([chart], p);
  const box = f(dom.map(([a]) => a));
  const size = Math.max(vecDist(box, f(dom.map(([, b]) => b))), ...box.map(Math.abs), 1e-300);
  const contains = (p: readonly number[]): boolean => {
    const q = near(p);
    return vecDist(p, q) <= 1e-9 * Math.max(size, vecNorm(q));
  };
  const shape = chartShape([chart], faces, k === emb ? contains : null);
  const model = smoothModel('derived', emb, k, shape, false, contains, (powers) =>
    settledIntegral(chart, (x) => powers.reduce((s, e, i) => s * x[i] ** e, 1))
  );
  const reg = { ...derivedRegion('ParametricRegion', model), map: f, domain: dom };
  attachRegionModel(reg, model);
  return reg;
}

/** Whether the image of a parameter face lies inside the region (seams and poles). */
function faceIsInterior(
  f: (u: readonly number[]) => number[],
  dom: readonly (readonly [number, number])[],
  axis: number,
  end: number
): boolean {
  const [a, b] = dom[axis];
  const chart: RegionChart = {
    domain: dom.map(([x, y]): [number, number] => [x, y]),
    map: f,
    density: () => 1,
  };
  const probes = [0.31, 0.57, 0.83];
  return probes.every((t) => {
    const u = dom.map(([x, y], i) => (i === axis ? (end === 0 ? a : b) : x + t * (y - x)));
    const h = 1e-3 * (b - a) * (end === 0 ? 1 : -1);
    const p = f(u);
    const q = f(u.map((x, i) => (i === axis ? x + h : x)));
    const step = vecSub(q, p);
    const len = vecNorm(step);
    if (len === 0) return true;
    // Mirror the interior step through the face: still inside means an interior face.
    const m = vecAxpy(p, -1, step);
    return vecDist(chartNearest([chart], m), m) <= 1e-3 * len;
  });
}

/** Tensor Gauss-Legendre integral over a chart with panel doubling. */
function settledIntegral(chart: RegionChart, f: (x: readonly number[]) => number): number {
  const k = chart.domain.length;
  const nodes = k === 1 ? 24 : k === 2 ? 16 : 10;
  const rule = unitGaussRule(nodes);
  const pass = (panels: number): number => {
    let sum = 0;
    const u = new Array<number>(k);
    const rec = (i: number, w: number): void => {
      if (i === k) {
        sum += w * chart.density(u) * f(chart.map(u));
        return;
      }
      const [a, b] = chart.domain[i];
      const h = (b - a) / panels;
      for (let q = 0; q < panels; q++) {
        for (let j = 0; j < nodes; j++) {
          u[i] = a + h * (q + rule.nodes[j]);
          rec(i + 1, w * h * rule.weights[j]);
        }
      }
    };
    rec(0, 1);
    return sum;
  };
  let prev = pass(1);
  const limit = k === 1 ? 256 : k === 2 ? 16 : 4;
  for (let p = 2; p <= limit; p *= 2) {
    const cur = pass(p);
    if (Math.abs(cur - prev) <= 1e-11 * Math.abs(cur)) return cur;
    prev = cur;
  }
  return prev;
}

/**
 * Cartesian product of regions, matching Mathematica `RegionProduct[r1, r2, ...]`. The
 * measure, moments, nearest points and bounds follow exactly from the factors.
 *
 * @param regions - One or more regions
 * @returns Polygon, polyhedron or mesh when the factors are piecewise linear and the product
 *   has at most three coordinates; otherwise a derived region
 */
export function regionProduct(...regions: RegionInput[]): GeometricRegionSpec {
  if (regions.length < 1) throw new RangeError('regionProduct: expected at least one region');
  const models = regions.map((r) => toRegionModel('regionProduct', r));
  const m = models.slice(1).reduce((a, b) => productModel(a, b), models[0]);
  if (m.pl !== null && m.emb <= 3) return regionFromPl(m.pl);
  const total = models.some((x) => x.dim === -Infinity)
    ? 0
    : models.reduce((s, x) => s * momentOrInfinity(x), 1);
  return derivedRegion('RegionProduct', m, () => total);
}

function momentOrInfinity(m: ReturnType<typeof toRegionModel>): number {
  return m.bounded ? derivedRegion('factor', m).measure() : Infinity;
}
