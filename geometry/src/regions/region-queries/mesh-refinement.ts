/**
 * Mesh refinement under a cell-measure bound, a quality goal or a user predicate, the
 * counterparts of the Mathematica options `MaxCellMeasure`, `MeshQualityGoal` and
 * `MeshRefinementFunction`.
 *
 * @packageDocumentation
 */

import type { DiscreteMeshRegionObject } from '../region-types.js';
import { vecDist } from '../region-types.js';
import { embeddedSimplexContent } from './cell-numerics.js';
import {
  cellPoints,
  cellHalfSpaces,
  clipCell,
  cellContent,
  type CellHalfSpace,
  type ConvexCell,
} from './convex-cells.js';
import { shapeQuality } from './mesh-cells.js';
import { buildMesh, isMeshLike, meshComplex, type CellDimension } from './mesh-complex.js';
import {
  chainEdges,
  plPoints,
  pointsScale,
  solidIsConvex,
  solidMembership,
  type PiecewiseLinear,
} from './piecewise-linear.js';
import { refinePlanarDomain, type RefinementCriteria } from './planar-refiner.js';
import {
  indexSimplices,
  modelPl,
  splitMeshCell,
  toRegionModel,
  type RegionInput,
  type RegionModel,
} from './region-model.js';

/** Options of {@link refineMesh} and {@link remesh}. */
export interface MeshRefinementOptions {
  /** Upper bound of the measure of every top-dimensional cell. */
  maxCellMeasure?: number;
  /** Lower bound of the {@link meshCellQuality} of every top-dimensional cell, in `[0, 1)`. */
  meshQualityGoal?: number;
  /** Predicate `(vertices, measure) => boolean`; cells for which it is `true` are refined. */
  meshRefinementFunction?: (vertices: number[][], measure: number) => boolean;
  /** Give up with a `RangeError` beyond this number of cells (default `100000`). */
  maxCells?: number;
}

/** Validates refinement options. */
export function refinementCriteria(fn: string, opts: MeshRefinementOptions): RefinementCriteria {
  if (typeof opts !== 'object' || opts === null)
    throw new TypeError(`${fn}: options must be an object`);
  const { maxCellMeasure: m, meshQualityGoal: q, meshRefinementFunction: f } = opts;
  if (m !== undefined && typeof m !== 'number')
    throw new TypeError(`${fn}: maxCellMeasure must be a number`);
  if (m !== undefined && !(m > 0))
    throw new RangeError(`${fn}: maxCellMeasure must be > 0, got ${m}`);
  if (q !== undefined && typeof q !== 'number')
    throw new TypeError(`${fn}: meshQualityGoal must be a number`);
  if (q !== undefined && !(q >= 0 && q < 1)) {
    throw new RangeError(`${fn}: meshQualityGoal must be in [0, 1), got ${q}`);
  }
  if (f !== undefined && typeof f !== 'function') {
    throw new TypeError(`${fn}: meshRefinementFunction must be a function`);
  }
  const maxCells = opts.maxCells ?? 100000;
  if (!Number.isInteger(maxCells) || maxCells < 1) {
    throw new RangeError(`${fn}: maxCells must be a positive integer`);
  }
  return {
    maxCells,
    ...(m !== undefined && m !== Infinity ? { maxMeasure: m } : {}),
    ...(q !== undefined && q > 0 ? { quality: q } : {}),
    ...(f !== undefined ? { refine: f } : {}),
  };
}

/** Refines the triangles of a planar solid with Ruppert's algorithm. */
export function refinePlanarPl(
  pl: PiecewiseLinear,
  extraPoints: readonly number[][],
  crit: RefinementCriteria
): { points: number[][]; cells: number[][] } {
  const rings = chainEdges(pl.simplices);
  const points: number[][] = [];
  const segs: [number, number][] = [];
  for (const r of rings) {
    const o = points.length;
    r.forEach((p, i) => {
      points.push(p);
      segs.push([o + i, o + ((i + 1) % r.length)]);
    });
  }
  const tol = 1e-12 * pointsScale(points);
  return refinePlanarDomain([...points, ...extraPoints], segs, solidMembership(pl, tol), crit);
}

/**
 * Conforming longest-edge bisection of a simplicial complex: every marked simplex is
 * bisected until no simplex is marked.
 */
export function bisectSimplices(
  pointsIn: readonly number[][],
  cellsIn: readonly (readonly number[])[],
  isBad: (coords: number[][]) => boolean,
  maxCells: number
): { points: number[][]; cells: number[][] } {
  const points = pointsIn.map((p) => p.slice());
  const cells: (number[] | null)[] = [];
  const byEdge = new Map<string, Set<number>>();
  const key = (a: number, b: number): string => (a < b ? `${a},${b}` : `${b},${a}`);
  let alive = 0;
  const each = (c: readonly number[], f: (k: string) => void): void => {
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) f(key(c[i], c[j]));
  };
  const add = (c: number[]): number => {
    const id = cells.push(c) - 1;
    each(c, (k) => {
      const s = byEdge.get(k);
      if (s) s.add(id);
      else byEdge.set(k, new Set([id]));
    });
    alive++;
    return id;
  };
  const drop = (id: number): void => {
    each(cells[id] as number[], (k) => byEdge.get(k)?.delete(id));
    cells[id] = null;
    alive--;
  };
  const longest = (c: readonly number[]): { a: number; b: number; len: number; k: string } => {
    let best = { a: c[0], b: c[1], len: -1, k: '' };
    for (let i = 0; i < c.length; i++) {
      for (let j = i + 1; j < c.length; j++) {
        const a = Math.min(c[i], c[j]);
        const b = Math.max(c[i], c[j]);
        const len = vecDist(points[a], points[b]);
        const k = `${a},${b}`;
        // Ties resolve by the edge name, so every simplex around an edge agrees.
        if (len > best.len * (1 + 1e-14) || (len >= best.len * (1 - 1e-14) && k > best.k)) {
          best = { a, b, len: Math.max(len, best.len), k };
        }
      }
    }
    return best;
  };
  cellsIn.forEach((c) => add(c.slice()));
  const stack: { id: number; forced: boolean }[] = cells.map((_, id) => ({ id, forced: false }));
  while (stack.length > 0) {
    const { id, forced } = stack.pop() as { id: number; forced: boolean };
    const c = cells[id];
    if (c === null || c === undefined) continue;
    if (!forced && !isBad(c.map((i) => points[i]))) continue;
    if (alive > maxCells) {
      throw new RangeError(
        `mesh refinement: the criteria need more than ${maxCells} cells; relax them or raise maxCells`
      );
    }
    const e = longest(c);
    const star = [...(byEdge.get(e.k) ?? [])];
    const blocker = star.find((s) => longest(cells[s] as number[]).k !== e.k);
    if (blocker !== undefined) {
      stack.push({ id, forced }, { id: blocker, forced: true });
      continue;
    }
    const mid = points.push(points[e.a].map((x, i) => 0.5 * (x + points[e.b][i]))) - 1;
    for (const s of star) {
      const v = cells[s] as number[];
      drop(s);
      for (const out of [e.a, e.b]) {
        stack.push({ id: add(v.map((x) => (x === out ? mid : x))), forced: false });
      }
    }
  }
  return { points, cells: cells.filter((c): c is number[] => c !== null) };
}

/** Improves the worst tetrahedra by moving interior vertices to better positions. */
function smoothTets(points: number[][], cells: readonly number[][], goal: number): void {
  const star = new Map<number, number[]>();
  cells.forEach((c, i) => c.forEach((v) => star.set(v, [...(star.get(v) ?? []), i])));
  const faces = new Map<string, { f: number[]; n: number }>();
  for (const c of cells) {
    for (let i = 0; i < 4; i++) {
      const f = c.filter((_, j) => j !== i);
      const k = f
        .slice()
        .sort((a, b) => a - b)
        .join(',');
      const e = faces.get(k);
      if (e) e.n++;
      else faces.set(k, { f, n: 1 });
    }
  }
  const locked = new Set([...faces.values()].filter((e) => e.n === 1).flatMap((e) => e.f));
  const sign = (c: readonly number[]): number => {
    const [a, b, d, e] = c.map((i) => points[i]);
    const u = b.map((x, i) => x - a[i]);
    const v = d.map((x, i) => x - a[i]);
    const w = e.map((x, i) => x - a[i]);
    return Math.sign(
      u[0] * (v[1] * w[2] - v[2] * w[1]) -
        u[1] * (v[0] * w[2] - v[2] * w[0]) +
        u[2] * (v[0] * w[1] - v[1] * w[0])
    );
  };
  const signs = cells.map(sign);
  const worst = (ids: readonly number[]): number =>
    Math.min(
      ...ids.map((i) =>
        sign(cells[i]) === signs[i]
          ? shapeQuality(
              cells[i].map((v) => points[v]),
              3
            )
          : -1
      )
    );
  for (let sweep = 0; sweep < 60; sweep++) {
    let moved = false;
    for (const [v, ids] of star) {
      if (locked.has(v)) continue;
      const q0 = worst(ids);
      if (q0 >= goal) continue;
      const old = points[v];
      const nb = [...new Set(ids.flatMap((i) => cells[i]))].filter((x) => x !== v);
      const g = old.map((_, k) => nb.reduce((s, x) => s + points[x][k], 0) / nb.length);
      let best = old;
      let bq = q0;
      const step = Math.max(...nb.map((x) => vecDist(points[x], old))) * 0.5 ** (1 + (sweep % 8));
      const cands = [
        g,
        old.map((x, k) => 0.5 * (x + g[k])),
        ...[0, 1, 2].flatMap((k) =>
          [1, -1].map((s) => old.map((x, j) => (j === k ? x + s * step : x)))
        ),
      ];
      for (const c of cands) {
        points[v] = c;
        const q = worst(ids);
        if (q > bq) {
          bq = q;
          best = c;
        }
      }
      points[v] = best;
      if (best !== old) moved = true;
    }
    if (!moved && sweep >= 8) break;
  }
}

/** Conforming tetrahedra of a piecewise-linear solid in 3-D without interior corners. */
export function tetrahedralizeSolid(pl: PiecewiseLinear): {
  points: number[][];
  cells: number[][];
} {
  const scale = pointsScale(plPoints(pl));
  const tol = 1e-11 * scale;
  if (solidIsConvex(pl)) {
    const { points, cells } = indexSimplices(pl.simplices);
    const c = [0, 1, 2].map((k) => points.reduce((s, p) => s + p[k], 0) / points.length);
    const apex = points.push(c) - 1;
    return { points, cells: cells.map((f) => [...f, apex]) };
  }
  // Cutting every convex piece by every facet plane makes the pieces meet face to face.
  const planes: CellHalfSpace[] = [];
  for (const f of pl.simplices) {
    const [h] = cellHalfSpaces({ dim: 2, faces: [f] });
    const known = planes.some((q) => {
      const s = q.normal.reduce((t, x, i) => t + x * h.normal[i], 0);
      return (
        Math.abs(Math.abs(s) - 1) < 1e-12 &&
        Math.abs(q.offset - Math.sign(s) * h.offset) <= 10 * tol
      );
    });
    if (!known) planes.push(h);
  }
  if (planes.length > 60) {
    throw new RangeError(
      `mesh refinement: a non-convex polyhedron with ${planes.length} face planes is not supported (at most 60); pass a tetrahedral mesh`
    );
  }
  let cells: ConvexCell[] = pl.tiles();
  for (const h of planes) {
    const flip = { normal: h.normal.map((x) => -x), offset: -h.offset };
    cells = cells.flatMap((c) =>
      [clipCell(c, h, tol), clipCell(c, flip, tol)].filter(
        (x): x is ConvexCell => x !== null && cellContent(x) > 1e-13 * scale ** 3
      )
    );
  }
  // Fan every face from its smallest vertex so that both sides agree, then cone to the centre.
  const loops = cells.map((c) => c.faces);
  const { points, cells: ids } = indexSimplices(
    loops.flat(2).map((p) => [p]),
    10 * tol
  );
  const tets: number[][] = [];
  let cursor = 0;
  for (const c of cells) {
    const pts = cellPoints(c);
    const centre =
      points.push([0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / pts.length)) - 1;
    for (const f of c.faces) {
      const raw = f.map(() => ids[cursor++][0]);
      const loop = raw.filter((v, i) => v !== raw[(i + 1) % raw.length]);
      if (loop.length < 3) continue;
      const s = loop.indexOf(Math.min(...loop));
      const l = [...loop.slice(s), ...loop.slice(0, s)];
      for (let i = 1; i + 1 < l.length; i++) tets.push([l[0], l[i], l[i + 1], centre]);
    }
  }
  return { points, cells: tets };
}

/** Marks simplices that violate the measure bound or the refinement predicate. */
export function boundOf(crit: RefinementCriteria): (c: number[][]) => boolean {
  return (c) => {
    if (crit.maxMeasure === undefined && crit.refine === undefined) return false;
    const m = embeddedSimplexContent(c);
    if (crit.maxMeasure !== undefined && m > crit.maxMeasure * (1 + 1e-12)) return true;
    return (
      crit.refine !== undefined &&
      crit.refine(
        c.map((p) => p.slice()),
        m
      )
    );
  };
}

/** Simplicial cells of a region: its own mesh cells, or a mesh built from its geometry. */
function startingMesh(
  fn: string,
  region: RegionInput,
  m: RegionModel
): { points: number[][]; cells: number[][]; dim: number; emb: number } {
  if (isMeshLike(region)) {
    const cx = meshComplex(fn, region);
    if (!(cx.dim === 2 && cx.emb === 3 && m.dim === 3) && cx.dim >= 1) {
      return {
        points: cx.points.map((p) => p.slice()),
        cells: cx.cells[cx.dim].flatMap((c) => splitMeshCell(cx.points, cx.dim, c)),
        dim: cx.dim,
        emb: cx.emb,
      };
    }
  }
  const pl = modelPl(m);
  if (pl.solid && pl.emb === 3) return { ...tetrahedralizeSolid(pl), dim: 3, emb: 3 };
  if (pl.solid) {
    const r = refinePlanarPl(pl, [], { maxCells: 1e6 });
    return { ...r, dim: 2, emb: 2 };
  }
  return { ...indexSimplices(pl.simplices), dim: pl.dim, emb: pl.emb };
}

/**
 * Refines a mesh, or meshes and refines a bounded region.
 *
 * Planar meshes use Ruppert's Delaunay refinement, which keeps the boundary exactly and
 * reaches every quality goal up to about `0.41` (min angle 20.7 degrees) and usually up to
 * `0.6`. A corner of the input that is sharper than the goal allows keeps its angle, so the
 * cells in that corner can miss the goal. Tetrahedral meshes, surface meshes and curves use conforming longest-edge
 * bisection; a quality goal is then met by moving interior vertices.
 *
 * @param region - Mesh, polygon, polyhedron or other bounded region
 * @param opts - Measure bound, quality goal, refinement predicate and cell limit
 * @returns Mesh region whose top-dimensional cells meet every criterion, except for a quality
 *   goal in sharp input corners
 * @throws RangeError when the criteria cannot be met
 */
export function refineMesh(
  region: RegionInput,
  opts: MeshRefinementOptions = {}
): DiscreteMeshRegionObject {
  const fn = 'refineMesh';
  const crit = refinementCriteria(fn, opts);
  const m = toRegionModel(fn, region);
  if (!m.bounded) throw new RangeError(`${fn}: expected a bounded region`);
  if (m.dim < 1) throw new RangeError(`${fn}: expected a region of dimension >= 1`);
  const start = startingMesh(fn, region, m);
  if (start.dim === 2 && start.emb === 2) {
    return meshOf(refinePlanarPl(modelPl(m), isMeshLike(region) ? start.points : [], crit), 2, 2);
  }
  return refineSimplices(fn, start, crit);
}

/** Refines a simplicial complex by bisection, then smooths tetrahedra towards a quality goal. */
export function refineSimplices(
  fn: string,
  start: { points: number[][]; cells: number[][]; dim: number; emb: number },
  crit: RefinementCriteria
): DiscreteMeshRegionObject {
  const r = bisectSimplices(start.points, start.cells, boundOf(crit), crit.maxCells);
  if (crit.quality !== undefined && start.dim > 1) {
    if (start.dim === 3) smoothTets(r.points, r.cells, crit.quality);
    requireQuality(fn, r, start.dim, crit.quality);
  }
  return meshOf(r, start.dim, start.emb);
}

/** Throws when a cell misses the quality goal. */
export function requireQuality(
  fn: string,
  r: { points: number[][]; cells: number[][] },
  dim: number,
  goal: number
): void {
  const q = r.cells.reduce(
    (s, c) =>
      Math.min(
        s,
        shapeQuality(
          c.map((i) => r.points[i]),
          dim
        )
      ),
    1
  );
  if (q < goal) {
    throw new RangeError(
      `${fn}: the quality goal ${goal} was not reached (worst cell ${q.toPrecision(3)}); lower the goal or use a smaller maxCellMeasure`
    );
  }
}

function meshOf(
  r: { points: number[][]; cells: number[][] },
  dim: number,
  emb: number
): DiscreteMeshRegionObject {
  return buildMesh(r.points, dim as CellDimension, r.cells, emb);
}

/**
 * Refines a mesh until every top-dimensional cell reaches a quality goal, the
 * counterpart of the Mathematica option `MeshQualityGoal`; see {@link refineMesh} for sharp
 * input corners.
 *
 * @param mesh - Mesh or bounded region
 * @param goal - Smallest allowed {@link meshCellQuality}, in `[0, 1)`
 * @param opts - Further refinement options
 */
export function meshQualityGoal(
  mesh: RegionInput,
  goal: number,
  opts: Omit<MeshRefinementOptions, 'meshQualityGoal'> = {}
): DiscreteMeshRegionObject {
  if (typeof goal !== 'number') throw new TypeError('meshQualityGoal: goal must be a number');
  return refineMesh(mesh, { ...opts, meshQualityGoal: goal });
}

/**
 * Refines a mesh where a predicate asks for it, the counterpart of the Mathematica
 * option `MeshRefinementFunction`.
 *
 * @param mesh - Mesh or bounded region
 * @param refine - Predicate `(vertices, measure) => boolean`; `true` refines the cell
 * @param opts - Further refinement options
 */
export function meshRefinementFunction(
  mesh: RegionInput,
  refine: (vertices: number[][], measure: number) => boolean,
  opts: Omit<MeshRefinementOptions, 'meshRefinementFunction'> = {}
): DiscreteMeshRegionObject {
  if (typeof refine !== 'function') {
    throw new TypeError(
      'meshRefinementFunction: expected a function (vertices, measure) => boolean'
    );
  }
  return refineMesh(mesh, { ...opts, meshRefinementFunction: refine });
}
