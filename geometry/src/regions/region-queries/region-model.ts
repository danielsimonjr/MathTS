/**
 * Common geometric model of every MathTS region object.
 *
 * `toRegionModel` accepts both region families (the `RegionObject` constructors such as
 * `Disk` or `Polyhedron`, and the `GeometricRegionSpec` constructors such as `annulus` or
 * `cuboid`) and {@link Polyshape}. Polygons, polyhedra, meshes and their planar or solid
 * Boolean combinations keep exact piecewise-linear data; balls, tori, cylinders and the
 * other curved kinds keep closed-form nearest points. Regions that expose only a
 * membership test (implicit regions, Boolean combinations of curved regions) are meshed
 * by marching simplices on a uniform grid with edge crossings bisected to `1e-10` of the
 * box size, so quantities derived from that mesh carry an `O(h^2)` discretization error.
 *
 * @packageDocumentation
 */

import { Polyshape } from '../../polyshape/polyshape.js';
import { booleanPolygonOp } from '../../polyshape/polygon-boolean.js';
import type { SpatialRegionObject } from '../p4-shapes-winding.js';
import { isRegionObject, type RegionObject } from '../region-base.js';
import {
  isRegion,
  orthonormalBasis,
  toPoint,
  vecDist,
  vecDot,
  vecNorm,
  type GeometricRegionSpec,
} from '../region-types.js';
import {
  ballMonomialMoment,
  maximizeOnBox,
  nearestOnSimplex,
  unitGaussRule,
  vecAxpy,
  vecSub,
  vecUnit,
} from './cell-numerics.js';
import {
  cellPoints,
  intersectCells,
  loopNormal,
  subtractCells,
  type ConvexCell,
} from './convex-cells.js';
import {
  chainEdges,
  embeddedFromSimplices,
  hullSolid,
  nearestSimplexQuery,
  normalizeRings,
  once,
  onceUsedFacets,
  orientSurface,
  plFromCells,
  plMoment,
  plPoints,
  pointsScale,
  ringEdges,
  simplexCell,
  simplexFacets,
  solidCellFaces,
  solidFromBoundary,
  solidIsConvex,
  solidMembership,
  triangulateLoop,
  type PiecewiseLinear,
} from './piecewise-linear.js';
import {
  annulusShape,
  ballShape,
  diskSegmentShape,
  ellipsoidShape,
  flatDiskShape,
  revolutionShape,
  shellShape,
  sphereShape,
  torusShape,
  tubeShape,
  type RegionChart,
  type SmoothShape,
} from './smooth-shapes.js';
import { marchingSimplexMesh } from './marching-mesh.js';

/** Any region accepted by the region queries. */
export type RegionInput = RegionObject | GeometricRegionSpec | SpatialRegionObject | Polyshape;

/** Geometric model behind a region object. */
export interface RegionModel {
  /** Kind string of the source object. */
  kind: string;
  /** Embedding dimension. */
  emb: number;
  /** Intrinsic dimension (`-Infinity` for the empty region). */
  dim: number;
  /** Whether the region is bounded. */
  bounded: boolean;
  /** Whether the region is known to be convex. */
  convex: boolean;
  /** Membership test. */
  contains: (p: readonly number[]) => boolean;
  /** Bounding box. */
  box: () => { min: number[]; max: number[] };
  /** Exact piecewise-linear data, when the region has it. */
  pl: PiecewiseLinear | null;
  /** Ball or sphere data, when the region is one. */
  round: { center: number[]; radius: number; surface: boolean } | null;
  /** Closed-form data of a curved kind. */
  smooth: SmoothShape | null;
  /** Unbounded affine data: projection onto the region and onto its boundary. */
  flat: {
    nearest: (p: readonly number[]) => number[];
    boundaryNearest: ((p: readonly number[]) => number[]) | null;
    /** `origin + span(basis) + cone(rays)`, when the region has this form. */
    frame?: { origin: number[]; basis: number[][]; rays: number[][] };
  } | null;
  /** Kind-specific monomial moment (closed form). */
  moment?: (powers: readonly number[]) => number;
  /** Grid mesh of a membership-only region (see the module description). */
  approx: () => PiecewiseLinear;
  /** Signed distance of the source object, when it has one. */
  sourceDistance: ((p: readonly number[]) => number) | null;
  /** The source object. */
  source: RegionInput | null;
}

const registry = new WeakMap<object, RegionModel>();
const cache = new WeakMap<object, RegionModel>();

/** Attaches an exact model to a derived region object. */
export function attachRegionModel(target: object, model: RegionModel): void {
  registry.set(target, model);
}

/** Whether a value is one of the accepted region inputs. */
export function isRegionInput(value: unknown): value is RegionInput {
  return isRegion(value) || isRegionObject(value) || value instanceof Polyshape;
}

/** Characteristic length of a bounded model. */
export function modelScale(m: RegionModel): number {
  if (!m.bounded) return 1;
  const b = m.box();
  return pointsScale([b.min, b.max]);
}

function base(kind: string, emb: number, dim: number, over: Partial<RegionModel>): RegionModel {
  return {
    kind,
    emb,
    dim,
    bounded: true,
    convex: false,
    contains: () => false,
    box: () => ({ min: [], max: [] }),
    pl: null,
    round: null,
    smooth: null,
    flat: null,
    approx: () => {
      throw new RangeError(`region of kind '${kind}' has no grid mesh`);
    },
    sourceDistance: null,
    source: null,
    ...over,
  };
}

/** Model of an exact piecewise-linear region. */
export function plModel(kind: string, pl: PiecewiseLinear, convex?: boolean): RegionModel {
  const pts = plPoints(pl);
  const empty = pts.length === 0;
  const scale = pointsScale(pts);
  const tol = 1e-11 * scale;
  const box = once(() => {
    const min = new Array<number>(pl.emb).fill(Infinity);
    const max = new Array<number>(pl.emb).fill(-Infinity);
    for (const p of pts) {
      for (let i = 0; i < pl.emb; i++) {
        if (p[i] < min[i]) min[i] = p[i];
        if (p[i] > max[i]) max[i] = p[i];
      }
    }
    return { min, max };
  });
  let contains: (p: readonly number[]) => boolean;
  if (empty) contains = () => false;
  else if (pl.solid && pl.emb <= 3) contains = solidMembership(pl, tol);
  else {
    const near = once(() => nearestSimplexQuery(pl.simplices));
    contains = (p) => p.every(Number.isFinite) && near()(p).distance <= tol;
  }
  return base(kind, pl.emb, empty ? -Infinity : pl.dim, {
    convex: convex ?? (pl.solid ? solidIsConvex(pl) : pl.simplices.length === 1),
    contains,
    box,
    pl,
  });
}

/** Model of a ball (`surface === false`) or sphere in any dimension. */
export function roundModel(center: number[], radius: number, surface: boolean): RegionModel {
  const d = center.length;
  if (radius === 0) return plModel('point', embeddedFromSimplices([[center]], 0, d));
  if (d === 1) {
    const ends = [[center[0] - radius], [center[0] + radius]];
    return surface
      ? plModel(
          'sphere',
          embeddedFromSimplices(
            ends.map((e) => [e]),
            0,
            1
          )
        )
      : plModel('ball', embeddedFromSimplices([ends], 1, 1));
  }
  const tol = 1e-11 * Math.max(radius, ...center.map(Math.abs));
  const cols = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_u, j) => (i === j ? radius : 0))
  );
  return base(surface ? 'sphere' : 'ball', d, surface ? d - 1 : d, {
    convex: !surface,
    contains: (p) => {
      const r = vecDist(p, center);
      return surface ? Math.abs(r - radius) <= tol : r <= radius + tol;
    },
    box: () => ({ min: center.map((c) => c - radius), max: center.map((c) => c + radius) }),
    round: { center, radius, surface },
    smooth: surface ? sphereShape(center, radius) : ballShape(center, radius),
    moment: (powers) => ballMonomialMoment(center, cols, powers, surface),
  });
}

/** Model of a curved kind from its closed-form shape data. */
export function smoothModel(
  kind: string,
  emb: number,
  dim: number,
  smooth: SmoothShape,
  convex: boolean,
  contains: (p: readonly number[]) => boolean,
  moment?: (powers: readonly number[]) => number
): RegionModel {
  const box = once(() => {
    const min = new Array<number>(emb);
    const max = new Array<number>(emb);
    for (let i = 0; i < emb; i++) {
      const e = Array.from({ length: emb }, (_, j) => (i === j ? 1 : 0));
      const s = smooth.support;
      if (s === undefined) throw new RangeError(`region of kind '${kind}' has no bounding box`);
      max[i] = s(e)[i];
      min[i] = s(e.map((x) => -x))[i];
    }
    return { min, max };
  });
  return base(kind, emb, dim, { convex, contains, box, smooth, ...(moment ? { moment } : {}) });
}

/** Region object built on numbers and point lists read from a source object. */
function numberField(o: object, key: string): number {
  const v: unknown = Reflect.get(o, key);
  if (typeof v !== 'number') throw new TypeError(`region field '${key}' must be a number`);
  return v;
}

function pointField(o: object, key: string): number[] {
  return toPoint('region', Reflect.get(o, key));
}

function pointListField(o: object, key: string): number[][] {
  const v: unknown = Reflect.get(o, key);
  if (!Array.isArray(v)) throw new TypeError(`region field '${key}' must be a point list`);
  return v.map((p) => toPoint('region', p));
}

function indexListField(o: object, key: string): number[][] {
  const v: unknown = Reflect.get(o, key);
  if (!Array.isArray(v)) throw new TypeError(`region field '${key}' must be a list of index lists`);
  return v.map((r: unknown) => {
    if (!Array.isArray(r) || !r.every((i) => Number.isInteger(i))) {
      throw new TypeError(`region field '${key}' must be a list of index lists`);
    }
    return r.map(Number);
  });
}

function polygonPl(
  ring: number[][],
  holes: number[][][],
  rule: 'nonzero' | 'evenodd'
): PiecewiseLinear {
  if (ring.length > 0 && ring[0].length === 3) {
    const tris = triangulateLoop(ring).map((t) => t.map((i) => ring[i]));
    return embeddedFromSimplices(tris, 2, 3);
  }
  const rings = normalizeRings(ring, holes, rule);
  return rings.length === 0
    ? { dim: 2, emb: 2, solid: true, simplices: [], tiles: () => [] }
    : solidFromBoundary(ringEdges(rings));
}

/** Solid bounded by polyhedron faces; open or non-orientable surfaces stay surfaces. */
export function facesToPl(
  vertices: number[][],
  faces: readonly (readonly number[])[]
): PiecewiseLinear {
  const tris = faces.flatMap((f) =>
    triangulateLoop(f.map((i) => vertices[i])).map((t) => t.map((k) => f[k]))
  );
  const o = orientSurface(vertices, tris);
  const coords = o.triangles.map((t) => t.map((i) => vertices[i]));
  return o.closed && o.orientable ? solidFromBoundary(coords) : embeddedFromSimplices(coords, 2, 3);
}

/** Splits a mesh cell into simplices (3-D cells with more than four vertices are convex hulls). */
export function splitMeshCell(
  verts: readonly number[][],
  dim: number,
  cell: readonly number[]
): number[][] {
  if (cell.length === dim + 1) return [cell.slice()];
  if (dim === 1) return cell.slice(1).map((v, i) => [cell[i], v]);
  if (dim === 2)
    return triangulateLoop(cell.map((i) => verts[i])).map((t) => t.map((k) => cell[k]));
  if (dim === 3 && cell.length === 8) {
    // Same five-tetrahedron split as the mesh membership test.
    return [
      [0, 1, 3, 4],
      [1, 2, 3, 6],
      [1, 4, 5, 6],
      [3, 4, 6, 7],
      [1, 3, 4, 6],
    ].map((t) => t.map((k) => cell[k]));
  }
  const hull = hullSolid(cell.map((i) => verts[i]));
  const at = (p: readonly number[]): number =>
    cell.reduce((b, i) => (vecDist(verts[i], p) < vecDist(verts[b], p) ? i : b), cell[0]);
  const o = cell[0];
  return hull.simplices
    .map((f) => f.map(at))
    .filter((f) => !f.includes(o))
    .map((f) => [o, ...f]);
}

/** Outward boundary triangles of a mesh of polyhedral cells: faces used by one cell only. */
function polyhedralBoundary(
  verts: readonly number[][],
  cells: readonly (readonly number[])[]
): number[][][] {
  const open = new Map<string, number[]>();
  for (const c of cells) {
    const mid = meanPoint(c.map((i) => verts[i]));
    for (const f of solidCellFaces(verts, c)) {
      const key = f
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      if (open.delete(key)) continue;
      const pts = f.map((i) => verts[i]);
      const out = vecDot(loopNormal(pts), vecSub(meanPoint(pts), mid)) >= 0;
      open.set(key, out ? f : f.slice().reverse());
    }
  }
  return [...open.values()].flatMap((f) => {
    const pts = f.map((i) => verts[i]);
    return triangulateLoop(pts).map((t) => t.map((k) => pts[k]));
  });
}

function meanPoint(pts: readonly number[][]): number[] {
  return pts[0].map((_, k) => pts.reduce((s, p) => s + p[k], 0) / pts.length);
}

/** Piecewise-linear data of a mesh given by its top-dimensional cells. */
export function meshPl(
  verts: number[][],
  dim: number,
  cells: readonly (readonly number[])[],
  emb: number
): PiecewiseLinear {
  const simp = cells.flatMap((c) => splitMeshCell(verts, dim, c));
  const coords = simp.map((s) => s.map((i) => verts[i]));
  if (dim !== emb || emb < 2 || emb > 3) return embeddedFromSimplices(coords, dim, emb);
  const good = coords.filter((s) => simplexOrientedVolume(s) !== 0);
  const tiles = (): ConvexCell[] => good.map((s) => simplexCell(s));
  if (dim === 3 && cells.some((c) => c.length > 4)) {
    const pl = solidFromBoundary(polyhedralBoundary(verts, cells), tiles);
    return Object.assign(pl, { emb, dim });
  }
  const oriented = new Map<string, number[][]>();
  simp.forEach((s, k) => {
    if (simplexOrientedVolume(coords[k]) === 0) return;
    for (const f of simplexFacets(coords[k])) {
      const ids = f.map((p) => s[coords[k].indexOf(p as number[])]);
      const key = ids
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      if (oriented.has(key)) oriented.delete(key);
      else oriented.set(key, f);
    }
  });
  const pl = solidFromBoundary([...oriented.values()], tiles);
  pl.emb = emb;
  pl.dim = dim;
  return pl;
}

function simplexOrientedVolume(s: readonly number[][]): number {
  const e = s.slice(1).map((v) => vecSub(v, s[0]));
  if (e.length === 2) return e[0][0] * e[1][1] - e[0][1] * e[1][0];
  return (
    e[0][0] * (e[1][1] * e[2][2] - e[1][2] * e[2][1]) -
    e[0][1] * (e[1][0] * e[2][2] - e[1][2] * e[2][0]) +
    e[0][2] * (e[1][0] * e[2][1] - e[1][1] * e[2][0])
  );
}

/** Axis-aligned box as piecewise-linear data (Kuhn-triangulated faces above dimension 3). */
export function boxPl(min: number[], max: number[]): PiecewiseLinear {
  const free = min.map((x, i) => (max[i] > x ? i : -1)).filter((i) => i >= 0);
  const k = free.length;
  const d = min.length;
  const corner = (mask: number): number[] => {
    const p = min.slice();
    free.forEach((a, j) => {
      if ((mask >> j) & 1) p[a] = max[a];
    });
    return p;
  };
  const kuhn = (axes: number[], start: number): number[][][] => {
    if (axes.length === 0) return [[corner(start)]];
    return axes.flatMap((a) =>
      kuhn(
        axes.filter((b) => b !== a),
        start | (1 << a)
      ).map((s) => [corner(start), ...s])
    );
  };
  const all = free.map((_, j) => j);
  if (k === d && d >= 2) {
    if (d === 2) return solidFromBoundary(ringEdges([[0, 1, 3, 2].map(corner)]));
    if (d === 3) return hullSolid(Array.from({ length: 8 }, (_, i) => corner(i)));
    if (d > 7) throw new RangeError(`cuboid queries support at most 7 dimensions, got ${d}`);
    const facets = all.flatMap((j) => {
      const rest = all.filter((a) => a !== j);
      return [...kuhn(rest, 0), ...kuhn(rest, 1 << j)];
    });
    return solidFromBoundary(facets);
  }
  return embeddedFromSimplices(kuhn(all, 0), k, d);
}

function affineModel(
  kind: string,
  emb: number,
  dim: number,
  convexContains: (p: readonly number[]) => boolean,
  nearest: (p: readonly number[]) => number[],
  boundaryNearest: ((p: readonly number[]) => number[]) | null,
  boxOf: () => { min: number[]; max: number[] },
  frame?: { origin: number[]; basis: number[][]; rays: number[][] }
): RegionModel {
  return base(kind, emb, dim, {
    bounded: false,
    convex: true,
    contains: convexContains,
    box: boxOf,
    flat: { nearest, boundaryNearest, ...(frame ? { frame } : {}) },
  });
}

function project(
  o: readonly number[],
  basis: readonly (readonly number[])[],
  p: readonly number[]
): number[] {
  const q = vecSub(p, o);
  return basis.reduce<number[]>((s, b) => vecAxpy(s, vecDot(q, b), b), o.slice());
}

/** Nearest point of `origin + span(basis) + cone(rays)` by active-set enumeration (NNLS). */
export function conicNearest(
  o: readonly number[],
  basis: readonly (readonly number[])[],
  rays: readonly (readonly number[])[],
  p: readonly number[]
): number[] {
  // Lawson-Hanson nonnegative least squares on the component orthogonal to the lineality space.
  const strip = (v: readonly number[]): number[] =>
    basis.reduce<number[]>((s, b) => vecAxpy(s, -vecDot(v, b), b), v.slice());
  const target = strip(vecSub(p, o));
  const w = rays.map(strip);
  const lam = new Array<number>(w.length).fill(0);
  const active = new Set<number>();
  const residual = (): number[] => lam.reduce((s, l, i) => vecAxpy(s, -l, w[i]), target.slice());
  for (let guard = 0; guard < 10 * (w.length + 1); guard++) {
    const r = residual();
    let pick = -1;
    let bestV = 1e-13 * (1 + vecNorm(target));
    w.forEach((v, i) => {
      const s = vecDot(v, r) / (vecNorm(v) || 1);
      if (!active.has(i) && s > bestV) {
        bestV = s;
        pick = i;
      }
    });
    if (pick < 0) break;
    active.add(pick);
    for (;;) {
      const idx = [...active];
      const q = orthonormalBasis(idx.map((i) => w[i]));
      // Solve the least squares problem on the active rays through QR of their span.
      const sol = leastSquares(
        idx.map((i) => w[i]),
        target,
        q
      );
      if (sol.every((s) => s > 0)) {
        lam.fill(0);
        idx.forEach((i, k) => (lam[i] = sol[k]));
        break;
      }
      let t = 1;
      idx.forEach((i, k) => {
        if (sol[k] <= 0) t = Math.min(t, lam[i] / (lam[i] - sol[k]));
      });
      idx.forEach((i, k) => {
        lam[i] += t * (sol[k] - lam[i]);
        if (lam[i] <= 1e-15) {
          lam[i] = 0;
          active.delete(i);
        }
      });
      if (active.size === 0) break;
    }
  }
  const lin = project(o, basis, p);
  return lam.reduce((s, l, i) => vecAxpy(s, l, w[i]), lin);
}

function leastSquares(
  cols: readonly (readonly number[])[],
  b: readonly number[],
  q: readonly (readonly number[])[]
): number[] {
  const n = cols.length;
  const g = cols.map((c) => cols.map((e) => vecDot(c, e) + 0));
  const rhs = cols.map((c) => vecDot(c, b));
  const x = new Array<number>(n).fill(0);
  if (q.length < n) {
    // Dependent rays: regularize by the smallest shift that keeps the system solvable.
    for (let i = 0; i < n; i++) g[i][i] *= 1 + 1e-12;
  }
  const m = g.map((r, i) => [...r, rhs[i]]);
  for (let i = 0; i < n; i++) {
    let pv = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[pv][i])) pv = r;
    [m[i], m[pv]] = [m[pv], m[i]];
    if (m[i][i] === 0) continue;
    for (let r = i + 1; r < n; r++) {
      const f = m[r][i] / m[i][i];
      for (let c = i; c <= n; c++) m[r][c] -= f * m[i][c];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    let s = m[i][n];
    for (let j = i + 1; j < n; j++) s -= m[i][j] * x[j];
    x[i] = m[i][i] === 0 ? 0 : s / m[i][i];
  }
  return x;
}

/** Origin and unit direction of a `HalfLine` or `InfiniteLine` region object. */
export function lineData(reg: RegionObject): { origin: number[]; direction: number[] } {
  const b = reg.bounds();
  const d = reg.embeddingDimension;
  const half = reg.kind === 'HalfLine';
  // The squared distance is a quadratic, so central differences recover the projection.
  const proj = (p: readonly number[]): number[] => {
    const f = (q: readonly number[]): number => reg.signedDistance(q) ** 2;
    return p.map((x, i) => {
      const up = p.slice();
      const dn = p.slice();
      up[i] = x + 1;
      dn[i] = x - 1;
      return x - (f(up) - f(dn)) / 4;
    });
  };
  const sign: number[] = b.min.map((lo, i) =>
    lo === -Infinity ? (b.max[i] === Infinity ? 1 : -1) : b.max[i] === Infinity ? 1 : 0
  );
  if (half) {
    const origin = b.min.map((lo, i) => (Number.isFinite(lo) ? lo : b.max[i]));
    const far = proj(origin.map((x, i) => x + 4 * d * sign[i]));
    return { origin, direction: vecUnit(vecSub(far, origin)) ?? sign };
  }
  const fixed = b.min.map((lo) => (Number.isFinite(lo) ? lo : 0));
  const o = proj(fixed);
  let bestDir: number[] = sign;
  let len = 0;
  for (let i = 0; i < d; i++) {
    if (sign[i] === 0) continue;
    const q = vecSub(proj(o.map((x, k) => x + (k === i ? 2 : 0))), o);
    if (vecNorm(q) > len) {
      len = vecNorm(q);
      bestDir = q;
    }
  }
  return { origin: o, direction: vecUnit(bestDir) ?? sign };
}

function affineBox(
  o: readonly number[],
  basis: readonly (readonly number[])[],
  ray?: readonly number[]
): { min: number[]; max: number[] } {
  const min = o.slice();
  const max = o.slice();
  for (let i = 0; i < o.length; i++) {
    if (basis.some((b) => Math.abs(b[i]) > 1e-14)) {
      min[i] = -Infinity;
      max[i] = Infinity;
    }
    if (ray !== undefined && ray[i] > 1e-14) max[i] = Infinity;
    if (ray !== undefined && ray[i] < -1e-14) min[i] = -Infinity;
  }
  return { min, max };
}

function affineSetModel(kind: string, o: number[], basis: number[][], ray?: number[]): RegionModel {
  const d = o.length;
  const onSpan = (p: readonly number[]): number[] => project(o, basis, p);
  const near =
    ray === undefined
      ? onSpan
      : (p: readonly number[]): number[] =>
          vecAxpy(onSpan(p), Math.max(0, vecDot(vecSub(p, o), ray)), ray);
  const dim = basis.length + (ray === undefined ? 0 : 1);
  return affineModel(
    kind,
    d,
    dim,
    (p) => vecDist(p, near(p)) <= 1e-11 * Math.max(1, vecNorm(p), vecNorm(o)),
    near,
    ray === undefined ? null : onSpan,
    () => affineBox(o, basis, ray),
    { origin: o, basis, rays: ray === undefined ? [] : [ray] }
  );
}

/** Builds the model of a region object of either family. */
export function toRegionModel(fn: string, input: unknown): RegionModel {
  if (!isRegionInput(input)) {
    throw new TypeError(
      `${fn}: expected a region (for example Disk, Polygon, cuboid, a mesh, or a Polyshape)`
    );
  }
  const own = registry.get(input) ?? cache.get(input);
  if (own !== undefined) return own;
  const model = buildModel(input);
  model.source = input;
  model.kind = input instanceof Polyshape ? 'Polyshape' : input.kind;
  cache.set(input, model);
  return model;
}

function buildModel(input: RegionInput): RegionModel {
  if (input instanceof Polyshape) {
    const rings = input.boundaries.map((b) => b.vertices.map((p) => [p[0], p[1]]));
    return plModel('Polyshape', solidFromBoundary(ringEdges(rings)));
  }
  if (isRegionObject(input)) return fromRegionObject(input);
  return fromSpec(input);
}

function fromRegionObject(r: RegionObject): RegionModel {
  const emb = r.embeddingDimension;
  switch (r.kind) {
    case 'Circle':
    case 'Disk':
    case 'Ball': {
      const b = r.bounds();
      const c = b.min.map((lo, i) => 0.5 * (lo + b.max[i]));
      return roundModel(c, 0.5 * (b.max[0] - b.min[0]), r.kind === 'Circle');
    }
    case 'HalfLine':
    case 'InfiniteLine': {
      const { origin, direction } = lineData(r);
      return r.kind === 'HalfLine'
        ? affineSetModel(r.kind, origin, [], direction)
        : affineSetModel(r.kind, origin, [direction]);
    }
    case 'Simplex': {
      const v = pointListField(r, 'vertices');
      const k = v.length - 1;
      if (k === emb && emb >= 2) {
        if (emb <= 3)
          return plModel(
            r.kind,
            solidFromBoundary(simplexFacets(v), () => [simplexCell(v)]),
            true
          );
        const pl = solidFromBoundary(v.map((_, i) => v.filter((_u, j) => j !== i)));
        return {
          ...plModel(r.kind, pl, true),
          contains: (p) => vecDist(p, nearestOnSimplex(p, v)) <= 1e-11 * pointsScale(v),
        };
      }
      return plModel(r.kind, embeddedFromSimplices([v], k, emb));
    }
    default:
  }
  if ('triangles' in r && 'vertices' in r) {
    return plModel(
      r.kind,
      facesToPl(pointListField(r, 'vertices'), indexListField(r, 'triangles'))
    );
  }
  if ('vertices' in r && 'holes' in r) {
    const holes: unknown = r.holes;
    const h = Array.isArray(holes)
      ? holes.map((x: unknown) => (Array.isArray(x) ? x.map((p) => toPoint('region', p)) : []))
      : [];
    return plModel(r.kind, polygonPl(pointListField(r, 'vertices'), h, 'evenodd'));
  }
  if ('points' in r && 'cells' in r) {
    const cells = indexListField(r, 'cells');
    return plModel(r.kind, meshPl(pointListField(r, 'points'), r.dimension, cells, emb));
  }
  return genericModel(
    r.kind,
    emb,
    r.dimension,
    (p) => r.contains(p),
    () => r.bounds(),
    (p) => r.signedDistance(p)
  );
}

function fromSpec(r: GeometricRegionSpec | SpatialRegionObject): RegionModel {
  const emb = r.embeddingDimension;
  const inside = (p: readonly number[]): boolean => r.contains(p);
  switch (r.kind) {
    case 'empty':
      return base('empty', emb, -Infinity, { convex: true });
    case 'full':
      return affineModel(
        'full',
        emb,
        emb,
        () => true,
        (p) => p.slice(),
        null,
        () => ({
          min: new Array<number>(emb).fill(-Infinity),
          max: new Array<number>(emb).fill(Infinity),
        }),
        {
          origin: new Array<number>(emb).fill(0),
          basis: Array.from({ length: emb }, (_, i) =>
            Array.from({ length: emb }, (_u, j) => (i === j ? 1 : 0))
          ),
          rays: [],
        }
      );
    case 'affineSpace':
    case 'infinitePlane':
      return affineSetModel(r.kind, pointField(r, 'origin'), pointListField(r, 'basis'));
    case 'affineHalfSpace':
      return affineSetModel(
        r.kind,
        pointField(r, 'origin'),
        pointListField(r, 'basis'),
        pointField(r, 'direction')
      );
    case 'halfPlane':
      return affineSetModel(
        r.kind,
        pointField(r, 'origin'),
        [pointField(r, 'lineDirection')],
        pointField(r, 'inwardNormal')
      );
    case 'hyperplane': {
      const n = pointField(r, 'normal');
      const l = vecNorm(n);
      const u = n.map((x) => x / l);
      const o = u.map((x) => (x * numberField(r, 'offset')) / l);
      const axes = u.map((_, i) => u.map((_v, j) => (i === j ? 1 : 0)));
      return affineSetModel(r.kind, o, orthonormalBasis([u, ...axes], 1e-9).slice(1));
    }
    case 'conicHull': {
      const o = pointField(r, 'origin');
      const basis = pointListField(r, 'affineBasis');
      const rays = pointListField(r, 'rays');
      const near = (p: readonly number[]): number[] => conicNearest(o, basis, rays, p);
      const boxOf = (): { min: number[]; max: number[] } => {
        const b = r.bounds();
        return { min: b.map((x) => x[0]), max: b.map((x) => x[1]) };
      };
      const frame = { origin: o, basis, rays };
      return affineModel(r.kind, emb, r.regionDimension, inside, near, null, boxOf, frame);
    }
    case 'ball':
      return roundModel(pointField(r, 'center'), numberField(r, 'radius'), false);
    case 'sphere':
    case 'circle':
      return roundModel(pointField(r, 'center'), numberField(r, 'radius'), true);
    case 'sphericalShell': {
      const c = pointField(r, 'center');
      const [r1, r2] = pointField(r, 'radii');
      if (r1 === r2 || emb === 1)
        return emb === 1 && r1 < r2 ? shell1d(c[0], r1, r2) : roundModel(c, r2, true);
      if (r1 === 0) return roundModel(c, r2, false);
      const outer = roundModel(c, r2, false).moment;
      const inner = roundModel(c, r1, false).moment;
      return smoothModel(
        r.kind,
        emb,
        emb,
        shellShape(c, r1, r2),
        false,
        inside,
        (k) => (outer?.(k) ?? 0) - (inner?.(k) ?? 0)
      );
    }
    case 'annulus': {
      const c = pointField(r, 'center');
      const [r1, r2] = pointField(r, 'radii');
      const [a0, a1] = pointField(r, 'angles');
      if (r1 === r2 && a1 - a0 >= 2 * Math.PI - 1e-12) return roundModel(c, r2, true);
      if (r1 === 0 && a1 - a0 >= 2 * Math.PI - 1e-12) return roundModel(c, r2, false);
      return smoothModel(
        r.kind,
        2,
        r.regionDimension,
        annulusShape(c, r1, r2, a0, a1),
        r.convex,
        inside
      );
    }
    case 'diskSegment': {
      const [a0, a1] = pointField(r, 'angles');
      return smoothModel(
        r.kind,
        2,
        r.regionDimension,
        diskSegmentShape(pointField(r, 'center'), pointField(r, 'radii'), a0, a1),
        true,
        inside
      );
    }
    case 'cuboid':
      return plModel(r.kind, boxPl(pointField(r, 'min'), pointField(r, 'max')), true);
    case 'cylinder':
    case 'cone': {
      const [p0, p1] = pointListField(r, 'endpoints');
      const rad = numberField(r, 'radius');
      if (rad === 0)
        return plModel(r.kind, embeddedFromSimplices([[p0, p1]], vecDist(p0, p1) > 0 ? 1 : 0, 3));
      if (vecDist(p0, p1) === 0)
        return smoothModel(r.kind, 3, 2, flatDiskShape(p0, [0, 0, 1], rad), true, inside);
      return smoothModel(
        r.kind,
        3,
        3,
        revolutionShape(p0, p1, rad, r.kind === 'cone' ? 0 : rad),
        true,
        inside
      );
    }
    case 'ellipsoid': {
      const c = pointField(r, 'center');
      const e = ellipsoidShape(c, pointListField(r, 'shapeMatrix'));
      const cols = e.frame.map((v, i) => v.map((x) => x * e.axes[i]));
      return smoothModel(r.kind, emb, emb, e, true, inside, (k) => ballMonomialMoment(c, cols, k));
    }
    case 'filledTorus':
    case 'torus': {
      const c = pointField(r, 'center');
      const major = numberField(r, 'majorRadius');
      const minor = numberField(r, 'minorRadius');
      const surface = r.kind === 'torus';
      if (minor === 0) throw new RangeError('torus queries need a positive tube radius');
      return smoothModel(
        r.kind,
        3,
        surface ? 2 : 3,
        torusShape(c, major, minor, surface),
        false,
        inside
      );
    }
    case 'tube': {
      const pts = pointListField(r, 'points');
      const rad = numberField(r, 'radius');
      if (rad === 0) {
        return plModel(
          r.kind,
          embeddedFromSimplices(
            pts.slice(1).map((q, i) => [pts[i], q]),
            1,
            3
          )
        );
      }
      const m = smoothModel(r.kind, 3, 3, tubeShape(pts, rad), pts.length === 2, inside);
      if (pts.length > 2) withGrid(m);
      return m;
    }
    case 'triangle': {
      return plModel(r.kind, polygonPl(pointListField(r, 'vertices'), [], 'nonzero'), true);
    }
    case 'polygon':
      return plModel(
        r.kind,
        polygonPl(
          pointListField(r, 'vertices'),
          'holes' in r && Array.isArray(r.holes)
            ? r.holes.map((h: unknown) =>
                Array.isArray(h) ? h.map((p) => toPoint('region', p)) : []
              )
            : [],
          'fillRule' in r && r.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'
        )
      );
    case 'polyhedron':
    case 'tetrahedron':
      return plModel(r.kind, facesToPl(pointListField(r, 'vertices'), indexListField(r, 'faces')));
    case 'mesh':
    case 'boundaryMesh': {
      const cells: unknown = Reflect.get(r, 'cells');
      const verts = pointListField(r, 'vertices');
      const k = r.regionDimension;
      if (typeof cells !== 'object' || cells === null || !(k >= 0))
        return base(r.kind, emb, -Infinity, {});
      const top =
        k === 0 && !(0 in cells) ? verts.map((_, i) => [i]) : indexListField(cells, String(k));
      return plModel(r.kind, meshPl(verts, k, top, emb));
    }
    case 'csg':
      return csgModel(r);
    default:
  }
  if ('rings' in r && 'fillRule' in r && Array.isArray(r.rings)) {
    const rings = r.rings.map((h: unknown) =>
      Array.isArray(h) ? h.map((p) => toPoint('region', p)) : []
    );
    return genericModel(r.kind, emb, r.regionDimension, inside, () => {
      const pts = rings.flat();
      return {
        min: [0, 1].map((i) => Math.min(...pts.map((p) => p[i]))),
        max: [0, 1].map((i) => Math.max(...pts.map((p) => p[i]))),
      };
    });
  }
  return genericModel(r.kind, emb, r.regionDimension, inside, () => {
    const b = r.bounds();
    return { min: b.map((x) => x[0]), max: b.map((x) => x[1]) };
  });
}

function shell1d(c: number, r1: number, r2: number): RegionModel {
  return plModel(
    'sphericalShell',
    embeddedFromSimplices(
      [
        [[c - r2], [c - r1]],
        [[c + r1], [c + r2]],
      ],
      1,
      1
    )
  );
}

/** Boolean combination of two solids with exact piecewise-linear data. */
export function booleanPl(
  a: PiecewiseLinear,
  b: PiecewiseLinear,
  op: 'Union' | 'Intersection' | 'Difference' | 'SymmetricDifference'
): PiecewiseLinear {
  if (a.emb === 2 && a.solid && b.solid) {
    const name = {
      Union: 'union',
      Intersection: 'intersect',
      Difference: 'subtract',
      SymmetricDifference: 'xor',
    } as const;
    const rings = booleanPolygonOp(
      a.simplices.length ? chainEdges(a.simplices) : [],
      b.simplices.length ? chainEdges(b.simplices) : [],
      name[op]
    );
    if (rings.length === 0) return { dim: 2, emb: 2, solid: true, simplices: [], tiles: () => [] };
    return solidFromBoundary(ringEdges(rings.map((r) => r.map((p) => [p[0], p[1]]))));
  }
  const scale = pointsScale([...plPoints(a), ...plPoints(b)]);
  const tol = 1e-11 * scale;
  const minC = 1e-12 * scale ** a.dim;
  const ta = a.tiles();
  const tb = b.tiles();
  const cells =
    op === 'Union'
      ? [...ta, ...subtractCells(tb, ta, tol, minC)]
      : op === 'Intersection'
        ? intersectCells(ta, tb, tol, minC)
        : op === 'Difference'
          ? subtractCells(ta, tb, tol, minC)
          : [...subtractCells(ta, tb, tol, minC), ...subtractCells(tb, ta, tol, minC)];
  if (cells.length === 0)
    return { dim: a.dim, emb: a.emb, solid: a.solid, simplices: [], tiles: () => [] };
  return plFromCells(cells, a.emb);
}

function csgModel(r: GeometricRegionSpec | SpatialRegionObject): RegionModel {
  const op: unknown = Reflect.get(r, 'operation');
  const kids: unknown = Reflect.get(r, 'children');
  const emb = r.embeddingDimension;
  if (
    Array.isArray(kids) &&
    (op === 'Union' || op === 'Intersection' || op === 'Difference' || op === 'SymmetricDifference')
  ) {
    const models = kids.map((k: unknown) => toRegionModel('region', k));
    if (models.length > 0 && models.every((m) => m.pl?.solid === true && m.emb <= 3)) {
      const pls = models.map((m) => m.pl as PiecewiseLinear);
      return plModel(
        'csg',
        pls.slice(1).reduce((acc, p) => booleanPl(acc, p, op), pls[0])
      );
    }
  }
  return genericModel(
    r.kind,
    emb,
    r.regionDimension,
    (p) => r.contains(p),
    () => {
      const b = r.bounds();
      return { min: b.map((x) => x[0]), max: b.map((x) => x[1]) };
    }
  );
}

function withGrid(m: RegionModel): void {
  m.approx = once(() => {
    const b = m.box();
    if (m.dim !== m.emb || m.emb > 3 || ![...b.min, ...b.max].every(Number.isFinite)) {
      throw new RangeError(
        `region of kind '${m.kind}' (dimension ${m.dim} in ${m.emb}-D) cannot be meshed: only bounded full-dimensional regions in 1-D to 3-D have a grid mesh`
      );
    }
    return marchingSimplexMesh(m.contains, b.min, b.max);
  });
}

/** Model of a region that offers only membership, a box and possibly a signed distance. */
export function genericModel(
  kind: string,
  emb: number,
  dim: number,
  contains: (p: readonly number[]) => boolean,
  boxOf: () => { min: number[]; max: number[] },
  sourceDistance: ((p: readonly number[]) => number) | null = null
): RegionModel {
  const box = once(boxOf);
  const b = box();
  const m = base(kind, emb, dim, {
    bounded: [...b.min, ...b.max].every(Number.isFinite),
    contains,
    box,
    sourceDistance,
  });
  withGrid(m);
  return m;
}

/**
 * Piecewise-linear data of a bounded region: exact for polygons, polyhedra and meshes,
 * inscribed charts for curved kinds, a marching grid mesh otherwise.
 */
export function modelPl(m: RegionModel): PiecewiseLinear {
  if (m.pl !== null) return m.pl;
  if (m.smooth === null) return m.approx();
  const hit = inscribed.get(m);
  if (hit !== undefined) return hit;
  const charted = chartMesh(m);
  if (charted === null) withGrid(m);
  const pl = charted ?? m.approx();
  inscribed.set(m, pl);
  return pl;
}

const inscribed = new WeakMap<RegionModel, PiecewiseLinear>();

/** Tessellates the charts of a curved boundary or surface with vertices on the true shape. */
function chartMesh(m: RegionModel): PiecewiseLinear | null {
  const charts = extremeCharts(m);
  const full = m.dim === m.emb;
  if (charts.length === 0 || charts.some((c) => c.turns === undefined || c.domain.length > 2))
    return null;
  const density = m.emb === 2 ? 256 : 48;
  const parts: number[][][] = [];
  for (const c of charts) {
    const turns = c.turns ?? [];
    const n = turns.map((t) => Math.max(1, Math.ceil(t * density)));
    const at = (idx: readonly number[]): number[] =>
      c.map(c.domain.map(([a, b], i) => a + ((b - a) * idx[i]) / n[i]));
    if (n.length === 1) {
      for (let i = 0; i < n[0]; i++) parts.push([at([i]), at([i + 1])]);
      continue;
    }
    for (let i = 0; i < n[0]; i++) {
      for (let j = 0; j < n[1]; j++) {
        const [p, q, r, s] = [at([i, j]), at([i + 1, j]), at([i + 1, j + 1]), at([i, j + 1])];
        parts.push([p, q, r], [p, r, s]);
      }
    }
  }
  const { points, cells } = indexSimplices(parts, 1e-10 * modelScale(m));
  const coords = cells.map((c) => c.map((i) => points[i]));
  if (!full) return embeddedFromSimplices(coords, m.dim, m.emb);
  if (m.emb === 3) {
    const o = orientSurface(points, cells);
    return o.closed && o.orientable
      ? solidFromBoundary(o.triangles.map((t) => t.map((i) => points[i])))
      : null;
  }
  const eps = 1e-7 * modelScale(m);
  return solidFromBoundary(coords.map(([a, b]) => (rightIsInner(m, a, b, eps) ? [b, a] : [a, b])));
}

/** Whether the region lies on the right of the directed boundary edge. */
function rightIsInner(
  m: RegionModel,
  a: readonly number[],
  b: readonly number[],
  eps: number
): boolean {
  const l = vecDist(a, b);
  const at = (s: number): number[] => [
    0.5 * (a[0] + b[0]) - (s * (b[1] - a[1])) / l,
    0.5 * (a[1] + b[1]) + (s * (b[0] - a[0])) / l,
  ];
  // The sagitta of a chord can exceed `eps`, so compare signed depths instead of membership.
  const depth = (s: number): number => {
    const p = at(s);
    return m.contains(p) ? vecDist(p, modelBoundaryNearest(m, p)) : -vecDist(p, modelNearest(m, p));
  };
  return depth(-eps) > depth(eps);
}

/** Nearest point of the region to `p`. */
export function modelNearest(m: RegionModel, p: readonly number[]): number[] {
  if (m.flat !== null) return m.flat.nearest(p);
  if (m.smooth !== null) return m.smooth.nearest(p);
  if (m.contains(p)) return p.slice();
  if (m.dim === -Infinity) throw new RangeError('the empty region has no nearest point');
  return surfaceNearest(m, p);
}

const surfaceQueries = new WeakMap<object, ReturnType<typeof nearestSimplexQuery>>();

function surfaceNearest(m: RegionModel, p: readonly number[]): number[] {
  const pl = modelPl(m);
  let q = surfaceQueries.get(pl);
  if (q === undefined) {
    q = nearestSimplexQuery(pl.simplices);
    surfaceQueries.set(pl, q);
  }
  const best = q(p).point;
  if (m.sourceDistance === null || m.pl !== null) return best;
  // Use the source's signed distance when it proves a closer boundary point.
  const f = m.sourceDistance;
  const sd = f(p);
  const h = 1e-6 * modelScale(m);
  const g = p.map((x, i) => {
    const up = p.slice();
    const dn = p.slice();
    up[i] = x + h;
    dn[i] = x - h;
    return (f(up) - f(dn)) / (2 * h);
  });
  const c = vecAxpy(p, -sd, g);
  const ok = c.every(Number.isFinite) && Math.abs(f(c)) <= 1e-8 * modelScale(m);
  return ok && vecDist(p, c) <= vecDist(p, best) * (1 + 1e-9) ? c : best;
}

/** Nearest point of the topological boundary to `p`. */
export function modelBoundaryNearest(m: RegionModel, p: readonly number[]): number[] {
  if (m.dim < m.emb) return modelNearest(m, p);
  if (m.flat !== null) {
    if (m.flat.boundaryNearest === null)
      throw new RangeError(`region of kind '${m.kind}' has no computable boundary point`);
    return m.flat.boundaryNearest(p);
  }
  if (m.smooth?.boundaryNearest !== undefined) return m.smooth.boundaryNearest(p);
  const pl = modelPl(m);
  if (!pl.solid) {
    const ends = boundarySimplices(pl);
    return nearestSimplexQuery(ends)(p).point;
  }
  return surfaceNearest(m, p);
}

/** Signed distance to the boundary (negative inside a full-dimensional region). */
export function modelSignedDistance(m: RegionModel, p: readonly number[]): number {
  if (m.dim === m.emb && m.contains(p)) return -vecDist(p, modelBoundaryNearest(m, p));
  return vecDist(p, modelNearest(m, p));
}

/** Boundary simplices: the facets of a solid, or facets used once by an embedded complex. */
export function boundarySimplices(pl: PiecewiseLinear): number[][][] {
  if (pl.solid) return pl.simplices;
  if (pl.dim === 0) return [];
  const { points, cells } = indexSimplices(pl.simplices);
  return onceUsedFacets(cells).map((f) => f.map((i) => points[i]));
}

/** Merges equal coordinates of a simplex soup into an indexed mesh. */
export function indexSimplices(
  simplices: readonly (readonly number[][])[],
  tol = 1e-11 * pointsScale(simplices.flat())
): { points: number[][]; cells: number[][] } {
  const points: number[][] = [];
  const grid = new Map<string, number[]>();
  const cell = Math.max(tol * 4, 1e-300);
  const id = (p: readonly number[]): number => {
    const k = p.map((x) => Math.floor(x / cell));
    const n = 3 ** p.length;
    for (let c = 0; c < n; c++) {
      let r = c;
      const key = k
        .map((x) => {
          const o = (r % 3) - 1;
          r = Math.floor(r / 3);
          return x + o;
        })
        .join(',');
      for (const i of grid.get(key) ?? []) if (vecDist(points[i], p) <= tol) return i;
    }
    points.push(p.slice());
    const key = k.join(',');
    const l = grid.get(key);
    if (l) l.push(points.length - 1);
    else grid.set(key, [points.length - 1]);
    return points.length - 1;
  };
  const cells = simplices.map((s) => s.map(id)).filter((c) => new Set(c).size === c.length);
  return { points, cells };
}

/** Farthest point of a bounded region from `p`. */
export function modelFarthest(m: RegionModel, p: readonly number[]): number[] {
  if (m.dim === -Infinity) throw new RangeError('the empty region has no farthest point');
  if (!m.bounded) throw new RangeError('an unbounded region has no farthest point');
  if (m.smooth?.farthest !== undefined) return m.smooth.farthest(p);
  const pts = plPoints(modelPl(m));
  return pts.reduce((b, q) => (vecDist(q, p) > vecDist(b, p) ? q : b)).slice();
}

/** Point of a bounded region that maximizes `dir . x`. */
export function modelSupport(m: RegionModel, dir: readonly number[]): number[] {
  if (!m.bounded || m.dim === -Infinity)
    throw new RangeError('support needs a bounded non-empty region');
  if (m.smooth?.support !== undefined) return m.smooth.support(dir);
  const pts = plPoints(modelPl(m));
  return pts.reduce((b, q) => (vecDot(q, dir) > vecDot(b, dir) ? q : b)).slice();
}

/** Integral of `f` over a chart with a tensor Gauss-Legendre rule. */
export function integrateChart(
  chart: RegionChart,
  f: (x: readonly number[]) => number,
  nodes: number
): number {
  const rule = unitGaussRule(nodes);
  const k = chart.domain.length;
  let sum = 0;
  const u = new Array<number>(k);
  const rec = (i: number, w: number): void => {
    if (i === k) {
      sum += w * chart.density(u) * f(chart.map(u));
      return;
    }
    const [a, b] = chart.domain[i];
    for (let j = 0; j < nodes; j++) {
      u[i] = a + (b - a) * rule.nodes[j];
      rec(i + 1, w * rule.weights[j] * (b - a));
    }
  };
  rec(0, 1);
  return sum;
}

/** Monomial moment `integral of prod x_i^{k_i}` over a bounded region. */
export function modelMoment(m: RegionModel, powers: readonly number[]): number {
  if (m.dim === -Infinity) return 0;
  if (!m.bounded) throw new RangeError('moments need a bounded region');
  if (m.pl !== null) return plMoment(m.pl, powers);
  if (m.moment !== undefined) return m.moment(powers);
  if (m.smooth !== null && m.smooth.charts.length > 0) {
    const f = (x: readonly number[]): number => powers.reduce((s, k, i) => s * x[i] ** k, 1);
    const deg = powers.reduce((s, k) => s + k, 0);
    return m.smooth.charts.reduce(
      (s, c) => s + integrateChart(c, f, Math.min(48, 26 + 2 * deg)),
      0
    );
  }
  return plMoment(modelPl(m), powers);
}

/** Measure and centroid of a bounded region. */
export function modelCentroid(m: RegionModel): { measure: number; centroid: number[] } {
  const zero = new Array<number>(m.emb).fill(0);
  const measure = modelMoment(m, zero);
  if (!(measure > 0)) throw new RangeError('the region has no positive measure');
  const centroid = zero.map(
    (_, i) =>
      modelMoment(
        m,
        zero.map((_u, j) => (i === j ? 1 : 0))
      ) / measure
  );
  return { measure, centroid };
}

/** Patches whose union contains the boundary (or the whole set, below full dimension). */
export function extremeCharts(m: RegionModel): RegionChart[] {
  if (m.smooth === null) return [];
  return m.dim === m.emb ? m.smooth.boundaryCharts : m.smooth.charts;
}

/**
 * Maximum of a continuous function over a region, over every point that can carry an
 * extremum: vertices of simplices subdivided on a grid, or curved charts.
 */
export function maximizeOverRegion(
  m: RegionModel,
  f: (x: readonly number[]) => number,
  boundaryOnly: boolean
): { point: number[]; value: number } {
  let point: number[] = [];
  let value = -Infinity;
  const take = (x: number[], v: number): void => {
    if (v > value) {
      value = v;
      point = x;
    }
  };
  const smooth = m.smooth;
  if (smooth !== null) {
    const charts = boundaryOnly ? extremeCharts(m) : smooth.charts;
    if (charts.length > 0) {
      for (const c of charts) {
        const per = c.domain.length === 1 ? 129 : c.domain.length === 2 ? 25 : 11;
        const r = maximizeOnBox((u) => f(c.map(u)), c.domain, per);
        take(c.map(r.u), r.value);
      }
      return { point, value };
    }
  }
  const pl = modelPl(m);
  const cells: number[][][] =
    boundaryOnly || !pl.solid ? pl.simplices : pl.tiles().flatMap((c) => tileSimplices(c));
  const scored = cells.map((s) => ({ s, v: Math.max(...s.map(f)) })).sort((a, b) => b.v - a.v);
  for (const { s } of scored.slice(0, 200)) {
    const k = s.length - 1;
    // Collapsed coordinates send the unit box onto the simplex.
    const map = (u: readonly number[]): number[] => {
      let rest = 1;
      let q = new Array<number>(s[0].length).fill(0);
      for (let i = 0; i < k; i++) {
        q = vecAxpy(q, rest * (1 - u[i]), s[i]);
        rest *= u[i];
      }
      return vecAxpy(q, rest, s[k]);
    };
    const dom = Array.from({ length: k }, (): [number, number] => [0, 1]);
    const r = maximizeOnBox((u) => f(map(u)), dom, k <= 1 ? 17 : k === 2 ? 9 : 5, 3);
    take(map(r.u), r.value);
  }
  return { point, value };
}

function tileSimplices(c: ConvexCell): number[][][] {
  const o = cellPoints(c)[0];
  if (c.dim <= 2)
    return c.dim === 2
      ? c.faces[0].slice(2).map((p, i) => [o, c.faces[0][i + 1], p])
      : [c.faces[0]];
  return c.faces.flatMap((f) =>
    f.includes(o) ? [] : f.slice(2).map((p, i) => [o, f[0], f[i + 1], p])
  );
}
