/**
 * MATLAB-compatible `AlphaShape` object API for 2-D and 3-D point sets:
 * `AlphaShape`, `alphaSpectrum`, `alphaTriangulation`, `criticalAlpha`,
 * `boundaryFacets`, and `inShape`.
 *
 * Preserves backward compatibility with MathTS's `alphaShape(points, alpha)`
 * inverse-radius parameter (`circumradius <= 1 / alpha`) while providing full
 * object methods and MATLAB circumradius-based `AlphaShape` semantics.
 *
 * @packageDocumentation
 */

import { nativeMatrixRows, type NativeMatrixInput } from '../native-matrix-rows.js';
import { circumcircle } from '../polygons-predicates/circumcircle.js';
import { delaunay } from '../hulls-tessellation/delaunay.js';
import { Delaunay } from '../spatial/delaunay-nd.js';
import { circumsphereND, simplexContent } from '../spatial/quickhull-nd.js';
import { Triangulation, simplexBarycentricFull } from './triangulation.js';

/** Critical alpha selection mode mirroring MATLAB `criticalAlpha`. */
export type CriticalAlphaType = 'all-points' | 'one-region';

function simplexCircumradius(points: readonly (readonly number[])[], s: readonly number[]): number {
  if (s.length === 3 && points[0]!.length === 2) {
    const a = points[s[0]!]!;
    const b = points[s[1]!]!;
    const c = points[s[2]!]!;
    const cc = circumcircle(a.slice(), b.slice(), c.slice());
    if (cc === null) return Infinity;
    return Math.hypot(a[0]! - cc.ux, a[1]! - cc.uy);
  }
  const res = circumsphereND(s.map((vi) => points[vi]!));
  return res === null ? Infinity : res.radius;
}

function boundaryFacetsOfSimplices(simplices: readonly (readonly number[])[]): number[][] {
  const facetCounts = new Map<string, { facet: number[]; count: number }>();
  for (const s of simplices) {
    if (s.length === 3) {
      const pairs: [number, number][] = [
        [s[0]!, s[1]!],
        [s[1]!, s[2]!],
        [s[2]!, s[0]!],
      ];
      for (const [u, v] of pairs) {
        const lo = Math.min(u, v);
        const hi = Math.max(u, v);
        const key = `${lo},${hi}`;
        const cur = facetCounts.get(key);
        if (cur) cur.count += 1;
        else facetCounts.set(key, { facet: [lo, hi], count: 1 });
      }
    } else {
      for (let opp = 0; opp < s.length; opp++) {
        const f: number[] = [];
        for (let k = 0; k < s.length; k++) {
          if (k !== opp) f.push(s[k]!);
        }
        const key = f
          .slice()
          .sort((a, b) => a - b)
          .join(',');
        const cur = facetCounts.get(key);
        if (cur) cur.count += 1;
        else facetCounts.set(key, { facet: f, count: 1 });
      }
    }
  }
  const out: number[][] = [];
  for (const entry of facetCounts.values()) {
    if (entry.count === 1) out.push(entry.facet);
  }
  return out;
}

function countConnectedComponents(simplices: readonly (readonly number[])[]): number {
  if (simplices.length === 0) return 0;
  // Two simplices belong to the same region when they share a vertex (connected component).
  const parent = new Map<number, number>();
  const find = (x: number): number => {
    let r = x;
    while (parent.get(r) !== r) r = parent.get(r)!;
    let cur = x;
    while (cur !== r) {
      const nxt = parent.get(cur)!;
      parent.set(cur, r);
      cur = nxt;
    }
    return r;
  };
  const unite = (a: number, b: number): void => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra, rb);
  };
  for (const s of simplices) {
    for (const v of s) {
      if (!parent.has(v)) parent.set(v, v);
    }
    for (let i = 1; i < s.length; i++) unite(s[0]!, s[i]!);
  }
  const roots = new Set<number>();
  for (const v of parent.keys()) roots.add(find(v));
  return roots.size;
}

function computeAllPointsCriticalRadius(
  nPoints: number,
  allSimplices: readonly (readonly number[])[],
  radii: readonly number[]
): number {
  const minForVertex = new Array<number>(nPoints).fill(Infinity);
  for (let i = 0; i < allSimplices.length; i++) {
    const r = radii[i]!;
    for (const v of allSimplices[i]!) {
      if (r < minForVertex[v]!) minForVertex[v] = r;
    }
  }
  let crit = 0;
  for (const mv of minForVertex) {
    if (mv > crit) crit = mv;
  }
  return crit;
}

function computeOneRegionCriticalRadius(
  nPoints: number,
  allSimplices: readonly (readonly number[])[],
  radii: readonly number[]
): number {
  const uniqueRadii = Array.from(new Set(radii.filter((r) => Number.isFinite(r)))).sort(
    (a, b) => a - b
  );
  const allPtsMin = computeAllPointsCriticalRadius(nPoints, allSimplices, radii);
  for (const cand of uniqueRadii) {
    if (cand < allPtsMin - 1e-14) continue;
    const kept: number[][] = [];
    const seen = new Set<number>();
    for (let i = 0; i < allSimplices.length; i++) {
      if (radii[i]! <= cand + 1e-14) {
        const s = allSimplices[i]!;
        kept.push(s.slice());
        for (const v of s) seen.add(v);
      }
    }
    if (seen.size === nPoints && countConnectedComponents(kept) === 1) {
      return cand;
    }
  }
  return Infinity;
}

/**
 * 2-D or 3-D alpha shape object mirroring MATLAB's `alphaShape`.
 *
 * Keeps all Delaunay simplices whose circumradius is `<= alphaRadius`.
 * Exposes `triangles` (all kept simplices) and `edges` (2-D boundary edges or
 * 3-D boundary faces) for backward compatibility with MathTS's `alphaShape`
 * result shape.
 */
export class AlphaShape {
  /** Kept Delaunay simplices (`triangles` in 2-D, `tetrahedra` in 3-D). */
  public readonly triangles: number[][];
  /** Boundary facets of the alpha shape (edges `[u, v]` in 2-D, triangles `[a, b, c]` in 3-D). */
  public readonly edges: number[][];
  /** Input point coordinates (`n x d`). */
  public readonly points: number[][];
  /** Spatial dimension (`2` or `3`). */
  public readonly dimension: number;
  /** Active circumradius cutoff `R` (simplices with circumradius `<= R` are kept). */
  public readonly alphaRadius: number;

  private readonly allSimplices: number[][];
  private readonly allRadii: number[];

  constructor(pointsInput: NativeMatrixInput<number[][]>, alphaRadius?: number) {
    const raw = nativeMatrixRows(pointsInput);
    if (!Array.isArray(raw) || raw.length === 0) {
      throw new TypeError('AlphaShape: requires a non-empty array of 2-D or 3-D points');
    }
    const dim = raw[0]?.length ?? 0;
    if (dim !== 2 && dim !== 3) {
      throw new RangeError(`AlphaShape: only 2-D and 3-D point sets are supported (got ${dim})`);
    }
    if (
      alphaRadius !== undefined &&
      (typeof alphaRadius !== 'number' || Number.isNaN(alphaRadius) || alphaRadius < 0)
    ) {
      throw new RangeError('AlphaShape: alphaRadius must be a non-negative number');
    }

    const pts = raw.map((p) => p.slice());
    const allSimplices =
      dim === 2 ? delaunay(pts).simplices.map((t) => t.slice()) : new Delaunay(pts).simplices;
    const allRadii = allSimplices.map((s) => simplexCircumradius(pts, s));

    const radius =
      alphaRadius !== undefined
        ? alphaRadius
        : computeAllPointsCriticalRadius(pts.length, allSimplices, allRadii);

    const kept: number[][] = [];
    for (let i = 0; i < allSimplices.length; i++) {
      if (allRadii[i]! <= radius) kept.push(allSimplices[i]!.slice());
    }
    const facets = boundaryFacetsOfSimplices(kept);

    this.points = pts;
    this.dimension = dim;
    this.alphaRadius = radius;
    this.allSimplices = allSimplices;
    this.allRadii = allRadii;
    this.triangles = kept;
    this.edges = facets;
  }

  /**
   * Constructs an {@link AlphaShape} using MathTS's inverse-radius parameter
   * `alpha > 0` (`circumradius <= 1 / alpha`).
   */
  public static fromInverseRadius(
    pointsInput: NativeMatrixInput<number[][]>,
    alpha: number
  ): AlphaShape {
    if (typeof alpha !== 'number' || !(alpha > 0)) {
      throw new Error('alphaShape: alpha must be positive');
    }
    return new AlphaShape(pointsInput, 1 / alpha);
  }

  /**
   * Sorted descending array of unique critical circumradius values
   * `[Infinity, r_max, ..., r_min]` (MATLAB `alphaSpectrum` parity).
   */
  public alphaSpectrum(): number[] {
    const finite = Array.from(new Set(this.allRadii.filter((r) => Number.isFinite(r)))).sort(
      (a, b) => b - a
    );
    return [Infinity, ...finite];
  }

  /** Kept Delaunay simplices of this alpha shape (MATLAB `alphaTriangulation` parity). */
  public alphaTriangulation(): number[][] {
    return this.triangles.map((t) => t.slice());
  }

  /** Boundary facets of this alpha shape (edges in 2-D, triangles in 3-D). */
  public boundaryFacets(): number[][] {
    return this.edges.map((e) => e.slice());
  }

  /**
   * Critical circumradius threshold for `'all-points'` (smallest radius covering
   * every input point) or `'one-region'` (smallest radius producing a single
   * connected component containing all points).
   */
  public criticalAlpha(type: CriticalAlphaType = 'all-points'): number {
    if (type === 'all-points') {
      return computeAllPointsCriticalRadius(this.points.length, this.allSimplices, this.allRadii);
    }
    if (type === 'one-region') {
      return computeOneRegionCriticalRadius(this.points.length, this.allSimplices, this.allRadii);
    }
    throw new RangeError(`criticalAlpha: unknown type "${String(type)}"`);
  }

  /** Number of disconnected regions in the alpha shape. */
  public numRegions(): number {
    return countConnectedComponents(this.triangles);
  }

  /** Tests whether query point(s) lie inside or on the boundary of the alpha shape. */
  public inShape(queryPoint: readonly number[]): boolean;
  public inShape(queryPoints: readonly (readonly number[])[]): boolean[];
  public inShape(query: readonly number[] | readonly (readonly number[])[]): boolean | boolean[] {
    if (!Array.isArray(query) || query.length === 0) {
      throw new TypeError('inShape: query must be a non-empty point or point array');
    }
    const checkOne = (p: readonly number[]): boolean => {
      if (!Array.isArray(p) || p.length !== this.dimension) {
        throw new RangeError(`inShape: expected point of dimension ${this.dimension}`);
      }
      if (!p.every((v) => Number.isFinite(v))) return false;
      for (const s of this.triangles) {
        const b = simplexBarycentricFull(
          s.map((vi) => this.points[vi]!),
          p
        );
        if (b !== null && b.every((w) => w >= -1e-11)) return true;
      }
      return false;
    };
    if (isQueryBatch(query)) {
      return query.map(checkOne);
    }
    return checkOne(query);
  }

  /** Enclosed area (2-D) or boundary surface area (3-D). */
  public area(): number {
    if (this.dimension === 2) {
      let sum = 0;
      for (const t of this.triangles) sum += simplexContent(t.map((vi) => this.points[vi]!));
      return sum;
    }
    return this.surfaceArea();
  }

  /** Total perimeter of boundary edges (2-D). */
  public perimeter(): number {
    if (this.dimension !== 2) {
      throw new Error('AlphaShape.perimeter: defined for 2-D alpha shapes');
    }
    let sum = 0;
    for (const e of this.edges) {
      const a = this.points[e[0]!]!;
      const b = this.points[e[1]!]!;
      sum += Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!);
    }
    return sum;
  }

  /** Boundary surface area (3-D) or enclosed sheet area (2-D). */
  public surfaceArea(): number {
    if (this.dimension === 2) {
      let sum = 0;
      for (const t of this.triangles) sum += simplexContent(t.map((vi) => this.points[vi]!));
      return sum;
    }
    let sum = 0;
    for (const f of this.edges) sum += simplexContent(f.map((vi) => this.points[vi]!));
    return sum;
  }

  /** Enclosed volume (3-D) or enclosed area (2-D). */
  public volume(): number {
    let sum = 0;
    for (const s of this.triangles) sum += simplexContent(s.map((vi) => this.points[vi]!));
    return sum;
  }
}

function isQueryBatch(
  q: readonly number[] | readonly (readonly number[])[]
): q is readonly (readonly number[])[] {
  return q.length > 0 && Array.isArray(q[0]);
}

/** Structural shape shared by {@link AlphaShape} and plain `alphaShape()` results. */
export interface AlphaShapeLike {
  readonly triangles: number[][];
  readonly edges: number[][];
  readonly points: number[][];
  readonly alphaRadius: number;
  readonly dimension: number;
}

/** Checks whether a value is an {@link AlphaShape} or plain `alphaShape()` result. */
export function isAlphaShapeLike(v: unknown): v is AlphaShape | AlphaShapeLike {
  if (v instanceof AlphaShape) return true;
  if (typeof v !== 'object' || v === null) return false;
  if (
    !('triangles' in v) ||
    !('edges' in v) ||
    !('points' in v) ||
    !('alphaRadius' in v) ||
    !('dimension' in v)
  ) {
    return false;
  }
  return (
    Array.isArray(v.triangles) &&
    Array.isArray(v.edges) &&
    Array.isArray(v.points) &&
    typeof v.alphaRadius === 'number' &&
    (v.dimension === 2 || v.dimension === 3)
  );
}

/** Converts an {@link AlphaShape} or plain `alphaShape()` result to an {@link AlphaShape} instance. */
export function toAlphaShape(shp: AlphaShape | AlphaShapeLike, fnName: string): AlphaShape {
  if (shp instanceof AlphaShape) return shp;
  if (isAlphaShapeLike(shp)) return new AlphaShape(shp.points, shp.alphaRadius);
  throw new TypeError(`${fnName}: expected an AlphaShape instance or alphaShape() result`);
}

/** Returns the alpha spectrum (sorted descending circumradii) of an {@link AlphaShape}. */
export function alphaSpectrum(shp: AlphaShape | AlphaShapeLike): number[] {
  return toAlphaShape(shp, 'alphaSpectrum').alphaSpectrum();
}

/** Returns the kept triangulation simplices of an {@link AlphaShape}. */
export function alphaTriangulation(shp: AlphaShape | AlphaShapeLike): number[][] {
  return toAlphaShape(shp, 'alphaTriangulation').alphaTriangulation();
}

/** Returns the critical alpha circumradius (`'all-points'` or `'one-region'`) of an {@link AlphaShape}. */
export function criticalAlpha(
  shp: AlphaShape | AlphaShapeLike,
  type: CriticalAlphaType = 'all-points'
): number {
  return toAlphaShape(shp, 'criticalAlpha').criticalAlpha(type);
}

/** Returns boundary facets of an {@link AlphaShape} or {@link Triangulation}. */
export function boundaryFacets(shape: AlphaShape | AlphaShapeLike | Triangulation): number[][] {
  if (shape instanceof Triangulation) return shape.freeBoundary();
  if (isAlphaShapeLike(shape)) return toAlphaShape(shape, 'boundaryFacets').boundaryFacets();
  throw new TypeError('boundaryFacets: expected an AlphaShape or Triangulation instance');
}

/** Tests whether query point(s) lie inside an {@link AlphaShape}. */
export function inShape(shp: AlphaShape | AlphaShapeLike, queryPoint: readonly number[]): boolean;
export function inShape(
  shp: AlphaShape | AlphaShapeLike,
  queryPoints: readonly (readonly number[])[]
): boolean[];
export function inShape(
  shp: AlphaShape | AlphaShapeLike,
  query: readonly number[] | readonly (readonly number[])[]
): boolean | boolean[] {
  const inst = toAlphaShape(shp, 'inShape');
  if (!Array.isArray(query) || query.length === 0) {
    throw new TypeError('inShape: query must be a non-empty point or point array');
  }
  if (isQueryBatch(query)) {
    return inst.inShape(query);
  }
  return inst.inShape(query);
}
