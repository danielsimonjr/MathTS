/**
 * Structure of polygons and polyhedra, matching Mathematica `OuterPolygon`,
 * `OuterPolyhedron`, `PolygonCoordinates`, `PolyhedronCoordinates`,
 * `PolyhedronDecomposition`, `PolyhedronGenus`, `SimplePolygonQ`, `SimplePolyhedronQ` and
 * `RipleyRassonRegion`.
 *
 * @packageDocumentation
 */

import { Polyshape } from '../../polyshape/polyshape.js';
import { ringSelfIntersects } from '../../polyshape/polygon-boolean.js';
import { createPolyhedronRegion } from '../meshes-polyhedra.js';
import { makePolygonRegion } from '../triangles-spheres-predicates.js';
import {
  isRegion,
  orthonormalBasis,
  regionPolygonSignedArea,
  toPoints,
  vecDist,
  vecNorm,
  type GeometricRegionSpec,
  type SolidPolyhedronRegionObject,
} from '../region-types.js';
import { nearestOnSimplex, simplexMonomialMoment, vecSub } from './cell-numerics.js';
import {
  boxesMeet,
  cellContent,
  cellHalfSpaces,
  cellPoints,
  cellSimplices,
  intersectCell,
  pointsBox,
  type ConvexCell,
} from './convex-cells.js';
import { regionFromPl } from './derived-region.js';
import {
  chainEdges,
  hullSolid,
  mergedHullFaces,
  orientSurface,
  plPoints,
  pointsScale,
  solidFromBoundary,
  type PiecewiseLinear,
} from './piecewise-linear.js';
import {
  attachRegionModel,
  facesToPl,
  indexSimplices,
  modelCentroid,
  plModel,
  toRegionModel,
  type RegionInput,
} from './region-model.js';

/** Polygon given as a region or as the vertex list of one ring. */
export type PolygonInput = RegionInput | readonly (readonly number[])[];

/** Polyhedron given as a region or as vertices and faces. */
export type PolyhedronInput =
  | RegionInput
  | {
      readonly vertices: readonly (readonly number[])[];
      readonly faces: readonly (readonly number[])[];
    };

function isRing(p: PolygonInput): p is readonly (readonly number[])[] {
  return Array.isArray(p);
}

function polygonPlOf(fn: string, p: PolygonInput): PiecewiseLinear {
  const m = toRegionModel(fn, isRing(p) ? makePolygonRegion(toPoints(fn, p, 2)) : p);
  if (m.pl === null || !m.pl.solid || m.emb !== 2) {
    throw new TypeError(`${fn}: expected a polygon with straight edges`);
  }
  if (m.pl.simplices.length < 3) throw new RangeError(`${fn}: the polygon has no interior`);
  return m.pl;
}

function polyhedronPlOf(fn: string, p: PolyhedronInput): PiecewiseLinear {
  if (typeof p === 'object' && p !== null && !isRegion(p) && 'faces' in p) {
    return facesToPl(toPoints(fn, p.vertices, 3), p.faces);
  }
  const m = toRegionModel(fn, p);
  if (m.pl === null || !m.pl.solid || m.emb !== 3) {
    throw new TypeError(`${fn}: expected a polyhedron with flat faces`);
  }
  return m.pl;
}

/** Stored vertex lists of a polygon: outer ring first, then holes. */
function storedRings(fn: string, p: PolygonInput): number[][][] | null {
  if (isRing(p)) return [toPoints(fn, p, 2)];
  if (p instanceof Polyshape || typeof p !== 'object' || p === null) return null;
  if (!('vertices' in p) || 'faces' in p || 'cells' in p) return null;
  const outer = toPoints(fn, p.vertices, 2);
  const holes: unknown = 'holes' in p ? p.holes : [];
  return [outer, ...(Array.isArray(holes) ? holes.map((h: unknown) => toPoints(fn, h, 2)) : [])];
}

/**
 * Polygon with every hole filled, matching Mathematica `OuterPolygon`.
 *
 * @param polygon - Polygon region or ring
 * @returns A polygon, or a mesh region when the polygon has several outer rings
 */
export function outerPolygon(polygon: PolygonInput): GeometricRegionSpec {
  const pl = polygonPlOf('outerPolygon', polygon);
  const outer = chainEdges(pl.simplices).filter((r) => regionPolygonSignedArea(r) > 0);
  if (outer.length === 1) return makePolygonRegion(outer[0]);
  // Islands inside a filled hole disappear.
  const top = outer.filter((r) => !outer.some((o) => o !== r && ringHolds(o, r[0])));
  const edges = top.flatMap((r) => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  return regionFromPl(solidFromBoundary(edges));
}

function ringHolds(ring: readonly number[][], p: readonly number[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (
      a[1] > p[1] !== b[1] > p[1] &&
      p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/** Shells of a polyhedral surface: index triangles per connected component. */
function shells(pl: PiecewiseLinear): { points: number[][]; parts: number[][][]; closed: boolean } {
  const { points, cells } = indexSimplices(pl.simplices);
  const o = orientSurface(points, cells);
  const parts: number[][][] = [];
  o.component.forEach((c, i) => (parts[c] ??= []).push(o.triangles[i]));
  return { points, parts, closed: o.closed && o.orientable };
}

/**
 * Polyhedron with every cavity filled, matching Mathematica `OuterPolyhedron`.
 *
 * @param polyhedron - Polyhedron region or `{ vertices, faces }`
 */
export function outerPolyhedron(polyhedron: PolyhedronInput): GeometricRegionSpec {
  const fn = 'outerPolyhedron';
  const pl = polyhedronPlOf(fn, polyhedron);
  const { points, parts, closed } = shells(pl);
  if (!closed) throw new RangeError(`${fn}: the surface is not a closed orientable polyhedron`);
  const zero = [0, 0, 0];
  const solids = parts.map((t) => t.map((f) => f.map((i) => points[i])));
  const volume = solids.map((s) => s.reduce((v, f) => v + signedTetra(f, zero), 0));
  const outer = solids.filter((_, i) => volume[i] > 0);
  const models = outer.map((s) => plModel('polyhedron', solidFromBoundary(s)));
  const top = outer.filter((s, i) => !models.some((m, j) => j !== i && m.contains(s[0][0])));
  return regionFromPl(solidFromBoundary(top.flat()));
}

function signedTetra(f: readonly number[][], o: readonly number[]): number {
  const v = simplexMonomialMoment([o.slice(), ...f], [0, 0, 0]);
  const [a, b, c] = f;
  const det =
    a[0] * (b[1] * c[2] - b[2] * c[1]) -
    a[1] * (b[0] * c[2] - b[2] * c[0]) +
    a[2] * (b[0] * c[1] - b[1] * c[0]);
  return det < 0 ? -v : v;
}

/**
 * Vertex coordinates of a polygon, matching Mathematica `PolygonCoordinates`: the outer
 * ring first, then the holes, as they are stored.
 *
 * @param polygon - Polygon region or ring
 */
export function polygonCoordinates(polygon: PolygonInput): number[][] {
  const fn = 'polygonCoordinates';
  const rings = storedRings(fn, polygon);
  return rings !== null ? rings.flat() : chainEdges(polygonPlOf(fn, polygon).simplices).flat();
}

/**
 * Vertex coordinates of a polyhedron, matching Mathematica `PolyhedronCoordinates`: the
 * vertices that the faces use, in their stored order.
 *
 * @param polyhedron - Polyhedron region or `{ vertices, faces }`
 */
export function polyhedronCoordinates(polyhedron: PolyhedronInput): number[][] {
  const fn = 'polyhedronCoordinates';
  if (
    typeof polyhedron === 'object' &&
    polyhedron !== null &&
    'faces' in polyhedron &&
    'vertices' in polyhedron
  ) {
    const v = toPoints(fn, polyhedron.vertices as number[][], 3);
    const used = new Set((polyhedron.faces as number[][]).flat());
    return v.filter((_, i) => used.has(i));
  }
  return indexSimplices(polyhedronPlOf(fn, polyhedron).simplices).points;
}

/** Options of {@link polyhedronDecomposition}. */
export interface PolyhedronDecompositionOptions {
  /** `'convex'` (default) for few convex polyhedra, `'simplex'` for tetrahedra. */
  method?: 'convex' | 'simplex';
}

/**
 * Splits a polyhedron into convex polyhedra with disjoint interiors, matching Mathematica
 * `PolyhedronDecomposition`.
 *
 * The planes of the faces cut the solid (binary space partition); pieces whose union is
 * convex are then merged greedily. The number of pieces is therefore small but not proven
 * minimal, which would be NP-hard.
 *
 * @param polyhedron - Polyhedron region or `{ vertices, faces }`
 * @param opts - Kind of pieces
 */
export function polyhedronDecomposition(
  polyhedron: PolyhedronInput,
  opts: PolyhedronDecompositionOptions = {}
): SolidPolyhedronRegionObject[] {
  const fn = 'polyhedronDecomposition';
  const method = opts.method ?? 'convex';
  if (method !== 'convex' && method !== 'simplex') {
    throw new RangeError(`${fn}: method must be 'convex' or 'simplex', got ${String(method)}`);
  }
  const pl = polyhedronPlOf(fn, polyhedron);
  const scale = pointsScale(plPoints(pl));
  const least = 1e-12 * scale ** 3;
  const cells = pl.tiles().filter((c) => cellContent(c) > least);
  if (method === 'simplex') {
    return cells
      .flatMap(cellSimplices)
      .filter((s) => simplexMonomialMoment(s, [0, 0, 0]) > least)
      .map((s) => hullPolyhedron(s, scale));
  }
  return mergeConvex(
    cells.map((c) => uniquePoints(cellPoints(c), scale)),
    scale
  ).map((p) => hullPolyhedron(p, scale));
}

function uniquePoints(pts: readonly number[][], scale: number): number[][] {
  const out: number[][] = [];
  for (const p of pts) if (!out.some((q) => vecDist(p, q) <= 1e-10 * scale)) out.push(p);
  return out;
}

function hullVolume(pts: readonly number[][]): number {
  const o = pts[0];
  return hullSolid(pts).simplices.reduce(
    (s, f) => s + simplexMonomialMoment([o, ...f], [0, 0, 0]),
    0
  );
}

/** Merges convex point sets while the hull of a pair has the volume of both parts. */
function mergeConvex(parts: number[][][], scale: number): number[][][] {
  const list = parts.map((p) => ({ p, v: hullVolume(p), box: pointsBox(p) }));
  let changed = true;
  while (changed) {
    changed = false;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (!boxesMeet(list[i].box, list[j].box, 1e-10 * scale)) continue;
        const p = uniquePoints([...list[i].p, ...list[j].p], scale);
        const v = hullVolume(p);
        if (v > (list[i].v + list[j].v) * (1 + 1e-10)) continue;
        const used = new Set(mergedHullFaces(p).flat());
        const q = p.filter((_, k) => used.has(k));
        list[i] = { p: q, v, box: pointsBox(q) };
        list.splice(j, 1);
        j = i;
        changed = true;
      }
    }
  }
  return list.map((e) => e.p);
}

/** Convex polyhedron region with merged polygonal faces and no redundant vertices. */
export function hullPolyhedron(
  input: readonly number[][],
  scale: number
): SolidPolyhedronRegionObject {
  const pts = uniquePoints(input, scale);
  const hull = hullSolid(pts);
  const outward = mergedHullFaces(pts).map((f) => dropCollinear(f, pts));
  const count = new Map<number, number>();
  for (const f of outward) for (const i of f) count.set(i, (count.get(i) ?? 0) + 1);
  const ids = [...count.keys()].sort((a, b) => a - b);
  const at = new Map(ids.map((i, k) => [i, k]));
  const reg = createPolyhedronRegion(
    ids.map((i) => pts[i].slice()),
    outward.map((f) => f.map((i) => at.get(i) as number))
  );
  attachRegionModel(reg, plModel('polyhedron', hull, true));
  return reg;
}

function dropCollinear(f: readonly number[], pts: readonly number[][]): number[] {
  return f.filter((i, k) => {
    const [a, b] = [pts[f[(k + f.length - 1) % f.length]], pts[f[(k + 1) % f.length]]];
    return vecDist(pts[i], nearestOnSimplex(pts[i], [a, b])) > 1e-10 * vecDist(a, b);
  });
}

/**
 * Genus of a polyhedron, matching Mathematica `PolyhedronGenus`: the number of handles,
 * `sum (1 - chi / 2)` over the boundary shells.
 *
 * @param polyhedron - Closed polyhedron region or `{ vertices, faces }`
 */
export function polyhedronGenus(polyhedron: PolyhedronInput): number {
  const fn = 'polyhedronGenus';
  const { parts, closed } = shells(polyhedronPlOf(fn, polyhedron));
  if (!closed) throw new RangeError(`${fn}: the surface is not a closed orientable polyhedron`);
  return parts.reduce((g, t) => g + 1 - surfaceEuler(t) / 2, 0);
}

/** Euler characteristic of an index triangle surface, with pinched vertices split. */
function surfaceEuler(tris: readonly number[][]): number {
  let corners = 0;
  const fans = new Map<number, number[][]>();
  for (const t of tris) {
    for (let k = 0; k < 3; k++) {
      const l = fans.get(t[k]) ?? [];
      l.push([t[(k + 1) % 3], t[(k + 2) % 3]]);
      fans.set(t[k], l);
    }
  }
  for (const l of fans.values()) corners += linkLoops(l);
  return corners - (3 * tris.length) / 2 + tris.length;
}

/** Number of closed loops in a vertex link given by directed edges. */
function linkLoops(edges: readonly number[][]): number {
  const next = new Map(edges.map(([a, b]) => [a, b]));
  const seen = new Set<number>();
  let loops = 0;
  for (const s of next.keys()) {
    if (seen.has(s)) continue;
    loops++;
    let cur: number | undefined = s;
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      cur = next.get(cur);
    }
  }
  return loops;
}

/**
 * Whether a polygon is simple, matching Mathematica `SimplePolygonQ`: one ring without
 * holes, self-intersections or repeated vertices, enclosing a positive area.
 *
 * @param polygon - Polygon region or ring; any other region gives `false`
 */
export function simplePolygonQ(polygon: PolygonInput): boolean {
  const fn = 'simplePolygonQ';
  let rings = storedRings(fn, polygon);
  if (rings === null) {
    const m = toRegionModel(fn, polygon);
    if (m.pl === null || !m.pl.solid || m.emb !== 2) return false;
    rings = chainEdges(m.pl.simplices);
  }
  if (rings.length !== 1) return false;
  const r = rings[0].filter((p, i, l) => vecDist(p, l[(i + 1) % l.length]) > 0);
  if (r.length < 3) return false;
  const span = pointsScale(r.map((p) => p.map((x, k) => x - r[0][k])));
  if (Math.abs(regionPolygonSignedArea(r)) <= 1e-14 * span * span) return false;
  if (new Set(r.map((p) => p.join(','))).size !== r.length) return false;
  return !ringSelfIntersects(r);
}

/**
 * Whether a polyhedron is simple, matching Mathematica `SimplePolyhedronQ`: its boundary is
 * a single closed surface of genus 0 that does not touch itself, so the solid is a
 * topological ball.
 *
 * @param polyhedron - Polyhedron region or `{ vertices, faces }`; any other region gives `false`
 */
export function simplePolyhedronQ(polyhedron: PolyhedronInput): boolean {
  const fn = 'simplePolyhedronQ';
  let pl: PiecewiseLinear | null;
  if (
    typeof polyhedron === 'object' &&
    polyhedron !== null &&
    !isRegion(polyhedron) &&
    'faces' in polyhedron
  ) {
    pl = polyhedronPlOf(fn, polyhedron);
  } else {
    const m = toRegionModel(fn, polyhedron);
    pl = m.pl !== null && m.pl.solid && m.emb === 3 ? m.pl : null;
  }
  if (pl === null || pl.simplices.length < 4) return false;
  const { points, parts, closed } = shells(pl);
  if (!closed || parts.length !== 1 || surfaceEuler(parts[0]) !== 2) return false;
  const vertexCount = new Set(parts[0].flat()).size;
  if (vertexCount !== parts[0].length / 2 + 2) return false;
  return !surfaceCrosses(points, parts[0]);
}

/** Whether two triangles of a surface meet outside their common vertices. */
function surfaceCrosses(points: readonly number[][], tris: readonly number[][]): boolean {
  const scale = pointsScale(points);
  const tol = 1e-11 * scale;
  const cells = tris.map((t): ConvexCell => ({ dim: 2, faces: [t.map((i) => points[i])] }));
  const boxes = cells.map((c) => pointsBox(cellPoints(c)));
  const spaces = cells.map((c) => cellHalfSpaces(c));
  for (let i = 0; i < tris.length; i++) {
    for (let j = i + 1; j < tris.length; j++) {
      if (!boxesMeet(boxes[i], boxes[j], tol)) continue;
      const shared = tris[i].filter((v) => tris[j].includes(v)).map((v) => points[v]);
      const hit = intersectCell(cells[i], spaces[j], tol);
      if (hit === null) continue;
      if (shared.length === 0) return true;
      if (cellPoints(hit).some((p) => vecDist(p, nearestOnSimplex(p, shared)) > 1e-7 * scale))
        return true;
    }
  }
  return false;
}

/**
 * Ripley-Rasson estimate of the window that points were drawn from, matching Mathematica
 * `RipleyRassonRegion[pts]`: the convex hull scaled about its centroid by
 * `(1 - v / n)^(-1/d)`, where `v` is the number of hull vertices, which makes the content
 * unbiased under a uniform density.
 *
 * @param points - More than `d + 1` points in 2-D or 3-D that span the space
 * @returns Convex polygon or polyhedron
 */
export function ripleyRassonRegion(points: readonly (readonly number[])[]): GeometricRegionSpec {
  const fn = 'ripleyRassonRegion';
  const pts = toPoints(fn, points);
  const d = pts[0]?.length ?? 0;
  if (d !== 2 && d !== 3) throw new RangeError(`${fn}: expected points in 2-D or 3-D`);
  const scale = pointsScale(pts);
  const spread = pts.map((p) => vecSub(p, pts[0])).sort((a, b) => vecNorm(b) - vecNorm(a));
  if (orthonormalBasis(spread, 1e-12 * scale).length < d) {
    throw new RangeError(`${fn}: the points lie on a common line or plane`);
  }
  const hull = hullSolid(pts);
  const m = plModel('hull', hull, true);
  const corners =
    d === 2
      ? chainEdges(hull.simplices)[0]
      : hullPolyhedron(uniquePoints(plPoints(hull), pointsScale(pts)), pointsScale(pts)).vertices;
  const v = corners.length;
  if (v >= pts.length) {
    throw new RangeError(`${fn}: every point is a hull vertex, so the window cannot be estimated`);
  }
  const f = (1 - v / pts.length) ** (-1 / d);
  const c = modelCentroid(m).centroid;
  const grown = corners.map((p) => p.map((x, i) => c[i] + f * (x - c[i])));
  return d === 2 ? makePolygonRegion(grown) : hullPolyhedron(grown, pointsScale(grown));
}
